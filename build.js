// Builds every generated file from places.js, calendar.js and settings.js.
//   node build.js           write them
//   node build.js --check   change nothing, and fail if one is out of date
// GitHub runs this on every push (.github/workflows/check.yml), so editing places.js on github.com is enough.
const fs = require("node:fs"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = __dirname;
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");

// The scripts a page loads carry ?v=<fingerprint of all of them>. It changes when any script changes, so a browser can
// never pair a page with an older saved copy of a script (that left the lists empty on 2026-11-15).
function version() {
  const features = fs.existsSync(path.join(ROOT, "features")) ? fs.readdirSync(path.join(ROOT, "features")).filter((f) => f.endsWith(".js") && !f.endsWith(".test.js")).sort().map((f) => "features/" + f) : [];
  const files = ["settings.js", "places.js", "boundary.js", "calendar.js", "finder.js", "coverage-data.js", ...features];
  return crypto.createHash("sha256").update(files.map(read).join("\n")).digest("hex").slice(0, 8);
}
const stamp = (file) => ({ [file]: read(file).replace(/\?v=\w+/g, "?v=" + version()) });

// A QR code as a plain SVG. Level Q still scans with a quarter of it dirty or torn, which suits a poster.
function qr(text) {
  const code = require("./tools/qrcode-generator.js")(0, "Q");
  code.addData(text);
  code.make();
  const n = code.getModuleCount(), dots = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (code.isDark(y, x)) dots.push(`M${x + 4} ${y + 4}h1v1h-1z`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="${dots.join("")}"/></svg>\n`;
}

// Every generated file, as { path: contents }, or null when it should not exist. A new generator adds one line here.
const files = () => ({
  "qr.svg": qr(require("./settings.js").site + "?qr"), // the one QR code, for posters and printed lists. ?qr saves the map too
  "data.json": JSON.stringify({ PLACES: require("./places.js").PLACES }) + "\n", // what the AI connector reads, so changed hours reach it with no redeploy
  "shelters.json": require("./build-feed.js").json(),
  "index.html": require("./build-pages.js").frontPage(stamp("index.html")["index.html"]),
  ...require("./build-pages.js").files(),
  ...stamp("coverage.html"),
  ...stamp("poster.html"),
});

if (require.main === module) {
  const check = process.argv.includes("--check"), stale = [];
  for (const [file, text] of Object.entries(files())) {
    const at = path.join(ROOT, file);
    const now = fs.existsSync(at) ? fs.readFileSync(at, "utf8") : null;
    if (now === text) continue;
    stale.push(file);
    if (check) continue;
    if (text === null) fs.rmSync(at); // a page whose feature was switched off
    else { fs.mkdirSync(path.dirname(at), { recursive: true }); fs.writeFileSync(at, text); }
  }
  console.log(stale.length ? `${check ? "out of date" : "wrote"}: ${stale.join(", ")}` : "everything is up to date");
  if (check && stale.length) process.exit(1);
}
module.exports = { files };
