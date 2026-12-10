/* ============================================================
   SCREENS: S04 Available rides / Rider requests (+ C05 what-if),
            S05 Review ride / Review request, request status — Task T2
   ============================================================ */
(function () {
  "use strict";
  var D = DemoData, L = Logic, I = UI.icon, esc = UI.esc;
  var A = App.actions;
  var TIER_ORDER = { ideal: 0, acceptable: 1, maximum: 2 };
  var DEMO = '<div class="demo-tag">Prototype preview · Simulated data</div>';

  App.rideFor = function (S) {
    if (!S.confirmed || !S.confirmed.rideId) return null;
    if (S.confirmed.rideId === "E") return D.RIDER_ALTERNATIVE;
    return D.RIDES.filter(function (r) { return r.id === S.confirmed.rideId; })[0];
  };
  App.reqById = function (id) { return id === "E" ? D.DRIVER_ALTERNATIVE : D.REQUESTS.filter(function (r) { return r.id === id; })[0]; };
  App.acceptedObjs = function () { return App.S.accepted.map(App.reqById); };
  App.driverTotal = function () { return L.totalDetour(App.acceptedObjs()); };

  function rides(S) {
    return D.RIDES.map(function (r) {
      if (S.takenIds.indexOf(r.id) >= 0) { var c = JSON.parse(JSON.stringify(r)); c.seats = 0; return c; }
      return r;
    });
  }
  App.ridesNow = rides;

  function eff(S) {
    var l = App.limits(), p = S.preview;
    return { limits: p && p.max != null ? { ideal: l.ideal, acceptable: l.acceptable, maximum: p.max } : l, deadline: p && p.deadline ? p.deadline : S.plan.arrive };
  }
  function tierPill(t) { return t ? '<span class="tpill ' + t + '">' + L.TIER_LABEL[t] + "</span>" : ""; }
  function shield(unv) { return unv ? I("xCircle") : I("shieldFill"); }

  /* ======================= S04 ======================= */
  var RIDER_XY = { A: [177, 207], B: [115, 237], C: [259, 245], D: [292, 172] };
  var REQ_XY = { A: [167, 211], B: [241, 183], L: [110, 232], C: [219, 241] };

  App.screens.matches = {
    title: function (S) { return S.role === "rider" ? "Available rides" : "Rider requests"; },
    render: function (S, params) {
      var rider = S.role === "rider", e = eff(S), l = App.limits(), plus = rider ? "" : "+";
      var list = !params.loaded ? loading(S) : rider ? riderList(S, e) : driverList(S, e);
      var chip = rider
        ? "Home → " + esc(App.inst().short) + " · " + l.ideal + "·" + l.acceptable + "·" + l.maximum + "m"
        : "+" + l.ideal + "·+" + l.acceptable + "·+" + l.maximum + "m · " + S.plan.seats + " seats";
      var sub = rider ? "Within " + e.limits.maximum + "m max walk · Arrive by " + e.deadline : "Target " + e.deadline + " · Max +" + e.limits.maximum + "m total detour";
      return '<div class="v-map" style="height:300px">' + list.map + "</div>" +
        '<div class="v-top"><button type="button" class="v-back" data-act="back">' + I("back") + (rider ? "Limits" : "Detour") + '</button><span style="flex:1"></span><span class="v-chip" style="height:36px;font-size:13.5px">' + chip + '<button type="button" class="edit" data-act="back">Edit</button></span></div>' +
        '<div class="v-sheet" style="top:268px"><div class="v-head" style="align-items:center"><div><h1 style="font-size:25px">' + (rider ? "Available rides" : "Rider requests") + '</h1><div class="sub grey">' + sub + "</div></div>" +
        '<button type="button" class="v-filter" data-act="onlyIdeal" aria-pressed="' + S.onlyIdeal + '">' + plus + l.ideal + "m only</button></div>" +
        '<div class="scroller" id="m-scroll" style="padding-top:2px">' + list.body + "</div>" + footer(S, params) + "</div>";
    },
    mount: function (el, S, params) {
      if (!params.loaded) App.later(function () { var c = App.current(); if (c.name === "matches") { c.params.loaded = true; App.refresh(); } }, 900);
    }
  };

  function loading(S) {
    return { map: Maps.routeMini([]), body: '<div style="display:flex;gap:10px;align-items:center;margin:14px 0 12px;color:var(--c-ink-2);font-size:14px"><span class="spinner dark"></span>Finding verified ' + (S.role === "rider" ? "rides" : "riders") + " within both limits…</div>" +
      '<div class="skel"></div><div class="skel"></div>' };
  }

  function sortKey(S, x) {
    var g = x.ok ? (x.onTime ? 0 : 1) : 2;
    var fam = S.privacy.prioritiseKnown && x.item.familiar ? 0 : 1;
    return g * 100 + fam * 10 + (x.tier ? TIER_ORDER[x.tier] : 5);
  }

  /* ---------- rider ---------- */
  function riderList(S, e) {
    var all = rides(S), l = App.limits();
    var items = all.map(function (r) {
      var m = L.riderMatch(r, e.limits), base = L.riderMatch(r, l).match, st = L.arrivalStatus(r.arrival, e.deadline);
      return { item: r, match: m.match, tier: m.tier, preview: m.match && !base, ok: m.match && r.seats > 0, onTime: st.onTime, st: st };
    }).filter(function (x) { return x.match; });
    if (S.onlyIdeal) items = items.filter(function (x) { return x.tier === "ideal"; });
    items.sort(function (a, b) { return sortKey(S, a) - sortKey(S, b); });
    var hl = items.filter(function (x) { return x.ok && x.onTime; })[0];
    var markers = items.map(function (x) { var p = RIDER_XY[x.item.id]; return { id: x.item.id, x: p[0], y: p[1], fill: x.preview ? "#d97706" : x.ok ? "#27272a" : "#9a9a9f", act: x.ok ? "pickRide" : "whyOff" }; });
    var body = "";
    if (!items.length) body = S.onlyIdeal ? '<p style="color:#6f7076;font-size:14px;margin:16px 0">No ride inside your ' + l.ideal + 'm ideal walk. Tap the filter again to see all.</p>' : noMatch(S, all, l);
    else {
      if (!hl && !S.preview) body += timeAdvice(S, all, l);
      body += items.map(function (x) { return riderCard(x, x === hl); }).join("");
      if (!S.preview && !S.onlyIdeal) body += whatIfCard(S, all, l);
    }
    return { map: Maps.routeMini(markers), body: body };
  }

  function riderCard(x, hl) {
    var r = x.item, full = r.seats <= 0;
    var arr = full ? r.arrival : r.arrival + " · " + (x.onTime ? "On time" : "Late");
    var trust = r.familiar ? "Verified · Familiar · " + r.carShort : r.member ? "Verified member" : "Verified · " + r.carShort;
    return '<button type="button" class="v-card' + (hl ? " hl" : "") + (full ? " off" : "") + (x.preview ? " preview" : "") + '" data-act="' + (full ? "whyOff" : "pickRide") + '" data-id="' + r.id + '"' +
      (full ? ' aria-disabled="true" data-why="Full: no free seats in this car"' : "") + ' aria-label="' + esc(r.point + ", " + r.walk + " minute walk, " + L.riderTotal(r) + " minutes total, arrives " + arr + (full ? ", full" : "")) + '">' +
      '<div class="top"><span class="badge">' + r.id + '</span><span class="main"><div class="name">' + esc(r.point) + '</div><div class="meta">' + r.walk + "m walk + " + r.ride + 'm ride</div></span>' +
      '<span class="right"><div class="big">' + L.riderTotal(r) + ' min total</div><div class="arr' + (full ? '" style="color:#a1a1a6' : x.onTime ? "" : " late") + '">' + arr + "</div></span></div>" +
      '<div class="bottom">' + (x.preview ? '<span class="tpill" style="border-style:dashed;border-color:#d97706;color:#b45309">Preview</span>' : tierPill(x.tier)) +
      '<span class="trust">' + I("shieldFill") + esc(trust) + '</span><span class="seats keep ' + (full ? "red" : hl ? "brand" : "") + '">' + (full ? "Full" : r.seats + " seat" + (r.seats > 1 ? "s" : "")) + "</span></div></button>";
  }

  function noMatch(S, all, l) {
    var w = L.nextUsefulMax(all, l, function (r, cl) { return L.riderMatch(r, cl).match; });
    return '<div class="empty" style="padding:18px 8px"><div class="art" style="width:64px;height:64px">' + I("route") + '</div><h3 style="font-size:17px">No rides inside your rings</h3><p style="font-size:13.5px">Nothing changes until you choose.</p></div>' +
      (w ? '<button type="button" class="action" data-act="previewMax" data-v="' + w.newMax + '"><span class="ic">' + I("walk") + '</span><span style="flex:1"><span class="t">Walk up to ' + w.newMax + ' min</span><br><span class="d">+' + w.added.length + " ride · preview first</span></span></button>" : "");
  }

  function timeAdvice(S, all, l) {
    var t = L.nextUsefulDeadline(all, l, S.plan.arrive);
    return '<div class="v-whatif" style="border-color:#f3b0b0;background:#fff7f7"><div class="h" style="color:#b91c1c">' + I("clock") + "No ride gets you there by " + S.plan.arrive + "</div>" +
      "<p>" + (t ? "Arriving by <b>" + t.deadline + "</b> would give you " + t.adds + " on-time ride" + (t.adds > 1 ? "s" : "") + ". Your " + S.plan.arrive + " target stays until you apply." : "Try another time or day.") + "</p>" +
      (t ? '<button type="button" class="btn" data-act="previewTime" data-v="' + t.deadline + '">' + I("eye") + "Preview arrive by " + t.deadline + "</button>" : "") + "</div>";
  }

  function whatIfCard(S, items, l) {
    var rider = S.role === "rider";
    var isMatch = rider ? function (r, cl) { return L.riderMatch(r, cl).match; } : function (r, cl) { return L.requestMatch(r, cl, App.acceptedObjs(), S.plan.seats).match; };
    var w = L.nextUsefulMax(items, l, isMatch);
    if (!w) return "";
    var names = w.added.map(function (a) { return a.point; }).join(", ");
    var unver = w.added.some(function (a) { return !a.verified; });
    return '<div class="v-whatif"><div class="h">' + I("spark") + "What if you " + (rider ? "walked " + w.newMax + " min?" : "allowed +" + w.newMax + "m?") + "</div>" +
      "<p>+" + w.added.length + " " + (rider ? "ride" : "request") + (w.added.length > 1 ? "s" : "") + " (" + esc(names) + ")" + (unver ? " · <b style=\"color:#dc2626\">not a verified member</b>" : "") + ". Your " + (rider ? "" : "+") + l.maximum + "m cap stays until you apply.</p>" +
      '<button type="button" class="btn" data-act="previewMax" data-v="' + w.newMax + '">' + I("eye") + "Preview</button></div>";
  }

  /* ---------- driver ---------- */
  function driverList(S, e) {
    var l = App.limits(), acc = App.acceptedObjs(), seats = S.plan.seats, total = L.totalDetour(acc);
    var declined = S.declined || [];
    var items = D.REQUESTS.filter(function (r) { return S.accepted.indexOf(r.id) < 0 && declined.indexOf(r.id) < 0; }).map(function (r) {
      var m = L.requestMatch(r, e.limits, acc, seats), base = L.requestMatch(r, l, acc, seats).match, st = L.arrivalStatus(r.arrival, e.deadline);
      return { item: r, ok: m.match, tier: m.tier, reasons: m.reasons, total: m.total, preview: m.match && !base, onTime: st.onTime };
    });
    if (S.onlyIdeal) items = items.filter(function (x) { return x.tier === "ideal"; });
    items.sort(function (a, b) { return sortKey(S, a) - sortKey(S, b); });
    var hl = items.filter(function (x) { return x.ok && x.onTime; })[0];
    var markers = items.map(function (x) { var p = REQ_XY[x.item.id]; return { id: x.item.id, x: p[0], y: p[1], fill: !x.ok ? "#dc2626" : x === hl ? "#27272a" : "#ea580c", act: x.ok ? "pickReq" : "whyOff" }; });
    var body = '<div class="v-banner"><span>Selected detour: +' + total + "m of +" + e.limits.maximum + 'm cap</span><span class="r">' + acc.length + " of " + seats + " seats</span></div>";
    body += acc.map(function (r) {
      return '<div class="v-card accepted"><div class="top"><span class="badge">' + I("check") + '</span><span class="main"><div class="name">' + esc(r.point) + '</div><div class="meta">' + esc(r.rider) + " · +" + r.detour + 'm detour</div></span><span class="right"><span class="tpill done">Accepted</span><br><button type="button" class="undo" data-act="unaccept" data-id="' + r.id + '">Undo</button></span></div></div>';
    }).join("");
    body += items.map(function (x) { return driverCard(x, x === hl, total); }).join("");
    if (!items.length) body += '<p style="color:#6f7076;font-size:14px;margin:12px 0">' + (S.onlyIdeal ? "No request inside your ideal detour." : "No more requests.") + "</p>";
    if (!S.preview && acc.length < seats && !S.onlyIdeal) body += whatIfCard(S, D.REQUESTS.filter(function (r) { return S.accepted.indexOf(r.id) < 0; }), l);
    return { map: Maps.routeMini(markers), body: body };
  }

  function driverCard(x, hl, total) {
    var r = x.item, ok = x.ok, rs = x.reasons[0];
    var trust = !r.verified ? "Outside detour limit" : r.familiar ? "Verified · Familiar" : r.member ? "Verified institutional member" : "Verified";
    if (!ok && r.verified) trust = rs.text;
    var meta = ok ? r.drive + "m drive · " + r.stop : esc(rs.short) + (r.verified ? "" : " · Unverified");
    var right = ok ? '<div class="big">+' + (total + r.detour) + ' min total</div><div class="arr' + (x.onTime ? "" : " late") + '">' + r.arrival + " · " + (x.onTime ? "On time" : "Late") + "</div>"
      : '<div class="big">+' + r.detour + ' min detour</div><div class="arr red keep">' + (rs.code === "seats" ? "No seat" : "Over cap") + "</div>";
    return '<button type="button" class="v-card' + (hl ? " hl" : "") + (ok ? "" : " off") + (x.preview ? " preview" : "") + '" data-act="' + (ok ? "pickReq" : "whyOff") + '" data-id="' + r.id + '"' + (ok ? "" : ' aria-disabled="true" data-why="' + esc(rs.text) + '"') + ">" +
      '<div class="top"><span class="badge">' + esc(r.id) + '</span><span class="main"><div class="name">' + esc(r.point) + '</div><div class="meta">' + meta + '</div></span><span class="right">' + right + "</span></div>" +
      '<div class="bottom">' + (ok ? (x.preview ? '<span class="tpill" style="border-style:dashed;border-color:#d97706;color:#b45309">Preview</span>' : tierPill(x.tier)) : '<span class="tpill blocked keep">Blocked</span>') +
      '<span class="trust' + (ok && r.verified ? "" : " unv") + '">' + shield(!(ok && r.verified)) + esc(ok && !r.verified ? "Not verified · " + r.rider : trust) + '</span><span class="seats keep ' + (ok ? (hl ? "brand" : "") : "red") + '">' + (ok ? "1 seat" : "Disabled") + "</span></div></button>";
  }

  function footer(S, params) {
    if (S.preview) {
      var l = App.limits(), plus = S.role === "rider" ? "" : "+";
      var what = S.preview.max != null
        ? "Previewing <b>" + plus + S.preview.max + "m</b> max. Your saved cap stays <b>" + plus + l.maximum + "m</b> until you apply."
        : "Previewing arrival by <b>" + S.preview.deadline + "</b>. Your target stays <b>" + S.plan.arrive + "</b> until you apply.";
      return '<div class="preview-bar" style="margin:0 -20px" role="region" aria-label="Preview"><p>' + what + '</p><div class="btn-row"><button type="button" class="btn btn-secondary" data-act="withdraw">Withdraw</button><button type="button" class="btn btn-primary" data-act="applyPreview">Apply</button></div><div class="demo-tag" style="color:#aaa">Prototype preview · Simulated data</div></div>';
    }
    var n = S.accepted.length, rider = S.role === "rider";
    return '<div class="v-foot" style="padding-top:8px">' + (!rider && n && params.loaded ? '<button type="button" class="btn btn-primary" data-act="driverDone" style="margin-bottom:8px">Confirm trip · ' + n + " rider" + (n > 1 ? "s" : "") + "</button>" : "") +
      '<button type="button" class="btn btn-soft" data-act="back">Adjust ' + (rider ? "walking radius" : "detour branches") + " on map</button>" + DEMO + "</div>";
  }

  /* ---------- actions ---------- */
  A.onlyIdeal = function () { App.S.onlyIdeal = !App.S.onlyIdeal; App.refresh(); };
  A.whyOff = function (d) { UI.toast("Not available: " + d.why, { icon: "info", ms: 3600 }); };
  A.previewMax = function (d) { App.S.preview = { max: +d.v }; App.S.onlyIdeal = false; App.refresh(); UI.announce("Previewing " + d.v + " minute maximum"); };
  A.previewTime = function (d) { App.S.preview = { deadline: d.v }; App.refresh(); };
  A.withdraw = function () { var l = App.limits(); App.S.preview = null; App.refresh(); UI.toast("Withdrawn · kept your " + (App.S.role === "driver" ? "+" : "") + l.maximum + "m cap", { icon: "undo" }); };
  A.applyPreview = function () {
    var S = App.S, p = S.preview, prevL = JSON.parse(JSON.stringify(App.limits())), prevArr = S.plan.arrive;
    if (p.max != null) S.tripLimits = { ideal: prevL.ideal, acceptable: prevL.acceptable, maximum: p.max };
    if (p.deadline) S.plan.arrive = p.deadline;
    S.preview = null; App.refresh();
    UI.toast(p.max != null ? "Max set to " + (S.role === "driver" ? "+" : "") + p.max + "m for this trip only" : "Arrival target changed to " + p.deadline, { icon: "check",
      action: { label: "Undo", fn: function () { S.tripLimits = prevL; S.plan.arrive = prevArr; App.refresh(); UI.toast("Change undone", { icon: "undo" }); } } });
  };
  A.pickRide = function (d) { App.S.selectedId = d.id; App.go("review"); };
  A.pickReq = function (d) { App.S.selectedId = d.id; App.go("review"); };
  A.unaccept = function (d) { var S = App.S; S.accepted = S.accepted.filter(function (x) { return x !== d.id; }); App.refresh(); UI.toast("Rider removed. They'll be told you can't pick them up.", { icon: "undo" }); };
  A.driverDone = function () {
    var S = App.S; S.confirmed = { riderIds: S.accepted.slice() }; S.tripState = "ontime"; S.pickupZone = null; S.pickupDone = false;
    S.stack = [{ name: "home", params: {} }]; App.go("trip"); UI.toast("Trip confirmed · riders notified");
  };

  /* ======================= S05 ======================= */
  App.screens.review = {
    title: function (S) { return S.role === "rider" ? "Review ride" : "Review request"; },
    render: function (S) { return S.role === "rider" ? riderReview(S) : driverReview(S); }
  };
  function head(t) { return '<div class="v-screen-head"><button type="button" class="v-circle" data-act="back" aria-label="Back">' + I("back") + "</button><h1>" + t + "</h1></div>"; }

  function riderReview(S) {
    var e = eff(S), r = rides(S).filter(function (x) { return x.id === S.selectedId; })[0];
    var m = L.riderMatch(r, e.limits), st = L.arrivalStatus(r.arrival, e.deadline);
    return head("Review ride") + '<div class="scroll">' +
      '<div class="v-hero"><div class="row1"><span class="trustline">' + I("shieldFill") + (r.familiar ? "Verified · Familiar commuter" : "Verified commuter") + '</span><span class="v-outline ' + (m.tier === "acceptable" ? "" : m.tier) + '">' + L.TIER_LABEL[m.tier] + "</span></div>" +
      "<h2>" + esc(r.point) + '</h2><div class="route">Home → ' + esc(App.inst().short) + " · " + esc(r.car.replace("Renault ", "")) + " · " + esc(r.plate) + "</div>" +
      '<div class="v-stats"><div class="v-stat"><div class="k">Total trip</div><div class="v">' + L.riderTotal(r) + ' min</div><div class="d">' + r.walk + "m walk · " + r.ride + "m ride</div></div>" +
      '<div class="v-stat"><div class="k">Arrival</div><div class="v ' + (st.onTime ? "brand" : "red") + '">' + r.arrival + '</div><div class="d ' + (st.onTime ? "brand" : "red") + '">' + (st.onTime ? st.early + "m before " + e.deadline : st.late + "m after " + e.deadline) + "</div></div></div></div>" +
      (st.onTime ? "" : '<div class="v-warn">' + I("alert") + "<span>This ride arrives after your " + e.deadline + " target. You can still take it, but you'll be " + st.late + " min late.</span></div>") +
      '<ul class="v-rows"><li><span class="k">Pickup time</span><span class="v">' + r.pickup + "</span></li>" +
      '<li><span class="k">Walking distance</span><span class="v">' + r.walk + " min · Within " + e.limits.maximum + "m cap</span></li>" +
      '<li><span class="k">Seats available</span><span class="v">' + r.seats + " seat" + (r.seats > 1 ? "s" : "") + "</span></li>" +
      '<li><span class="k">Location privacy</span><span class="v-tag yellow">Near pickup</span></li></ul></div>' +
      '<div class="v-bottom"><button type="button" class="btn btn-primary" data-act="' + (st.onTime ? "requestSeat" : "requestLate") + '">' + (st.onTime ? "Confirm ride" : "Confirm late ride") + "</button>" + DEMO + "</div>";
  }

  function driverReview(S) {
    var e = eff(S), r = App.reqById(S.selectedId), acc = App.acceptedObjs();
    var m = L.requestMatch(r, e.limits, acc, S.plan.seats), st = L.arrivalStatus(r.arrival, e.deadline);
    var total = m.total, left = e.limits.maximum - total, pct = Math.min(100, total / Math.max(1, e.limits.maximum) * 100);
    return head("Review request") + '<div class="scroll">' +
      '<div class="v-hero"><div class="row1"><span class="trustline' + (r.verified ? "" : " unv") + '">' + (r.verified ? I("shieldFill") : I("alert")) + (!r.verified ? "Not verified" : r.familiar ? "Verified · Familiar commuter" : r.member ? "Verified institutional member" : "Verified commuter") + '</span><span class="v-outline ' + (m.tier === "acceptable" ? "" : m.tier) + '">' + L.TIER_LABEL[m.tier] + "</span></div>" +
      "<h2>" + esc(r.point) + '</h2><div class="route">Home → ' + esc(App.inst().short) + " · " + esc(r.zone) + " · 1 seat</div>" +
      '<div class="v-stats"><div class="v-stat"><div class="k">Extra driving</div><div class="v">+' + r.detour + ' min</div><div class="d">' + r.drive + "m total drive</div></div>" +
      '<div class="v-stat"><div class="k">Arrival</div><div class="v ' + (st.onTime ? "brand" : "red") + '">' + r.arrival + '</div><div class="d ' + (st.onTime ? "brand" : "red") + '">' + (st.onTime ? st.early + "m before " + e.deadline : st.late + "m after " + e.deadline) + "</div></div></div>" +
      '<div class="v-budget"><div class="l"><span>Detour budget' + (acc.length ? " (with " + acc.length + " accepted)" : "") + "</span><b>+" + total + "m / +" + e.limits.maximum + "m cap (+" + left + 'm left)</b></div><div class="bar"><i style="width:' + pct + '%"></i></div></div></div>' +
      (st.onTime ? "" : '<div class="v-warn">' + I("alert") + "<span>With this pickup you arrive " + st.late + " min after your " + e.deadline + " target.</span></div>") +
      (r.verified ? "" : '<div class="v-warn">' + I("alert") + "<span>This rider is not a verified member of " + esc(App.inst().name) + ".</span></div>") +
      '<ul class="v-rows"><li><span class="k">Seats after accept</span><span class="v">' + (acc.length + 1) + " of " + S.plan.seats + " filled (" + (S.plan.seats - acc.length - 1) + " open)</span></li>" +
      '<li><span class="k">Pickup zone</span><span class="v-tag">' + esc(r.zone) + "</span></li>" +
      '<li><span class="k">Location privacy</span><span class="v-tag yellow">Near pickup</span></li></ul></div>' +
      '<div class="v-bottom"><button type="button" class="btn btn-primary" data-act="acceptReq">' + (st.onTime && r.verified ? "Accept rider" : "Accept anyway") + "</button>" + DEMO + "</div>";
  }

  A.acceptReq = function () {
    var S = App.S; if (!App.online("Accepting riders")) return;
    var id = S.selectedId, r = App.reqById(id), st = L.arrivalStatus(r.arrival, eff(S).deadline);
    function go() {
      S.accepted.push(id); App.back();
      UI.toast(r.rider + " accepted · total +" + App.driverTotal() + "m", { icon: "check", action: { label: "Undo", fn: function () { S.accepted = S.accepted.filter(function (x) { return x !== id; }); App.refresh(); UI.toast("Acceptance undone", { icon: "undo" }); } } });
    }
    if (st.onTime && r.verified) return go();
    UI.dialog({ title: "Accept this pickup anyway?", icon: "alert", tone: "warn",
      body: (st.onTime ? "" : "You'd arrive <b>" + r.arrival + "</b>, " + st.late + " min after your " + eff(S).deadline + " target. ") + (r.verified ? "" : "This rider is <b>not verified</b>."),
      actions: [{ label: "Accept anyway", kind: "primary", fn: go }, { label: "Go back", kind: "secondary" }] });
  };

  /* ======================= Request status (rider) ======================= */
  A.requestLate = function () {
    var S = App.S, r = rides(S).filter(function (x) { return x.id === S.selectedId; })[0], st = L.arrivalStatus(r.arrival, eff(S).deadline);
    UI.dialog({ title: "Confirm a late ride?", icon: "clock", tone: "warn",
      body: "You'd arrive <b>" + r.arrival + "</b>, " + st.late + " min after your " + eff(S).deadline + " target.",
      actions: [{ label: "Confirm late ride", kind: "primary", fn: function () { A.requestSeat(); } }, { label: "Pick another ride", kind: "secondary" }] });
  };
  A.requestSeat = function () { if (!App.online("Requesting a seat")) return; App.go("wait", { phase: "sending" }); };
  App.screens.wait = {
    title: function () { return "Request status"; },
    render: function (S, p) {
      var r = rides(S).filter(function (x) { return x.id === S.selectedId; })[0];
      if (p.phase === "sending" || p.phase === "waiting") {
        return '<div class="topbar"><button type="button" class="iconbtn" data-act="cancelRequest" aria-label="Cancel request">' + I("x") + '</button></div><div class="scroll"><div class="progress-wait" aria-live="polite"><div class="ring"></div><h1 style="font-size:22px;margin:0 0 6px">' +
          (p.phase === "sending" ? "Sending your request…" : "Waiting for " + esc(r.driver.split(" ")[0]) + " to accept") + '</h1><p style="color:var(--c-ink-2);margin:0">' + esc(r.point) + " · pickup " + r.pickup + '</p><p style="color:var(--c-ink-3);font-size:13px">Usually under a minute. You can leave this screen.</p></div></div>' +
          '<div class="v-bottom"><button type="button" class="btn btn-soft" data-act="cancelRequest">Withdraw request</button>' + DEMO + "</div>";
      }
      if (p.phase === "taken") {
        return '<div class="topbar"></div><div class="scroll"><div class="empty" style="padding-top:60px"><div class="art" style="background:var(--c-danger-soft)">' + I("seat", ' style="color:var(--c-danger)"') + '</div><h1 style="font-size:22px;margin:0 0 8px">That seat was just taken</h1><p>Someone booked the last seat in ' + esc(r.driver) + "'s car a moment ago. Your limits are unchanged. Pick another ride.</p></div></div>" +
          '<div class="v-bottom"><button type="button" class="btn btn-primary" data-act="backToRides">Back to rides</button>' + DEMO + "</div>";
      }
      return '<div class="topbar"></div><div class="scroll"><div class="empty" style="padding-top:50px"><div class="success-check">' + I("check") + '</div><h1 style="font-size:24px;margin:0 0 8px">You\'re in!</h1><p>' + esc(r.driver) + " accepted. Meet at <b>" + esc(r.point) + "</b> at <b>" + r.pickup + "</b>. Leave home by " + L.fromMin(L.toMin(r.pickup) - r.walk) + ".</p></div></div>" +
        '<div class="v-bottom"><button type="button" class="btn btn-primary" data-act="viewTrip">View trip</button>' + DEMO + "</div>";
    },
    mount: function (el, S, p) {
      if (p.phase === "sending") App.later(function () {
        if (App.current().name !== "wait") return;
        if (S.flags.seatTaken) { S.flags.seatTaken = false; S.takenIds.push(S.selectedId); App.replace("wait", { phase: "taken" }); App.syncPresenter(); return; }
        App.replace("wait", { phase: "waiting" });
      }, 1100);
      if (p.phase === "waiting") App.later(function () {
        if (App.current().name !== "wait") return;
        S.confirmed = { rideId: S.selectedId }; S.tripState = "ontime"; S.pickupDone = false; S.arCar = null;
        App.replace("wait", { phase: "accepted" });
      }, 1600);
    }
  };
  A.cancelRequest = function () {
    UI.dialog({ title: "Withdraw your request?", icon: "alert", tone: "warn", body: "The driver won't see it any more. You can request another ride.",
      actions: [{ label: "Keep waiting", kind: "primary" }, { label: "Withdraw request", kind: "secondary", fn: function () { App.clearTimers(); App.S.stack.pop(); App.S.stack.pop(); App.render("back"); UI.toast("Request withdrawn", { icon: "undo" }); } }] });
  };
  A.backToRides = function () { App.S.stack.pop(); App.S.stack.pop(); App.render("back"); };
  A.viewTrip = function () { App.S.stack = [{ name: "home", params: {} }]; App.go("trip"); };
})();
