// Panel de administración de HachAxe
(function () {
  const $ = (sel, root = document) => root.querySelector(sel);

  // ---------- esquema de lo que se puede editar ----------
  const ICONS = [
    ["ri-group-fill", "Grupo"],
    ["ri-cake-3-fill", "Tarta"],
    ["ri-cake-2-fill", "Tarta 2"],
    ["ri-suitcase-3-fill", "Trabajo"],
    ["ri-home-heart-fill", "Familia"],
    ["ri-flag-line", "Bandera"],
    ["ri-shield-check-fill", "Seguridad"],
    ["ri-star-fill", "Estrella"],
    ["ri-gamepad-fill", "Juegos"],
    ["ri-survey-fill", "Lista"],
    ["ri-folder-keyhole-fill", "Candado"],
    ["ri-trophy-fill", "Trofeo"],
    ["ri-fire-fill", "Fuego"],
    ["ri-sword-fill", "Espada"],
    ["ri-hammer-fill", "Martillo"],
    ["ri-music-2-fill", "Música"],
    ["ri-time-fill", "Reloj"],
    ["ri-heart-fill", "Corazón"],
  ];
  const CATEGORIES = [
    ["hachas", "Hachas"],
    ["rage", "Rage Room"],
    ["ambiente", "Ambiente"],
  ];
  const HIGHLIGHT_TIP = "Pon *entre asteriscos* la parte que quieras resaltar en rojo.";

  const SECTIONS = [
    {
      key: "contacto", title: "Contacto",
      fields: [
        { k: "telefono", label: "Teléfono (como se ve en la web)" },
        { k: "whatsapp", label: "WhatsApp (con prefijo 34, solo números)", placeholder: "34613814059" },
        { k: "whatsappMensaje", label: "Mensaje que se escribe al abrir WhatsApp" },
        { k: "email", label: "Email", type: "email" },
        { k: "direccion", label: "Dirección" },
        { k: "mapsUrl", label: "Enlace de Google Maps", type: "url" },
        { k: "instagram", label: "Instagram (enlace)", type: "url" },
        { k: "facebook", label: "Facebook (enlace)", type: "url" },
        { k: "tiktok", label: "TikTok (enlace)", type: "url" },
      ],
    },
    {
      key: "horarios", title: "Horarios", list: true, itemName: "Horario",
      item: [{ k: "dias", label: "Días", placeholder: "Viernes" }, { k: "horas", label: "Horas", placeholder: "de 17:00 a 23:00 horas" }],
      newItem: () => ({ dias: "", horas: "" }), row: true,
    },
    {
      key: "inicio", title: "Portada", tip: HIGHLIGHT_TIP,
      fields: [
        { k: "titulo", label: "Título grande" },
        { k: "descripcion", label: "Texto", type: "textarea" },
        { k: "boton", label: "Texto del botón" },
      ],
    },
    {
      key: "sobreNosotros", title: "Sobre nosotros", tip: HIGHLIGHT_TIP,
      fields: [
        { k: "titulo", label: "Título" },
        { k: "descripcion", label: "Texto", type: "textarea" },
        {
          k: "puntos", label: "Puntos destacados", list: true, itemName: "Punto",
          item: [{ k: "icono", label: "Icono", type: "icon" }, { k: "texto", label: "Texto", type: "textarea" }],
          newItem: () => ({ icono: "ri-star-fill", texto: "" }),
        },
      ],
    },
    {
      key: "precios", title: "Precios", tip: HIGHLIGHT_TIP,
      fields: [
        { k: "titulo", label: "Título (precio principal)" },
        { k: "descripcion", label: "Texto", type: "textarea" },
      ],
    },
    {
      key: "planes", title: "Planes", tip: HIGHLIGHT_TIP,
      fields: [
        { k: "titulo", label: "Título" },
        {
          k: "items", label: "Planes", list: true, itemName: "Plan",
          item: [
            { k: "icono", label: "Icono", type: "icon" },
            { k: "titulo", label: "Nombre del plan" },
            { k: "texto", label: "Descripción", type: "textarea" },
          ],
          newItem: () => ({ icono: "ri-group-fill", titulo: "", texto: "" }),
        },
      ],
    },
    {
      key: "dinamica", title: "Dinámica de juego", tip: HIGHLIGHT_TIP,
      fields: [
        { k: "titulo", label: "Título" },
        { k: "subtitulo", label: "Frase destacada" },
        { k: "descripcion", label: "Texto", type: "textarea" },
        {
          k: "pasos", label: "Pasos", list: true, itemName: "Paso",
          item: [
            { k: "icono", label: "Icono", type: "icon" },
            { k: "titulo", label: "Título" },
            { k: "texto", label: "Texto", type: "textarea" },
          ],
          newItem: () => ({ icono: "ri-star-fill", titulo: "", texto: "" }),
        },
      ],
    },
    {
      key: "resenas", title: "Reseñas", tip: HIGHLIGHT_TIP,
      fields: [
        { k: "titulo", label: "Título" },
        { k: "descripcion", label: "Texto", type: "textarea" },
        { k: "enlace", label: "Enlace a las reseñas de Google", type: "url" },
        {
          k: "items", label: "Reseñas", list: true, itemName: "Reseña",
          item: [
            { k: "nombre", label: "Nombre" },
            { k: "estrellas", label: "Estrellas", type: "stars" },
            { k: "texto", label: "Reseña", type: "textarea" },
          ],
          newItem: () => ({ nombre: "", estrellas: 5, texto: "" }),
        },
      ],
    },
    {
      key: "llamada", title: "Llamada final", tip: HIGHLIGHT_TIP,
      fields: [
        { k: "titulo", label: "Título" },
        { k: "descripcion", label: "Texto", type: "textarea" },
      ],
    },
    { key: "galeria", title: "Galería", gallery: true },
  ];

  // ---------- estado ----------
  let content = null;
  let baseSha = null;
  let dirty = false;
  let saving = false;
  let editVersion = 0; // sube con cada cambio, para saber si hubo cambios durante un guardado
  const pendingUploads = new Map(); // path -> { sha, previewUrl }

  // ---------- API ----------
  async function api(path, options = {}) {
    const res = await fetch("/api/" + path, { credentials: "same-origin", ...options });
    const data = await res.json().catch(() => ({ error: "Respuesta no válida del servidor." }));
    if (res.status === 401 && path !== "login") showLogin();
    if (!res.ok) throw Object.assign(new Error(data.error || "Error " + res.status), { status: res.status });
    return data;
  }

  // ---------- estado visual ----------
  function setStatus(text, kind = "") {
    const el = $("#status");
    el.textContent = text;
    el.className = "status" + (kind ? " is-" + kind : "");
  }
  function markDirty() {
    dirty = true;
    editVersion++;
    $("#save").disabled = saving;
    setStatus("Cambios sin guardar", "dirty");
  }

  // ---------- helpers DOM ----------
  function h(tag, attrs = {}, ...children) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "class") el.className = v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const c of children.flat()) if (c != null) el.append(c.nodeType ? c : document.createTextNode(c));
    return el;
  }

  function input(obj, field) {
    const value = obj[field.k] == null ? "" : obj[field.k];
    const update = (v) => { obj[field.k] = v; markDirty(); };
    let control;
    if (field.type === "textarea") {
      control = h("textarea", { oninput: (e) => update(e.target.value) });
      control.value = value;
    } else if (field.type === "icon") {
      control = h("select", { onchange: (e) => update(e.target.value) },
        ICONS.map(([v, l]) => h("option", { value: v, selected: v === value }, l)));
      if (!ICONS.some(([v]) => v === value) && value) control.prepend(h("option", { value, selected: true }, value));
    } else if (field.type === "stars") {
      control = h("select", { onchange: (e) => update(Number(e.target.value)) },
        [5, 4, 3, 2, 1].map((n) => h("option", { value: n, selected: Number(value || 5) === n }, "★".repeat(n))));
    } else {
      control = h("input", {
        type: field.type || "text", placeholder: field.placeholder,
        oninput: (e) => update(e.target.value),
      });
      control.value = value;
    }
    return h("label", {}, field.label, control);
  }

  function move(arr, i, delta) {
    const j = i + delta;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
    markDirty();
  }

  function listEditor(arr, spec, rerender) {
    const wrap = h("div", { class: "list" });
    arr.forEach((item, i) => {
      const fields = spec.item.map((f) => input(item, f));
      wrap.append(
        h("div", { class: "list__item" },
          h("div", { class: "list__head" },
            h("strong", {}, `${spec.itemName} ${i + 1}`),
            h("div", { class: "list__tools" },
              h("button", { class: "btn btn--small", title: "Subir", disabled: i === 0, onclick: () => { move(arr, i, -1); rerender(); } }, "↑"),
              h("button", { class: "btn btn--small", title: "Bajar", disabled: i === arr.length - 1, onclick: () => { move(arr, i, 1); rerender(); } }, "↓"),
              h("button", {
                class: "btn btn--small btn--danger", title: "Eliminar",
                onclick: () => { if (confirm(`¿Eliminar ${spec.itemName.toLowerCase()} ${i + 1}?`)) { arr.splice(i, 1); markDirty(); rerender(); } },
              }, "Eliminar")
            )
          ),
          spec.row ? h("div", { class: "row" }, fields) : fields
        )
      );
    });
    return h("div", {},
      wrap,
      h("button", { class: "btn", onclick: () => { arr.push(spec.newItem()); markDirty(); rerender(); } }, `+ Añadir ${spec.itemName.toLowerCase()}`)
    );
  }

  // ---------- galería ----------
  function previewSrc(src) {
    return pendingUploads.has(src) ? pendingUploads.get(src).previewUrl : "/" + src;
  }

  function galleryEditor(rerender) {
    const items = content.galeria;
    const grid = h("div", { class: "gallery" });
    items.forEach((item, i) => {
      const isVideo = item.tipo === "video";
      const media = isVideo
        ? h("video", { src: previewSrc(item.src), poster: item.poster ? previewSrc(item.poster) : null, muted: true, preload: "metadata", controls: true })
        : h("img", { src: previewSrc(item.src), alt: item.alt || "", loading: "lazy" });
      grid.append(
        h("div", { class: "gallery__item" },
          h("div", { class: "gallery__media" }, media,
            h("span", { class: "gallery__badge" }, (isVideo ? "Video" : "Foto") + (pendingUploads.has(item.src) ? " · nueva" : ""))),
          h("div", { class: "gallery__body" },
            input(item, { k: "alt", label: "Descripción" }),
            h("label", {}, "Categoría",
              h("select", { onchange: (e) => { item.categoria = e.target.value; markDirty(); } },
                CATEGORIES.map(([v, l]) => h("option", { value: v, selected: item.categoria === v }, l)))),
            h("div", { class: "list__tools" },
              h("button", { class: "btn btn--small", title: "Antes", disabled: i === 0, onclick: () => { move(items, i, -1); rerender(); } }, "←"),
              h("button", { class: "btn btn--small", title: "Después", disabled: i === items.length - 1, onclick: () => { move(items, i, 1); rerender(); } }, "→"),
              h("button", {
                class: "btn btn--small btn--danger",
                onclick: () => { if (confirm("¿Quitar esta foto de la galería?")) { items.splice(i, 1); markDirty(); rerender(); } },
              }, "Quitar")
            )
          )
        )
      );
    });

    const fileInput = h("input", { type: "file", accept: "image/*,video/mp4,video/webm", multiple: true, hidden: true });
    const zone = h("div", { class: "dropzone", tabindex: "0", role: "button" },
      "Arrastra aquí fotos o videos, o toca para elegirlos (máx. 20 MB cada uno)");
    zone.addEventListener("click", () => fileInput.click());
    zone.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") fileInput.click(); });
    zone.addEventListener("dragover", (e) => { e.preventDefault(); zone.classList.add("is-over"); });
    zone.addEventListener("dragleave", () => zone.classList.remove("is-over"));
    zone.addEventListener("drop", (e) => { e.preventDefault(); zone.classList.remove("is-over"); uploadFiles(e.dataTransfer.files, rerender); });
    fileInput.addEventListener("change", () => uploadFiles(fileInput.files, rerender));

    return h("div", {}, grid, zone, fileInput);
  }

  async function uploadFiles(files, rerender) {
    const list = Array.from(files || []);
    for (const [n, file] of list.entries()) {
      setStatus(`Subiendo ${n + 1} de ${list.length}…`);
      try {
        const form = new FormData();
        form.append("file", file);
        const res = await api("upload", { method: "POST", body: form });
        pendingUploads.set(res.path, { sha: res.sha, previewUrl: URL.createObjectURL(file) });
        content.galeria.push({ src: res.path, alt: "", tipo: res.type, categoria: "ambiente" });
        markDirty();
        rerender();
      } catch (err) {
        setStatus(`No se pudo subir ${file.name}: ${err.message}`, "error");
        return;
      }
    }
    if (list.length) setStatus("Fotos añadidas. Pulsa «Guardar cambios» para publicarlas.", "dirty");
  }

  // ---------- render ----------
  function renderSection(spec) {
    const card = h("section", { class: "card section", id: "s-" + spec.key });
    // Busca siempre la sección montada (las subidas pueden terminar después de otro render)
    const rerender = () => {
      const mounted = document.getElementById("s-" + spec.key);
      if (mounted) mounted.replaceWith(renderSection(spec));
    };
    card.append(h("h2", {}, spec.title));
    if (spec.tip) card.append(h("p", { class: "muted" }, spec.tip));

    if (spec.gallery) {
      content.galeria = content.galeria || [];
      card.append(galleryEditor(rerender));
    } else if (spec.list) {
      content[spec.key] = content[spec.key] || [];
      card.append(listEditor(content[spec.key], spec, rerender));
    } else {
      const obj = (content[spec.key] = content[spec.key] || {});
      for (const f of spec.fields) {
        if (f.list) {
          obj[f.k] = obj[f.k] || [];
          card.append(h("h3", { class: "sublist-title" }, f.label), listEditor(obj[f.k], f, rerender));
        } else {
          card.append(input(obj, f));
        }
      }
    }
    return card;
  }

  // Orden y textos de las tarjetas de inicio: lo que más se cambia, primero
  const META = {
    precios: ["💶", "Tarifas y precios por persona"],
    horarios: ["🕒", "Días y horas de apertura"],
    galeria: ["📷", "Subir, quitar u ordenar fotos y vídeos"],
    planes: ["🎯", "Cumpleaños, despedidas, empresas…"],
    contacto: ["📞", "Teléfono, WhatsApp, email, dirección y redes"],
    inicio: ["🏠", "Lo primero que se ve al entrar en la web"],
    sobreNosotros: ["🪓", "Quiénes sois y qué ofrecéis"],
    dinamica: ["🎮", "Cómo funciona una sesión, paso a paso"],
    resenas: ["⭐", "Opiniones de clientes"],
    llamada: ["📣", "El bloque rojo del final de la página"],
  };
  const ORDERED = Object.keys(META).map((k) => SECTIONS.find((s) => s.key === k)).filter(Boolean)
    .concat(SECTIONS.filter((s) => !META[s.key]));
  const meta = (s) => META[s.key] || ["✏️", ""];

  function renderHome() {
    return h("section", { class: "home" },
      h("h1", { class: "home__title" }, "¿Qué quieres ", h("span", {}, "cambiar"), "?"),
      h("p", { class: "home__hint" }, "Elige una sección, haz los cambios y pulsa «Guardar cambios». La web se actualiza en 1 o 2 minutos."),
      h("div", { class: "tiles" }, ...ORDERED.map((s) =>
        h("a", { class: "tile", href: "#" + s.key },
          h("span", { class: "tile__icon", "aria-hidden": "true" }, meta(s)[0]),
          h("span", { class: "tile__title" }, s.title),
          h("span", { class: "tile__desc" }, meta(s)[1])))));
  }

  function renderSectionPage(spec) {
    const i = ORDERED.indexOf(spec);
    const prev = ORDERED[i - 1], next = ORDERED[i + 1];
    return h("div", { class: "page" },
      h("a", { class: "back", href: "#" }, "← Todas las secciones"),
      renderSection(spec),
      h("div", { class: "pager" },
        prev ? h("a", { class: "btn btn--ghost", href: "#" + prev.key }, "← " + prev.title) : h("span"),
        next ? h("a", { class: "btn btn--ghost", href: "#" + next.key }, next.title + " →") : h("span")));
  }

  function route() {
    if (!content) return;
    const key = decodeURIComponent(location.hash.slice(1));
    const spec = SECTIONS.find((s) => s.key === key);
    $("#editor").replaceChildren(spec ? renderSectionPage(spec) : renderHome());
    document.querySelectorAll("#nav a").forEach((a) => {
      const active = a.getAttribute("href") === (spec ? "#" + spec.key : "#");
      a.classList.toggle("is-active", active);
      if (active) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    document.body.classList.toggle("is-home", !spec);
    window.scrollTo(0, 0);
  }

  function renderEditor() {
    $("#nav").replaceChildren(
      h("a", { href: "#" }, h("span", { "aria-hidden": "true" }, "▦"), " Inicio"),
      ...ORDERED.map((s) => h("a", { href: "#" + s.key }, h("span", { "aria-hidden": "true" }, meta(s)[0]), " " + s.title)));
    route();
  }
  window.addEventListener("hashchange", route);

  // ---------- flujo ----------
  function showLogin() {
    $("#loading").hidden = true;
    $("#app").hidden = true;
    $("#login").hidden = false;
    $("#login-form [name=user]").focus();
  }

  async function showEditor() {
    $("#login").hidden = true;
    $("#loading").hidden = false;
    try {
      const data = await api("content");
      content = data.content;
      baseSha = data.sha;
      dirty = false;
      pendingUploads.clear();
      renderEditor();
      $("#app").hidden = false;
      $("#save").disabled = true;
      setStatus("Todo guardado", "ok");
    } catch (err) {
      if (err.status !== 401) {
        $("#app").hidden = false;
        setStatus(err.message, "error");
      }
    } finally {
      $("#loading").hidden = true;
    }
  }

  async function save() {
    if (saving) return;
    saving = true;
    $("#save").disabled = true;
    setStatus("Guardando…");
    const savedVersion = editVersion;
    const uploads = [...pendingUploads].map(([path, u]) => ({ path, sha: u.sha }));
    const body = JSON.stringify({ content, baseSha, uploads });
    try {
      const res = await api("content", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body,
      });
      baseSha = res.sha;
      uploads.forEach((u) => pendingUploads.has(u.path) && (pendingUploads.get(u.path).saved = true));
      if (editVersion === savedVersion) {
        dirty = false;
        setStatus("Guardado. La web se actualiza en 1 o 2 minutos.", "ok");
      } else {
        setStatus("Guardado, pero hiciste más cambios mientras tanto. Vuelve a guardar.", "dirty");
      }
    } catch (err) {
      setStatus(err.message, "error");
    } finally {
      saving = false;
      $("#save").disabled = !dirty;
    }
  }

  $("#login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const btn = e.target.querySelector("button");
    btn.disabled = true;
    $("#login-error").textContent = "";
    try {
      await api("login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ user: form.get("user"), password: form.get("password") }),
      });
      e.target.reset();
      await showEditor();
    } catch (err) {
      $("#login-error").textContent = err.message;
    } finally {
      btn.disabled = false;
    }
  });

  $("#save").addEventListener("click", save);
  $("#logout").addEventListener("click", async () => {
    if (dirty && !confirm("Tienes cambios sin guardar. ¿Salir igualmente?")) return;
    try {
      await api("logout", { method: "POST" });
    } catch (err) {
      setStatus("No se pudo cerrar la sesión: " + err.message + ". Inténtalo otra vez.", "error");
      return;
    }
    dirty = false;
    showLogin();
  });
  window.addEventListener("beforeunload", (e) => {
    if (dirty) { e.preventDefault(); e.returnValue = ""; }
  });
  document.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "s") { e.preventDefault(); if (dirty) save(); }
  });

  api("me").then(showEditor).catch(() => showLogin());
})();
