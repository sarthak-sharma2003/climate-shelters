// The plain pages must work for a reader that never runs JavaScript, which is most AI crawlers.
const assert = require("node:assert/strict");
const SETTINGS = require("./settings.js");
const { PLACES } = require("./places.js");
const { files } = require("./build.js");
const built = files();
const text = (h) => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/\s+/g, " ");

for (const [path, need] of [["cold", "cold"], ["heat", "heat"], ["smoke", "smoke"], ["power-outage", "power"], ["overnight", null]]) {
  const page = built[path + "/index.html"], words = text(page), data = JSON.parse(page.match(/ld\+json">([\s\S]*?)<\/script>/)[1])["@graph"];
  const listed = data[1].itemListElement.map((x) => x.item.name);
  assert.ok(listed.length && listed.every((n) => words.includes(n)), path); // the markup lists nothing the page does not show
  assert.ok(words.includes("Sherwood Park") && words.includes("211") && words.includes("not run by Strathcona County"), path);
  assert.ok(page.includes(need ? `href="../?need=${need}"` : 'href="../"'), path);
  assert.ok(!/undefined|NaN|null/.test(words), path);
  assert.ok(!/\.\./.test(words), path); // "5 p.m.." reads as careless
  assert.ok(built["sitemap.xml"].includes(`${SETTINGS.site}${path}/<`), path);
}
// Every day place is on the cold page with its phone number, and the front page lists them all without JavaScript.
const cold = text(built["cold/index.html"]), front = built["index.html"].match(/<noscript>[\s\S]*?<\/noscript>/)[0];
for (const p of PLACES.filter((x) => x.kind === "day")) assert.ok(cold.includes(p.name) && cold.includes(p.phone) && front.includes(p.name), p.id);
// Nothing claims more than the county confirmed.
assert.ok(text(built["smoke/index.html"]).includes("is confirmed as a cleaner-air space for wildfire smoke yet"));
assert.ok(text(built["power-outage/index.html"]).includes("has not said that they open during an outage"));
// One switch controls whether search engines may list any of it.
for (const p of ["index.html", "cold/index.html"]) assert.equal(built[p].includes("noindex"), !SETTINGS.searchable, p);
console.log("build-pages: all checks passed");
