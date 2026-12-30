// Route page: next departure on top, then the whole timetable with the past dimmed, then times at each stop.
(function () {
  "use strict";
  const C = window.PBRCore, P = window.PBRPage;
  const { T, S, esc, fill, isStatic } = P;
  const app = document.getElementById("app");
  const r = C.route(P.q.get("r")) || C.route("P1");
  const t = T.routes[r.id];
  const dirs = ["outbound", "inbound"].filter((k) => r.schedules[k]);
  const dir = P.q.get("dir") === "in" && dirs.includes("inbound") ? "inbound" : "outbound";
  const stops = C.dirStops(r, dir);
  const rr = dirs.length ? C.runs(r, dir) : null;
  document.title = `${t.name} · ${T.site.name}`;

  // Every run in this direction. With a stop-time matrix a run may start part-way (first non-empty cell).
  const deps = !dirs.length ? [] : rr
    ? rr.runs.map((run) => { const c = run.findIndex((x) => x != null); return { t: run[c], col: c, run }; }).sort((a, b) => a.t - b.t)
    : C.service(r.id, dir, stops[0].en).deps;
  if (rr && (r.flags || []).includes("lastBusConflict") && dir === "outbound") deps[deps.length - 1].doubtful = true;
  let first = true;
  let sel = null; // run picked by hand; null = follow the next bus

  const time = (m, cls) => `<time class="${cls || ""}" datetime="${C.hhmm(m)}">${cls === "num" ? P.digits(C.hhmm(m), "") : C.hhmm(m)}</time>`;
  const waitText = (w) => (w === 0 ? S.due : fill(S.in, { t: P.dur(w) }));
  const fact = (k, v, cls) => `<div class="fact ${cls || ""}"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
  const doubt = () => `<span class="tag tag-warn">${P.ICON.warn}${esc(S.doubtful)}</span>`;
  const dirLabel = (k) => (r.airport ? (k === "outbound" ? T.ui.fromAirport : T.ui.toAirport) : fill(esc(T.ui.toPlace), { place: P.stopHtml(C.dirStops(r, k).slice(-1)[0]) }));
  const startNote = (d) => (d.col ? `<span class="startat">${fill(esc(S.startsAt), { stop: P.stopByEn(r, rr.stops[d.col]) })}</span>` : "");
  // the boarding sentence describes the first outbound stop (P4's covers both ends); otherwise name the stop this run starts from
  const standing = (d) => {
    const s = d && d.col ? C.findStop(r, rr.stops[d.col]) : stops[0];
    return (dir === "outbound" || r.id === "P4") && s === stops[0] ? esc(t.boarding) : `${P.stopHtml(s)} ${P.stopAlt(s)}`;
  };
  const facts = (d) => `<dl class="facts">${fact(T.ui.boarding, standing(d), "wide")}${fact(T.ui.fare, esc(P.fareText(r)))}${fact(T.ui.checked, esc(P.dateText(r.lastVerified)))}${fact(T.ui.payment, esc(r.payment.map((k) => T.payment[k]).join(" · ")), "wide")}</dl>`;
  const gps = () => (t.liveGps ? `<p class="note gps">${P.ICON.pin}<span>${esc(t.liveGps)}</span></p>` : "");

  function nextPanel(ns, st) {
    const title = `<header class="livery" ${P.livery(r)}>${P.ICON.bus}<h2>${isStatic ? esc(T.ui.departures) : esc(S.next)} · ${dirs.length ? dirLabel(dir) : esc(t.nickname)}</h2></header>`;
    if (!dirs.length) {
      const f = r.frequency, state = isStatic ? "" : { before: fill(S.starts, { t: f.start }), running: S.running, after: S.finished }[C.loopState(r, ns)];
      return `<section class="svc hero">${title}<div class="when"><span class="mid num">${esc(fill(T.ui.every, { n: f.every }))}</span><p class="count">${esc(fill(T.ui.hours, f))}${state ? ` · <b>${esc(state)}</b>` : ""}</p></div>${facts()}<p class="note">${esc(t.note)}</p>${P.warnings(r)}</section>`;
    }
    let when;
    if (isStatic) {
      const z = deps[deps.length - 1];
      when = `<div class="when span"><p><span class="lbl">${esc(T.ui.first)}</span><span class="mid num">${time(deps[0].t)}</span>${startNote(deps[0])}</p><p><span class="lbl">${esc(T.ui.last)}</span><span class="mid num">${time(z.t)}</span>${z.doubtful ? doubt() : ""}</p></div>`;
    } else if (st.ended) {
      const road = C.onRoad(r, dir, ns);
      when = `<div class="when"><p class="lbl full">${esc(S.noMore)} · ${esc(st.tomorrow ? S.firstTomorrow : S.firstToday)}</p><span class="mid num">${time(st.first.t)}</span><p class="count">${esc(waitText(st.wait))}</p></div>
        ${road.map((x) => `<div class="road"><p><b>${esc(S.onRoad)}:</b> ${esc(fill(S.left, { t: C.hhmm(x.left) }))}</p><ul class="calls">${x.ahead.map((a) => `<li>${P.stopByEn(r, a.stop)} ${time(a.t)}</li>`).join("")}</ul></div>`).join("")}`;
    } else {
      const d = st.next, span = 60;
      when = `<div class="when ${d.doubtful ? "is-doubt" : ""}"><span class="big num">${P.digits(C.hhmm(d.t), "t")}</span>
        <p class="count ${st.wait === 0 ? "due" : ""}">${esc(waitText(st.wait))}</p>${d.doubtful ? doubt() : st.last ? `<span class="tag tag-line">${esc(S.lastToday)}</span>` : ""}${startNote(d)}</div>
        <div class="prog" aria-hidden="true" data-dep="${d.t}" data-span="${span}"><i></i></div>`;
    }
    return `<section class="svc hero">${title}${when}${facts(!isStatic && !st.ended ? st.next : null)}${gps()}${P.warnings(r)}</section>`;
  }

  function timetable(ns, st, cur) {
    if (!dirs.length) return "";
    const note = dir === "outbound" ? t.noteOut : t.noteIn;
    const cell = (d, i) => {
      const past = !isStatic && d.t < ns, nx = !isStatic && !st.ended && i === st.i;
      const inner = `${time(d.t, "num")}${nx ? `<span class="mark">${esc(S.next)}</span>` : ""}${d.doubtful ? `<span class="mark warnmark">${esc(S.doubtful)}</span>` : ""}${d.col ? `<span class="mark">${P.stopByEn(r, rr.stops[d.col])}</span>` : ""}`;
      const cls = `${past ? "past" : ""} ${nx ? "nx" : ""}`;
      return `${nx ? `<li class="nowmark" aria-hidden="true"><span>${esc(S.now)} ${C.hhmm(ns)}</span></li>` : ""}<li class="${cls}">${rr ? `<button type="button" id="dep-${i}" data-i="${i}" aria-pressed="${i === cur}" aria-controls="journey">${inner}</button>` : `<span class="cellbox">${inner}</span>`}</li>`;
    };
    return `<section class="tt" aria-labelledby="tt-h"><h2 id="tt-h">${esc(T.ui.departures)} <span>· ${esc(fill(T.ui.departuresCount, { n: deps.length }))}</span></h2>
      ${rr ? `<p class="hint">${esc(S.tapTime)}</p>` : ""}<ol class="grid">${deps.map(cell).join("")}</ol>${note ? `<p class="note">${esc(note)}</p>` : ""}</section>`;
  }

  function journey(ns, cur) {
    if (!rr) return "";
    const d = deps[cur];
    return `<section class="journey" id="journey" aria-labelledby="j-h"><h2 id="j-h">${esc(S.journey)} <span>· ${C.hhmm(d.t)}</span></h2>
      <ol class="line" ${P.livery(r)}>${d.run.map((m, i) => (m == null ? "" : `<li class="${!isStatic && m < ns ? "past" : ""}">${time(m, "num")}<span class="st">${P.stopByEn(r, rr.stops[i])} ${P.stopAlt(C.findStop(r, rr.stops[i]))}</span></li>`)).join("")}</ol>
      <p class="note">${esc(T.ui.stopTimesNote)}</p></section>`;
  }

  function table(ns, st, cur) {
    if (!rr) return "";
    const row = (d, i) => {
      const nx = !isStatic && !st.ended && i === st.i;
      return `${nx ? `<tr class="nowrow"><td colspan="${rr.stops.length}">${esc(S.now)} ${C.hhmm(ns)}</td></tr>` : ""}<tr class="${!isStatic && d.t < ns ? "past" : ""} ${nx ? "nx" : ""} ${i === cur ? "cur" : ""}">${d.run.map((m, c) => {
        const v = m == null ? `<span aria-hidden="true">–</span><span class="sr">${esc(T.ui.notPosted)}</span>` : time(m);
        return c === 0 ? `<th scope="row">${v}${nx ? ` <span class="mark">${esc(S.next)}</span>` : ""}</th>` : `<td>${v}</td>`;
      }).join("")}</tr>`;
    };
    return `<section class="stoptable" aria-labelledby="st-h"><h2 id="st-h">${esc(T.ui.stopTimes)}</h2>
      <div class="scroll" id="scroll" role="region" aria-labelledby="st-h" tabindex="0"><table><thead><tr>${rr.stops.map((en) => `<th scope="col">${P.stopByEn(r, en)} ${P.stopAlt(C.findStop(r, en))}</th>`).join("")}</tr></thead><tbody>${deps.map(row).join("")}</tbody></table></div></section>`;
  }

  function info() {
    const maps = (s) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.en + ", Phuket")}`;
    return `<section class="info" aria-labelledby="i-h"><h2 id="i-h">${esc(S.allStops)} <span>· ${stops.length}</span></h2>
      <ol class="stops" ${P.livery(r)}>${stops.map((s) => `<li><a href="${maps(s)}" target="_blank" rel="nofollow noopener">${P.stopHtml(s)} ${P.stopAlt(s)}</a></li>`).join("")}</ol><p class="note">${esc(T.ui.tapStop)}</p>
      <dl class="facts plain">${r.dayPasses ? fact(T.ui.dayPasses, esc(r.dayPasses.map((p) => fill(T.ui.dayPass, p)).join(" · ")), "wide") : ""}${r.childFree ? fact(T.ui.fare, esc(fill(T.ui.childFree, { age: r.childFree })), "wide") : ""}
      ${fact(T.ui.operator, esc(r.operator), "wide")}${fact(T.ui.sources, r.sources.map((u) => `<a href="${esc(u)}" rel="nofollow noopener">${esc(u.replace(/^https?:\/\/(www\.)?/, "").replace(/[/?].*$/, (m) => (m.length > 24 ? "/…" : m)).replace(/\/$/, ""))}</a>`).join(" · "), "wide")}</dl></section>`;
  }

  function render(nowMin) {
    const ns = C.serviceNow(nowMin), st = deps.length ? C.status({ deps }, ns) : {};
    const cur = sel != null ? sel : isStatic || st.ended || !deps.length ? 0 : st.i;
    const sc = document.getElementById("scroll");
    const left = sc ? sc.scrollLeft : 0, top = sc ? sc.scrollTop : 0;
    P.keepFocus(app, () => { app.innerHTML = `${P.masthead()}<main id="main" class="route">
      <p class="crumb"><a href="${P.href("home.html")}"><span aria-hidden="true">←</span> ${esc(T.ui.allRoutes)}</a>${isStatic ? "" : `<span class="clock"><span class="num">${P.digits(C.hhmm(nowMin), "clock")}</span> ${esc(S.phuketTime)}</span>`}</p>
      <header class="rhead"><span class="chip" ${P.livery(r)}>${P.ICON.bus}</span><div><h1>${esc(t.name)}</h1><p>${esc(t.summary)}</p></div></header>
      ${dirs.length > 1 ? `<nav class="dirs" aria-label="${esc(T.ui.route)}">${dirs.map((k) => `<a href="${P.href("route.html", { r: r.id, dir: k === "inbound" ? "in" : null })}"${k === dir ? ' aria-current="true"' : ""}>${dirLabel(k)}</a>`).join("")}</nav>` : ""}
      <p class="honest">${esc(isStatic ? S.staticNote : S.honest)}</p>
      <div class="rcols"><div class="rside">${nextPanel(ns, st)}${journey(ns, cur)}</div><div class="rmain">${timetable(ns, st, cur)}${table(ns, st, cur)}</div></div>
      ${info()}</main>${P.footer()}`; });
    const box = document.getElementById("scroll"), nowRow = app.querySelector(".nowrow");
    if (box) box.scrollLeft = left;
    // open the big table at "now" instead of at the first bus of the morning
    if (box) box.scrollTop = first && nowRow ? nowRow.offsetTop - box.querySelector("thead").offsetHeight : top;
    first = false;
    progress(P.nowSec());
    if (!isStatic) P.rollDigits(app);
  }

  function progress(sec) {
    const ns = C.serviceNow(Math.floor(sec / 60)) + (sec % 60) / 60;
    app.querySelectorAll(".prog").forEach((el) => {
      el.firstChild.style.width = Math.max(0, Math.min(1, 1 - (+el.dataset.dep - ns) / +el.dataset.span)) * 100 + "%";
    });
  }

  app.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (!b) return;
    sel = +b.dataset.i;
    render(Math.floor(P.nowSec() / 60));
    const j = document.getElementById("journey"), box = j.getBoundingClientRect();
    if (box.bottom < 0 || box.top > innerHeight) j.scrollIntoView({ behavior: P.reduced ? "auto" : "smooth", block: "start" });
  });
  P.everyMinute(render, isStatic ? null : progress);
})();
