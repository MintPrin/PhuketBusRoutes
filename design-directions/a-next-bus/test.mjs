// Self-check for the time logic: node test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
const require = createRequire(import.meta.url);
globalThis.window = globalThis;
require("../shared/data.js");
require("./pbr.js");
const C = globalThis.PBRCore;
const at = (t) => C.serviceNow(C.toMin(t));
const next = (placeId, t) => C.servicesFrom(placeId).filter((s) => !s.loop).map((s) => ({ s, st: C.status(s, at(t)) }));
const soonest = (placeId, t) => next(placeId, t).filter((x) => !x.st.ended).sort((a, b) => a.st.next.t - b.st.next.t)[0];

// every place resolves against the data
for (const p of C.PLACES) C.servicesFrom(p.id);

// stop-time columns agree with the plain schedules where both exist
const p1 = C.route("P1");
assert.deepEqual(C.service("P1", "outbound", "Phuket International Airport").deps.map((d) => C.hhmm(d.t)), p1.schedules.outbound.times);
assert.deepEqual(C.service("P1", "inbound", "Rawai Beach").deps.map((d) => C.hhmm(d.t)), p1.schedules.inbound.times);

// mid-day: next from the airport is whatever the data says comes first after 14:10
let x = soonest("airport", "14:10");
const all = ["P1", "P2", "P3"].flatMap((id) => C.route(id).schedules.outbound.times).filter((t) => t >= "14:10").sort();
assert.equal(C.hhmm(x.st.next.t), all[0]);
assert.equal(x.st.wait, C.toMin(all[0]) - C.toMin("14:10"));

// after the last bus: everything ended, first bus is tomorrow
assert.ok(next("airport", "23:50").every((y) => y.st.ended && y.st.tomorrow));
// just after midnight: still ended, but the first bus is today, not "tomorrow"
x = next("airport", "00:05");
assert.ok(x.every((y) => y.st.ended && !y.st.tomorrow));
assert.equal(x[0].st.wait, C.toMin(p1.schedules.outbound.times[0]) - 5);
// ...and the last run is still on the road, so Patong still has a bus coming
assert.ok(C.onRoad(p1, "outbound", at("00:05")).length >= 1);
x = soonest("patong", "00:05");
assert.equal(x.s.key, "P1-outbound");
assert.ok(x.st.next.t > C.DAY && x.st.wait > 0 && x.st.wait < 60);
// before the first bus
x = soonest("airport", "05:30");
assert.equal(x.st.i, 0);
// doubtful departure = last outbound of the flagged route only
const p2 = C.service("P2", "outbound", "Phuket International Airport");
assert.deepEqual(p2.deps.filter((d) => d.doubtful).map((d) => C.hhmm(d.t)), [C.route("P2").schedules.outbound.times.at(-1)]);
// loop route never gets generated times
assert.equal(C.servicesFrom("oldtown")[0].deps.length, 0);
assert.equal(C.loopState(C.route("P5"), at("14:10")), "running");
assert.equal(C.loopState(C.route("P5"), at("23:50")), "after");

// text on every bus colour reaches AA
for (const r of globalThis.PBR.routes) {
  const c = C.contrast(r.color, C.textOn(r.color));
  assert.ok(c >= 4.5, `${r.id} ${c}`);
  console.log(r.id, r.color, "text", C.textOn(r.color), c.toFixed(2) + ":1");
}
for (const [n, a, b] of [["ink/paper", "#0E0E0E", "#F3EDDF"], ["mute/paper", "#5C544A", "#F3EDDF"], ["mute/deep", "#5C544A", "#E9DEC6"], ["vermillion/paper", "#A32A16", "#F3EDDF"], ["vermillion/tint", "#A32A16", "#FAF6EC"], ["vermillion/deep", "#A32A16", "#E9DEC6"]]) {
  const c = C.contrast(a, b);
  assert.ok(c >= 4.5, `${n} ${c}`);
  console.log(n, c.toFixed(2) + ":1");
}

// nothing typed in: no clock time or baht amount in our own source (URL-param examples in comments aside)
for (const f of readdirSync(new URL(".", import.meta.url)).filter((f) => /\.(html|js|css)$/.test(f))) {
  const src = readFileSync(new URL(f, import.meta.url), "utf8").replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!/\b\d\d:\d\d\b/.test(src), `${f} contains a typed time`);
  assert.ok(!/\d\s*฿|฿\s*\d/.test(src), `${f} contains a typed fare`);
}
console.log("ok");
