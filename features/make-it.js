// "Will I make it before it closes?" Compares the trip with the closing time, so nobody is sent to a locked door.
// Uses the real route when it has arrived, and an estimate from the straight-line distance until then.
(function (root) {
  const INSIDE = 15; // minutes a person should have left once they arrive. Less than that is not worth the trip.

  // Estimated minutes for a trip: roads are about 1.3 times the straight line, 4.8 km/h on foot,
  // 40 km/h in town and 70 km/h across the county, plus 3 minutes to get going.
  // ponytail: no weather or traffic. Snow makes it slower, which INSIDE leaves some room for.
  function estimate(km) {
    const road = km * 1.3;
    return { foot: (road / 4.8) * 60, car: 3 + (road / (km < 6 ? 40 : 70)) * 60 };
  }

  // "yes", "tight" (you get there, but it closes soon after) or "no", going the fastest way.
  function reach(x, trip = estimate(x.km)) {
    const left = x.minutesLeft - Math.min(trip.car ?? Infinity, trip.foot ?? Infinity);
    return left >= INSIDE ? "yes" : left > 0 ? "tight" : "no";
  }

  // The open place to send someone to: the closest one they can use, or failing that the closest they can just get to.
  // null when they would not reach any of them. `open` is closest first.
  function choose(open, tripTo = () => undefined) {
    const by = (want) => open.find((x) => reach(x, tripTo(x.place)) === want);
    return by("yes") || by("tight") || null;
  }

  // One plain sentence about the trip, or "" when there is nothing to warn about.
  function warning(x, trip = estimate(x.km)) {
    const r = reach(x, trip), time = Math.round(Math.min(trip.car ?? Infinity, trip.foot ?? Infinity));
    if (r === "no") return "You would not get there before it closes.";
    if (r === "tight") return `Tight: it closes about ${Math.max(1, x.minutesLeft - time)} min after you would arrive. Call first.`;
    // Worth saying only when walking is a real option: nobody plans a five-hour walk.
    return trip.foot != null && trip.foot <= 120 && x.minutesLeft < trip.foot ? "You would not make it on foot before it closes." : "";
  }

  if (typeof App !== "undefined") App.use({
    pick: (open, now) => (now.loc ? choose(open, now.tripTo) : undefined),
    // Lines under the closest-place card: a warning about the trip, and why a closer place was passed over.
    cardLine(x, open, now) {
      const passed = open[0] !== x && open[0].km < x.km ? `${open[0].place.name} is closer, but it closes too soon.` : "";
      return [warning(x, now.tripTo(x.place)), passed].filter(Boolean).join(" ") || undefined;
    },
    rowLine: (x, now) => (now.loc && reach(x, now.tripTo(x.place)) !== "yes" ? warning(x, now.tripTo(x.place)) : undefined),
  });
  const api = { estimate, reach, choose, warning };
  root.MakeIt = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
