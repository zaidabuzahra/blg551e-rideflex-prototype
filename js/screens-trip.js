/* ============================================================
   SCREENS: S06 Confirmed trip, S06m Quick pickup chat,
            S07 Pickup map (rider) / Select pickup zone (driver),
            S08 AR live view (+ mismatch), S09 Manage trip,
            S11 Safety & live sharing — Tasks T3 and T4
   ============================================================ */
(function () {
  "use strict";
  var D = DemoData, L = Logic, I = UI.icon, esc = UI.esc;
  var A = App.actions;
  var DELAYED = D.DELAYED_ARRIVAL;
  var DEMO = '<div class="demo-tag">Prototype preview · Simulated data</div>';

  function head(t, act) { return '<div class="v-screen-head"><button type="button" class="v-circle" data-act="' + (act || "back") + '" aria-label="Back">' + I("back") + "</button><h1>" + t + "</h1></div>"; }
  function late(S) { return S.tripState === "delayed" || S.tripState === "kept"; }
  function lateBy(S) { return L.toMin(DELAYED) - L.toMin(S.plan.arrive); }
  function plannedArrival(S) {
    if (S.role === "rider") return App.rideFor(S).arrival;
    var rs = App.acceptedObjs(); return rs.length ? rs.map(function (r) { return r.arrival; }).sort().pop() : "08:25";
  }
  function pickupName(S) {
    if (S.role === "rider") return "Pickup " + App.rideFor(S).id;
    var r = App.acceptedObjs()[0]; return r ? (r.id === "E" ? "Pickup E" : r.id === "L" ? "Library Stop" : "Pickup " + r.id) : "Pickup";
  }
  App.pickupName = pickupName;
  function statusLine(S) {
    return { ontime: ["ok", "On time"], delayed: ["", "Delayed · " + lateBy(S) + "m late"], switched: ["ok", "Updated · On time"], kept: ["", "Delayed · arriving " + DELAYED], cancelled: ["", "Cancelled"] }[S.tripState] || ["ok", "Confirmed"];
  }
  function statusCard(S) {
    var st = statusLine(S), planned = plannedArrival(S), rider = S.role === "rider";
    var title = rider ? pickupName(S) + " · " + App.rideFor(S).car : pickupName(S) + " · Verified rider" + (S.accepted.length > 1 ? "s (" + S.accepted.length + " seats)" : " (1 seat)");
    return '<div class="v-status"><div class="r1"><span class="st ' + st[0] + '">' + st[1] + '</span><span class="times">' + (late(S) ? "<s>" + planned + "</s><b>" + DELAYED + "</b>" : '<b class="ok">' + planned + "</b>") + "</span></div>" +
      "<h2>" + esc(title) + '</h2><div class="sub">Home → ' + esc(App.inst().short) + " · Target " + S.plan.arrive + "</div></div>";
  }

  /* ======================= S06 CONFIRMED TRIP ======================= */
  App.screens.trip = {
    title: function () { return "Your trip"; },
    render: function (S) {
      if (!S.confirmed) return head("Your trip", "home") + '<div class="scroll"><div class="empty"><div class="art">' + I("route") + "</div><h3>No trip yet</h3><p>Plan a trip to see it here.</p></div></div>";
      var rider = S.role === "rider";
      if (S.tripState === "cancelled") {
        return head("Your trip", "home") + '<div class="scroll"><div class="empty"><div class="art" style="background:var(--c-surface-2)">' + I("x") + "</div><h3>Trip cancelled</h3><p>" +
          (rider ? "Your seat was released and the driver was told." : "Your rider was told and your seat reopened.") + '</p></div></div><div class="v-bottom"><button type="button" class="btn btn-primary" data-act="findAnother">Find another ' + (rider ? "ride" : "rider") + "</button>" + DEMO + "</div>";
      }
      var rows;
      if (rider) {
        var r = App.rideFor(S);
        rows = '<li><span class="k">Driver</span><span class="v">' + esc(r.driver) + "</span></li>" +
          '<li><span class="k">Car</span><span class="v">' + esc(r.car) + " · " + esc(r.plate) + "</span></li>" +
          '<li><span class="k">Walk to pickup</span><span class="v">' + r.walk + " min · leave " + L.fromMin(L.toMin(r.pickup) - r.walk) + "</span></li>" +
          '<li><span class="k">Pickup time</span><span class="v">' + r.pickup + "</span></li>";
      } else {
        rows = App.acceptedObjs().map(function (x) { return '<li><span class="k">' + esc(x.rider) + '</span><span class="v">' + esc(x.point) + " · +" + x.detour + "m</span></li>"; }).join("") +
          '<li><span class="k">Total extra driving</span><span class="v">+' + App.driverTotal() + "m of +" + App.limits().maximum + "m cap</span></li>" +
          '<li><span class="k">Pickup zone</span><span class="v">' + (S.pickupDone ? "Safe side bay ✓" : "Not confirmed yet") + "</span></li>";
      }
      rows += '<li><span class="k">Location privacy</span><span class="v-tag yellow">Near pickup</span></li>';
      return head(rider ? "Your trip" : "Confirmed trip", "home") + '<div class="scroll">' +
        (S.tripState === "delayed" ? '<div class="v-warn" style="margin-top:0;margin-bottom:12px;align-items:center">' + I("clock") + '<span style="flex:1"><b>' + (rider ? esc(App.rideFor(S).driver.split(" ")[0]) + " is running late" : "Traffic near " + pickupName(S)) + "</b><br>You'd arrive " + DELAYED + ", " + lateBy(S) + ' min after your target.</span><button type="button" class="v-linkbtn" data-act="openManage">Options</button></div>' : "") +
        statusCard(S) +
        (S.pickupDone ? '<div class="v-warn" style="background:#e9f6ee;color:#1c7f47">' + I("check") + "<span>" + (rider ? "On board · enjoy the ride" : "Pickup confirmed at the safe side bay") + "</span></div>" : "") +
        '<ul class="v-rows">' + rows + "</ul></div>" +
        '<div class="v-bottom"><button type="button" class="btn btn-primary" data-act="openPickup">' + I(rider ? "map" : "pin") + (rider ? "Find your ride: map &amp; AR" : "Select safe pickup zone") + "</button>" +
        '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:8px"><button type="button" class="btn btn-soft" style="font-size:14px;min-height:44px" data-act="openManage">Manage</button><button type="button" class="btn btn-soft" style="font-size:14px;min-height:44px" data-act="openMsg">Message</button><button type="button" class="btn btn-soft" style="font-size:14px;min-height:44px" data-act="openSafety">Safety</button></div>' + DEMO + "</div>";
    }
  };
  A.openManage = function () { App.go("manage"); };
  A.openPickup = function () { App.go("pickup", { mode: "map" }); };
  A.openMsg = function () { App.go("chat"); };
  A.findAnother = function () {
    var S = App.S; S.confirmed = null; S.tripState = "none"; S.accepted = []; S.pickupDone = false; S.preview = null; S.messages = null; S.pickupZone = null;
    S.stack = [{ name: "home", params: {} }, { name: "plan", params: {} }, { name: "flex", params: {} }];
    App.go("matches", { loaded: false });
  };

  /* ======================= S06m QUICK PICKUP CHAT ======================= */
  function seedMessages(S) {
    if (S.messages) return S.messages;
    S.messages = S.role === "rider" ? [
      { me: false, t: "Pulling up to " + App.rideFor(S).point + " in about 2 minutes — " + App.rideFor(S).car.replace("Renault ", "").toLowerCase() + ".", at: "08:03", meta: "Verified driver" },
      { me: true, t: "Great, I'm walking over now — waiting by the side bay sign.", at: "08:04", meta: "Read" },
      { me: false, t: "Got it! I'll flash hazard lights once I stop at the curb.", at: "08:05" }
    ] : [
      { me: false, t: "Walking to the safe side bay now.", at: "08:03", meta: "Verified rider" },
      { me: true, t: "I'm 2 min away — white Clio, 34 ITU 42.", at: "08:04", meta: "Read" },
      { me: false, t: "Great, I'll wait by the side bay sign.", at: "08:05" }
    ];
    return S.messages;
  }
  App.screens.chat = {
    title: function () { return "Quick pickup chat"; },
    render: function (S) {
      var rider = S.role === "rider", msgs = seedMessages(S);
      var r = rider ? App.rideFor(S) : App.acceptedObjs()[0];
      var title = rider ? "Driver · " + r.car.replace("Renault ", "").replace("Toyota ", "") : "Rider · " + r.rider;
      var sub = rider ? pickupName(S) + " · " + r.plate + " · Arriving in 2 min" : pickupName(S) + " · Safe side bay · 2 min away";
      var quick = rider ? [["I'm at " + pickupName(S), ""], ["2 min away", ""], ["Flash lights", "hl"]] : [["I'm at the bay", ""], ["2 min away", ""], ["Flashing lights", "hl"]];
      return '<div class="v-chathead"><button type="button" class="v-circle" data-act="back" aria-label="Back">' + I("back") + '</button><div><div class="t">' + esc(title) + ' <span class="v-shield">' + I("shieldFill") + '</span></div><div class="s">' + esc(sub) + "</div></div></div>" +
        '<div class="v-chat" id="chat" aria-live="polite"><div class="notice">Messages auto-delete after trip completion · Phone hidden</div><div class="day">Today · 08:03</div>' +
        msgs.map(function (m) { return '<div class="v-msg' + (m.me ? " me" : "") + '">' + esc(m.t) + '</div><div class="v-meta' + (m.me ? " me" : "") + '">' + m.at + (m.meta ? " · " + m.meta : "") + "</div>"; }).join("") + "</div>" +
        '<div class="v-compose"><div class="lbl">Quick replies</div><div class="v-qr">' + quick.map(function (q) { return '<button type="button" class="' + q[1] + '" data-act="sendMsg" data-t="' + esc(q[0]) + '">' + (q[1] ? I("bulb") : "") + esc(q[0]) + "</button>"; }).join("") + "</div>" +
        '<form class="v-input" id="chat-form"><input id="chat-in" placeholder="Message ' + (rider ? "driver" : "rider") + '…" aria-label="Message" autocomplete="off"><button type="submit" aria-label="Send">' + I("send") + "</button></form>" + DEMO + "</div>";
    },
    mount: function (el) {
      var c = el.querySelector("#chat"); c.scrollTop = c.scrollHeight;
      el.querySelector("#chat-form").addEventListener("submit", function (e) { e.preventDefault(); var v = el.querySelector("#chat-in").value.trim(); if (v) A.sendMsg({ t: v }); });
    }
  };
  A.sendMsg = function (d) {
    if (!App.online("Messages")) return;
    var S = App.S; seedMessages(S).push({ me: true, t: d.t, at: "08:05", meta: "Sent" }); App.refresh();
    var reply = /flash/i.test(d.t) ? (S.role === "rider" ? "Hazard lights on — look for the blinking white Clio." : "Thanks, I see the lights!") : /at /i.test(d.t) ? "Perfect, see you in a moment." : "Got it, see you soon.";
    App.later(function () { S.messages.push({ me: false, t: reply, at: "08:05" }); if (App.current().name === "chat") App.refresh(); }, 1200);
  };

  /* ======================= S07 / S08 PICKUP ======================= */
  var etaTimer = null, carX = 100;
  App.screens.pickup = {
    title: function (S, p) { return S.role === "driver" ? "Select pickup zone" : p.mode === "ar" ? "AR live view" : "Pickup map"; },
    render: function (S, p) {
      if (S.role === "driver") return driverPickup(S);
      var r = App.rideFor(S);
      var seg = function (top, dark) {
        return '<div class="v-seg' + (dark ? " dark" : "") + '" role="group" aria-label="View" style="top:' + top + 'px"><button type="button" data-act="mode" data-m="map" aria-pressed="' + (p.mode === "map") + '">' + I("pin") + 'Map View</button><button type="button" data-act="mode" data-m="ar" aria-pressed="' + (p.mode === "ar") + '">' + I("camera") + "AR View</button></div>";
      };
      if (p.mode === "map") {
        return '<h1 class="sr-only">Pickup map</h1><div class="v-map" style="height:600px" id="pk-map">' + Maps.riderPickup(carX) +
          '<div class="v-maplabel" style="left:' + (248 / 390 * 100) + '%;top:' + (209 / 600 * 100) + '%;background:#d97706;color:#fff;font-size:15px;font-weight:700;padding:5px 12px;border-radius:999px">' + esc(pickupName(S)) + "</div></div>" +
          '<div class="v-top"><button type="button" class="v-back" data-act="back">' + I("back") + 'Trip</button><span style="flex:1"></span><span class="v-chip brand">' + I("shieldFill") + "Near pickup only</span></div>" +
          seg(577) +
          '<div class="v-pcard" style="top:635px"><div class="car"><b>' + esc(r.car) + '</b><span class="v-plate">' + esc(r.plate) + "</span></div>" +
          '<div class="sub"><span>' + esc(pickupName(S)) + ' · </span><span id="eta">' + (S.pickupDone ? "You're on board" : "Arriving in 2 min") + "</span></div>" +
          (S.pickupDone ? '<div class="v-note ok"><span class="dot"></span>Picked up · enjoy the ride</div>' : '<button type="button" class="btn btn-primary" data-act="mode" data-m="ar">' + I("camera") + "Find vehicle in AR</button>") + "</div>";
      }
      /* ---- AR ---- */
      if (S.flags.cameraDenied || r.id !== "A") {
        var why = S.flags.cameraDenied ? "<b>Camera is off.</b> AR needs camera access. You can still find your ride with the map and the plate number." : "<b>AR demo is set up for Pickup A.</b> Use the map and the plate to find this car.";
        return '<h1 class="sr-only">AR view</h1><div style="position:absolute;inset:0;background:#3a3a3d"></div>' +
          '<div class="v-top"><button type="button" class="v-back dark" data-act="mode" data-m="map">' + I("back") + "Map</button></div>" + seg(549, true) +
          '<div class="v-pcard glass" style="top:607px"><div class="v-note err" style="align-items:flex-start;font-weight:500">' + I("camera", ' style="width:16px;height:16px;flex:none;margin-top:2px"') + "<span>" + why + "</span></div>" +
          '<div class="car"><b>' + esc(r.car) + '</b><span class="v-plate yellow">' + esc(r.plate) + '</span></div><div class="sub">' + esc(pickupName(S)) + '</div><div class="v-pbtns" style="grid-template-columns:1fr 1fr"><button type="button" class="btn btn-soft" data-act="soon" data-what="Opening phone settings">Open settings</button><button type="button" class="btn btn-primary" data-act="mode" data-m="map">Use map</button></div></div>';
      }
      var pick = S.arCar, mism = pick === "blue";
      var img = mism ? "img/ar-mismatch.jpg" : "img/ar-live.jpg";
      var hot = function (x, y, w, h, car, lbl) { return '<button type="button" class="ar-hot" data-act="arPick" data-car="' + car + '" aria-label="' + lbl + '" style="left:' + x + "px;top:" + y + "px;width:" + w + "px;height:" + h + 'px"></button>'; };
      var card;
      if (pick === "target") {
        card = '<div class="v-pcard glass" style="top:607px"><div class="v-note ok"><span class="dot"></span>That\'s your ride · plate ' + esc(r.plate) + " matches</div>" +
          '<div class="car"><b>' + esc(r.car) + '</b><span class="v-plate yellow">' + esc(r.plate) + '</span></div><div class="sub">Walk to the curb bay · 25m ahead</div>' +
          '<div class="v-pbtns"><button type="button" class="btn btn-primary" data-act="foundCar">I\'m at the car</button><button type="button" class="btn btn-soft" data-act="flash">' + I("bulb") + "Flash lights</button></div></div>";
      } else if (pick) {
        var plate = mism ? "34 ABC 19" : "06 SLV 03";
        card = '<div class="v-pcard glass" style="top:607px" role="alert"><div class="v-note err"><span class="dot"></span>' + plate + " doesn't match · Tap white Clio</div>" +
          '<div class="car"><b>' + esc(r.car) + '</b><span class="v-plate yellow">' + esc(r.plate) + '</span></div><div class="sub">Look for plate ' + esc(r.plate) + " in curb bay</div>" +
          '<button type="button" class="btn btn-outline" data-act="mode" data-m="map">' + I("pin") + "Return to map</button></div>";
      } else {
        card = '<div class="v-pcard glass" style="top:635px"><div class="car"><b>' + esc(r.car) + '</b><span class="v-plate yellow">' + esc(r.plate) + '</span></div><div class="sub">Tap your vehicle on screen · 25m ahead</div>' +
          '<div class="v-pbtns"><button type="button" class="btn btn-outline" data-act="mode" data-m="map">' + I("pin") + 'Return to map</button><button type="button" class="btn btn-soft" data-act="flash">' + I("bulb") + "Flash lights</button></div></div>";
      }
      return '<h1 class="sr-only">AR live view</h1><div class="ar-bg" style="background-image:url(' + img + ')"></div><div id="ar-fx"></div>' +
        '<button type="button" class="ar-hot" data-act="mode" data-m="map" aria-label="Back to map" style="left:16px;top:54px;width:74px;height:34px;border-radius:999px"></button>' +
        hot(136, 334, 176, 124, "target", "White Renault Clio, 34 ITU 42") + hot(124, 222, 192, 56, "target", "White Clio label") +
        hot(0, 334, 132, 84, "blue", "Blue car, plate 34 ABC 19") + hot(306, 330, 84, 74, "silver", "Silver car") +
        seg(pick ? 549 : 577, true) + card;
    },
    mount: function (el, S, p) {
      clearInterval(etaTimer);
      if (S.role !== "rider" || p.mode !== "map" || S.pickupDone) return;
      var secs = 120;
      etaTimer = setInterval(function () {
        var e = document.getElementById("eta"), m = document.getElementById("pk-map");
        if (!e || !m) { clearInterval(etaTimer); return; }
        secs -= 4; carX = Math.min(226, carX + 4.2);
        var svg = m.querySelector("svg"); if (svg) svg.outerHTML = Maps.riderPickup(carX);
        e.textContent = secs <= 0 ? "Arrived at " + pickupName(S) : "Arriving in " + (secs > 60 ? "2 min" : secs > 30 ? "1 min" : secs + " s");
        if (secs <= 0) clearInterval(etaTimer);
      }, 1000);
    }
  };

  A.mode = function (d) {
    var S = App.S, cur = App.current();
    if (d.m === "ar" && !S.cameraAsked && !S.flags.cameraDenied) {
      UI.dialog({ title: "Allow camera for AR?", icon: "camera", tone: "info",
        body: "The camera is used only while AR View is open, to point at your ride. Nothing is recorded.",
        actions: [{ label: "Allow while using", kind: "primary", fn: function () { S.cameraAsked = true; cur.params.mode = "ar"; App.render("fade"); } },
          { label: "Not now", kind: "secondary", fn: function () { S.flags.cameraDenied = true; S.cameraAsked = true; cur.params.mode = "ar"; App.render("fade"); App.syncPresenter(); } }] });
      return;
    }
    if (cur.params.mode === d.m) return;
    cur.params.mode = d.m; S.arCar = null;
    App.render("fade"); UI.announce(d.m === "ar" ? "AR View" : "Map View");
  };
  A.arPick = function (d) { App.S.arCar = d.car; App.refresh(); UI.announce(d.car === "target" ? "That's your ride" : "Not your car"); };
  A.flash = function () {
    var S = App.S, fx = document.getElementById("ar-fx");
    if (fx) fx.innerHTML = '<span class="ar-glow" style="left:154px;top:401px"></span><span class="ar-glow" style="left:288px;top:390px"></span>';
    UI.toast("Asked " + App.rideFor(S).driver.split(" ")[0] + " to flash hazard lights", { icon: "bulb" });
  };
  A.foundCar = function () {
    var S = App.S; S.pickupDone = true; S.arCar = null; App.current().params.mode = "map";
    App.back(); UI.toast("Picked up · enjoy the ride", { icon: "check" });
  };

  function driverPickup(S) {
    if (!S.pickupZone) S.pickupZone = "safe";
    var z = S.pickupZone, truck = z === "truck";
    var pt = pickupName(S).replace("Pickup ", "Point ");
    return '<h1 class="sr-only">Select pickup zone</h1><div class="v-map" style="height:560px">' + Maps.driverPickup(z) +
      '<div style="position:absolute;left:20px;top:166px;width:134px;padding:6px 0;border-radius:10px;background:#dc2626;color:#fff;text-align:center;line-height:1.2;white-space:nowrap"><b style="font-size:13px">Heavy-vehicle lane</b><br><span style="font-size:12.5px">No stopping</span></div>' +
      '<div style="position:absolute;left:246px;top:378px;width:112px;padding:6px 0;border-radius:11px;background:#27272a;color:#fff;text-align:center;line-height:1.2"><b style="font-size:13.5px;font-family:var(--font-head)">Meeting ' + esc(pt) + '</b><br><span style="font-size:12px">Safe side bay</span></div></div>' +
      '<div class="v-top"><button type="button" class="v-back" data-act="back">' + I("back") + 'Trip</button><span class="v-chip brand" style="margin-left:6px">' + I("shieldFill") + "Location shared near pickup</span></div>" +
      '<div class="v-sheet" style="top:532px"><div class="v-head"><h1 style="font-size:27px">Select pickup zone</h1></div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px">' +
      '<button type="button" class="v-zone" data-act="zone" data-z="safe" aria-pressed="' + (z === "safe") + '"><div class="t">Safe side bay</div><div class="d">' + esc(pt) + " · Pedestrian walkway</div></button>" +
      '<button type="button" class="v-zone unsafe" data-act="zone" data-z="truck" aria-pressed="' + truck + '"' + (truck ? ' style="border-color:#dc2626;background:#fff5f5"' : "") + '><div class="t">Truck lane</div><div class="d">Heavy-vehicle · No stopping</div></button></div>' +
      (truck ? '<div class="v-note err" role="alert" style="margin:10px 0 0;font-weight:500">' + I("alert", ' style="width:16px;height:16px;flex:none"') + "<span><b>No stopping in the heavy-vehicle lane.</b> Trucks use it. Choose the safe side bay.</span></div>" : "") +
      '<div class="v-foot" style="margin-top:12px">' + (S.pickupDone ? '<div class="v-note ok"><span class="dot"></span>Pickup confirmed · rider waits at the safe side bay</div>'
        : truck ? '<button type="button" class="btn v-disabled" aria-disabled="true" data-act="confirmZone">Choose the safe side bay</button>'
        : '<button type="button" class="btn btn-primary" data-act="confirmZone">Confirm safe pickup (' + esc(pt) + ")</button>") + DEMO + "</div></div>";
  }
  A.zone = function (d) { App.S.pickupZone = d.z; App.refresh(); };
  A.confirmZone = function () {
    var S = App.S;
    if (S.pickupZone !== "safe") { UI.toast("The truck lane can't be used. Choose the safe side bay.", { icon: "alert" }); return; }
    if (!App.online("Confirming pickup")) return;
    S.pickupDone = true; App.back();
    UI.toast(App.acceptedObjs()[0].rider.split(" ")[0] + " notified: wait at the safe side bay", { icon: "check" });
  };

  /* ======================= Delay (T4 trigger) ======================= */
  A.triggerDelay = function () {
    var S = App.S;
    if (!S.confirmed || S.tripState === "cancelled") { UI.toast("Confirm a trip first, or use Jump → T4", { icon: "info" }); return; }
    S.tripState = "delayed"; S.pickupDone = false;
    S.notif = S.role === "rider"
      ? { title: App.rideFor(S).driver.split(" ")[0] + " is running late", body: "New arrival " + DELAYED + " (was " + plannedArrival(S) + "). Tap to see options." }
      : { title: "Traffic near " + pickupName(S), body: "Your arrival moves to " + DELAYED + ". Tap to see options." };
    App.renderChrome();
    if (["trip", "home", "manage"].indexOf(App.current().name) >= 0) App.refresh();
    App.later(function () { if (App.S.notif) { App.S.notif = null; App.renderChrome(); } }, 9000);
  };

  /* ======================= S09 MANAGE TRIP ======================= */
  function altInfo(S) {
    if (S.role === "rider") {
      var a = D.RIDER_ALTERNATIVE, e = L.toMin(S.plan.arrive) - L.toMin(a.arrival);
      return { label: "Switch to Pickup " + a.id, arrival: a.arrival, d: e + "m early · Verified · " + a.walk + "m walk · " + a.carShort, after: esc(a.point) + " · " + a.walk + " min walk · pickup " + a.pickup };
    }
    var alt = D.DRIVER_ALTERNATIVE, others = App.acceptedObjs().filter(function (r) { return r.id !== App.S.accepted[0]; });
    var t = L.totalDetour(others) + alt.detour, e2 = L.toMin(S.plan.arrive) - L.toMin(alt.arrival);
    return { label: "Switch to Pickup " + alt.id, arrival: alt.arrival, d: e2 + "m early · Verified rider · +" + t + "m total detour", after: esc(alt.point) + " · " + esc(alt.rider) + " · +" + t + "m total" };
  }
  App.screens.manage = {
    title: function () { return "Manage trip"; },
    render: function (S) {
      var rider = S.role === "rider", isLate = late(S), alt = altInfo(S), pn = pickupName(S);
      var opts = '<div class="v-h3">Choose an option</div>';
      if (isLate) {
        opts += '<button type="button" class="v-opt rec" data-act="switchAlt"><div class="r1"><span class="recb">Recommended</span><span class="time">' + alt.arrival + ' · On time</span></div><div class="t" style="margin-top:10px">' + alt.label + '</div><div class="d">' + alt.d + "</div>" + I("chevRight", ' class="chev"') + "</button>";
        if (S.tripState !== "kept") opts += '<button type="button" class="v-opt" data-act="keepTrip"><div class="r1"><span class="t">' + I("clock") + (rider ? "Keep current ride" : "Keep " + pn) + '</span><span class="time">' + DELAYED + ' · Late</span></div><div class="d">' + lateBy(S) + " min past " + S.plan.arrive + " · " + (rider ? "Stay on " + pn + " (" + App.rideFor(S).carShort.replace("Clio", "White Clio") + ")" : "Keep current rider on route") + "</div></button>";
      } else {
        opts += '<button type="button" class="v-opt" data-act="changeRide"><div class="r1"><span class="t">' + I("swap") + (rider ? "Change ride" : "Change riders") + '</span></div><div class="d">See other options inside your limits</div></button>';
      }
      opts += '<button type="button" class="v-opt danger" data-act="cancelTrip"><div class="t">' + I("xCircle") + (rider ? "Cancel ride" : "Cancel trip") + '</div><div class="d">' + (rider ? "Release your seat on " + pn : "Notify rider and reopen your seat") + "</div>" + I("chevRight", ' class="chev"') + "</button>";
      return head("Manage trip") + '<div class="scroll">' + statusCard(S) + opts + (isLate ? '<p style="margin:0 20px;font-size:13px;color:#8a8a8f">Nothing changes until you choose an option.</p>' : "") + "</div>" + DEMO;
    }
  };

  A.switchAlt = function () {
    var S = App.S, rider = S.role === "rider", alt = altInfo(S);
    if (!App.online("Switching")) return;
    UI.sheet({
      title: alt.label + "?",
      body: '<div class="compare" style="margin-bottom:14px"><div class="col bad"><div class="h">Now</div><div class="time">' + DELAYED + '</div><div class="d">' + esc(pickupName(S)) + " · " + lateBy(S) + ' min late</div></div><div class="col good"><div class="h">After switch</div><div class="time">' + alt.arrival + '</div><div class="d">' + alt.after + "</div></div></div>" +
        "<p>" + (rider ? esc(App.rideFor(S).driver) + " will be told you switched. Your limits stay the same." : esc(App.acceptedObjs()[0].rider) + " is told and can rebook. " + esc(D.DRIVER_ALTERNATIVE.rider) + " is picked up instead.") + "</p>",
      actions: [{ label: "Confirm switch", kind: "primary", fn: function () {
        var prev = { confirmed: JSON.parse(JSON.stringify(S.confirmed)), accepted: S.accepted.slice(), state: S.tripState };
        if (rider) S.confirmed = { rideId: "E" };
        else { S.accepted[0] = "E"; S.confirmed = { riderIds: S.accepted.slice() }; }
        S.tripState = "switched"; S.pickupDone = false; S.notif = null; S.messages = null; App.renderChrome(); App.back();
        UI.toast("Switched to Pickup E · arrive " + alt.arrival, { icon: "check",
          action: { label: "Undo", fn: function () { S.confirmed = prev.confirmed; S.accepted = prev.accepted; S.tripState = prev.state; App.refresh(); UI.toast("Switch undone · original trip restored", { icon: "undo" }); } } });
      } }, { label: "Not now", kind: "secondary" }]
    });
  };
  A.keepTrip = function () {
    var S = App.S;
    UI.dialog({ title: "Keep " + (S.role === "rider" ? "the delayed ride" : pickupName(S)) + "?", icon: "clock", tone: "warn",
      body: "You'll arrive at <b>" + DELAYED + "</b>, " + lateBy(S) + " min after your " + S.plan.arrive + " target.",
      actions: [{ label: "Keep it", kind: "primary", fn: function () { S.tripState = "kept"; S.notif = null; App.renderChrome(); App.back(); UI.toast("Kept · arriving " + DELAYED, { icon: "clock" }); } },
        { label: "Go back", kind: "secondary" }] });
  };
  A.changeRide = function () { A.findAnother(); };
  A.cancelTrip = function () {
    var S = App.S, rider = S.role === "rider";
    UI.dialog({ title: rider ? "Cancel your ride?" : "Cancel this trip?", icon: "alert", tone: "danger",
      body: rider ? esc(App.rideFor(S).driver) + " will be told and your seat on " + pickupName(S) + " released. You'll have no ride for " + S.plan.arrive + "."
        : "Your rider" + (S.accepted.length > 1 ? "s" : "") + " will be notified and your seat" + (S.accepted.length > 1 ? "s" : "") + " reopened.",
      dismissIndex: 0,
      actions: [{ label: rider ? "Keep my seat" : "Keep pickup", kind: "primary", fn: function () { UI.toast("Nothing changed", { icon: "undo" }); } },
        { label: rider ? "Cancel ride" : "Cancel trip", kind: "danger", fn: function () {
          if (!App.online("Cancelling")) return;
          S.tripState = "cancelled"; S.notif = null; App.renderChrome(); App.back();
          UI.toast(rider ? "Ride cancelled · driver notified" : "Trip cancelled · rider notified", { icon: "x" });
        } }] });
  };

  /* ======================= S11 SAFETY & LIVE SHARING ======================= */
  App.screens.safety = {
    title: function () { return "Safety & live sharing"; },
    render: function (S) {
      var p = S.privacy, rider = S.role === "rider", active = S.confirmed && S.tripState !== "cancelled";
      var car = rider && active ? App.rideFor(S) : { car: "White Renault Clio", plate: "34 ITU 42", arrival: "08:25" };
      var arr = active ? (late(S) ? DELAYED : plannedArrival(S)) : "—";
      function contact(k, av, name, d) {
        var on = p.contacts[k];
        return '<div class="v-contact' + (on ? " on" : "") + '"><span class="av">' + av + '</span><span><div class="t">' + name + '</div><div class="d">' + d + '</div></span><button type="button" data-act="shareContact" data-k="' + k + '" aria-pressed="' + on + '">' + (on ? "Sharing" : "Share") + "</button></div>";
      }
      return head("Safety &amp; live sharing") + '<div class="scroll">' +
        '<div class="v-box"><div class="r1"><span class="brand" style="display:flex;gap:6px;align-items:center">' + I("shieldFill", ' style="width:18px;height:18px;color:#d97706"') + (active ? "Verified trip active" : "No active trip") + '</span><span class="v-plate yellow">' + esc(car.plate) + "</span></div>" +
        '<h2 style="margin:10px 0 4px">Home → ' + esc(App.inst().short) + (active ? " · " + esc(pickupName(S)) : "") + '</h2><div style="color:#8a8a8f;font-size:14.5px">' + esc(car.car) + " · Arrival " + arr + "</div></div>" +
        '<div class="v-sec">Share live route with a trusted contact</div>' +
        contact("family", "FC", "Family contact", "Family · Auto-notify on departure") + contact("colleague", "IC", "Institution colleague", "Colleague · Same institution") +
        '<div class="v-toggles"><div class="row"><span><div class="t">Auto-expire link on arrival</div><div class="d">Stops sharing once you reach ' + esc(App.inst().short) + '</div></span><button type="button" class="switch" role="switch" aria-label="Auto-expire link on arrival" aria-checked="' + p.autoExpire + '" data-act="togglePriv" data-k="autoExpire"></button></div>' +
        '<div class="row"><span><div class="t">Near-pickup GPS only</div><div class="d">Hide exact home address from matches</div></span><button type="button" class="switch" role="switch" aria-label="Near-pickup GPS only" aria-checked="' + p.nearPickup + '" data-act="togglePriv" data-k="nearPickup"></button></div></div>' +
        '<button type="button" class="v-danger" data-act="reportUser">' + I("alert") + '<span><div class="t">Report or block member</div><div class="d">Confidential institutional safety review</div></span>' + I("chevRight", ' class="chev" style="color:#dc2626"') + "</button></div>" +
        '<div class="v-bottom"><button type="button" class="btn btn-primary" data-act="copyLink">' + I("share") + "Copy temporary live link</button>" + DEMO + "</div>";
    }
  };
  A.shareContact = function (d) {
    var p = App.S.privacy, name = d.k === "family" ? "Family contact" : "Institution colleague";
    if (p.contacts[d.k]) {
      UI.dialog({ title: "Stop sharing with " + name + "?", icon: "lock", tone: "info", body: "They will no longer see your live route.",
        actions: [{ label: "Stop sharing", kind: "primary", fn: function () { p.contacts[d.k] = false; App.refresh(); UI.toast("Stopped sharing with " + name, { icon: "lock" }); } }, { label: "Keep sharing", kind: "secondary" }] });
      return;
    }
    UI.dialog({ title: "Share your live route with " + name + "?", icon: "users", tone: "info",
      body: "They'll see the car, plate and live status of this trip" + (p.autoExpire ? " until you arrive" : "") + ". You can stop at any time.",
      actions: [{ label: "Share live route", kind: "primary", fn: function () { p.contacts[d.k] = true; App.refresh(); UI.toast("Sharing with " + name); } }, { label: "Not now", kind: "secondary" }] });
  };
  A.togglePriv = function (d) {
    var p = App.S.privacy; p[d.k] = !p[d.k]; App.refresh();
    UI.toast(d.k === "nearPickup" ? (p.nearPickup ? "Location shared near pickup only" : "Location shared for the whole trip") : (p.autoExpire ? "Link expires on arrival" : "Link stays active until you stop it"), { icon: "lock" });
  };
  A.copyLink = function () { UI.toast("Temporary live link copied" + (App.S.privacy.autoExpire ? " · expires on arrival" : ""), { icon: "share" }); };
  A.reportUser = function () {
    UI.sheet({ title: "Report or block a member", body: "<p>Reports go to a confidential safety review at your institution. The member isn't told who reported them. (Demo: nothing is sent.)</p>",
      actions: [{ label: "Block this member", kind: "danger", fn: function () { UI.toast("Member blocked · you won't be matched again", { icon: "ban" }); } },
        { label: "Report a safety concern", kind: "secondary", fn: function () { UI.toast("Report sent for confidential review (demo)", { icon: "shield" }); } },
        { label: "Cancel", kind: "ghost" }] });
  };
})();
