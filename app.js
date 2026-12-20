(() => {
  const S = window.SITE || {};
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reducir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 900px)").matches;
  const conGsap = !!(window.gsap && window.ScrollTrigger);
  document.body.classList.add("js");
  if (conGsap) gsap.registerPlugin(ScrollTrigger);

  /* ── Instagram ── */
  const dm = `https://ig.me/m/${S.instagram}`;
  $$(".dm").forEach((a) => (a.href = dm));
  $$("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Idioma (EN por defecto; ES si el navegador está en español o se eligió) ── */
  const html = document.documentElement;
  const pedido = new URLSearchParams(location.search).get("lang");
  let idioma = pedido || localStorage.getItem("void-lang") || ((navigator.language || "").toLowerCase().startsWith("es") ? "es" : "en");
  const ponerIdioma = (l) => {
    idioma = l === "es" ? "es" : "en";
    html.lang = idioma;
    localStorage.setItem("void-lang", idioma);
    $$("[data-set-lang]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.setLang === idioma)));
    if (conGsap) requestAnimationFrame(() => ScrollTrigger.refresh());
  };
  ponerIdioma(idioma);
  $$("[data-set-lang]").forEach((b) => b.addEventListener("click", () => ponerIdioma(b.dataset.setLang)));

  /* ── Menú celular ── */
  const btnMenu = $(".nav-menu"), menu = $("#menu");
  const ponerMenu = (abrir) => {
    document.body.classList.toggle("menu-abierto", abrir);
    btnMenu.setAttribute("aria-expanded", String(abrir));
    menu.setAttribute("aria-hidden", String(!abrir));
    if (lenis) abrir ? lenis.stop() : lenis.start();
  };
  btnMenu.addEventListener("click", () => ponerMenu(!document.body.classList.contains("menu-abierto")));
  $$("a", menu).forEach((a) => a.addEventListener("click", () => ponerMenu(false)));
  addEventListener("keydown", (e) => { if (e.key === "Escape") ponerMenu(false); });

  /* ── Scroll suave ── */
  let lenis = null;
  if (window.Lenis && conGsap && !celular && !reducir) {
    lenis = new Lenis({ duration: 1.15, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    const el = id.length > 1 && $(id);
    if (!el) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(el, { duration: 1.6 });
    else el.scrollIntoView({ behavior: reducir ? "auto" : "smooth" });
  }));

  /* ── Barra: fondo al bajar, se esconde scrolleando hacia abajo ── */
  const nav = $(".nav"), flot = $(".flotante");
  let ultY = 0;
  const alScroll = () => {
    const y = scrollY;
    nav.classList.toggle("fondo", y > innerHeight * 0.5);
    nav.classList.toggle("oculta", y > ultY && y > innerHeight && !document.body.classList.contains("menu-abierto"));
    flot.classList.toggle("on", y > innerHeight * 0.8);
    ultY = y;
  };
  addEventListener("scroll", alScroll, { passive: true });
  alScroll();

  /* ── Apertura: cuadros del video con el scroll ── */
  const F = S.frames, canvas = $(".hero-canvas"), ctx = canvas.getContext("2d");
  const base = celular ? F.cel : F.desk;
  const cuadros = new Array(F.total);
  let actual = 0, dibujado = -1;
  const url = (i) => `${base}${String(i + 1).padStart(3, "0")}${F.ext}`;
  const medir = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    dibujado = -1; dibujar(actual);
  };
  const cercano = (i) => {
    for (let d = 0; d < F.total; d++) {
      if (cuadros[i - d] && cuadros[i - d].complete && cuadros[i - d].naturalWidth) return cuadros[i - d];
      if (cuadros[i + d] && cuadros[i + d].complete && cuadros[i + d].naturalWidth) return cuadros[i + d];
    }
    return null;
  };
  function dibujar(i) {
    const img = cercano(i);
    if (!img || i === dibujado && img === dibujar.ult) return;
    const cw = canvas.width, ch = canvas.height, iw = img.naturalWidth, ih = img.naturalHeight;
    const esc = Math.max(cw / iw, ch / ih);
    const w = iw * esc, h = ih * esc;
    // en compu la mano queda a la derecha; en celu centrada
    const x = celular ? (cw - w) / 2 : Math.min(0, Math.max(cw - w, (cw - w) * 0.5));
    ctx.fillStyle = "#050505"; ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, x, (ch - h) / 2, w, h);
    dibujado = i; dibujar.ult = img;
  }
  const cargar = (i) => new Promise((res) => {
    const im = new Image();
    im.decoding = "async";
    im.onload = im.onerror = () => res(im);
    im.src = url(i);
    cuadros[i] = im;
  });

  // carga: primero 1 de cada 8 (para tener todo el recorrido), después el resto
  const orden = [];
  for (let i = 0; i < F.total; i += 8) orden.push(i);
  for (let i = 0; i < F.total; i++) if (i % 8) orden.push(i);
  const primeros = Math.ceil(F.total / 8);
  const num = $(".carga-num span");
  let cargados = 0;
  const listo = () => { document.body.classList.add("listo"); entrada(); };
  let yaListo = false;
  const marcar = () => {
    cargados++;
    const p = Math.min(100, Math.round((cargados / primeros) * 100));
    if (num) num.textContent = String(p).padStart(3, "0");
    if (cargados === 1) medir();
    if (cargados >= primeros && !yaListo) { yaListo = true; setTimeout(listo, 350); }
  };
  (async () => {
    // tandas de 6 en paralelo
    for (let k = 0; k < orden.length; k += 6) {
      await Promise.all(orden.slice(k, k + 6).map((i) => cargar(i).then(() => { marcar(); if (Math.abs(i - actual) < 8) dibujar(actual); })));
    }
  })();
  setTimeout(() => { if (!yaListo) { yaListo = true; listo(); } }, 6000);
  addEventListener("resize", medir);

  const momentos = $$(".momento"), barra = $(".hero-barra i");
  if (conGsap) {
    ScrollTrigger.create({
      trigger: ".hero", start: "top top", end: "bottom bottom", scrub: true,
      onUpdate: (st) => {
        const p = st.progress;
        actual = Math.min(F.total - 1, Math.round(p * (F.total - 1)));
        dibujar(actual);
        barra.style.transform = `scaleX(${p})`;
      },
    });
    // momentos de texto: m1 0–0.26, m2 0.33–0.6, m3 0.68–1
    const tl = gsap.timeline({ scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom bottom", scrub: 0.6 } });
    tl.fromTo(momentos[0], { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: -60, duration: 0.08, ease: "none", immediateRender: false }, 0.2)
      .fromTo(momentos[1], { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: "none" }, 0.32)
      .to(momentos[1], { autoAlpha: 0, y: -60, duration: 0.08, ease: "none" }, 0.56)
      .fromTo(momentos[2], { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 0.08, ease: "none" }, 0.68)
      .to({}, { duration: 0.24 }, 0.76);
    if (!celular) gsap.set(momentos, { yPercent: -50 });
  } else {
    momentos.forEach((m) => { m.style.opacity = 1; m.style.visibility = "visible"; m.style.position = "relative"; });
  }

  /* ── Entrada después de la carga ── */
  function entrada() {
    if (!conGsap || reducir) return;
    gsap.from(".m1 .etq, .m1 .hero-tit > *, .m1 .m1-bajada, .m1 .scroll-hint", { y: 80, autoAlpha: 0, duration: 1.3, stagger: 0.1, ease: "expo.out", delay: 0.2 });
    gsap.from(".nav > *", { y: -30, autoAlpha: 0, duration: 1, stagger: 0.08, ease: "expo.out", delay: 0.5 });
  }

  /* ── Videos automáticos (solo cuando se ven) ── */
  const verVideo = new IntersectionObserver((es) => es.forEach((e) => {
    const v = e.target;
    if (e.isIntersecting) {
      if (!v.getAttribute("src") && v.dataset.src) v.src = v.dataset.src;
      if (!reducir) v.play().then(() => v.classList.add("vivo")).catch(() => {});
    } else if (!v.paused) v.pause();
  }), { threshold: 0.15, rootMargin: "0px 30% 0px 30%" });
  $$("video.auto, .pieza video").forEach((v) => verVideo.observe(v));

  if (!conGsap) return;

  /* ── Manifiesto: palabras que se encienden ── */
  $$(".manif").forEach((p) => {
    const nodos = [...p.childNodes];
    p.innerHTML = "";
    nodos.forEach((n) => {
      if (n.nodeType === 3) {
        n.textContent.split(/(\s+)/).forEach((t) => {
          if (!t) return;
          if (/^\s+$/.test(t)) p.append(t);
          else { const s = document.createElement("span"); s.className = "pal"; s.textContent = t; p.append(s); }
        });
      } else { n.classList.add("pal"); p.append(n); }
    });
    gsap.to($$(".pal", p), {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: p, start: "top 78%", end: "bottom 45%", scrub: true },
    });
  });
  gsap.fromTo(".retrato img", { yPercent: -9 }, { yPercent: 0, ease: "none", scrollTrigger: { trigger: ".retrato", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.fromTo(".identidad-fondo", { yPercent: -8 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".identidad", start: "top bottom", end: "bottom top", scrub: true } });

  /* ── Trabajos: galería horizontal fijada ── */
  const pista = $(".pista"), piezas = $$(".pieza:not(.pieza-fin)"), nTrab = $(".trab-n");
  const recorrido = () => Math.max(0, pista.scrollWidth - innerWidth);
  gsap.to(pista, {
    x: () => -recorrido(), ease: "none",
    scrollTrigger: {
      trigger: ".trabajos", pin: ".trab-pin", start: "top top", end: () => "+=" + recorrido(),
      scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: (st) => { nTrab.textContent = String(Math.min(piezas.length, 1 + Math.floor(st.progress * piezas.length))).padStart(2, "0"); },
    },
  });

  /* ── Lab ── */
  gsap.from(".lab-tit .linea > *", { yPercent: 105, duration: 1.4, stagger: 0.12, ease: "expo.out", scrollTrigger: { trigger: ".lab-tit", start: "top 82%" } });
  gsap.fromTo(".lab-foto img", { yPercent: 10 }, { yPercent: -6, ease: "none", scrollTrigger: { trigger: ".lab-grid", start: "top bottom", end: "bottom top", scrub: true } });

  /* ── Estilos: acordeón ── */
  const ests = $$(".est");
  const activar = (e) => ests.forEach((x) => x.classList.toggle("activo", x === e));
  ests.forEach((e) => {
    e.addEventListener("mouseenter", () => !celular && activar(e));
    e.addEventListener("click", () => activar(e));
    e.addEventListener("focus", () => activar(e));
  });

  /* ── Academy y reserva ── */
  gsap.fromTo(".academy-fondo", { yPercent: -6 }, { yPercent: 6, ease: "none", scrollTrigger: { trigger: ".academy", start: "top bottom", end: "bottom top", scrub: true } });
  gsap.fromTo(".reserva-tit", { scale: 0.82, autoAlpha: 0.2 }, { scale: 1, autoAlpha: 1, ease: "none", scrollTrigger: { trigger: ".reserva", start: "top 85%", end: "top 15%", scrub: true } });
  $$(".cab, .academy-tit, .academy-lead, .academy .boton, .pasos li, .identidad-pie p, .lab-texto > *, .est").forEach((el) => {
    gsap.from(el, { y: 40, autoAlpha: 0, duration: 1.1, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
  });

  /* ── Visor ── */
  const visor = $(".visor"), vm = $(".visor-media"), vi = $(".visor-info");
  const cerrar = () => { vm.innerHTML = ""; visor.close(); lenis && lenis.start(); };
  piezas.forEach((p) => p.addEventListener("click", () => {
    if (!visor.showModal) return;
    vm.innerHTML = "";
    if (p.dataset.video) {
      const v = document.createElement("video");
      Object.assign(v, { src: p.dataset.video, poster: p.dataset.src, muted: true, loop: true, playsInline: true, autoplay: true });
      vm.append(v);
    } else {
      const im = new Image(); im.src = p.dataset.src; im.alt = $("strong", p).textContent; vm.append(im);
    }
    const sm = $$("small", p).find((s) => s.dataset.l === idioma);
    vi.textContent = `${$("b", p).textContent} — ${$("strong", p).textContent} · ${sm ? sm.textContent : ""}`;
    visor.showModal();
    lenis && lenis.stop();
  }));
  $(".visor-cerrar").addEventListener("click", cerrar);
  visor.addEventListener("click", (e) => { if (e.target === visor || e.target === vm) cerrar(); });
  visor.addEventListener("cancel", (e) => { e.preventDefault(); cerrar(); });

  /* ── Cursor ── */
  const cursor = $(".cursor");
  if (matchMedia("(hover: hover) and (min-width: 901px)").matches) {
    const txt = $(".cursor-txt");
    let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; cursor.classList.add("on"); });
    document.addEventListener("mouseleave", () => cursor.classList.remove("on"));
    gsap.ticker.add(() => { cx += (x - cx) * 0.2; cy += (y - cy) * 0.2; cursor.style.transform = `translate3d(${cx}px,${cy}px,0)`; });
    const grande = (t) => { txt.textContent = t; cursor.classList.add("grande"); };
    const chico = () => cursor.classList.remove("grande");
    piezas.forEach((p) => { p.addEventListener("mouseenter", () => grande(idioma === "es" ? "Ver" : "View")); p.addEventListener("mouseleave", chico); });
    $$("[data-cursor]").forEach((a) => { a.addEventListener("mouseenter", () => grande(a.dataset.cursor)); a.addEventListener("mouseleave", chico); });
  }

  addEventListener("load", () => ScrollTrigger.refresh());
})();
