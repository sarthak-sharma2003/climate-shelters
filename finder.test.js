// Self-check: run `node finder.test.js`. Fails loudly if the open/closed logic or the data breaks.
const assert = require("node:assert/strict");
const F = require("./finder.js");
const { PLACES, AREAS } = require("./places.js");
const { COUNTY } = require("./boundary.js");

const at = (s) => F.momentFromLocal(s);
const ids = (list) => list.map((x) => x.place.id).sort();
const byId = (id) => PLACES.find((p) => p.id === id);
const st = (id, when) => F.status(byId(id), at(when));
const CARD_PLACES = ["community-centre", "library", "bethel", "ordze"];

// These checks name places instead of counting them, so adding a building to places.js does not break them.
// Wednesday 2 p.m.: every place with published hours is open; the two without are "call first".
let s = F.summarize(PLACES, at("2026-11-18T14:00"));
assert.ok(["bethel", "community-centre", "library", "ordze"].every((id) => ids(s.open).includes(id)));
assert.equal(s.closed.length, 0);
assert.deepEqual(ids(s.unknown), PLACES.filter((p) => p.kind === "day" && !p.hours).map((p) => p.id).sort());
assert.ok(ids(s.unknown).includes("moyer"));
assert.ok(s.open.every((x, i) => i === 0 || x.closes <= s.open[i - 1].closes)); // longest-open first

// Sunday 8 p.m.: none of the four places the county's card names is open.
s = F.summarize(PLACES, at("2026-11-15T20:00"));
assert.ok(["ardrossan", "glen-allan", "millennium"].every((id) => ids(s.open).includes(id)));
assert.ok(CARD_PLACES.every((id) => !ids(s.open).includes(id)));
assert.equal(F.fmtOpens(st("community-centre", "2026-11-15T20:00").opens), "Opens tomorrow at 7:30 a.m.");

// Thursday 11:30 p.m.: the last bus has gone and nothing confirmed is open.
s = F.summarize(PLACES, at("2026-11-19T23:30"));
assert.deepEqual(ids(s.open), []);
assert.equal(F.lastBus(at("2026-11-19T23:30")).gone, true);
assert.equal(F.lastBus(at("2026-11-19T22:15")).minutesLeft, 60);
assert.equal(F.lastBus(at("2026-11-20T02:00")).gone, true);
// Sunday's last bus is 7:15 p.m., four hours earlier than the county's card says.
assert.deepEqual(F.lastBus(at("2026-11-22T18:15")), { gone: false, minutesLeft: 60, time: 19 * 60 + 15 });
assert.equal(F.lastBus(at("2026-11-22T20:00")).gone, true);
// Early Monday, before the first bus: the one that left was Sunday's, at 7:15 p.m.
assert.deepEqual(F.lastBus(at("2026-11-23T02:00")), { gone: true, minutesLeft: 0, time: 19 * 60 + 15 });

assert.equal(F.busLine(at("2026-11-19T22:15")), "Last bus to Edmonton: 11:15 p.m., in 1 h 0 min");
assert.equal(F.busLine(at("2026-11-19T23:30")), "The last bus to Edmonton left at 11:15 p.m.");
assert.equal(F.busWeek(), "11:15 p.m. Monday to Saturday, 7:15 p.m. Sunday");

// Edges: closing time itself is closed; opening time itself is open; one minute left counts as open.
assert.equal(st("community-centre", "2026-11-18T21:00").state, "closed");
assert.equal(st("community-centre", "2026-11-18T07:30").state, "open");
assert.equal(st("bethel", "2026-11-18T22:44").minutesLeft, 1);
assert.equal(st("bethel", "2026-11-18T22:45").state, "closed");
assert.equal(st("sp-arena", "2026-11-18T14:00").state, "unknown"); // not confirmed, so never shown as open

// Friday evening at Ordze: closed for the weekend, next opening is Monday.
assert.equal(F.fmtOpens(st("ordze", "2026-11-20T19:50").opens), "Opens Monday at 5:30 a.m.");

