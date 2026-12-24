const assert = require("node:assert/strict");
const F = require("../finder.js"), T = require("./tonight.js");
const { PLACES } = require("../places.js");
const plan = (when) => { const at = F.momentFromLocal(when); return T.steps(at, F.summarize(PLACES, at).closed[0]).map((x) => `${x.title} ${x.text}`); };

// A January weeknight at 12:30 a.m.: the numbers that answer, no bus until morning, and the first door to open.
let p = plan("2027-01-14T00:30");
assert.ok(p[0].startsWith("In danger? Call 911.") && p[1].startsWith("Call 211"));
assert.ok(p[2].includes("No bus to Edmonton until 5:40 a.m."));
assert.equal(p.at(-1), "First to open: Millennium Place. Opens today at 5 a.m. (in 4 h 30 min).");

// Sunday 10 p.m. in winter with the arena shut would still point at a bus only if one is left.
assert.ok(plan("2027-01-17T19:00")[2].includes("Last bus to Edmonton: 7:15 p.m., in 15 min. No fare?"));
assert.ok(plan("2027-01-17T22:00")[2].includes("The last bus to Edmonton left at 7:15 p.m. Call the shelter or 211"));

// Christmas Day: no buses, and it says so.
assert.ok(plan("2026-12-25T21:00")[2].includes("No county buses run today (Christmas Day)."));
console.log("tonight: all checks passed");
