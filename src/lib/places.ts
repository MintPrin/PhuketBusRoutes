// What the home search can find: the picker's places first, then every stop on every route, then sights and hotels.
import sights from "../data/sights.json";
import { LANGS, dict, langMeta, type Lang } from "./i18n";
import { ROUTES, inboundStops, type Route, type Stop } from "./routes";

export const PLACE_IDS = ["patong", "karon", "kata", "rawai", "kamala", "surin", "town", "oldtown", "airport"] as const;
export type PlaceId = (typeof PLACE_IDS)[number];

export const placeName = (id: PlaceId, lang: Lang): string => {
  const d = dict(lang);
  return id === "town" ? d.pages.map.areaTown : id === "oldtown" ? d.pages.map.areaOldTown : d.areas[id];
};

// Other spellings of the same names only. Hotels and sights go in data/sights.json with their location.
const SPELLINGS: Partial<Record<PlaceId, string[]>> = {
  patong: ["Pa Tong", "Ptong", "Hat Patong", "ปาตอง", "หาดป่าตอง"],
  karon: ["Ka Ron", "Garon", "Hat Karon", "หาดกะรน", "การน"],
  kata: ["Ka Ta", "Gata", "Hat Kata", "หาดกะตะ", "กาตะ"],
  rawai: ["Ra Wai", "Lawai", "หาดราไวย์", "ราไว"],
  kamala: ["Kammala", "Gamala", "หาดกมลา"],
  surin: ["Hat Surin", "สุรินทร์"],
  town: ["Phuket City", "Mueang Phuket", "Muang Phuket", "ตัวเมืองภูเก็ต", "ในเมือง"],
  oldtown: ["Phuket Old Town", "เมืองเก่าภูเก็ต", "ย่านเมืองเก่า"],
  airport: ["HKT", "Phuket International Airport", "ท่าอากาศยานภูเก็ต", "สนามบินภูเก็ต"],
};
/** A place answers to its name in every language, whatever language the page is in. */
export const placeNames = (id: PlaceId) => [...new Set([...LANGS.map((l) => placeName(id, l.code)), ...(SPELLINGS[id] ?? [])])];

export const stopAnchor = (r: Route, dir: "outbound" | "inbound", i: number) => `${r.slug}-${dir === "outbound" ? "out" : "in"}-${i + 1}`;

const placeEn = new Set([...PLACE_IDS.map((id) => placeName(id, "en")), "Phuket International Airport"]);
type StopLine = { route: Route; stop: Stop; anchor: string };
/** Every stop in each direction, with the anchor of its line on the route page. */
const stopLines: StopLine[] = ROUTES.flatMap((route) =>
  (["outbound", "inbound"] as const).flatMap((dir) =>
    (dir === "outbound" ? route.stops : inboundStops(route)).map((stop, i) => ({ route, stop, anchor: stopAnchor(route, dir, i) }))));
/** The search list: each stop once per route. Stops named like a place are left to the place. */
export const searchStops = stopLines.filter(({ route, stop }, i) =>
  !placeEn.has(stop.en) && stopLines.findIndex((x) => x.route === route && x.stop.en === stop.en) === i);

/** Straight-line metres; exact enough at island size. */
export function metresBetween([a, b]: [number, number], [c, d]: [number, number]): number {
  const rad = Math.PI / 180;
  return 6371000 * Math.hypot((c - a) * rad, (d - b) * rad * Math.cos(a * rad));
}
/** Beyond this we say there is no stop nearby instead of sending someone on a long walk. */
const WALKABLE = 1000;
// Where you can get off. Smart Bus counts only stops served coming from the airport: some Patong stops are for the way back only.
const dropOffs = stopLines.filter(({ route, anchor, stop }) => stop.pin && !(route.id === "P1" && anchor.includes("-in-")));

type Sight = { en: string; th: string; also?: string[]; at: [number, number]; osm: string };
export const searchSights = (sights as unknown as Sight[]).map((s) => {
  const [near] = dropOffs.map((x) => ({ ...x, metres: metresBetween(s.at, x.stop.pin!) })).sort((a, b) => a.metres - b.metres);
  return { ...s, ...near, walkable: near.metres <= WALKABLE, names: [s.en, s.th, ...(s.also ?? [])].filter(Boolean) };
});

/** "250 m" or "1.7 km", in the page's language. Rounded: these are straight lines to the middle of a place. */
export function distanceText(metres: number, lang: Lang): string {
  const near = metres < 950;
  return new Intl.NumberFormat(langMeta(lang).htmlLang, { style: "unit", unit: near ? "meter" : "kilometer", maximumFractionDigits: near ? 0 : 1 })
    .format(near ? Math.max(50, Math.round(metres / 50) * 50) : metres / 1000);
}
