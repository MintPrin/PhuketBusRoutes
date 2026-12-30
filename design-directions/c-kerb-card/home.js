// Home: "Just landed?" wayfinding sign, the three airport buses by colour, then the town buses.
(() => {
  const { P, D, S, esc, fill, route, AIRPORT_IDS } = K;
  const airport = AIRPORT_IDS.map(route), others = P.routes.filter((r) => !r.airport);
  const last = (id) => route(id).schedules.outbound.times.at(-1);
  const lateText = fill(D.pages.airport.lateText, { p1last: last("P1"), p2last: last("P2"), p3last: last("P3") });
  const fareShort = (r) => (r.fare.type === "flat" ? `${r.fare.amount}฿` : r.fare.type === "distance" || r.fare.type === "range" ? `${r.fare.min}–${r.fare.max}฿` : D.ui.unconfirmed);

  const row = (r) => {
    const t = r.schedules.outbound.times;
    return `<li><a class="row" href="#bus-${r.id}" style="${K.livery(r)}" data-card="${r.id}">
      <span class="row__bus">${K.busSvg(r)}</span>
      <strong class="row__colour">${esc(S.colour[r.id])}</strong>
      <span class="row__name">${esc(D.routes[r.id].name)}</span>
      <span class="row__next" data-row="${r.id}">${t[0]}–${K.timeHtml(r, "outbound", t.at(-1))}</span>
      <span class="row__to"><span class="row__fare">${esc(fareShort(r))}</span> ${K.goesTo(r.id).map(esc).join(" · ")}</span>
    </a></li>`;
  };

  document.getElementById("app").innerHTML = `${K.topbar("home")}
  <main id="main">
    <section class="hero">
      <div class="hero__say">
        <div class="hero__head"><h1>${esc(S.landed)}</h1><p class="clock" data-clock hidden></p></div>
        <div class="alert" id="alert" role="status" hidden></div>
        <div class="sign">
          <h2 class="tile">${esc(S.standHere)}</h2>
          <ul class="walk">${K.pieces(D.pages.airport.faq[3].a, false).map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
        </div>
      </div>
      <nav class="lineup" aria-labelledby="pick-h">
        <h2 id="pick-h" class="lineup__h">${esc(S.landedSub)}</h2>
        <ul>${airport.map(row).join("")}</ul>
        <p class="lineup__note">${esc(D.pages.P1.faq[4].a)}</p>
      </nav>
    </section>
    <section class="block" id="buses" aria-labelledby="buses-h">
      <h2 id="buses-h" class="block__h">${esc(D.pages.airport.tableTitle)}</h2>
      <div class="tickets tickets--3">${airport.map((r) => K.kerbCard(r)).join("")}</div>
    </section>
    <section class="block late" id="late" aria-labelledby="late-h">
      <h2 id="late-h" class="block__h">${esc(D.pages.airport.lateTitle)}</h2>
      <p>${esc(lateText)}</p>
    </section>
    <section class="block" aria-labelledby="else-h">
      <h2 id="else-h" class="block__h">${esc(S.elsewhere)}</h2>
      <p class="block__sub">${esc(S.elsewhereSub)}</p>
      <div class="tickets tickets--2">${others.map((r) => K.kerbCard(r)).join("")}</div>
    </section>
    ${K.footer()}
  </main>
  <div class="bar">${K.driverBtn("P1", "", "btn btn--ink btn--big")}<a class="btn btn--line" href="#buses">${esc(S.jumpBuses)}</a></div>`;
  K.boot("home");

  K.startLive((now) => {
    const states = airport.map((r) => K.nextState(r.schedules.outbound.times, now));
    document.querySelectorAll("[data-row]").forEach((el) => {
      const r = route(el.dataset.row), st = K.nextState(r.schedules.outbound.times, now);
      el.innerHTML = st.kind === "after"
        ? `<span class="row__none">${esc(S.noMore)}</span><span>${esc(S.firstTomorrow)} <b>${st.first}</b></span>`
        : `<strong>${K.timeHtml(r, "outbound", st.time)}</strong><span>${esc(K.waitText(st.wait))}</span>`;
      el.closest(".row").classList.toggle("is-near", st.kind !== "after" && st.wait <= 10);
      el.closest(".row").classList.toggle("is-done", st.kind === "after");
    });
    const alert = document.getElementById("alert");
    const allAfter = states.every((s) => s.kind === "after"), allBefore = states.every((s) => s.kind === "before");
    const html = allAfter ? `<strong>${esc(S.noMoreTonight)}</strong><span>${esc(lateText)}</span>` : allBefore ? `<strong>${esc(S.notStarted)}</strong>` : "";
    if (alert.dataset.html !== html) { alert.dataset.html = html; alert.innerHTML = html; } // only announce on change
    alert.hidden = !html;
    alert.classList.toggle("alert--late", allAfter);
    document.getElementById("late").hidden = allAfter;
  });
})();
