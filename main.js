// ===== GSAP ANIMACIONES MODERNAS PARA HACHAXE =====

// Registro de plugins GSAP
gsap.registerPlugin(ScrollTrigger, TextPlugin, ScrollToPlugin);

// ===== CONFIGURACIÓN INICIAL =====
document.addEventListener("DOMContentLoaded", function () {
  // Esperar a que content.js pinte el contenido editable antes de animar
  Promise.resolve(window.siteContentReady).finally(initSite);
});

function initSite() {
  // ===== PREVENIR SCROLLS CONFLICTIVOS =====
  // Cancelar cualquier scroll automático del navegador
  window.addEventListener("beforeunload", () => {
    gsap.killTweensOf(window);
  });

  // Inicializar todas las animaciones
  initPreloader();
  initNavigation();
  initHeroAnimations();
  initScrollAnimations();
  initParticleSystem();
  initInteractiveElements();
  initModernGallery(); // Nueva galería ultra moderna
  initAxeLogoAnimations(); // Nueva animación de corte de hacha

  // Configurar Swiper si existe
  if (typeof Swiper !== "undefined") {
    initSwiper();
  }
}

// ===== PRELOADER ANTI-FOUC MEJORADO =====
function initPreloader() {
  const preloader = document.querySelector("[data-preaload]");
  const circle = document.querySelector(".circle");
  const text = document.querySelector(".preload .text");

  if (!preloader) return;

  // Asegurar que el body esté oculto inicialmente
  document.body.style.overflow = "hidden";

  // Animación del círculo con efecto de hacha
  if (circle) {
    gsap.set(circle, { rotation: 0, scale: 0.8, opacity: 0 });
    gsap.to(circle, {
      rotation: 360,
      scale: 1,
      opacity: 1,
      duration: 1,
      ease: "back.out(1.7)",
    });
  }

  // Animación del texto
  if (text) {
    gsap.from(text, {
      opacity: 0,
      y: 20,
      duration: 0.6,
      delay: 0.2,
      ease: "power2.out",
    });
  }

  // Esperar a que se carguen los recursos críticos
  const resourcesLoaded = new Promise((resolve) => {
    if (document.readyState === "complete") {
      resolve();
    } else {
      window.addEventListener("load", resolve);
    }
  });

  const minimumTime = new Promise((resolve) => setTimeout(resolve, 1200));

  // Timeline para ocultar el preloader solo cuando todo esté listo
  Promise.all([resourcesLoaded, minimumTime]).then(() => {
    const hidePreloader = gsap.timeline();

    hidePreloader
      .to(circle, { scale: 0, rotation: 720, duration: 0.5, ease: "power2.in" })
      .to(text, { opacity: 0, y: -50, duration: 0.3 }, "-=0.2")
      .to(preloader, {
        y: "-100%",
        duration: 0.8,
        ease: "power3.inOut",
        onComplete: () => {
          preloader.classList.add("loaded");
          document.body.classList.add("loaded");
          document.body.style.overflow = "";
          setTimeout(() => preloader.remove(), 100);
          initPageAnimations();
        },
      });
  });
}

