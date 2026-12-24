// "Print my list": one page with the shelters closest to an address, what each one offers, and the QR code.
// For people with no phone, no data or no power, and for whoever prints it for them. Printed from the data on this device.
(function (root) {
  const CLOSEST = 8; // rows on a personal list. The general list has every place.

  // What a place offers, as columns: only the ones at least one place has, so an empty column never prints.
  const OFFERS = [["Cold", (p) => p.good.includes("cold")], ["Heat", (p) => p.good.includes("heat")], ["Smoke", (p) => p.good.includes("smoke")], ["Backup generator", (p) => !!p.generator]];
  const columns = (list) => OFFERS.filter(([, has]) => list.some(has));

  // The places to print: closest first from an address, or every one of them in the usual order.
  function pick(places, loc, km) {
    const day = places.filter((p) => p.kind === "day");
    return loc ? day.map((place) => ({ place, km: km(loc, place) })).sort((a, b) => a.km - b.km).slice(0, CLOSEST) : day.map((place) => ({ place, km: null }));
  }

  if (typeof App !== "undefined") {
    const draw = ({ loc, at, esc, where }) => {
      const list = pick(PLACES, loc, Finder.distanceKm), cols = columns(list.map((x) => x.place));
      sheet.className = "sheet" + (loc ? " mine" : "");
      sheet.innerHTML = `<header><div><h1>${loc ? `Climate shelters closest to ${esc(loc.label)}` : "Climate shelters in Strathcona County"}</h1>` +
        `<p>Public buildings you can go into. <strong>Call before you go.</strong> Hours can change, and holidays are different.</p></div>` +
        `<figure><img src="qr.svg" alt=""><figcaption>Scan to see what is open now</figcaption></figure></header>` +
        `<table><thead><tr><th>Place</th>${loc ? "<th>Distance</th>" : ""}<th>Hours</th>${cols.map(([name]) => `<th class="tick">${name}</th>`).join("")}<th>Phone</th></tr></thead><tbody>` +
        list.map(({ place: p, km }) => `<tr><td><strong>${esc(p.name)}</strong><br>${esc(where(p))}</td>` +
          (loc ? `<td>${Finder.fmtDistance(km)}<br>${Finder.compass(loc, p)}</td>` : "") +
          `<td class="hrs">${Finder.weekLines(p, at.ymd).map(esc).join("<br>") || "Call first"}</td>` +
          cols.map(([, has]) => `<td class="tick">${has(p) ? "Yes" : ""}</td>`).join("") + `<td>${esc(p.phone || "")}</td></tr>`).join("") + `</tbody></table>` +
        `<p><strong>Overnight:</strong> the nearest shelters are in Edmonton. Call <strong>211</strong> at any hour for help. Last county bus: ${Finder.busWeek()}. Holidays are different.</p>` +
        `<p><strong>Emergency: 911.</strong> Backup generator does not mean the building opens in an outage. Call first.</p>` +
        `<p class="fine">${loc ? "Distances are in a straight line. " : ""}Printed ${Finder.fmtDate(at.ymd)} ${at.ymd.slice(0, 4)}. Hours checked ${Finder.fmtDate(CHECKED)} ${CHECKED.slice(0, 4)}. Student prototype, not an official Strathcona County publication. ${esc(SETTINGS.site.replace(/^https:\/\/|\/$/g, ""))}</p>`;
    };
    const sheet = document.createElement("section");
    sheet.setAttribute("aria-hidden", "true");
    document.body.append(sheet);

    const box = document.createElement("section");
    box.className = "grp";
    box.innerHTML = `<div class="gh"><h2>Print my list</h2></div>
      <p>One page with the shelters closest to your address, what each one offers, and a QR code.</p>
      <form class="printform"><label for="print-q">Address or hamlet</label><div><input type="search" id="print-q" list="areas" autocomplete="off"><button type="submit" class="btn">Print</button></div></form>
      <p class="hint" role="status" id="print-msg">Leave it empty to print every shelter.</p>`;
    document.querySelector('[aria-labelledby="h-call"]').before(box);
    // Say it where it cannot be missed: this used to be a small grey line, and it looked as if the button did nothing.
    const fail = (text) => { msg.className = "printbad"; msg.innerHTML = `<strong>Not printed.</strong> ${text} <button type="button" class="btn ghost">Print every shelter instead</button>`; };
    const print = (now, loc) => {
      msg.className = "hint";
      msg.textContent = `${loc ? `Closest to ${loc.label}.` : "Every shelter."} If no print window opened, use Print in your browser's menu.`;
      draw({ ...now, loc });
      window.print();
    };
    const input = box.querySelector("input"), msg = box.querySelector("#print-msg");
    box.querySelector("form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const now = App.now(), q = input.value.trim();
      let loc = null;
      if (q && now.loc && q === now.loc.label) loc = now.loc;
      else if (q) {
        msg.className = "hint";
        msg.textContent = "Searching…";
        try { loc = await now.lookup(q); } catch (err) { return fail("The address search is not answering. Try again in a minute."); }
        if (!loc) return fail(now.NO_MATCH);
      }
      print(now, loc);
    });
    msg.addEventListener("click", (e) => { if (e.target.closest("button")) { input.value = ""; print(App.now(), null); } });
    // Ctrl+P, or the browser's own Print, prints the same sheet for wherever the page is set.
    draw(App.now());
    addEventListener("beforeprint", () => { if (!input.value.trim()) draw(App.now()); });

    App.use({
      css: `.sheet { display: none; }
        .printform { margin-top: .75rem; } .printform div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .5rem; margin-top: .2rem; }
        .printform input { width: 100%; border: 1px solid #707070; border-radius: 4px; padding: .5rem .7rem; min-height: 2.75rem; }
        .printbad { margin-top: .6rem; padding: .7rem .9rem; border-left: 6px solid var(--alert); background: #fff; } .printbad .btn { display: block; margin-top: .6rem; }
        @media print {
          @page { margin: 11mm; }
          .app, dialog { display: none; }
          .sheet { display: block; color: #000; font-size: 9pt; line-height: 1.28; }
          .sheet.mine { font-size: 10.5pt; line-height: 1.32; }
          .sheet header { display: grid; grid-template-columns: 1fr auto; column-gap: 14pt; align-items: center; padding-bottom: 6pt; border-bottom: 2pt solid #000; }
          .sheet h1 { margin: 0 0 3pt; font-size: 19pt; line-height: 1.1; }
          .sheet figure { margin: 0; width: 86pt; text-align: center; font-size: 8pt; line-height: 1.2; }
          .sheet img { width: 86pt; height: 86pt; display: block; }
          .sheet table { width: 100%; border-collapse: collapse; margin: 4pt 0 6pt; }
          .sheet th { text-align: left; font-size: 8.5pt; line-height: 1.15; padding: 3pt 6pt 3pt 0; border-bottom: 1pt solid #000; vertical-align: bottom; }
          .sheet td { vertical-align: top; padding: 3pt 6pt 3pt 0; border-bottom: .5pt solid #999; }
          .sheet .tick { text-align: center; }
          .sheet .hrs { white-space: nowrap; }
          .sheet td:last-child { white-space: nowrap; padding-right: 0; }
          .sheet tr { break-inside: avoid; }
          .sheet p { margin: 3pt 0 0; }
          .sheet .fine { font-size: 8pt; color: #333; margin-top: 5pt; }
        }`,
      // Once the page knows where the person is, the box starts with that place filled in.
      drawn({ loc }) { if (loc && loc.area && loc.label !== input.dataset.from) input.value = input.dataset.from = loc.label; },
    });
  }
  const api = { pick, columns };
  root.PrintList = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
