// The first phone screen shows open buildings right away. Before this, a visitor who had not shared a location saw no
// building at all until they scrolled past the map. On a wide screen the list is already next to the map, so it stays hidden.
if (typeof App !== "undefined") App.use({
  css: `.quick { margin-top: .9rem; background: var(--page); color: var(--ink); border-radius: 4px; border-left: 8px solid var(--open); padding: .8rem 1rem .5rem; }
    .quick h2 { font-size: 1.125rem; }
    .quick li { border-top: 1px solid var(--rule); }
    .quick li:first-child { margin-top: .5rem; }
    .quick li button { display: flex; justify-content: space-between; gap: 1rem; align-items: center; width: 100%; min-height: 2.9rem; padding: .35rem 0; background: none; border: 0; text-align: left; cursor: pointer; line-height: 1.3; }
    .quick li strong { color: var(--head); }
    .quick li span { color: var(--open-text); font-size: .9375rem; text-align: right; white-space: nowrap; }
    .head .quick :focus-visible { outline-color: var(--teal-dark); }
    @media (min-width: 60rem) { .quick { display: none; } }`,
  noLocation(open, pool, { esc, need }) {
    const until = (x) => (x.minutesLeft <= 45 ? `closes in ${x.minutesLeft} min` : `until ${Finder.fmtTime(x.closes)}`);
    const rows = open.slice(0, 3).map((x) => `<li><button type="button" data-show="${x.place.id}"><strong>${esc(x.place.name)}</strong><span>${until(x)}</span></button></li>`).join("");
    const caution = pool.card || (pool.confirmed ? "" : `No building is confirmed for ${NEED[need].long} yet. Call first.`);
    const more = open.length - 3;
    return `<div class="quick"><h2>${open.length} open now</h2>${caution ? `<p class="sign-line">${esc(caution)}</p>` : ""}<ul>${rows}` +
      (more > 0 ? `<li><button type="button" data-goto="day"><span style="color:var(--link)">See ${more} more</span></button></li>` : "") + `</ul></div>`;
  },
});
