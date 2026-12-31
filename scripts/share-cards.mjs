// Draws the 1200x630 link-preview cards (og:image) into public/og/<page-key>.png.
// Run after a route name or summary changes:  CHROME=/path/to/chrome-headless-shell node scripts/share-cards.mjs
// Needs Chromium's "headless shell" build (full Chrome hangs here) and an internet connection (web fonts). Cards carry names and places
// only, never times or fares, so a card can't go stale when a timetable changes.
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const chrome = process.env.CHROME;
if (!chrome) throw new Error("Set CHROME to the path of chrome-headless-shell");
const root = new URL("..", import.meta.url).pathname;
const json = (p) => JSON.parse(readFileSync(root + p, "utf8"));
const { routes: R, home: H } = json("src/i18n/en.json");
const livery = Object.fromEntries(json("src/data/routes.json").map((r) => [r.id, r.livery]));
const logo = readFileSync(root + "public/favicon.svg", "utf8");
const INK = "#0E1733";

const TRIP = "Every departure, with arrival times";
// key: [headline, subline, route whose bus to draw (none = the three buses)]
const CARDS = {
  home: ["Phuket, by bus.", "Timetables, stops, fares and where to board"],
  ...Object.fromEntries(Object.keys(livery).map((id) => [id, [R[id].name, R[id].summary, id]])),
  airport: ["Phuket Airport bus", "Which bus to Patong, Kata, Rawai or Phuket Town"],
  patong: [H.tripAirportPatong, "Smart Bus, Airport Express and the Town–Patong bus"],
  kataKaron: [H.tripAirportKata, TRIP, "P1"],
  rawai: [H.tripAirportRawai, TRIP, "P1"],
  kamalaSurin: [H.tripAirportKamala, TRIP, "P1"],
  town: [H.tripAirportTown, "Airport bus 8411, then the free Dragon Line", "P2"],
  map: ["Phuket bus map", "6 routes on one simple map"],
  toAirport: ["Bus to Phuket Airport", "From Patong, Kata, Rawai and Phuket Town"],
  lastBus: ["Last bus in Phuket", "When each route stops for the night"],
  about: ["About this guide", "Where the timetables come from and how they are checked"],
};

// The logo's bus, 34 units wide. Rear buses hide behind the front one, so they get no wheels.
const bus = (x, y, k, body, { band, mark, wheels = true } = {}) => {
  const glass = body === "#FFFFFF" ? "#A6DEE8" : "#FFF8EA";
  const windows = [0, 1, 2].map((i) => `<path d="M${5.1 + i * 8.33} 11V7.6a3.57 3.57 0 0 1 7.13 0V11z" fill="${glass}"/>`).join("");
  const wheel = (cx) => `<circle cx="${cx}" cy="17.3" r="3.1" fill="#FFF8EA" stroke="${INK}" stroke-width="2.3"/>`;
  return `<g transform="translate(${x} ${y}) scale(${k})"><rect x="1.15" y="1.15" width="31.7" height="16" rx="5" fill="${body}"/>
    ${band ? `<rect x="1.15" y="12.2" width="31.7" height="1.9" fill="${band}"/>` : ""}${windows}
    ${mark ? `<text x="17" y="15" text-anchor="middle" font-family="DM Sans" font-weight="800" font-size="3.9" fill="${INK}">${mark}</text>` : ""}
    <rect x="1.15" y="1.15" width="31.7" height="16" rx="5" fill="none" stroke="${INK}" stroke-width="2.3"/>${wheels ? wheel(8.7) + wheel(25.3) : ""}</g>`;
};
// A route whose bus colour we could not confirm gets the three buses instead of a made-up one.
const art = (id) => {
  const l = livery[id];
  if (l) return bus(730, 268, 12.2, l.body, l);
  return bus(850, 138, 8.6, "#FFFFFF", { wheels: false }) + bus(790, 226, 9.2, "#F5843C", { wheels: false }) + bus(725, 325, 9.9, "#3A86FF");
};
const wave = (y, amp, fill) => `<path d="M-40 ${y}${`q40 ${-amp} 80 0t80 0`.repeat(8)}V640H-40z" fill="${fill}"/>`;

const page = ([title, sub, id]) => `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=DM+Sans:opsz,wght@9..40,500;9..40,800&display=block">
<style>*{margin:0;box-sizing:border-box}body{width:1200px;height:630px;overflow:hidden;background:#D3EEF6;color:${INK};font-family:"DM Sans"}
svg.scene{position:absolute;inset:0}.name{position:absolute;left:70px;top:44px;display:flex;align-items:center;gap:20px;font:800 34px "DM Sans"}
.name svg{width:76px;height:76px}.text{position:absolute;left:70px;top:146px;width:610px}
h1{font:400 ${title.length > 24 ? 80 : 98}px/.98 "Instrument Serif";letter-spacing:-.01em;text-wrap:balance}p{font:500 33px/1.3 "DM Sans";margin-top:18px;color:#3A4562;text-wrap:balance}
.url{position:absolute;left:70px;bottom:22px;font:800 30px "DM Sans"}</style>
<svg class="scene" viewBox="0 0 1200 630"><circle cx="900" cy="215" r="150" fill="#FFD25E"/>${wave(478, 26, "#A6DEE8")}${wave(520, 26, "#6CC3D5")}${art(id)}${wave(572, 18, "#FFF8EA")}</svg>
<div class="name">${logo}<span>Phuket Bus Routes</span></div><div class="text"><h1>${title.replace(" →", "\u00a0→")}</h1><p>${sub}</p></div><div class="url">phuketbusroutes.com</div>`;

const dir = mkdtempSync(join(tmpdir(), "cards-"));
const run = promisify(execFile);
const draw = async ([key, card]) => {
  const file = join(dir, `${key}.html`);
  writeFileSync(file, page(card));
  await run(chrome, ["--headless", "--disable-gpu", "--hide-scrollbars", "--window-size=1200,630", "--virtual-time-budget=8000",
    `--user-data-dir=${join(dir, key)}`, `--screenshot=${root}public/og/${key}.png`, `file://${file}`], { timeout: 40_000 });
};
const todo = Object.entries(CARDS);
while (todo.length) await Promise.all(todo.splice(0, 4).map(draw)); // four at a time
console.log(`${Object.keys(CARDS).length} cards → public/og`);
