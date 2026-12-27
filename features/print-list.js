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
      sheet.innerHTML = `<header><div><h1>${loc ? `Climate shelters closest to ${loc.area ? esc(loc.label) : "you"}` : "Climate shelters in Strathcona County"}</h1>` +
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

    // The box uses the place the page already knows, so nobody types an address twice. With no place yet, it asks for one.
    // An address typed here is only for this one print, because it is often for someone else.
    const box = document.createElement("section");
    box.className = "grp printbox";
    box.innerHTML = `<div class="gh"><h2>Print my list</h2></div>
      <p>One page with the closest shelters, what each one offers, and a QR code.</p>
      <div id="print-known"><p>Closest to <strong id="print-from"></strong></p><button type="button" class="btn" data-print="here">Print my list</button></div>
      <button type="button" class="btn" id="print-locate" data-print="locate"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21 3 3 10.5v1l7 2.5 2.5 7h1z"/></svg>Print from my location</button>
      <form><label for="print-q">Or type an address, yours or someone else's</label><div><input type="search" id="print-q" list="areas" autocomplete="off" placeholder="Address or hamlet" required><button type="submit" class="btn ghost">Print</button></div></form>
      <p class="printmore"><button type="button" class="linkbtn" id="print-other" data-print="other">Print for a different address</button><button type="button" class="linkbtn" data-print="all">Print every shelter</button></p>
      <p class="hint" role="status" id="print-msg"></p>`;
    document.querySelector('[aria-labelledby="h-call"]').before(box);
    const part = (id) => box.querySelector("#print-" + id), msg = part("msg"), input = part("q"), form = box.querySelector("form");
    const hint = (text) => { msg.className = "hint"; msg.textContent = text; };
    // Say it where it cannot be missed: this used to be a small grey line, and it looked as if the button did nothing.
    const fail = (text) => { msg.className = "printbad"; msg.innerHTML = `<strong>Not printed.</strong> ${text} <button type="button" class="btn ghost" data-print="all">Print every shelter instead</button>`; };
    let asked; // the place last printed for, null for every shelter, undefined to follow the page
    const print = (loc) => {
      asked = loc;
      hint("If no print window opened, use Print in your browser's menu.");
      draw({ ...App.now(), loc });
      window.print();
    };
    let shown; // the place the box was last set for, so the page's own refresh never closes an address being typed
    const show = (loc) => {
      if (loc === shown) return;
      shown = loc;
      asked = undefined;
      part("known").hidden = part("other").hidden = !loc;
      part("locate").hidden = !!loc;
      form.hidden = !!loc;
      part("from").textContent = loc ? loc.label : "";
      hint("");
    };
    const ACT = {
      here: () => print(App.now().loc),
      all: () => print(null),
      other: () => { form.hidden = false; part("other").hidden = true; input.focus(); },
      locate: async () => {
        hint("Finding your location…");
        try { await App.now().findMe(); } catch (text) { return fail(text); }
        box.scrollIntoView({ block: "nearest" }); // the list above grew
        print(App.now().loc);
      },
    };
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-print]"); if (b) ACT[b.dataset.print](); });
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const now = App.now(), q = input.value.trim();
      if (!q) return;
      hint("Searching…");
      let loc;
      try { loc = await now.lookup(q); } catch (err) { return fail("The address search is not answering. Try again in a minute."); }
      if (!loc) return fail(now.NO_MATCH);
      print(loc);
      hint(`Closest to ${loc.label}. ${msg.textContent}`);
    });
    // Ctrl+P, or the browser's own Print, prints the same sheet for wherever the page is set.
    draw(App.now());
    addEventListener("beforeprint", () => { const now = App.now(); draw(asked === undefined ? now : { ...now, loc: asked }); });

    App.use({
      css: `.sheet { display: none; }
        .printbox [hidden] { display: none; } .printbox > * + * { margin-top: .75rem; } #print-known .btn, #print-locate { min-height: 3.1rem; width: 100%; font-weight: 700; } #print-known .btn { margin-top: .6rem; }
        .printbox form div { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: .5rem; margin-top: .3rem; } .printmore { display: flex; flex-wrap: wrap; gap: .4rem 1.25rem; } #print-msg:empty { display: none; }
        .printbox input { width: 100%; border: 1px solid #707070; border-radius: 4px; padding: .5rem .7rem; min-height: 2.75rem; }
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
      start: ({ loc }) => show(loc),
      drawn({ loc }) { show(loc); },
      // Right where the page says whose list it is, so nobody has to scroll down to find Print.
      located: () => `<button type="button" class="linkbtn" data-print="here">Print my list</button> &nbsp; `,
    });
  }
  const api = { pick, columns };
  root.PrintList = api;
  if (typeof module !== "undefined") module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