// ===== NAVEGACIÓN INTELIGENTE =====
function initNavigation() {
  const menuBtn = document.getElementById("menu-btn");
  const navLinks = document.getElementById("nav-links");
  const menuBtnIcon = menuBtn?.querySelector("i");
  const nav = document.querySelector("nav");

  if (menuBtn && navLinks) {
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      navLinks.classList.toggle("open");
      menuBtn.classList.toggle("active");

      const isOpen = navLinks.classList.contains("open");
      if (menuBtnIcon) {
        menuBtnIcon.setAttribute("class", isOpen ? "ri-close-line" : "ri-menu-line");
      }

      // Animación de los enlaces
      const links = navLinks.querySelectorAll("li");
      if (isOpen) {
        gsap.fromTo(
          links,
          { opacity: 0, y: 30 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.1,
            ease: "power3.out",
          }
        );
      }
    });

    // ===== CERRAR MENÚ AL HACER CLICK EN UN ENLACE =====
    navLinks.addEventListener("click", (e) => {
      if (e.target.tagName === "A") {
        // Cerrar menú inmediatamente para scroll suave
        setTimeout(() => {
          navLinks.classList.remove("open");
          menuBtn.classList.remove("active");
          if (menuBtnIcon) {
            menuBtnIcon.setAttribute("class", "ri-menu-line");
          }
        }, 50); // Pequeño delay para que el click se procese primero
      }
    });
  }

  // ===== EFECTO SCROLL EN NAVEGACIÓN OPTIMIZADO =====
  let scrollTimeout;
  window.addEventListener("scroll", () => {
    // Debounce para mejor performance
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      if (window.scrollY > 100) {
        nav?.classList.add("scrolled");
      } else {
        nav?.classList.remove("scrolled");
      }
    }, 10);
  });

  // ===== SMOOTH SCROLL SIMPLIFICADO Y EFECTIVO =====
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault();
      const targetId = this.getAttribute("href");
      const target = document.querySelector(targetId);

      console.log("🔗 Navegando a:", targetId, "Elemento encontrado:", !!target);

      if (target) {
        // Calcular posición con offset para header fijo
        const headerHeight = document.querySelector("nav")?.offsetHeight || 80;
        const targetPosition = target.offsetTop - headerHeight - 20;

        console.log("📍 Posición objetivo:", targetPosition);

        // Añadir indicador visual temporal
        document.body.style.cursor = "wait";

        // Método híbrido: GSAP simple o nativo como fallback
        try {
          // Usar GSAP de forma más directa
          gsap.to(window, {
            duration: 0.8,
            scrollTo: targetPosition,
            ease: "power2.out",
            onStart: () => console.log("🚀 Scroll iniciado"),
            onComplete: () => {
              console.log("✅ Scroll completado");
              document.body.style.cursor = "auto";
            },
          });
        } catch (error) {
          console.warn("⚠️ GSAP falló, usando scroll nativo:", error);
          // Fallback nativo
          window.scrollTo({
            top: targetPosition,
            behavior: "smooth",
          });
          // Restaurar cursor después del fallback
          setTimeout(() => (document.body.style.cursor = "auto"), 800);
        }
      } else {
        console.warn("❌ No se encontró el elemento con ID:", targetId);
      }
    });
  });
}

// ===== ANIMACIONES DEL HERO =====
function initHeroAnimations() {
  const heroTimeline = gsap.timeline({ delay: 0.5 }); // Reducido de 3.5 a 0.5

  // Animación del título principal
  heroTimeline.fromTo(
    ".header__content h1",
    {
      opacity: 0,
      y: 60, // Reducido de 100
      scale: 0.9, // Menos dramático
    },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 1, // Reducido de 1.5
      ease: "power3.out",
    }
  );

  // Animación de la descripción
  heroTimeline.fromTo(
    ".header__content .section__description",
    { opacity: 0, y: 30 }, // Reducido de 50
    {
      opacity: 1,
      y: 0,
      duration: 0.8, // Reducido de 1
      ease: "power2.out",
    },
    "-=0.6" // Solapamiento más rápido
  );

  // Animación de los botones
  heroTimeline.fromTo(
    ".header__btns a",
    { opacity: 0, y: 20, scale: 0.9 }, // Reducido
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.6, // Reducido de 0.8
      stagger: 0.1, // Reducido de 0.2
      ease: "back.out(1.7)",
    },
    "-=0.4" // Solapamiento más rápido
  );

  // Animación de la imagen
  heroTimeline.fromTo(
    ".header__image img",
    {
      opacity: 0,
      scale: 0.8, // Menos dramático
      rotation: -5, // Menos dramático
    },
    {
      opacity: 1,
      scale: 1,
      rotation: 0,
      duration: 1, // Reducido de 1.5
      ease: "power3.out",
    },
    "-=0.8" // Solapamiento más rápido
  );

  // Efecto de respiración en la imagen (sin cambios)
  gsap.to(".header__image img", {
    scale: 1.05,
    duration: 3,
    yoyo: true,
    repeat: -1,
    ease: "power2.inOut",
  });
}

