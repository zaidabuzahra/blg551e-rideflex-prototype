/* ============================================================
   APP CORE — state, navigation, event delegation, presenter panel.
   Screens register themselves in App.screens and App.actions.
   ============================================================ */
(function (root) {
  "use strict";
  var D = root.DemoData, L = root.Logic;

  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  function initialState(role, inst) {
    var I = D.INSTITUTIONS[inst || "tusas"];
    return {
      role: role || "rider",
      inst: I.id,
      stack: [{ name: "home", params: {} }],
      tab: "home",
      plan: { origin: I.origin, destination: "", arrive: "08:30", seats: 2, errors: {}, usedUsual: false },
      defaults: clone(D.DEFAULT_LIMITS),
      tripLimits: null,          /* per-trip limits (R2.4); null = use defaults */
      thisTripOnly: true,
      draft: null,               /* limits being edited on S03 */
      lastMoved: null,
      dirty: false,
      preview: null,             /* C05 what-if: { max } */
      selectedId: null,
      accepted: [],              /* driver: accepted request ids */
      takenIds: [],              /* rides that became full during the demo */
      confirmed: null,           /* { rideId } or { riderIds } */
      tripState: "none",         /* none | ontime | delayed | switched | kept | cancelled */
      pickupZone: null,
      pickupDone: false,
      arCar: null,
      cameraAsked: false,
      flags: { offline: false, seatTaken: false, cameraDenied: false },
      recurring: { days: [true, true, true, true, true, false, false], arrive: "08:30", suggest: true, evening: true },
      privacy: { location: "pickup", prioritiseKnown: true, autoExpire: true, nearPickup: true, contacts: { family: true, colleague: false } },
      onlyIdeal: false,
      lateOk: false,
      messages: null,
      notif: null
    };
  }

  var App = {
    S: initialState(),
    screens: {},
    actions: {},
    timers: [],

    inst: function () { return D.INSTITUTIONS[App.S.inst]; },
    current: function () { return App.S.stack[App.S.stack.length - 1]; },
    limits: function () { var S = App.S; return S.tripLimits || S.defaults[S.role]; },

    later: function (fn, ms) { var t = setTimeout(fn, ms); App.timers.push(t); return t; },
    clearTimers: function () { App.timers.forEach(clearTimeout); App.timers = []; },

    go: function (name, params) {
      App.S.stack.push({ name: name, params: params || {} });
      App.render("fwd");
    },
    replace: function (name, params, dir) {
      App.S.stack[App.S.stack.length - 1] = { name: name, params: params || {} };
      App.render(dir || "fade");
    },
    back: function () {
      if (App.S.stack.length > 1) { App.S.stack.pop(); App.render("back"); }
    },
    resetTo: function (name, params) {
      App.S.stack = [{ name: "home", params: {} }];
      if (name && name !== "home") App.S.stack.push({ name: name, params: params || {} });
      App.render("fade");
    },

    render: function (dir) {
      var cur = App.current();
      var scr = App.screens[cur.name];
      var host = document.getElementById("screens");
      var el = document.createElement("section");
      el.className = "screen" + (dir ? " enter-" + dir : "");
      el.setAttribute("aria-label", scr.title ? scr.title(App.S, cur.params) : cur.name);
      el.innerHTML = scr.render(App.S, cur.params);
      host.innerHTML = "";
      host.appendChild(el);
      if (scr.mount) scr.mount(el, App.S, cur.params);
      var sb = document.getElementById("statusbar");
      sb.classList.toggle("light", !!(scr.darkStatus && scr.darkStatus(App.S, cur.params)));
      var tripPhase = ["trip", "pickup", "chat", "manage", "safety"].indexOf(cur.name) >= 0 || (cur.name === "home" && App.S.confirmed && App.S.tripState !== "cancelled");
      sb.firstElementChild.textContent = tripPhase ? D.NOW_TRIP : D.NOW;
      document.getElementById("phone").classList.toggle("toast-top", cur.name === "pickup");
      App.renderChrome();
      var h = el.querySelector("h1"); if (h && dir) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
      App.syncPresenter();
    },

    /* re-render current screen in place (no animation), keep scroll */
    refresh: function () {
      var sc = document.querySelector("#screens .scroll");
      var top = sc ? sc.scrollTop : 0;
      App.render(null);
      var sc2 = document.querySelector("#screens .scroll");
      if (sc2) sc2.scrollTop = top;
    },

    renderChrome: function () {
      var S = App.S;
      var off = document.getElementById("offline");
      off.hidden = !S.flags.offline;
      var n = document.getElementById("notif");
      if (S.notif) {
        n.hidden = false;
        n.innerHTML = '<span class="ic">' + UI.icon("clock") + '</span><span><span class="t">' + UI.esc(S.notif.title) +
          '</span><br><span class="d">' + UI.esc(S.notif.body) + '</span></span><span class="when">now</span>';
      } else { n.hidden = true; n.innerHTML = ""; }
    },

    /* guard for actions that need the network */
    online: function (what) {
      if (!App.S.flags.offline) return true;
      UI.toast("You're offline. " + what + " will work again when you reconnect.", { icon: "wifiOff" });
      return false;
    },

    /* ---------- Presenter panel ---------- */
    syncPresenter: function () {
      var S = App.S;
      document.querySelectorAll("[data-p-role]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.pRole === S.role)); });
      document.querySelectorAll("[data-p-flag]").forEach(function (b) { b.setAttribute("aria-pressed", String(!!S.flags[b.dataset.pFlag])); });
      var sel = document.getElementById("p-inst"); if (sel) sel.value = S.inst;
    },

    reset: function (role, inst) {
      App.clearTimers();
      UI.closeModal();
      var flags = App.S.flags;
      App.S = initialState(role || App.S.role, inst || App.S.inst);
      App.S.flags.cameraDenied = flags.cameraDenied;
      App.render("fade");
    },

    /* Jump straight to a task's start state (same as Appendix D start states) */
    jump: function (task) {
      var S = App.S;
      App.reset(S.role, S.inst);
      S = App.S;
      S.plan.destination = App.inst().name;
      S.tripLimits = JSON.parse(JSON.stringify(D.TRIP_START_LIMITS));
      if (task === "t1") { S.tripLimits = null; S.plan.destination = ""; App.go("plan"); return; }
      if (task === "t2") { App.S.stack.push({ name: "plan", params: {} }, { name: "flex", params: {} }); App.go("matches", { loaded: true }); return; }
      if (task === "routine") { App.S.stack = [{ name: "home", params: {} }]; App.S.tab = "commutes"; App.go("routine"); return; }
      /* T3 / T4 start from a confirmed trip */
      if (S.role === "rider") S.confirmed = { rideId: "A" };
      else { S.accepted = ["A"]; S.confirmed = { riderIds: ["A"] }; S.pickupZone = "safe"; }
      S.tripState = "ontime";
      App.S.stack = [{ name: "home", params: {} }, { name: "trip", params: {} }];
      if (task === "t3") { App.go("pickup", { mode: "map" }); return; }
      if (task === "chat") { App.go("chat"); return; }
      if (task === "ar") { S.cameraAsked = true; App.go("pickup", { mode: "ar" }); return; }
      if (task === "safety") { App.go("safety"); return; }
      App.render("fade");
      App.later(function () { App.actions.triggerDelay(); }, 600);
    }
  };

  /* ---------- Global delegation ---------- */
  function onClick(e) {
    var t = e.target.closest("[data-act]");
    if (!t || !document.getElementById("phone").contains(t)) return;
    var fn = App.actions[t.dataset.act];
    if (!fn) { console.warn("no action", t.dataset.act); return; }
    e.preventDefault();
    fn(t.dataset, t, e);
  }
  function onInput(e) {
    var t = e.target.closest("[data-input]");
    if (!t) return;
    var fn = App.actions[t.dataset.input];
    if (fn) fn(t.dataset, t, e);
  }

  App.actions.back = function () { App.back(); };
  App.actions.home = function () { App.S.tab = "home"; App.resetTo("home"); };
  App.actions.notif = function () { App.S.notif = null; App.renderChrome(); App.go("manage"); };

  function wirePresenter() {
    document.querySelectorAll("[data-p-role]").forEach(function (b) {
      b.addEventListener("click", function () { App.reset(b.dataset.pRole); UI.toast((b.dataset.pRole === "rider" ? "Rider" : "Driver") + " view, demo reset", { icon: "swap" }); });
    });
    document.querySelectorAll("[data-p-jump]").forEach(function (b) {
      b.addEventListener("click", function () { App.jump(b.dataset.pJump); });
    });
    document.querySelectorAll("[data-p-flag]").forEach(function (b) {
      b.addEventListener("click", function () {
        var f = b.dataset.pFlag; App.S.flags[f] = !App.S.flags[f];
        App.syncPresenter(); App.renderChrome();
        var msg = { offline: App.S.flags.offline ? "Offline mode on" : "Back online",
          seatTaken: App.S.flags.seatTaken ? "Next seat request will hit a 'seat just taken' race" : "Seat race off",
          cameraDenied: App.S.flags.cameraDenied ? "Camera permission will be denied" : "Camera permission allowed" }[f];
        UI.toast(msg, { icon: "info" });
        if (f === "offline") App.refresh();
      });
    });
    document.getElementById("p-delay").addEventListener("click", function () { App.actions.triggerDelay(); });
    document.getElementById("p-reset").addEventListener("click", function () { App.reset(); UI.toast("Demo reset", { icon: "undo" }); });
    document.getElementById("p-inst").addEventListener("change", function (e) { App.reset(App.S.role, e.target.value); });
    var tg = document.getElementById("p-toggle");
    tg.addEventListener("click", function () { document.querySelector(".presenter").classList.toggle("open"); });
    document.addEventListener("keydown", function (e) {
      if (e.target.matches("input, select, textarea")) return;
      if (e.altKey && e.key.toLowerCase() === "r") { App.reset(); }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var phone = document.getElementById("phone");
    phone.addEventListener("click", onClick);
    phone.addEventListener("input", onInput);
    phone.addEventListener("change", onInput);
    document.getElementById("notif").addEventListener("click", function () { App.actions.notif(); });
    wirePresenter();
    App.render("fade");
  });

  root.App = App;
})(window);
