// Plays out what happens when the county edits a page, with a pretend county site and a pretend GitHub.
const assert = require("node:assert/strict"), test = require("node:test");
const { hoursLines, joined, diff, run, WATCH } = require("./check-county.js");
const { PLACES } = require("./places.js");
const { line } = require("./features/county-changed.js");

const page = (hours) => `<header><h2>Hours</h2>menu</header><h1>Millennium Place</h1><p>Welcome</p><h2>Hours of operation</h2><p>${hours}</p><p>Last updated: today</p><h2>Rates</h2><p>$9</p>`;
const OLD = "Mon&nbsp;&ndash; Fri: 5 a.m. - 10:30 p.m.<br>Sat: 6 a.m. - 9 p.m.", NEW = OLD.replace("10:30", "9");
const place = PLACES.find((p) => p.id === "millennium");
const item = { id: "millennium", name: "Millennium Place", url: "https://county.test/", section: /hours[^>]*$/i, place };

// A little world that remembers issues and saved files between nights.
function world() {
  const w = { issues: [], snapshot: {}, status: {}, day: 0, answer: () => ({ status: 200, body: page(OLD) }) };
  const mark = (t) => t.body.match(/county-check:([\w-]+):(\w+)/);
  const github = {
    list: async () => [...w.issues].reverse(),
    open: async (t) => w.issues.push({ number: w.issues.length + 1, state: "open", id: mark(t)[1], hash: mark(t)[2], ...t }),
    update: async (i, t) => Object.assign(i, t, { hash: mark(t)[2] }),
    close: async (i) => Object.assign(i, { state: "closed", hash: "undone" }),
  };
  w.night = async (hours, days = 1) => {
    if (hours) w.answer = () => ({ status: 200, body: page(hours) });
    w.day += days;
    const today = new Date(Date.UTC(2027, 0, w.day)).toISOString().slice(0, 10);
    const r = await run({ items: [item], snapshot: w.snapshot, status: w.status, today, repo: "o/r", github, get: async () => { const a = w.answer(); if (!a) throw new Error("timeout"); return { status: a.status, ok: a.status === 200, text: async () => a.body }; } });
    Object.assign(w, { snapshot: r.snapshot, status: r.status, last: r });
    return r;
  };
  w.flagged = () => !!w.status.changed.millennium;
  return w;
}

test("reads only the hours section, and ignores the menu and the date stamp", () => {
  assert.deepEqual(hoursLines(page(OLD), item.section), ["Mon - Fri: 5 a.m. - 10:30 p.m.", "Sat: 6 a.m. - 9 p.m."]);
  assert.deepEqual(diff(["a", "CLOSED", "CLOSED"], ["a", "CLOSED", "b"]), { gone: ["CLOSED"], added: ["b"] });
});

test("the county's footer is not news, and a time is shown with its day", () => {
  assert.deepEqual(hoursLines(`<h1>x</h1><h2>Hours</h2><p>9 a.m.</p>Page ID: 1<p>Copyright 2026</p>`, item.section), ["9 a.m."]);
  assert.deepEqual(joined(["Saturday", "8 a.m. to 6 p.m.", "Facility map", "December 24, 25", "CLOSED", "Mon - Fri: 5 a.m. to 9 p.m."]),
    ["Saturday", "Saturday: 8 a.m. to 6 p.m.", "Facility map", "December 24, 25", "December 24, 25: CLOSED", "Mon - Fri: 5 a.m. to 9 p.m."]);
});

test("the library's line about today is left out, so it does not send an email every night", () => {
  const { keep } = WATCH.find((i) => i.id === "library");
  const page = ["Today: Christmas and Boxing Day", "Closed until 9:30am Monday", "Open until 9:00pm", "Monday", "9:30AM - 9:00PM", "Sunday", "Closed"];
  assert.deepEqual(page.filter((l) => keep.test(l)), ["Monday", "9:30AM - 9:00PM", "Sunday", "Closed"]);
});

test("words that are not hours still get an issue, but it says so and nobody is told to call first", async () => {
  const w = world();
  await w.night(OLD + "<br>Two dressing rooms"); await w.night(OLD + "<br>Four dressing rooms");
  assert.match(w.issues[0].title, /^Millennium Place: .*hours look the same/);
  assert.ok(!w.flagged());
});

test("one change makes one issue that names the building, and the page says call first until it is closed", async () => {
  const w = world();
  await w.night(); await w.night();
  assert.equal(w.issues.length, 0);
  await w.night(NEW); await w.night(); await w.night();
  assert.equal(w.issues.length, 1);
  assert.equal(w.issues[0].title, "Millennium Place: the county changed the hours");
  assert.match(w.issues[0].body, /now says\*\*\n```\nMon - Fri: 5 a\.m\. - 9 p\.m\.\n```/);
  assert.match(w.issues[0].body, /used to say\*\*\n```\nMon - Fri: 5 a\.m\. - 10:30 p\.m\.\n```/);
  assert.ok(w.flagged());
  w.issues[0].state = "closed"; // a person dealt with it
  await w.night(); await w.night();
  assert.ok(w.issues.length === 1 && !w.flagged());
});

test("hours that change back are reported again, not mistaken for the old closed issue", async () => {
  const w = world();
  await w.night(OLD); await w.night(NEW); w.issues[0].state = "closed"; await w.night();
  await w.night(OLD); assert.equal(w.issues.length, 2); w.issues[1].state = "closed"; await w.night();
  await w.night(NEW); assert.equal(w.issues.length, 3);
});

test("a change that is undone closes its own issue, and the same change later opens a new one", async () => {
  const w = world();
  await w.night(OLD); await w.night(NEW); await w.night(OLD);
  assert.ok(w.issues[0].state === "closed" && !w.flagged());
  await w.night(NEW);
  assert.ok(w.issues.length === 2 && w.flagged());
});

test("a page that is gone is reported, and one that is silent is reported after two weeks", async () => {
  const w = world();
  await w.night(OLD);
  w.answer = () => ({ status: 404 }); await w.night();
  assert.match(w.issues[0].title, /gone/);
  assert.ok(w.snapshot.millennium.length); // what it used to say is kept
  const q = world();
  await q.night(OLD); q.answer = () => null;
  const r = await q.night();
  assert.ok(r.noAnswer === 1 && q.issues.length === 0 && !q.flagged()); // one bad night is not news
  await q.night(null, 14);
  assert.match(q.issues[0].title, /stopped answering/);
});

test("a quiet night saves nothing, so there is no commit every day", async () => {
  const w = world();
  await w.night(OLD); const before = JSON.stringify(w.status); await w.night();
  assert.equal(JSON.stringify(w.status), before);
});

test("every building with a county page is watched, and the page line names the date", () => {
  for (const p of PLACES.filter((x) => x.kind === "day" && x.source.url)) assert.ok(WATCH.some((i) => i.id === p.id), p.id);
  assert.equal(line({}, "millennium", String), undefined);
  assert.match(line({ millennium: "5 January" }, "millennium", String), /5 January.*call first/);
});
