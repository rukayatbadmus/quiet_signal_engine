/* QUIET SIGNAL ENGINE: tracker (Day 1)
   What it does, in plain words:
   1. Asks the visitor for permission. Nothing is recorded before they say yes.
   2. If yes, gives the browser a random "ticket number" (anon_id).
   3. Reports what the visitor does to your Make webhook.
   4. Lets the site report "this ticket belongs to this email" (identify).  */
(function () {
  var C = window.QSE_CONFIG || {};
  var CONSENT_KEY = "qse_consent", ID_KEY = "qse_anon_id", VISITS_KEY = "qse_visits";

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function hasConsent() { return store(CONSENT_KEY) === "yes"; }

  // Ticket number: created once, then remembered in this browser.
  function anonId() {
    var id = store(ID_KEY);
    if (!id) {
      id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : "a" + Date.now() + Math.random().toString(16).slice(2);
      store(ID_KEY, id);
    }
    return id;
  }

  // Counts visits (once per browser session), so we can spot return visitors.
  function visitNumber() {
    var n = parseInt(store(VISITS_KEY) || "0", 10);
    try {
      if (!sessionStorage.getItem("qse_counted")) { n += 1; store(VISITS_KEY, String(n)); sessionStorage.setItem("qse_counted", "1"); }
    } catch (e) {}
    return n || 1;
  }

  var params = new URLSearchParams(location.search);

  // Sends one report to Make. Plain form fields, so no browser pre-checks are needed.
  function send(type, extra) {
    var data = {
      key: C.siteKey, type: type, page: location.pathname.split("/").pop() || "index.html",
      referrer: document.referrer || "", source: params.get("utm_source") || params.get("ref") || "direct",
      visit_number: visitNumber(), ts: new Date().toISOString()
    };
    if (hasConsent()) data.anon_id = anonId();
    for (var k in (extra || {})) data[k] = extra[k];
    if (!C.webhookUrl || C.webhookUrl.indexOf("PASTE") === 0) { console.log("[QSE] webhook not set. Would send:", data); return; }
    try { fetch(C.webhookUrl, { method: "POST", body: new URLSearchParams(data), mode: "no-cors", keepalive: true }); } catch (e) { console.log("[QSE] send failed", e); }
  }

  // Public helper used by the audit form: "this visitor is this person".
  function identify(email, name, channel, extra) {
    var d = { email: email || "", name: name || "", channel: channel || "form" };
    for (var k in (extra || {})) d[k] = extra[k];
    send("identify", d);
  }
  window.QSE = { send: send, identify: identify, hasConsent: hasConsent };

  function startTracking() {
    send("page_view");
    // Any element with data-track="something" reports a click.
    document.addEventListener("click", function (e) {
      var el = e.target.closest("[data-track]");
      if (el) send("click", { target: el.getAttribute("data-track") });
    });
    // Email links carry ?cid=... , which tells us exactly who clicked.
    if (params.get("cid")) identify("", "", "email_link", { contact_id: params.get("cid") });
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
