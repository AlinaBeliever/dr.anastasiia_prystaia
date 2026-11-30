/* core.js — меню, поява елементів, «маска» заголовків, липка панель запису */
(() => {
  "use strict";
  const d = document;
  const root = d.documentElement;
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");

  /** Анімації увімкнені завжди; вимикаються лише системним налаштуванням «Зменшити рух» */
  const motionOK = () => !mq.matches;
  window.motionOK = motionOK;
  const announce = () => window.dispatchEvent(new CustomEvent("motionchange"));
  (mq.addEventListener ? mq.addEventListener.bind(mq, "change") : mq.addListener.bind(mq))(announce);

  // ---------- Мобільне меню ----------
  const menuBtn = d.querySelector(".menu-btn");
  const nav = d.getElementById("site-nav");
  if (menuBtn && nav) {
    const setOpen = (open, focusBtn) => {
      nav.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Закрити меню" : "Меню");
      if (!open && focusBtn) menuBtn.focus();
    };
    menuBtn.addEventListener("click", () => setOpen(menuBtn.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
    d.addEventListener("keydown", (e) => { if (e.key === "Escape" && nav.classList.contains("is-open")) setOpen(false, true); });
    window.matchMedia("(min-width: 900px)").addEventListener("change", (e) => { if (e.matches) setOpen(false); });
  }

  // ---------- «Записатись»: одразу перекидає до блоку запису, без прокручування ----------
  d.addEventListener("click", (e) => {
    const a = e.target.closest && e.target.closest('a[href$="#zapys"]');
    const target = d.getElementById("zapys");
    if (!a || !target || a.pathname !== location.pathname) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: "instant", block: "start" });
    history.replaceState(null, "", "#zapys");
  });

  // ---------- «Маска»: слова заголовків виїжджають знизу ----------
  const split = (el) => {
    let i = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = d.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(" "); return; }
            const w = d.createElement("span"); w.className = "w";
            const s = d.createElement("span"); s.textContent = part; s.style.setProperty("--i", i++);
            w.append(s); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  };
  d.querySelectorAll("[data-mask]").forEach(split);

  // ---------- Поява при скролі ----------
  const targets = d.querySelectorAll("[data-reveal], [data-mask]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in-view"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    targets.forEach((t) => io.observe(t));
  } else targets.forEach((t) => t.classList.add("in-view"));

  // ---------- Липка панель запису: ховаємо біля блоку запису й підвалу ----------
  const bar = d.querySelector("[data-bookbar]");
  const zapys = d.getElementById("zapys");
  if (bar && "IntersectionObserver" in window) {
    const hide = new Set();
    const io2 = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? hide.add(e.target) : hide.delete(e.target)));
      bar.classList.toggle("is-hidden", hide.size > 0);
    }, { threshold: 0.15 });
    [zapys, d.querySelector(".site-footer")].filter(Boolean).forEach((t) => io2.observe(t));
    // На головній панель з'являється лише після блоку «крок за кроком»
    const scene = d.getElementById("pryyom");
    if (scene && scene.hasAttribute("data-scene")) {
      let passed = false;
      const upd = () => {
        passed = scene.getBoundingClientRect().bottom <= window.innerHeight * 0.5;
        bar.classList.toggle("is-early", !passed);
      };
      upd();
      addEventListener("scroll", upd, { passive: true });
      addEventListener("resize", upd);
    }
  }
})();

// Посилання на Telegram збирається лише при торканні/кліку (адреси немає в HTML — захист від спам-ботів)
(() => {
  const arm = (a) => {
    if (a.dataset.armed) return;
    try { a.href = "https://t.me/" + atob(a.dataset.tg) + "?text=" + encodeURIComponent(a.dataset.m || ""); a.dataset.armed = "1"; } catch (e) {}
  };
  ["pointerdown", "touchstart", "focusin", "mouseover", "click"].forEach((ev) =>
    document.addEventListener(ev, (e) => { const a = e.target.closest && e.target.closest("a[data-tg]"); if (a) arm(a); }, { passive: true, capture: true }));
})();

// YouTube: справжній плеєр вантажиться лише після натискання на обкладинку
document.addEventListener("click", (e) => {
  const b = e.target.closest && e.target.closest(".yt-facade");
  if (!b) return;
  const f = document.createElement("iframe");
  f.src = "https://www.youtube-nocookie.com/embed/" + b.dataset.yt + "?autoplay=1";
  f.title = b.dataset.title || "Відео";
  f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  f.allowFullscreen = true;
  f.referrerPolicy = "strict-origin-when-cross-origin";
  b.replaceWith(f);
});

// Після оновлення сторінки — завжди на самий верх (а не туди, де гортали, чи до якоря з адреси)
(() => {
  const nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
  const isReload = nav ? nav.type === "reload" : performance.navigation && performance.navigation.type === 1;
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (!isReload) return;
  if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  const top = () => window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  top();
  addEventListener("load", top, { once: true });
})();
