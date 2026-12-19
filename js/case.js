// Páginas de portfólio (cases/*.html). Usa os mesmos padrões de movimento do main.js;
// sem GSAP ou com movimento reduzido, tudo continua legível e navegável.
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouch = window.matchMedia("(pointer: coarse)").matches;
  const g = window.gsap;
  const ST = window.ScrollTrigger;
  const motion = Boolean(g && ST && !reduceMotion);
  const plugins = [ST, window.ScrollToPlugin, window.SplitText].filter(Boolean);
  if (g && plugins.length) g.registerPlugin(...plugins);
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const INTRO_DELAY = reduceMotion ? 0 : 0.95; // espera a cortina de entrada (case.css)

  document.querySelectorAll("[data-year]").forEach(node => { node.textContent = new Date().getFullYear(); });

  initScrollbar();
  initNavbar();
  initMobileMenu();
  initAnchors();
  initMagnetic();
  initSpotlight();
  initCaseTag();
  initParticles();
  initFloatingWhatsApp();
  initHero();
  initStage();
  initGallery();
  initReveals();
  initCounters();
  window.addEventListener("load", () => ST?.refresh());
  scrollToInitialHash();

  function scrollToY(y, duration = 1) {
    if (motion && window.ScrollToPlugin) g.to(window, { duration, scrollTo: { y, autoKill: true }, ease: "power3.inOut" });
    else window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
  }

  function scrollToElement(target) {
    if (!target) return;
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
    const y = target.id === "inicio" ? 0 : target.getBoundingClientRect().top + window.scrollY;
    scrollToY(y);
  }

  function scrollToInitialHash() {
    let target = null;
    try { target = window.location.hash ? document.getElementById(decodeURIComponent(window.location.hash.slice(1))) : null; } catch (error) { /* fragmento inválido */ }
    if (!target) return;
    window.setTimeout(() => { ST?.refresh(); window.scrollTo(0, target.getBoundingClientRect().top + window.scrollY); }, 60);
  }

  function initAnchors() {
    document.querySelectorAll('a[href^="#"]').forEach(link => link.addEventListener("click", event => {
      const id = link.getAttribute("href").slice(1);
      const target = id && document.getElementById(id);
      if (!target || link.closest(".mobile-menu")) return;
      event.preventDefault();
      scrollToElement(target);
      history.replaceState(null, "", `#${id}`);
    }));
  }

  function bidirectional(trigger, start = "top 88%", end = "bottom 12%") {
    return { trigger, start, end, toggleActions: "play reverse play reverse", invalidateOnRefresh: true };
  }

  function initScrollbar() {
    const bar = $(".site-scrollbar");
    const thumb = bar?.querySelector(".site-scrollbar-thumb");
    if (!bar || !thumb) return;
    let frame = 0, dirty = true, metrics = { maxScroll: 0, maxTop: 0, thumbHeight: 0 }, drag = null;
    const nativeTop = () => window.scrollY || document.documentElement.scrollTop || 0;
    const currentTop = () => drag?.scrollTop ?? nativeTop();
    const place = (top) => {
      const clamped = Math.min(metrics.maxScroll, Math.max(0, top));
      thumb.style.transform = `translate3d(0,${metrics.maxScroll ? clamped / metrics.maxScroll * metrics.maxTop : 0}px,0)`;
      bar.setAttribute("aria-valuenow", String(Math.round(clamped)));
    };
    const setTop = (value) => {
      const target = Math.min(metrics.maxScroll, Math.max(0, value));
      if (drag) drag.scrollTop = target;
      window.scrollTo(0, target); place(target); ST?.update();
    };
    const update = () => {
      frame = 0;
      if (!dirty) { place(currentTop()); return; }
      dirty = false;
      const viewport = window.innerHeight;
      const height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
      const maxScroll = Math.max(0, height - viewport);
      const thumbHeight = maxScroll ? Math.min(viewport, Math.max(58, viewport * viewport / height)) : viewport;
      metrics = { maxScroll, maxTop: Math.max(0, viewport - thumbHeight), thumbHeight };
      thumb.style.height = `${thumbHeight}px`;
      place(currentTop());
      bar.classList.toggle("is-hidden", maxScroll <= 0);
      bar.tabIndex = maxScroll > 0 ? 0 : -1;
      bar.setAttribute("aria-valuemax", String(Math.round(maxScroll)));
    };
    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    const measure = () => { dirty = true; request(); };
    const fromPointer = (clientY) => {
      if (!drag || !metrics.maxTop) return;
      const top = Math.min(metrics.maxTop, Math.max(0, clientY - bar.getBoundingClientRect().top - drag.offsetY));
      setTop(top / metrics.maxTop * metrics.maxScroll);
    };
    bar.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 || !metrics.maxScroll) return;
      const rect = thumb.getBoundingClientRect();
      const onThumb = event.clientY >= rect.top && event.clientY <= rect.bottom;
      drag = { pointerId: event.pointerId, offsetY: onThumb ? event.clientY - rect.top : metrics.thumbHeight / 2, scrollTop: nativeTop() };
      document.documentElement.classList.add("is-scrollbar-dragging"); thumb.classList.add("is-dragging");
      bar.setPointerCapture?.(event.pointerId); fromPointer(event.clientY); event.preventDefault();
    });
    bar.addEventListener("pointermove", (event) => { if (drag && event.pointerId === drag.pointerId) { fromPointer(event.clientY); event.preventDefault(); } });
    const stop = (event) => {
      if (event?.pointerId !== undefined && drag && event.pointerId !== drag.pointerId) return;
      drag = null; document.documentElement.classList.remove("is-scrollbar-dragging"); thumb.classList.remove("is-dragging"); request();
    };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(type => bar.addEventListener(type, stop));
    window.addEventListener("blur", stop);
    bar.addEventListener("keydown", (event) => {
      const steps = { ArrowUp: -60, ArrowDown: 60, PageUp: -innerHeight * .85, PageDown: innerHeight * .85, Home: -metrics.maxScroll, End: metrics.maxScroll };
      if (!(event.key in steps)) return;
      event.preventDefault(); setTop(currentTop() + steps[event.key]);
    });
    update();
    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", measure);
    window.addEventListener("load", measure);
    ST?.addEventListener("refresh", measure);
    if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body);
  }

  function initNavbar() {
    const nav = $(".navbar");
    const sections = $$("main > [data-theme]");
    if (!nav || !sections.length) return;
    let probe = 39, frame = 0;
    const update = () => {
      frame = 0;
      const current = sections.findLast(section => { const rect = section.getBoundingClientRect(); return rect.top <= probe && rect.bottom > probe; });
      nav.classList.toggle("is-dark", current?.dataset.theme !== "light");
    };
    const measure = () => { probe = Math.min(innerHeight - 1, Math.max(1, nav.getBoundingClientRect().height * .5)); update(); };
    measure();
    window.addEventListener("scroll", () => { if (!frame) frame = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener("resize", measure);
    ST?.addEventListener("refresh", measure);
  }

  function isolateDialog(dialog) {
    const siblings = [...document.body.children].filter(element => element !== dialog && !element.matches("script,style"));
    const states = siblings.map(element => element.inert);
    siblings.forEach(element => { element.inert = true; });
    return () => siblings.forEach((element, index) => { element.inert = states[index]; });
  }

  function trapDialogFocus(event, dialog) {
    if (event.key !== "Tab") return;
    const controls = $$('a[href],button:not([disabled])', dialog).filter(element => element.getClientRects().length);
    const index = controls.indexOf(document.activeElement);
    if (event.shiftKey && index <= 0) { event.preventDefault(); controls.at(-1)?.focus(); }
    else if (!event.shiftKey && (index === -1 || index === controls.length - 1)) { event.preventDefault(); controls[0]?.focus(); }
  }

  function initMobileMenu() {
    const menu = $(".mobile-menu"), open = $(".menu-toggle"), close = $(".menu-close");
    if (!menu || !open || !close) return;
    const links = $$(".mobile-links a, .mobile-brand, .mobile-symbol-home");
    let timeline = null, restore = () => {}, closing = false;
    if (g && !reduceMotion) {
      timeline = g.timeline({ paused: true, defaults: { ease: "power4.out" } })
        .set(menu, { visibility: "visible", pointerEvents: "auto" })
        .to(menu, { opacity: 1, clipPath: "inset(0% 0% 0% 0%)", duration: .75 })
        .from(".mobile-links a", { yPercent: 105, opacity: 0, stagger: .045, duration: .65 }, "-=.4")
        .from(".mobile-menu-foot", { y: 18, opacity: 0, duration: .5 }, "-=.45");
    }
    const show = () => {
      closing = false;
      timeline?.eventCallback("onReverseComplete", null);
      menu.inert = false; menu.classList.add("is-open"); menu.setAttribute("aria-hidden", "false"); open.setAttribute("aria-expanded", "true"); document.body.classList.add("menu-open");
      if (timeline) { g.set(menu, { opacity: 0, clipPath: "inset(0% 0% 100% 0%)" }); timeline.restart(); }
      close.focus({ preventScroll: true });
      restore = isolateDialog(menu);
    };
    const hide = (event) => {
      if (closing) return;
      const href = event?.currentTarget?.getAttribute?.("href") || "";
      const target = href.startsWith("#") ? document.getElementById(href.slice(1)) : null;
      if (target) event.preventDefault();
      closing = true;
      const done = () => {
        restore();
        menu.inert = true; menu.classList.remove("is-open"); menu.setAttribute("aria-hidden", "true"); open.setAttribute("aria-expanded", "false"); document.body.classList.remove("menu-open"); closing = false;
        if (target) scrollToElement(target); else if (menu.contains(document.activeElement) || !event) open.focus({ preventScroll: true });
      };
      // Links para outra página seguem a navegação normal.
      if (href && !target) { done(); return; }
      if (timeline) timeline.reverse().eventCallback("onReverseComplete", done); else done();
    };
    open.addEventListener("click", show);
    close.addEventListener("click", () => hide());
    links.forEach(link => link.addEventListener("click", hide));
    document.addEventListener("keydown", (event) => {
      if (!menu.classList.contains("is-open")) return;
      if (event.key === "Escape") { event.preventDefault(); hide(); } else trapDialogFocus(event, menu);
    });
    window.matchMedia("(min-width: 993px)").addEventListener("change", event => { if (event.matches && menu.classList.contains("is-open")) hide(); });
  }

  function initMagnetic() {
    if (isTouch || reduceMotion || !g) return;
    $$(".magnetic").forEach((button) => {
      button.addEventListener("mousemove", (event) => {
        const rect = button.getBoundingClientRect();
        g.to(button, { x: (event.clientX - rect.left - rect.width / 2) * .1, y: (event.clientY - rect.top - rect.height / 2) * .14, duration: .35, ease: "power3.out" });
      });
      button.addEventListener("mouseleave", () => g.to(button, { x: 0, y: 0, duration: .6, ease: "power3.out" }));
    });
  }

  function initSpotlight() {
    $$(".project-card, .case-highlight").forEach(card => {
      let frame = 0, x = 0, y = 0;
      card.addEventListener("pointermove", event => {
        x = event.clientX; y = event.clientY;
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--spot-x", `${(x - rect.left) / rect.width * 100}%`);
          card.style.setProperty("--spot-y", `${(y - rect.top) / rect.height * 100}%`);
        });
      }, { passive: true });
    });
  }

  function initCaseTag() {
    const tag = $(".case-tag");
    const cards = $$("a.project-card");
    if (!tag || !cards.length || isTouch || !window.matchMedia("(hover: hover)").matches) return;
    const label = tag.querySelector("b");
    let mx = -200, my = -200, x = -200, y = -200, frame = 0;
    const tick = () => {
      x += (mx - x) * .22; y += (my - y) * .22;
      tag.style.transform = `translate3d(${x}px,${y}px,0)`;
      frame = Math.abs(mx - x) > .5 || Math.abs(my - y) > .5 ? requestAnimationFrame(tick) : 0;
    };
    cards.forEach(card => {
      card.addEventListener("pointerenter", (event) => {
        mx = x = event.clientX; my = y = event.clientY;
        label.textContent = card.matches(".project-card-feature") ? "Ver projeto" : "Começar um projeto";
        tag.classList.toggle("is-light", card.matches(".project-card-feature"));
        tag.classList.add("is-on");
        if (!frame) frame = requestAnimationFrame(tick);
      });
      card.addEventListener("pointermove", (event) => { mx = event.clientX; my = event.clientY; if (!frame) frame = requestAnimationFrame(tick); }, { passive: true });
      card.addEventListener("pointerleave", () => tag.classList.remove("is-on"));
    });
  }

  function initParticles() {
    if (reduceMotion) return;
    $$(".particles-canvas").forEach(canvas => {
      const context = canvas.getContext("2d");
      if (!context) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const state = { width: 0, height: 0 };
      const pointer = { x: -9999, y: -9999 };
      let particles = [], frame = 0, visible = false;
      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        state.width = rect.width; state.height = rect.height;
        canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
        context.setTransform(dpr, 0, 0, dpr, 0, 0);
        particles = Array.from({ length: Math.min(55, Math.max(24, Math.floor(state.width / 28))) }, () => ({ x: Math.random() * state.width, y: Math.random() * state.height, vx: (Math.random() - .5) * .07, vy: (Math.random() - .5) * .07, radius: Math.random() * .8 + .3, alpha: Math.random() * .22 + .06 }));
      };
      const draw = () => {
        context.clearRect(0, 0, state.width, state.height);
        particles.forEach(p => {
          const dx = p.x - pointer.x, dy = p.y - pointer.y, distance = Math.hypot(dx, dy);
          if (distance < 100 && distance) { p.x += dx / distance * .07; p.y += dy / distance * .07; }
          p.x = (p.x + p.vx + state.width) % state.width; p.y = (p.y + p.vy + state.height) % state.height;
          context.beginPath(); context.arc(p.x, p.y, p.radius, 0, Math.PI * 2); context.fillStyle = `rgba(255,255,255,${p.alpha})`; context.fill();
        });
        frame = requestAnimationFrame(draw);
      };
      const sync = () => { cancelAnimationFrame(frame); frame = 0; if (visible && !document.hidden) frame = requestAnimationFrame(draw); };
      resize();
      window.addEventListener("resize", resize);
      canvas.parentElement.addEventListener("pointermove", (event) => { const rect = canvas.getBoundingClientRect(); pointer.x = event.clientX - rect.left; pointer.y = event.clientY - rect.top; }, { passive: true });
      document.addEventListener("visibilitychange", sync);
      if (window.IntersectionObserver) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
      else { visible = true; sync(); }
    });
  }

  function initFloatingWhatsApp() {
    const link = $(".whatsapp-float");
    if (!link) return;
    const controls = $$(".case-end a, .footer a");
    let frame = 0;
    const update = () => {
      frame = 0;
      const own = link.getBoundingClientRect();
      const safeBottom = parseFloat(getComputedStyle(link).bottom) || 20;
      const rects = controls.map(control => control.getBoundingClientRect()).filter(rect => rect.width && rect.top < innerHeight && rect.bottom > 0);
      let bottom = innerHeight - safeBottom, top = bottom - own.height;
      for (let i = 0; i <= rects.length; i++) {
        const hit = rects.find(rect => rect.right > own.left && rect.left < own.right && rect.bottom > top - 8 && rect.top < bottom + 8);
        if (!hit) break;
        bottom = hit.top - 8; top = bottom - own.height;
      }
      link.style.transform = `translateY(${Math.min(0, bottom - (innerHeight - safeBottom))}px)`;
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
  }

  function initHero() {
    const hero = $(".lp-hero");
    if (!hero || !motion) return;
    const lines = $$(".lp-hero-title > span", hero);
    const chars = window.SplitText ? lines.flatMap(line => new window.SplitText(line, { type: "words,chars", wordsClass: "lp-word", charsClass: "bh-char", aria: "none" }).chars) : lines;
    lines.forEach(line => line.setAttribute("aria-hidden", "true"));
    g.set(chars, { yPercent: 115, rotationX: -70, opacity: 0, filter: "blur(14px)", transformOrigin: "50% 100%" });
    g.timeline({ delay: INTRO_DELAY, defaults: { ease: "power4.out" } })
      .from(".navbar", { y: -20, opacity: 0, duration: .55 }, 0)
      .from(".lp-breadcrumb", { y: 16, opacity: 0, duration: .6 }, .05)
      .to(chars, { yPercent: 0, rotationX: 0, opacity: 1, filter: "blur(0px)", duration: .9, stagger: .022, onComplete: () => g.set(chars, { clearProps: "transform,opacity,filter" }) }, .12)
      .from(".lp-hero-lead", { y: 22, opacity: 0, duration: .7 }, .6)
      .from(".lp-hero-actions > *", { y: 20, opacity: 0, stagger: .08, duration: .6 }, .7)
      .from(".lp-hero-tags li", { y: 14, opacity: 0, stagger: .04, duration: .5 }, .8)
      .from(".lp-marquee", { opacity: 0, duration: 1 }, .8)
      .from(".lp-hero-symbol", { opacity: 0, scale: .9, duration: 1.6, ease: "power3.out" }, 0);
    const scrub = { trigger: hero, start: "top top", end: "bottom top", scrub: true };
    g.to(".lp-hero-inner", { yPercent: -10, opacity: .15, ease: "none", scrollTrigger: scrub });
    g.to(".lp-hero-symbol", { rotation: 4, yPercent: -62, ease: "none", scrollTrigger: scrub });
  }

  function initStage() {
    const pin = $(".case-stage-pin");
    const devices = $(".case-devices");
    if (!pin || !devices) return;
    const screens = $$("[data-screen]", devices);
    const laptop = $(".laptop-screen", devices);
    const chapters = $$(".case-chapter");
    const bar = $(".case-stage-progress");
    // Posição (em px da captura de 1440 x 4700) em que cada capítulo começa; 3800 = rolagem máxima.
    const marks = chapters.map(chapter => Math.min(1, Number(chapter.dataset.chapter) / 3800));
    let active = -1;
    const setActive = (progress) => {
      let index = 0;
      // Troca o capítulo quando a seção chega perto do meio da tela do notebook.
      marks.forEach((mark, i) => { if (progress + .09 >= mark) index = i; });
      bar?.style.setProperty("--stage-progress", progress.toFixed(4));
      if (index === active) return;
      active = index;
      chapters.forEach((chapter, i) => {
        chapter.classList.toggle("is-active", i === index);
        if (i === index) chapter.setAttribute("aria-current", "step"); else chapter.removeAttribute("aria-current");
      });
    };
    const render = (progress) => {
      screens.forEach(screen => {
        const image = screen.querySelector("img");
        const max = Math.max(0, image.offsetHeight - screen.clientHeight);
        image.style.transform = `translate3d(0,${(-max * progress).toFixed(1)}px,0)`;
      });
      setActive(progress);
    };

    if (!motion) {
      // Sem animação: as telas rolam por toque/roda e os capítulos levam a cada seção.
      laptop?.addEventListener("scroll", () => {
        const max = laptop.scrollHeight - laptop.clientHeight;
        setActive(max ? laptop.scrollTop / max : 0);
      }, { passive: true });
      chapters.forEach((chapter, i) => chapter.addEventListener("click", () => {
        screens.forEach(screen => screen.scrollTo({ top: marks[i] * (screen.scrollHeight - screen.clientHeight), behavior: reduceMotion ? "auto" : "smooth" }));
        setActive(marks[i]);
      }));
      setActive(0);
      return;
    }

    devices.classList.add("is-scrubbed");
    let target = 0, current = 0, frame = 0;
    const loop = () => {
      current += (target - current) * .14;
      if (Math.abs(target - current) < .0005) current = target;
      render(current);
      frame = current === target ? 0 : requestAnimationFrame(loop);
    };
    const go = (value) => { target = value; if (!frame) frame = requestAnimationFrame(loop); };
    const canPin = () => innerHeight >= 560;
    let trigger = null;
    const build = () => {
      trigger?.kill(true);
      trigger = canPin()
        ? ST.create({ trigger: pin, start: "top top", end: () => `+=${Math.round(innerHeight * 2.4)}`, pin: true, anticipatePin: 1, invalidateOnRefresh: true, onUpdate: self => go(self.progress) })
        : ST.create({ trigger: devices, start: "top 85%", end: "bottom 15%", invalidateOnRefresh: true, onUpdate: self => go(self.progress) });
    };
    build();
    let pinned = canPin();
    window.addEventListener("resize", () => { if (canPin() !== pinned) { pinned = canPin(); build(); ST.refresh(); } });
    chapters.forEach((chapter, i) => chapter.addEventListener("click", () => {
      if (!trigger) return;
      scrollToY(trigger.start + marks[i] * (trigger.end - trigger.start) + 2, .9);
    }));
    $$("img", devices).forEach(image => image.addEventListener("load", () => render(current)));
    render(0);

    g.from(".device-laptop", { y: 80, rotationX: 14, opacity: 0, transformPerspective: 1400, transformOrigin: "50% 100%", duration: 1.2, ease: "power3.out", scrollTrigger: bidirectional(".case-stage", "top 80%", "bottom top") });
    g.from(".device-phone", { y: 120, x: 30, opacity: 0, duration: 1.2, delay: .15, ease: "power3.out", scrollTrigger: bidirectional(".case-stage", "top 80%", "bottom top") });
  }

  function initGallery() {
    const section = $(".case-gallery");
    const track = $(".case-gallery-track");
    const viewport = $(".case-gallery-viewport");
    if (!section || !track || !motion) return;
    const media = g.matchMedia();
    media.add("(min-width: 701px) and (min-height: 560px)", () => {
      const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
      g.to(track, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: { trigger: ".case-gallery-pin", start: "top top", end: () => `+=${distance()}`, pin: true, scrub: .6, anticipatePin: 1, invalidateOnRefresh: true }
      });
      $$(".browser img", track).forEach(image => g.fromTo(image, { scale: 1.08 }, { scale: 1, ease: "none", scrollTrigger: { trigger: ".case-gallery-pin", start: "top top", end: () => `+=${distance()}`, scrub: true } }));
    });
    media.add("(min-width: 701px)", () => {
      $$(".case-phone").forEach((phone, i) => g.fromTo(phone, { y: i % 2 ? 90 : 30 }, { y: i % 2 ? -40 : -90, ease: "none", scrollTrigger: { trigger: ".case-phones", start: "top bottom", end: "bottom top", scrub: true } }));
    });
  }

  function initReveals() {
    if (!motion) return;
    const words = [
      ".lp-index-head .section-title", ".lp-index-head p:first-child", ".case-headline", ".case-stage-title",
      ".case-section-title", ".case-story-item h4", ".case-story-item p", ".case-quote p",
      ".case-highlights-head p", ".case-mobile-head p", ".case-end-title", ".case-end-shell > p"
    ].join(",");
    const prepare = (element) => {
      const split = window.SplitText ? new window.SplitText(element, { type: "words", wordsClass: "blur-word", aria: "none" }) : null;
      const isHeading = element.matches("h2,h3,h4,.case-headline,.case-quote p");
      const targets = split?.words?.length ? split.words : [element];
      g.set(targets, { y: -42, opacity: 0, filter: "blur(10px)" });
      g.to(targets, {
        keyframes: [{ y: 5, opacity: .5, filter: "blur(5px)", duration: .35, ease: "none" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: .35, ease: "none" }],
        stagger: isHeading ? .06 : .02,
        scrollTrigger: { ...bidirectional(element), pinnedContainer: element.closest(".case-stage-pin, .case-gallery-pin") || undefined }
      });
    };
    $$(words).forEach(prepare);

    // Uma animação por elemento, disparada quando ele mesmo entra na tela.
    const rise = (selector, { y = 56, scale = 1, columns = 1 } = {}) => {
      $$(selector).forEach((element, index) => {
        g.fromTo(element, { y, scale, opacity: 0 }, {
          y: 0, scale: 1, opacity: 1, duration: .9, ease: "power3.out", delay: (index % columns) * .08,
          scrollTrigger: bidirectional(element, "top 92%", "bottom 6%")
        });
      });
    };
    rise(".project-card", { scale: .98, columns: 2 });
    rise(".lp-index-count", { y: 30 });
    rise(".case-label", { y: 24 });
    rise(".case-meta > div", { y: 28, columns: 5 });
    rise(".case-visit", { y: 24 });
    rise(".case-highlight", { columns: 4 });
    rise(".case-numbers dl > div", { y: 36, columns: 4 });
    rise(".case-end-actions > *, .case-end-back", { y: 24, columns: 3 });
    if (window.matchMedia("(max-width: 700px)").matches) rise(".browser", { y: 30 });

    g.fromTo(".case-logo img", { clipPath: "inset(0 100% 0 0)", filter: "blur(16px) drop-shadow(0 1.5rem 4rem rgba(238,84,35,0))" }, {
      clipPath: "inset(0 0% 0 0)", filter: "blur(0px) drop-shadow(0 1.5rem 4rem rgba(238,84,35,.22))", duration: 1.4, ease: "power3.inOut",
      scrollTrigger: bidirectional(".case-logo", "top 85%", "bottom 5%")
    });
    g.to(".case-glow", { yPercent: 30, opacity: .5, ease: "none", scrollTrigger: { trigger: ".case-cover", start: "top bottom", end: "bottom top", scrub: true } });
    g.to(".case-end .contact-backdrop-symbol", { yPercent: -14, rotation: 2, ease: "none", scrollTrigger: { trigger: ".case-end", start: "top bottom", end: "bottom top", scrub: true } });
  }

  function initCounters() {
    const counters = $$("[data-count]");
    if (!counters.length || !motion) return;
    counters.forEach(counter => {
      const value = Number(counter.dataset.count);
      const state = { n: 0 };
      const render = () => { counter.textContent = String(Math.round(state.n)).padStart(2, "0"); };
      ST.create({
        trigger: counter, start: "top 90%",
        onEnter: () => g.fromTo(state, { n: 0 }, { n: value, duration: 1.4, ease: "power2.out", onUpdate: render }),
        onLeaveBack: () => { state.n = 0; render(); }
      });
      state.n = 0; render();
    });
  }
});
