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
const find = (q) => search(q, items, 6).map((i) => items[i][0]);

test("common misspellings reach the right place first", () => {
  for (const [typed, want] of Object.entries({
    patang: "Patong", pathong: "Patong", "Patong Beach Hotel": "Patong", ptaong: "Patong", karron: "Karon", rawaii: "Rawai", rawia: "Rawai",
    kammala: "Kamala", kamla: "Kamala", "sureen beach": "Surin Beach", aeroport: "Airport", hkt: "Airport", airpot: "Airport",
    "ปาตอง": "Patong", "ราไว": "Rawai", "芭东": "Patong", "патонг": "Patong",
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

test("a place without a stop finds nothing instead of a wrong stop", () => {
  for (const q of ["Phi Phi", "Chalong", "Nai Harn", "Big Buddha", "Promthep Cape", "Khao Lak", "Krabi", "x", "", "!!!"]) assert.deepEqual(find(q), [], q);
});

test("every stop finds itself by its English and Thai name", () => {
  for (const s of stops) for (const n of s.split("|")) assert.equal(search(n, items, 6).some((i) => items[i][0] === s.split("|")[0]), true, n);
});
