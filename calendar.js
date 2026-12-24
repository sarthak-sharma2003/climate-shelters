// Holidays and bus times: the two things that change by date. No DOM in here.
//
// HOLIDAYS comes from the county's own table for 2026 and 2027, which uses the same rule both years:
// strathcona.ca/transportation-roads/transportation/schedules-routes/holiday-services/ (checked 2026-12-24).
// Each rule works for any year, so nothing here has to be extended each season.
//   bus: "none" = no county buses, "saturday" = buses to Edmonton run on the Saturday schedule, "regular" = a normal day.
// On any of these dates a building with no listed exception is shown as "call first", never as open.
(function (root) {
  const pad = (n) => String(n).padStart(2, "0");
  const ymdOf = (d) => d.toISOString().slice(0, 10);
  const fixed = (month, day) => (y) => `${y}-${pad(month)}-${pad(day)}`;
  // The nth Monday of a month (n = 1 is the first one).
  const monday = (month, n) => (y) => fixed(month, 1 + ((8 - new Date(Date.UTC(y, month - 1, 1)).getUTCDay()) % 7) + (n - 1) * 7)(y);
  // Easter Sunday (the standard Gregorian calculation), moved by `shift` days.
  const easter = (shift) => (y) => {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 19 * l) / 433);
    const month = Math.floor((h + l - 7 * m + 90) / 25), day = (h + l - 7 * m + 33 * month + 19) % 32;
    return ymdOf(new Date(Date.UTC(y, month - 1, day + shift)));
  };
  // Victoria Day: the last Monday before 25 May.
  const victoria = (y) => { const d = new Date(Date.UTC(y, 4, 24)); d.setUTCDate(24 - ((d.getUTCDay() + 6) % 7)); return ymdOf(d); };

  const HOLIDAYS = [
    { name: "New Year's Day", on: fixed(1, 1), bus: "none" },
    { name: "Family Day", on: monday(2, 3), bus: "saturday" },
    { name: "Good Friday", on: easter(-2), bus: "none" },
    { name: "Easter Sunday", on: easter(0), bus: "none" },
    { name: "Victoria Day", on: victoria, bus: "saturday" },
    { name: "Canada Day", on: fixed(7, 1), bus: "saturday" },
    { name: "Heritage Day", on: monday(8, 1), bus: "saturday" },
    { name: "Labour Day", on: monday(9, 1), bus: "saturday" },
    { name: "Truth and Reconciliation Day", on: fixed(9, 30), bus: "regular" },
    { name: "Thanksgiving", on: monday(10, 2), bus: "saturday" },
    { name: "Remembrance Day", on: fixed(11, 11), bus: "saturday" },
    { name: "Christmas Eve", on: fixed(12, 24), bus: "regular" },
    { name: "Christmas Day", on: fixed(12, 25), bus: "none" },
    { name: "Boxing Day", on: fixed(12, 26), bus: "saturday" },
    { name: "New Year's Eve", on: fixed(12, 31), bus: "regular" },
  ];
  const holidayOn = (ymd) => HOLIDAYS.find((h) => h.on(+ymd.slice(0, 4)) === ymd) || null;
  const holidayDates = (year) => HOLIDAYS.map((h) => h.on(year));

  // Last and first county bus from Bethel Transit Terminal into Edmonton, by day of the week (index 0 = Sunday).
  // Worked out from Strathcona County Transit's own schedule feed (the regional GTFS file the county's open data
  // page links to), version 261023, valid 23 Oct to 12 Dec 2026: the last trip of the day that leaves Bethel or
  // Ordze and then stops in Edmonton. The county's cold-weather card says 11:15 p.m. for every day; Sunday is 7:15 p.m.
  // ponytail: copied in by hand from one feed version. Redo it when the schedule changes (each season), or read the feed
  // automatically.
  const LAST_BUS = [19 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15, 23 * 60 + 15];
  const FIRST_BUS = [8 * 60 + 15, 5 * 60 + 40, 5 * 60 + 40, 5 * 60 + 40, 5 * 60 + 40, 5 * 60 + 40, 7 * 60 + 15];

  const api = { HOLIDAYS, holidayOn, holidayDates, LAST_BUS, FIRST_BUS };
  root.Calendar = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
