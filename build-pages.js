// Makes the plain pages that search engines and AI assistants can read: /cold/, /heat/, /smoke/, /power-outage/ and
// /overnight/, plus sitemap.xml and the no-JavaScript list inside index.html. `node build.js` writes them.
//
// Why they exist: most AI crawlers do not run JavaScript, and the finder's list only appears when JavaScript runs.
// These pages say the same thing in plain HTML, in the words people type, and send them to the finder for "open now".
// They never say what is open right now, because a saved page cannot know that.
const F = require("./finder.js");
const { PLACES, CHECKED, AREAS } = require("./places.js");
const SETTINGS = require("./settings.js");
const Outage = require("./features/outage.js");

const SITE = SETTINGS.site;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const longDate = (ymd) => `${F.fmtDate(ymd)} ${ymd.slice(0, 4)}`;
const where = (p) => (p.area && !p.address.includes(p.area) ? `${p.address}, ${p.area}` : p.address);
const end = (t) => t.replace(/\.$/, "") + "."; // times end in "p.m.", so never add a second period
const list = (words) => (words.length < 2 ? words.join("") : words.slice(0, -1).join(", ") + " and " + words.at(-1));
const day = PLACES.filter((p) => p.kind === "day"), night = PLACES.filter((p) => p.kind === "overnight");
const robots = () => `<meta name="robots" content="${SETTINGS.searchable ? "index, follow, max-snippet:-1" : "noindex, nofollow"}">`;

// ---- What each page says. Every sentence with a number in it is worked out from places.js, so it cannot go stale. ----

// The part of the night when nothing on the list is open on any day of the week, like "midnight to 5 a.m.".
function deadHours(places) {
  const grid = F.weekGrid(places), dead = Array.from({ length: 96 }, (_, q) => grid.every((d) => d[q] === 0));
  const from = dead.findIndex((x) => x), to = dead.findIndex((x, i) => i > from && !x);
  return from < 0 ? "" : `${F.fmtTime(from * 15)} to ${F.fmtTime(to * 15)}`;
}
// The places open latest on a weekday, like "Sherwood Park Arena and Sports Centre (midnight)".
const late = (places) => places.filter((p) => p.hours && p.hours[3]).sort((a, b) => b.hours[3][1].localeCompare(a.hours[3][1])).slice(0, 3)
  .map((p) => `${p.name} (${F.fmtTime(+p.hours[3][1].slice(0, 2) * 60 + +p.hours[3][1].slice(3))})`);