// ===== ANIMACIONES AL HACER SCROLL =====
function initScrollAnimations() {
  // Animaciones para títulos de sección
  gsap.utils.toArray(".section__header").forEach((header) => {
    gsap.fromTo(
      header,
      {
        opacity: 0,
        y: 50, // Reducido de 100
        scale: 0.9, // Menos dramático
      },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.8, // Reducido de 1.2
        ease: "power3.out",
        scrollTrigger: {
          trigger: header,
          start: "top 90%", // Más temprano (antes era 80%)
          end: "bottom 20%",
          toggleActions: "play none none reverse",
        },
      }
    );
  });

  // Animaciones para las tarjetas de servicios
  gsap.utils.toArray(".discover__card").forEach((card, index) => {
    gsap.fromTo(
      card,
      {
        opacity: 0,
        y: 80,
        rotationY: -15,
      },
      {
        opacity: 1,
        y: 0,
        rotationY: 0,
        duration: 1,
        delay: index * 0.1,
        ease: "power3.out",
        scrollTrigger: {
          trigger: card,
          start: "top 85%",
          toggleActions: "play none none reverse",
        },
      }
    );
  });

  // Animaciones para la galería
  gsap.utils.toArray(".box").forEach((box, index) => {
    gsap.fromTo(
      box,
      {
        opacity: 0,
        scale: 0.8,
        rotation: 5,
      },
      {
        opacity: 1,
        scale: 1,
        rotation: 0,
        duration: 0.8,
        delay: index * 0.15,
        ease: "back.out(1.7)",
        scrollTrigger: {
          trigger: box,
          start: "top 90%",
          toggleActions: "play none none reverse",
        },
      }
    );
  });

  // Animación de la lista de compromisos
  gsap.utils.toArray(".commitment__list li").forEach((item, index) => {
    gsap.fromTo(
      item,
      {
        opacity: 0,
        x: -100,
        rotation: -2,
      },
      {
        opacity: 1,
        x: 0,
        rotation: 0,
        duration: 1,
        delay: index * 0.2,
        ease: "power3.out",
        scrollTrigger: {
          trigger: item,
          start: "top 85%",
          toggleActions: "play none none reverse",
        },
      }
    );
  });

  // Animación para la imagen de compromiso
  gsap.fromTo(
    ".commitment__image",
    {
      opacity: 0,
      x: 100,
      scale: 0.9,
    },
    {
      opacity: 1,
      x: 0,
      scale: 1,
      duration: 1.5,
      ease: "power3.out",
      scrollTrigger: {
        trigger: ".commitment__image",
        start: "top 80%",
        toggleActions: "play none none reverse",
      },
    }
  );
}

// ===== SISTEMA DE PARTÍCULAS =====
function initParticleSystem() {
  const header = document.querySelector(".header");
  if (!header) return;

  // Crear contenedor de partículas
  const particlesContainer = document.createElement("div");
  particlesContainer.className = "header__particles";
  header.appendChild(particlesContainer);

  // Generar partículas
  for (let i = 0; i < 30; i++) {
    const particle = document.createElement("div");
    particle.className = "particle";
    particle.style.left = Math.random() * 100 + "%";
    particle.style.top = Math.random() * 100 + "%";
    particle.style.animationDelay = Math.random() * 6 + "s";
    particle.style.animationDuration = Math.random() * 4 + 4 + "s";
    particlesContainer.appendChild(particle);

    // Animación individual de cada partícula
    gsap.to(particle, {
      y: "random(-50, 50)",
      x: "random(-30, 30)",
      opacity: "random(0.3, 0.8)",
      duration: "random(3, 6)",
      repeat: -1,
      yoyo: true,
      ease: "power2.inOut",
    });
  }
}

// ===== ELEMENTOS INTERACTIVOS =====
function initInteractiveElements() {
  // Efecto hover en tarjetas
  document
    .querySelectorAll(".discover__card, .commitment__list li > div, .box")
    .forEach((element) => {
      element.addEventListener("mouseenter", () => {
        gsap.to(element, {
          scale: 1.05,
          duration: 0.3,
          ease: "power2.out",
        });
      });

      element.addEventListener("mouseleave", () => {
        gsap.to(element, {
          scale: 1,
          duration: 0.3,
          ease: "power2.out",
        });
      });
    });

  // Efecto magnético en botones
  document.querySelectorAll(".btn, .header__btns a").forEach((btn) => {
    btn.addEventListener("mouseenter", () => {
      gsap.to(btn, {
        scale: 1.1,
        duration: 0.3,
        ease: "power2.out",
      });
    });

    btn.addEventListener("mouseleave", () => {
      gsap.to(btn, {
        scale: 1,
        duration: 0.3,
        ease: "power2.out",
      });
    });
  });
}

// ===== ANIMACIONES DESPUÉS DEL PRELOADER =====
function initPageAnimations() {
  // Configurar año actual
  const currentYear = new Date().getFullYear();
  const yearElement = document.getElementById("currentYear");
  if (yearElement) {
    yearElement.textContent = currentYear;
  }
}

