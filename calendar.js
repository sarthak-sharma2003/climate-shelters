// Holidays and bus times: the two things that change by date. No DOM in here.
(function (root) {
  // On these dates a place with no listed exception is shown as "call first", never as open.
  // ponytail: hand-listed for winter 2026-27 only. Extend each season, or switch to a holiday feed.
  // Dec 24 and Dec 31 are not statutory, but every county page that lists holiday hours changes them.
  const HOLIDAYS = ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-31", "2027-01-01", "2027-02-15", "2027-03-26"];

  // Last and first county bus from Bethel Transit Terminal into Edmonton, by day of the week (index 0 = Sunday).
  // Worked out from Strathcona County Transit's own schedule feed (the regional GTFS file the county's open data
  // page links to), version 261023, valid 23 Oct to 12 Dec 2026: the last trip of the day that leaves Bethel or
  // Ordze and then stops in Edmonton. The county's cold-weather card says 11:15 p.m. for every day; Sunday is 7:15 p.m.
  // ponytail: copied in by hand from one feed version. Redo it when the schedule changes (each season), or read the feed
  // automatically. Holiday service is not in here: the page tells people it differs.
  const LAST_BUS = [19 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15];
  const FIRST_BUS = [8 * 60 + 15, 5 * 60 + 40, 5 * 60 + 40, 5 * 60 + 40, 5 * 60 + 40, 5 * 60 + 40, 7 * 60 + 15];

  const api = { HOLIDAYS, LAST_BUS, FIRST_BUS };
  root.Calendar = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
