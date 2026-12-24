const assert = require("node:assert/strict");
const F = require("../finder.js"), M = require("./make-it.js");
const { PLACES, AREAS } = require("../places.js");
const from = (name) => AREAS.find((a) => a.name === name);
const open = (place, when) => F.summarize(PLACES, F.momentFromLocal(when), from(place)).open;

// The case that started this: Josephburg at 9:50 p.m. The page used to pick Ardrossan, 18 km away, closing in 10 minutes.
let list = open("Josephburg", "2026-11-18T21:50");
assert.equal(list.find((x) => x.place.id === "ardrossan").minutesLeft, 10);
assert.equal(M.reach(list.find((x) => x.place.id === "ardrossan")), "no");
assert.notEqual(M.choose(list).place.id, "ardrossan");
assert.equal(M.reach(M.choose(list)), "yes");

// In the afternoon nothing changes: the closest open place still wins.
list = open("Ardrossan", "2026-11-18T14:00");
assert.equal(M.choose(list), list[0]);
assert.equal(M.warning(list[0]), "");

// Nobody can reach anything one minute before it closes, so there is no pick at all.
assert.equal(M.choose([{ place: {}, km: 5, minutesLeft: 1 }]), null);

// A real route beats the estimate, and a place you can only just reach is used only when nothing better is open.
const near = { place: { id: "a" }, km: 1, minutesLeft: 20 }, far = { place: { id: "b" }, km: 6, minutesLeft: 300 };
assert.equal(M.choose([near, far]), near);
assert.equal(M.choose([near, far], (p) => (p.id === "a" ? { foot: 30, car: 12 } : undefined)), far);
assert.equal(M.choose([near], () => ({ foot: 30, car: 12 })), near);
assert.equal(M.warning(near, { foot: 30, car: 12 }), "Tight: it closes about 8 min after you would arrive. Call first.");
assert.equal(M.warning(near, { foot: 30, car: 3 }), "You would not make it on foot before it closes.");
assert.equal(M.warning(near, { foot: null, car: 30 }), "You would not get there before it closes.");

// The estimates are sane next to real trips: Josephburg to Ardrossan is about 25 minutes by car.
const e = M.estimate(F.distanceKm(from("Josephburg"), PLACES.find((p) => p.id === "ardrossan")));
assert.ok(e.car > 18 && e.car < 30, String(e.car));
console.log("make-it: all checks passed");
