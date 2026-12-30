// Home: a departures board for one place. Static render first; the live layer only adds "next", countdown and motion.
(function () {
  "use strict";
  const C = window.PBRCore, P = window.PBRPage, D = window.PBR;
  const { T, S, esc, fill, isStatic } = P;
  const app = document.getElementById("app");
  let from = C.place(P.q.get("from")).id;
  let prevNext = null;

  const time = (m, cls) => `<time class="${cls || ""}" datetime="${C.hhmm(m)}">${C.hhmm(m)}</time>`;
  const waitText = (w) => (w === 0 ? S.due : fill(S.in, { t: P.dur(w) }));
  const toPlace = (s) => fill(esc(T.ui.toPlace), { place: P.stopHtml(s.dest) });
  const fact = (k, v, cls) => `<div class="fact ${cls || ""}"><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
  const doubt = () => `<span class="tag tag-warn">${P.ICON.warn}${esc(S.doubtful)}</span>`;

  /** Where to stand: the route's boarding sentence where it describes this stop, else the stop's own name. */
  const standing = (s) => (s.board ? esc(T.routes[s.route.id].boarding) : `${P.stopHtml(s.stop)} ${P.stopAlt(s.stop)}`);
  const head = (s, tag) => `<header class="livery" ${P.livery(s.route)}>${P.ICON.bus}<h2><a class="stretch" id="go-${s.key}" href="${P.routeHref(s)}">${esc(T.routes[s.route.id].name)}</a></h2>${tag ? `<span class="tag">${esc(tag)}</span>` : ""}</header>`;
  const goes = (s) => `<p class="goes"><b>${toPlace(s)}</b>${s.fromStart && s.dir === "outbound" ? `<span>${esc(T.routes[s.route.id].summary)}</span>` : ""}</p>`;
  const calls = (s, dep) => (dep && dep.after ? `<ul class="calls" aria-label="${esc(T.ui.stopTimes)}">${dep.after.map((t, i) => (t == null ? "" : `<li>${P.stopByEn(s.route, s.calls[i])} ${time(t)}</li>`)).join("")}</ul>` : "");
  const common = (s) => fact(T.ui.boarding, standing(s), "wide") + fact(T.ui.fare, esc(P.fareText(s.route)));
  const checked = (s) => fact(T.ui.checked, esc(P.dateText(s.route.lastVerified)));

  function liveCard(s, st, hero) {
    const d = st.next, after = s.deps.slice(st.i + 1, st.i + 3);
    // progress = the last hour before the departure draining away, same scale on every card; never a bus position
    const span = 60;
    return `<article class="svc ${hero ? "hero" : ""} ${d.doubtful ? "is-doubt" : ""}" data-key="${s.key}">
      ${head(s, hero ? S.next : st.last ? T.ui.last : "")}
      <div class="when"><span class="big num">${P.digits(C.hhmm(d.t), s.key + "t")}</span>
        <p class="count ${st.wait === 0 ? "due" : ""}">${st.wait > 0 && st.wait < 60 ? `<span class="sr">${esc(waitText(st.wait))}</span><span aria-hidden="true">${fill(esc(S.in), { t: fill(esc(T.ui.minutes), { n: `<b class="num">${P.digits(String(st.wait), s.key + "w").replace(/<span class="sr">.*?<\/span>/, "")}</b>` }) })}</span>` : esc(waitText(st.wait))}</p>
        ${d.doubtful ? doubt() : hero && st.last ? `<span class="tag tag-line">${esc(S.lastToday)}</span>` : ""}</div>
      <div class="prog" aria-hidden="true" data-dep="${d.t}" data-span="${span}"><i></i></div>
      ${goes(s)}
      <dl class="facts">${common(s)}${after.length ? fact(S.then, after.map((a) => time(a.t) + (a.doubtful ? " " + doubt() : "")).join(" · ")) : ""}${checked(s)}</dl>
      ${hero ? calls(s, d) : ""}${P.warnings(s.route)}</article>`;
  }

  function endedCard(s, st) {
    return `<article class="svc ended" data-key="${s.key}">${head(s, S.finished)}
      <div class="when"><p class="lbl">${esc(st.tomorrow ? S.firstTomorrow : S.firstToday)}</p><span class="mid num">${time(st.first.t)}</span><p class="count">${esc(waitText(st.wait))}</p></div>
      ${goes(s)}<dl class="facts">${common(s)}${checked(s)}</dl>${P.warnings(s.route)}</article>`;
  }

  function staticCard(s) {
    const a = s.deps[0], z = s.deps[s.deps.length - 1];
    return `<article class="svc" data-key="${s.key}">${head(s)}
      <div class="when span"><p><span class="lbl">${esc(T.ui.first)}</span><span class="mid num">${time(a.t)}</span></p><p><span class="lbl">${esc(T.ui.last)}</span><span class="mid num">${time(z.t)}</span>${z.doubtful ? doubt() : ""}</p></div>
      ${goes(s)}<dl class="facts">${common(s)}${fact(T.ui.departures, esc(fill(T.ui.departuresCount, { n: s.deps.length })))}${checked(s)}</dl>${P.warnings(s.route)}</article>`;
  }

  /** Frequency-only loop: say how often and when, plus running / not running. No invented departure times. */
  function loopCard(s, ns) {
    const f = s.route.frequency, state = isStatic ? "" : { before: fill(S.starts, { t: f.start }), running: S.running, after: S.finished }[C.loopState(s.route, ns)];
    return `<article class="svc hero" data-key="${s.key}">${head(s, state)}
      <div class="when"><span class="mid num">${esc(fill(T.ui.every, { n: f.every }))}</span><p class="count">${esc(fill(T.ui.hours, f))}</p></div>
      <p class="goes"><b>${esc(T.routes[s.route.id].summary)}</b></p>
      <dl class="facts">${common(s)}${checked(s)}</dl><p class="note">${esc(T.routes[s.route.id].note)}</p>${P.warnings(s.route)}</article>`;
  }

  function listRows(rows) {
    const li = (x) => `<li data-key="${x.s.key}-${x.d.t}"><time class="num" datetime="${C.hhmm(x.d.t)}">${P.digits(C.hhmm(x.d.t), "")}</time><span class="dot" ${P.livery(x.s.route)}></span><span class="who"><b>${esc(T.routes[x.s.route.id].name)}</b><span>${toPlace(x.s)}</span></span><span class="fare">${x.d.doubtful ? doubt() : esc(P.fareText(x.s.route))}</span></li>`;
    const top = rows.slice(0, 8), rest = rows.slice(8);
    return `<ol class="later">${top.map(li).join("")}</ol>${rest.length ? `<details class="more"><summary>${esc(fill(S.showAll, { n: rows.length }))}</summary><ol class="later">${rest.map(li).join("")}</ol></details>` : ""}`;
  }

  function lateText() {
    const last = (id) => D.routes.find((r) => r.id === id).schedules.outbound.times.slice(-1)[0];
    return fill(T.pages.airport.lateText, { p1last: last("P1"), p2last: last("P2"), p3last: last("P3") });
  }

  function board(ns) {
    const svcs = C.servicesFrom(from);
    const loops = svcs.filter((s) => s.loop), timed = svcs.filter((s) => !s.loop);
    const all = timed.flatMap((s) => s.deps.map((d) => ({ s, d }))).sort((a, b) => a.d.t - b.d.t);
    if (isStatic) return { cards: loops.map((s) => loopCard(s, ns)).join("") + timed.map(staticCard).join(""), list: all, listTitle: T.ui.departures };
    const st = timed.map((s) => ({ s, st: C.status(s, ns) }));
    // soonest first, but a departure the operator contradicts never takes the top spot from a confirmed one
    const live = st.filter((x) => !x.st.ended).sort((a, b) => !!a.st.next.doubtful - !!b.st.next.doubtful || a.st.next.t - b.st.next.t);
    const ended = st.filter((x) => x.st.ended).sort((a, b) => a.st.first.t - b.st.first.t);
    let cards = loops.map((s) => loopCard(s, ns)).join("");
    if (!live.length && ended.length) {
      const e = ended[0];
      cards += `<section class="over"><h2>${esc(S.noMore)}</h2>
        <div class="when"><p class="lbl full">${esc(e.st.tomorrow ? S.firstTomorrow : S.firstToday)} · ${esc(T.routes[e.s.route.id].name)}</p><span class="big num">${time(e.st.first.t)}</span><p class="count">${esc(waitText(e.st.wait))}</p></div>
        ${from === "airport" ? `<p class="late">${esc(lateText())}</p>` : ""}</section>`;
    }
    cards += live.map((x, i) => liveCard(x.s, x.st, i === 0)).join("") + ended.map((x) => endedCard(x.s, x.st)).join("");
    // late runs that already left this place's routes but are still calling at stops further on
    const road = live.length ? [] : [...new Set(timed.map((s) => s.route))].flatMap((r) => ["outbound", "inbound"].flatMap((d) => C.onRoad(r, d, ns).map((x) => ({ r, x }))));
    if (road.length) cards += `<section class="roadbox"><h2>${esc(S.onRoad)}</h2>${road.map(({ r, x }) => `<div class="road"><p>${esc(T.routes[r.id].name)}, ${esc(fill(S.left, { t: C.hhmm(x.left) }))}</p><ul class="calls">${x.ahead.map((a) => `<li>${P.stopByEn(r, a.stop)} ${time(a.t)}</li>`).join("")}</ul></div>`).join("")}</section>`;
    const upcoming = all.filter((x) => x.d.t >= ns);
    return { cards, list: upcoming.length ? upcoming : all, listTitle: upcoming.length ? S.later : T.ui.departures, next: live[0] };
  }

  function roster() {
    return `<section class="roster" aria-labelledby="r-h"><h2 id="r-h">${esc(T.home.rosterTitleA)} <em>${esc(T.home.rosterTitleB)}</em></h2><p class="lead">${esc(T.home.rosterLead)}</p><ul>${D.routes.map((r) => {
      const t = T.routes[r.id], o = r.schedules.outbound;
      return `<li class="rt"><span class="chip" ${P.livery(r)}>${P.ICON.bus}</span><div><h3><a class="stretch" id="rt-${r.id}" href="${P.href("route.html", { r: r.id })}">${esc(t.name)}</a></h3><p>${esc(t.summary)}</p>
        <p class="meta">${esc(P.fareText(r))} · ${o ? `${time(C.toMin(o.times[0]))}–${time(C.toMin(o.times[o.times.length - 1]))}` : `${esc(fill(T.ui.every, { n: r.frequency.every }))}, ${esc(fill(T.ui.hours, r.frequency))}`} · ${esc(fill(T.ui.lastChecked, { date: P.dateText(r.lastVerified) }))}</p>${P.warnings(r)}</div></li>`;
    }).join("")}</ul></section>`;
  }

  function render(nowMin) {
    const ns = C.serviceNow(nowMin), b = board(ns), pl = C.place(from);
    const before = new Map([...app.querySelectorAll(".svc[data-key]")].map((el) => [el.dataset.key, el.getBoundingClientRect().top]));
    const firstRow = app.querySelector(".later li");
    const more = app.querySelector("details.more"), wasOpen = more && more.open;
    P.keepFocus(app, () => { app.innerHTML = `${P.masthead()}<main id="main"><section class="board" aria-labelledby="b-h">
      <div class="top"><h1 id="b-h">${esc(isStatic ? T.ui.departures : S.h1)}</h1>${isStatic ? "" : `<p class="clock"><span class="num">${P.digits(C.hhmm(nowMin), "clock")}</span> ${esc(S.phuketTime)}</p>`}</div>
      <nav class="from" aria-label="${esc(S.from)}"><ul><li class="lbl" aria-hidden="true">${esc(S.from)}</li>${C.PLACES.map((p) => `<li><a id="from-${p.id}" data-from="${p.id}" href="${P.href("home.html", { from: p.id })}"${p.id === from ? ' aria-current="true"' : ""}>${esc(p.label(T, S))}</a></li>`).join("")}</ul></nav>
      <p class="honest">${esc(isStatic ? S.staticNote : S.honest)}</p>
      <div class="cols"><div class="cards">${b.cards}</div>
      ${b.list.length ? `<section class="today" aria-labelledby="t-h"><h2 id="t-h">${esc(b.listTitle)} <span>· ${esc(pl.label(T, S))}</span></h2>${listRows(b.list)}</section>` : ""}</div>
      </section>${roster()}</main>${P.footer()}`; });
    if (wasOpen && app.querySelector("details.more")) app.querySelector("details.more").open = true;
    progress(P.nowSec());
    const cur = app.querySelector(".from [aria-current]"), row = cur.closest("ul");
    if (cur.offsetLeft + cur.offsetWidth > row.scrollLeft + row.clientWidth || cur.offsetLeft < row.scrollLeft) row.scrollLeft = cur.offsetLeft - 60;
    if (isStatic) return;
    // one polite announcement, only when the next bus itself changes
    const nk = b.next ? b.next.s.key + b.next.st.next.t : "none";
    if (prevNext && prevNext !== nk && b.next) document.getElementById("say").textContent = `${S.next}: ${T.routes[b.next.s.route.id].name} ${C.hhmm(b.next.st.next.t)}`;
    const changed = prevNext && prevNext !== nk;
    prevNext = nk;
    P.rollDigits(app);
    if (P.reduced || !changed) return;
    // a bus has left: its row slides out of the list, and the cards settle into their new order
    if (firstRow) {
      const ghost = firstRow.cloneNode(true), ol = app.querySelector(".later");
      ghost.className = "leaving"; ghost.setAttribute("aria-hidden", "true");
      ol.prepend(ghost);
      ghost.addEventListener("animationend", () => ghost.remove());
    }
    app.querySelectorAll(".svc[data-key]").forEach((el) => {
      const was = before.get(el.dataset.key), dy = was == null ? 0 : was - el.getBoundingClientRect().top;
      if (dy) el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], { duration: 520, easing: "cubic-bezier(.2,.7,.2,1)" });
    });
  }

  /** Calm cue: the bar fills as the departure gets closer. */
  function progress(sec) {
    const ns = C.serviceNow(Math.floor(sec / 60)) + (sec % 60) / 60;
    app.querySelectorAll(".prog").forEach((el) => {
      const left = +el.dataset.dep - ns, span = +el.dataset.span;
      el.firstChild.style.width = Math.max(0, Math.min(1, 1 - left / span)) * 100 + "%";
    });
  }

  // The place picker is real links; this only saves a page load on a weak signal.
  app.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-from]");
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    from = a.dataset.from; prevNext = null;
    history.replaceState(null, "", a.href);
    P.q.set("from", from);
    render(Math.floor(P.nowSec() / 60));
  });
  P.everyMinute(render, isStatic ? null : progress);
})();
