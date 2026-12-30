// Shared by home.html and route.html. Every time, fare, stop and warning is read from window.PBR at runtime.
(function () {
  "use strict";
  const P = window.PBR;
  const q = new URLSearchParams(location.search);
  const lang = ["en", "th", "ru"].includes(q.get("lang")) ? q.get("lang") : "en";
  const STATIC = q.get("static") === "1";
  const d = P.i18n[lang];
  const R = Object.fromEntries(P.routes.map((r) => [r.id, r]));
  const AIRPORT = "Phuket International Airport";
  document.documentElement.lang = lang;
  document.documentElement.classList.toggle("is-static", STATIC);

  // New UI words only (no facts). Facts and existing labels come from PBR.i18n.
  const STR = {
    en: {
      whereTo: "Where to?", whereFrom: "Where are you now?", fromTown: "From Phuket Town", airport: "Airport",
      pickHint: "Pick a place. You get the bus, the time and the stop.",
      change: "Change", nextBus: "Next bus", firstBus: "First bus", firstTomorrow: "First bus tomorrow",
      lastGone: "The last bus has left", lastToday: "Last bus today", inT: "in {t}", leavingNow: "leaving now",
      then: "Then", leaves: "Leaves", arrives: "Arrives", getOff: "Get off at", about: "about {t}",
      rideTo: "about {t} to {stop}", arrivalUnknown: "Arrival time not published",
      scheduled: "Scheduled times from the operator's timetable, not live GPS.",
      fromFirstStop: "These are departure times from the first stop, {stop}. The operator publishes no times for this stop; the bus gets here later.",
      allTimes: "All times", also: "Also goes there", thenChange: "Then change to", step: "Step {n}",
      wholeLine: "See the whole line", busColour: "{c} bus",
      colours: { P1: "light blue", P2: "orange", P3: "white, marked P3", P4: "yellow", P5: "pink" },
      phuketTime: "Phuket time", leavingNext: "Leaving the airport next", theBuses: "Buses from the airport",
      running: "Running now", notRunning: "Not running now", next: "next", from: "From", to: "To",
      onRoad: "Buses on the road now", schedPos: "Scheduled position, not GPS",
      between: "The {t} bus: between {a} and {b}", noneOnRoad: "No bus is on the road right now.",
      atStop: "Times at this stop", tapStop: "Tap a stop to see the times there.",
      fullTable: "Full timetable", direction: "Direction", allDest: "All destinations",
      busHere: "bus", timesAt: "Times at {stop}", language: "Language", proto: "Design direction B · The Line · prototype",
    },
    th: {
      whereTo: "จะไปไหน", whereFrom: "ตอนนี้อยู่ที่ไหน", fromTown: "ออกจากตัวเมืองภูเก็ต", airport: "สนามบิน",
      pickHint: "แตะที่หมาย แล้วรู้เลยว่าขึ้นคันไหน กี่โมง ลงป้ายไหน",
      change: "เปลี่ยน", nextBus: "คันถัดไป", firstBus: "คันแรก", firstTomorrow: "คันแรกพรุ่งนี้",
      lastGone: "รถคันสุดท้ายออกไปแล้ว", lastToday: "คันสุดท้ายของวันนี้", inT: "อีก {t}", leavingNow: "กำลังจะออก",
      then: "ถัดไป", leaves: "ออก", arrives: "ถึง", getOff: "ลงที่ป้าย", about: "ประมาณ {t}",
      rideTo: "ประมาณ {t} ถึง{stop}", arrivalUnknown: "ตารางไม่ได้บอกเวลาถึง",
      scheduled: "เวลาตามตารางของผู้ให้บริการ ไม่ใช่ตำแหน่งรถจาก GPS",
      fromFirstStop: "เวลานี้คือเวลาออกจากต้นสายที่{stop} ผู้ให้บริการไม่ได้ลงเวลาของป้ายนี้ไว้ รถจะมาถึงช้ากว่านี้",
      allTimes: "ดูเวลาทุกรอบ", also: "อีกสายที่ไปถึง", thenChange: "แล้วต่อรถ", step: "ช่วงที่ {n}",
      wholeLine: "ดูทั้งสาย", busColour: "รถ{c}",
      colours: { P1: "สีฟ้า", P2: "สีส้ม", P3: "สีขาว เขียนว่า P3", P4: "สีเหลือง", P5: "สีชมพู" },
      phuketTime: "เวลาภูเก็ต", leavingNext: "รถที่กำลังจะออกจากสนามบิน", theBuses: "รถเมล์จากสนามบิน",
      running: "ตอนนี้มีรถวิ่ง", notRunning: "ตอนนี้ไม่มีรถวิ่ง", next: "ถัดไป", from: "จาก", to: "ไป",
      onRoad: "รถที่กำลังวิ่งอยู่ตอนนี้", schedPos: "ตำแหน่งตามตารางเวลา ไม่ใช่ GPS",
      between: "รอบ {t} อยู่ระหว่าง{a} กับ{b}", noneOnRoad: "ตอนนี้ไม่มีรถวิ่งอยู่บนสาย",
      atStop: "เวลาที่ป้ายนี้", tapStop: "แตะป้ายเพื่อดูเวลาของป้ายนั้น",
      fullTable: "ตารางเวลาทั้งหมด", direction: "ทิศทาง", allDest: "ที่หมายทั้งหมด",
      busHere: "รถ", timesAt: "เวลาที่ป้าย{stop}", language: "ภาษา", proto: "แบบร่างดีไซน์ B · The Line",
    },
    ru: {
      whereTo: "Куда едем?", whereFrom: "Где вы сейчас?", fromTown: "Из Пхукет-тауна", airport: "Аэропорт",
      pickHint: "Выберите место: покажем автобус, время и остановку.",
      change: "Изменить", nextBus: "Ближайший", firstBus: "Первый рейс", firstTomorrow: "Первый рейс завтра",
      lastGone: "Последний автобус уже ушёл", lastToday: "Последний на сегодня", inT: "через {t}", leavingNow: "отправляется",
      then: "Затем", leaves: "Отправление", arrives: "Прибытие", getOff: "Выходить на", about: "около {t}",
      rideTo: "около {t} до {stop}", arrivalUnknown: "Время прибытия не публикуется",
      scheduled: "Время по расписанию перевозчика, это не GPS.",
      fromFirstStop: "Это время отправления с первой остановки, {stop}. Для этой остановки перевозчик время не публикует, автобус придёт сюда позже.",
      allTimes: "Все рейсы", also: "Тоже идёт туда", thenChange: "Затем пересадка на", step: "Шаг {n}",
      wholeLine: "Вся линия", busColour: "{c} автобус",
      colours: { P1: "голубой", P2: "оранжевый", P3: "белый, с надписью P3", P4: "жёлтый", P5: "розовый" },
      phuketTime: "время Пхукета", leavingNext: "Ближайшие рейсы из аэропорта", theBuses: "Автобусы из аэропорта",
      running: "Сейчас ходит", notRunning: "Сейчас не ходит", next: "ближайший", from: "Откуда", to: "Куда",
      onRoad: "Автобусы в пути сейчас", schedPos: "Положение по расписанию, не GPS",
      between: "Рейс {t}: между {a} и {b}", noneOnRoad: "Сейчас автобусов в пути нет.",
      atStop: "Время на этой остановке", tapStop: "Нажмите на остановку, чтобы увидеть её расписание.",
      fullTable: "Полное расписание", direction: "Направление", allDest: "Все направления",
      busHere: "автобус", timesAt: "Расписание: {stop}", language: "Язык", proto: "Дизайн-направление B · The Line · прототип",
    },
  };
  const S = STR[lang];

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fill = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));
  const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3);

  // --- time: always Asia/Bangkok, never the device clock ---
  function nowMin() {
    const o = q.get("now");
    if (o && /^\d{1,2}:\d{2}$/.test(o)) return toMin(o.padStart(5, "0"));
    const parts = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const get = (t) => +parts.find((x) => x.type === t).value;
    return get("hour") * 60 + get("minute");
  }
  const hhmm = (m) => String(Math.floor((m % 1440) / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  // A service day runs 04:00 to 04:00, so a 00:20 arrival belongs to the evening before it.
  const serviceNow = () => { const n = nowMin(); return n < 240 ? n + 1440 : n; };
  // Matrix rows cross midnight; make each row count upwards in minutes.
  function unwrap(row) {
    let prev = -1, add = 0;
    return row.map((t) => {
      if (t == null) return null;
      let m = toMin(t) + add;
      if (prev >= 0 && m < prev) { add += 1440; m += 1440; }
      prev = m;
      return m;
    });
  }

  function dur(min) {
    if (min < 60) return fill(d.ui.minutes, { n: min });
    if (min % 60 === 0) return fill(d.ui.hoursOnly, { h: min / 60 });
    return fill(d.ui.hoursMinutes, { h: Math.floor(min / 60), m: min % 60 });
  }
  function fareText(r) {
    const f = r.fare;
    if (f.type === "flat") return fill(d.ui.flatFare, { amount: f.amount });
    if (f.type === "distance") return fill(d.ui.distanceFare, { min: f.min, max: f.max });
    if (f.type === "range") return `${f.min}–${f.max}฿`;
    if (f.type === "free") return d.ui.free;
    return d.ui.unconfirmed; // never a number
  }
  const findStop = (r, en) => [...r.stops, ...(r.stopsInbound || [])].find((s) => s.en === en) || { en, th: en };
  const dirStops = (r, dir) => (dir === "outbound" ? r.stops : r.stopsInbound || [...r.stops].reverse());
  /** Stop name in the page language plus the other script, each with its lang attribute. */
  function stopHtml(r, en, cls) {
    const s = findStop(r, en);
    const main = lang === "th" ? `<span>${esc(s.th)}</span>` : `<span lang="en">${esc(s.en)}</span>`;
    const alt = lang === "th" ? `<span class="alt" lang="en">${esc(s.en)}</span>` : `<span class="alt" lang="th">${esc(s.th)}</span>`;
    return `<span class="stopname ${cls || ""}">${main} ${alt}</span>`;
  }
  const stopText = (r, en) => (lang === "th" ? findStop(r, en).th : en);

  /** Departures at `from` with the arrival at `to` when the operator's matrix has both columns. */
  function legs(r, dir, from, to) {
    const st = r.stopTimes && r.stopTimes[dir];
    if (st && st.stops.includes(from)) {
      const a = st.stops.indexOf(from), b = st.stops.indexOf(to);
      return st.rows.map((row) => {
        const u = unwrap(row);
        return u[a] == null || (b >= 0 && u[b] == null) ? null : { dep: row[a], depM: u[a], arr: b >= 0 ? row[b] : null };
      }).filter(Boolean);
    }
    return ((r.schedules[dir] || {}).times || []).map((t) => ({ dep: t, depM: toMin(t), arr: null }));
  }
  /** Index of the next departure in a list, or -1. `tomorrow` is true only before midnight. */
  function nextIn(list, sNow) {
    const i = list.findIndex((l) => l.depM >= sNow);
    return { i, tomorrow: i < 0 && sNow < 1440 };
  }
  const countdown = (mins) => (mins <= 0 ? S.leavingNow : fill(S.inT, { t: dur(mins) }));

  /** Buses between two timed stops right now, by the timetable (not GPS). */
  function onRoad(r, dir, sNow) {
    const st = r.stopTimes[dir], out = [];
    st.rows.forEach((row) => {
      const u = unwrap(row);
      const idx = u.map((m, j) => (m == null ? -1 : j)).filter((j) => j >= 0);
      for (let k = 0; k < idx.length - 1; k++) {
        const a = idx[k], b = idx[k + 1];
        if (u[a] <= sNow && sNow < u[b]) out.push({ start: row[idx[0]], from: st.stops[a], to: st.stops[b], f: (sNow - u[a]) / (u[b] - u[a]) });
      }
    });
    return out;
  }

  // --- drawn pieces ---
  const onLight = (id) => id === "P1" || id === "P4"; // dark text on light blue and yellow, white on the rest
  function busSvg(color, size) {
    return `<svg class="busglyph" width="${size || 40}" height="${(size || 40) * 0.7}" viewBox="0 0 40 28" aria-hidden="true" focusable="false">
      <rect x="1.5" y="3" width="37" height="18" rx="5" fill="${color}" stroke="#0E1733" stroke-width="1.5"/>
      <rect x="5" y="7" width="7" height="6" rx="1.5" fill="#fff"/><rect x="14" y="7" width="7" height="6" rx="1.5" fill="#fff"/><rect x="23" y="7" width="7" height="6" rx="1.5" fill="#fff"/>
      <rect x="32" y="7" width="4.5" height="9" rx="1.5" fill="#fff"/>
      <circle cx="11" cy="22" r="4" fill="#0E1733"/><circle cx="29" cy="22" r="4" fill="#0E1733"/><circle cx="11" cy="22" r="1.5" fill="#fff"/><circle cx="29" cy="22" r="1.5" fill="#fff"/>
    </svg>`;
  }
  const scallop = (y, amp, w, n, x0) => `M${x0} ${y}q${w / 2} ${-amp} ${w} 0${("t" + w + " 0").repeat(n)}V240H${x0}Z`;
  function sceneSvg() {
    return `<svg class="scene" viewBox="0 0 800 220" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">
      <defs><filter id="ps" x="-10%" y="-30%" width="120%" height="170%"><feDropShadow dx="0" dy="3" stdDeviation="2.5" flood-color="#0E1733" flood-opacity=".24"/></filter></defs>
      <g filter="url(#ps)"><circle cx="716" cy="96" r="36" fill="#FFD25E"/></g>
      <g filter="url(#ps)"><path d="M400 200C450 118 520 96 574 128c34-44 104-52 150 0 30 24 60 46 80 60v52H400z" fill="#C4E6C4"/></g>
      <g filter="url(#ps)"><path d="M500 210c40-58 104-70 146-40 40-34 104-26 158 30v40H500z" fill="#8FCFA0"/></g>
      <g filter="url(#ps)"><path d="${scallop(172, 16, 50, 17, -20)}" fill="#A6DEE8"/></g>
      <g filter="url(#ps)"><path d="${scallop(188, 16, 50, 17, -45)}" fill="#6CC3D5"/></g>
      <g filter="url(#ps)"><path d="${scallop(206, 14, 50, 17, -10)}" fill="#FFF8EA"/></g>
    </svg>`;
  }

  // --- page chrome ---
  function href(page, params) {
    const p = new URLSearchParams();
    if (lang !== "en") p.set("lang", lang);
    ["now", "static", "check"].forEach((k) => q.get(k) && p.set(k, q.get(k)));
    Object.entries(params || {}).forEach(([k, v]) => (v == null ? p.delete(k) : p.set(k, v)));
    const s = p.toString();
    return page + (s ? "?" + s : "");
  }
  function header(page) {
    const here = Object.fromEntries([...q.entries()].filter(([k]) => k !== "lang"));
    const langs = ["en", "th", "ru"].map((l) => {
      const p = new URLSearchParams(here);
      if (l !== "en") p.set("lang", l);
      const s = p.toString();
      return `<li><a href="${page}${s ? "?" + esc(s) : ""}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ""}><abbr title="${esc(P.i18n[l].lang.name)}">${esc(P.i18n[l].lang.short)}</abbr></a></li>`;
    }).join("");
    return `<a class="skip" href="#main">${esc(d.ui.skip)}</a>
    <header class="top">
      <a class="brand" href="${esc(href("home.html"))}">${busSvg("#3A86FF", 34)}<span>${esc(d.site.name)}</span></a>
      <nav aria-label="${esc(S.language)}"><ul class="langs">${langs}</ul></nav>
    </header>`;
  }
  const clockChip = () => (STATIC ? "" : `<p class="clock"><span class="dot" aria-hidden="true"></span><b data-clock>${hhmm(nowMin())}</b> <span class="tz">${esc(S.phuketTime)}</span></p>`);
  function footer() {
    return `<footer class="foot"><p>${esc(d.ui.disclaimer)}</p><p>${esc(d.ui.offlineTip)}</p><p class="proto">${esc(S.proto)}</p></footer>`;
  }
  const checked = (r) => `<span class="checked">${esc(fill(d.ui.lastChecked, { date: r.lastVerified }))}</span>`;

  /** Re-run fn when the Bangkok minute changes. Off in static mode and under ?now=. */
  function everyMinute(fn) {
    if (STATIC || q.get("now")) return;
    let last = nowMin();
    setInterval(() => { const n = nowMin(); if (n !== last) { last = n; fn(); } }, 5000);
  }

  // ?check=1: cheap self-test, reported through console.error so the screenshot helper prints it.
  function selfCheck() {
    if (q.get("check") !== "1") return;
    const err = (m) => console.error("CHECK " + m);
    if (document.documentElement.scrollWidth > innerWidth) err(`horizontal scroll ${document.documentElement.scrollWidth} > ${innerWidth}`);
    const vis = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
    if (/\{\w+\}/.test(document.body.innerText)) err("unfilled placeholder: " + document.body.innerText.match(/.{0,30}\{\w+\}/)[0]);
    document.querySelectorAll("a,button,summary").forEach((el) => {
      if (!vis(el) || el.closest("p,li.inline")) return;
      const b = el.getBoundingClientRect();
      if (b.height < 43.5 || b.width < 43.5) err(`small target ${Math.round(b.width)}x${Math.round(b.height)}: ${el.textContent.trim().slice(0, 30)}`);
    });
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const seen = new Set();
    for (let n; (n = walker.nextNode()); ) {
      const el = n.parentElement;
      if (!n.textContent.trim() || !vis(el) || el.closest("svg,script")) continue;
      const fs = parseFloat(getComputedStyle(el).fontSize);
      if (fs < 14 && !seen.has(el.className)) { seen.add(el.className); err(`text ${fs}px: ${n.textContent.trim().slice(0, 30)} (.${el.className})`); }
    }
    // Known answers from routes.json at fixed clocks.
    const p1 = R.P1;
    const l = legs(p1, "outbound", AIRPORT, "Patong Provincial Electricity Authority");
    const n = l[nextIn(l, 14 * 60 + 10).i];
    if (n.dep !== "14:30" || n.arr !== "16:00") err("14:10 Patong expected 14:30 -> 16:00, got " + n.dep + " " + n.arr);
    const road = onRoad(p1, "outbound", 1445);
    if (road.length !== 3 || Math.abs(road[0].f - 13 / 28) > 1e-9) err("00:05 expected 3 buses on the road, got " + JSON.stringify(road));
    const rw = legs(p1, "outbound", "Rawai Beach", "Rawai Beach");
    if (rw[nextIn(rw, 1445).i].dep !== "00:20") err("00:05 Rawai next should be 00:20");
  }

  window.B = { P, R, d, S, q, lang, STATIC, AIRPORT, esc, fill, toMin, hhmm, nowMin, serviceNow, unwrap, dur, fareText, findStop, dirStops,
    stopHtml, stopText, legs, nextIn, countdown, onRoad, onLight, busSvg, sceneSvg, href, header, footer, clockChip, checked, everyMinute, selfCheck };
})();
