/* ============================================================
   DEMO DATA — fixed, labelled test data (no live GPS, identity or AR).
   Values follow the v2 screens (S03–S11, Zaid, 10.12.2026).
   ============================================================ */
(function (root) {
  "use strict";

  var INSTITUTIONS = {
    tusas: { id: "tusas", name: "TUSAŞ Ankara Campus", short: "TUSAŞ", origin: "Home · Çayyolu" },
    cci:   { id: "cci",   name: "CCI Dudullu HQ",      short: "CCI",   origin: "Home · Ataşehir" },
    itu:   { id: "itu",   name: "ITU Ayazağa Campus",  short: "ITU",   origin: "Home · Levent" }
  };

  /* Demo clock: planning happens at 07:50, pickup / delay screens at 08:05 */
  var NOW = "07:50";
  var NOW_TRIP = "08:05";

  var DEFAULT_LIMITS = {
    rider:  { ideal: 2, acceptable: 4, maximum: 6 },
    driver: { ideal: 2, acceptable: 4, maximum: 6 }
  };
  var TRIP_START_LIMITS = { ideal: 1, acceptable: 3, maximum: 5 };

  /* Rides offered to the rider (S04-R).
     walk = rider walking minutes, ride = minutes in the car,
     detour/driverMax = driver's extra driving and that driver's own cap,
     angle = where the meeting point sits around Home on the ring map. */
  var RIDES = [
    { id: "A", point: "Main Gate Bay", walk: 3, ride: 20, pickup: "08:05", arrival: "08:25", seats: 2, detour: 2, driverMax: 5,
      driver: "Emre Y.", familiar: true, verified: true, car: "White Renault Clio", carShort: "Clio", plate: "34 ITU 42", angle: 205 },
    { id: "B", point: "North Corner", walk: 1, ride: 23, pickup: "08:15", arrival: "08:38", seats: 1, detour: 1, driverMax: 4,
      driver: "Ayşe K.", familiar: false, verified: true, car: "Grey Toyota Corolla", carShort: "Grey Sedan", plate: "06 TUS 118", angle: -40 },
    { id: "C", point: "South Plaza", walk: 5, ride: 22, pickup: "08:00", arrival: "08:22", seats: 0, detour: 3, driverMax: 5,
      driver: "Burak T.", familiar: false, verified: true, car: "Blue Fiat Egea", carShort: "Egea", plate: "06 BRK 77", angle: 125, member: true },
    /* only visible in the what-if preview (6 min walk) */
    { id: "D", point: "Library Stop", walk: 6, ride: 19, pickup: "08:08", arrival: "08:27", seats: 1, detour: 2, driverMax: 5,
      driver: "Deniz A.", familiar: true, verified: true, car: "Black VW Polo", carShort: "Polo", plate: "06 DNZ 31", angle: -15 }
  ];

  /* T4 alternative when the confirmed ride is delayed (S09-R) */
  var RIDER_ALTERNATIVE = {
    id: "E", point: "Science Park Gate", walk: 3, ride: 17, pickup: "08:05", arrival: "08:25", seats: 1, detour: 1, driverMax: 4,
    driver: "Murat D.", familiar: false, verified: true, car: "Silver Hatchback", carShort: "Silver Hatch", plate: "06 MRT 24"
  };

  /* Requests the driver receives (S03-D / S04-D) */
  var REQUESTS = [
    { id: "A", rider: "Selin K.", point: "Meeting Point A", place: "Point A · Bay", detour: 3, drive: 23, arrival: "08:25",
      verified: true, familiar: true, zone: "Safe side bay", stop: "Safe bay" },
    { id: "B", rider: "Mert A.", point: "Meeting Point B", place: "Point B", detour: 5, drive: 25, arrival: "08:36",
      verified: true, familiar: false, member: true, zone: "Curb stop", stop: "Curb stop" },
    { id: "L", rider: "Deniz A.", point: "Library Stop", place: "Library Stop", detour: 1, drive: 21, arrival: "08:23",
      verified: true, familiar: false, zone: "Bus bay", stop: "Bus bay" },
    { id: "C", rider: "Unverified user", point: "West Junction", place: "West Junction", detour: 7, drive: 27, arrival: "08:27",
      verified: false, familiar: false, zone: "Kerbside", stop: "Kerbside", traffic: true }
  ];

  /* T4 alternative for the driver (S09-D): swap Pickup A for Pickup E */
  var DRIVER_ALTERNATIVE = { id: "E", rider: "Kaan B.", point: "Pickup E · Science Park Gate", detour: 3, arrival: "08:25", verified: true };

  var DELAYED_ARRIVAL = "08:40";

  var FAMILIAR = [
    { name: "Emre Y.", note: "12 shared trips" },
    { name: "Selin K.", note: "8 shared trips" },
    { name: "Deniz A.", note: "3 shared trips" }
  ];

  root.DemoData = {
    INSTITUTIONS: INSTITUTIONS, NOW: NOW, NOW_TRIP: NOW_TRIP, DEFAULT_LIMITS: DEFAULT_LIMITS, TRIP_START_LIMITS: TRIP_START_LIMITS,
    RIDES: RIDES, RIDER_ALTERNATIVE: RIDER_ALTERNATIVE, REQUESTS: REQUESTS, DRIVER_ALTERNATIVE: DRIVER_ALTERNATIVE,
    DELAYED_ARRIVAL: DELAYED_ARRIVAL, FAMILIAR: FAMILIAR
  };
  if (typeof module !== "undefined" && module.exports) module.exports = root.DemoData;
})(typeof window !== "undefined" ? window : globalThis);
