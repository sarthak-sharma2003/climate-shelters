// Self-check for the MCP server: run `node mcp/test.mjs`. It talks to the server the way an assistant would.
import assert from "node:assert/strict";
import server from "./worker.mjs";
import places from "../places.js";
import F from "../finder.js";

// The live site, pretended: tests must not depend on the network. `site` is what it answers; null means it is down.
let site = null;
globalThis.fetch = async (url) => {
  const file = String(url).split("/").pop();
  if (!site || !(file in site)) throw new Error("no network in tests");
  return Response.json(site[file]);
};
let n = 0;
const call = async (method, params) => {
  const res = await server.fetch(new Request("https://example.test/mcp", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: ++n, method, params }) }));
  return (await res.json()).result;
};
const text = async (name, args) => (await call("tools/call", { name, arguments: args })).content[0].text;

// Handshake and tool list.
const init = await call("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "0" } });
assert.equal(init.protocolVersion, "2025-06-18");
assert.ok(init.capabilities.tools);
assert.deepEqual((await call("tools/list")).tools.map((t) => t.name), ["find_shelter", "overnight_shelters", "current_conditions"]);
// A notification gets no body.
assert.equal((await server.fetch(new Request("https://example.test/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) }))).status, 202);

// "I'm cold in Ardrossan" on a weekday afternoon: the same first answer as the page gives.
const when = "2026-11-18T14:00";
const ardrossan = places.AREAS.find((a) => a.name === "Ardrossan");
const page = F.summarize(F.pool(places.PLACES, "cold").list, F.momentFromLocal(when), ardrossan);
const cold = await text("find_shelter", { place: "Ardrossan", need: "cold", when });
assert.ok(cold.includes(`1. ${page.open[0].place.name}.`), cold);
assert.ok(cold.includes("Open until 10 p.m.") && cold.includes("780-400-2084") && cold.includes("call before going"));

// Thursday 11:30 p.m.: nothing open, and it says so instead of inventing a place.
const late = await text("find_shelter", { place: "Sherwood Park", when: "2026-11-19T23:30" });
assert.ok(late.includes("Nothing on the list is open") && late.includes("First to open") && late.includes("780-416-3300"), late);

// Heat: the county names cooling places, so heat is answered from those. Smoke is not confirmed anywhere, and must say so.
const heat = await text("find_shelter", { place: "Ardrossan", need: "heat", when });
assert.ok(heat.includes("1. Ardrossan Recreation Complex.") && !heat.includes("No building is confirmed"), heat);
assert.ok((await text("find_shelter", { place: "Ardrossan", need: "smoke", when })).includes("No building is confirmed as a shelter from wildfire smoke yet"));

// 9:50 p.m. in Josephburg: Ardrossan closes at 10, so the first answer is a place they can still reach.
const tight = await text("find_shelter", { place: "Josephburg", when: "2027-01-13T21:50" });
assert.ok(tight.includes("1. Bethel Transit Terminal.") && tight.includes("Ardrossan Recreation Complex") && tight.includes("You would not get there before it closes."), tight);
// 10:40 p.m.: one building is open, out of reach. Say that, then what to do.
const none = await text("find_shelter", { place: "Josephburg", when: "2027-01-13T22:40" });
assert.ok(none.includes("none that the person would reach") && none.includes("1. In danger? Call 911."), none);
// A power outage: generator buildings only, with the caution, the line to call, and no claim that they open.
const power = await text("find_shelter", { place: "Sherwood Park", need: "power", when });
assert.ok(power.includes("has not said they open in an outage") && power.includes("780-310-9473") && !power.includes("Emerald Hills"), power);

// The live site wins over the copy published with the server: changed hours and a "call first" mark arrive with no redeploy.
const changedPlaces = places.PLACES.map((p) => (p.id === "ardrossan" ? { ...p, hours: Array(7).fill(["05:00", "23:00"]) } : p));
site = { "data.json": { PLACES: changedPlaces }, "county-status.json": { changed: { ardrossan: "2027-01-12" } } };
const fresh = await text("find_shelter", { place: "Ardrossan", when: "2027-01-13T14:00" });
assert.ok(fresh.includes("Open until 11 p.m.") && fresh.includes("The county changed its page for this place on 12 January"), fresh);
site = null;

// Every tool is marked as read-only and has a title, which both app directories ask for.
for (const t of (await call("tools/list")).tools) assert.ok(t.title && t.annotations.readOnlyHint === true && t.annotations.destructiveHint === false, t.name);

// Overnight: the pet filter leaves one shelter.
const pets = await text("overnight_shelters", { who: "pets" });
assert.ok(pets.includes("CarePoint Wellness Centre") && !pets.includes("Herb Jamison"));

console.log("mcp: all checks passed");
