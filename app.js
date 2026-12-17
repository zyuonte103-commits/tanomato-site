// The links in the header stay visible at every width; this button opens the full list.
const toggle = document.querySelector(".menu-toggle");
const header = document.querySelector(".site-header");
const siteMenu = document.querySelector("#site-menu");
const menuOpen = () => siteMenu?.dataset.open === "true";
function setMenu(open) {
  if (!siteMenu || !toggle) return;
  siteMenu.dataset.open = String(open);
  toggle.setAttribute("aria-expanded", String(open));
  header?.classList.toggle("is-menu-open", open);
}
toggle?.addEventListener("click", () => setMenu(!menuOpen()));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && menuOpen()) {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener("click", (e) => {
  if (!menuOpen()) return;
  if (e.target.closest("#site-menu a")) { setMenu(false); return; }
  if (!e.target.closest(".site-header")) setMenu(false);
});
const recipient = "contact@tanomato.com";
const form = document.querySelector("#contact-form");
form?.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!form.reportValidity()) return;
  const d = new FormData(form);
  const subject = "TANOMATOへのご相談：" + d.get("service");
  const body = [
    "お名前：" + d.get("name"),
    "返信先：" + d.get("email"),
    "会社名・屋号：" + d.get("business"),
    "相談内容：" + d.get("service"),
    "希望時期：" + d.get("timing"),
    "",
    "ご相談の詳細：",
    d.get("message"),
  ].join("\n");
  document.querySelector("#mail-body").textContent = body;
  document.querySelector("#mail-open").href =
    "mailto:" +
    recipient +
    "?subject=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body);
  document.querySelector("#gmail-open").href =
    "https://mail.google.com/mail/?view=cm&fs=1&to=" +
    encodeURIComponent(recipient) +
    "&su=" +
    encodeURIComponent(subject) +
    "&body=" +
    encodeURIComponent(body);
  document.querySelector("#mail-review").hidden = false;
  document
    .querySelector("#mail-review")
    .scrollIntoView({ behavior: "smooth", block: "nearest" });
});
form?.addEventListener("input", () => {
  document.querySelector("#mail-review").hidden = true;
  document.querySelector("#mail-status").textContent =
    "まだ送信されていません。メール作成画面で送信してください。";
});
document.querySelector("#copy-mail")?.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(
      document.querySelector("#mail-body").textContent,
    );
    document.querySelector("#mail-status").textContent =
      "本文をコピーしました。まだ送信されていません。";
  } catch {
    document.querySelector("#mail-status").textContent =
      "コピーできませんでした。上の本文を選択してコピーしてください。";
  }
});


// Service / portfolio links preserve the visitor's selection, without accepting arbitrary text.
const context = window.TanomatoContact.fromSearch(location.search);
if (form) {
  form.elements.service.value = context.service;
  if (context.message) form.elements.message.value = context.message;
  const contextLine = document.querySelector("#contact-context");
  if (context.message || context.service !== "まだ決まっていない") {
    contextLine.hidden = false;
    contextLine.textContent = [context.service, context.sample, context.industry, context.plan].filter(Boolean).join(" / ") + " のご相談";
  }
  form.addEventListener("input", () => window.tanomatoTrack?.("contact_start"), { once: true });
  // Googleフォームが設定されていれば、それを主な入口にして、選んだ内容を事前入力で引き継ぐ。
  const cfg = window.TANOMATO_CONFIG?.contactForm;
  const formCta = document.getElementById("form-cta");
  const fallback = document.getElementById("email-fallback");
  if (cfg?.url && formCta && /^https:\/\/docs\.google\.com\/forms\//.test(cfg.url)) {
    const url = new URL(cfg.url);
    url.searchParams.set("usp", "pp_url");
    const prefill = { service: context.service, sample: context.sample, industry: context.industry, plan: context.plan };
    for (const [key, value] of Object.entries(prefill)) {
      const id = cfg.entries?.[key];
      if (id && value) url.searchParams.set("entry." + id, value);
    }
    const open = document.getElementById("form-open");
    open.href = url.href;
    open.addEventListener("click", () => window.tanomatoTrack?.("form_open"));
    formCta.hidden = false;
    fallback.open = false;
    fallback.querySelector("summary").textContent = "フォームが使えないときは、メールで";
  }
  for (const id of ["mail-open", "gmail-open"]) {
    document.getElementById(id)?.addEventListener("click", () => window.tanomatoTrack?.("email_compose"));
  }
}

// Checklists persist only boolean completion states, never contact information.
const checks = Array.from(document.querySelectorAll("[data-check]"));
if (checks.length) {
  const key = "tanomato.preparation.v1";
  let saved = {};
  const storageNote = document.getElementById("checklist-storage");
  try {
    const value = JSON.parse(localStorage.getItem(key) || "{}");
    if (value && typeof value === "object" && !Array.isArray(value)) saved = value;
  } catch {
    storageNote.textContent = "このブラウザーでは保存できない場合があります。チェックはこのページ内で使えます。必要なら印刷してお持ちください。";
  }
  for (const input of checks) input.checked = saved[input.dataset.check] === true;
  function refresh(save = false) {
    const done = checks.filter((input) => input.checked).length;
    document.getElementById("checklist-status").textContent = `${done} / ${checks.length} 項目を確認済み`;
    document.getElementById("checklist-progress").value = done;
    if (save) {
      try {
        localStorage.setItem(key, JSON.stringify(Object.fromEntries(checks.map((input) => [input.dataset.check, input.checked]))));
      } catch {
        storageNote.textContent = "このブラウザーでは保存できませんでした。必要なら印刷してお持ちください。";
      }
      window.tanomatoTrack?.("checklist_use");
      if (done === checks.length) window.tanomatoTrack?.("checklist_complete");
    }
  }
  checks.forEach((input) => input.addEventListener("change", () => refresh(true)));
  document.getElementById("reset-checklist").addEventListener("click", () => {
    checks.forEach((input) => { input.checked = false; });
    refresh(true);
  });
  document.getElementById("print-checklist").addEventListener("click", () => {
    window.tanomatoTrack?.("checklist_print");
    window.print();
  });
  refresh();
}

// LINE公式アカウントのリンクは、site-config.js に入れたときだけ出す。
const lineUrl = window.TANOMATO_CONFIG?.social?.line;
if (lineUrl && /^https:\/\/(lin\.ee|line\.me)\//.test(lineUrl)) {
  document.querySelectorAll("[data-social-line]").forEach((a) => { a.href = lineUrl; a.hidden = false; });
  document.querySelectorAll("[data-social-line-text]").forEach((el) => { el.hidden = false; });
  // 画面の右下に、いつでも押せるLINEのボタンを出す。
  if (document.querySelector(".site-header") && !document.querySelector(".line-card")) {
    const float = document.createElement("a");
    float.className = "line-float";
    float.href = lineUrl;
    float.target = "_blank";
    float.rel = "noopener noreferrer";
    float.dataset.track = "line_click";
    float.textContent = "LINEで相談";
    document.body.append(float);
  }
}

// Closing the menu after an in-page navigation prevents it obscuring content on mobile.
addEventListener("hashchange", () => setMenu(false));