// Christmas Day: listed closures apply, and places with no holiday hours are "call first", never open.
s = F.summarize(PLACES, at("2026-12-25T12:00"));
assert.equal(s.open.length, 0);
assert.equal(st("library", "2026-12-25T12:00").state, "closed");
assert.deepEqual(st("community-centre", "2026-12-25T12:00"), { state: "unknown", reason: "holiday" });
// Dec 31: a listed short day is used.
assert.equal(st("millennium", "2026-12-31T16:00").closes, 17 * 60);
assert.equal(st("millennium", "2026-12-31T18:00").state, "closed");
// Dec 31 with no listed hours: call first, never a normal weekday.
assert.equal(st("community-centre", "2026-12-31T12:00").state, "unknown");
assert.equal(st("bethel", "2026-12-24T12:00").state, "unknown");

// Shelter filters follow the card's labels.
const shelters = PLACES.filter((p) => p.kind === "overnight");
assert.equal(shelters.length, 10);
const match = (f) => shelters.filter((x) => F.shelterMatches(x, f)).map((x) => x.id);
assert.ok(!match("men").includes("karis") && match("men").includes("herb-jamison"));
assert.ok(!match("women").includes("herb-jamison") && match("women").includes("weac"));
assert.deepEqual(match("youth"), ["yess"]);
assert.deepEqual(match("pets"), ["carepoint"]);

// Backup generators, as the county listed them in November 2026.
assert.deepEqual(PLACES.filter((p) => p.generator).map((p) => p.id).sort(), ["ardrossan", "community-centre", "millennium", "moyer", "olympiette", "sp-arena"]);

// Time formatting, and the device's own time zone must not matter.
assert.equal(F.fmtTime(21 * 60), "9 p.m.");
assert.equal(F.fmtTime(22 * 60 + 45), "10:45 p.m.");
assert.equal(F.fmtTime(1440), "midnight");
assert.equal(F.fmtTime(720), "noon");
// Alberta stays 6 hours behind UTC all year since 2026, so 03:00 UTC is 9 p.m. the evening before, winter and summer.
// (An earlier version asked the device for Alberta's time zone, and gave 8 p.m. here on a machine with old zone data.)
assert.deepEqual(F.momentNow(new Date("2026-11-16T03:00:00Z")), { ymd: "2026-11-15", dow: 0, minutes: 21 * 60 });
assert.deepEqual(F.momentNow(new Date("2026-07-15T03:00:00Z")), { ymd: "2026-07-14", dow: 2, minutes: 21 * 60 });

// Distance: straight-line, Community Centre to Ardrossan Recreation Complex is about 10.5 km.
const d = F.distanceKm(byId("community-centre"), byId("ardrossan"));
assert.ok(d > 10 && d < 11, String(d));
assert.equal(F.fmtDistance(0.34), "300 m");
assert.equal(F.fmtDistance(2.44), "2.4 km");
assert.equal(F.fmtDistance(23.6), "24 km");

// With a starting point, every group is closest first. From Ardrossan on a weekday afternoon
// the closest open place is the Ardrossan complex; from Josephburg the closest of all is Moyer (call first).
const from = (name) => AREAS.find((a) => a.name === name);
s = F.summarize(PLACES, at("2026-11-18T14:00"), from("Ardrossan"));
assert.equal(s.open[0].place.id, "ardrossan");
assert.ok(s.open.every((x, i) => i === 0 || x.km >= s.open[i - 1].km));
s = F.summarize(PLACES, at("2026-11-18T14:00"), from("Josephburg"));
assert.equal(s.unknown[0].place.id, "moyer");
assert.ok(s.open[0].km > 15); // nothing confirmed open within 15 km of Josephburg

// Every pin is where it should be: warm places inside the county, shelters inside Edmonton.
const inBox = (p, [s0, n0, w0, e0]) => p.lat > s0 && p.lat < n0 && p.lng > w0 && p.lng < e0;
for (const p of PLACES) assert.ok(inBox(p, p.kind === "day" ? [53.35, 53.9, -113.4, -112.8] : [53.45, 53.65, -113.7, -113.4]), p.id);
for (const a of AREAS) assert.ok(inBox(a, [53.35, 53.9, -113.4, -112.8]), a.name);

