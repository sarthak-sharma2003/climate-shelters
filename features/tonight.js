// The plan for when nothing is open: who answers right now, whether a bus still runs, and what opens first.
// The page used to stop at "Nothing is open right now", which is when people need it most.
(function (root) {
  const F = root.Finder || require("../finder.js"), { HOLIDAYS } = root.Calendar || require("../calendar.js");

  const end = (t) => t.replace(/\.$/, "") + "."; // times end in "p.m.", so never add a second period

  const span = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h` + (min % 60 ? ` ${min % 60} min` : ""));

  // How long until a place opens, as "in 4 h 20 min", or "" when it is more than a day away.
  function until(opens, at) {
    const min = opens.dayOffset * 1440 + opens.minutes - at.minutes;
    return min <= 1440 ? ` (in ${span(min)})` : "";
  }

  // The steps in the order to try them: [{ title, text, tel, go }]. soonest: the next place to open, if any.
  function steps(at, soonest, need = "cold") {
    // On a holiday the usual bus times may be wrong, and on some no bus runs at all. So the plan never names a time then:
    // this is what someone reads late at night, when a bus that does not come is dangerous.
    const bus = HOLIDAYS.includes(at.ymd) ? "Buses are different on holidays, and on some no bus runs. Call 211 before you count on one."
      : end(F.busLine(at)) + (F.lastBus(at).gone ? " Call the shelter or 211 about getting there." : " No fare? You will not be left outside.");
    return [
      { title: "In danger? Call 911.", text: need === "cold" ? "Do the same if someone is confused, very sleepy or has stopped shivering." : "Do the same if someone is confused, faint or struggling to breathe.", tel: "911" },
      { title: "Call 211, any hour.", text: "They help find a place to stay.", tel: "211" },
      { title: "Overnight shelters are in Edmonton.", go: "night", text: bus },
      { title: "At a transit terminal? Use the help phone.", text: "It is for urgent need, and someone answers 24 hours a day." },
      ...(soonest ? [{ title: `First to open: ${soonest.place.name}.`, text: end(F.fmtOpens(soonest.opens) + until(soonest.opens, at)), place: soonest.place }] : []),
    ];
  }

  if (typeof App !== "undefined") App.use({
    css: `.plan { list-style: none; counter-reset: s; margin-top: .6rem; padding: 0; }
      .plan li { counter-increment: s; display: grid; grid-template-columns: 1.6rem minmax(0, 1fr) auto; gap: .1rem .5rem; align-items: center; padding: .6rem 0; border-top: 1px solid var(--rule); line-height: 1.4; }
      .plan li::before { content: counter(s); align-self: start; color: var(--slate); font-weight: 700; }
      .plan strong { display: block; color: var(--head); }
      .plan .btn { min-height: 2.75rem; padding: .3rem .9rem; }`,
    nothingOpen(soonest, open, { at, need, esc, telUrl, dirUrl }) {
      const button = (x) => x.tel ? `<a class="btn" href="${telUrl(x.tel)}">Call</a>`
        : x.go ? `<button type="button" class="btn ghost" data-goto="${x.go}">See them</button>`
        : x.place ? `<a class="btn ghost" href="${dirUrl(x.place)}" target="_blank" rel="noopener">Directions</a>` : "<span></span>";
      return `<div class="sign dark"><p class="sign-name">${open.length ? "Nothing open that you can reach in time" : "Nothing is open right now"}</p>` +
        `<ol class="plan">${steps(at, soonest, need).map((x) => `<li><p><strong>${esc(x.title)}</strong>${esc(x.text)}</p>${button(x)}</li>`).join("")}</ol></div>`;
    },
  });
  const api = { steps };
  root.Tonight = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