// ===== SWIPER CONFIGURACIÓN =====
function initSwiper() {
  const progressCircle = document.querySelector(".autoplay-progress svg");
  const progressContent = document.querySelector(".autoplay-progress span");

  const swiper = new Swiper(".swiper", {
    loop: true,
    autoplay: {
      delay: 2500,
      disableOnInteraction: true,
    },
    pagination: {
      el: ".swiper-pagination",
      clickable: true,
    },
    navigation: {
      nextEl: ".swiper-button-next",
      prevEl: ".swiper-button-prev",
    },
    effect: "coverflow",
    coverflowEffect: {
      rotate: 30,
      stretch: 0,
      depth: 100,
      modifier: 1,
      slideShadows: true,
    },
    on: {
      autoplayTimeLeft(s, time, progress) {
        if (progressCircle) {
          progressCircle.style.setProperty("--progress", 1 - progress);
        }
        if (progressContent) {
          progressContent.textContent = `${Math.ceil(time / 1000)}s`;
        }
      },
    },
  });
}

// ===== PERFORMANCE OPTIMIZATION =====
// Debounce function para optimizar eventos
function debounce(func, wait, immediate) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      timeout = null;
      if (!immediate) func(...args);
    };
    const callNow = immediate && !timeout;
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
    if (callNow) func(...args);
  };
}

// Optimizar resize events
window.addEventListener(
  "resize",
  debounce(() => {
    if (typeof ScrollTrigger !== "undefined") {
      ScrollTrigger.refresh();
    }
  }, 250)
);

// ===== GALERÍA (cuadrícula + visor a pantalla completa) =====
const GALLERY_FALLBACK = [
  { src: "assets/hachas/hachaz-1.webp", alt: "Lanzamiento de hachas - Experiencia épica", tipo: "image", categoria: "hachas" },
  { src: "assets/hachas/hachaz-2.webp", alt: "Técnica profesional de lanzamiento", tipo: "image", categoria: "hachas" },
  { src: "assets/hachas/hachaz-5.webp", alt: "Diversión y adrenalina garantizada", tipo: "image", categoria: "hachas" },
  { src: "assets/rage/rageRoom.jpg", alt: "Rage Room - Libera todo tu estrés", tipo: "image", categoria: "rage" },
  { src: "assets/rage/rageRoom.mp4", alt: "Rage Room - Libera todo tu estrés", tipo: "video", categoria: "rage", poster: "assets/rage/rageRoom-poster.png" },
  { src: "assets/ambiente/hachaz-4.webp", alt: "Instalaciones modernas y seguras", tipo: "image", categoria: "ambiente" },
  { src: "assets/ambiente/hachaz-6.webp", alt: "Zona de espera y relajación", tipo: "image", categoria: "ambiente" },
];
const GALLERY_LABELS = { hachas: "Hachas", rage: "Rage Room", ambiente: "Ambiente" };

