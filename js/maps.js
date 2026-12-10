/* ============================================================
   MAPS — stylised SVG maps drawn to match the v2 screens.
   Simulated: no live GPS, routing or traffic service.
   ============================================================ */
(function (root) {
  "use strict";
  var L = root.Logic, D = root.DemoData;
  var W = 390;
  var COL = { ideal: "#d97706", acceptable: "#5b5b61", maximum: "#a8650f", route: "#d97706", bad: "#dc2626" };

  function blocks(list, fill) {
    return list.map(function (b) { return '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + b[3] + '" rx="9" fill="' + (b[4] || fill || "#e6e6e1") + '"/>'; }).join("");
  }

  /* ---------- Rider ring map (S03-R) ---------- */
  var CX = 195, CY = 288;
  function ringR(m) { return m <= 0 ? 8 : 38 * Math.pow(m, 0.77); }
  function ringMin(r) { return r <= 10 ? 0 : Math.pow(r / 38, 1 / 0.77); }
  var PILL_ANGLE = { ideal: -56, acceptable: 31, maximum: 137 };

  function riderRingBase() {
    return '<rect width="390" height="600" fill="#f2f2ef"/>' +
      '<path d="M300 0L390 0L390 100L295 88Z" fill="#e6ebe4"/>' +
      blocks([[26, 104, 60, 46, "#e5ebe4"], [228, 100, 52, 42, "#e3e8e1"], [24, 214, 52, 58, "#e3e8e1"], [298, 196, 64, 54, "#e3e8e1"], [224, 430, 66, 48, "#e3e8e1"]]) +
      '<g fill="none" stroke="#fff" stroke-linecap="butt">' +
      '<path d="M0 174 L390 160" stroke-width="13"/><path d="M0 331 L390 310" stroke-width="13"/><path d="M0 487 L390 466" stroke-width="13"/>' +
      '<path d="M101 0 L114 600" stroke-width="13"/><path d="M196 0 L196 600" stroke-width="13"/><path d="M282 0 L274 600" stroke-width="13"/></g>' +
      '<path d="M40 388 L290 225 L350 225" fill="none" stroke="#c9c7c0" stroke-width="3" stroke-dasharray="7 7"/>' +
      '<text x="22" y="174" font-size="9.5" font-weight="700" fill="#8f8f8a" letter-spacing="1.6">MAIN AVE</text>' +
      '<text x="295" y="312" font-size="9.5" font-weight="700" fill="#8f8f8a" letter-spacing="1.6">PARK ST</text>';
  }

  /* opts: { limits, bad:{ideal:true}, previewMax } */
  function riderRings(opts) {
    var l = opts.limits, bad = opts.bad || {};
    var s = '<svg viewBox="0 0 390 600" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Walking rings around home: ideal ' + l.ideal + ', acceptable ' + l.acceptable + ', max ' + l.maximum + ' minutes">' + riderRingBase();
    s += '<circle cx="' + CX + '" cy="' + CY + '" r="' + ringR(l.maximum) + '" fill="rgba(222,205,175,.32)" stroke="' + (bad.maximum ? COL.bad : "#a8650f") + '" stroke-width="2.4" stroke-dasharray="9 7"/>';
    s += '<circle cx="' + CX + '" cy="' + CY + '" r="' + ringR(l.acceptable) + '" fill="rgba(160,150,140,.16)" stroke="' + (bad.acceptable ? COL.bad : "#5b5b61") + '" stroke-width="2.4"/>';
    s += '<circle cx="' + CX + '" cy="' + CY + '" r="' + ringR(l.ideal) + '" fill="' + (bad.ideal ? "rgba(220,38,38,.16)" : "rgba(217,119,6,.2)") + '" stroke="' + (bad.ideal ? COL.bad : COL.ideal) + '" stroke-width="2.6"/>';
    D.RIDES.forEach(function (r) {
      var a = r.angle * Math.PI / 180, rr = ringR(r.walk) * 0.9;
      var x = CX + Math.cos(a) * rr, y = CY + Math.sin(a) * rr;
      var inside = r.walk <= l.maximum;
      s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="6.5" fill="#fff" opacity="' + (inside ? 1 : .7) + '"/><circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4" fill="' + (inside ? COL.ideal : "#b9b9b3") + '"/>';
    });
    s += '<circle cx="' + CX + '" cy="' + CY + '" r="20" fill="rgba(217,119,6,.18)"/><circle cx="' + CX + '" cy="' + CY + '" r="11" fill="#fff"/><circle cx="' + CX + '" cy="' + CY + '" r="7" fill="' + COL.ideal + '"/>';
    s += '<text x="' + CX + '" y="' + (CY + 20) + '" text-anchor="middle" dominant-baseline="middle" font-size="15" font-weight="600" fill="#1b1b1d">Home</text>';
    return s + "</svg>";
  }
  function ringPillPos(k, m) {
    var a = PILL_ANGLE[k] * Math.PI / 180, r = ringR(m);
    return { x: CX + Math.cos(a) * r, y: CY + Math.sin(a) * r };
  }

  /* ---------- Driver detour branch map (S03-D) ---------- */
  var HOME = [46, 426], INST = [344, 178];
  /* branch geometry per request id; 'at' = where the endpoint dot sits */
  var BRANCH = {
    L: { d: "M196 300 H232", at: [232, 300], label: [208, 279], labelText: "Library Stop" },
    A: { d: "M196 300 H312 V251", at: [312, 251], label: [261, 250], labelText: "Point A · Bay" },
    B: { d: "M196 178 H78 V236", at: [78, 236], label: [113, 236], labelText: "Point B" },
    C: { d: "M78 426 V313", at: [78, 362], label: [120, 362], labelText: "" }
  };
  var HANDLE_POS = { ideal: [241, 340], acceptable: [306, 298], maximum: [118, 178] };

  function driverBase(h) {
    var b = [];
    [[14, 46], [98, 78], [216, 76], [331, 47]].forEach(function (c) {
      [[95, 66], [198, 83], [320, 86], [444, 86]].forEach(function (r) { if (r[0] < h) b.push([c[0], r[0], c[1], r[1]]); });
    });
    return '<rect width="390" height="' + h + '" fill="#f3f3f1"/>' + blocks(b, "#e8e8e4") +
      '<g stroke="#fff" stroke-width="15"><path d="M0 178H390M0 300H390M0 426H390M78 0V' + h + 'M196 0V' + h + 'M312 0V' + h + '"/></g>' +
      '<g stroke="#e3e3de" stroke-width="1"><path d="M0 170.5H390M0 185.5H390M0 292.5H390M0 307.5H390M0 418.5H390M0 433.5H390M70.5 0V' + h + 'M85.5 0V' + h + 'M188.5 0V' + h + 'M203.5 0V' + h + 'M304.5 0V' + h + 'M319.5 0V' + h + '"/></g>';
  }

  /* opts: { limits, bad, previewMax } */
  function driverBranches(opts) {
    var l = opts.limits, bad = opts.bad || {};
    var max = opts.previewMax != null ? opts.previewMax : l.maximum;
    var s = '<svg viewBox="0 0 390 560" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Planned route with detour branches to meeting points">' + driverBase(560);
    s += '<path d="M76 300 H189" stroke="#fde68a" stroke-width="6" fill="none"/>';
    /* route halo + route */
    s += '<path d="M46 426 H196 V178 H344" fill="none" stroke="#fbe7cf" stroke-width="22" stroke-linejoin="round"/>';
    s += '<path d="M46 426 H190 Q196 426 196 420 V184 Q196 178 202 178 H344" fill="none" stroke="' + COL.route + '" stroke-width="7" stroke-linejoin="round"/>';
    D.REQUESTS.forEach(function (r) {
      var g = BRANCH[r.id], t = L.tierFor(r.detour, { ideal: l.ideal, acceptable: l.acceptable, maximum: max });
      if (r.traffic) {
        var on = r.detour <= max;
        s += '<path d="' + g.d + '" stroke="' + (on ? "#f59e0b" : "#f4a5a5") + '" stroke-width="8" stroke-linecap="round" fill="none"/>';
        s += '<circle cx="' + g.at[0] + '" cy="' + g.at[1] + '" r="5" fill="#fff" stroke="#c8cbe0" stroke-width="2"/>';
        return;
      }
      var col = t ? COL[t] : "#c4c4be";
      var dash = t === "maximum" ? ' stroke-dasharray="10 6"' : !t ? ' stroke-dasharray="4 6"' : "";
      var dotCol = t === "acceptable" ? "#55565b" : t ? (t === "maximum" ? "#9a5b0c" : "#b45309") : "#c4c4be";
      s += '<path d="' + g.d + '" stroke="' + col + '" stroke-width="' + (t ? 8 : 4) + '"' + dash + ' fill="none" stroke-linejoin="round"/>';
      s += '<circle cx="' + g.at[0] + '" cy="' + g.at[1] + '" r="12" fill="#fff"/><circle cx="' + g.at[0] + '" cy="' + g.at[1] + '" r="8.5" fill="' + dotCol + '"/>';
    });
    s += '<circle cx="' + HOME[0] + '" cy="' + HOME[1] + '" r="12" fill="#fff"/><circle cx="' + HOME[0] + '" cy="' + HOME[1] + '" r="8.5" fill="#1b1b1d"/>';
    s += '<text x="' + (HOME[0] - 1) + '" y="' + (HOME[1] + 30) + '" text-anchor="middle" font-size="14.5" font-weight="600" fill="#1b1b1d">Home</text>';
    s += '<circle cx="' + INST[0] + '" cy="' + INST[1] + '" r="15" fill="#fff"/><circle cx="' + INST[0] + '" cy="' + INST[1] + '" r="11.5" fill="' + COL.route + '"/>';
    return s + "</svg>";
  }

  /* ---------- Small route maps for S04 lists ---------- */
  function routeMini(markers) {
    var s = '<svg viewBox="0 0 390 280" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Route with meeting points">' +
      '<rect width="390" height="280" fill="#f3f3f1"/>' +
      '<path d="M0 200 L390 172 L390 280 L0 280Z" fill="#e8ece6"/>' +
      blocks([[26, 106, 60, 44], [272, 118, 76, 54]]) +
      '<g stroke="#fff" stroke-width="15" fill="none"><path d="M0 170 L390 145"/><path d="M0 255 L390 228"/><path d="M112 0 L124 280"/><path d="M262 0 L256 280"/></g>' +
      '<path d="M52 252 L338 148" stroke="#d97706" stroke-width="5" stroke-linecap="round"/>' +
      '<circle cx="52" cy="252" r="9" fill="#fff"/><circle cx="52" cy="252" r="6.5" fill="#1b1b1d"/>' +
      '<circle cx="338" cy="148" r="10" fill="#fff"/><circle cx="338" cy="148" r="7.5" fill="#d97706"/>';
    markers.forEach(function (m) {
      s += '<g data-act="' + (m.act || "") + '" data-id="' + m.id + '" style="cursor:pointer"><circle cx="' + m.x + '" cy="' + m.y + '" r="15" fill="#fff" filter="drop-shadow(0 2px 3px rgba(0,0,0,.2))"/><circle cx="' + m.x + '" cy="' + m.y + '" r="12.5" fill="' + m.fill + '"/>' +
        '<text x="' + m.x + '" y="' + (m.y + 5) + '" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">' + m.id + "</text></g>";
    });
    return s + "</svg>";
  }

  /* ---------- Rider pickup map (S07-R) ---------- */
  function riderPickup(carX) {
    carX = carX == null ? 100 : carX;
    return '<svg viewBox="0 0 390 600" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Pickup map: you, the car and Pickup A">' +
      '<rect width="390" height="600" fill="#f3f3f1"/>' +
      '<path d="M0 356 L122 356 L155 600 L0 600Z" fill="#e8ece6"/>' +
      blocks([[24, 130, 76, 56], [268, 130, 88, 62], [260, 340, 90, 70]]) +
      '<path d="M0 240 L390 222" stroke="#fff" stroke-width="22"/><path d="M0 229 L390 211M0 251 L390 233" stroke="#e3e3de" stroke-width="1"/>' +
      '<path d="M166 0 L176 600" stroke="#fff" stroke-width="20"/><path d="M157 0 L166 600M175 0 L185 600" stroke="#e3e3de" stroke-width="1"/>' +
      '<path d="M40 244 L236 236" stroke="#d97706" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M173 446 L172 256 L246 250" stroke="#d97706" stroke-width="4" stroke-dasharray="9 7" fill="none" stroke-linejoin="round"/>' +
      '<circle cx="248" cy="238" r="16" fill="rgba(217,119,6,.18)"/><circle cx="248" cy="238" r="9" fill="#d97706" stroke="#fff" stroke-width="3"/>' +
      '<g transform="translate(' + carX + ',' + (244 - (carX - 40) * 0.04).toFixed(1) + ')"><circle r="15" fill="#fff" stroke="#1b1b1d" stroke-width="2.5"/>' +
      '<path d="M-7 3h14M-6 3l2-6h8l2 6M-7 3v3h14v-3" stroke="#1b1b1d" stroke-width="1.8" fill="none" stroke-linejoin="round"/></g>' +
      '<circle cx="174" cy="446" r="15" fill="rgba(27,27,29,.12)"/><circle cx="174" cy="446" r="8" fill="#1b1b1d" stroke="#fff" stroke-width="2.5"/>' +
      '<text x="174" y="477" text-anchor="middle" font-size="14" font-weight="600" fill="#1b1b1d">You</text></svg>';
  }

  /* ---------- Driver pickup map (S07-D) ---------- */
  function driverPickup(sel) {
    var truckSel = sel === "truck";
    return '<svg viewBox="0 0 390 560" preserveAspectRatio="xMidYMin slice" role="img" aria-label="Pickup zones: heavy-vehicle lane and safe side bay">' +
      '<rect width="390" height="560" fill="#f3f3f1"/>' +
      blocks([[18, 108, 124, 90], [242, 108, 130, 90], [18, 388, 124, 104], [242, 394, 130, 106]]) +
      '<rect x="0" y="218" width="390" height="92" fill="#fff"/><rect x="158" y="0" width="68" height="560" fill="#fff"/>' +
      '<path d="M0 264 H390" stroke="#d6d6d2" stroke-width="2" stroke-dasharray="12 9"/>' +
      '<g data-act="zone" data-z="truck" style="cursor:pointer">' +
      '<rect x="18" y="210" width="134" height="62" rx="12" fill="' + (truckSel ? "#fbd5d5" : "#fde2e2") + '" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="7 5"/>' +
      '<path d="M38 270 L67 211M70 270 L98 211M100 270 L129 211" stroke="#f6a5a5" stroke-width="1.6"/>' +
      '<circle cx="85" cy="241" r="11" fill="#fff"/><circle cx="85" cy="241" r="8" fill="#dc2626"/></g>' +
      '<g data-act="zone" data-z="safe" style="cursor:pointer">' +
      '<rect x="232" y="314" width="143" height="57" rx="13" fill="#fdf3c8" stroke="#d97706" stroke-width="2.6"/>' +
      '<circle cx="303" cy="342" r="12" fill="#fff"/><circle cx="303" cy="342" r="8.5" fill="#d97706"/></g>' +
      '<path d="M192 465 V318 Q192 278 236 278 H288" stroke="#d97706" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<circle cx="192" cy="478" r="9" fill="#1b1b1d"/><text x="208" y="483" font-size="14" font-weight="600" fill="#1b1b1d">Your car</text></svg>';
  }

  root.Maps = { riderRings: riderRings, ringR: ringR, ringMin: ringMin, ringPillPos: ringPillPos, CX: CX, CY: CY,
    driverBranches: driverBranches, HANDLE_POS: HANDLE_POS, BRANCH: BRANCH, routeMini: routeMini, riderPickup: riderPickup, driverPickup: driverPickup };
})(window);