const COUNTY = "Strathcona County, Alberta, which includes Sherwood Park, Ardrossan, Josephburg and the rural hamlets";
const CALL = "Call before you go, because hours can change.";
const PAGES = [
  {
    path: "cold/", need: "cold", places: day, label: "Cold",
    title: "Where to warm up in Strathcona County and Sherwood Park", h1: "Where to warm up in Strathcona County",
    lead: `If you are cold in ${COUNTY}, you can go into any of these ${day.length} public buildings to warm up while they are open.`,
    faq: [
      ["Is there a warming centre in Sherwood Park?", `We know of no building kept only as a warming centre. The public buildings on this page are the places to warm up, and ${day.filter((p) => p.area === "Sherwood Park").length} of the ${day.length} are in Sherwood Park. ${CALL}`],
      ["Where can I go if I am cold at night?", `On weekdays the latest to close are ${list(late(day))}. Nothing on this list is open from ${end(deadHours(day))} For somewhere to sleep, see the overnight shelters, or call 211 at any hour.`],
      ["What if I have no money for the bus?", "Get on a county bus anyway if you need shelter. Strathcona County says you will not be left outside if you do not have the fare."],
    ],
  },
  {
    path: "heat/", need: "heat", places: F.pool(PLACES, "heat").list, label: "Heat",
    title: "Where to cool down in Strathcona County and Sherwood Park", h1: "Where to cool down in Strathcona County",
    lead: `If you are too hot in ${COUNTY}, you can cool down in any of these ${F.pool(PLACES, "heat").list.length} public buildings while they are open. Strathcona County names them as places to cool down.`,
    faq: [
      ["Is there a cooling centre in Sherwood Park?", `In hot weather, Strathcona County points people to the Community Centre, the library, Bethel Transit Terminal and the lobbies of its recreation centres. ${CALL}`],
      ["When is heat an emergency?", "Call 911 if someone is confused, has fainted or stops sweating in the heat. Move them somewhere cool while you wait."],
    ],
  },
  {
    path: "smoke/", need: "smoke", places: day, label: "Smoke",
    title: "Where to go in Strathcona County when wildfire smoke is bad", h1: "Where to go when it is smoky",
    lead: `No building in ${COUNTY}, is confirmed as a cleaner-air space for wildfire smoke yet. These ${day.length} public buildings are open to the public. Call first and ask about their air filters.`,
    faq: [
      ["Is there a clean air shelter in Sherwood Park?", "None is confirmed yet. The public buildings on this page are open to everyone, but nobody has confirmed how well their filters handle smoke, so call first."],
      ["How do I check the air quality?", "Environment Canada publishes the Air Quality Health Index every hour. At 7 or higher the risk is high, and people should cut back on time outside."],
    ],
  },
  {
    path: "power-outage/", need: "power", places: Outage.pool(PLACES).list, label: "Power outage",
    title: "Where to go in a power outage in Strathcona County and Sherwood Park", h1: "Where to go in a power outage",
    lead: `If your power is out in ${COUNTY}, these ${Outage.pool(PLACES).list.length} public buildings have a backup generator. ${Outage.pool(PLACES).confirmed ? CALL : "Strathcona County has not said that they open during an outage, so call first."}`,
    faq: [
      ["How do I report a power outage in Strathcona County?", `Do not call 911 to report an outage. For downed power lines, call Fortis Emergency Response at ${Outage.FORTIS.number}.`],
      ["How do I stay safe at home without power?", `${Outage.SAFETY} Call 911 if someone's life depends on powered medical equipment that has stopped.`],
    ],
  },
  {
    path: "overnight/", places: night, label: "Overnight",
    title: "Overnight shelters for people in Strathcona County and Sherwood Park", h1: "Overnight shelters near Strathcona County",
    lead: `Strathcona County's cold-weather card lists no overnight shelter in the county, which includes Sherwood Park. The ${night.length} on the card are in Edmonton. Call the shelter, or 211 at any hour, to check for space.`,
    faq: [
      ["How do I get to Edmonton at night?", `The last county bus from Bethel Transit Terminal leaves at ${F.busWeek()}. There are no county buses on Christmas Day, New Year's Day, Good Friday or Easter Sunday.`],
      ["Who can help right now?", "Call 211 at any hour for help finding a place to stay. If someone is in danger, call 911. If you are worried about someone outside, call the RCMP at 780-467-7741, 24 hours a day."],
    ],
  },
];

// ---- HTML and schema.org markup ----
const hoursText = (p) => {
  const lines = F.weekLines(p);
  if (!lines.length) return `<li>Call first${p.ask ? `. ${esc(p.ask)}.` : ", hours are not published"}</li>`;
  const seasons = (p.seasons || []).map((s) => {
    const span = `${F.fmtDate("2000-" + s.from)} to ${F.fmtDate("2000-" + s.to)}`;
    return s.hours ? `${span}: ${F.weekLines({ hours: s.hours }).join("; ")}` : `${span}: call first`;
  });
  return [...lines, ...seasons].map((l) => `<li>${esc(l)}</li>`).join("");
};
const holidayText = (p) => {
  const e = Object.entries(p.exceptions || {}).filter(([d, h]) => h !== "ask" && d >= CHECKED);
  const time = (s) => F.fmtTime(+s.slice(0, 2) * 60 + +s.slice(3));
  return e.length ? `<p class="hint">Holidays: ${end(e.map(([d, h]) => `${longDate(d)} ${h ? `${time(h[0])} to ${time(h[1])}` : "closed"}`).join(", "))}</p>` : "";
};
const WHO = { men: "Men only.", women: "Women only.", youth: "Youth." };

