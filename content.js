// ===== CONTENIDO EDITABLE =====
// Lee content/site.json y lo pinta en la página. Si falla, se queda el HTML original.
(function () {
  function esc(text) {
    return String(text == null ? "" : text)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // *texto* se resalta y los saltos de línea se respetan
  function rich(text) {
    return esc(text)
      .replace(/\*([^*]+)\*/g, "<span>$1</span>")
      .replace(/\n/g, "<br>");
  }

  function get(obj, path) {
    return path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);
  }

  function safeUrl(url) {
    return /^(https?:|mailto:|tel:|\.?\/|assets\/)/i.test(url || "") ? url : "#";
  }

  const VERIFIED_ICON =
    '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 48 48"><g fill="none" stroke-linejoin="round" stroke-width="4"><path fill="#2F88FF" stroke="#000" d="M24 44C35.05 44 44 35.05 44 24S35.05 4 24 4 4 12.95 4 24s8.95 20 20 20Z"/><path stroke="#fff" stroke-linecap="round" d="M16 24L22 30L34 18"/></g></svg>';

  function stars(r) {
    const n = Math.round(Number(r.estrellas));
    return Number.isFinite(n) && n >= 1 ? Math.min(5, n) : 5;
  }

  const listTemplates = {
    "sobreNosotros.puntos": (p) => `
      <li>
        <div class="gradient__box">
          <span><i class="${esc(p.icono)}"></i></span>
          <p>${rich(p.texto)}</p>
        </div>
      </li>`,
    "planes.items": (p) => `
      <div class="discover__card">
        <span><i class="${esc(p.icono)}"></i></span>
        <h4>${rich(p.titulo)}</h4>
        <p>${rich(p.texto)}</p>
      </div>`,
    "dinamica.pasos": (p) => `
      <li>
        <div class="build__card gradient__box">
          <span><i class="${esc(p.icono)}"></i></span>
          <h4>${rich(p.titulo)}</h4>
          <p class="section__description">${rich(p.texto)}</p>
        </div>
      </li>`,
    "resenas.items": (r, data) => `
      <div class="swiper-slide">
        <a href="${esc(safeUrl(data.resenas.enlace))}" target="_blank" rel="noopener">
          <div class="client__card gradient__box">
            <div class="reseñas__content" data-stars="${"⭐".repeat(stars(r))}">
              <h4>${esc(r.nombre)} ${VERIFIED_ICON}</h4>
              ${'<span><i class="ri-star-fill"></i></span>'.repeat(stars(r))}
            </div>
            <p>${rich(r.texto)}</p>
          </div>
        </a>
      </div>`,
  };

  function render(data) {
    const c = data.contacto || {};

    document.querySelectorAll("[data-c]").forEach((el) => {
      const key = el.getAttribute("data-c");
      let value = get(data, key);
      if (value == null) return;
      let html = rich(value);
      if (key === "dinamica.descripcion" && data.dinamica.subtitulo) {
        html = `<span>${esc(data.dinamica.subtitulo)}</span><br> ${html}`;
      }
      el.innerHTML = html;
    });

    document.querySelectorAll("[data-list]").forEach((el) => {
      const key = el.getAttribute("data-list");
      const items = get(data, key);
      const tpl = listTemplates[key];
      if (!Array.isArray(items) || !tpl) return;
      el.innerHTML = items.map((item) => tpl(item, data)).join("");
    });

    if (c.whatsapp) {
      const wa =
        "https://wa.me/" +
        String(c.whatsapp).replace(/\D/g, "") +
        (c.whatsappMensaje ? "?text=" + encodeURIComponent(c.whatsappMensaje) : "");
      document.querySelectorAll("[data-wa]").forEach((a) => (a.href = wa));
    }
    if (c.mapsUrl) document.querySelectorAll("[data-maps]").forEach((a) => (a.href = safeUrl(c.mapsUrl)));
    if (c.email) document.querySelectorAll("[data-email]").forEach((a) => (a.href = "mailto:" + c.email));
    document.querySelectorAll("[data-social]").forEach((a) => {
      const url = c[a.getAttribute("data-social")];
      if (url) a.href = safeUrl(url);
      else a.style.display = "none";
    });

    if (Array.isArray(data.horarios)) {
      document.querySelectorAll("[data-horarios]").forEach((el) => {
        el.innerHTML = data.horarios
          .map((h) => `${esc(h.dias)} ${esc(h.horas)}.`)
          .join("<br>");
      });
    }
  }

  // Si el JSON tarda más de 4 s, se cancela y la web arranca con el HTML original
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timeout = setTimeout(() => controller && controller.abort(), 4000);

  window.siteContentReady = fetch("content/site.json", {
    cache: "no-cache",
    signal: controller ? controller.signal : undefined,
  })
    .then((r) => {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    })
    .then((data) => {
      clearTimeout(timeout);
      window.siteContent = data;
      const apply = () => render(data);
      if (document.readyState === "loading") {
        return new Promise((res) =>
          document.addEventListener("DOMContentLoaded", () => res(apply()))
        );
      }
      apply();
    })
    .catch((err) => {
      console.warn("No se pudo cargar content/site.json, se usa el HTML original.", err);
    });
})();
