/* QUIET SIGNAL ENGINE: tracker (Day 2)
   New in this version:
   - Every action earns points. Older points fade (the "half life").
   - Each report to Make now carries the visitor's score and level.
   - When the score passes INVITE_AT, a friendly popup invites them to say hello.
   Replace your old docs/tracker.js with this file. Your edits go in YOUR SECTION only. */
(function () {
  var C = window.QSE_CONFIG || {};

  /* ================= YOUR SECTION (edit me) ================= */
  // Points per action. Page keys are file names. Clicks start with "click:".
  var POINTS = {
    "index.html": 1,
    "packages.html": 3,              // TODO: change these to what YOU think each action is worth
    "case-study.html": 3,
    "audit.html": 2,
    "click:cta_home_audit": 1,
    "click:cta_packages_audit": 2,
    "click:whatsapp_click": 4
  };
  var RETURN_VISIT_BONUS = 2;        // extra points when someone comes back on another day
  var HALF_LIFE_DAYS = 3;            // points lose half their value every 3 days
  var INVITE_AT = 6;                 // score that triggers the popup
  var MAX_INVITES = 2;               // second invite incase a vistor miss the the first one

  // TODO: finish this function. Return "High", "Medium" or "Low" for a score.
  // Pick thresholds so that: 9 -> High, 5 -> Medium, 1 -> Low.
  function levelFor(score) {
    if (score >=6){
      return "High";
      }  else if (score === 5){
      return "Medium"
       } else {

      return "Low"
       }
  }
  /* ========================================================== */

  var CONSENT_KEY = "qse_consent", ID_KEY = "qse_anon_id", VISITS_KEY = "qse_visits";
  var LOG_KEY = "qse_log", INVITED_KEY = "qse_invited", IDENT_KEY = "qse_identified", INVITE_VISIT_KEY = "qse_invite_visit";

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function hasConsent() { return store(CONSENT_KEY) === "yes"; }

  function anonId() {
    var id = store(ID_KEY);
    if (!id) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "a" + Date.now() + Math.random().toString(16).slice(2);
      store(ID_KEY, id);
    }
    return id;
  }

  function visitNumber() {
    var n = parseInt(store(VISITS_KEY) || "0", 10);
    try {
      if (!sessionStorage.getItem("qse_counted")) { n += 1; store(VISITS_KEY, String(n)); sessionStorage.setItem("qse_counted", "1"); }
    } catch (e) {}
    return n || 1;
  }

  /* ---------- scoring ---------- */
  function readLog() { try { return JSON.parse(store(LOG_KEY) || "[]"); } catch (e) { return []; } }
  function addSignal(key) {
    var log = readLog(), now = Date.now();
    for (var i = log.length - 1; i >= 0; i--) {
      if (log[i].k === key && now - log[i].t < 30 * 60 * 1000) return; // same action within 30 min: don't score again
    }
    log.push({ k: key, t: now });
    store(LOG_KEY, JSON.stringify(log.slice(-60)));
  }
  function computeScore() {
    var now = Date.now(), total = 0, log = readLog();
    for (var i = 0; i < log.length; i++) {
      var pts = POINTS[log[i].k] || 0;
      var ageDays = (now - log[i].t) / 86400000;
      total += pts * Math.pow(0.5, ageDays / HALF_LIFE_DAYS);
    }
    if (parseInt(store(VISITS_KEY) || "1", 10) > 1) total += RETURN_VISIT_BONUS;
    return Math.round(total * 10) / 10;
  }

  var params = new URLSearchParams(location.search);
  function pageKey() { return location.pathname.split("/").pop() || "index.html"; }

  function send(type, extra) {
    var data = {
      key: C.siteKey, type: type, page: pageKey(),
      referrer: document.referrer || "", source: params.get("utm_source") || params.get("ref") || "direct",
      visit_number: visitNumber(), ts: new Date().toISOString()
    };
    if (hasConsent()) { var s = computeScore(); data.anon_id = anonId(); data.score = s; data.level = levelFor(s); }
    for (var k in (extra || {})) data[k] = extra[k];
    if (!C.webhookUrl || C.webhookUrl.indexOf("PASTE") === 0) { console.log("[QSE] webhook not set. Would send:", data); return; }
    try { fetch(C.webhookUrl, { method: "POST", body: new URLSearchParams(data), mode: "no-cors", keepalive: true }); } catch (e) { console.log("[QSE] send failed", e); }
  }

  function identify(email, name, channel, extra) {
    var d = { email: email || "", name: name || "", channel: channel || "form" };
    for (var k in (extra || {})) d[k] = extra[k];
    send("identify", d);
    if (email) store(IDENT_KEY, "yes");
  }

  /* ---------- the invitation popup ---------- */
  function injectStyle() {
    var s = document.createElement("style");
    s.textContent = ".invite input{width:100%;margin:8px 0;padding:9px;border:1.5px solid var(--line);border-radius:6px;font:inherit;background:var(--bg);color:var(--ink)}.invite a{margin-right:14px}.invite .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}";
    document.head.appendChild(s);
  }
  function maybeInvite() {
    if (!hasConsent() || store(IDENT_KEY)) return;
    var shown = parseInt(store(INVITED_KEY), 10) || 0;     // invitations shown so far
    if (shown >= MAX_INVITES) return;
    if (computeScore() < INVITE_AT) return;
    var visit = parseInt(store(VISITS_KEY) || "1", 10);
    // The second invitation waits for a later visit, so it never nags in one sitting.
    if (shown >= 1 && visit <= (parseInt(store(INVITE_VISIT_KEY), 10) || 0)) return;
    store(INVITED_KEY, String(shown + 1));
    store(INVITE_VISIT_KEY, String(visit));
    injectStyle();
    var b = document.createElement("div");
    b.className = "consent invite"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Say hello");
    var wa = "https://wa.me/" + (C.whatsappNumber || "");
    b.innerHTML = '<p>' + (shown >= 1
      ? '<strong>Still thinking it over?</strong> If it helps, I will send two quick fixes for how you follow up. Leave your email, or message me on WhatsApp.'
      : '<strong>Looks like you are checking whether I can help.</strong> Want me to look at how your business follows up and send two quick fixes? Leave your email, or message me on WhatsApp.') + '</p>' +
      '<form novalidate><input type="email" aria-label="Your email" placeholder="you@company.com" autocomplete="email">' +
      '<div class="row"><button class="btn" type="submit">Send me the fixes</button>' +
      '<a href="' + wa + '" data-track="whatsapp_click">WhatsApp</a>' +
      '<button class="btn ghost" type="button" id="qse-later">Not now</button></div>' +
      '<p class="note" id="qse-msg" role="status"></p></form>';
    document.body.appendChild(b);
    b.querySelector("#qse-later").onclick = function () { b.remove(); };
    b.querySelector("form").onsubmit = function (e) {
      e.preventDefault();
      var v = b.querySelector("input").value.trim();
      if (!/\S+@\S+\.\S+/.test(v)) { b.querySelector("#qse-msg").textContent = "Please enter a valid email."; return; }
      identify(v, "", "invite_popup");
      b.querySelector("#qse-msg").textContent = "Thanks. I'll reply by email.";
      setTimeout(function () { b.remove(); }, 2500);
    };
  }

  window.QSE = {
    send: send, identify: identify, hasConsent: hasConsent,
    score: function () { var s = computeScore(); console.log("score", s, levelFor(s)); return s; },
    reset: function () { [LOG_KEY, INVITED_KEY, IDENT_KEY, VISITS_KEY, INVITE_VISIT_KEY].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} }); try { sessionStorage.removeItem("qse_counted"); } catch (e) {} console.log("QSE test data cleared"); }
  };

  function startTracking() {
    addSignal(pageKey());
    send("page_view");
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-track]");
      if (el) { var t = el.getAttribute("data-track"); addSignal("click:" + t); send("click", { target: t }); maybeInvite(); }
    });
    if (params.get("cid")) identify("", "", "email_link", { contact_id: params.get("cid") });
    setTimeout(maybeInvite, 1500);
  }

  function banner() {
    var b = document.createElement("div");
    b.className = "consent"; b.setAttribute("role", "dialog"); b.setAttribute("aria-label", "Cookie choice");
    b.innerHTML = '<p>This site remembers which pages you view, so I can reply with something useful. No ads, no selling data.</p>' +
      '<div><button type="button" class="btn" id="qse-yes">Allow</button> <button type="button" class="btn ghost" id="qse-no">No thanks</button></div>';
    document.body.appendChild(b);
    document.getElementById("qse-yes").onclick = function () { store(CONSENT_KEY, "yes"); b.remove(); startTracking(); };
    document.getElementById("qse-no").onclick = function () { store(CONSENT_KEY, "no"); b.remove(); };
  }

  document.addEventListener("DOMContentLoaded", function () {
    var c = store(CONSENT_KEY);
    if (c === "yes") startTracking(); else if (c !== "no") banner();
  });
})();
