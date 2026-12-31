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

// A link to one stop (from the home search) may point into the direction that is not showing.
var showTarget = function () {
  var el = location.hash && document.getElementById(location.hash.slice(1));
  var panel = el && el.closest("[data-dir-panel]");
  if (!panel || !panel.hidden) return;
  panel.closest("[data-route]").querySelector('[data-dir-btn="' + panel.dataset.dirPanel + '"]').click();
  el.scrollIntoView();
};
showTarget();
window.addEventListener("hashchange", showTarget);

// Home picker: direction buttons swap the tile list; a tile opens its answer in place (it stays a link without scripts).
// Phones: the answer takes the picker's place, like a new screen, and Back returns. Desktop: it opens beside the tiles.
var picker = document.querySelector("[data-picker]");
if (picker) {
  var modeBtns = all("[data-mode]", picker);
  var phone = window.matchMedia("(max-width: 1023px)");
  var box = document.getElementById("place-search");
  var mode = "from", open = "", opener = null, openerY = 0, pushed = false, swiped = false;
  var goId = function (a) {
    // In the chosen direction if there is one, else from the airport; the row says which.
    return [mode + "-" + a.dataset.go, "from-" + a.dataset.go].filter(function (id) { return document.getElementById(id); })[0];
  };
  var openAnswer = function (id) {
    open = id;
    picker.toggleAttribute("data-open", !!id);
    all("[data-answer]", picker).forEach(function (a) { a.hidden = a.id !== id; });
    all("[data-pick]", picker).forEach(function (t) {
      t.setAttribute("aria-expanded", String(t.dataset.pick === id));
      t.dataset.pick === id ? t.setAttribute("aria-current", "true") : t.removeAttribute("aria-current");
    });
  };
  var setMode = function (next) {
    mode = next;
    modeBtns.forEach(function (m) { m.setAttribute("aria-pressed", String(m.dataset.mode === mode)); });
    all("[data-mode-panel]", picker).forEach(function (p) { p.hidden = p.dataset.modePanel !== mode; });
    all("[data-go]", picker).forEach(function (a) {
      var id = goId(a), label = a.querySelector("[data-go-label]");
      label._home = label._home || label.textContent;
      label.textContent = id ? picker.querySelector('[data-mode="' + id.split("-")[0] + '"]').textContent : label._home;
    });
    // The side list is departures from the airport, so it only belongs to that direction.
    // Desktop only: on phones it sits above the buttons, and hiding it would move them under the finger.
    picker.querySelector("[data-airport-board]").classList.toggle("lg:hidden", mode !== "from");
    openAnswer("");
  };
  // Which way the next screen slides in on phones (global.css). An iPhone edge swipe already animates, so not twice.
  var move = function (dir) { picker.dataset.move = swiped ? "none" : dir; swiped = false; };
  var openPlace = function (id, from) {
    opener = from; openerY = window.scrollY;
    move("fwd");
    if (id.split("-")[0] !== mode) setMode(id.split("-")[0]);
    openAnswer(id);
    var el = document.getElementById(id);
    // Setting the hash, not history.pushState: Umami counts pushState and replaceState as page views, and its events are capped.
    if (phone.matches) { history.scrollRestoration = "manual"; pushed = true; location.hash = id; } else location.replace("#" + id);
    // After the address change, which would otherwise take focus back to the page.
    setTimeout(function () { el.focus({ preventScroll: true }); }, 0);
    el.scrollIntoView({ block: phone.matches ? "start" : "nearest", behavior: phone.matches ? "instant" : "auto" });
    track("place_pick", true);
  };
  var closeAnswer = function () {
    move("back");
    openAnswer("");
    pushed = false;
    history.scrollRestoration = "auto";
    var to = opener || document.getElementById("where-to");
    if (opener) window.scrollTo({ top: openerY, behavior: "instant" }); else to.scrollIntoView({ behavior: "instant" });
    setTimeout(function () { to.focus({ preventScroll: true }); }, 0);
  };
  modeBtns.forEach(function (b) {
    b.addEventListener("click", function () { setMode(b.dataset.mode); track("direction"); });
  });
  picker.addEventListener("click", function (e) {
    if (!e.target.closest || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    if (e.target.closest("[data-back]")) {
      e.preventDefault();
      // Opened from a shared link there is no earlier screen here, so going back would leave the site.
      if (pushed) history.back(); else { location.replace("#where-to"); }
      return;
    }
    var t = e.target.closest("[data-pick],[data-go]");
    var id = t && (t.dataset.pick || goId(t));
    if (!id || !document.getElementById(id)) return;
    e.preventDefault();
    openPlace(id, t);
  });
  // The address decides what is open: Back, Forward, reload and shared links all come through here.
  var follow = function (first) {
    var id = location.hash.slice(1).replace(/[^a-z-]/g, "");
    var kept = id && picker.querySelector('[data-answer][id="' + id + '"]');
    if (kept && id !== open) { setMode(id.split("-")[0]); openAnswer(id); if (!first) kept.scrollIntoView({ block: "start", behavior: "instant" }); }
    else if (!kept && open && phone.matches) closeAnswer();
  };
  setMode("from");
  follow(true);
  window.addEventListener("popstate", function (e) { swiped = !!e.hasUAVisualTransition; });
  window.addEventListener("hashchange", function () { follow(false); swiped = false; });

  // Search: every place and stop is already in the page; typing only shows the ones that fit. Only a search that finds nothing is counted.
  var list = picker.querySelector("[data-search-list]"), rows = all("li", list);
  var names = rows.map(function (li) { return li.dataset.names.split("|"); });
  var count = picker.querySelector("[data-search-count]"), none = picker.querySelector("[data-search-none]");
  // Searches that find nothing show which places people miss. GA4 only (free, no cap), never Umami.
  // Letters only and short, so an email address, phone number or booking code never leaves the page.
  var missTimer, missed = {};
  var countMiss = function (term) {
    clearTimeout(missTimer);
    term = term.trim().toLowerCase();
    if (term.length < 3 || term.length > 40 || !/^[\p{L}\p{M}\s'’.-]+$/u.test(term) || missed[term]) return;
    missTimer = setTimeout(function () {
      missed[term] = true;
      try { window.gtag && window.gtag("event", "search_none", { search_term: term }); } catch (e) {}
    }, 1500);
  };
  var look = function () {
    var on = !!plain(box.value);
    var hits = on ? search(box.value, names, 6) : [];
    picker.toggleAttribute("data-searching", on);
    rows.forEach(function (li, i) { li.hidden = hits.indexOf(i) < 0; });
    hits.forEach(function (i) { list.appendChild(rows[i]); });
    list.hidden = !hits.length;
    none.hidden = !on || !!hits.length;
    countMiss(on && !hits.length ? box.value : "");
    count.textContent = hits.length ? count.dataset.searchCount.replace("#", hits.length) : on ? none.firstChild.textContent : "";
  };
  box.addEventListener("input", look);
  // Enter moves to the best match instead of opening it: a spelling guess can be wrong.
  box.addEventListener("keydown", function (e) {
    var a = e.key === "Enter" && !e.isComposing && list.querySelector("li:not([hidden]) a");
    if (a) { e.preventDefault(); a.focus(); }
  });
  look(); // the browser may bring back typed text after a reload
}

// "Report a mistake": stays on the page; the text is kept if sending fails.
var fb = document.querySelector("[data-feedback]");
if (fb) {
  var opened = Date.now();
  fb.closest("details").addEventListener("toggle", function () { opened = Date.now(); });
  fb.addEventListener("submit", function (e) {
    e.preventDefault();
    var status = document.querySelector("[data-feedback-status]"), send = fb.querySelector("button");
    status.textContent = "";
    send.disabled = true;
    // Airport wifi can hang for ever: give up after 15 seconds so the visitor can try again.
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 15000);
    fetch("/api/report", {
      method: "POST",
      signal: stop.signal,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: fb.kind.value, message: fb.message.value, email: fb.email.value, page: location.pathname, view: location.hash, took: Date.now() - opened, language: fb.dataset.lang, botcheck: fb.botcheck.checked }),
    }).then(function (r) {
      if (r.status === 422) { status.textContent = fb.dataset.links; return; }
      if (r.status === 429) { status.textContent = fb.dataset.busy; return; }
      if (!r.ok) throw new Error(r.status);
      fb.hidden = true;
      status.textContent = fb.dataset.thanks;
    }).catch(function () { status.textContent = fb.dataset.fail; }).then(function () { clearTimeout(timer); send.disabled = false; });
  });
}
