// API del panel de administración (Cloudflare Pages Functions).
//
// Variables de entorno necesarias (Cloudflare > Pages > hachaxe > Settings > Variables):
//   ADMIN_USER       usuario del panel
//   ADMIN_PASSWORD   contraseña del panel (secreta)
//   SESSION_SECRET   texto aleatorio largo para firmar la sesión (secreta)
//   GITHUB_TOKEN     token fine-grained con permiso "Contents: read and write" sobre el repo (secreta)
//   GITHUB_REPO      opcional, por defecto "HoracioMartinez17/hachaxe"
//   GITHUB_BRANCH    opcional, por defecto "main"

const CONTENT_PATH = "content/site.json";
const SESSION_DAYS = 30;
const MAX_UPLOAD_BYTES = 20 * 1024 * 1024; // Cloudflare Pages admite archivos de hasta 25 MiB
const ALLOWED_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "video/mp4": "mp4",
  "video/webm": "webm",
};

// ---------- utilidades ----------
const enc = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}

function b64url(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function bytesToBase64(bytes) {
  let out = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    out += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(out);
}

function base64ToUtf8(b64) {
  const bin = atob(b64.replace(/\n/g, ""));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", key, enc.encode(data)));
}

// Comparación en tiempo constante (vía HMAC para igualar longitudes)
async function safeEqual(a, b, secret) {
  const [x, y] = await Promise.all([hmac(secret, String(a)), hmac(secret, String(b))]);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.min(x.length, y.length); i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}

function getCookie(request, name) {
  const header = request.headers.get("cookie") || "";
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return null;
}

async function makeSession(env, user) {
  const payload = b64url(enc.encode(JSON.stringify({ u: user, exp: Date.now() + SESSION_DAYS * 864e5 })));
  return payload + "." + (await hmac(env.SESSION_SECRET, payload));
}

async function readSession(request, env) {
  const token = getCookie(request, "hx_session");
  if (!token || !env.SESSION_SECRET) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  if (!(await safeEqual(sig, await hmac(env.SESSION_SECRET, payload), env.SESSION_SECRET))) return null;
  try {
    const data = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}

function sessionCookie(value, maxAge) {
  return `hx_session=${value}; Path=/api; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;
}

// ---------- GitHub ----------
function gh(env) {
  const repo = env.GITHUB_REPO || "HoracioMartinez17/hachaxe";
  const branch = env.GITHUB_BRANCH || "main";
  async function call(path, init = {}) {
    const res = await fetch(`${env.GITHUB_API || "https://api.github.com"}/repos/${repo}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        accept: "application/vnd.github+json",
        "x-github-api-version": "2022-11-28",
        "user-agent": "hachaxe-admin",
        ...(init.body ? { "content-type": "application/json" } : {}),
      },
    });
    if (!res.ok) {
      const text = await res.text();
      throw new Error(`GitHub ${res.status} en ${path}: ${text.slice(0, 200)}`);
    }
    return res.json();
  }
  return { call, branch };
}

async function getContent(env, ref) {
  const { call, branch } = gh(env);
  const file = await call(`/contents/${CONTENT_PATH}?ref=${encodeURIComponent(ref || branch)}`);
  return { sha: file.sha, content: JSON.parse(base64ToUtf8(file.content)) };
}

function validateContent(content) {
  if (!content || typeof content !== "object" || Array.isArray(content)) return "El contenido no es válido.";
  for (const key of ["contacto", "horarios", "inicio", "galeria"]) {
    if (!(key in content)) return `Falta la sección "${key}".`;
  }
  if (!Array.isArray(content.galeria) || !Array.isArray(content.horarios)) return "Galería u horarios no son listas.";
  for (const item of content.galeria) {
    if (!item || typeof item.src !== "string" || !/^assets\/[\w\-./]+$/.test(item.src) || item.src.includes("..")) {
      return "Hay una foto de la galería con una ruta no válida.";
    }
  }
  if (JSON.stringify(content).length > 500_000) return "El contenido es demasiado grande.";
  return null;
}

async function saveContent(env, body, user) {
  const { call, branch } = gh(env);
  const error = validateContent(body.content);
  if (error) return json({ error }, 400);

  const CONFLICT = "El contenido cambió desde que abriste el panel. Recarga la página y vuelve a hacer tus cambios.";

  // Fijar el commit actual y comprobar el contenido en ese mismo commit
  const ref = await call(`/git/ref/heads/${encodeURIComponent(branch)}`);
  const headSha = ref.object.sha;
  const current = await getContent(env, headSha);
  if (!body.baseSha || body.baseSha !== current.sha) return json({ error: CONFLICT }, 409);

  const text = JSON.stringify(body.content, null, 2) + "\n";
  const used = new Set(text.match(/assets\/uploads\/[\w\-.]+/g) || []);
  const uploads = (Array.isArray(body.uploads) ? body.uploads : []).filter(
    (u) => u && /^assets\/uploads\/[\w\-.]+$/.test(u.path) && /^[0-9a-f]{40}$/.test(u.sha) && used.has(u.path)
  );

  const parent = await call(`/git/commits/${headSha}`);
  const tree = await call(`/git/trees`, {
    method: "POST",
    body: JSON.stringify({
      base_tree: parent.tree.sha,
      tree: [
        { path: CONTENT_PATH, mode: "100644", type: "blob", content: text },
        ...uploads.map((u) => ({ path: u.path, mode: "100644", type: "blob", sha: u.sha })),
      ],
    }),
  });
  const commit = await call(`/git/commits`, {
    method: "POST",
    body: JSON.stringify({
      message: `Contenido actualizado desde el panel (${user})`,
      tree: tree.sha,
      parents: [headSha],
    }),
  });
  try {
    // Sin force: si otro guardado movió la rama mientras tanto, GitHub lo rechaza
    await call(`/git/refs/heads/${encodeURIComponent(branch)}`, {
      method: "PATCH",
      body: JSON.stringify({ sha: commit.sha, force: false }),
    });
  } catch (err) {
    if (/GitHub 422/.test(err.message)) return json({ error: CONFLICT }, 409);
    throw err;
  }
  const updated = await getContent(env, commit.sha);
  return json({ ok: true, sha: updated.sha, commit: commit.sha });
}

