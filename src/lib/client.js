// Page behaviour. Runs inline after nextbus.mjs (see Base.astro); everything it shows is already in the HTML.
var S = document.body.dataset;
var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
var put = function (el, text) { if (el) { el.textContent = text; el.hidden = !text; } };
var track = function (name, umamiToo) {
  // No personal data: the event name only. Umami has a monthly event cap, so only the driver card and place picks go there.
  try { window.gtag && window.gtag("event", name); umamiToo && window.umami && window.umami.track(name); } catch (e) {}
};

function tick() {
  var now = phuketMinutes(Date.now());
  var clock = ("0" + Math.floor(now / 60)).slice(-2) + ":" + ("0" + (now % 60)).slice(-2);
  all("[data-clock]").forEach(function (el) { el.textContent = clock; });
  all("[data-times]").forEach(function (el) {
    var times = el.dataset.times.split(" ").filter(Boolean);
    var nb = nextBus(times, now);
    if (!nb) return;
    var q = function (k) { return el.querySelector('[data-n="' + k + '"]'); };
    var arrs = (el.dataset.arrs || "").split(" ");
    put(q("label"), nb.tomorrow ? S.sTomorrow : S.sNext);
    put(q("time"), nb.time);
    put(q("in"), nb.ended ? "" : nb.wait === 0 ? S.sNow : nb.wait > 90 ? "" : S.sIn.replace("{n}", nb.wait));
    put(q("then"), nb.ended ? "" : times.slice(nb.index + 1, nb.index + 3).join(" · "));
    put(q("arr"), arrs[nb.index] || "");
    all("[data-n=thenrow],[data-n=arrrow]", el).forEach(function (row) {
      row.hidden = row.dataset.n === "thenrow" ? nb.ended || nb.index + 1 >= times.length : !arrs[nb.index];
    });
    all("[data-t]", el).forEach(function (li) { li.classList.toggle("is-next", !nb.ended && li.dataset.t === nb.time); });
    el._wait = nb.wait;
  });
  // "Leaves next" lists: soonest departure first.
  all("[data-board]").forEach(function (board) {
    var rows = all(":scope > [data-times]", board);
    var sorted = rows.slice().sort(function (a, b) { return a._wait - b._wait; });
    // Only touch the page when the order really changes: moving a card drops keyboard focus.
    if (sorted.some(function (row, i) { return row !== rows[i]; })) sorted.forEach(function (row) { board.appendChild(row); });
  });
}
tick();
setInterval(tick, 15000);
document.addEventListener("visibilitychange", function () { if (!document.hidden) tick(); });

// Direction tabs: both directions are in the HTML; this only swaps which one shows.
all("[data-route]").forEach(function (card) {
  var btns = all("[data-dir-btn]", card);
  var show = function (dir) {
    btns.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.dirBtn === dir)); });
    all("[data-dir-panel]", card).forEach(function (p) { p.hidden = p.dataset.dirPanel !== dir; });
  };
  if (!btns.length) return;
  show(btns[0].dataset.dirBtn);
  btns.forEach(function (b) { b.addEventListener("click", function () { show(b.dataset.dirBtn); track("direction"); }); });
});

// "Show the driver": the stop name in Thai, large.
var dlg = document.getElementById("driver");
if (dlg && dlg.showModal) {
  all("[data-driver],[data-driver-hint]").forEach(function (b) { b.hidden = false; });
  all("[data-driver]").forEach(function (b) {
    b.addEventListener("click", function () {
      dlg.querySelector("[data-d-th]").textContent = b.dataset.driver;
      dlg.querySelector("[data-d-name]").textContent = b.dataset.name;
      dlg.showModal();
      track("driver_card", true);
    });
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); });
}

// Language menu closes on Escape and on a click outside it.
var menu = document.querySelector("[data-langmenu]");
if (menu) {
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
  });
  document.addEventListener("click", function (e) { if (menu.open && !menu.contains(e.target)) menu.open = false; });
}

// Home picker: direction buttons swap the tile list; a tile opens its answer in place (it stays a link without scripts).
var picker = document.querySelector("[data-picker]");
if (picker) {
  var modeBtns = all("[data-mode]", picker);
  var openAnswer = function (id) {
    all("[data-answer]", picker).forEach(function (a) { a.hidden = a.id !== id; });
    all("[data-pick]", picker).forEach(function (t) {
      t.setAttribute("aria-expanded", String(t.dataset.pick === id));
      t.dataset.pick === id ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current");
    });
  };
  var setMode = function (mode) {
    modeBtns.forEach(function (m) { m.setAttribute("aria-pressed", String(m.dataset.mode === mode)); });
    all("[data-mode-panel]", picker).forEach(function (p) { p.hidden = p.dataset.modePanel !== mode; });
    // The side list is departures from the airport, so it only belongs to that direction.
    // Desktop only: on phones it sits above the buttons, and hiding it would move them under the finger.
    picker.querySelector("[data-airport-board]").classList.toggle("lg:hidden", mode !== "from");
    openAnswer("");
  };
  // location.replace, not history.replaceState: Umami counts a replaceState as a page view, and its events are capped.
  var keep = function (id) { try { location.replace("#" + id); } catch (e) {} };
  modeBtns.forEach(function (b) {
    b.addEventListener("click", function () { setMode(b.dataset.mode); track("direction"); });
  });
  picker.addEventListener("click", function (e) {
    var t = e.target.closest && e.target.closest("[data-pick]");
    var el = t && document.getElementById(t.dataset.pick);
    if (!el || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    openAnswer(el.id);
    keep(el.id);
    // After the address change, which would otherwise take focus back to the page.
    setTimeout(function () { el.focus({ preventScroll: true }); el.scrollIntoView({ block: "nearest" }); }, 0);
    track("place_pick", true);
  });
  // Reload or Back: reopen the answer named in the address.
  var reopen = function () {
    var kept = location.hash && picker.querySelector('[data-answer][id="' + location.hash.slice(1).replace(/[^a-z-]/g, "") + '"]');
    if (kept) { setMode(kept.id.split("-")[0]); openAnswer(kept.id); }
  };
  reopen();
  window.addEventListener("hashchange", reopen);
}
