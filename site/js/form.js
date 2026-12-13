/* form.js — форма «лист очікування». Надсилає заявку в Netlify Forms (form name="waitlist"),
   Netlify пересилає її на пошту (Netlify → Forms → Form notifications).
   Якщо надіслати не вдалося, пропонує написати асистенту в Telegram. */
(() => {
  "use strict";
  const form = document.querySelector("[data-form]");
  if (!form) return;
  const status = form.querySelector("[data-form-status]");
  const button = form.querySelector('button[type="submit"]');
  const fields = {
    name: { el: form.elements.name, err: "#f-name-err", msg: "Вкажіть, як до вас звертатись." },
    contact: { el: form.elements.contact, err: "#f-contact-err", msg: "Залиште телефон або Telegram, щоб вам могли відповісти." },
    consent: { el: form.elements.consent, err: "#f-consent-err", msg: "Потрібна згода на обробку даних." },
  };
  const show = (state, text) => { status.hidden = false; status.dataset.state = state; status.textContent = text; };
  const setErr = (f, on) => {
    const e = form.querySelector(f.err);
    f.el.setAttribute("aria-invalid", on ? "true" : "false");
    e.textContent = on ? f.msg : "";
  };
  Object.values(fields).forEach((f) => f.el.addEventListener("input", () => setErr(f, false)));

  const telegramFallback = () => {
    const handle = atob(form.dataset.tg);
    const msg = `Добрий день! Мене звати ${form.elements.name.value.trim()}. Мене цікавить: ${form.elements.kind.value.toLowerCase()}. Мій контакт: ${form.elements.contact.value.trim()}. Підкажіть, будь ласка, вільні дати.`;
    status.hidden = false;
    status.dataset.state = "err";
    status.textContent = "Не вдалося надіслати заявку. Перевірте інтернет і спробуйте ще раз або ";
    const a = document.createElement("a");
    a.href = "https://t.me/" + handle + "?text=" + encodeURIComponent(msg);
    a.target = "_blank";
    a.rel = "noopener";
    a.textContent = "напишіть асистенту в Telegram";
    status.append(a, ".");
  };

  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    let first = null;
    Object.values(fields).forEach((f) => {
      const bad = f.el.type === "checkbox" ? !f.el.checked : !f.el.value.trim();
      setErr(f, bad);
      if (bad && !first) first = f.el;
    });
    if (first) { first.focus(); show("err", "Перевірте, будь ласка, підсвічені поля."); return; }

    button.disabled = true;
    show("info", "Надсилаємо…");
    try {
      const res = await fetch("/", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form)).toString(),
      });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      show("ok", "Дякуємо! Заявку отримано — з вами зв’яжуться за вказаним контактом.");
    } catch (e) {
      telegramFallback();
    } finally {
      button.disabled = false;
    }
  });
})();
