// Home: "Where to?" -> one answer card. Static content first; the clock layer is added on top.
(function () {
  "use strict";
  const { R, d, S, q, lang, STATIC, AIRPORT, esc, fill, dur, fareText, dirStops, stopHtml, stopText, legs, nextIn, countdown,
    serviceNow, onLight, busSvg, sceneSvg, href, header, footer, clockChip, checked, everyMinute, selfCheck, toMin, P } = window.B;
  const TERMINAL = "Phuket Bus Terminal 1";

  // Destination -> stop. Copied from the site: AREAS (RoutePage.astro), TRIPS + P1_PATONG_IN (pages.ts, content.ts), WHERE (MapPage.astro).
  const P1_OUT = { patong: "Patong Provincial Electricity Authority", karon: "Karon Circle", kata: "Kata Night Plaza", rawai: "Rawai Beach", kamala: "Kubor Kamala", surin: "Surin Beach" };
  const P1_BACK = { ...P1_OUT, patong: "Bangla Police Box Patong" };
  const P3_STOP = { patong: "Patong", karon: "Karon", kata: "Kata" };
  const map = d.pages.map;
  const PLACES = {
    patong: { name: d.areas.patong, art: "beach", c: ["#FFCBD6", "#6CC3D5"] },
    karon: { name: d.areas.karon, art: "beach", c: ["#FFE3B0", "#3AA3BD"] },
    kata: { name: d.areas.kata, art: "beach", c: ["#DCD0F7", "#6CC3D5"] },
    rawai: { name: d.areas.rawai, art: "hill", c: ["#A5D8AB", "#3AA3BD"] },
    kamala: { name: d.areas.kamala, art: "hill", c: ["#FFCBD6", "#6CC3D5"] },
    surin: { name: d.areas.surin, art: "beach", c: ["#A5D8AB", "#6CC3D5"] },
    town: { name: map.areaTown, art: "town", c: ["#FFE3B0", "#FF9A80"] },
    oldtown: { name: map.areaOldTown, art: "town", c: ["#FFCBD6", "#DCD0F7"] },
    airport: { name: S.airport, art: "plane", c: ["#DCD0F7", "#6CC3D5"] },
  };
  const altLang = lang === "th" ? "en" : "th";
  const altName = (k) => {
    const o = P.i18n[altLang];
    return k === "town" ? o.pages.map.areaTown : k === "oldtown" ? o.pages.map.areaOldTown : k === "airport" ? STR_AIRPORT[altLang] : o.areas[k];
  };
  const STR_AIRPORT = { en: "Airport", th: "สนามบิน" };
  const MODES = {
    from: { label: d.ui.fromAirport, places: ["patong", "karon", "kata", "rawai", "kamala", "surin", "town", "oldtown"] },
    to: { label: d.ui.toAirport, places: ["patong", "karon", "kata", "rawai", "kamala", "surin", "town"] },
    town: { label: S.fromTown, places: ["patong", "oldtown", "airport"] },
  };

  const leg = (id, dir, from, to) => ({ r: R[id], dir, from, to });
  /** The buses that answer one mode + place, best first. Only links the site's copy already states. */
  function options(mode, key) {
    if (mode === "town") {
      if (key === "patong") return [leg("P4", "outbound", TERMINAL, "Patong Beach Bus Stop")];
      if (key === "oldtown") return [{ r: R.P5, loop: true }];
      return [leg("P2", "inbound", TERMINAL, AIRPORT)];
    }
    const back = mode === "to";
    if (key === "town" || key === "oldtown") {
      const p2 = back ? leg("P2", "inbound", TERMINAL, AIRPORT) : leg("P2", "outbound", AIRPORT, TERMINAL);
      return key === "oldtown" ? [p2, { r: R.P5, loop: true }] : [p2];
    }
    const out = [];
    if (P1_OUT[key]) out.push(back ? leg("P1", "inbound", P1_BACK[key], AIRPORT) : leg("P1", "outbound", AIRPORT, P1_OUT[key]));
    if (P3_STOP[key]) out.push(back ? leg("P3", "inbound", P3_STOP[key], AIRPORT) : leg("P3", "outbound", AIRPORT, P3_STOP[key]));
    return out;
  }

  const vars = () => {
    const last = (id) => R[id].schedules.outbound.times.at(-1);
    return { p1last: last("P1"), p2last: last("P2"), p3last: last("P3"), duration: dur(R.P2.durations.outbound[TERMINAL]), p4fare: fareText(R.P4) };
  };
  const rt = (r) => d.routes[r.id];
  const firstStop = (o) => dirStops(o.r, o.dir)[0].en;

  // --- little cut-paper pictures for the place tiles ---
  function art(kind, a, b) {
    const body = {
      beach: `<circle cx="46" cy="16" r="11" fill="#FFD25E"/><path d="M0 34q8-8 16 0t16 0 16 0 16 0v14H0z" fill="${a}"/><path d="M-8 41q8-8 16 0t16 0 16 0 16 0 16 0v8H-8z" fill="${b}"/>`,
      hill: `<path d="M4 40C16 8 34 8 44 26c8-10 18-6 24 14z" fill="${a}"/><path d="M-8 41q8-8 16 0t16 0 16 0 16 0 16 0v8H-8z" fill="${b}"/>`,
      town: `<path d="M4 48V22l10-9 10 9v26z" fill="${a}"/><path d="M24 48V16l10-9 10 9v32z" fill="${b}"/><path d="M44 48V24l9-8 9 8v24z" fill="${a}"/><path d="M10 48V34a4 4 0 018 0v14zM30 48V30a4 4 0 018 0v18zM49 48V36a4 4 0 018 0v12z" fill="#fff"/>`,
      plane: `<path d="M6 26l52-18-16 36-10-12z" fill="${a}"/><path d="M6 26l26 6 26-24z" fill="${b}"/>`,
    }[kind];
    return `<svg class="tile-art" viewBox="0 0 64 48" width="72" height="54" aria-hidden="true" focusable="false">${body}</svg>`;
  }

  // --- one bus card ---
  /** The trip as a two-stop line: where to board, where to get off (with the arrival time when the timetable has one). */
  function trip(o, cur) {
    const r = o.r;
    const fromStart = o.dir === "outbound" && o.from === r.stops[0].en;
    const ride = r.durations && r.durations[o.dir] && r.durations[o.dir][o.to];
    const arr = cur && cur.arr ? `<span class="arr">${esc(S.arrives)} <b>${cur.arr}</b></span>`
      : ride && o.from === firstStop(o) ? `<span class="arr">${esc(d.ui.travelTime)}: <b>${esc(fill(S.about, { t: dur(ride) }))}</b></span>`
      : r.stopTimes ? "" : `<span class="arr dim">${esc(S.arrivalUnknown)}</span>`;
    return `<ol class="trip${cur && cur.arr ? "" : " open"}">
      <li><span class="label">${esc(d.ui.boarding)}</span>${fromStart ? `<span class="where">${esc(rt(r).boarding)}</span>` : stopHtml(r, o.from)}</li>
      <li><span class="label">${esc(S.getOff)}</span>${stopHtml(r, o.to)}${arr}</li></ol>`;
  }

  function nextBlock(o, list) {
    const r = o.r, sNow = serviceNow();
    if (o.loop) {
      const f = r.frequency, on = sNow >= toMin(f.start) && sNow <= toMin(f.end);
      return `${o.chain ? "" : `<p class="label">${esc(on ? S.running : S.notRunning)}</p>`}
        <p class="big"><span class="time sm">${esc(fill(d.ui.every, { n: f.every }))}</span></p>
        <p class="then">${esc(fill(d.ui.hours, f))}</p>`;
    }
    const n = nextIn(list, sNow), gone = n.i < 0, cur = list[gone ? 0 : n.i];
    const std = gone ? (n.tomorrow ? S.firstTomorrow : S.firstBus) : n.i === 0 ? S.firstBus : n.i === list.length - 1 ? S.lastToday : S.nextBus;
    const label = o.viaFirst ? `${S.leaves} ${stopText(r, firstStop(o))}` : std;
    const after = gone ? [] : list.slice(n.i + 1, n.i + 3);
    return `${gone && !o.viaFirst ? `<p class="gone"><span aria-hidden="true">☾</span> ${esc(S.lastGone)}</p>` : ""}
      <p class="label">${esc(label)}</p>
      <p class="big"><span class="time">${cur.dep}</span>${gone ? "" : ` <span class="chip">${esc(countdown(cur.depM - sNow))}</span>`}</p>
      ${o.viaFirst ? warnP(fill(S.fromFirstStop, { stop: stopText(r, firstStop(o)) })) : ""}${topWarn(o)}
      ${trip(o, cur)}
      ${after.length ? `<p class="then">${esc(S.then)} ${after.map((l) => `<b>${l.dep}</b>`).join(" · ")}</p>` : ""}`;
  }

  const warnP = (x) => `<p class="warn"><span class="warn-i" aria-hidden="true">!</span><span>${esc(x)}</span></p>`;
  /** 8411's doubtful 22:30 sits right under the time it is about. */
  const topWarn = (o) => ((o.r.flags || []).includes("lastBusConflict") && o.dir === "outbound" ? warnP(rt(o.r).lastBusConflict) : "");
  function warnings(o) {
    const r = o.r, t = rt(r), w = [];
    const flags = r.flags || [];
    if (flags.includes("fareUnconfirmed")) w.push(fill(t.fareUnconfirmed, { whatsapp: r.whatsapp }));
    if (flags.includes("websiteDown")) w.push(t.websiteDown);
    if (STATIC) { if (flags.includes("lastBusConflict") && o.dir === "outbound") w.push(t.lastBusConflict); if (o.viaFirst) w.push(fill(S.fromFirstStop, { stop: stopText(r, firstStop(o)) })); }
    if (o.loop) w.push(t.note);
    return w.map(warnP).join("");
  }

  function allTimes(o, list) {
    const r = o.r, t = rt(r);
    const note = o.dir === "outbound" ? t.noteOut : t.noteIn;
    const hasArr = list.some((l) => l.arr);
    const nx = STATIC ? -1 : nextIn(list, serviceNow()).i;
    const mark = (i) => (i === nx ? ` class="is-next"` : "");
    const tag = (i) => (i === nx ? ` <small>${esc(S.next)}</small>` : "");
    const body = hasArr
      ? `<table class="tt"><thead><tr><th scope="col">${esc(S.leaves)}<br>${stopHtml(r, o.from)}</th><th scope="col">${esc(S.arrives)}<br>${stopHtml(r, o.to)}</th></tr></thead>
          <tbody>${list.map((l, i) => `<tr${mark(i)}><td>${l.dep}${tag(i)}</td><td>${l.arr}</td></tr>`).join("")}</tbody></table>`
      : `<ul class="timegrid">${list.map((l, i) => `<li${mark(i)}>${l.dep}${tag(i)}</li>`).join("")}</ul>`;
    return `<details class="all"><summary>${esc(S.allTimes)} <span class="count">${esc(fill(d.ui.departuresCount, { n: list.length }))} · ${list[0].dep}–${list.at(-1).dep}</span></summary>
      ${body}${note ? `<p class="note">${esc(note)}</p>` : ""}<p class="note">${esc(d.ui.stopTimesNote)}</p></details>`;
  }

  const live = []; // blocks to refresh when the minute changes
  function busCard(o, i, anim, chain) {
    const r = o.r, t = rt(r);
    const list = o.loop ? [] : legs(r, o.dir, o.from, o.to);
    o.chain = chain;
    if (!o.loop) o.viaFirst = !(r.stopTimes && r.stopTimes[o.dir] && r.stopTimes[o.dir].stops.includes(o.from)) && o.from !== firstStop(o);
    const id = `n${live.length}`;
    if (!STATIC) live.push({ id, render: () => nextBlock(o, list) });
    const facts = [
      [d.ui.fare, `<b class="${r.fare.type === "unconfirmed" ? "unconf" : ""}">${esc(fareText(r))}</b>${r.childFree ? ` <span class="sub">${esc(fill(d.ui.childFree, { age: r.childFree }))}</span>` : ""}`],
      o.loop ? [d.ui.boarding, esc(t.boarding)] : null,
      [d.ui.payment, esc(r.payment.map((p) => d.payment[p]).join(" · "))],
    ].filter(Boolean);
    const tagText = i === 0 ? "" : chain ? S.thenChange : S.also;
    return `<section class="bus ${onLight(r.id) ? "on-light" : "on-dark"}${anim ? " assemble" : ""}" style="--rc:${r.color};--i:${i}" aria-labelledby="h${id}">
      ${tagText ? `<p class="bus-tag">${esc(tagText)}</p>` : ""}
      <header class="bus-head"><span class="bus-chip">${busSvg(r.color, 40)}</span>
        <div><h3 id="h${id}">${esc(t.name)}</h3><p>${esc(fill(S.busColour, { c: S.colours[r.id] }))} · ${esc(d.ui.fare)}: <b class="${r.fare.type === "unconfirmed" ? "unconf" : ""}">${esc(fareText(r))}</b></p></div></header>
      <div class="bus-body">
        ${STATIC ? (o.loop ? `<p class="big"><span class="time sm">${esc(fill(d.ui.every, { n: r.frequency.every }))}</span></p><p class="then">${esc(fill(d.ui.hours, r.frequency))}</p>`
          : `<p class="then static-range">${esc(d.ui.first)} <b>${list[0].dep}</b> · ${esc(d.ui.last)} <b>${list.at(-1).dep}</b></p>${trip(o, null)}`)
          : `<div class="next" id="${id}">${nextBlock(o, list)}</div>`}
        <dl class="facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl>
        ${warnings(o)}
        ${o.loop ? "" : allTimes(o, list)}
        <p class="sched">${esc(S.scheduled)} ${checked(r)}${r.id === "P1" ? ` <a class="more" href="${esc(href("route.html", { dir: o.dir === "inbound" ? "inbound" : null }))}">${esc(S.wholeLine)} <span aria-hidden="true">→</span></a>` : ""}</p>
      </div>
    </section>`;
  }

  const originName = (mode) => (mode === "town" ? map.areaTown : S.airport);
  function answer(mode, key, anim, hLevel) {
    const opts = options(mode, key);
    const chain = key === "oldtown" && opts.length > 1;
    const v = vars(), pg = d.pages;
    const a = mode === "to" ? PLACES[key].name : originName(mode), b = mode === "to" ? S.airport : PLACES[key].name;
    const intro = mode === "from" && key === "oldtown" ? fill(pg.town.intro, v) : mode === "town" && key === "patong" ? fill(pg.patong.townPatongText, { p4fare: v.p4fare, p4time: dur(R.P4.durations.outbound["Patong Beach Bus Stop"]) }) : "";
    const sNow = serviceNow();
    const allGone = !STATIC && mode === "from" && opts.filter((o) => !o.loop).every((o) => nextIn(legs(o.r, o.dir, o.from, o.to), sNow).i < 0);
    const H = hLevel || "h2";
    return `<article class="answer" id="d-${mode}-${key}">
      <${H} class="answer-h" tabindex="-1"><span>${esc(a)}</span> <span class="arrow" aria-hidden="true">→</span><span class="vh"> ${esc(S.to)} </span> <span>${esc(b)}</span></${H}>
      ${intro ? `<p class="intro">${esc(intro)}</p>` : ""}
      ${allGone ? `<p class="late"><span aria-hidden="true">☾</span> ${esc(fill(pg.airport.lateText, v))}</p>` : ""}
      <div class="buses n${opts.length}">${opts.map((o, i) => busCard(o, i, anim, chain)).join("")}</div>
      ${mode === "from" && key === "town" ? `<p class="intro">${esc(fill(pg.town.other, v))}</p>` : ""}
    </article>`;
  }

  // --- the three airport buses, shown before anything is picked ---
  function boardList() {
    const sNow = serviceNow();
    return `<section class="board" aria-labelledby="board-h"><h2 id="board-h">${esc(STATIC ? S.theBuses : S.leavingNext)}</h2><ul>${["P1", "P2", "P3"].map((id) => {
      const r = R[id], list = legs(r, "outbound", AIRPORT, AIRPORT), n = nextIn(list, sNow);
      const when = STATIC ? `<b>${list[0].dep}–${list.at(-1).dep}</b>`
        : n.i < 0 ? `<b>${list[0].dep}</b><span>${esc(n.tomorrow ? S.firstTomorrow : S.firstBus)}</span>`
        : `<b>${list[n.i].dep}</b><span>${esc(countdown(list[n.i].depM - sNow))}</span>`;
      return `<li style="--rc:${r.color}"><span class="bus-chip">${busSvg(r.color, 34)}</span><div class="who"><strong>${esc(rt(r).name)}</strong><span>${esc(rt(r).summary)}</span>
        <span class="fare${r.fare.type === "unconfirmed" ? " unconf" : ""}">${esc(d.ui.fare)}: ${esc(fareText(r))}</span></div><div class="when">${when}</div>
        ${(r.flags || []).length ? `<div class="board-warn">${warnings({ r, dir: "outbound" })}${STATIC ? "" : topWarn({ r, dir: "outbound" })}</div>` : ""}</li>`;
    }).join("")}</ul><p class="sched">${esc(S.scheduled)}</p></section>`;
  }

  // --- page ---
  const state = {
    mode: MODES[q.get("dir")] ? q.get("dir") : "from",
    to: q.get("to"),
    open: false,
  };
  if (!MODES[state.mode].places.includes(state.to)) state.to = null;
  const app = document.getElementById("app");

  function tiles(mode) {
    return MODES[mode].places.map((k) => {
      const p = PLACES[k], inner = `<span class="tile-name">${esc(p.name)}</span><span class="tile-alt" lang="${altLang}">${esc(altName(k))}</span>${art(p.art, p.c[0], p.c[1])}`;
      return STATIC ? `<li><a class="tile" href="#d-${mode}-${k}">${inner}</a></li>`
        : `<li><button type="button" class="tile" data-to="${k}" aria-pressed="${state.to === k}">${inner}</button></li>`;
    }).join("");
  }

  function render(anim, focus) {
    live.length = 0;
    const picked = !STATIC && state.to;
    const modeBtns = Object.entries(MODES).map(([k, m]) => `<button type="button" data-mode="${k}" aria-pressed="${state.mode === k}">${esc(m.label)}</button>`).join("");
    const question = state.mode === "to" ? S.whereFrom : S.whereTo;
    let body;
    if (STATIC) {
      body = Object.keys(MODES).map((m) => `<section class="group"><h2 class="group-h">${esc(MODES[m].label)}</h2><ul class="tiles">${tiles(m)}</ul>
        ${m === "from" ? boardList() : ""}${MODES[m].places.map((k) => answer(m, k, false, "h3")).join("")}</section>`).join("");
    } else {
      body = `<div class="cols${picked ? " has-answer" : ""}">
        <section class="picker${picked && !state.open ? " collapsed" : ""}" aria-label="${esc(question)}">
          <div class="modes" role="group" aria-label="${esc(S.direction)}">${modeBtns}</div>
          ${picked ? `<p class="picked"><span>${esc(MODES[state.mode].label)} · <b>${esc(PLACES[state.to].name)}</b></span><button type="button" data-change aria-expanded="${state.open}">${esc(S.change)}</button></p>` : ""}
          <ul class="tiles">${tiles(state.mode)}</ul>
          ${picked ? "" : `<p class="hint">${esc(S.pickHint)}</p>`}
        </section>
        <div class="result">${picked ? answer(state.mode, state.to, anim) : boardList()}</div>
      </div>`;
    }
    app.innerHTML = `${header("home.html")}
      <main id="main" class="home${picked ? " picked-state" : ""}">
        <div class="hero">${sceneSvg()}<div class="hero-in"><h1>${esc(question)}</h1>${clockChip()}</div></div>
        <div class="wrap">${body}</div>
      </main>${footer()}`;
    if (focus === "answer") { const h = app.querySelector(".answer-h"); h.focus({ preventScroll: true }); if (h.getBoundingClientRect().top > innerHeight * 0.6 || h.getBoundingClientRect().top < 0) h.scrollIntoView({ block: "start" }); }
    if (focus === "mode") app.querySelector(`[data-mode="${state.mode}"]`).focus();
    if (focus === "tiles") app.querySelector(".tile").focus();
  }

  function sync() {
    const p = new URLSearchParams(location.search);
    state.to ? p.set("to", state.to) : p.delete("to");
    state.mode === "from" ? p.delete("dir") : p.set("dir", state.mode);
    history.replaceState(null, "", location.pathname + (p.toString() ? "?" + p : ""));
  }

  app.addEventListener("click", (e) => {
    const t = e.target.closest("[data-to],[data-mode],[data-change]");
    if (!t) return;
    if (t.dataset.to) { state.to = t.dataset.to; state.open = false; sync(); render(true, "answer"); }
    else if (t.dataset.mode) { state.mode = t.dataset.mode; if (!MODES[state.mode].places.includes(state.to)) state.to = null; sync(); render(!!state.to, "mode"); }
    else { state.open = !state.open; render(false, state.open ? "tiles" : null); }
  });

  function tick() {
    const c = app.querySelector("[data-clock]");
    if (c) c.textContent = window.B.hhmm(window.B.nowMin());
    // shortcut: only the "next bus" blocks refresh each minute; open timetables keep their old "next" row until re-picked.
    live.forEach((b) => { const el = document.getElementById(b.id); if (el) el.innerHTML = b.render(); });
    if (!state.to) { const b = app.querySelector(".result"); if (b) b.innerHTML = boardList(); }
  }

  render(!!state.to);
  everyMinute(tick);
  selfCheck();
})();
