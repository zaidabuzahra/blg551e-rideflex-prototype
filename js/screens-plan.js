/* ============================================================
   SCREENS: S01 Home (+ S10 Commutes, S11 Profile, S12 More tabs),
            S02 Plan Trip, S03 Set Flexibility   — Task T1
   ============================================================ */
(function () {
  "use strict";
  var D = DemoData, L = Logic, I = UI.icon, esc = UI.esc;
  var A = App.actions;

  function steps(n) {
    var names = ["Plan", "Flexibility", App.S.role === "rider" ? "Choose ride" : "Choose riders", "Confirm"];
    return '<div class="steps" aria-hidden="true">' + [1, 2, 3, 4].map(function (i) { return '<span class="' + (i <= n ? "on" : "") + '"></span>'; }).join("") +
      '</div><div class="steps-label">Step ' + n + " of 4 · " + names[n - 1] + "</div>";
  }
  App.steps = steps;

  function deadline() { return App.S.plan.arrive; }
  App.deadline = deadline;

  /* ======================= S01 HOME + TABS ======================= */
  App.screens.home = {
    title: function () { return "Home"; },
    render: function (S) {
      var body = { home: homeTab, commutes: commutesTab, profile: profileTab, more: moreTab }[S.tab](S);
      var tabs = [["home", "home", "Home"], ["commutes", "calendar", "Commutes"], ["profile", "user", "Profile"], ["more", "grid", "More"]];
      return '<div class="scroll">' + body + '<div class="demo-tag">Prototype preview · Simulated data</div></div>' +
        '<nav class="tabbar" aria-label="Main">' + tabs.map(function (t) {
          return '<button type="button" data-act="tab" data-tab="' + t[0] + '"' + (S.tab === t[0] ? ' aria-current="page"' : "") + ">" + I(t[1]) + t[2] + "</button>";
        }).join("") + "</nav>";
    }
  };
  A.tab = function (d) { App.S.tab = d.tab; App.render("fade"); };

  function homeTab(S) {
    var inst = App.inst();
    var trip = "";
    if (S.confirmed && S.tripState !== "cancelled") {
      var st = { ontime: ["ok", "On time"], delayed: ["bad", "Delayed"], switched: ["ok", "Updated"], kept: ["warn", "Delayed · kept"] }[S.tripState] || ["ok", "Confirmed"];
      var line = S.role === "rider" ? App.rideFor(S).point + " · " + App.rideFor(S).arrival
        : S.accepted.length + " rider" + (S.accepted.length > 1 ? "s" : "") + " · +" + App.driverTotal() + " min";
      trip = '<button type="button" class="card trip-card" data-act="openTrip"><span class="ic">' + I(S.role === "rider" ? "walk" : "car") +
        '</span><span style="flex:1"><span class="status ' + st[0] + '">' + st[1] + '</span><br><span class="t">Today · ' + esc(line) + '</span><br><span class="d">Home → ' + esc(inst.short) + "</span></span>" + I("chevRight", ' style="width:20px;height:20px"') + "</button>";
    } else if (S.tripState === "cancelled") {
      trip = '<div class="card" style="padding:14px"><span class="status mute">Cancelled</span><div class="t" style="font-weight:700;margin-top:4px">Today\'s trip was cancelled</div><div class="d" style="font-size:13px;color:var(--c-ink-2)">Plan a new trip below.</div></div>';
    } else {
      trip = '<div class="card empty" style="padding:20px 14px"><div class="art" style="width:64px;height:64px">' + I("route") + '</div><h3 style="font-size:16px">No trips planned yet</h3><p style="font-size:13px">Pick a role above to plan today\'s commute. Your trips show up here.</p></div>';
    }
    return '<div class="pad" style="padding-top:12px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center"><div><div style="font-size:14px;color:var(--c-ink-2)">Good morning</div><h1 style="margin:2px 0 0;font-size:26px">Where to today?</h1></div>' +
      '<span class="pill ok">' + I("shield") + esc(inst.short) + " verified</span></div>" +
      '<div class="role-cards" style="margin-top:18px">' +
      '<button type="button" class="role-card dark" data-act="startRole" data-role="rider"><span class="ic">' + I("walk") + '</span><span><span class="t">Find a ride</span><br><span class="d">Walk to a nearby pickup point</span></span></button>' +
      '<button type="button" class="role-card" data-act="startRole" data-role="driver"><span class="ic">' + I("car") + '</span><span><span class="t">Offer a ride</span><br><span class="d">Pick up colleagues on your way</span></span></button></div>' +
      '<div class="section-title">Today</div>' + trip +
      '<div class="section-title">Your usual commute</div>' +
      '<div class="card" style="padding:14px;display:flex;gap:12px;align-items:center"><span class="ic" style="width:44px;height:44px;border-radius:12px;background:var(--c-surface-2);display:grid;place-items:center">' + I("calendar", ' style="width:22px;height:22px"') + '</span>' +
      '<span style="flex:1"><b>Mon–Fri · arrive ' + S.recurring.arrive + '</b><br><span style="font-size:13px;color:var(--c-ink-2)">' + esc(inst.origin) + " → " + esc(inst.short) + '</span></span><button type="button" class="chip" data-act="useUsual">Use</button></div>' +
      "</div>";
  }
  A.startRole = function (d) {
    var S = App.S;
    if (S.role !== d.role) { S.role = d.role; S.tripLimits = null; S.accepted = []; S.confirmed = null; S.tripState = "none"; }
    App.go("plan");
  };
  A.useUsual = function () {
    var S = App.S; S.plan.destination = App.inst().name; S.plan.arrive = S.recurring.arrive; S.plan.usedUsual = true; S.plan.errors = {};
    App.go("plan"); UI.toast("Filled in from your usual commute", { icon: "calendar" });
  };
  A.openTrip = function () { App.go("trip"); };

  /* ---------- Commutes tab → S10e Edit weekly routine ---------- */
  function commutesTab(S) {
    var l = S.defaults[S.role], plus = S.role === "driver" ? "+" : "";
    var days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].filter(function (d, i) { return S.recurring.days[i]; });
    return '<div class="topbar"><h1>Commutes</h1></div><div class="pad">' +
      '<button type="button" class="card trip-card" data-act="openRoutine"><span class="ic">' + I("calendar") + '</span><span style="flex:1"><span class="t">Morning routine · arrive by ' + S.recurring.arrive + '</span><br><span class="d">' + days.join(", ") + " · defaults " + plus + l.ideal + "·" + plus + l.acceptable + "·" + plus + l.maximum + 'm</span></span>' + I("chevRight", ' style="width:20px;height:20px"') + "</button>" +
      '<p style="font-size:13px;color:var(--c-ink-3)">One-off trip edits never overwrite your saved defaults.</p>' +
      '<button type="button" class="btn btn-primary" data-act="useUsual">Plan today from this routine</button></div>';
  }
  A.openRoutine = function () { App.go("routine"); };

  App.screens.routine = {
    title: function () { return "Edit weekly routine"; },
    render: function (S) {
      var r = S.recurring, l = S.defaults[S.role], plus = S.role === "driver" ? "+" : "";
      var days = ["M", "T", "W", "T", "F", "S", "S"], full = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
      function mini(k, name, sub, col) { return '<div><span class="n"><i style="background:' + col + '"></i>' + name + "</span><b>" + plus + l[k] + ' min</b><span class="d">' + sub + "</span></div>"; }
      return '<div class="v-screen-head"><button type="button" class="v-circle" data-act="back" aria-label="Back">' + I("back") + "</button><h1>Edit weekly routine</h1></div>" +
        '<div class="scroll">' +
        '<div class="v-box"><div class="r1"><span class="k">Morning routine</span><span class="brand">Arrive by ' + r.arrive + "</span></div>" +
        "<h2>Home → " + esc(App.inst().short) + '</h2><div class="v-days">' +
        days.map(function (d, i) { return '<button type="button" data-act="toggleDay" data-i="' + i + '" aria-pressed="' + r.days[i] + '" aria-label="' + full[i] + '">' + d + "</button>"; }).join("") + "</div></div>" +
        '<div class="v-box"><div class="r1"><b style="font-size:16px;font-family:var(--font-head);white-space:nowrap">Saved flexibility defaults</b><button type="button" class="v-linkbtn" data-act="editDefaults">Edit on map →</button></div>' +
        '<div class="v-mini">' + mini("ideal", "Ideal", "Preferred", "var(--tier-ideal)") + mini("acceptable", "Acceptable", "Okay", "var(--tier-acc)") + mini("maximum", "Max", "Hard cap", "var(--tier-max)") + "</div>" +
        '<div style="font-size:13.5px;color:#6f7076">One-off trip edits never overwrite these saved defaults.</div></div>' +
        '<div class="v-toggles">' +
        '<div class="row"><span><div class="t">Evening return trip</div><div class="d">' + esc(App.inst().short) + ' → Home · Depart 17:45</div></span><button type="button" class="switch" role="switch" aria-label="Evening return trip" aria-checked="' + r.evening + '" data-act="toggleRec" data-k="evening"></button></div>' +
        '<div class="row"><span><div class="t">Evening match alerts</div><div class="d">Suggest verified rides at 20:00</div></span><button type="button" class="switch" role="switch" aria-label="Evening match alerts" aria-checked="' + r.suggest + '" data-act="toggleRec" data-k="suggest"></button></div></div>' +
        "</div>" +
        '<div class="v-bottom"><button type="button" class="btn btn-primary" data-act="saveRoutine">Save weekly routine</button><div class="demo-tag">Prototype preview · Simulated data</div></div>';
    }
  };
  A.toggleDay = function (d) { var r = App.S.recurring; r.days[d.i] = !r.days[d.i]; App.refresh(); };
  A.toggleRec = function (d) { var r = App.S.recurring; r[d.k] = !r[d.k]; App.refresh(); };
  A.saveRoutine = function () {
    App.back();
    UI.toast("Weekly routine saved" + (App.S.recurring.suggest ? " · alerts at 20:00 (demo: no real notifications)" : ""), { icon: "calendar" });
  };
  A.editDefaults = function () { App.S.draft = null; App.go("flex", { defaults: true }); };

  /* ---------- Profile tab ---------- */
  function profileTab(S) {
    var p = S.privacy;
    return '<div class="topbar"><h1>Profile</h1></div><div class="pad">' +
      '<div class="card" style="padding:16px;display:flex;gap:14px;align-items:center"><span style="width:56px;height:56px;border-radius:50%;background:var(--c-accent-soft);display:grid;place-items:center;font-weight:800;color:var(--c-accent-ink);font-size:20px">' + (S.role === "rider" ? "EA" : "EY") + '</span>' +
      '<span><b style="font-size:17px">' + (S.role === "rider" ? "Elif A." : "Emre Y.") + '</b><br><span class="trust">' + I("shield") + "Verified " + esc(App.inst().name) + " member</span></span></div>" +
      '<div class="section-title">Safety and privacy</div>' +
      '<button type="button" class="action" data-act="openSafety"><span class="ic">' + I("shield") + '</span><span style="flex:1"><span class="t">Safety &amp; live sharing</span><br><span class="d">Trusted contacts, near-pickup GPS, report or block</span></span>' + I("chevRight", ' style="width:18px;height:18px"') + "</button>" +
      '<div class="card" style="padding:4px 16px;margin-top:10px"><div class="toggle-row"><span><span class="t">Prioritise people I know</span><br><span class="d">Familiar commuters are listed first</span></span><button type="button" class="switch" role="switch" aria-label="Prioritise people I know" aria-checked="' + p.prioritiseKnown + '" data-act="toggleKnown"></button></div></div>' +
      '<div class="section-title">Familiar commuters</div><div class="card" style="padding:4px 16px"><ul class="rows">' +
      D.FAMILIAR.filter(function (f) { return f.name !== (S.role === "driver" ? "Emre Y." : ""); }).map(function (f) { return '<li><span>' + esc(f.name) + '</span><span class="k" style="font-size:13px">' + esc(f.note) + "</span></li>"; }).join("") + "</ul></div></div>";
  }
  A.toggleKnown = function () { var p = App.S.privacy; p.prioritiseKnown = !p.prioritiseKnown; App.refresh(); };
  A.openSafety = function () { App.go("safety"); };

  /* ---------- S12 Additional features ---------- */
  function moreTab() {
    function item(ic, t, dsc, what) {
      return '<button type="button" class="action" data-act="soon" data-what="' + what + '"><span class="ic">' + I(ic) + '</span><span style="flex:1"><span class="t">' + t + '</span><br><span class="d">' + dsc + '</span></span><span class="pill neutral">Later</span></button>';
    }
    return '<div class="topbar"><h1>More</h1></div><div class="pad"><div class="action-list">' +
      item("route", "Multi-hop journeys", "Combine parts of two rides with one transfer", "Multi-hop journeys") +
      item("users", "Cost sharing", "Split fuel and parking costs fairly", "Cost sharing") +
      item("msg", "Help and feedback", "Tell us what to improve", "Help and feedback") +
      "</div></div>";
  }
  A.soon = function (d) {
    UI.sheet({ title: d.what + " is under development", body: "<p>This prototype focuses on planning, matching, pickup and trip changes. " + esc(d.what) + " is planned for a later version.</p>",
      actions: [{ label: "OK", kind: "primary" }] });
  };

  /* ======================= S02 PLAN TRIP ======================= */
  var TIMES = ["08:00", "08:15", "08:30", "08:45", "09:00", "09:15", "09:30"];
  App.screens.plan = {
    title: function () { return "Plan a trip"; },
    render: function (S) {
      var p = S.plan, e = p.errors, inst = App.inst();
      var nErr = Object.keys(e).length;
      function err(k) { return e[k] ? '<div class="err" id="err-' + k + '">' + I("alert") + esc(e[k]) + "</div>" : ""; }
      return '<div class="topbar"><button type="button" class="iconbtn" data-act="back" aria-label="Back">' + I("back") + "</button><h1>Plan a trip</h1></div>" + steps(1) +
        '<div class="scroll"><div class="pad">' +
        (nErr ? '<div class="banner err" role="alert" style="margin-bottom:14px">' + I("alert") + '<span class="grow"><b>Fix ' + nErr + " thing" + (nErr > 1 ? "s" : "") + " to continue</b>Check the highlighted field" + (nErr > 1 ? "s" : "") + " below.</span></div>" : "") +
        '<div class="field"><span class="label" id="role-l">I am</span><div class="seg" role="group" aria-labelledby="role-l">' +
        '<button type="button" data-act="setRole" data-role="rider" aria-pressed="' + (S.role === "rider") + '">' + I("walk") + "Looking for a ride</button>" +
        '<button type="button" data-act="setRole" data-role="driver" aria-pressed="' + (S.role === "driver") + '">' + I("car") + "Driving</button></div></div>" +
        (p.usedUsual ? "" : '<button type="button" class="chip" data-act="useUsualHere" style="margin:-4px 0 14px">' + I("calendar") + "Use my usual commute</button>") +
        '<div class="field' + (e.origin ? " invalid" : "") + '"><label for="f-origin">From</label><input class="input" id="f-origin" data-input="planField" data-k="origin" value="' + esc(p.origin) + '" placeholder="Start address" autocomplete="off"' + (e.origin ? ' aria-invalid="true" aria-describedby="err-origin"' : "") + ">" + err("origin") + "</div>" +
        '<div class="field' + (e.destination ? " invalid" : "") + '"><label for="f-dest">To</label><input class="input" id="f-dest" data-input="planField" data-k="destination" value="' + esc(p.destination) + '" placeholder="Your institution or campus" autocomplete="off"' + (e.destination ? ' aria-invalid="true" aria-describedby="err-destination"' : "") + ">" + err("destination") +
        '<div class="chips">' + [inst.name, inst.short + " · North gate"].map(function (n) { return '<button type="button" class="chip" data-act="pickDest" data-v="' + esc(n) + '">' + I("pin") + esc(n) + "</button>"; }).join("") + "</div></div>" +
        '<div class="field' + (e.arrive ? " invalid" : "") + '"><label for="f-arrive">Arrive by</label><select class="input" id="f-arrive" data-input="planField" data-k="arrive"' + (e.arrive ? ' aria-invalid="true" aria-describedby="err-arrive"' : "") + ">" +
        TIMES.map(function (t) { return "<option" + (t === p.arrive ? " selected" : "") + ">" + t + "</option>"; }).join("") + "</select>" + err("arrive") +
        '<div class="help">It\'s ' + D.NOW + " now. Shared rides need at least 10 minutes to plan.</div></div>" +
        (S.role === "driver" ? '<div class="field"><span class="label" id="seats-l">Free seats</span><div class="stepper" role="group" aria-labelledby="seats-l"><button type="button" data-act="seats" data-d="-1" aria-label="Fewer seats"' + (p.seats <= 1 ? " disabled" : "") + '>−</button><output aria-live="polite">' + p.seats + '</output><button type="button" data-act="seats" data-d="1" aria-label="More seats"' + (p.seats >= 4 ? " disabled" : "") + ">+</button></div><div class=\"help\">1 to 4 passengers</div></div>" : "") +
        "</div></div>" +
        '<div class="footer"><button type="button" class="btn btn-primary" data-act="planNext">Next: set flexibility</button><div class="demo-tag">Prototype preview · Simulated data</div></div>';
    }
  };
  A.setRole = function (d) {
    var S = App.S; if (S.role === d.role) return;
    S.role = d.role; S.tripLimits = null; S.draft = null; S.accepted = []; S.confirmed = null; S.tripState = "none";
    App.refresh();
  };
  A.useUsualHere = function () { var p = App.S.plan; p.destination = App.inst().name; p.arrive = App.S.recurring.arrive; p.usedUsual = true; p.errors = {}; App.refresh(); UI.toast("Filled in from your usual commute", { icon: "calendar" }); };
  A.planField = function (d, el) {
    var p = App.S.plan; p[d.k] = el.value;
    if (p.errors[d.k]) { delete p.errors[d.k]; var f = el.closest(".field"); f.classList.remove("invalid"); var er = f.querySelector(".err"); if (er) er.remove(); el.removeAttribute("aria-invalid"); }
  };
  A.pickDest = function (d) { var p = App.S.plan; p.destination = d.v; delete p.errors.destination; App.refresh(); };
  A.seats = function (d) { var p = App.S.plan; p.seats = Math.max(1, Math.min(4, p.seats + +d.d)); App.refresh(); };
  A.planNext = function () {
    var p = App.S.plan, e = {};
    if (!p.origin.trim()) e.origin = "Enter where you're starting from";
    if (!p.destination.trim()) e.destination = "Choose where you're going";
    else if (p.destination.trim().length < 3) e.destination = "That place name looks too short";
    if (L.toMin(p.arrive) < L.toMin(D.NOW) + 10) e.arrive = p.arrive + " is too soon. Choose " + L.fromMin(L.toMin(D.NOW) + 10) + " or later";
    p.errors = e;
    if (Object.keys(e).length) {
      App.refresh();
      var first = document.querySelector(".field.invalid .input"); if (first) first.focus();
      UI.announce("Please fix " + Object.keys(e).length + " field(s)");
      return;
    }
    App.S.draft = null;
    App.go("flex");
  };

  /* ======================= S03 SET FLEXIBILITY (v2) =======================
     Rider: walking rings around Home. Driver: detour branches off the route.
     Both: three draggable labelled handles, tier cards with incremental
     counts, order guard (R1.1) and "This trip only". */
  var TIERS = [["ideal", "Ideal"], ["acceptable", "Acceptable"], ["maximum", "Max"]];
  var SUBS = { rider: { ideal: "Preferred", acceptable: "Okay walk", maximum: "Hard cap" }, driver: { ideal: "Preferred", acceptable: "Okay detour", maximum: "Hard cap" } };
  var MAP_H = { rider: 600, driver: 560 };

  function counts(S, l) { return S.role === "rider" ? L.riderCounts(D.RIDES, l) : L.driverCounts(D.REQUESTS, l); }
  function badMap(v) { var b = {}; v.problems.forEach(function (p) { b[p.low] = true; }); return b; }
  function pct(x, y, role) { return "left:" + (x / 390 * 100).toFixed(2) + "%;top:" + (y / MAP_H[role] * 100).toFixed(2) + "%"; }

  function mapSvg(S) {
    var l = S.draft, bad = badMap(L.validateOrder(l));
    return S.role === "rider" ? Maps.riderRings({ limits: l, bad: bad }) : Maps.driverBranches({ limits: l, bad: bad });
  }
  function pillPos(S, k) {
    if (S.role === "rider") return Maps.ringPillPos(k, S.draft[k]);
    var h = Maps.HANDLE_POS[k]; return { x: h[0], y: h[1] };
  }
  function pillHtml(S, k, label, bad) {
    var plus = S.role === "driver" ? "+" : "", p = pillPos(S, k);
    return '<div class="v-pill ' + k + (bad ? " bad" : "") + '" data-pill="' + k + '" role="slider" tabindex="0" aria-label="' + label + ' limit" aria-valuemin="0" aria-valuemax="' + L.LIMIT_MAX + '" aria-valuenow="' + S.draft[k] + '" aria-valuetext="' + S.draft[k] + ' minutes" style="' + pct(p.x, p.y, S.role) + '">' +
      '<span class="dot"></span><span class="lbl">' + label + " " + plus + S.draft[k] + 'm</span><span class="arr" aria-hidden="true"><svg viewBox="0 0 24 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8h20M6 4L2 8l4 4M18 4l4 4-4 4"/></svg></span></div>';
  }
  function labelsHtml(S) {
    if (S.role === "rider") return "";
    var B = Maps.BRANCH, out = "";
    D.REQUESTS.forEach(function (r) {
      var g = B[r.id];
      if (r.traffic) out += '<div class="v-maplabel traffic" style="' + pct(g.label[0], g.label[1], "driver") + '">Traffic +' + r.detour + "m</div>";
      else out += '<div class="v-maplabel" style="' + pct(g.label[0], g.label[1], "driver") + '">' + esc(g.labelText) + "</div>";
    });
    out += '<div class="v-maplabel inst" style="' + pct(322, 150, "driver") + '">' + esc(App.inst().short) + "</div>";
    return out;
  }

  function sheetHtml(S, p) {
    var l = S.draft, v = L.validateOrder(l), bad = badMap(v), c = counts(S, l), rider = S.role === "rider";
    var plus = rider ? "" : "+", def = S.defaults[S.role];
    var badge = {};
    if (v.ok) { badge.ideal = ['first', c.ideal]; badge.acceptable = ['', "+" + (c.acceptable - c.ideal)]; badge.maximum = ['', "+" + (c.maximum - c.acceptable)]; }
    else {
      var pr = v.problems[0];
      TIERS.forEach(function (t) { badge[t[0]] = ['ok', "OK"]; });
      badge[pr.low] = ['bang', "!"]; badge[pr.high] = ['', "≥" + plus + l[pr.low] + "m"];
    }
    var tiers = '<div class="v-tiers">' + TIERS.map(function (t) {
      var k = t[0], isBad = !v.ok && bad[k];
      var sub = isBad ? "Past " + plus + l[v.problems[0].high] + "m" : SUBS[S.role][k];
      return '<div class="v-tier' + (isBad ? " bad" : "") + '"><div class="n"><span class="dot" style="background:var(--tier-' + (k === "acceptable" ? "acc" : k === "maximum" ? "max" : "ideal") + ')"></span>' + t[1] +
        '<span class="badge ' + badge[k][0] + '">' + badge[k][1] + '</span></div><div class="v" data-v="' + k + '">' + plus + l[k] + ' min</div><div class="d">' + sub + "</div></div>";
    }).join("") + "</div>";
    var head;
    if (!v.ok) head = '<div><h1 class="err">' + (rider ? "Rings" : "Branches") + ' out of order</h1><div class="sub err">' + esc(v.problems[0].rule) + "</div></div>";
    else if (p.defaults) head = "<div><h1>" + (rider ? "Default walking radius" : "Default detour limits") + '</h1><div class="sub">Used for every routine trip</div></div>';
    else head = "<div><h1>" + (rider ? "Walking radius" : "Detour meeting points") + '</h1><div class="sub">' + (rider ? c.maximum + " ride" + (c.maximum === 1 ? "" : "s") + " match" : c.maximum + " point" + (c.maximum === 1 ? "" : "s") + " · " + c.maximum + " rider" + (c.maximum === 1 ? "" : "s") + " match") + "</div></div>";
    var when = '<div class="when">' + App.deadline() + (rider ? "" : " · " + S.plan.seats + " seats") + "</div>";
    var row = p.defaults ? "" : '<div class="v-row"><span class="t">This trip only</span><span class="d">Defaults ' + plus + def.ideal + "·" + plus + def.acceptable + "·" + plus + def.maximum + 'm</span><button type="button" class="switch" role="switch" aria-label="This trip only" aria-checked="' + S.thisTripOnly + '" data-act="toggleTripOnly"></button></div>';
    var btn = !v.ok ? '<button type="button" class="btn v-disabled" aria-disabled="true" data-act="flexNext">Fix order to continue</button>'
      : p.defaults ? '<button type="button" class="btn btn-primary" data-act="saveDefaults">Save defaults</button>'
      : '<button type="button" class="btn btn-primary" data-act="flexNext">' + (rider ? "Find " + c.maximum + " ride" : "View " + c.maximum + " request") + (c.maximum === 1 ? "" : "s") + "</button>";
    return { head: '<div class="v-head">' + head + when + "</div>", body: tiers + row, btn: btn };
  }

  function chipHtml(S) {
    var v = L.validateOrder(S.draft);
    if (!v.ok) return '<button type="button" class="v-chip err" data-act="fixOrder">' + esc(v.problems[0].message) + " · Tap to fix</button>";
    return '<span class="v-chip">' + (S.role === "rider" ? "Drag rings · Ideal ≤ Acceptable ≤ Max" : "Drag branch handles · Traffic-aware routes") + "</span>";
  }

  App.screens.flex = {
    title: function (S) { return S.role === "rider" ? "Walking radius" : "Detour meeting points"; },
    render: function (S, p) {
      if (!S.draft) { S.draft = JSON.parse(JSON.stringify(p.defaults ? S.defaults[S.role] : App.limits())); S.dirty = false; }
      var v = L.validateOrder(S.draft), bad = badMap(v), sh = sheetHtml(S, p);
      var pills = TIERS.map(function (t) { return pillHtml(S, t[0], t[1], bad[t[0]]); }).join("");
      return '<div class="v-map" id="flex-map" style="height:560px;padding-top:0">' +
        '<div id="flex-wrap" style="position:relative;width:100%;aspect-ratio:390/' + MAP_H[S.role] + '"><div id="flex-svg" style="position:absolute;inset:0">' + mapSvg(S) + "</div>" + labelsHtml(S) + pills + "</div></div>" +
        '<div class="v-top"><button type="button" class="v-back" data-act="flexBack">' + I("back") + (p.defaults ? "Routine" : "Plan") + '</button><span id="flex-chip">' + chipHtml(S) + "</span></div>" +
        '<div class="v-sheet" style="top:' + (p.defaults ? 540 : 516) + 'px"><div id="flex-head">' + sh.head + '</div><div id="flex-body">' + sh.body + '</div><div class="v-foot" id="flex-foot">' + sh.btn + '<div class="demo-tag">Prototype preview · Simulated data</div></div></div>';
    },
    mount: function (el, S) {
      var wrap = el.querySelector("#flex-wrap");
      var drag = null;
      function toMap(e) { var r = wrap.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * 390, y: (e.clientY - r.top) / r.width * 390 }; }
      wrap.addEventListener("pointerdown", function (e) {
        var pill = e.target.closest("[data-pill]"); if (!pill) return;
        e.preventDefault(); pill.setPointerCapture(e.pointerId);
        drag = { k: pill.dataset.pill, start: toMap(e), v0: S.draft[pill.dataset.pill], el: pill };
      });
      wrap.addEventListener("pointermove", function (e) {
        if (!drag) return;
        var m = toMap(e), v;
        if (S.role === "rider") v = Maps.ringMin(Math.hypot(m.x - Maps.CX, m.y - Maps.CY));
        else v = drag.v0 + (m.x - drag.start.x) / 16;
        setLimit(drag.k, v);
      });
      ["pointerup", "pointercancel"].forEach(function (t) { wrap.addEventListener(t, function () { drag = null; }); });
      wrap.addEventListener("keydown", function (e) {
        var pill = e.target.closest("[data-pill]"); if (!pill) return;
        var d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
        if (d) { e.preventDefault(); setLimit(pill.dataset.pill, S.draft[pill.dataset.pill] + d); }
      });
    }
  };

  function setLimit(k, v) {
    var S = App.S; v = Math.max(0, L.clampLimit(v));
    if (S.draft[k] === v) return;
    var before = L.validateOrder(S.draft).ok;
    S.draft[k] = v; S.lastMoved = k; S.dirty = true;
    updateFlex(k);
    var after = L.validateOrder(S.draft);
    if (before && !after.ok) UI.announce(after.problems[0].message);
  }
  App.setLimit = setLimit;

  function updateFlex(changed) {
    var S = App.S, p = App.current().params, v = L.validateOrder(S.draft), bad = badMap(v), sh = sheetHtml(S, p);
    document.getElementById("flex-svg").innerHTML = mapSvg(S);
    document.getElementById("flex-chip").innerHTML = chipHtml(S);
    document.getElementById("flex-head").innerHTML = sh.head;
    document.getElementById("flex-body").innerHTML = sh.body;
    document.getElementById("flex-foot").innerHTML = sh.btn + '<div class="demo-tag">Prototype preview · Simulated data</div>';
    var plus = S.role === "driver" ? "+" : "";
    document.querySelectorAll("[data-pill]").forEach(function (el) {
      var k = el.dataset.pill, pos = pillPos(S, k);
      el.style.left = (pos.x / 390 * 100).toFixed(2) + "%"; el.style.top = (pos.y / MAP_H[S.role] * 100).toFixed(2) + "%";
      el.querySelector(".lbl").textContent = (k === "maximum" ? "Max" : L.TIER_LABEL[k]) + " " + plus + S.draft[k] + "m";
      el.classList.toggle("bad", !!bad[k]);
      el.setAttribute("aria-valuenow", S.draft[k]); el.setAttribute("aria-valuetext", S.draft[k] + " minutes");
    });
    var vv = document.querySelector('[data-v="' + changed + '"]'); if (vv) vv.classList.add("bump");
  }

  A.fixOrder = function () {
    var S = App.S; S.draft = L.fixOrder(S.draft, S.lastMoved || "ideal");
    if (!L.validateOrder(S.draft).ok) S.draft = L.fixOrder(S.draft, "acceptable");
    updateFlex(S.lastMoved); UI.toast("Limits back in order · only the limit you moved changed", { icon: "check" });
  };
  A.toggleTripOnly = function (d, el) {
    var S = App.S;
    if (S.thisTripOnly) {
      UI.dialog({ title: "Also save as your defaults?", icon: "info", tone: "info",
        body: "Your saved defaults are used for every routine trip. Turning this off replaces them with these limits when you continue.",
        actions: [{ label: "Save as defaults too", kind: "primary", fn: function () { S.thisTripOnly = false; el.setAttribute("aria-checked", "false"); UI.toast("These limits will become your defaults", { icon: "info" }); } },
          { label: "Keep this trip only", kind: "secondary" }] });
      return;
    }
    S.thisTripOnly = true; el.setAttribute("aria-checked", "true"); UI.toast("Changes apply to this trip only", { icon: "info" });
  };
  A.flexBack = function () {
    var S = App.S;
    if (!S.dirty) { S.draft = null; App.back(); return; }
    UI.dialog({ title: "Discard your changes?", icon: "alert", tone: "warn",
      body: "You moved your limits. Going back keeps your previous limits.",
      actions: [{ label: "Keep editing", kind: "primary" }, { label: "Discard changes", kind: "secondary", fn: function () { S.draft = null; S.dirty = false; App.back(); } }] });
  };
  A.saveDefaults = function () {
    var S = App.S; S.defaults[S.role] = JSON.parse(JSON.stringify(S.draft)); S.draft = null; S.dirty = false; App.back();
    UI.toast("Saved defaults updated", { icon: "check" });
  };
  A.flexNext = function () {
    var S = App.S, v = L.validateOrder(S.draft);
    if (!v.ok) { UI.toast(v.problems[0].rule + " · tap the red chip to fix", { icon: "alert" }); return; }
    if (!App.online("Finding rides")) return;
    S.tripLimits = JSON.parse(JSON.stringify(S.draft));
    if (!S.thisTripOnly) S.defaults[S.role] = JSON.parse(JSON.stringify(S.draft));
    S.draft = null; S.dirty = false; S.preview = null; S.onlyIdeal = false;
    App.go("matches", { loaded: false });
  };
})();