function card(p, page) {
  const offers = p.kind === "day" ? [p.good.includes("cold") && "warm up", p.good.includes("heat") && "cool down"].filter(Boolean) : [];
  return `<li><h3>${esc(p.name)}</h3><p>${esc(where(p))}${p.phone ? `. <a href="tel:${p.phone.replace(/\D/g, "")}">${p.phone}</a>` : ""}</p>` +
    (p.kind === "day" ? `<ul class="hours">${hoursText(p)}</ul>${holidayText(p)}` : "") +
    `<p class="hint">${[p.only && WHO[p.only], p.pets && "Pets allowed.", offers.length && `A place to ${list(offers)}.`, p.generator && page.need === "power" && "Has a backup generator.", p.note].filter(Boolean).map(esc).join(" ")}</p></li>`;
}

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const clock = (h) => ({ opens: h[0], closes: h[1] === "24:00" ? "00:00" : h[1] });
function schemaPlace(p) {
  const city = p.kind === "overnight" ? "Edmonton" : p.area;
  return {
    "@type": "CivicStructure", name: p.name, ...(p.phone ? { telephone: "+1-" + p.phone } : {}), isAccessibleForFree: true, publicAccess: true,
    address: { "@type": "PostalAddress", streetAddress: p.address.replace(/, (Sherwood Park|Ardrossan|Edmonton)$/, ""), addressLocality: city, addressRegion: "AB", addressCountry: "CA" },
    geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng },
    ...(p.source.url ? { url: p.source.url } : {}),
    // A place whose week changes with the season is described in the text only, so the markup never states the wrong week.
    ...(p.hours && !p.seasons ? {
      openingHoursSpecification: p.hours.flatMap((h, i) => (h ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: WEEK[i], ...clock(h) }] : [])),
      specialOpeningHoursSpecification: Object.entries(p.exceptions || {}).filter(([d, h]) => h !== "ask" && d >= CHECKED)
        .map(([d, h]) => ({ "@type": "OpeningHoursSpecification", validFrom: d, validThrough: d, ...(h ? clock(h) : { opens: "00:00", closes: "00:00" }) })),
    } : {}),
  };
}
const schema = (page) => JSON.stringify({ "@context": "https://schema.org", "@graph": [
  { "@type": "WebPage", "@id": SITE + page.path, url: SITE + page.path, name: page.title, description: page.lead, dateModified: CHECKED, inLanguage: "en-CA", about: { "@type": "AdministrativeArea", name: "Strathcona County, Alberta, Canada" } },
  { "@type": "ItemList", name: page.h1, numberOfItems: page.places.length, itemListElement: page.places.map((p, i) => ({ "@type": "ListItem", position: i + 1, item: schemaPlace(p) })) },
  { "@type": "FAQPage", mainEntity: page.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
] }).replace(/</g, "\\u003c");

// "If you are in Ardrossan": the closest places to each hamlet, because that is how people ask.
function nearby(page) {
  if (page.path === "overnight/") return "";
  const rows = AREAS.map((a) => {
    const near = page.places.map((p) => ({ p, km: F.distanceKm(a, p) })).sort((x, y) => x.km - y.km).slice(0, 2);
    return `<li><strong>${a.name}:</strong> ${near.map((x) => `${esc(x.p.name)} (${F.fmtDistance(x.km)}${x.p.hours ? "" : ", call first"})`).join(", then ")}</li>`;
  });
  return `<section><h2>Closest places by community</h2><p class="hint">Straight-line distances.</p><ul class="near">${rows.join("")}</ul></section>`;
}

const STYLE = `:root{--teal:#007797;--ink:#212529;--head:#333;--slate:#606060;--rule:#DCDCDC}*{box-sizing:border-box}body{margin:0;background:#fff;color:var(--ink);font:1rem/1.6 "Liberation Sans",FreeSans,Helvetica,Arial,sans-serif}h1,h2,h3,p,ul{margin:0}ul{padding:0;list-style:none}a{color:var(--teal);text-underline-offset:.15em}:focus-visible{outline:3px solid #044D66;outline-offset:2px}header{background:var(--teal);color:#fff;padding:1.3rem 1.1rem 1.5rem}header>*{max-width:44rem;margin-inline:auto}header p{margin-top:.6rem}h1{font-size:1.75rem;line-height:1.2}.go{display:inline-block;margin-top:1rem;background:#fff;color:var(--teal);font-weight:700;padding:.7rem 1.2rem;border-radius:4px;text-decoration:none}header :focus-visible{outline-color:#fff}main,footer{max-width:46.2rem;margin:0 auto;padding:0 1.1rem}section{margin-top:2rem}h2{color:var(--head);font-size:1.4375rem;line-height:1.3;padding-bottom:.4rem;border-bottom:1px solid var(--rule)}h3{color:var(--head);font-size:1.125rem;line-height:1.35}.places>li,.faq>div{padding:.9rem 0;border-bottom:1px solid var(--rule)}.near li{padding:.35rem 0}.hint{color:var(--slate);font-size:.9375rem}nav ul{display:flex;flex-wrap:wrap;gap:.3rem 1.1rem;margin-top:.7rem}footer{margin-top:2rem;padding-top:1rem;padding-bottom:2.5rem;color:var(--slate);font-size:.875rem}footer p+p{margin-top:.5rem}`;

function html(page) {
  const finder = page.need ? `../?need=${page.need}` : "../";
  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)}</title>
