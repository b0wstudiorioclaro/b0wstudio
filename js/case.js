// Páginas de portfólio (cases/*.html). Sem bibliotecas e sem trabalho por quadro:
// observadores do navegador decidem o estado e o CSS faz o movimento.
document.addEventListener("DOMContentLoaded", () => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  $$("[data-year]").forEach(node => { node.textContent = new Date().getFullYear(); });
  initMobileMenu();
  if (!window.IntersectionObserver) return;
  initNavbar();
  initReveals();
  initLaptop();
  initFloatingWhatsApp();

  // A cor da navbar segue a área sob ela; a mais interna (última no HTML) vence.
  function initNavbar() {
    const nav = $(".navbar");
    const areas = $$("main [data-theme]");
    if (!nav || !areas.length) return;
    let observer = null, height = 0;
    const observe = () => {
      if (innerHeight === height) return;
      height = innerHeight;
      observer?.disconnect();
      const probe = Math.round(nav.offsetHeight / 2);
      const under = new Set();
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) under.add(entry.target); else under.delete(entry.target); });
        const current = areas.findLast(area => under.has(area));
        if (current) nav.classList.toggle("is-dark", current.dataset.theme !== "light");
      }, { rootMargin: `-${probe}px 0px -${Math.max(0, height - probe - 1)}px 0px` });
      areas.forEach(area => observer.observe(area));
    };
    observe();
    window.addEventListener("resize", observe);
  }

  // Cada bloco entra quando já está numa altura confortável de leitura e se prepara de novo
  // só depois de sair por completo por baixo da tela: voltou, o efeito repete.
  function initReveals() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const enter = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting || entry.boundingClientRect.bottom < 0) entry.target.classList.add("is-in");
      else if (!entry.target.classList.contains("is-in")) hide(entry.target);
    }), { rootMargin: "0px 0px -20% 0px" });
    const leave = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting && entry.boundingClientRect.top >= innerHeight) { entry.target.classList.remove("is-in"); hide(entry.target); }
    }));
    const hide = element => element.classList.add(element.hasAttribute("data-text") ? "will-text" : "will-reveal");
    $$("[data-text]").forEach(splitText);
    $$("[data-reveal],[data-text]").forEach(element => { enter.observe(element); leave.observe(element); });
  }

  // Separa títulos em letras e parágrafos em palavras. As palavras unidas por espaço fixo (&nbsp;)
  // continuam no mesmo grupo, para nunca sobrar uma sozinha na última linha.
  function splitText(element) {
    const span = (name, ...children) => { const node = document.createElement("span"); node.className = name; node.append(...children); return node; };
    const text = element.textContent.trim(), byLetter = !element.matches("p");
    let order = 0;
    const inner = part => { const node = span("t-inner", part); node.style.setProperty("--i", order++); return node; };
    const word = part => span("t-word", ...(byLetter ? [...part] : [part]).map(inner));
    const groups = text.split(/[ \n\t]+/).map(group => span("t-group", ...group.split("\u00a0").flatMap((part, index) => index ? ["\u00a0", word(part)] : [word(part)])));
    if (byLetter) element.setAttribute("aria-label", text.replace(/\s+/g, " "));
    element.replaceChildren(...groups.flatMap((group, index) => index ? [" ", group] : [group]));
  }

  // Fecha cada notebook enquanto o palco está abaixo da tela e abre quando ele sobe; o CSS anima.
  // O vídeo do site só baixa perto da tela, recomeça a cada abertura e pausa fora dela.
  function initLaptop() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      const stage = entry.target, video = $("video", stage);
      const closed = !entry.isIntersecting && entry.boundingClientRect.top > 0;
      const opening = stage.classList.contains("is-closed") && !closed;
      stage.classList.toggle("is-closed", closed);
      if (!video || navigator.connection?.saveData) return;
      if (!entry.isIntersecting) { video.pause(); return; }
      if (opening && video.currentTime) video.currentTime = 0;
      video.play().catch(() => { /* sem permissão para tocar: fica a capa */ });
    }), { rootMargin: "0px 0px -50% 0px" });
    const nearby = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      nearby.unobserve(entry.target);
      const video = $("video", entry.target);
      if (video && !navigator.connection?.saveData) video.preload = "auto";
    }), { rootMargin: "100% 0px" });
    $$(".stage").forEach(stage => { observer.observe(stage); nearby.observe(stage); });
  }

  // O encerramento já tem botão de WhatsApp: o flutuante sai de cena ali.
  function initFloatingWhatsApp() {
    const link = $(".whatsapp-float"), end = $(".case-end");
    if (!link || !end) return;
    new IntersectionObserver(([entry]) => link.classList.toggle("is-hidden", entry.isIntersecting), { rootMargin: "0px 0px -25% 0px" }).observe(end);
  }

  function initMobileMenu() {
    const menu = $(".mobile-menu"), open = $(".menu-toggle"), close = $(".menu-close");
    if (!menu || !open || !close) return;
    let background = [];
    const isOpen = () => menu.classList.contains("is-open");
    const toggle = (show) => {
      menu.inert = !show;
      menu.classList.toggle("is-open", show);
      menu.setAttribute("aria-hidden", String(!show));
      open.setAttribute("aria-expanded", String(show));
      document.body.classList.toggle("menu-open", show);
      if (show) {
        close.focus({ preventScroll: true });
        background = [...document.body.children].filter(element => element !== menu && !element.inert && !element.matches("script,style"));
      }
      background.forEach(element => { element.inert = show; });
    };
    const dismiss = () => { toggle(false); open.focus({ preventScroll: true }); };
    open.addEventListener("click", () => toggle(true));
    close.addEventListener("click", dismiss);
    // Links seguem a navegação normal do navegador, com o menu já fechado.
    $$("a", menu).forEach(link => link.addEventListener("click", () => toggle(false)));
    document.addEventListener("keydown", (event) => {
      if (!isOpen()) return;
      if (event.key === "Escape") { event.preventDefault(); dismiss(); return; }
      if (event.key !== "Tab") return;
      const controls = $$("a[href],button", menu);
      const edge = event.shiftKey ? controls[0] : controls.at(-1);
      if (document.activeElement === edge) { event.preventDefault(); (event.shiftKey ? controls.at(-1) : controls[0]).focus(); }
    });
    window.matchMedia("(min-width: 993px)").addEventListener("change", event => { if (event.matches && isOpen()) toggle(false); });
  }
});
