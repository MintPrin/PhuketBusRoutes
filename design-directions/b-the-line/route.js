// Route page (Phuket Smart Bus): the line of stops is the control. Static list + table first; clock layer on top.
(function () {
  "use strict";
  const { R, d, S, q, STATIC, esc, fill, fareText, dirStops, stopHtml, stopText, legs, nextIn, countdown, serviceNow, onRoad, unwrap,
    busSvg, sceneSvg, href, header, footer, clockChip, checked, everyMinute, selfCheck, hhmm, nowMin } = window.B;
  const r = R.P1, t = d.routes.P1;
  const DIRS = { outbound: d.ui.fromAirport, inbound: d.ui.toAirport };
  const state = { dir: q.get("dir") === "inbound" ? "inbound" : "outbound", stop: q.get("stop") };
  const app = document.getElementById("app");
  const wide = matchMedia("(min-width: 900px)");
  const timed = (dir, en) => r.stopTimes[dir].stops.includes(en);
  const timesAt = (dir, en) => (timed(dir, en) ? legs(r, dir, en, en) : legs({ ...r, stopTimes: null }, dir, en, en));

  function panel(dir, en) {
    const list = timesAt(dir, en), first = dirStops(r, dir)[0].en;
    const grid = (nx) => `${wide.matches ? "" : `<details class="all"><summary>${esc(S.allTimes)} <span class="count">${list[0].dep}–${list.at(-1).dep}</span></summary>`}<ul class="timegrid">${list.map((l, i) => `<li${i === nx ? ' class="is-next"' : ""}>${l.dep}${i === nx ? ` <small>${esc(S.next)}</small>` : ""}</li>`).join("")}</ul>${wide.matches ? "" : "</details>"}`;
    const head = `<h2 class="panel-h">${esc(fill(S.timesAt, { stop: stopText(r, en) }))}</h2>`;
    // No column in the operator's matrix: say so, show first-stop departures, claim nothing about "next" here.
    if (!timed(dir, en)) return `<div class="panel" id="panel">${head}
      <p class="warn"><span class="warn-i" aria-hidden="true">!</span><span>${esc(fill(S.fromFirstStop, { stop: stopText(r, first) }))}</span></p>
      <p class="label untimed-l">${esc(S.leaves)} ${esc(stopText(r, first))}</p>${grid(-1)}<p class="sched">${esc(S.scheduled)}</p></div>`;
    const sNow = serviceNow(), n = nextIn(list, sNow), gone = n.i < 0, cur = list[gone ? 0 : n.i];
    const label = gone ? (n.tomorrow ? S.firstTomorrow : S.firstBus) : n.i === 0 ? S.firstBus : n.i === list.length - 1 ? S.lastToday : S.nextBus;
    return `<div class="panel" id="panel">${head}
      ${gone ? `<p class="gone"><span aria-hidden="true">☾</span> ${esc(S.lastGone)}</p>` : ""}
      <p class="label">${esc(label)}</p>
      <p class="big"><span class="time">${cur.dep}</span>${gone ? "" : ` <span class="chip">${esc(countdown(cur.depM - sNow))}</span>`}</p>
      ${!gone && list[n.i + 1] ? `<p class="then">${esc(S.then)} ${list.slice(n.i + 1, n.i + 4).map((l) => `<b>${l.dep}</b>`).join(" · ")}</p>` : ""}
      ${grid(n.i)}<p class="sched">${esc(S.scheduled)}</p></div>`;
  }

  function line(dir) {
    const stops = dirStops(r, dir), sNow = serviceNow();
    const items = stops.map((s, i) => {
      const isT = timed(dir, s.en), sel = !STATIC && state.stop === s.en;
      let nx = "";
      if (!STATIC && isT) { const l = timesAt(dir, s.en), n = nextIn(l, sNow); nx = n.i < 0 ? "" : `<span class="nx"><span class="vh">${esc(S.next)} </span>${l[n.i].dep}</span>`; }
      const inner = `<span class="dot" aria-hidden="true"></span>${stopHtml(r, s.en)}${nx}`;
      return `<li class="stop${isT ? " timed" : ""}${sel ? " sel" : ""}${i === 0 || i === stops.length - 1 ? " end" : ""}" data-stop="${esc(s.en)}">
        ${STATIC ? `<div class="stop-row">${inner}</div>` : `<button type="button" class="stop-row" aria-expanded="${sel}">${inner}</button>`}
        ${sel && !wide.matches ? panel(dir, s.en) : ""}</li>`;
    }).join("");
    return `<div class="linewrap" style="--rc:${r.color}"><ol class="line" aria-label="${esc(d.ui.stops)}: ${esc(DIRS[dir])}">${items}</ol>
      <span class="rail" aria-hidden="true"></span><div class="markers" aria-hidden="true"></div></div>`;
  }

  function road(dir) {
    const list = onRoad(r, dir, serviceNow());
    return `<section class="road"><h2>${esc(S.onRoad)}</h2>
      ${list.length ? `<ul>${list.map((b) => `<li>${busSvg(r.color, 28)}<span>${esc(fill(S.between, { t: b.start, a: stopText(r, b.from), b: stopText(r, b.to) }))}</span></li>`).join("")}</ul>` : `<p>${esc(S.noneOnRoad)}</p>`}
      <p class="sched">${esc(S.schedPos)}. ${esc(t.liveGps)}</p></section>`;
  }

  function table(dir) {
    const st = r.stopTimes[dir], sNow = serviceNow();
    const nx = STATIC ? -1 : st.rows.findIndex((row) => unwrap(row).find((m) => m != null) >= sNow);
    const col = st.stops.indexOf(state.stop);
    const c = (j) => (j === col && !STATIC ? ' class="col-sel"' : "");
    return `<section class="full"><h2>${esc(S.fullTable)}${STATIC ? "" : ` <span>${esc(DIRS[dir])}</span>`}</h2>
      <div class="scroll" tabindex="0" role="region" aria-label="${esc(S.fullTable)}: ${esc(DIRS[dir])}">
      <table class="tt wide"><thead><tr>${st.stops.map((s, j) => `<th scope="col"${c(j)}>${stopHtml(r, s)}</th>`).join("")}</tr></thead>
      <tbody>${st.rows.map((row, i) => `<tr${i === nx ? ' class="is-next"' : ""}>${row.map((x, j) => `<td${c(j)}>${x || "—"}${i === nx && j === 0 ? ` <small>${esc(S.next)}</small>` : ""}</td>`).join("")}</tr>`).join("")}</tbody></table></div>
      <p class="note">${esc(dir === "outbound" ? t.noteOut : t.noteIn)}</p><p class="note">${esc(d.ui.stopTimesNote)}</p></section>`;
  }

  function facts() {
    const rows = [
      [d.ui.fare, `<b>${esc(fareText(r))}</b> <span class="sub">${esc(fill(d.ui.childFree, { age: r.childFree }))}</span>`],
      [d.ui.boarding, esc(t.boarding)],
      [d.ui.payment, esc(r.payment.map((p) => d.payment[p]).join(" · "))],
      [d.ui.dayPasses, esc(r.dayPasses.map((p) => fill(d.ui.dayPass, p)).join(" · "))],
      [d.ui.operator, esc(r.operator)],
    ];
    return `<section class="bus on-light factcard" style="--rc:${r.color}"><div class="bus-body"><dl class="facts">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>
      <p class="sched">${esc(S.scheduled)} ${checked(r)}</p></div></section>`;
  }

  let ro;
  function render(focusStop, travel) {
    const dir = state.dir, stops = dirStops(r, dir);
    if (!stops.some((s) => s.en === state.stop)) state.stop = wide.matches ? stops[0].en : null; // phone: whole line first, nothing open
    const body = STATIC
      ? Object.keys(DIRS).map((k) => `<section class="group"><h2 class="group-h">${esc(DIRS[k])}</h2><div class="rcols">${line(k)}<div class="side">${table(k)}</div></div></section>`).join("") + facts()
      : `<div class="modes two" role="group" aria-label="${esc(S.direction)}">${Object.entries(DIRS).map(([k, l]) => `<button type="button" data-dir="${k}" aria-pressed="${k === dir}">${esc(l)}</button>`).join("")}</div>
        <p class="legend"><span class="marker demo">${busSvg(r.color, 26)}</span><span>${esc(S.schedPos)}. ${esc(S.tapStop)}</span></p>
        <div class="rcols">${line(dir)}
          <div class="side"><div class="panel-slot" aria-live="polite">${wide.matches ? panel(dir, state.stop) : ""}</div>${road(dir)}${facts()}</div></div>
        ${table(dir)}`;
    app.innerHTML = `${header("route.html")}
      <main id="main" class="route">
        <div class="hero small">${sceneSvg()}<div class="hero-in">
          <a class="back" href="${esc(href("home.html"))}"><span aria-hidden="true">←</span> ${esc(S.allDest)}</a>
          <h1><span class="bus-chip">${busSvg(r.color, 40)}</span>${esc(t.name)}</h1>
          <p class="sum">${esc(fill(S.busColour, { c: S.colours.P1 }))} · ${esc(t.summary)}</p>${clockChip()}</div></div>
        <div class="wrap">${body}</div>
      </main>${footer()}`;
    if (focusStop) { const b = app.querySelector(`.stop.sel .stop-row`); if (b) b.focus({ preventScroll: true }); }
    if (!STATIC) {
      place(!!travel);
      if (ro) ro.disconnect();
      // the line changes height when a panel or its "All times" opens; keep rail and buses on the dots
      let skip = true; // the observer fires once on attach; that call would cut the drive-in short
      ro = new ResizeObserver(() => { if (skip) skip = false; else place(false); });
      ro.observe(app.querySelector(".line"));
    }
  }

  /** Put the rail and the bus markers on the line from the measured positions of the stop dots. */
  function place(travel) {
    const wrap = app.querySelector(".linewrap"), ol = wrap.querySelector(".line");
    const base = wrap.getBoundingClientRect().top;
    const y = (en) => { const b = ol.querySelector(`[data-stop="${CSS.escape(en)}"] .dot`).getBoundingClientRect(); return b.top + b.height / 2 - base; };
    const stops = dirStops(r, state.dir);
    const rail = wrap.querySelector(".rail");
    rail.style.top = y(stops[0].en) + "px";
    rail.style.height = y(stops.at(-1).en) - y(stops[0].en) + "px";
    // the line draws itself once (a transition, not a keyframe: keyframes replayed badly on viewport resize)
    if (travel) { rail.style.transform = "scaleY(0)"; requestAnimationFrame(() => requestAnimationFrame(() => { rail.style.transform = ""; })); }
    const box = wrap.querySelector(".markers");
    const buses = onRoad(r, state.dir, serviceNow());
    box.innerHTML = buses.map((b) => `<span class="marker" style="top:${travel ? y(b.from) : y(b.from) + b.f * (y(b.to) - y(b.from))}px">${busSvg(r.color, 26)}<i>${b.start}</i></span>`).join("");
    if (travel) requestAnimationFrame(() => requestAnimationFrame(() => [...box.children].forEach((el, i) => { const b = buses[i]; el.style.top = y(b.from) + b.f * (y(b.to) - y(b.from)) + "px"; })));
  }

  app.addEventListener("click", (e) => {
    const b = e.target.closest("[data-dir],.stop button");
    if (!b) return;
    if (b.dataset.dir) { state.dir = b.dataset.dir; state.stop = null; render(false, true); app.querySelector(`[data-dir="${state.dir}"]`).focus(); }
    else { const en = b.closest(".stop").dataset.stop; state.stop = state.stop === en && !wide.matches ? null : en; render(true); if (!state.stop) app.querySelector(`[data-stop="${CSS.escape(en)}"] button`).focus({ preventScroll: true }); }
    const p = new URLSearchParams(location.search);
    state.dir === "inbound" ? p.set("dir", "inbound") : p.delete("dir");
    state.stop ? p.set("stop", state.stop) : p.delete("stop");
    history.replaceState(null, "", location.pathname + "?" + p);
  });
  wide.addEventListener("change", () => render());

  render(false, true);
  // shortcut: the whole page re-renders each minute; fine for a prototype, the real build should patch the times only.
  everyMinute(() => { const a = document.activeElement && document.activeElement.closest(".stop.sel"); render(!!a); const c = app.querySelector("[data-clock]"); if (c) c.textContent = hhmm(nowMin()); });
  selfCheck();
})();
