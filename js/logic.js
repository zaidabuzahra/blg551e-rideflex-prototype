/* ============================================================
   MATCHING LOGIC — pure functions, no DOM (browser + Node).
   A "match" respects BOTH flexibility limits (rider walk and driver
   detour). Seats and arrival are shown per option: a full ride cannot
   be chosen, a late one can only be chosen after an explicit warning.
   ============================================================ */
(function (root) {
  "use strict";

  var TIERS = ["ideal", "acceptable", "maximum"];
  var TIER_LABEL = { ideal: "Ideal", acceptable: "Acceptable", maximum: "Max" };
  var LIMIT_MIN = 0, LIMIT_MAX = 12;

  function toMin(hhmm) { var p = String(hhmm).split(":"); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
  function fromMin(m) { var h = Math.floor(m / 60), mm = m % 60; return (h < 10 ? "0" : "") + h + ":" + (mm < 10 ? "0" : "") + mm; }

  /* R1.1 — ideal <= acceptable <= maximum */
  function validateOrder(l) {
    var problems = [];
    if (l.ideal > l.acceptable) problems.push({ low: "ideal", high: "acceptable", message: "Ideal can't pass Acceptable", rule: "Ideal must stay ≤ Acceptable" });
    if (l.acceptable > l.maximum) problems.push({ low: "acceptable", high: "maximum", message: "Acceptable can't pass Max", rule: "Acceptable must stay ≤ Max" });
    if (!problems.length && l.ideal > l.maximum) problems.push({ low: "ideal", high: "maximum", message: "Ideal can't pass Max", rule: "Ideal must stay ≤ Max" });
    return { ok: problems.length === 0, problems: problems };
  }

  /* Fix moves only the limit that was dragged, never the other two */
  function fixOrder(l, moved) {
    var r = { ideal: l.ideal, acceptable: l.acceptable, maximum: l.maximum };
    if (moved === "ideal") r.ideal = Math.min(r.ideal, r.acceptable, r.maximum);
    else if (moved === "maximum") r.maximum = Math.max(r.maximum, r.acceptable, r.ideal);
    else { if (r.acceptable < r.ideal) r.acceptable = r.ideal; if (r.acceptable > r.maximum) r.acceptable = r.maximum; }
    return r;
  }
  function clampLimit(v) { return Math.max(LIMIT_MIN, Math.min(LIMIT_MAX, Math.round(v))); }

  function tierFor(v, l) {
    if (v <= l.ideal) return "ideal";
    if (v <= l.acceptable) return "acceptable";
    if (v <= l.maximum) return "maximum";
    return null;
  }

  /* ---------- Rider ---------- */
  function riderMatch(ride, l) {
    var reasons = [];
    if (ride.detour > ride.driverMax) reasons.push({ code: "driver", text: "Outside the driver's detour limit" });
    if (ride.walk > l.maximum) reasons.push({ code: "walk", text: ride.walk + "m walk is past your " + l.maximum + "m cap" });
    return { match: !reasons.length, tier: reasons.length ? null : tierFor(ride.walk, l), reasons: reasons };
  }
  function arrivalStatus(arrival, deadline) {
    var d = toMin(deadline) - toMin(arrival);
    return { onTime: d >= 0, early: d, late: -d };
  }
  function riderTotal(ride) { return ride.walk + ride.ride; }

  function cumulative(items, l, isMatch) {
    var out = {};
    TIERS.forEach(function (t) {
      var cap = l[t];
      var cl = { ideal: Math.min(l.ideal, cap), acceptable: Math.min(l.acceptable, cap), maximum: cap };
      out[t] = items.filter(function (it) { return isMatch(it, cl); }).length;
    });
    return out;
  }
  function riderCounts(rides, l) { return cumulative(rides, l, function (r, cl) { return riderMatch(r, cl).match; }); }

  /* ---------- Driver ---------- */
  function totalDetour(acc) { return acc.reduce(function (s, r) { return s + r.detour; }, 0); }
  function requestMatch(req, l, accepted, seats) {
    var reasons = [], others = accepted.filter(function (a) { return a.id !== req.id; });
    var total = totalDetour(others) + req.detour;
    if (req.detour > l.maximum) reasons.push({ code: "cap", text: "Outside detour limit", short: "Exceeds +" + l.maximum + "m cap" });
    else if (total > l.maximum) reasons.push({ code: "total", text: "Total would be +" + total + "m with accepted riders", short: "Over +" + l.maximum + "m cap with riders" });
    if (others.length >= seats) reasons.push({ code: "seats", text: "All " + seats + " seats are taken", short: "No seats left" });
    return { match: !reasons.length, tier: reasons.length ? null : tierFor(req.detour, l), reasons: reasons, total: total };
  }
  function driverCounts(reqs, l) { return cumulative(reqs, l, function (r, cl) { return r.detour <= cl.maximum; }); }

  /* ---------- C05 what-if ---------- */
  function whatIf(items, l, newMax, isMatch) {
    var nl = { ideal: l.ideal, acceptable: l.acceptable, maximum: newMax };
    var before = items.filter(function (i) { return isMatch(i, l); });
    var after = items.filter(function (i) { return isMatch(i, nl); });
    return { newMax: newMax, before: before.length, after: after.length, added: after.filter(function (a) { return before.indexOf(a) < 0; }) };
  }
  function nextUsefulMax(items, l, isMatch) {
    for (var m = l.maximum + 1; m <= LIMIT_MAX; m++) { var w = whatIf(items, l, m, isMatch); if (w.added.length) return w; }
    return null;
  }
  /* earliest deadline (5-min steps) at which at least one bookable match is on time */
  function nextUsefulDeadline(rides, l, deadline) {
    for (var d = toMin(deadline) + 5; d <= toMin(deadline) + 60; d += 5) {
      var nd = fromMin(d);
      var n = rides.filter(function (r) { return riderMatch(r, l).match && r.seats > 0 && arrivalStatus(r.arrival, nd).onTime; }).length;
      if (n) return { deadline: nd, adds: n };
    }
    return null;
  }

  var api = {
    TIERS: TIERS, TIER_LABEL: TIER_LABEL, LIMIT_MIN: LIMIT_MIN, LIMIT_MAX: LIMIT_MAX, toMin: toMin, fromMin: fromMin,
    validateOrder: validateOrder, fixOrder: fixOrder, clampLimit: clampLimit, tierFor: tierFor,
    riderMatch: riderMatch, arrivalStatus: arrivalStatus, riderTotal: riderTotal, riderCounts: riderCounts,
    totalDetour: totalDetour, requestMatch: requestMatch, driverCounts: driverCounts,
    whatIf: whatIf, nextUsefulMax: nextUsefulMax, nextUsefulDeadline: nextUsefulDeadline
  };
  root.Logic = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