function initModernGallery() {
  const root = document.querySelector(".hx-gallery");
  const dialog = document.querySelector(".hx-lightbox");
  if (!root || !dialog) return;

  const all = (
    window.siteContent && Array.isArray(window.siteContent.galeria) ? window.siteContent.galeria : GALLERY_FALLBACK
  ).filter((m) => m && m.src);

  const grid = root.querySelector(".hx-gallery__grid");
  const filters = root.querySelector(".hx-gallery__filters");
  const stage = dialog.querySelector(".hx-lightbox__stage");
  const caption = dialog.querySelector(".hx-lightbox__caption");
  const counter = dialog.querySelector(".hx-lightbox__counter");
  let visible = all;
  let current = 0;

  function mediaEl(item, { thumb }) {
    if (item.tipo === "video") {
      const v = document.createElement("video");
      v.playsInline = true;
      v.preload = "metadata";
      if (item.poster) v.poster = item.poster;
      if (thumb) {
        v.muted = true;
        v.loop = true;
        v.src = item.src + "#t=0.1";
      } else {
        v.controls = true;
        v.autoplay = true;
        v.src = item.src;
      }
      return v;
    }
    const img = document.createElement("img");
    img.src = item.src;
    img.alt = item.alt || "";
    img.decoding = "async";
    img.draggable = false;
    if (thumb) img.loading = "lazy";
    return img;
  }

  function renderFilters() {
    const cats = [...new Set(all.map((m) => m.categoria).filter(Boolean))];
    if (cats.length < 2) {
      filters.hidden = true;
      return;
    }
    const make = (value, label) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "hx-gallery__filter";
      b.textContent = label;
      b.dataset.filter = value;
      b.setAttribute("aria-pressed", value === "all");
      b.addEventListener("click", () => {
        filters.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", x === b));
        visible = value === "all" ? all : all.filter((m) => m.categoria === value);
        renderGrid();
      });
      return b;
    };
    filters.replaceChildren(make("all", "Todo"), ...cats.map((c) => make(c, GALLERY_LABELS[c] || c)));
  }

  function renderGrid() {
    grid.replaceChildren(
      ...visible.map((item, i) => {
        const li = document.createElement("li");
        li.className = "hx-gallery__item" + (item.tipo === "video" ? " is-video" : "");
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "hx-gallery__open";
        btn.setAttribute("aria-label", "Ver en grande: " + (item.alt || "foto " + (i + 1)));
        btn.append(mediaEl(item, { thumb: true }));
        if (item.tipo === "video") {
          const icon = document.createElement("span");
          icon.className = "hx-gallery__play";
          icon.innerHTML = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>';
          btn.append(icon);
          btn.addEventListener("mouseenter", () => btn.querySelector("video").play().catch(() => {}));
          btn.addEventListener("mouseleave", () => btn.querySelector("video").pause());
        }
        if (item.alt) {
          const cap = document.createElement("span");
          cap.className = "hx-gallery__caption";
          cap.textContent = item.alt;
          btn.append(cap);
        }
        btn.addEventListener("click", () => open(i));
        li.append(btn);
        return li;
      })
    );
  }

  function show(index) {
    current = (index + visible.length) % visible.length;
    const item = visible[current];
    stage.replaceChildren(mediaEl(item, { thumb: false }));
    caption.textContent = item.alt || "";
    counter.textContent = `${current + 1} / ${visible.length}`;
    const single = visible.length < 2;
    dialog.querySelector(".hx-lightbox__prev").hidden = single;
    dialog.querySelector(".hx-lightbox__next").hidden = single;
    // precargar vecinas
    [current + 1, current - 1].forEach((j) => {
      const n = visible[(j + visible.length) % visible.length];
      if (n && n.tipo !== "video") new Image().src = n.src;
    });
  }

  function open(index) {
    show(index);
    dialog.showModal();
    document.documentElement.classList.add("hx-no-scroll");
  }

  function close() {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (dialog.open) dialog.close();
  }

  dialog.addEventListener("close", () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    stage.replaceChildren();
    document.documentElement.classList.remove("hx-no-scroll");
  });
  dialog.querySelector(".hx-lightbox__close").addEventListener("click", close);
  dialog.querySelector(".hx-lightbox__prev").addEventListener("click", () => show(current - 1));
  dialog.querySelector(".hx-lightbox__next").addEventListener("click", () => show(current + 1));
  // <dialog> no puede ir a pantalla completa: se usa el contenedor interior
  const inner = dialog.querySelector(".hx-lightbox__inner");
  const fullBtn = dialog.querySelector(".hx-lightbox__full");
  if (!document.fullscreenEnabled) fullBtn.hidden = true;
  fullBtn.addEventListener("click", () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else inner.requestFullscreen().catch((err) => console.warn("Pantalla completa no disponible", err));
  });
  // clic fuera de la foto cierra
  dialog.addEventListener("click", (e) => {
    if (swiped) {
      swiped = false;
      return;
    }
    if (e.target === dialog || e.target === inner || e.target === stage) close();
  });
  dialog.addEventListener("keydown", (e) => {
    // dejar que las flechas controlen el video cuando tiene el foco
    if (e.target instanceof HTMLMediaElement) return;
    if (e.key === "ArrowRight") show(current + 1);
    if (e.key === "ArrowLeft") show(current - 1);
  });
  // deslizar con el dedo
  let startX = null;
  let startY = 0;
  let swiped = false;
  stage.addEventListener("pointerdown", (e) => {
    startX = e.clientX;
    startY = e.clientY;
  });
  stage.addEventListener("pointerup", (e) => {
    if (startX == null) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    startX = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      swiped = true;
      show(current + (dx < 0 ? 1 : -1));
    }
  });

  renderFilters();
  renderGrid();
}

