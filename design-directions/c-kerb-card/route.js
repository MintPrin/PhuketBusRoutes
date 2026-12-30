// Route page for the Phuket Smart Bus (P1): kerb card, where to get off, timetable, the way back.
(() => {
  const { D, S, esc, fill, route, mins, duration, typicalRide, findStop, stopLabel } = K;
  const r = route("P1"), t = D.routes.P1, AIRPORT = r.stops[0].en;
  const out = r.stopTimes.outbound, inb = r.stopTimes.inbound;
  // Area -> stop pairs mirror AREAS in src/components/pages/RoutePage.astro (not in data.js).
  const AREAS = [["surin", "Surin Beach"], ["kamala", "Kubor Kamala"], ["patong", "Patong Provincial Electricity Authority"], ["karon", "Karon Circle"], ["kata", "Kata Night Plaza"], ["rawai", "Rawai Beach"]];
  AREAS.forEach(([, s]) => { if (!out.stops.includes(s)) throw new Error("Area stop missing from stopTimes: " + s); });
  const outboundNames = new Set(r.stops.map((s) => s.en));

  const off = AREAS.map(([k, s]) => `<li class="off">
      <div class="off__txt"><h3 class="off__area">${esc(D.areas[k])}</h3><p class="off__stop">${stopLabel(findStop(r, s))}</p>
      <p class="off__time"><strong>${esc(duration(typicalRide(r, "outbound", AIRPORT, s)))}</strong> <span class="off__arr" data-arr="${esc(s)}"></span></p></div>
      ${K.driverBtn("P1", s, "btn btn--line btn--sm")}
    </li>`).join("");

  const back = inb.stops.filter((s) => s !== AIRPORT).map((s) => {
    const col = inb.rows.map((row) => row[inb.stops.indexOf(s)]).filter(Boolean);
    const diff = !outboundNames.has(s);
    return `<li class="off${diff ? " off--diff" : ""}">
      <div class="off__txt"><h3 class="off__area">${stopLabel(findStop(r, s))}</h3>
      ${diff ? `<p class="badge">${esc(S.differentStop)}</p><p class="off__stop">${esc(D.pages.patong.faq[1].a)}</p>` : ""}
      <p class="off__time"><strong>${esc(duration(typicalRide(r, "inbound", s, AIRPORT)))}</strong> ${esc(S.rideToAirport)}</p>
      <p class="off__fl">${esc(D.ui.first)} <strong>${col[0]}</strong> · ${esc(D.ui.last)} <strong>${col.at(-1)}</strong><span class="off__arr" data-back="${esc(s)}"></span></p></div>
    </li>`;
  }).join("");

  const table = (dir) => {
    const st = r.stopTimes[dir];
    return `<details class="times"><summary>${esc(D.ui.stopTimes)}</summary><p class="note">${esc(D.ui.stopTimesNote)}</p>
      <div class="scroll" tabindex="0" role="region" aria-label="${esc(D.ui.stopTimes)}"><table data-table="${dir}">
      <thead><tr>${st.stops.map((s) => `<th scope="col">${stopLabel(findStop(r, s))}</th>`).join("")}</tr></thead>
      <tbody>${st.rows.map((row) => `<tr data-t="${row.find(Boolean)}">${row.map((c, i) => (i === 0 ? `<th scope="row">${c || "–"}</th>` : `<td>${c || "–"}</td>`)).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  };
  const panel = (dir, label, note) => `<div class="panel" id="tt-${dir}" data-panel="${dir}"><h3 class="panel__h">${esc(label)} <span>${esc(fill(D.ui.departuresCount, { n: r.schedules[dir].times.length }))}</span></h3>
      ${K.timeGrid(r, dir)}<p class="note">${esc(note)}</p>${table(dir)}</div>`;

  document.title = D.pages.P1.h1;
  document.getElementById("app").innerHTML = `${K.topbar("route")}
  <main id="main" class="routepage" style="${K.livery(r)}">
    <div class="routepage__card">
      <h1 class="routepage__h1">${esc(D.pages.P1.h1)}</h1>
      ${K.kerbCard(r, { h: "h2", link: false, full: true })}
      <p class="lineup__note">${esc(D.pages.P1.faq[4].a)}</p>
    </div>
    <div class="routepage__rest">
      <section class="block" id="off" aria-labelledby="off-h">
        <h2 id="off-h" class="block__h">${esc(D.pages.P1.areasTitle)}</h2>
        <ol class="rail">${off}</ol>
      </section>
      <section class="block" id="times" aria-labelledby="times-h">
        <h2 id="times-h" class="block__h">${esc(S.timetable)}</h2>
        <div class="toggle" role="group" aria-label="${esc(D.ui.departures)}">
          <button type="button" aria-pressed="true" data-dir="outbound">${esc(D.ui.fromAirport)}</button>
          <button type="button" aria-pressed="false" data-dir="inbound">${esc(D.ui.toAirport)}</button>
        </div>
        ${panel("outbound", D.ui.fromAirport, t.noteOut)}${panel("inbound", D.ui.toAirport, t.noteIn)}
        <p class="note">${esc(S.scheduledNote)} ${esc(t.liveGps)}</p>
      </section>
      <section class="block" id="back" aria-labelledby="back-h">
        <h2 id="back-h" class="block__h">${esc(S.wayBack)}</h2>
        <p class="block__sub">${esc(S.wayBackSub)}</p>
        <ul class="rail rail--back">${back}</ul>
        ${K.driverBtn("P1", AIRPORT, "btn btn--line")}
      </section>
      <section class="block" aria-labelledby="pass-h">
        <h2 id="pass-h" class="block__h">${esc(D.ui.dayPasses)}</h2>
        <ul class="passes">${r.dayPasses.map((p) => `<li>${esc(fill(D.ui.dayPass, p))}</li>`).join("")}</ul>
        <p class="note">${esc(D.ui.operator)}: ${esc(r.operator.replace(/\.$/, ""))}. ${esc(K.checkedText(r).replace(/\.$/, ""))}.</p>
      </section>
      ${K.footer()}
    </div>
  </main>
  <div class="bar">${K.driverBtn("P1", "", "btn btn--ink btn--big")}<a class="btn btn--line" href="#times">${esc(S.jumpTimes)}</a></div>`;
  K.boot("route");

  // Direction toggle is not clock-dependent, but with ?static=1 (no-JS stand-in) both directions stay stacked.
  if (!K.STATIC) {
    const show = (dir) => {
      document.querySelectorAll("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== dir; });
      document.querySelectorAll("[data-dir]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.dir === dir)));
    };
    document.documentElement.classList.add("has-toggle");
    document.querySelectorAll("[data-dir]").forEach((b) => b.addEventListener("click", () => show(b.dataset.dir)));
    show("outbound");
  }

  K.startLive((now) => {
    const st = K.nextState(r.schedules.outbound.times, now);
    const rowOut = st.kind === "after" ? null : out.rows.find((row) => row[0] === st.time);
    document.querySelectorAll("[data-arr]").forEach((el) => {
      el.textContent = rowOut ? fill(S.arrives, { t: rowOut[out.stops.indexOf(el.dataset.arr)] }) : "";
    });
    document.querySelectorAll("[data-back]").forEach((el) => {
      const next = inb.rows.map((row) => row[inb.stops.indexOf(el.dataset.back)]).find((c) => c && mins(c) >= now);
      el.textContent = (next ? fill(S.nextHere, { t: next }) : S.noMore);
    });
    document.querySelectorAll("[data-table]").forEach((tb) => {
      const first = [...tb.querySelectorAll("tbody tr")].find((tr) => mins(tr.dataset.t) >= now);
      tb.querySelectorAll("tbody tr").forEach((tr) => tr.classList.toggle("is-next", tr === first));
    });
  });
})();
