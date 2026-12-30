// Next scheduled departure from a list of "HH:MM" times. Pure; shared by the pages and `npm test`.
// Phuket is UTC+7 all year, so the clock is computed from UTC and never from the device's time zone.
export const DAY = 1440;
// shortcut: the service day turns over at 04:00 (no listed bus runs 02:00-04:59); revisit if a night bus appears.
export const CUT = 240;
export const toMin = (t) => +t.slice(0, 2) * 60 + +t.slice(3, 5);
export const phuketMinutes = (ms) => Math.floor(ms / 60000 + 420) % DAY;
const svc = (m) => (m < CUT ? m + DAY : m);

/**
 * `ended`: today's service is over, so `time` is the first bus of the next service day.
 * `tomorrow`: that bus is on the next calendar day (false between midnight and the 04:00 cut).
 * @returns {{index:number,time:string,wait:number,ended:boolean,tomorrow:boolean}|null}
 */
export function nextBus(times, nowMin) {
  if (!times.length) return null;
  const now = svc(nowMin);
  let best = null;
  times.forEach((t, index) => {
    const wait = svc(toMin(t)) - now;
    if (wait >= 0 && (!best || wait < best.wait)) best = { index, time: t, wait, ended: false, tomorrow: false };
  });
  if (best) return best;
  // After the last bus: the first bus of the next service day.
  const first = times.reduce((a, t, i) => (svc(toMin(t)) < svc(toMin(times[a])) ? i : a), 0);
  return { index: first, time: times[first], wait: svc(toMin(times[first])) + DAY - now, ended: true, tomorrow: nowMin >= CUT };
}
