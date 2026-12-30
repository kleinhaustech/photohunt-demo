/* launch-prep.js — launch-v1 (from v14.16 r2; adds "Have a friend code?" card + real Privacy/Terms links) (F1 loadStyles called, styled inputs, stacked restore labels; F2 no "·" separators) reversible launch prep (Section A). Loaded by ui-v11.js.
   Approved rebrand (Jason, 2026-12-28 12:57 PM ET): visible brand/title -> "Find with Pip" (runtime text swap only; index.html unchanged).
   Launch prep UI (Parent Area: Family Plus paywall, Founding Family, Stripe restore stub, Home Screen guide, FAQ)
   is feature-flagged OFF: const SD_LAUNCH_PREP_ENABLED = false. Only ?launch_preview=1 shows it for QA.
   Seller: KleinHaus, LLC. Checkout: Stripe via KleinHaus (offline stub; zero network calls). DOM built with createElement and textContent only. Storage: writes only sd_entitlement_v1, and only after a live friend-code redeem succeeds. */
(function () {
  "use strict";
  const SD_LAUNCH_PREP_ENABLED = false;
  const BRAND = "Find with Pip";
  const SELLER = "KleinHaus, LLC";

  function el(tag, props, kids) {
    const n = document.createElement(tag);
    if (props) for (const k of Object.keys(props)) {
      if (k === "text") n.textContent = props[k];
      else n.setAttribute(k, props[k]);
    }
    (kids || []).forEach((c) => n.appendChild(c));
    return n;
  }

  function loadStyles() {
    if (document.getElementById("lpStyles")) return;
    const l = document.createElement("link");
    l.id = "lpStyles"; l.rel = "stylesheet"; l.href = "launch-prep.css";
    document.head.appendChild(l);
  }

  function rebrand() {
    if (document.title !== BRAND) document.title = BRAND;
    const h = document.getElementById("homeHeading");
    if (h && h.textContent !== BRAND) h.textContent = BRAND;
    const lock = document.querySelector(".brand-lockup");
    if (lock && lock.getAttribute("aria-label") !== BRAND) lock.setAttribute("aria-label", BRAND);
  }

  function previewRequested() {
    try { return new URLSearchParams(window.location.search).get("launch_preview") === "1"; } catch (e) { return false; }
  }

  const CARD = "margin:14px 0;padding:14px 16px;border:2px solid #d9cdb8;border-radius:14px;background:#fffdf8;";
  const BTN = "margin:4px 6px 4px 0;";

  function buildParentArea() {
    const grown = document.getElementById("grownView");
    if (!grown || document.getElementById("lpParentArea")) return;
    const wrap = el("div", { id: "lpParentArea", "class": "settings-card", class: "settings-card lp-card" });
    wrap.appendChild(el("h2", { text: "Parent Area" }));
    wrap.appendChild(el("p", { "class": "helper-text", text: "Preview only. Purchases are switched off until launch." }));
    const openBtn = el("button", { type: "button", id: "lpOpenParentArea", "class": "secondary-button", text: "Open Parent Area" });
    wrap.appendChild(openBtn);

    // Grown-ups math gate (second check before pricing)
    const gate = el("div", { id: "lpMathGate", class: "settings-card lp-card", hidden: "" });
    const q = el("p", { id: "lpMathQuestion" });
    const input = el("input", { type: "text", id: "lpMathAnswer", inputmode: "numeric", autocomplete: "off" });
    const inputLabel = el("label", { "for": "lpMathAnswer", class: "lp-label", text: "Answer" });
    const check = el("button", { type: "button", id: "lpMathCheck", "class": "secondary-button", text: "Check" });
    const msg = el("p", { id: "lpMathMessage", role: "status", "aria-live": "polite" });
    gate.appendChild(el("h3", { text: "Grown-ups check" }));
    gate.appendChild(q);
    gate.appendChild(el("div", { class: "lp-field" }, [inputLabel, input]));
    gate.appendChild(check); gate.appendChild(msg);
    wrap.appendChild(gate);

    const area = el("div", { id: "lpParentContent", hidden: "" });
    wrap.appendChild(area);
    grown.appendChild(wrap);

    let a = 0, b = 0;
    function newQuestion() {
      a = 3 + Math.floor(Math.random() * 6); b = 4 + Math.floor(Math.random() * 6);
      q.textContent = "For grown-ups: what is " + a + " \u00d7 " + b + "?";
      input.value = ""; msg.textContent = "";
    }
    openBtn.addEventListener("click", () => {
      if (!area.hidden) return;
      newQuestion(); gate.hidden = false; input.focus();
    });
    function tryAnswer() {
      if (parseInt(String(input.value).trim(), 10) === a * b) {
        gate.hidden = true; area.hidden = false; openBtn.hidden = true;
      } else { msg.textContent = "Not quite. Please try again."; newQuestionKeepMsg(); }
    }
    function newQuestionKeepMsg() { const m = msg.textContent; newQuestion(); msg.textContent = m; }
    check.addEventListener("click", tryAnswer);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tryAnswer(); } });

    // 1. Family Plus paywall (exact vetted copy)
    const pay = el("section", { id: "lpPaywall", class: "settings-card lp-card", "aria-labelledby": "lpPaywallHeading" });
    pay.appendChild(el("h3", { id: "lpPaywallHeading", text: "Family Plus" }));
    pay.appendChild(el("p", { text: "More pictures to explore, made for playing together." }));
    pay.appendChild(el("ul", {}, [
      el("li", { text: "Every scene pack, with new packs each month" }),
      el("li", { text: "The puzzle Studio: make your own picture puzzles" }),
      el("li", { text: "Still no ads, no chat, and nothing for kids to type" })
    ]));
    const yr = el("p", { id: "lpPriceYear" });
    yr.appendChild(el("strong", { text: "$29.99 a year" }));
    yr.appendChild(document.createTextNode(": about $2.50 a month. "));
    yr.appendChild(el("em", { text: "Half the monthly price." }));
    pay.appendChild(yr);
    pay.appendChild(el("p", { id: "lpPriceMonth" }, [el("strong", { text: "$4.99 a month" })]));
    pay.appendChild(el("p", { text: "Start with 7 days free. Cancel anytime before the trial ends and you won't be charged." }));
    const row = el("p", { id: "lpPaywallButtons" });
    const status = el("p", { id: "lpCheckoutStatus", role: "status", "aria-live": "polite" });
    const start = el("button", { type: "button", id: "lpStartFreeWeek", "class": "primary-button", text: "Start free week" });
    const restore = el("button", { type: "button", id: "lpRestorePurchase", "class": "secondary-button", text: "Restore purchase" });
    const notNow = el("button", { type: "button", id: "lpNotNow", "class": "quiet-button", text: "Not now" });
    row.appendChild(start);
    row.appendChild(restore);
    row.appendChild(notNow);
    pay.appendChild(row); pay.appendChild(status);
    const fine = el("p", { id: "lpFinePrint" });
    const small = el("small", { text: "Auto-renews at the price shown until cancelled. Manage or cancel any time in your account. " });
    small.appendChild(el("a", { href: "privacy.html", target: "_blank", rel: "noopener", "class": "lp-legal-link", text: "Privacy" }));
    small.appendChild(document.createTextNode(" \u00b7 "));
    small.appendChild(el("a", { href: "terms.html", target: "_blank", rel: "noopener", "class": "lp-legal-link", text: "Terms" }));
    small.appendChild(document.createTextNode(". Sold by " + SELLER + "."));
    fine.appendChild(small); pay.appendChild(fine);
    area.appendChild(pay);

    // Founding Family (approved 2026-12-28; no countdown clock, no spots-left count)
    const ff = el("section", { id: "lpFounding", class: "settings-card lp-card", "aria-labelledby": "lpFoundingHeading" });
    ff.appendChild(el("h3", { id: "lpFoundingHeading", text: "Founding Family" }));
    const fp = el("p");
    fp.appendChild(el("strong", { text: "Be one of our first 100 Founding Families." }));
    fp.appendChild(document.createTextNode(" One payment of "));
    fp.appendChild(el("strong", { text: "$39" }));
    fp.appendChild(document.createTextNode(", and Family Plus is yours for as long as we run the game. Founding Families see new packs first and can tell us what to build next."));
    ff.appendChild(fp);
    area.appendChild(ff);

    // 2. Restore purchase (Stripe via KleinHaus) — offline stub
    const rs = el("section", { id: "lpRestore", class: "settings-card lp-card", "aria-labelledby": "lpRestoreHeading", hidden: "" });
    rs.appendChild(el("h3", { id: "lpRestoreHeading", text: "Restore purchase" }));
    rs.appendChild(el("p", { text: "Enter the parent email you paid with, or your Stripe order or receipt ID." }));
    rs.appendChild(el("div", { class: "lp-field" }, [
      el("label", { "for": "lpRestoreEmail", class: "lp-label", text: "Parent email" }),
      el("input", { type: "email", id: "lpRestoreEmail", autocomplete: "off", "class": "lp-input" })
    ]));
    rs.appendChild(el("div", { class: "lp-field" }, [
      el("label", { "for": "lpRestoreReceipt", class: "lp-label", text: "Stripe order or receipt ID" }),
      el("input", { type: "text", id: "lpRestoreReceipt", autocomplete: "off", "class": "lp-input" })
    ]));
    const rsBtn = el("button", { type: "button", id: "lpRestoreCheck", "class": "secondary-button", text: "Check purchase" });
    const rsStatus = el("p", { id: "lpRestoreStatus", role: "status", "aria-live": "polite" });
    rs.appendChild(rsBtn); rs.appendChild(rsStatus);
    area.appendChild(rs);

    start.addEventListener("click", () => {
      status.textContent = "Checkout is not active yet. It turns on once the " + SELLER + " Stripe products are connected for play.findwithpip.com.";
    });
    restore.addEventListener("click", () => { rs.hidden = false; document.getElementById("lpRestoreEmail").focus(); });
    notNow.addEventListener("click", () => { area.hidden = true; openBtn.hidden = false; rs.hidden = true; status.textContent = ""; });
    rsBtn.addEventListener("click", () => {
      rsStatus.textContent = "Restore is not active yet. Checkout and Stripe email restore activate once the " + SELLER + " Stripe products are connected.";
    });

    // 2b. Friends & Family code (no card needed)
    const fr = el("section", { id: "lpFriend", class: "settings-card lp-card", "aria-labelledby": "lpFriendHeading" });
    fr.appendChild(el("h3", { id: "lpFriendHeading", text: "Have a friend code?" }));
    fr.appendChild(el("p", { text: "Enter the parent email and the friend code you were given. No card needed." }));
    fr.appendChild(el("div", { class: "lp-field" }, [
      el("label", { "for": "lpFriendEmail", class: "lp-label", text: "Parent email" }),
      el("input", { type: "email", id: "lpFriendEmail", autocomplete: "off", "class": "lp-input" })
    ]));
    fr.appendChild(el("div", { class: "lp-field" }, [
      el("label", { "for": "lpFriendCode", class: "lp-label", text: "Friend code" }),
      el("input", { type: "text", id: "lpFriendCode", autocomplete: "off", autocapitalize: "characters", spellcheck: "false", "class": "lp-input" })
    ]));
    const frBtn = el("button", { type: "button", id: "lpFriendSubmit", "class": "primary-button", text: "Unlock free access" });
    const frStatus = el("p", { id: "lpFriendStatus", role: "status", "aria-live": "polite" });
    fr.appendChild(frBtn); fr.appendChild(frStatus);
    area.appendChild(fr);

    const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const CODE_RE = /^[A-Z0-9-]{4,32}$/;
    let frBusy = false;
    async function submitFriend() {
      if (frBusy) return;
      const email = String(document.getElementById("lpFriendEmail").value || "").trim();
      const code = String(document.getElementById("lpFriendCode").value || "").trim().toUpperCase();
      if (!EMAIL_RE.test(email) || email.length > 254) { frStatus.textContent = "Please enter the parent email."; return; }
      if (!CODE_RE.test(code)) { frStatus.textContent = "Please enter the friend code (letters, numbers and dashes)."; return; }
      if (!SD_LAUNCH_PREP_ENABLED) {
        frStatus.textContent = "Preview only. Friend codes unlock free access once launch is switched on.";
        return;
      }
      frBusy = true; frBtn.disabled = true;
      frStatus.textContent = "Checking your friend code\u2026";
      try {
        const res = await fetch("/api/entitlement/redeem", {
          method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin",
          body: JSON.stringify({ email: email, code: code })
        });
        let data = null;
        try { data = await res.json(); } catch (e) { data = null; }
        if (res.ok && data && data.entitled === true && typeof data.token === "string") {
          try {
            localStorage.setItem("sd_entitlement_v1", JSON.stringify({ token: data.token, plan: data.plan || "friend_free", status: data.status || "active", expiresAt: data.expiresAt || null }));
          } catch (e) { /* storage blocked: unlock still shown for this visit */ }
          frStatus.textContent = "You're in! Family Plus is unlocked for your family. Thank you for being a friend.";
        } else if (res.status === 429) {
          frStatus.textContent = "Too many tries. Please wait a minute and try again.";
        } else if (data && data.status === "code_limit_reached") {
          frStatus.textContent = "This friend code has been used as many times as it can be. Please ask for a new one.";
        } else if (res.status === 400) {
          frStatus.textContent = "Please check the parent email and friend code.";
        } else if (res.status === 200) {
          frStatus.textContent = "That friend code didn't work. Please check it and try again.";
        } else {
          frStatus.textContent = "Friend codes can't be checked right now. Please try again later.";
        }
      } catch (e) {
        frStatus.textContent = "Friend codes can't be checked right now. Please check your connection and try again.";
      } finally { frBusy = false; frBtn.disabled = false; }
    }
    frBtn.addEventListener("click", submitFriend);
    document.getElementById("lpFriendCode").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); submitFriend(); } });

    // 3. Add to Home Screen guide (exact copy)
    const hs = el("section", { id: "lpHomeScreen", class: "settings-card lp-card", "aria-labelledby": "lpHomeScreenHeading" });
    hs.appendChild(el("h3", { id: "lpHomeScreenHeading", text: "Add to Home Screen (iPhone and iPad)" }));
    const hp = el("p");
    hp.appendChild(el("strong", { text: "Keep your puzzles safe on iPhone and iPad." }));
    hp.appendChild(document.createTextNode(" Tap Share, then "));
    hp.appendChild(el("em", { text: "Add to Home Screen" }));
    hp.appendChild(document.createTextNode(". Safari can clear games that aren't pinned to the Home Screen after a week without a visit, and your Studio puzzles live on this device."));
    hs.appendChild(hp);
    area.appendChild(hs);

    // 4. Parent FAQ (exact 5 Q&As)
    const faq = el("section", { id: "lpFaq", class: "settings-card lp-card", "aria-labelledby": "lpFaqHeading" });
    faq.appendChild(el("h3", { id: "lpFaqHeading", text: "Parent FAQ" }));
    const QA = [
      ["Do kids need an account?", "No. Kids just play. Only a grown-up buys, behind a parent check."],
      ["What do you collect from my child?", "Nothing leaves the device during play. Progress and Studio puzzles stay in this browser or app."],
      ["I got a new phone, or Safari cleared the game. Did I lose Family Plus?", "No. Tap Restore purchase and enter the email you paid with."],
      ["Can I cancel?", "Yes, at any time from the billing link in your receipt. You keep access until the paid period ends."],
      ["Is there advertising?", "No ads, free or paid."]
    ];
    QA.forEach(([qq, aa], i) => {
      const d = el("div", { id: "lpFaq" + (i + 1) });
      d.appendChild(el("p", {}, [el("strong", { text: qq })]));
      d.appendChild(el("p", { text: aa }));
      faq.appendChild(d);
    });
    area.appendChild(faq);
  }

  function init() {
    rebrand();
    // keep brand if another script rewrites the heading later
    const h = document.getElementById("homeHeading");
    if (h && window.MutationObserver) new MutationObserver(rebrand).observe(h, { childList: true, characterData: true, subtree: true });
    if (SD_LAUNCH_PREP_ENABLED || previewRequested()) { loadStyles(); buildParentArea(); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