// ===== ANIMACIONES LOGO HACHA =====
function initAxeLogoAnimations() {
  // Animación inicial del logo de texto al cargar
  const logoText = document.querySelector(".logo-text");
  const logoLeft = document.querySelector(".logo-left");
  const logoRight = document.querySelector(".logo-right");
  const logoImage = document.querySelector(".logo-image-container");

  if (logoText && logoLeft && logoRight) {
    // Animación de entrada espectacular al cargar la página
    gsap.set([logoLeft, logoRight], {
      opacity: 0,
      y: 20,
      scale: 0.8,
    });

    // Animación secuencial de entrada
    const logoTl = gsap.timeline({ delay: 0.5 });

    logoTl
      .to([logoLeft, logoRight], {
        duration: 0.8,
        opacity: 1,
        y: 0,
        scale: 1,
        ease: "back.out(1.7)",
        stagger: 0.1,
      })
      .to(
        logoLeft,
        {
          duration: 0.4,
          x: -4,
          rotation: -1,
          ease: "power2.out",
        },
        "cut"
      )
      .to(
        logoRight,
        {
          duration: 0.4,
          x: 4,
          rotation: 1,
          ease: "power2.out",
        },
        "cut"
      )
      .to(
        [logoLeft, logoRight],
        {
          duration: 0.6,
          x: 0,
          rotation: 0,
          ease: "elastic.out(1, 0.5)",
        },
        "+=0.2"
      );

    // Efecto periódico sutil cada 8 segundos
    gsap.to(logoText, {
      duration: 0.3,
      scale: 1.02,
      repeat: -1,
      yoyo: true,
      repeatDelay: 8,
      ease: "power2.inOut",
    });
  }

  // Animación del logo imagen con entrada espectacular
  if (logoImage) {
    const image = logoImage.querySelector(".logo-main-image");
    const cutEffect = logoImage.querySelector(".axe-cut-effect");

    if (image && cutEffect) {
      // Estado inicial
      gsap.set(image, { scale: 0.8, opacity: 0, rotationY: 20 });
      gsap.set(cutEffect, { scaleY: 0, opacity: 0 });

      // Animación de entrada
      const imageTl = gsap.timeline({ delay: 1.2 });

      imageTl
        .to(image, {
          duration: 1.2,
          scale: 1,
          opacity: 1,
          rotationY: 0,
          ease: "power3.out",
        })
        .to(
          cutEffect,
          {
            duration: 0.6,
            scaleY: 1,
            opacity: 0.8,
            ease: "power2.out",
          },
          "+=0.3"
        )
        .to(
          cutEffect,
          {
            duration: 0.4,
            opacity: 0,
            ease: "power2.in",
          },
          "+=0.1"
        )
        .to(
          image,
          {
            duration: 0.3,
            scale: 1.02,
            ease: "power2.out",
          },
          "<0.1"
        )
        .to(image, {
          duration: 0.5,
          scale: 1,
          ease: "elastic.out(1, 0.3)",
        });
    }
  }

  // Animación especial cada 15 segundos con sonido visual
  setInterval(() => {
    if (logoText && !logoText.matches(":hover")) {
      // Efecto de corte automático sutil
      gsap.to(logoLeft, {
        duration: 0.2,
        x: -6,
        rotation: -1.5,
        ease: "power2.out",
      });

      gsap.to(logoRight, {
        duration: 0.2,
        x: 6,
        rotation: 1.5,
        ease: "power2.out",
      });

      // Volver a posición normal
      gsap.to([logoLeft, logoRight], {
        duration: 0.6,
        x: 0,
        rotation: 0,
        delay: 0.2,
        ease: "elastic.out(1, 0.4)",
      });
    }
  }, 15000);

  console.log("⚔️ Animaciones de logo hacha inicializadas");
}

// Botón para pausar o reanudar la cinta animada bajo la portada (WCAG 2.2.2)
document.addEventListener("DOMContentLoaded", () => {
  const tape = document.querySelector(".hx-tape");
  const toggle = tape && tape.querySelector(".hx-tape__toggle");
  if (!toggle) return;
  toggle.addEventListener("click", () => {
    const paused = tape.classList.toggle("is-paused");
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.setAttribute("aria-label", paused ? "Reanudar la cinta animada" : "Pausar la cinta animada");
    toggle.textContent = paused ? "▶" : "❚❚";
  });
});
