// The site's address, and an on/off switch for every extra on the page.
//
// To switch a feature off: change its `on` to false. Nothing else depends on it.
// To remove one for good: delete its line here, and its file if it has one.
// The core (the list, hours, map, search and need buttons) always runs, with or without any of these.
(function (root) {
  const SETTINGS = {
    site: "https://sarthak-sharma2003.github.io/climate-shelters/", // change this once, then run `node build.js`
    searchable: true, // false asks Google, ChatGPT, Claude and the rest to stay away again
    features: {
      makeIt: { on: true, file: "features/make-it.js" }, // "Will I make it before it closes?"
      tonight: { on: true, file: "features/tonight.js" }, // what to do when nothing is open
      outage: { on: true, file: "features/outage.js" },   // power outage: buildings with a generator first
      firstScreen: { on: true, file: "features/first-screen.js" }, // open buildings before the map on a phone
      printList: { on: true, file: "features/print-list.js" }, // "Print my list" for one address, with the QR code
      qrVisit: { on: true, file: "features/qr-visit.js" },     // scanning the QR code also saves the map on the phone
      countyChanged: { on: true, file: "features/county-changed.js" }, // "call first" when the nightly check finds a change
      plainPages: { on: true }, // /cold/, /heat/ and the rest, which search engines and AI can read (build-pages.js)
      conditions: { on: true }, // weather, air quality and alerts strip
      savedMap: { on: true },   // "Save map for offline"
      send: { on: true },       // send a shelter's details to a phone
      connectAI: { on: true },  // the "Connect your AI" box
      staffPage: { on: true },  // link to the coverage page for county staff
    },
  };
  root.SETTINGS = SETTINGS;
  if (typeof module !== "undefined") module.exports = SETTINGS;
})(typeof window !== "undefined" ? window : globalThis);