// The county outline: every warm place and every area in the picker is inside it, no Edmonton shelter is,
// and neither is Camrose (where this may well be demoed from).
for (const p of PLACES) assert.equal(F.inside(p, COUNTY), p.kind === "day", p.id);
for (const a of AREAS) assert.ok(F.inside(a, COUNTY), a.name);
assert.equal(F.inside({ lat: 53.0167, lng: -112.8236 }, COUNTY), false);

// What a place is good for: every warm place lists at least one need, and only needs the page knows.
for (const p of PLACES.filter((x) => x.kind === "day")) assert.ok(p.good.length && p.good.every((g) => g in F.NEEDS), p.id);

// The pool for a need: every day place counts for cold, and heat covers the ones on the county's heat-wave page (not Ordze).
// Nothing is confirmed for smoke, so every day place comes back flagged as not confirmed.
// Once one place is confirmed for smoke, only that place is in the pool.
const dayPlaces = PLACES.filter((p) => p.kind === "day");
assert.deepEqual(F.pool(PLACES, "cold"), { list: dayPlaces, confirmed: true });
assert.ok(F.pool(PLACES, "heat").confirmed && F.pool(PLACES, "heat").list.some((p) => p.id === "library"));
assert.ok(!F.pool(PLACES, "heat").list.some((p) => p.id === "ordze"));
assert.deepEqual(F.pool(PLACES, "smoke"), { list: dayPlaces, confirmed: false });
const withSmoke = PLACES.map((p) => (p.id === "millennium" ? { ...p, good: ["cold", "smoke"] } : p));
assert.deepEqual(F.pool(withSmoke, "smoke").list.map((p) => p.id), ["millennium"]);
assert.equal(F.pool(withSmoke, "smoke").confirmed, true);

// What the page opens on: an alert wins, then smoke, then how it feels outside. A mild day suggests nothing.
assert.equal(F.suggestNeed({ feels: -42, aqhi: 2, alerts: ["Extreme cold (warning)"] }), "cold");
assert.equal(F.suggestNeed({ feels: 24, aqhi: 9, alerts: [] }), "smoke");
assert.equal(F.suggestNeed({ feels: 31, aqhi: 9, alerts: ["Heat (warning)"] }), "heat"); // the alert outranks the smoke
assert.equal(F.suggestNeed({ feels: -20 }), "cold");
assert.equal(F.suggestNeed({ feels: 33, aqhi: 3 }), "heat");
assert.equal(F.suggestNeed({ feels: 8, aqhi: 3, alerts: ["Fog (advisory)"] }), null);
assert.equal(F.suggestNeed({}), null); // nothing answered: suggest nothing
assert.deepEqual([1.48, 4, 6.6, 12].map(F.aqhiRisk), ["low risk", "moderate risk", "high risk", "very high risk"]);

// The printed card: a usual week in plain words, with matching days joined.
assert.deepEqual(F.weekLines(byId("millennium")), ["Mon to Fri: 5 a.m. to 10:30 p.m.", "Sat and Sun: 6 a.m. to 9 p.m."]);
assert.deepEqual(F.weekLines(byId("ordze")), ["Mon to Fri: 5:30 a.m. to 7:45 p.m.", "Sat and Sun: closed"]);
assert.deepEqual(F.weekLines(byId("library")), ["Mon to Thu: 9:30 a.m. to 9 p.m.", "Fri: 9:30 a.m. to 8 p.m.", "Sat: 9:30 a.m. to 5 p.m.", "Sun: 11 a.m. to 5 p.m."]);
assert.deepEqual(F.weekLines(byId("moyer")), []);

// Compass direction, for when there is no connection to draw a route.
assert.equal(F.compass(from("Sherwood Park"), byId("ardrossan")), "east");
assert.equal(F.compass(from("Sherwood Park"), byId("moyer")), "north-east");
assert.equal(F.compass(from("Sherwood Park"), byId("olympiette")), "south-east");
assert.equal(F.compass(byId("ardrossan"), from("Sherwood Park")), "west");

