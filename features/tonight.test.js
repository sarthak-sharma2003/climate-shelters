const assert = require("node:assert/strict");
const F = require("../finder.js"), T = require("./tonight.js");
const { PLACES } = require("../places.js");
const plan = (when) => { const at = F.momentFromLocal(when); return T.steps(at, F.summarize(PLACES, at).closed[0]).map((x) => `${x.title} ${x.text}`); };

// A January weeknight at 12:30 a.m.: the numbers that answer, the bus has gone, and the first door to open.
let p = plan("2027-01-14T00:30");
assert.ok(p[0].startsWith("In danger? Call 911.") && p[1].startsWith("Call 211"));
assert.ok(p[2].includes("The last bus to Edmonton left at 11:15 p.m. Call the shelter or 211"));
assert.equal(p.at(-1), "First to open: Millennium Place. Opens today at 5 a.m. (in 4 h 30 min).");

// Sunday evening: it points at a bus only while one is left.
assert.ok(plan("2027-01-17T19:00")[2].includes("Last bus to Edmonton: 7:15 p.m., in 15 minutes. No fare?"));
assert.ok(plan("2027-01-17T22:00")[2].includes("The last bus to Edmonton left at 7:15 p.m. Call the shelter or 211"));

// On a holiday it never promises a bus, at any hour. No county bus runs on Christmas Day.
for (const when of ["2026-12-25T13:00", "2026-12-25T21:00", "2027-01-01T21:00", "2027-03-26T22:30"]) {
  p = plan(when);
  assert.ok(p[2].includes("Call 211 before you count on one.") && !/\d p\.m\./.test(p[2]), when);
}
console.log("tonight: all checks passed");