async function upload(env, request) {
  const form = await request.formData();
  const file = form.get("file");
  if (!file || typeof file === "string") return json({ error: "No llegó ningún archivo." }, 400);
  const ext = ALLOWED_TYPES[file.type];
  if (!ext) return json({ error: "Formato no permitido. Usa JPG, PNG, WEBP, GIF, AVIF, MP4 o WEBM." }, 400);
  if (file.size > MAX_UPLOAD_BYTES) return json({ error: "El archivo supera los 20 MB." }, 400);

  const base = String(file.name || "archivo")
    .replace(/\.[^.]*$/, "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\w\-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "archivo";
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const rand = [...crypto.getRandomValues(new Uint8Array(3))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const path = `assets/uploads/${stamp}-${rand}-${base}.${ext}`;

  const bytes = new Uint8Array(await file.arrayBuffer());
  const { call } = gh(env);
  const blob = await call(`/git/blobs`, {
    method: "POST",
    body: JSON.stringify({ content: bytesToBase64(bytes), encoding: "base64" }),
  });
  return json({ ok: true, path, sha: blob.sha, type: file.type.startsWith("video/") ? "video" : "image" });
}

// ---------- límite de intentos de login ----------
// Guarda los fallos por IP en la caché de Cloudflare (por centro de datos).
const MAX_FAILS = 8;
const LOCK_SECONDS = 15 * 60;

function failKey(request) {
  const ip = request.headers.get("cf-connecting-ip") || "local";
  return new Request(`https://hachaxe-login-limit.internal/${encodeURIComponent(ip)}`);
}

async function getFails(request) {
  if (typeof caches === "undefined") return 0;
  const hit = await caches.default.match(failKey(request));
  return hit ? Number(await hit.text()) || 0 : 0;
}

async function setFails(request, count) {
  if (typeof caches === "undefined") return;
  const key = failKey(request);
  if (count <= 0) return caches.default.delete(key);
  await caches.default.put(
    key,
    new Response(String(count), { headers: { "cache-control": `max-age=${LOCK_SECONDS}` } })
  );
}

// ---------- router ----------
export async function onRequest({ request, env, params }) {
  const route = (params.route || []).join("/");
  const method = request.method;

  const missing = ["ADMIN_USER", "ADMIN_PASSWORD", "SESSION_SECRET", "GITHUB_TOKEN"].filter((k) => !env[k]);
  if (missing.length) return json({ error: `Falta configurar en Cloudflare: ${missing.join(", ")}` }, 500);

  // Protección CSRF básica: las peticiones que cambian algo deben venir del mismo sitio
  if (method !== "GET") {
    const origin = request.headers.get("origin");
    if (origin && origin !== new URL(request.url).origin) return json({ error: "Origen no permitido." }, 403);
  }

  try {
    if (route === "login" && method === "POST") {
      const fails = await getFails(request);
      if (fails >= MAX_FAILS) {
        return json({ error: "Demasiados intentos fallidos. Espera 15 minutos y vuelve a probar." }, 429);
      }
      const { user, password } = await request.json().catch(() => ({}));
      const ok =
        (await safeEqual(user || "", env.ADMIN_USER, env.SESSION_SECRET)) &
        (await safeEqual(password || "", env.ADMIN_PASSWORD, env.SESSION_SECRET));
      if (!ok) {
        await setFails(request, fails + 1);
        await new Promise((r) => setTimeout(r, 1000));
        return json({ error: "Usuario o contraseña incorrectos." }, 401);
      }
      if (fails) await setFails(request, 0);
      return json({ ok: true }, 200, { "set-cookie": sessionCookie(await makeSession(env, env.ADMIN_USER), SESSION_DAYS * 86400) });
    }

    if (route === "logout" && method === "POST") {
      return json({ ok: true }, 200, { "set-cookie": sessionCookie("", 0) });
    }

    const session = await readSession(request, env);
    if (!session) return json({ error: "Sesión caducada. Vuelve a entrar." }, 401);

    if (route === "me" && method === "GET") return json({ user: session.u });
    if (route === "content" && method === "GET") return json(await getContent(env));
    if (route === "content" && method === "PUT") return await saveContent(env, await request.json(), session.u);
    if (route === "upload" && method === "POST") return await upload(env, request);

    return json({ error: "No encontrado." }, 404);
  } catch (err) {
    return json({ error: "Error del servidor: " + err.message }, 502);
  }
}
