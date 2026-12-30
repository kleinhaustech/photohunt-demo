/* launch-prep.js — launch-v1 (from v14.16 r2; adds "Have a friend code?" card + real Privacy/Terms links) (F1 loadStyles called, styled inputs, stacked restore labels; F2 no "·" separators) reversible launch prep (Section A). Loaded by ui-v11.js.
   Approved rebrand (Jason, 2026-12-28 12:57 PM ET): visible brand/title -> "Find with Pip" (runtime text swap only; index.html unchanged).
   Launch prep UI (Parent Area: Family Plus paywall, Founding Family, Restore purchase by email, Home Screen guide, FAQ)
   is feature-flagged OFF: const SD_LAUNCH_PREP_ENABLED = false. Only ?launch_preview=1 shows it for QA.
   v14.20 r1: free limit. The Parent Area (plans, friend code, restore) is now built on every host so the kid lock flow
   (Levels 11+ -> Pip "Ask a grown-up" screen -> app math gate -> plans) works on the preview too. With the flag OFF the friend-code
   submit stays "preview only" with zero network calls; checkout stays off everywhere ("Checkout opens soon").
   Seller: KleinHaus, LLC. Checkout: KleinHaus, LLC HighLevel payment links (dist-launch only, new tab, behind the math gate); restore via /api/entitlement/verify (live host only). DOM built with createElement and textContent only. Storage: writes only sd_entitlement_v1, and only after a live friend-code redeem or purchase restore succeeds. */
