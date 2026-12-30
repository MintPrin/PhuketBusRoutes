// Kerb Card: shared data helpers, bus drawings, kerb-card markup, driver dialog, live layer.
// Every fact comes from window.PBR (../shared/data.js). Pages call K.render*() for the complete
// static page, then K.startLive() adds the clock-dependent layer unless ?static=1.
window.K = (() => {
  const P = window.PBR;
  const Q = new URLSearchParams(location.search);
  const lang = ["en", "th", "ru"].includes(Q.get("lang")) ? Q.get("lang") : "en";
  const D = P.i18n[lang];
  const TH = P.i18n.th;
  const S = window.KERB_STRINGS[lang];
  const STATIC = Q.get("static") === "1";
  const INK = "#0B1220";
  const NEAR_MIN = 10; // "the bus pulls up" threshold
  const AIRPORT_IDS = P.routes.filter((r) => r.airport).map((r) => r.id);
  // Boarding texts that read as a sequence (numbered walk). The others list separate boarding points.
  const WALK = { P1: true, P3: true };

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
  const route = (id) => P.routes.find((r) => r.id === id);
  const mins = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
  const gap = (a, b) => (mins(b) - mins(a) + 1440) % 1440;
  const thSpan = (s) => `<span lang="th">${esc(s)}</span>`;
  const stopLabel = (s) => (lang === "th" ? thSpan(s.th) : `${esc(s.en)} ${thSpan(s.th)}`);
  const findStop = (r, en) => [...r.stops, ...(r.stopsInbound || [])].find((s) => s.en === en) || { en, th: en };
  const allStops = (r) => [...r.stops, ...(r.stopsInbound || [])].filter((s, i, a) => a.findIndex((x) => x.en === s.en) === i);
  const langHref = (l) => { const q = new URLSearchParams(Q); q.set("lang", l); q.delete("show"); return "?" + q; };
  const pageHref = (file, hash = "") => { const q = new URLSearchParams(Q); q.delete("show"); q.delete("bus"); const s = q.toString(); return file + (s ? "?" + s : "") + hash; };

  function duration(min, d = D) {
    if (min < 60) return fill(d.ui.minutes, { n: min });
    if (min % 60 === 0) return fill(d.ui.hoursOnly, { h: min / 60 });
    return fill(d.ui.hoursMinutes, { h: Math.floor(min / 60), m: min % 60 });
  }
  function fareText(r, d = D) {
    const f = r.fare;
    if (f.type === "flat") return fill(d.ui.flatFare, { amount: f.amount });
    if (f.type === "distance") return fill(d.ui.distanceFare, { min: f.min, max: f.max });
    if (f.type === "range") return `${f.min}–${f.max}฿`;
    if (f.type === "free") return d.ui.free;
    return d.ui.unconfirmed; // never a number for an unconfirmed fare
  }
  // Same logic as typicalRide() in src/lib/routes.ts: most common gap between two matrix columns.
  function typicalRide(r, dir, from, to) {
    const st = r.stopTimes[dir];
    const a = st.stops.indexOf(from), b = st.stops.indexOf(to);
    if (a < 0 || b < 0) throw new Error(`Unknown stop ${from} or ${to} on ${r.id}`);
    const counts = new Map();
    for (const row of st.rows) if (row[a] && row[b]) counts.set(gap(row[a], row[b]), (counts.get(gap(row[a], row[b])) || 0) + 1);
    return [...counts.entries()].sort((x, y) => y[1] - x[1])[0][0];
  }
  const dateText = (iso) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso + "T00:00:00Z"));
  const checkedText = (r) => fill(D.ui.lastChecked, { date: dateText(r.lastVerified) });
  const goesTo = (id) => D.routes[id].summary.split(" → ").slice(1);

  // Break boarding text into glanceable pieces, only at boundaries that are in the text.
  // shortcut: heuristic splitter; the real site should store boarding steps as an array per language.
  function pieces(text, walk) {
    const re = lang === "th"
      ? /(?<=[\u0E00-\u0E7F0-9)])\s+(?=[\u0E00-\u0E7F])/
      : new RegExp("(?<=[.;])\\s+" + (walk ? "|\\s+" + { en: "and", ru: "и" }[lang] + "\\s+" : ""));
    const raw = text.split(re).map((s) => s.trim().replace(/[.;]$/, "")).filter(Boolean);
    // A Thai "if ..." clause (ถ้า) stays with the instruction that follows it.
    const out = raw.reduce((acc, p) => (acc.length && acc.at(-1).startsWith("ถ้า") && !acc.at(-1).includes(" ") ? [...acc.slice(0, -1), acc.at(-1) + " " + p] : [...acc, p]), []);
    const ok = out.length && out.every((p) => text.includes(p));
    return (ok ? out : [text]).map((p) => p[0].toUpperCase() + p.slice(1));
  }

  // WCAG contrast, used to choose ink or white on each livery block.
  function lum(hex) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  const onColor = (hex) => (contrast(hex, INK) >= contrast(hex, "#FFFFFF") ? INK : "#FFFFFF");
  // P3 runs white buses (operator photos, Nov 2026); the site colour for the line stays navy.
  const liv = (r) => (r.id === "P3" ? "#FFFFFF" : r.color);
  const livery = (r) => `--livery:${liv(r)};--on:${onColor(liv(r))}`;

  // A sketch of the bus colour, side view. No logos or lettering: it claims colour only.
  function busSvg(r) {
    const two = r.id === "P1"; // "light blue and white"
    return `<svg class="bus" viewBox="0 0 248 100" aria-hidden="true" focusable="false">
      <ellipse cx="124" cy="92" rx="112" ry="5" fill="${INK}" opacity=".16"/>
      <path d="M16 14h176c20 0 30 10 35 30l7 26v8c0 5-3 8-8 8H16c-5 0-8-3-8-8V22c0-5 3-8 8-8z" fill="${liv(r)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
      ${two ? `<path d="M9.5 58h222.6l1.4 12v8c0 4-2 6.500-6.500 6.500H16c-4 0-6.500-2.500-6.500-6.500z" fill="#fff"/><path d="M9.500 58h222" stroke="${INK}" stroke-width="2"/>` : `<path d="M9.5 66h224v12c0 4-2 6.500-6.500 6.500H16c-4 0-6.500-2.500-6.500-6.500z" fill="${INK}" opacity=".18"/>`}
      <g fill="#DCEBFA" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round">
        <rect x="18" y="24" width="30" height="24" rx="3"/><rect x="53" y="24" width="30" height="24" rx="3"/>
        <rect x="88" y="24" width="30" height="24" rx="3"/><rect x="123" y="24" width="30" height="24" rx="3"/>
        <path d="M186 24h10c11 0 17 6 20 16l3 12h-33z"/>
      </g>
      <rect x="159" y="24" width="21" height="56" rx="3" fill="#DCEBFA" stroke="${INK}" stroke-width="2.500"/>
      <path d="M169.500 24v56" stroke="${INK}" stroke-width="2"/>
      <path d="M24 30l10 12M59 30l10 12M94 30l10 12M129 30l10 12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
      <rect x="222" y="62" width="10" height="7" rx="2" fill="#FFD400" stroke="${INK}" stroke-width="2"/>
      <rect x="8" y="60" width="5" height="10" rx="1.500" fill="#E5484D"/>
      <path d="M218 30l12-5v14" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
      <g stroke="${INK}" stroke-width="3"><circle cx="58" cy="84" r="13" fill="#1F2937"/><circle cx="198" cy="84" r="13" fill="#1F2937"/></g>
      <circle cx="58" cy="84" r="5" fill="#E5E7EB"/><circle cx="198" cy="84" r="5" fill="#E5E7EB"/>
    </svg>`;
  }
  // Neutral pictogram for routes whose copy names no vehicle colour.
  const busGlyph = `<svg class="glyph" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><rect x="9" y="5" width="30" height="34" rx="6" fill="none" stroke="currentColor" stroke-width="3.500"/><path d="M9 24h30M15 12h18" stroke="currentColor" stroke-width="3.500" stroke-linecap="round"/><circle cx="16.500" cy="31.500" r="2.500" fill="currentColor"/><circle cx="31.500" cy="31.500" r="2.500" fill="currentColor"/><path d="M14 39v4M34 39v4" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>`;
  const stopPole = `<svg class="pole" viewBox="0 0 28 100" aria-hidden="true" focusable="false"><path d="M14 30v66" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><rect x="2" y="4" width="24" height="28" rx="5" fill="#FFD400" stroke="${INK}" stroke-width="3"/><rect x="8" y="10" width="12" height="11" rx="2.500" fill="${INK}"/><circle cx="10.500" cy="25" r="1.800" fill="${INK}"/><circle cx="17.500" cy="25" r="1.800" fill="${INK}"/></svg>`;
  const icon = {
    card: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="24" height="24"><rect x="3" y="4" width="18" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.200"/><path d="M7 10h10M7 14h6" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/></svg>`,
    warn: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" width="22" height="22"><path d="M12 3.500l9.500 16.500h-19z" fill="#FFD400" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.500" stroke="currentColor" stroke-width="2.200" stroke-linecap="round"/><circle cx="12" cy="17.300" r="1.200" fill="currentColor"/></svg>`,
  };

  const warnBox = (text) => `<p class="warn">${icon.warn}<span>${esc(text)}</span></p>`;
  function warnings(r) {
    const t = D.routes[r.id], f = r.flags || [];
    return [
      f.includes("lastBusConflict") && warnBox(t.lastBusConflict),
      f.includes("fareUnconfirmed") && warnBox(fill(t.fareUnconfirmed, { whatsapp: r.whatsapp })),
      f.includes("websiteDown") && warnBox(t.websiteDown),
    ].filter(Boolean).join("");
  }
  const doubtfulTime = (r, dir, t) => dir === "outbound" && (r.flags || []).includes("lastBusConflict") && t === r.schedules.outbound.times.at(-1);
  const timeHtml = (r, dir, t) => (doubtfulTime(r, dir, t) ? `${t}<span class="q"> (${esc(S.doubtful)})</span>` : t);

  function standList(id, text = D.routes[id].boarding) {
    const tag = WALK[id] ? "ol" : "ul";
    return `<${tag} class="walk${WALK[id] ? " walk--steps" : ""}">${pieces(text, WALK[id]).map((p) => `<li>${esc(p)}</li>`).join("")}</${tag}>`;
  }
  const driverBtn = (id, stop = "", cls = "btn btn--ink") =>
    `<button type="button" class="${cls}" data-driver="${id}" data-stop="${esc(stop)}">${icon.card}<span>${esc(S.showDriver)}</span></button>`;

  // Departure legs a card shows: one for airport buses, two boarding ends for Town <-> Patong.
  function legs(r) {
    const out = r.schedules.outbound, inb = r.schedules.inbound;
    if (!out) return [];
    const l = [{ dir: "outbound", from: r.stops[0] }];
    if (!r.airport && inb) l.push({ dir: "inbound", from: r.stops.at(-1) });
    return l;
  }
  function departuresBlock(r, withTimes = true) {
    if (r.frequency) {
      return `<div class="dep"><p class="dep__static"><strong>${esc(fill(D.ui.every, { n: r.frequency.every }))}</strong> ${esc(fill(D.ui.hours, r.frequency))}</p><p class="dep__live" data-freq="${r.id}"></p></div>`;
    }
    return legs(r).map(({ dir, from }) => {
      const t = r.schedules[dir].times;
      return `<div class="dep">
        ${r.airport ? "" : `<p class="dep__from">${fill(esc(S.from), { place: stopLabel(from) })}</p>`}
        <p class="dep__live" data-live="${r.id}:${dir}"></p>
        <p class="dep__static"><span>${esc(D.ui.first)} <strong>${t[0]}</strong></span><span>${esc(D.ui.last)} <strong>${timeHtml(r, dir, t.at(-1))}</strong></span></p>
        ${withTimes ? `<details class="times"><summary>${esc(S.allTimes)} (${t.length})</summary>${timeGrid(r, dir)}</details>` : ""}
      </div>`;
    }).join("");
  }
  const timeGrid = (r, dir) => `<ol class="timegrid" data-grid="${r.id}:${dir}">${r.schedules[dir].times.map((x) => `<li data-t="${x}">${timeHtml(r, dir, x)}</li>`).join("")}</ol>`;
  const payList = (r) => `<ul class="pay">${r.payment.map((p) => `<li>${esc(D.payment[p])}</li>`).join("")}</ul>`;

  // The kerb card: recognise it, stand here, where it goes, fare, departures.
  function kerbCard(r, { h = "h3", link = true, full = false } = {}) {
    const t = D.routes[r.id], colour = S.colour[r.id];
    const fareBig = r.fare.type === "flat" ? `${r.fare.amount}฿` : r.fare.type === "distance" || r.fare.type === "range" ? `${r.fare.min}–${r.fare.max}฿` : fareText(r);
    return `<article class="ticket" id="bus-${r.id}" style="${livery(r)}" data-card="${r.id}">
      <header class="ticket__head">
        <div class="ticket__id">
          <p class="eyebrow">${esc(colour ? S.lookFor : D.ui.route)}</p>
          <${h} class="ticket__name">${esc(t.name)}</${h}>
          ${colour ? `<p class="ticket__colour"><span class="swatch" aria-hidden="true"></span>${esc(colour)}</p>` : ""}
        </div>
        ${colour ? `<div class="kerbside" role="img" aria-label="${esc(S.busSketch)}: ${esc(colour)}">${busSvg(r)}${stopPole}</div>` : `<div class="kerbside kerbside--glyph">${busGlyph}</div>`}
      </header>
      <div class="ticket__body">
        <${h === "h2" ? "h3" : "h4"} class="tile">${esc(r.airport ? S.standHere : S.boardHere)}</${h === "h2" ? "h3" : "h4"}>
        ${standList(r.id)}
        ${goesTo(r.id).length ? `<p class="goes"><span class="lab">${esc(S.goesTo)}</span> ${goesTo(r.id).map(esc).join(" · ")}</p>` : ""}
        ${t.noteOut && r.id === "P2" ? `<p class="note">${esc(t.noteOut)}</p>` : ""}
        ${r.id === "P5" ? `<p class="note">${esc(t.note)}</p>` : ""}
        ${warnings(r)}
      </div>
      <div class="perf" aria-hidden="true"></div>
      <div class="ticket__stub">
        <div class="fare${r.fare.type === "unconfirmed" ? " fare--wide" : ""}"><span class="lab">${esc(D.ui.fare)}</span><strong class="fare__big${r.fare.type === "unconfirmed" ? " fare__big--words" : ""}">${esc(fareBig)}</strong><span class="fare__words">${esc(r.fare.type === "unconfirmed" ? D.ui.fareUnknown : fareText(r))}</span></div>
        <div class="deps">${departuresBlock(r, !full)}</div>
        ${full ? `<div class="payblock"><span class="lab">${esc(S.accepted)}</span>${payList(r)}${r.childFree ? `<p class="note">${esc(fill(D.ui.childFree, { age: r.childFree }))}</p>` : ""}</div>` : ""}
      </div>
      <footer class="ticket__foot">
        ${driverBtn(r.id)}
        ${link && r.id === "P1" ? `<a class="btn btn--line" href="${pageHref("route.html")}">${esc(S.routePage)} <span aria-hidden="true">→</span></a>` : ""}
        <p class="checked">${esc(S.scheduled)} · ${esc(checkedText(r))}</p>
      </footer>
    </article>`;
  }

  function topbar(page) {
    return `<a class="skip" href="#main">${esc(D.ui.skip)}</a>
    <header class="top">
      <a class="brand" href="${pageHref("home.html")}"><span class="brand__mark" aria-hidden="true">${busGlyph}</span><span>${esc(page === "home" ? D.site.name : S.home)}</span></a>
      ${page === "home" ? "" : '<p class="clock" data-clock hidden></p>'}
      <nav class="langs" aria-label="${esc(D.nav.language)}">${["en", "th", "ru"].map((l) => `<a href="${langHref(l)}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ""}>${esc(P.i18n[l].lang.short)}</a>`).join("")}</nav>
    </header>`;
  }
  const footer = () => `<footer class="foot"><p>${esc(S.scheduledNote)}</p><p>${esc(D.ui.disclaimer)}</p></footer>`;

  // ---- Show-the-driver dialog -------------------------------------------------
  function driverDialog() {
    return `<dialog class="drv" id="driver" aria-labelledby="drv-h">
      <div class="drv__in">
        <div class="drv__bar"><h2 id="drv-h">${esc(S.showDriver)}</h2><button type="button" class="btn btn--line drv__x" data-close>${esc(S.close)}</button></div>
        <div class="drv__card" data-drv-card></div>
        <p class="drv__gloss" data-drv-gloss></p>
        <div class="drv__ctl">
          <label><span>${esc(S.bus)}</span><select data-drv-bus>${P.routes.map((r) => `<option value="${r.id}">${esc(D.routes[r.id].name)}${S.colour[r.id] ? " · " + esc(S.colour[r.id]) : ""}</option>`).join("")}</select></label>
          <label><span>${esc(S.stop)}</span><select data-drv-stop></select></label>
          <button type="button" class="btn btn--ink" data-close>${esc(S.close)}</button>
        </div>
      </div>
    </dialog>`;
  }
  function initDriver() {
    const dlg = document.getElementById("driver");
    const busSel = dlg.querySelector("[data-drv-bus]"), stopSel = dlg.querySelector("[data-drv-stop]");
    const card = dlg.querySelector("[data-drv-card]"), gloss = dlg.querySelector("[data-drv-gloss]");
    const SD = window.KERB_STRINGS.th, DRV = window.KERB_DRIVER_TH;
    const paint = () => {
      const r = route(busSel.value), s = allStops(r).find((x) => x.en === stopSel.value);
      card.style.cssText = livery(r);
      card.innerHTML = `<p class="drv__strip" lang="th">${esc(TH.routes[r.id].name)}${SD.colour[r.id] ? ` · รถ${esc(SD.colour[r.id])}` : ""}</p>` + (s
        ? `<div class="drv__main" lang="th"><p class="drv__ask">${DRV.ask}</p><p class="drv__stop">${esc(s.th)}</p><p class="drv__en" lang="en">${esc(s.en)}</p><p class="drv__please">${DRV.please}</p></div>
           <p class="drv__fare"><span lang="th">${esc(TH.ui.fare)} ${esc(fareText(r, TH))}</span>${lang === "th" ? "" : `<span>${esc(D.ui.fare)}: ${esc(fareText(r))}</span>`}</p>`
        : `<div class="drv__main"><p class="drv__empty">${esc(S.chooseStopHint)}</p></div>`);
      gloss.textContent = s ? [D.routes[r.id].name, S.itSays].filter(Boolean).join(". ") : "";
      // Keep the Thai stop name on one line where it can: shrink to 40px before letting it wrap mid-name.
      const big = card.querySelector(".drv__stop");
      if (big) { big.style.whiteSpace = "nowrap"; let px = parseFloat(getComputedStyle(big).fontSize); while (big.scrollWidth > big.clientWidth && px > 40) big.style.fontSize = (px -= 2) + "px"; big.style.whiteSpace = ""; }
      card.classList.remove("flip"); void card.offsetWidth; card.classList.add("flip"); // ticket flips to its driver side
    };
    const fillStops = (want) => {
      const r = route(busSel.value);
      stopSel.innerHTML = `<option value="">${esc(S.chooseStop)}</option>` + allStops(r).map((s) => `<option value="${esc(s.en)}">${esc(lang === "th" ? s.th : `${s.en} · ${s.th}`)}</option>`).join("");
      const hit = want && allStops(r).find((s) => s.en.toLowerCase().includes(want.toLowerCase()));
      stopSel.value = hit ? hit.en : "";
    };
    const open = (id, stop) => { busSel.value = id; fillStops(stop); if (!dlg.open) dlg.showModal(); paint(); }; // paint after opening: the name fit needs layout
    busSel.addEventListener("change", () => { fillStops(""); paint(); });
    stopSel.addEventListener("change", paint);
    dlg.addEventListener("click", (e) => { if (e.target.closest("[data-close]")) dlg.close(); });
    document.addEventListener("click", (e) => { const b = e.target.closest("[data-driver]"); if (b) open(b.dataset.driver, b.dataset.stop); });
    if (Q.get("show")) open(route(Q.get("bus")) ? Q.get("bus") : "P1", Q.get("show"));
  }

  // ---- Live layer (clock-dependent, optional) --------------------------------
  function nowMin() {
    const o = Q.get("now");
    if (o && /^\d{1,2}:\d{2}$/.test(o)) return mins(o.padStart(5, "0"));
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    return +p.find((x) => x.type === "hour").value * 60 + +p.find((x) => x.type === "minute").value;
  }
  const hhmm = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  /** Next departure state for a list of HH:MM at a given minute of the Phuket day. */
  function nextState(times, now) {
    const i = times.findIndex((t) => mins(t) >= now);
    if (i < 0) return { kind: "after", first: times[0] };
    return { kind: i === 0 ? "before" : "next", time: times[i], wait: mins(times[i]) - now, then: times.slice(i + 1, i + 3), i };
  }
  const waitText = (w) => (w === 0 ? S.leavingNow : fill(S.inT, { t: duration(w) }));
  function liveHtml(r, dir, st) {
    if (st.kind === "after") return `<span class="lab">${esc(S.noMore)}</span><span class="live__sub">${esc(S.firstTomorrow)} <strong>${st.first}</strong></span>`;
    return `<span class="lab">${esc(st.kind === "before" ? S.firstToday : S.next)}</span>
      <strong class="live__time">${timeHtml(r, dir, st.time)}</strong><span class="live__wait">${esc(waitText(st.wait))}</span>
      ${st.then.length ? `<span class="live__sub">${esc(S.then)} ${st.then.map((t) => timeHtml(r, dir, t)).join(" · ")}</span>` : ""}`;
  }
  function enhance(now, extra) {
    document.querySelectorAll("[data-clock]").forEach((el) => { el.hidden = false; el.innerHTML = `<strong>${hhmm(now)}</strong><span>${esc(S.phuketTime)}</span>`; });
    document.querySelectorAll("[data-live]").forEach((el) => {
      const [id, dir] = el.dataset.live.split(":"), r = route(id), st = nextState(r.schedules[dir].times, now);
      el.innerHTML = liveHtml(r, dir, st);
      el.classList.toggle("is-after", st.kind === "after");
      const cardEl = el.closest("[data-card]");
      if (cardEl && dir === "outbound") { cardEl.classList.toggle("is-near", st.kind !== "after" && st.wait <= NEAR_MIN); cardEl.classList.toggle("is-done", st.kind === "after"); }
    });
    document.querySelectorAll("[data-grid]").forEach((ol) => {
      const [id, dir] = ol.dataset.grid.split(":"), st = nextState(route(id).schedules[dir].times, now);
      ol.querySelectorAll("li").forEach((li) => {
        const isNext = st.kind !== "after" && li.dataset.t === st.time;
        li.classList.toggle("is-past", mins(li.dataset.t) < now);
        li.classList.toggle("is-next", isNext);
        if (isNext) li.setAttribute("aria-current", "time"); else li.removeAttribute("aria-current");
      });
    });
    document.querySelectorAll("[data-freq]").forEach((el) => {
      const f = route(el.dataset.freq).frequency, on = now >= mins(f.start) && now <= mins(f.end);
      el.innerHTML = `<span class="pill${on ? " pill--on" : ""}">${esc(on ? S.running : S.notRunning)}</span>`;
    });
    if (extra) extra(now);
  }
  function startLive(extra) {
    if (STATIC) return;
    document.documentElement.classList.add("live");
    enhance(nowMin(), extra);
    if (!Q.get("now")) setInterval(() => enhance(nowMin(), extra), 20000);
  }

  function boot(page) {
    document.documentElement.lang = lang;
    document.body.insertAdjacentHTML("beforeend", driverDialog());
    initDriver();
    // Walk steps play in order when their card comes into view. Cards are never hidden while waiting.
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.25 });
    document.querySelectorAll(".ticket").forEach((el) => io.observe(el));
    if (Q.get("check") === "1") setTimeout(selfCheck, 600);
  }
  // ?check=1: report layout and contrast problems through console.error (shot.mjs prints them).
  function selfCheck() {
    const err = (m) => console.error("[check] " + m);
    P.routes.forEach((r) => { const c = contrast(r.color, onColor(r.color)); if (c < 4.5) err(`contrast ${r.id} ${c.toFixed(2)}`); });
    if (document.documentElement.scrollWidth > innerWidth) {
      const wide = [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > innerWidth + 1 && !el.closest(".scroll")).slice(0, 3).map((el) => el.tagName + "." + el.className);
      err(`horizontal overflow ${document.documentElement.scrollWidth} > ${innerWidth}: ${wide.join(", ")}`);
    }
    if (/\{\w+\}/.test(document.body.innerText)) err("unfilled placeholder: " + document.body.innerText.match(/\{\w+\}/)[0]);
    document.querySelectorAll("main a, main button, main select, main summary, .top a, .bar a, .bar button").forEach((el) => {
      const b = el.getBoundingClientRect();
      if (b.width && (b.height < 44 || b.width < 44)) err(`target ${Math.round(b.width)}x${Math.round(b.height)}: ${el.textContent.trim().slice(0, 30)}`);
    });
    document.querySelectorAll("main *").forEach((el) => {
      if (getComputedStyle(el).position === "sticky" && el.offsetHeight > innerHeight) err("sticky taller than viewport: " + el.className);
      if (el.children.length === 0 && el.textContent.trim() && parseFloat(getComputedStyle(el).fontSize) < 14) err(`text under 14px: ${el.textContent.trim().slice(0, 30)}`);
    });
  }

  return { P, Q, D, TH, S, lang, STATIC, AIRPORT_IDS, esc, fill, route, mins, gap, duration, fareText, typicalRide, findStop, stopLabel, thSpan,
    pieces, livery, busSvg, busGlyph, icon, warnBox, warnings, kerbCard, driverBtn, standList, payList, goesTo, checkedText, timeHtml,
    topbar, footer, timeGrid, nextState, waitText, startLive, boot, pageHref, hhmm };
})();
