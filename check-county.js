// The nightly check: has the county changed anything on the pages our hours come from?
//   node check-county.js            compare and print, change nothing
//   node check-county.js --notify   also open a GitHub issue per change (GitHub emails the owner) and save the result
//
// It reads only the hours section of each page and compares it with county-snapshot.json, the text we last dealt with.
// When something differs, one issue names the building, says whether the hours changed, and shows the old and new lines. Closing that issue is how a
// person says "dealt with": the next run then takes the new text as normal. It never edits hours by itself.
const fs = require("node:fs"), crypto = require("node:crypto");
const F = require("./finder.js");
const { PLACES } = require("./places.js");

// Which heading the hours sit under. Most pages use one with "hours" in it. These ones need more.
const SECTION = {
  "community-centre": /> Community Centre building$/, // not the office hours above it
  "bethel": /Bethel Transit Terminal > Hours/,
  "ordze": /Ordze Transit Centre > Hours/,
  "festival-place": /Box Office/,
  "moyer": /^Moyer Recreation Centre$/, // no hours on these two pages, so watch what the page says at the top
  "olympiette": /^Strathcona Olympiette Centre$/,
};
// The library's page also says "Closed until 9:30am Monday", which changes every day. Read only its days and times.
const KEEP = { "library": /^(mon|tues|wednes|thurs|fri|satur|sun)day$|^\d.* - \d|^closed$/i };
const HOURS = /hours[^>]*$/i;
const PATIENCE = 14; // days a page may stay silent before that is worth an issue
const BASE = "https://www.strathcona.ca/";
const WATCH = [
  ...PLACES.filter((p) => p.kind === "day" && p.source.url).map((p) => ({ id: p.id, name: p.name, url: p.source.url, section: SECTION[p.id] || HOURS, keep: KEEP[p.id], place: p })),
  // Not one building's page, but our data leans on them too.
  { id: "holiday-hours", name: "Holiday hours page", url: BASE + "council-county/news/holiday-hours/", section: /Transit schedules|Finding support|Recreation|Community Centre|Library$/, file: "places.js" },
  { id: "holiday-buses", name: "Holiday bus service", url: BASE + "transportation-roads/transportation/schedules-routes/holiday-services/", section: /Holiday service schedules|^20\d\d|> 20\d\d/, file: "calendar.js" },
  { id: "heat-page", name: "Places to cool down", url: BASE + "council-county/news/heat-wave/", section: /Places to cool down/, file: "places.js" },
];

