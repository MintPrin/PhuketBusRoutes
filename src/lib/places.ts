// What the home search can find: the picker's places first, then every stop on every route.
import { LANGS, dict, type Lang } from "./i18n";
import { ROUTES, inboundStops, type Route, type Stop } from "./routes";

export const PLACE_IDS = ["patong", "karon", "kata", "rawai", "kamala", "surin", "town", "oldtown", "airport"] as const;
export type PlaceId = (typeof PLACE_IDS)[number];

export const placeName = (id: PlaceId, lang: Lang): string => {
  const d = dict(lang);
  return id === "town" ? d.pages.map.areaTown : id === "oldtown" ? d.pages.map.areaOldTown : d.areas[id];
};

// Other spellings of the same names only. Never map a hotel or sight to a stop here: that is a new fact and needs a source.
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
/** Every stop once per route, with the anchor of its line on the route page. Stops named like a place are left to the place. */
export const searchStops: { route: Route; stop: Stop; anchor: string }[] = ROUTES.flatMap((route) => {
  const seen = new Set<string>();
  return (["outbound", "inbound"] as const).flatMap((dir) =>
    (dir === "outbound" ? route.stops : inboundStops(route)).flatMap((stop, i) => {
      if (seen.has(stop.en) || placeEn.has(stop.en)) return [];
      seen.add(stop.en);
      return [{ route, stop, anchor: stopAnchor(route, dir, i) }];
    }));
});
