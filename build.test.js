// Proves "adding a building is one edit": a new entry in PLACES reaches the feed with nothing else changed.
const assert = require("node:assert/strict");
const F = require("./finder.js"), SETTINGS = require("./settings.js");
const { PLACES } = require("./places.js");
const { files } = require("./build.js");

const NEW = { id: "test-hall", kind: "day", name: "Test Hall", area: "Ardrossan", address: "1 Test Road, Ardrossan", good: ["cold"], lat: 53.55, lng: -113.14,
  hours: Array(7).fill(["09:00", "17:00"]), source: { label: "Test" } };
PLACES.push(NEW);
const feed = JSON.parse(files()["shelters.json"]);
assert.deepEqual(feed.day_shelters.find((p) => p.name === "Test Hall").usual_hours, ["Mon to Sun: 9 a.m. to 5 p.m."]);
assert.equal(F.summarize(PLACES, F.momentFromLocal("2026-11-18T14:00"), NEW).open[0].place.id, "test-hall");
PLACES.pop();

// Every script link carries the same version, so a page and its scripts always match.
for (const page of ["index.html", "coverage.html"]) assert.equal(new Set(files()[page].match(/\?v=\w+/g)).size, 1, page);

// Every feature with a file points at one that exists.
for (const [name, f] of Object.entries(SETTINGS.features)) if (f.file) assert.ok(require("node:fs").existsSync(__dirname + "/" + f.file), name);
console.log("build: all checks passed");