const unescape = (s) => s.replace(/&#(x?)([0-9a-f]+);/gi, (_, x, n) => String.fromCodePoint(parseInt(n, x ? 16 : 10))).replace(/&nbsp;/g, " ").replace(/&[nm]dash;/g, "-").replace(/&[lr]squo;/g, "'").replace(/&amp;/g, "&");
const clean = (s) => unescape(s.replace(/<[^>]+>/g, "")).replace(/[\s\u200b\u200e]+/g, " ").trim();

// The lines of text under the headings that match `section`. A heading is known by its path, "Bethel Transit Terminal > Hours".
// A section ends at the next heading of any level. Pages repeat some sections for phones, so an exact repeat is dropped.
function hoursLines(html, section) {
  // "Page ID" starts the county's footer. Without this cut, the copyright year changing on 1 January looked like news.
  const body = html.split(/Page ID:/)[0].replace(/<!--[\s\S]*?-->/g, "").replace(/<(script|style|nav|footer|header|noscript)\b[\s\S]*?<\/\1>/gi, " ");
  const path = [], seen = new Set(), out = [];
  for (const part of body.split(/(?=<h[1-6]\b)/i)) {
    const h = part.match(/^<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/i);
    if (!h) continue;
    path.length = +h[1] - 1;
    path[+h[1] - 1] = clean(h[2]);
    if (!section.test(path.filter(Boolean).join(" > "))) continue;
    const lines = part.slice(h[0].length).replace(/<br\s*\/?>|<\/(p|li|tr|td|th|div|dt|dd)>/gi, "\n").split("\n").map(clean).filter((l) => l && !/^last (updated|modified)/i.test(l));
    const key = lines.join("\n");
    if (key && !seen.has(key)) { seen.add(key); out.push(...lines); }
  }
  return out;
}

const TIME = /\d\s*(a|p)\.?\s?m\b|\bnoon\b|\bmidnight\b|\bclosed\b|\bopen\b|\bhours\b|\bservice\b/i;
const DAY = /\b(mon|tues?|wed(nes)?|thu(rs)?|fri|sat(ur)?|sun)(day)?s?\b|\b(jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d/i;
// The county often writes the day on one line and the time on the next. Joined up, a change reads
// "Saturday: 8 a.m. to 5 p.m." and not just "8 a.m. to 5 p.m."
function joined(lines) {
  let day = "";
  return lines.map((l) => {
    if (DAY.test(l)) { day = TIME.test(l) ? "" : l; return l; }
    if (TIME.test(l)) return day ? `${day}: ${l}` : l;
    day = "";
    return l;
  });
}
// Did the hours change, or only other words on the page?
const aboutHours = (known, now) => { const d = diff(joined(known), joined(now)); return [...d.gone, ...d.added].some((l) => TIME.test(l) || DAY.test(l)); };

const hash = (lines) => crypto.createHash("sha256").update(lines.join("\n")).digest("hex").slice(0, 10);

// Lines only in one of the two versions, keeping repeats: "CLOSED" removed once still counts when it appears twice.
function diff(before, after) {
  const minus = (a, b) => { const left = [...b]; return a.filter((l) => { const i = left.indexOf(l); if (i < 0) return true; left.splice(i, 1); return false; }); };
  return { gone: minus(before, after), added: minus(after, before) };
}

// What to do about one page. seen: { kind: "ok" | "gone" | "silent" | "no answer", lines }. known: the saved lines, if any.
// last: the newest issue for this page, as { number, state, hash }. Only the newest counts: hours that change back to
// something from last year must be reported again, even though an old closed issue once showed the same text.
function decide(seen, known, last) {
  if (seen.kind === "no answer") return { do: "nothing", why: "no answer" };
  const open = last && last.state === "open";
  if (seen.kind === "ok" && !known) return { do: "save", why: "first time" };
  if (seen.kind === "ok" && hash(seen.lines) === hash(known)) return open ? { do: "close", issue: last } : { do: "nothing", why: "same" };
  const id = seen.kind === "ok" ? hash(seen.lines) : seen.kind;
  if (last && last.hash === id) return { do: open ? "wait" : "accept", issue: last }; // closed by a person: dealt with
  return open ? { do: "update", issue: last, hash: id } : { do: "open", hash: id };
}

// The issue a person reads. repo is "owner/name".
function issueText(item, seen, known, id, repo, today) {
  const block = (lines) => "```\n" + lines.slice(0, 40).map((l) => l.replace(/`/g, "'").slice(0, 200)).join("\n") + "\n```";
  const { gone, added } = diff(joined(known || []), joined(seen.lines || []));
  const hours = seen.kind !== "ok" || aboutHours(known || [], seen.lines);
  const said = seen.kind === "silent" ? `The page has not answered for ${PATIENCE} days, so nobody is checking these hours. Open it and compare by hand.`
    : seen.kind === "gone" ? "The page is gone. Find the new one, and update `source` in places.js."
    : !seen.lines.length ? "The hours are no longer where they were on the page. Open it and have a look."
    : [added.length && `**The county now says**\n${block(added)}`, gone.length && `**It used to say**\n${block(gone)}`].filter(Boolean).join("\n\n") || "The same lines are there in a different order.";
  const dates = Object.entries((item.place || {}).exceptions || {}).filter(([d]) => d >= today).map(([d, h]) => `${d}: ${h === "ask" ? "call first" : h ? h.join(" to ") : "closed"}`);
  const ours = item.place ? `**Our page says**\n${block([...(F.weekLines(item.place, today).length ? F.weekLines(item.place, today) : ["Call first"]), ...dates])}\n\n` : "";
  const file = item.file || "places.js";
  return {
    title: `${item.name}: ${{ gone: "the county's page is gone", silent: "the page we check has stopped answering" }[seen.kind] || (hours ? "the county changed the hours" : "the county edited this page, but the hours look the same")}`,
    body: `${said}\n\n${ours}**What to do**\n1. Look at [the county's page](${item.url}).\n2. If our page is now wrong, [edit ${file}](https://github.com/${repo}/edit/main/${file}).\n3. Close this issue. That tells the nightly check you have dealt with it.\n\n${item.place && hours ? "Until then our page asks people to call this place first.\n\n" : ""}<!-- county-check:${item.id}:${id} -->`,
  };
}

async function look(item, get = fetch) {
  try {
    const res = await get(item.url, { redirect: "follow", signal: AbortSignal.timeout(20000), headers: { "User-Agent": "climate-shelter-finder-source-check" } });
    if (res.status === 404 || res.status === 410) return { kind: "gone", lines: [] };
    if (!res.ok) return { kind: "no answer" };
    return { kind: "ok", lines: hoursLines(await res.text(), item.section).filter((l) => !item.keep || item.keep.test(l)) };
  } catch (err) { return { kind: "no answer" }; }
}

// One full run. `github` is null for a dry run. Returns the new saved files and a line of log per page.
async function run({ items = WATCH, snapshot, status, today, repo, github = null, get }) {
  const seen = await Promise.all(items.map((i) => look(i, get)));
  const noAnswer = seen.filter((s) => s.kind === "no answer").length;
  const issues = github ? await github.list() : [];
  const next = { ...snapshot }, changed = {}, silent = {}, log = [];
  for (const [n, item] of items.entries()) {
    const known = snapshot[item.id], since = (status.changed || {})[item.id];
    let s = seen[n];
    if (s.kind === "no answer") {
      silent[item.id] = (status.silent || {})[item.id] || today;
      if (Date.parse(today) - Date.parse(silent[item.id]) >= PATIENCE * 86400000) s = { kind: "silent", lines: [] };
    }
    const d = decide(s, known, issues.find((i) => i.id === item.id)), text = () => issueText(item, s, known, d.hash, repo, today);
    if ((d.do === "save" || d.do === "accept") && s.kind === "ok") next[item.id] = s.lines;
    const hours = s.kind !== "ok" || aboutHours(known || [], s.lines); // only a change to the hours makes our page say "call first"
    if (item.place && ((["open", "update", "wait"].includes(d.do) && hours) || (d.why === "no answer" && since))) changed[item.id] = since || today;
    if (github) {
      if (d.do === "open") await github.open(text());
      if (d.do === "update") await github.update(d.issue, text());
      if (d.do === "close") await github.close(d.issue);
    }
    if (d.why === "first time") log.push(...s.lines.map((l) => "  " + l)); // nobody has compared these with ours yet, so show them
    log.push(`${item.name}: ${d.why || d.do}${s.kind === "ok" && !s.lines.length ? " (nothing to read where the hours should be)" : ""}`);
  }
  // The date is saved once a week, not every night. It also keeps GitHub from pausing the schedule after 60 quiet days.
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b || {});
  const news = !same(changed, status.changed) || !same(silent, status.silent) || !same(next, snapshot);
  const stale = !status.compared || Date.parse(today) - Date.parse(status.compared) >= 7 * 86400000;
  return { snapshot: next, status: news || stale ? { compared: today, changed, silent } : status, log, noAnswer, total: items.length };
}

// The few GitHub calls this needs. Only issues opened by the workflow itself count, because anyone can open one here.
function githubClient(repo, token) {
  const call = async (method, path, body) => {
    const res = await fetch(`https://api.github.com/repos/${repo}/${path}`, { method, headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" }, body: body && JSON.stringify(body) });
    if (!res.ok) throw new Error(`GitHub said ${res.status} to ${method} ${path}`);
    return res.json();
  };
  return {
    list: async () => (await call("GET", "issues?state=all&labels=county-check&per_page=100")).filter((i) => i.user.login === "github-actions[bot]").flatMap((i) => {
      const m = (i.body || "").match(/<!-- county-check:([\w-]+):(\w+) -->/);
      return m ? [{ number: i.number, state: i.state, id: m[1], hash: m[2], body: i.body }] : [];
    }),
    // Assigning the owner is what makes GitHub email them.
    open: (t) => call("POST", "issues", { ...t, labels: ["county-check"], assignees: [repo.split("/")[0]] }).catch(() => call("POST", "issues", { ...t, labels: ["county-check"] })),
    update: async (issue, t) => { await call("PATCH", `issues/${issue.number}`, t); await call("POST", `issues/${issue.number}/comments`, { body: "The county changed it again. The text above is the newest." }); },
    // The mark is changed too, so that this close is never mistaken for a person saying "dealt with".
    close: async (issue) => {
      await call("POST", `issues/${issue.number}/comments`, { body: "The county's page is back to what we already have, so there is nothing to do." });
      await call("PATCH", `issues/${issue.number}`, { state: "closed", body: issue.body.replace(/(<!-- county-check:[\w-]+:)\w+/, "$1undone") });
    },
  };
}

if (require.main === module) (async () => {
  const notify = process.argv.includes("--notify"), repo = process.env.GITHUB_REPOSITORY;
  const load = (f) => { try { return JSON.parse(fs.readFileSync(__dirname + "/" + f, "utf8")); } catch (e) { return {}; } };
  const save = (f, data) => fs.writeFileSync(__dirname + "/" + f, JSON.stringify(data, null, 1) + "\n");
  const r = await run({ snapshot: load("county-snapshot.json"), status: load("county-status.json"), today: F.momentNow().ymd, repo, github: notify ? githubClient(repo, process.env.GH_TOKEN) : null });
  console.log(r.log.join("\n"));
  if (notify || process.argv.includes("--save")) { save("county-snapshot.json", r.snapshot); save("county-status.json", r.status); }
  // Silence is not good news. The old check printed "all pages still exist" when no page had answered.
  if (r.noAnswer > r.total / 2) { console.error(`\nOnly ${r.total - r.noAnswer} of ${r.total} pages answered, so this check proved nothing.`); process.exit(1); }
  console.log(`\nCompared ${r.total - r.noAnswer} of ${r.total} pages.`);
})();
module.exports = { hoursLines, joined, diff, decide, issueText, run, WATCH };