// Address search. The parts the search service does not know are dropped, and nothing else is.
for (const [typed, asked] of [
  ["123 Main Street, Ardrossan, AB T8E 2G5", "123 Main Street, Ardrossan, AB"], ["Unit 5, 123 Main Street, Ardrossan", "123 Main Street, Ardrossan"],
  ["204-10123 99 Street, Edmonton", "10123 99 Street, Edmonton"], ["123 Main Street, Apt. 204, Ardrossan", "123 Main Street, Ardrossan"], ["#12 401 Festival Lane", "401 Festival Lane"],
  ["4 - 54569 Range Road 215", "54569 Range Road 215"], ["Main Street, Ardrossan", "Main Street, Ardrossan"], ["10 Unity Drive", "10 Unity Drive"], ["Josephburg", "Josephburg"],
]) assert.equal(F.cleanAddress(typed), asked);
// The search covers all of Canada, so someone just over the border can use this too. The county only comes first.
assert.ok(F.searchUrl("Main Street").includes("viewbox=") && !F.searchUrl("Main Street").includes("bounded"));
// Of what comes back, the one closest to what was typed. These are real answers, in the order they came.
const found = (road, city, house_number) => ({ lat: "53.5", lon: "-113.4", display_name: "x", address: { road, city, house_number } });
assert.equal(F.bestHit("101 Street, Edmonton", [found("101 Avenue NW", "Sherwood Park"), found("101 Street NW", "Edmonton")]).label, "101 Street NW, Edmonton");
assert.equal(F.bestHit("80 1 Avenue, Ardrossan", [found("3rd Avenue", "Ardrossan"), found("1st Avenue", "Ardrossan")]).label, "1st Avenue, Ardrossan");
assert.equal(F.bestHit("Oak Street", [found("Oak Street", "Sherwood Park"), found("Oak Street", "Toronto")]).label, "Oak Street, Sherwood Park");
assert.deepEqual(F.bestHit("Tofield", [{ lat: "53.3", lon: "-112.6", display_name: "Tofield, x", name: "Tofield", address: { town: "Tofield" } }]), { lat: 53.3, lng: -112.6, label: "Tofield" });
assert.equal(F.bestHit("zzzz", []), null);

// The coverage page. Every night of an ordinary week still has hours with nothing open.
assert.ok(F.weekGrid(PLACES).every((day) => day.includes(0)));
// Drive-time coverage: Ardrossan is inside its own complex's 10-minute area, and South Cooking Lake is inside none.
const { COVERAGE } = require("./coverage-data.js");
const near = (name) => PLACES.filter((p) => p.kind === "day" && p.hours && COVERAGE.areas[p.id]).some((p) => F.inside(from(name), COVERAGE.areas[p.id]));
assert.equal(near("Ardrossan"), true);
assert.equal(near("South Cooking Lake"), false);
assert.equal(near("Josephburg"), false); // Moyer is there, but its hours are not confirmed
assert.equal(COVERAGE.totals.all.people, COVERAGE.totals.rural.people + COVERAGE.totals.urban.people);

// Data sanity: every day place has a source, and every hours row is well formed.
for (const p of PLACES) {
  assert.ok(p.source && p.source.label, p.id);
  for (const h of [...(p.hours || []), ...Object.values(p.exceptions || {})]) {
    if (h) assert.ok(/^\d\d:\d\d$/.test(h[0]) && /^\d\d:\d\d$/.test(h[1]) && h[0] < h[1], p.id);
  }
}

// A failed address lookup is tried once more, and only once. "Not found" is an answer, so it is not asked again.
(async () => {
  const real = globalThis.fetch, hit = { lat: "53.5", lon: "-113.3", name: "Tofield", display_name: "Tofield", address: { town: "Tofield" } };
  const run = async (...answers) => {
    let asked = 0;
    globalThis.fetch = async () => { const a = answers[asked++]; if (a === "down") throw new TypeError("failed"); return new Response(JSON.stringify(a === 503 ? {} : a), { status: a === 503 ? 503 : 200 }); };
    const got = await F.findAddress("Tofield", undefined, 0).then((h) => h && h.label, () => "error");
    return [got, asked];
  };
  assert.deepEqual(await run([hit]), ["Tofield", 1]);
  assert.deepEqual(await run("down", [hit]), ["Tofield", 2]);
  assert.deepEqual(await run(503, [hit]), ["Tofield", 2]);
  assert.deepEqual(await run("down", "down", [hit]), ["error", 2]);
  assert.deepEqual(await run([]), [null, 1]);
  globalThis.fetch = real;
  console.log("finder: all checks passed");
})();
