// Power outage mode: the buildings with a backup generator come first, and the page says plainly what nobody has confirmed.
(function (root) {
  // Phone and safety lines from the county's emergency preparedness page (checked 2026-12-24):
  // strathcona.ca/emergencies-enforcement/emergencies/learn-how-to-be-prepared-for-72-hours-in-the-event-of-an-emergency/
  const FORTIS = { number: "780-310-9473", text: "Fortis Emergency Response, for downed power lines. Do not call 911 to report an outage." };
  const SAFETY = "Never heat your home with an oven, stove or barbecue. The fumes can kill.";

  // Day places with a backup generator, in the shape Finder.pool returns. A place the county confirms for outages
  // (good: ["power"] in places.js) counts as well, and once there is one the "not confirmed" wording goes away.
  function pool(places) {
    const day = places.filter((p) => p.kind === "day"), confirmed = day.filter((p) => p.good.includes("power"));
    if (confirmed.length) return { list: confirmed, confirmed: true, note: SAFETY };
    return {
      list: day.filter((p) => p.generator), confirmed: false,
      card: "Has a backup generator, but the county has not said it opens in an outage. Call first.",
      note: `These have a backup generator. The county has not said they open in an outage, so call first. ${SAFETY}`,
      rest: "No generator listed. Worth a try if the lights are on there",
    };
  }

  if (typeof App !== "undefined") App.use({
    pool: (need) => (need === "power" ? pool(PLACES) : undefined),
    calls: ({ need }) => (need === "power" ? [FORTIS] : undefined),
  });
  const api = { pool, FORTIS, SAFETY };
  root.Outage = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
