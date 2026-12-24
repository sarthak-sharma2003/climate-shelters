const assert = require("node:assert/strict");
const F = require("../finder.js"), P = require("./print-list.js");
const { PLACES, AREAS } = require("../places.js");
const from = (name) => AREAS.find((a) => a.name === name);

// Two addresses get two different lists, each closest first.
const a = P.pick(PLACES, from("Ardrossan"), F.distanceKm), j = P.pick(PLACES, from("Josephburg"), F.distanceKm);
assert.equal(a[0].place.id, "ardrossan");
assert.equal(j[0].place.id, "moyer");
for (const list of [a, j]) assert.ok(list.length === 8 && list.every((x, i) => i === 0 || x.km >= list[i - 1].km));

// With no address, every day place prints and no overnight shelter does.
assert.deepEqual(P.pick(PLACES, null).map((x) => x.place.id), PLACES.filter((p) => p.kind === "day").map((p) => p.id));

// Nothing is confirmed for smoke, so there is no Smoke column until a place is.
const names = (list) => P.columns(list).map(([n]) => n);
assert.deepEqual(names(PLACES.filter((p) => p.kind === "day")), ["Cold", "Heat", "Backup generator"]);
assert.ok(names([{ good: ["cold", "smoke"] }]).includes("Smoke"));
console.log("print-list: all checks passed");
