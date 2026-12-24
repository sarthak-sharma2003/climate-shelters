const assert = require("node:assert/strict");
const O = require("./outage.js");
const { PLACES } = require("../places.js");

// Today: only buildings with a generator, and never called confirmed.
const p = O.pool(PLACES);
assert.ok(p.list.length && p.list.every((x) => x.generator));
assert.ok(!p.list.some((x) => ["glen-allan", "emerald-hills", "festival-place"].includes(x.id))); // the county said these have none
assert.equal(p.confirmed, false);
assert.ok(p.card.includes("Call first") && p.note.includes("call first"));

// The day the county confirms one building for outages, that one leads and the caution goes away.
const later = O.pool(PLACES.map((x) => (x.id === "millennium" ? { ...x, good: [...x.good, "power"] } : x)));
assert.deepEqual([later.list.map((x) => x.id), later.confirmed, later.card], [["millennium"], true, undefined]);
console.log("outage: all checks passed");
