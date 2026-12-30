// Shared core for direction A. Pure data + time logic first, small HTML helpers after.
// Every time, fare, stop and warning comes from window.PBR (../shared/data.js).
(function (g) {
  "use strict";
  const D = g.PBR;
  const DAY = 1440;
  const ROLL = 180; // service day rolls over at 03:00: latest run ends before, earliest starts after

  // UI words that are not facts. Facts stay in routes.json / i18n.
  const STR = {
    en: {
      h1: "Next bus", from: "From", airport: "Airport", phuketTime: "Phuket time",
      honest: "Times come from the operators' timetables, not GPS. The countdown is only a convenience.",
      staticNote: "Full timetable. The live countdown is off on this copy.",
      in: "in {t}", due: "Due now", next: "Next", then: "Then", lastToday: "Last bus today",
      noMore: "No more buses tonight", firstTomorrow: "First bus tomorrow", firstToday: "First bus today",
      later: "Later today", showAll: "Show all {n}", doubtful: "Doubtful", onRoad: "Still on the road",
      left: "left {t}", running: "Running now", starts: "Starts {t}", finished: "Finished for today",
      now: "Now", journey: "This bus, stop by stop", tapTime: "Tap a time to follow that bus.",
      startsAt: "starts at {stop}", scheduled: "Scheduled", allStops: "Every stop",
    },
    th: {
      h1: "รถเที่ยวถัดไป", from: "ขึ้นที่", airport: "สนามบิน", phuketTime: "เวลาภูเก็ต",
      honest: "เวลาตามตารางของผู้ให้บริการ ไม่ใช่ตำแหน่งรถจริง ตัวนับเวลามีไว้ช่วยกะเวลาเท่านั้น",
      staticNote: "ตารางเวลาเต็ม หน้านี้ไม่มีตัวนับเวลา",
      in: "อีก {t}", due: "ถึงเวลารถออก", next: "เที่ยวถัดไป", then: "รอบต่อไป", lastToday: "คันสุดท้ายของวันนี้",
      noMore: "คืนนี้หมดรอบแล้ว", firstTomorrow: "คันแรกพรุ่งนี้", firstToday: "คันแรกวันนี้",
      later: "รอบที่เหลือวันนี้", showAll: "ดูทั้งหมด {n} เที่ยว", doubtful: "ไม่แน่นอน", onRoad: "ยังวิ่งอยู่",
      left: "ออก {t}", running: "ตอนนี้มีรถวิ่ง", starts: "เริ่ม {t}", finished: "วันนี้หมดเวลาแล้ว",
      now: "ตอนนี้", journey: "รอบนี้ถึงป้ายไหนกี่โมง", tapTime: "แตะเวลาเพื่อดูรอบนั้น",
      startsAt: "เริ่มที่{stop}", scheduled: "ตามตาราง", allStops: "ป้ายทั้งหมด",
    },
    ru: {
      h1: "Ближайший автобус", from: "Откуда", airport: "Аэропорт", phuketTime: "на Пхукете",
      honest: "Время взято из расписаний перевозчиков, а не с GPS. Отсчёт дан только для удобства.",
      staticNote: "Полное расписание. В этой копии отсчёт выключен.",
      in: "через {t}", due: "Отправление сейчас", next: "Ближайший", then: "Затем", lastToday: "Последний на сегодня",
      noMore: "Этой ночью рейсов больше нет", firstTomorrow: "Первый завтра", firstToday: "Первый сегодня",
      later: "Позже сегодня", showAll: "Показать все ({n})", doubtful: "Под вопросом", onRoad: "Ещё в пути",
      left: "вышел в {t}", running: "Сейчас ходит", starts: "Начало в {t}", finished: "На сегодня закончил",
      now: "Сейчас", journey: "Этот рейс по остановкам", tapTime: "Нажмите на время, чтобы увидеть этот рейс.",
      startsAt: "от {stop}", scheduled: "По расписанию", allStops: "Все остановки",
    },
  };

  // Which stop stands for which place. Structure only: names must exist in routes.json (checked below).
  // board:true = the route's boarding sentence describes this stop.
  const AIRPORT = "Phuket International Airport", BT1 = "Phuket Bus Terminal 1";
  const PLACES = [
    { id: "airport", label: (T, S) => S.airport, services: [["P1", "outbound", AIRPORT, true], ["P2", "outbound", AIRPORT, true], ["P3", "outbound", AIRPORT, true]] },
    { id: "patong", label: (T) => T.areas.patong, services: [["P1", "outbound", "Patong Provincial Electricity Authority"], ["P1", "inbound", "Bangla Police Box Patong"], ["P4", "inbound", "Patong Beach Bus Stop", true]] },
    { id: "town", label: (T) => T.pages.map.areaTown, services: [["P2", "inbound", BT1], ["P4", "outbound", BT1, true]] },
    { id: "karon", label: (T) => T.areas.karon, services: [["P1", "outbound", "Karon Circle"], ["P1", "inbound", "Karon Circle"]] },
    { id: "kata", label: (T) => T.areas.kata, services: [["P1", "outbound", "Kata Night Plaza"], ["P1", "inbound", "Kata Night Plaza"], ["P3", "inbound", "Kata"]] },
    { id: "rawai", label: (T) => T.areas.rawai, services: [["P1", "inbound", "Rawai Beach"]] },
    { id: "oldtown", label: (T) => T.pages.map.areaOldTown, services: [["P5", "loop", "PKCD Parking", true]] },
  ];

  const route = (id) => D.routes.find((r) => r.id === id);
  const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3);
  const hhmm = (m) => String(Math.floor((m % DAY) / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
  const dirStops = (r, dir) => (dir === "inbound" ? r.stopsInbound || [...r.stops].reverse() : r.stops);
  const findStop = (r, en) => [...r.stops, ...(r.stopsInbound || [])].find((s) => s.en === en);
  /** Clock minutes -> minutes in the running service day (00:05 belongs to last night's service). */
  const serviceNow = (min) => (min < ROLL ? min + DAY : min);

  /** One run's times as service-day minutes: a row that passes midnight keeps counting up. */
  function monotonic(row) {
    let prev = -1, add = 0;
    return row.map((t) => {
      if (t == null) return null;
      let m = toMin(t) + add;
      if (m < prev) { add += DAY; m += DAY; }
      prev = m;
      return m;
    });
  }

  /** Every scheduled run of a route in one direction: { stops:[en], runs:[[min|null]] } or null. */
  function runs(r, dir) {
    const st = r.stopTimes && r.stopTimes[dir];
    return st ? { stops: st.stops, runs: st.rows.map(monotonic) } : null;
  }

  /** A service = one route, one direction, seen from one stop. */
  function service(routeId, dir, stopEn, board) {
    const r = route(routeId);
    const stop = findStop(r, stopEn);
    if (!stop) throw new Error(`Unknown stop ${stopEn} on ${routeId}`);
    const s = { key: `${routeId}-${dir}`, route: r, dir, stop, board: !!board, deps: [], loop: dir === "loop" };
    if (s.loop) return s;
    const stops = dirStops(r, dir);
    s.dest = stops[stops.length - 1];
    s.fromStart = stops[0].en === stopEn;
    const rr = runs(r, dir);
    const col = rr ? rr.stops.indexOf(stopEn) : -1;
    if (col >= 0) {
      s.calls = rr.stops.slice(col + 1);
      s.deps = rr.runs.filter((run) => run[col] != null).map((run) => ({ t: run[col], after: run.slice(col + 1) }));
    } else if (s.fromStart) {
      s.deps = r.schedules[dir].times.map((t) => ({ t: toMin(t) }));
    } else {
      throw new Error(`No times for ${routeId} ${dir} at ${stopEn}`);
    }
    s.deps.sort((a, b) => a.t - b.t);
    // routes.json has no per-departure flag: the doubtful bus is the last outbound time of a flagged route.
    if ((r.flags || []).includes("lastBusConflict") && dir === "outbound" && s.deps.length) s.deps[s.deps.length - 1].doubtful = true;
    return s;
  }

  const place = (id) => PLACES.find((p) => p.id === id) || PLACES[0];
  const servicesFrom = (id) => place(id).services.map((a) => service(...a));

  /** Where a service stands at service-day minute ns. */
  function status(s, ns) {
    const i = s.deps.findIndex((d) => d.t >= ns);
    if (i >= 0) return { next: s.deps[i], i, wait: s.deps[i].t - ns, prev: s.deps[i - 1], last: i === s.deps.length - 1 };
    const first = s.deps[0];
    return { ended: true, first, wait: first.t + DAY - ns, tomorrow: ns < DAY };
  }

  /** Runs that have left their first stop and not yet reached their last. */
  function onRoad(r, dir, ns) {
    const rr = runs(r, dir);
    if (!rr) return [];
    return rr.runs.map((run) => {
      const idx = run.map((t, i) => (t == null ? -1 : i)).filter((i) => i >= 0);
      const a = idx[0], z = idx[idx.length - 1];
      return run[a] < ns && ns < run[z] ? { left: run[a], ahead: idx.filter((i) => run[i] >= ns).map((i) => ({ stop: rr.stops[i], t: run[i] })) } : null;
    }).filter(Boolean);
  }

  /** Loop routes with a frequency only: never generate departure times from it. */
  function loopState(r, ns) {
    const a = toMin(r.frequency.start), z = toMin(r.frequency.end);
    return ns < a ? "before" : ns <= z ? "running" : "after";
  }

  // WCAG contrast, used to pick the text colour on each bus colour.
  const INK = "#0E0E0E", PAPER = "#FAF6EC";
  function lum(hex) {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  const contrast = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const textOn = (bg) => (contrast(bg, INK) >= contrast(bg, PAPER) ? INK : PAPER);

  const core = { DAY, STR, PLACES, route, toMin, hhmm, dirStops, findStop, serviceNow, runs, service, place, servicesFrom, status, onRoad, loopState, contrast, textOn, INK, PAPER };
  g.PBRCore = core;
  if (!g.document) return; // node self-check stops here

  // ---------- page layer ----------
  const q = new URLSearchParams(g.location.search);
  const lang = ["en", "th", "ru"].includes(q.get("lang")) ? q.get("lang") : "en";
  const T = D.i18n[lang], S = STR[lang];
  const isStatic = q.get("static") === "1";
  const reduced = g.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.lang = lang;
  if (q.get("nofont")) document.querySelectorAll('link[href*="fonts.googleapis"]').forEach((l) => l.remove()); // ?nofont=1: how it looks before web fonts arrive
  if (q.get("fs")) document.documentElement.style.fontSize = +q.get("fs") + "%"; // ?fs=200 stands in for 200% text zoom

  // Clock: always Asia/Bangkok, never the device zone. ?now=HH:MM overrides and keeps ticking; ?speed=60 fast-forwards a demo.
  function bangkokSec() {
    const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Bangkok", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" }).formatToParts(new Date());
    const v = (k) => +p.find((x) => x.type === k).value;
    return v("hour") * 3600 + v("minute") * 60 + v("second");
  }
  const t0 = Date.now(), speed = +q.get("speed") || 1;
  const start = /^\d\d:\d\d$/.test(q.get("now") || "") ? toMin(q.get("now")) * 60 : bangkokSec();
  const nowSec = () => (start + Math.floor(((Date.now() - t0) / 1000) * speed)) % 86400;

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fill = (str, vars) => str.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  const dur = (min) => (min < 60 ? fill(T.ui.minutes, { n: min }) : min % 60 === 0 ? fill(T.ui.hoursOnly, { h: min / 60 }) : fill(T.ui.hoursMinutes, { h: Math.floor(min / 60), m: min % 60 }));
  function fareText(r) {
    const f = r.fare;
    return f.type === "flat" ? fill(T.ui.flatFare, f) : f.type === "distance" ? fill(T.ui.distanceFare, f) : f.type === "range" ? `${f.min}–${f.max}฿` : f.type === "free" ? T.ui.free : T.ui.unconfirmed;
  }
  const dateText = (iso) => new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
  /** Stop name in the page language; Thai always tagged, English tagged inside a Russian page. */
  const stopHtml = (s) => (lang === "th" ? esc(s.th) : `<span${lang === "ru" ? ' lang="en"' : ""}>${esc(s.en)}</span>`);
  const stopAlt = (s) => (lang === "th" ? `<span class="alt" lang="en">${esc(s.en)}</span>` : `<span class="alt" lang="th">${esc(s.th)}</span>`);
  const stopByEn = (r, en) => stopHtml(findStop(r, en));
  /** Link that carries lang / now / static / speed forward. */
  function href(page, over) {
    const p = new URLSearchParams();
    for (const k of ["lang", "now", "static", "speed", "fs", "nofont"]) if (q.get(k)) p.set(k, q.get(k));
    for (const [k, v] of Object.entries(over || {})) v == null ? p.delete(k) : p.set(k, v);
    const s = p.toString();
    return page + (s ? "?" + s : "");
  }
  const routeHref = (s) => href("route.html", { r: s.route.id, dir: s.dir === "inbound" ? "in" : null });

  const ICON = {
    bus: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 3h14a2 2 0 0 1 2 2v12a2 2 0 0 1-1 1.7V20a1 1 0 0 1-1 1h-1a1 1 0 0 1-1-1v-1H8v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-1.3A2 2 0 0 1 4 17V5a2 2 0 0 1 1-2Zm1 3v6h12V6H6Zm1.5 10.5a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Zm9 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6Z"/></svg>',
    warn: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" d="M12 3 2 20h20L12 3Z"/><path stroke="currentColor" stroke-width="2" stroke-linecap="round" d="M12 10v4.5M12 17.4v.1"/></svg>',
    pin: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M12 21s7-6.2 7-11.5a7 7 0 1 0-14 0C5 14.800 12 21 12 21Z"/><circle cx="12" cy="9.500" r="2.300" fill="currentColor"/></svg>',
  };

  /** Fixed-width digit cells so a change can roll without the line jiggling; real text sits beside for screen readers. */
  const digits = (str, key) => `<span class="sr">${esc(str)}</span><span class="dg" aria-hidden="true"${key ? ` data-dg="${key}"` : ""}>${[...String(str)].map((c) => (/\d/.test(c) ? `<span class="d">${c}</span>` : `<span class="dx">${esc(c)}</span>`)).join("")}</span>`;
  const seen = new Map();
  /** After a render: roll every digit whose value changed since the last render. */
  function rollDigits(rootEl) {
    rootEl.querySelectorAll("[data-dg]").forEach((el) => {
      const now = el.textContent, was = seen.get(el.dataset.dg);
      seen.set(el.dataset.dg, now);
      if (reduced || was == null || was === now || was.length !== now.length) return;
      [...el.children].forEach((c, i) => {
        if (was[i] === now[i]) return;
        c.innerHTML = `<span class="d-old">${esc(was[i])}</span><span class="d-new">${esc(now[i])}</span>`;
        c.style.setProperty("--i", i);
        c.classList.add("roll");
      });
    });
  }

  /** Warning notes that must stay visible wherever the route appears. */
  function warnings(r) {
    const t = T.routes[r.id];
    return (r.flags || []).filter((f) => t[f]).map((f) => `<p class="warn">${ICON.warn}<span>${esc(fill(t[f], { whatsapp: r.whatsapp || "" }))}</span></p>`).join("");
  }
  const livery = (r) => `style="--c:${r.color};--on:${textOn(r.color)}"`;
  const langNav = () => `<nav class="langs" aria-label="${esc(T.nav.language)}">${["en", "th", "ru"].map((l) => `<a href="${href(location.pathname.split("/").pop(), { ...Object.fromEntries(q), lang: l })}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="true"' : ""}>${esc(D.i18n[l].lang.short)}</a>`).join("")}</nav>`;
  const masthead = () => `<a class="skip" href="#main">${esc(T.ui.skip)}</a><header class="mast"><a class="brand" href="${href("home.html")}">${esc(T.site.name)}</a>${langNav()}</header>`;
  const footer = () => `<footer class="foot"><p>${esc(T.ui.disclaimer)}</p><p>${esc(T.home.sourcesText)}</p><p>${esc(T.ui.offlineTip)}</p></footer>`;

  /** Re-render when the Phuket minute changes; fn(sec) every second for the calm progress cue. */
  function everyMinute(render, tick) {
    let last = -1;
    const loop = () => {
      const sec = nowSec(), m = Math.floor(sec / 60);
      if (m !== last) { last = m; render(m, sec); }
      if (tick) tick(sec);
    };
    loop();
    if (!isStatic) { setInterval(loop, Math.max(50, 1000 / speed)); document.addEventListener("visibilitychange", loop); }
  }

  /** A re-render replaces the DOM; put keyboard focus back where it was (by id, else by position among focusable things). */
  const FOCUSABLE = "a[href], button, summary, [tabindex]";
  function keepFocus(rootEl, draw) {
    const a = document.activeElement, inside = a && rootEl.contains(a);
    const id = inside && a.id, idx = inside ? [...rootEl.querySelectorAll(FOCUSABLE)].indexOf(a) : -1;
    draw();
    const el = (id && document.getElementById(id)) || (idx >= 0 && rootEl.querySelectorAll(FOCUSABLE)[idx]);
    if (el) el.focus({ preventScroll: true });
  }

  g.PBRPage = { keepFocus, q, lang, T, S, isStatic, reduced, nowSec, esc, fill, dur, fareText, dateText, stopHtml, stopAlt, stopByEn, href, routeHref, ICON, digits, rollDigits, warnings, livery, masthead, footer, everyMinute };
})(typeof window !== "undefined" ? window : globalThis);
