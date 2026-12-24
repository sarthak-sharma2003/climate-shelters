// Scanning the QR code (it opens the site with ?qr) also saves the county map, so the next visit works with no signal.
// The download is 11 MB, so the page says so at the top and lets the person stop it. Phones set to save data are left alone.
if (typeof App !== "undefined" && new URLSearchParams(location.search).has("qr") && "caches" in window) {
  const bar = document.createElement("p"), stop = new AbortController();
  bar.className = "offline";
  bar.setAttribute("role", "status");
  const savesData = navigator.connection && navigator.connection.saveData;
  if (SETTINGS.features.savedMap.on && !savesData) {
    document.getElementById("offline").after(bar);
    bar.innerHTML = `Saving the map so this works with no signal (11 MB). <button type="button" class="linkbtn">Stop</button>`;
    bar.querySelector("button").addEventListener("click", () => { stop.abort(); bar.remove(); });
    App.now().saveMap(stop.signal).then((ok) => {
      if (ok) bar.textContent = "Map saved. To keep it, add this page to your home screen.";
      else bar.remove();
    });
  }
}
