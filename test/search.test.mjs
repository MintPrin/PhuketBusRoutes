import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { search } from "../src/lib/search.mjs";

const routes = JSON.parse(readFileSync(new URL("../src/data/routes.json", import.meta.url), "utf8"));
const stops = [...new Set(routes.flatMap((r) => [...r.stops, ...(r.stopsInbound ?? [])]).map((s) => `${s.en}|${s.th}`))];
const places = [["Patong", "ป่าตอง", "芭东", "Патонг"], ["Karon", "กะรน"], ["Kata", "กะตะ"], ["Rawai", "ราไวย์"], ["Kamala", "กมลา"],
  ["Surin Beach", "หาดสุรินทร์"], ["Airport", "Aéroport", "HKT", "สนามบิน"]];
const named = new Set(places.map((p) => p[0]));
const items = [...places, ...stops.map((s) => s.split("|")).filter(([en]) => !named.has(en))];
const sights = JSON.parse(readFileSync(new URL("../src/data/sights.json", import.meta.url), "utf8"));
items.push(...sights.map((s) => [s.en, s.th, ...(s.also ?? [])].filter(Boolean)));
const find = (q) => search(q, items, 6).map((i) => items[i][0]);

test("common misspellings reach the right place first", () => {
  for (const [typed, want] of Object.entries({
    patang: "Patong", pathong: "Patong", "Patong Beach Hotel": "Patong", ptaong: "Patong", karron: "Karon", rawaii: "Rawai", rawia: "Rawai",
    kammala: "Kamala", kamla: "Kamala", "sureen beach": "Surin Beach", aeroport: "Airport", hkt: "Airport", airpot: "Airport",
    "ปาตอง": "Patong", "ราไว": "Rawai", "芭东": "Patong", "патонг": "Patong",
    "big budha": "Phuket Big Buddha", "jung ceylon": "Jungceylon", jungcelon: "Jungceylon", "promtep cape": "Promthep Cape", "wat chalong": "Wat Chalong",
    "nai harn": "Nai Harn Beach", "bang tao": "Bang Tao Beach", "bangla road": "Bangla Road", novotel: "Novotel Phuket City Phokeethra",
    "boat lagun": "Boat Lagoon", "centrl phuket": "Central Phuket", "bang la": "Bangla Police Box Patong",
  })) assert.equal(find(typed)[0], want, typed);
});

test("names that look alike stay apart", () => {
  assert.equal(find("kata")[0], "Kata");
  assert.ok(!find("kata").includes("Kathu"));
  assert.equal(find("kathu")[0], "Kathu");
  assert.ok(!find("kathu").includes("Kata"));
  assert.equal(find("katu")[0], "Kathu");
  assert.equal(find("karon")[0], "Karon");
  assert.ok(!find("karon").includes("Kata"));
  // Two different Surins: both are offered, the beach first.
  assert.deepEqual(find("surin").slice(0, 2), ["Surin Beach", "Surin Circle Clock Tower"]);
});

test("a place we do not list finds nothing instead of a wrong stop", () => {
  for (const q of ["Phi Phi", "Khao Lak", "Krabi", "Pattaya", "Koh Samui", "x", "", "!!!"]) assert.deepEqual(find(q), [], q);
});

test("every stop finds itself by its English and Thai name", () => {
  for (const s of stops) for (const n of s.split("|")) assert.equal(search(n, items, 6).some((i) => items[i][0] === s.split("|")[0]), true, n);
});

test("every pin and sight is on Phuket", () => {
  const pins = [...routes.flatMap((r) => [...r.stops, ...(r.stopsInbound ?? [])]).flatMap((s) => [s.pin, s.pinBack]).filter(Boolean), ...sights.map((s) => s.at)];
  assert.ok(pins.length > 200);
  for (const [lat, lon] of pins) assert.ok(lat > 7.74 && lat < 8.21 && lon > 98.25 && lon < 98.45, `${lat},${lon}`);
});
