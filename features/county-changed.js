// "Hours may have changed": when the nightly check finds that the county edited a building's page, and nobody has dealt
// with it yet, that building asks people to call first. The nightly check writes county-status.json (check-county.js).
(function (root) {
  const line = (changed, id, fmt) => (changed[id] ? `The county changed its page for this place on ${fmt(changed[id])}. These hours may be out of date, so call first.` : undefined);

  if (typeof App !== "undefined") {
    let changed = {};
    App.use({ flag: (place) => line(changed, place.id, Finder.fmtDate) });
    fetch("county-status.json").then((r) => r.json()).then((s) => { changed = s.changed || {}; if (Object.keys(changed).length) App.now().render(); })
      .catch(() => {}); // no file or no signal: the page works as before
  }
  const api = { line };
  root.CountyChanged = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