<meta name="description" content="${esc(page.lead)}">
${robots()}
<link rel="canonical" href="${SITE}${page.path}">
<meta property="og:title" content="${esc(page.title)}">
<meta property="og:description" content="${esc(page.lead)}">
<meta property="og:url" content="${SITE}${page.path}">
<link rel="icon" href="../icon.svg" type="image/svg+xml">
<style>${STYLE}</style>
<script type="application/ld+json">${schema(page)}</script>
</head>
<body>
<!-- Made by build-pages.js. Do not edit by hand. -->
<header>
  <h1>${esc(page.h1)}</h1>
  <p>${esc(page.lead)}</p>
  <a class="go" href="${finder}">${page.need ? "See what is open now, closest to you" : "Open the shelter finder"}</a>
  <p>In danger? Call <a href="tel:911" style="color:#fff">911</a>. Need help finding a place? Call <a href="tel:211" style="color:#fff">211</a>, any hour.</p>
</header>
<main>
  <section>
    <h2>${page.need ? "Places and usual hours" : "Shelters"}</h2>
    ${page.need ? `<p class="hint">Hours checked ${longDate(CHECKED)}. Holidays are different, so call first.</p>` : ""}
    <ul class="places">${page.places.map((p) => card(p, page)).join("\n")}</ul>
  </section>
  ${nearby(page)}
  <section class="faq">
    <h2>Common questions</h2>
    ${page.faq.map(([q, a]) => `<div><h3>${esc(q)}</h3><p>${esc(a)}</p></div>`).join("\n    ")}
  </section>
</main>
<footer>
  <nav aria-label="Other lists"><ul>${links("../", page.path)}</ul></nav>
  <p>A student project at the University of Alberta, Augustana. It is not run by Strathcona County. Places and hours come from Strathcona County and the Strathcona County Library.</p>
</footer>
</body>
</html>
`;
}
const links = (base, here) => PAGES.filter((p) => p.path !== here).map((p) => `<li><a href="${base}${p.path}">${p.label}</a></li>`).join("");

// ---- The front page, for visitors and crawlers that do not run JavaScript ----
const noscript = () => `<noscript>
  <h2>Climate shelters in Strathcona County</h2>
  <p>Public buildings to get out of the cold, heat, smoke or a power outage, with their usual hours. This page needs JavaScript to show what is open right now, so call before you go.</p>
  <ul>${day.map((p) => `<li><strong>${esc(p.name)}</strong>, ${esc(where(p))}. ${esc(end(F.weekLines(p).join("; ") || "Call first"))}${p.phone ? " " + p.phone + "." : ""}</li>`).join("\n  ")}</ul>
</noscript>`;
const LEAD = "Find a public building in Strathcona County or Sherwood Park, Alberta where you can get out of the cold, heat, wildfire smoke or a power outage, and see which are open right now.";
function frontPage(index) {
  const swap = (name, text) => { const re = new RegExp(`(<!-- ${name} -->)[\\s\\S]*?(<!-- /${name} -->)`); if (!re.test(index)) throw new Error("marker missing: " + name); index = index.replace(re, (_, a, b) => `${a}\n${text}\n${b}`); };
  const on = SETTINGS.features.plainPages.on;
  swap("built:head", `${robots()}\n<meta name="description" content="${LEAD}">\n<link rel="canonical" href="${SITE}">\n<meta property="og:title" content="Climate shelters open now in Strathcona County">\n<meta property="og:description" content="${LEAD}">\n<meta property="og:url" content="${SITE}">`);
  swap("built:noscript", noscript());
  swap("built:links", on ? `<nav aria-label="Plain lists"><p>Plain lists: ${PAGES.map((p) => `<a href="${p.path}">${p.label}</a>`).join(", ")}.</p></nav>` : "");
  return index;
}

const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...PAGES.map((p) => p.path)].map((u) => `  <url><loc>${SITE}${u}</loc><lastmod>${CHECKED}</lastmod></url>`).join("\n")}
</urlset>
`;

// { path: contents }, or null for a file that should not exist because the pages are switched off.
function files() {
  const on = SETTINGS.features.plainPages.on;
  return { ...Object.fromEntries(PAGES.map((p) => [p.path + "index.html", on ? html(p) : null])), "sitemap.xml": on ? sitemap() : null };
}
module.exports = { files, frontPage, PAGES };
