/* ============================================================
   UI KIT — icons, escaping, shared markup builders and overlays
   (toast / snackbar with undo, dialog, bottom sheet).
   ============================================================ */
(function (root) {
  "use strict";

  var P = {
    back: '<path d="M15 18l-6-6 6-6"/>',
    walk: '<circle cx="13" cy="4" r="2"/><path d="M10 22l2-7-3-3 1-5 4 3 3 1M8 12l-2 4"/>',
    car: '<path d="M5 17h14M6 17v2M18 17v2M3 13l2-6h14l2 6v4H3z"/><circle cx="7.5" cy="14" r="1"/><circle cx="16.5" cy="14" r="1"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    seat: '<path d="M7 12V6a2 2 0 012-2h6a2 2 0 012 2v6"/><path d="M5 12h14v4H5zM6 16v4M18 16v4"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c1-3.5 3.5-5 6.5-5s5.5 1.5 6.5 5"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14.5c2.3.3 3.8 1.8 4.5 4.5"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    home: '<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>',
    msg: '<path d="M4 5h16v11H9l-5 4z"/>',
    route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 000-6H9a3 3 0 010-6h6.5"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    chevDown: '<path d="M6 9l6 6 6-6"/>',
    chevRight: '<path d="M9 6l6 6-6 6"/>',
    sliders: '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>',
    swap: '<path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/>',
    ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
    wifiOff: '<path d="M2 8.5a15 15 0 0120 0M5 12a10 10 0 0114 0M8.5 15.5a5 5 0 017 0M12 19h.01M3 3l18 18"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
    spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    signal: '<path d="M4 18h2v2H4zM9 14h2v6H9zM14 10h2v10h-2zM19 6h2v14h-2z" fill="currentColor" stroke="none"/>',
    shieldFill: '<path d="M12 2.5l8 3v6.2c0 4.8-3.4 8.4-8 9.8-4.6-1.4-8-5-8-9.8V5.5z" fill="currentColor" stroke="none"/><path d="M8.6 12.1l2.4 2.4 4.5-4.8" stroke="#fff" stroke-width="2.2"/>',
    send: '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/><path d="M4 4l1.5 1.5M20 4l-1.5 1.5M2 11h2M20 11h2"/>',
    xCircle: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
    share: '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    battery: '<rect x="2" y="7" width="18" height="10" rx="2.5"/><rect x="4" y="9" width="13" height="6" rx="1" fill="currentColor" stroke="none"/><path d="M22 10.5v3"/>'
  };

  function icon(name, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' +
      (extra || "") + ">" + (P[name] || "") + "</svg>";
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function tierPill(tier) {
    if (!tier) return "";
    return '<span class="pill ' + tier + '">' + Logic.TIER_LABEL[tier] + "</span>";
  }

  function trust(verified, familiar) {
    if (!verified) return '<span class="trust unverified">' + icon("alert") + "Not verified</span>";
    return '<span class="trust">' + icon("shield") + "Verified" + (familiar ? " · Familiar" : "") + "</span>";
  }

  /* ---------- Overlays ---------- */
  var phoneEl = function () { return document.getElementById("phone"); };
  var liveEl = function () { return document.getElementById("live"); };

  function announce(text) {
    var el = liveEl(); if (!el) return;
    el.textContent = ""; setTimeout(function () { el.textContent = text; }, 30);
  }

  /* toast(text, {icon, action:{label, fn}, ms}) */
  function toast(text, opts) {
    opts = opts || {};
    var host = document.getElementById("toasts");
    var ms = opts.ms || (opts.action ? 6000 : 2800);
    var t = document.createElement("div");
    t.className = "toast"; t.setAttribute("role", "status");
    t.innerHTML = icon(opts.icon || "check") + '<span class="grow">' + esc(text) + "</span>" +
      (opts.action ? '<button type="button">' + esc(opts.action.label) + "</button>" : "") +
      (opts.action ? '<i class="timer" style="animation: drain ' + ms + 'ms linear forwards"></i>' : "");
    host.innerHTML = ""; host.appendChild(t);
    var done = false;
    function close() { if (done) return; done = true; t.classList.add("out"); setTimeout(function () { t.remove(); }, 260); }
    if (opts.action) t.querySelector("button").addEventListener("click", function () { close(); opts.action.fn(); });
    setTimeout(close, ms);
    announce(text);
  }

  /* dialog({title, body, tone, icon, actions:[{label, kind, fn}]}) */
  var lastFocus = null;
  function dialog(o) {
    var host = document.getElementById("modals");
    lastFocus = document.activeElement;
    host.innerHTML = '<div class="scrim" data-close="1"></div><div class="dialog" role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby="dlg-b">' +
      (o.icon ? '<div class="icon-top ' + (o.tone || "info") + '">' + icon(o.icon) + "</div>" : "") +
      '<h3 id="dlg-t">' + esc(o.title) + '</h3><p id="dlg-b">' + o.body + '</p><div class="stack">' +
      o.actions.map(function (a, i) { return '<button type="button" class="btn btn-' + (a.kind || "secondary") + '" data-i="' + i + '">' + esc(a.label) + "</button>"; }).join("") +
      "</div></div>";
    wireModal(host, o.actions, o.dismissIndex);
  }

  /* sheet({title, body(html), actions}) — bottom sheet */
  function sheet(o) {
    var host = document.getElementById("modals");
    lastFocus = document.activeElement;
    host.innerHTML = '<div class="scrim" data-close="1"></div><div class="bsheet" role="dialog" aria-modal="true" aria-labelledby="sh-t">' +
      '<h3 id="sh-t">' + esc(o.title) + "</h3>" + (o.body || "") +
      '<div class="stack" style="display:grid;gap:8px">' +
      (o.actions || []).map(function (a, i) { return '<button type="button" class="btn btn-' + (a.kind || "secondary") + '" data-i="' + i + '">' + esc(a.label) + "</button>"; }).join("") +
      "</div></div>";
    wireModal(host, o.actions || [], o.dismissIndex);
    if (o.onOpen) o.onOpen(host);
  }

  function wireModal(host, actions, dismissIndex) {
    function close() { host.innerHTML = ""; document.removeEventListener("keydown", onKey); if (lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (e) {} }
    function onKey(e) { if (e.key === "Escape") { close(); if (dismissIndex != null) actions[dismissIndex].fn && actions[dismissIndex].fn(); } }
    document.addEventListener("keydown", onKey);
    host.querySelector(".scrim").addEventListener("click", function () { close(); if (dismissIndex != null && actions[dismissIndex].fn) actions[dismissIndex].fn(); });
    host.querySelectorAll("[data-i]").forEach(function (b) {
      b.addEventListener("click", function () { var a = actions[+b.dataset.i]; close(); if (a.fn) a.fn(); });
    });
    var first = host.querySelector("[data-i]"); if (first) first.focus();
  }
  function closeModal() { var h = document.getElementById("modals"); if (h) h.innerHTML = ""; }

  root.UI = { icon: icon, esc: esc, tierPill: tierPill, trust: trust, toast: toast, dialog: dialog, sheet: sheet, closeModal: closeModal, announce: announce };
})(window);