(function () {
  "use strict";
  const SD_LAUNCH_PREP_ENABLED = false;
  const BRAND = "Find with Pip";
  const SELLER = "KleinHaus, LLC";
  // v14.20 r1: one checkout URL per plan button (KleinHaus, LLC HighLevel payment links).
  // Stage/GitHub preview: all empty, buttons disabled ("Preview only"). dist-launch fills them in (make_dist_r1.py).
  // Links are used only when SD_LAUNCH_PREP_ENABLED (live host) and open in a new tab behind the grown-ups math gate.
  // Production switch: dist-launch ships CHECKOUT_LIVE = false (buttons read "Checkout opens soon"; friend codes work).
  // Turn checkout on with this one line (dist-launch-checkout-on is the staged copy with it true).
  const CHECKOUT_LIVE = false;
  const CHECKOUT_URL_YEARLY = "";   // Family Plus $29.99/yr, 7-day free trial
  const CHECKOUT_URL_MONTHLY = "";  // Family Plus $4.99/mo, 7-day free trial
  const CHECKOUT_URL_FOUNDING = ""; // Founding Family $39 one-time (first 100)
  // v14.20 r2 L6: checkout links only on the production host; *.pages.dev previews show "Preview only".
  const CHECKOUT_HOST = (function () {
    try { return String(window.location.hostname || "").toLowerCase() === "play.findwithpip.com"; } catch (e) { return false; }
  })();
  function checkoutUrl(u) { return CHECKOUT_LIVE && SD_LAUNCH_PREP_ENABLED && CHECKOUT_HOST && /^https:\/\/[^\s"'<>]+$/.test(u) ? u : ""; }
  function anyCheckout() { return Boolean(checkoutUrl(CHECKOUT_URL_YEARLY) || checkoutUrl(CHECKOUT_URL_MONTHLY) || checkoutUrl(CHECKOUT_URL_FOUNDING)); }
  function parentHelperText() {
    if (!SD_LAUNCH_PREP_ENABLED) return "Preview only. Plans and friend codes work on play.findwithpip.com.";
    if (anyCheckout()) return "Choose a Family Plus plan, or unlock with a friend code.";
    if (!CHECKOUT_HOST) return "Preview only: checkout opens on play.findwithpip.com. A friend code works now.";
    return "Checkout opens soon. A friend code works now.";
  }
  function checkoutNote() {
    if (!SD_LAUNCH_PREP_ENABLED || !CHECKOUT_HOST) return "Preview only: checkout opens on play.findwithpip.com. Nothing can be bought here.";
    return anyCheckout()
      ? "Checkout opens in a new tab. Have a friend code? It works now, below."
      : "Checkout opens soon. Have a friend code? It works now, below.";
  }
  // A plan control: a link to checkout (new tab) when its URL is set on the live host, else a disabled button.
  function planControl(id, cls, label, url, plan) {
    const u = checkoutUrl(url);
    if (u) return el("a", { id: id, "class": cls + " lp-plan-link", href: u, target: "_blank", rel: "noopener", "data-plan": plan, text: label });
    return el("button", { type: "button", id: id, "class": cls, "data-plan": plan, disabled: "", "aria-describedby": "lpCheckoutSoon", text: label });
  }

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
    wrap.appendChild(el("p", { id: "lpParentHelper", "class": "helper-text", text: parentHelperText() }));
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
    pay.appendChild(el("h3", { id: "lpPaywallHeading", text: "Family Plus", tabindex: "-1" }));
    pay.appendChild(el("p", { id: "lpFreeLine", "class": "lp-free-note", text: freeLineText() }));
    pay.appendChild(el("p", { text: "More pictures to explore, made for playing together." }));
    pay.appendChild(el("ul", {}, [
      el("li", { text: "Every scene pack, with new packs each month" }),
      el("li", { text: "Every level in Timed and Untimed, not just the first 10" }),
      el("li", { text: "Still no ads, no chat, and nothing for kids to type" })
    ]));
    const yr = el("p", { id: "lpPriceYear" });
    yr.appendChild(el("strong", { text: "$29.99 a year" }));
    yr.appendChild(document.createTextNode(": about $2.50 a month. "));
    yr.appendChild(el("em", { text: "Half the monthly price." }));
    pay.appendChild(yr);
    pay.appendChild(el("p", { id: "lpPriceMonth" }, [el("strong", { text: "$4.99 a month" })]));
    pay.appendChild(el("p", { text: "Start with 7 days free. Cancel anytime before the trial ends and you won't be charged." }));
    pay.appendChild(el("p", { id: "lpCheckoutSoon", "class": "lp-soon-note", text: checkoutNote() }));
    const row = el("p", { id: "lpPaywallButtons" });
    const status = el("p", { id: "lpCheckoutStatus", role: "status", "aria-live": "polite" });
    const start = planControl("lpStartFreeWeek", "primary-button", "Yearly: try 7 days free", CHECKOUT_URL_YEARLY, "yearly");
    const startMonthly = planControl("lpStartMonthly", "secondary-button", "Monthly: try 7 days free", CHECKOUT_URL_MONTHLY, "monthly");
    const restore = el("button", { type: "button", id: "lpRestorePurchase", "class": "secondary-button", text: "Restore purchase" });
    const notNow = el("button", { type: "button", id: "lpNotNow", "class": "quiet-button", text: "Not now" });
    row.appendChild(start);
    row.appendChild(startMonthly);
    row.appendChild(restore);
    row.appendChild(notNow);
    pay.appendChild(row); pay.appendChild(status);
    const fine = el("p", { id: "lpFinePrint" });
    const small = el("small", { text: "Auto-renews at the price shown until cancelled. Manage or cancel any time in your account. " });
    const legal = el("span", { "class": "lp-legal-row" });
    legal.appendChild(el("a", { href: "privacy.html", target: "_blank", rel: "noopener", "class": "lp-legal-link", text: "Privacy" }));
    legal.appendChild(el("a", { href: "terms.html", target: "_blank", rel: "noopener", "class": "lp-legal-link", text: "Terms" }));
    legal.appendChild(el("span", { text: "Sold by " + SELLER + "." }));
    small.appendChild(legal);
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
    const ffBtn = planControl("lpFoundingJoin", "secondary-button", "Join for $39", CHECKOUT_URL_FOUNDING, "founding");
    const ffStatus = el("p", { id: "lpFoundingStatus", role: "status", "aria-live": "polite" });
    ff.appendChild(ffBtn); ff.appendChild(ffStatus);
    area.appendChild(ff);

    // 2. Restore purchase by email via /api/entitlement/verify (live host only)
    const rs = el("section", { id: "lpRestore", class: "settings-card lp-card", "aria-labelledby": "lpRestoreHeading", hidden: "" });
    rs.appendChild(el("h3", { id: "lpRestoreHeading", text: "Restore purchase" }));
    rs.appendChild(el("p", { id: "lpPurchaseThanks", "class": "lp-soon-note", hidden: "", text: "Thanks! Enter the email you used at checkout to unlock all levels." }));
    rs.appendChild(el("p", { text: "Enter the email you used at checkout. The order ID is optional." }));
    rs.appendChild(el("div", { class: "lp-field" }, [
      el("label", { "for": "lpRestoreEmail", class: "lp-label", text: "Parent email" }),
      el("input", { type: "email", id: "lpRestoreEmail", autocomplete: "off", "class": "lp-input" })
    ]));
    rs.appendChild(el("div", { class: "lp-field" }, [
      el("label", { "for": "lpRestoreReceipt", class: "lp-label", text: "Order ID (optional)" }),
      el("input", { type: "text", id: "lpRestoreReceipt", autocomplete: "off", "class": "lp-input" })
    ]));
    const rsBtn = el("button", { type: "button", id: "lpRestoreCheck", "class": "secondary-button", text: "Check purchase" });
    const rsStatus = el("p", { id: "lpRestoreStatus", role: "status", "aria-live": "polite" });
    rs.appendChild(rsBtn); rs.appendChild(rsStatus);
    area.appendChild(rs);


    restore.addEventListener("click", () => { rs.hidden = false; document.getElementById("lpRestoreEmail").focus(); });
    notNow.addEventListener("click", () => { area.hidden = true; openBtn.hidden = false; rs.hidden = true; status.textContent = ""; const th = document.getElementById("lpPurchaseThanks"); if (th) th.hidden = true; });
    let rsBusy = false;
    async function submitRestore() {
      if (rsBusy) return;
      const email = String(document.getElementById("lpRestoreEmail").value || "").trim();
      const orderId = String(document.getElementById("lpRestoreReceipt").value || "").trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 254) { rsStatus.textContent = "Please enter the email you used at checkout."; return; }
      if (orderId && !/^[A-Za-z0-9_-]{4,64}$/.test(orderId)) { rsStatus.textContent = "Please check the order ID, or leave it empty."; return; }
      if (!SD_LAUNCH_PREP_ENABLED) { rsStatus.textContent = "Preview only. Restore works on play.findwithpip.com."; return; }
      rsBusy = true; rsBtn.disabled = true;
      rsStatus.textContent = "Checking your purchase…";
      try {
        const body = orderId ? { email: email, orderId: orderId } : { email: email };
        const res = await fetch("/api/entitlement/verify", {
          method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify(body)
        });
        let data = null;
        try { data = await res.json(); } catch (e) { data = null; }
        if (res.ok && data && data.entitled === true && typeof data.token === "string") {
          try {
            localStorage.setItem("sd_entitlement_v1", JSON.stringify({ token: data.token, plan: data.plan || null, status: data.status || "active", expiresAt: data.expiresAt || null }));
          } catch (e) { /* storage blocked */ }
          rsStatus.textContent = "All set! Every level is unlocked on this device. Thank you for supporting Find with Pip.";
          const fl = document.getElementById("lpFreeLine");
          if (fl) fl.textContent = freeLineText();
          try { document.dispatchEvent(new CustomEvent("sd:entitlement-changed")); } catch (e) { /* ignore */ }
        } else if (res.status === 429) {
          rsStatus.textContent = "Too many tries. Please wait a minute and try again.";
        } else if (res.status === 400) {
          rsStatus.textContent = "Please check the email and order ID.";
        } else if (res.ok && data && data.status === "trialing") {
          rsStatus.textContent = "Your free week is starting. Please try again in a minute.";
        } else if (res.ok) {
          rsStatus.textContent = "We couldn't find an active plan for that email yet. If you just paid, wait a minute and try again.";
        } else {
          rsStatus.textContent = "Purchases can't be checked right now. Please try again later.";
        }
      } catch (e) {
        rsStatus.textContent = "Purchases can't be checked right now. Please check your connection and try again.";
      } finally { rsBusy = false; rsBtn.disabled = false; }
    }
    rsBtn.addEventListener("click", submitRestore);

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
          frStatus.textContent = "You're in! Every level is unlocked for your family. Thank you for being a friend.";
          const fl = document.getElementById("lpFreeLine");
          if (fl) fl.textContent = freeLineText();
          try { document.dispatchEvent(new CustomEvent("sd:entitlement-changed")); } catch (e) { /* ignore */ }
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

  // v14.20 r1: free limit helpers (rules live in app.js window.sdFreeTier)
  const KID_LINE = "Ask a grown-up to unlock more pictures!";
  const FREE_LINE = "10 free levels + a new Daily puzzle every day. Family Plus unlocks all levels.";
  function freeLineText() {
    const ft = window.sdFreeTier;
    return ft && ft.hasFamilyPlus() ? "Family Plus is on: every level is unlocked." : FREE_LINE;
  }

  // After checkout, HighLevel redirects to https://play.findwithpip.com/?purchase=success.
  let pendingPurchaseReturn = false;
  function takePurchaseReturn() {
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.get("purchase") !== "success") return false;
      u.searchParams.delete("purchase");
      window.history.replaceState(window.history.state, "", u.pathname + (u.searchParams.toString() ? "?" + u.searchParams.toString() : "") + u.hash);
      return true;
    } catch (e) { return false; }
  }

  function openPlans() {
    loadStyles(); buildParentArea();
    const area = document.getElementById("lpParentContent");
    const gate = document.getElementById("lpMathGate");
    const openBtn = document.getElementById("lpOpenParentArea");
    if (!area) return;
    if (gate) gate.hidden = true;
    area.hidden = false;
    if (openBtn) openBtn.hidden = true;
    const fl = document.getElementById("lpFreeLine");
    if (fl) fl.textContent = freeLineText();
    if (pendingPurchaseReturn) {
      pendingPurchaseReturn = false;
      const rs = document.getElementById("lpRestore");
      const th = document.getElementById("lpPurchaseThanks");
      if (rs && th) {
        rs.hidden = false; th.hidden = false;
        rs.scrollIntoView({ block: "start" });
        const em = document.getElementById("lpRestoreEmail");
        if (em) em.focus({ preventScroll: true });
        return;
      }
    }
    const pay = document.getElementById("lpPaywall");
    if (pay) {
      pay.scrollIntoView({ block: "start" });
      const hd = document.getElementById("lpPaywallHeading");
      if (hd) hd.focus({ preventScroll: true });
    }
  }

  function buildFreeLimitDialog() {
    let d = document.getElementById("lpFreeLimitDialog");
    if (d) return d;
    d = el("dialog", { id: "lpFreeLimitDialog", "class": "app-dialog lp-free-dialog", "aria-labelledby": "lpFreeLimitLine" });
    const pip = el("div", { id: "lpFreeLimitPip", "class": "lp-free-pip", "aria-hidden": "true" });
    d.appendChild(pip);
    d.appendChild(el("p", { id: "lpFreeLimitLine", "class": "lp-free-line", text: KID_LINE }));
    d.appendChild(el("p", { id: "lpFreeLimitUpgradeNote", "class": "lp-free-upgrade", hidden: "", text: "New: levels 11 and up are now part of Family Plus. Your progress is saved." }));
    const row = el("div", { "class": "lp-free-actions" });
    const grown = el("button", { type: "button", id: "lpFreeLimitGrown", "class": "primary-button", text: "Grown-ups" });
    const back = el("button", { type: "button", id: "lpFreeLimitBack", "class": "secondary-button", text: "Back" });
    row.appendChild(grown); row.appendChild(back);
    d.appendChild(row);
    function backToPicker() {
      const fromPicker = d.getAttribute("data-lp-from") === "picker";
      if (fromPicker && typeof window.openLevelsPicker === "function") {
        try { window.openLevelsPicker({ viewer: false }); } catch (e) { /* ignore */ }
      }
    }
    back.addEventListener("click", () => { d.close(); backToPicker(); });
    d.addEventListener("cancel", (ev) => { ev.preventDefault(); d.close(); backToPicker(); });
    grown.addEventListener("click", () => {
      d.close();
      const ft = window.sdFreeTier;
      if (ft && typeof ft.openGrownPlans === "function") ft.openGrownPlans();
    });
    document.body.appendChild(d);
    return d;
  }

  function showFreeLimit(info) {
    loadStyles();
    const d = buildFreeLimitDialog();
    const pip = document.getElementById("lpFreeLimitPip");
    if (pip && !pip.firstChild && typeof window.createPipMascotSvg === "function") {
      try { pip.appendChild(window.createPipMascotSvg("curious")); } catch (e) { /* art optional */ }
    }
    d.setAttribute("data-lp-level", info && info.level ? String(info.level) : "");
    d.setAttribute("data-lp-from", info && info.fromPicker ? "picker" : "");
    const up = document.getElementById("lpFreeLimitUpgradeNote");
    const ftu = window.sdFreeTier;
    if (up) up.hidden = !(ftu && typeof ftu.isUpgradedPastFree === "function" && ftu.isUpgradedPastFree());
    if (!d.open) d.showModal();
    const grown = document.getElementById("lpFreeLimitGrown");
    if (grown) grown.focus();
    let spoke = false;
    try { spoke = typeof window.speakFindWhat === "function" ? Boolean(window.speakFindWhat(KID_LINE)) : false; } catch (e) { spoke = false; }
    d.setAttribute("data-lp-spoken", String(spoke));
  }
  window.sdShowFreeLimit = showFreeLimit;
  document.addEventListener("sd:open-plans", openPlans);

  // v14.20 r3 L1: on the live host, re-check a stored token with the Worker once per visit.
  // Only an explicit {valid:false} turns it off for this visit; offline or server errors keep it (fail open for paid families).
  async function checkStoredToken() {
    if (!SD_LAUNCH_PREP_ENABLED) return;
    let tok = null;
    try { const e = JSON.parse(localStorage.getItem("sd_entitlement_v1") || "null"); tok = e && typeof e.token === "string" ? e.token : null; } catch (e) { tok = null; }
    if (!tok) return;
    try {
      const res = await fetch("/api/entitlement/check-token", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "same-origin", body: JSON.stringify({ token: tok })
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data && data.valid === false && window.sdFreeTier && typeof window.sdFreeTier.rejectEntitlementToken === "function") {
        window.sdFreeTier.rejectEntitlementToken(tok);
        const fl = document.getElementById("lpFreeLine");
        if (fl) fl.textContent = freeLineText();
      }
    } catch (e) { /* offline: keep */ }
  }

  function init() {
    rebrand();
    // keep brand if another script rewrites the heading later
    const h = document.getElementById("homeHeading");
    if (h && window.MutationObserver) new MutationObserver(rebrand).observe(h, { childList: true, characterData: true, subtree: true });
    // v14.20 r1: always built (plans must be reachable from the kid lock flow on every host); previewRequested kept for old links.
    loadStyles(); buildParentArea();
    checkStoredToken();
    if (takePurchaseReturn()) {
      pendingPurchaseReturn = true;
      const ft = window.sdFreeTier;
      if (ft && typeof ft.openGrownPlans === "function") ft.openGrownPlans();
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
