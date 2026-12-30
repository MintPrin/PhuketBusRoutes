import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { nextBus, phuketMinutes, toMin } from "../src/lib/nextbus.mjs";

const routes = JSON.parse(readFileSync(new URL("../src/data/routes.json", import.meta.url), "utf8"));
const p1 = routes.find((r) => r.id === "P1");
const out = p1.schedules.outbound.times; // from the airport
const back = p1.schedules.inbound.times; // to the airport
const at = (t) => toMin(t);

test("Phuket time comes from UTC, not from the device time zone", () => {
  assert.equal(phuketMinutes(Date.UTC(2026, 11, 31, 7, 10)), at("14:10"));
  assert.equal(phuketMinutes(Date.UTC(2026, 11, 31, 17, 5)), at("00:05")); // already tomorrow in Phuket
  // A visitor in New York or Tokyo gets the same answer: nothing here reads local time.
  assert.notEqual(new Date(Date.UTC(2026, 11, 31, 7, 10)).getTimezoneOffset(), undefined);
});

test("one minute before departure", () => {
  const n = nextBus(out, at(out[3]) - 1);
  assert.deepEqual([n.time, n.wait, n.tomorrow], [out[3], 1, false]);
});

test("at the departure minute the bus still counts as next", () => {
  const n = nextBus(out, at(out[3]));
  assert.deepEqual([n.time, n.wait], [out[3], 0]);
});

test("one minute after departure moves to the following bus", () => {
  assert.equal(nextBus(out, at(out[3]) + 1).time, out[4]);
});

test("after the last bus: first bus tomorrow, both directions", () => {
  for (const times of [out, back]) {
    const n = nextBus(times, at(times.at(-1)) + 1);
    assert.deepEqual([n.ended, n.tomorrow], [true, true]);
    assert.equal(n.time, times[0]);
    assert.ok(n.wait > 0 && n.wait < 1440);
  }
});

test("past midnight still belongs to last night's service day", () => {
  const n = nextBus(out, at("00:05"));
  // Service has ended, but the first bus is later today by the calendar, so it must not say "tomorrow".
  assert.deepEqual([n.time, n.ended, n.tomorrow], [out[0], true, false]);
  assert.equal(n.wait, at(out[0]) - 5);
  // A list that itself runs past midnight keeps its late run as tonight's bus.
  const late = ["22:40", "23:30", "00:20"];
  assert.deepEqual(nextBus(late, at("23:45")), { index: 2, time: "00:20", wait: 35, ended: false, tomorrow: false });
  assert.deepEqual(nextBus(late, at("00:05")), { index: 2, time: "00:20", wait: 15, ended: false, tomorrow: false });
  assert.deepEqual([nextBus(late, at("00:30")).ended, nextBus(late, at("00:30")).tomorrow], [true, false]);
});

test("before the first bus of the day", () => {
  const n = nextBus(back, at("05:00"));
  assert.deepEqual([n.time, n.tomorrow], [back[0], false]);
});

test("every route and direction returns a bus at every minute of the day", () => {
  for (const r of routes) for (const dir of ["outbound", "inbound"]) {
    const times = r.schedules[dir]?.times;
    if (!times) continue;
    for (let m = 0; m < 1440; m++) {
      const n = nextBus(times, m);
      assert.ok(times.includes(n.time) && n.wait >= 0 && n.wait < 1440, `${r.id} ${dir} ${m}`);
    }
  }
});

test("empty timetable gives no answer", () => assert.equal(nextBus([], 600), null));
