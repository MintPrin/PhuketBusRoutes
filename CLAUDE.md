# PhuketBusRoutes — Claude Project Guide

## Project
Static guide to Phuket public buses at `phuketbusroutes.com`, in 8 languages (en, th, ru, zh, ko, ja, de, fr). Six routes: P1 Smart Bus (airport–Rawai), P2 airport bus 8411 (airport–Town), P3 Airport Bus Express (airport–Kata), P4 Smart Bus Route 2 (Town–Patong), P5 free Dragon Line (Old Town loop), P6 provincial airport bus 8580 (airport–Rawai through the middle of the island). Hosted on **Vercel**.

Every route and trip has its own indexable URL. Before October 2026 the site was a React SPA where everything lived on `/`; it was rebuilt in Astro so search engines and AI crawlers get real HTML.

## Stack
- **Astro 7** static build (`output: static`, `build.format: file`), no integrations. Keep `compressHTML: true`: the newer default drops spaces between inline words
- **Tailwind CSS v3** via PostCSS (`tailwind.config.mjs`, `postcss.config.js`)
- No React, no client framework, no animation library. One small inline script (`lib/nextbus.mjs` + `lib/client.js`, inlined by `Base.astro`): next departure, Phuket clock, direction tabs, the home place picker, the Thai driver card, language menu. Inline on purpose, so it works on pages saved for offline use.
- Output: `dist/` (gitignored)

## Layout
```
src/
├── data/routes.json        # Single source of truth for facts: stops, times, fares, passes, boarding flags
├── data/sights.json        # Sights and hotels the home search knows, with locations
├── i18n/<lang>.json        # All copy. en.json is the source; others must match its keys/placeholders/numbers
├── lib/
│   ├── i18n.ts             # LANGS, dict(), fill(), pathFor()/urlFor()
│   ├── routes.ts           # Route type + helpers (fareText, duration, typicalRide, legRows)
│   ├── nextbus.mjs         # Pure next-departure logic in Phuket time (UTC+7); tested by `npm test`
│   ├── search.mjs          # Pure place/stop matcher that forgives spelling; tested by `npm test`
│   ├── places.ts           # What the home search can find: places, their other spellings, every stop
│   ├── client.js           # Page behaviour; reads times from data attributes already in the HTML
│   ├── content.ts          # pageVars(): every number a page's copy mentions, computed from routes.json
│   ├── pages.ts            # Page list + slugs
│   └── seo.ts              # JSON-LD builders (WebPage, BreadcrumbList, FAQPage, BusTrip)
├── components/             # Nav, Footer, PageHead, Scene, HomePicker, HolidayNotice, Timetable, StopTimes, NextBoard, NextBlock, BusArt, Steps, Facts, DriverBtn, Faq, BusMap, Related
│   └── pages/              # Home, RoutePage, AirportPage, TripPage, TownPage, PatongPage, MapPage, ExtraPage (to-airport, last-bus, about)
├── layouts/Base.astro      # <head>: title, description, canonical, hreflang x8 + x-default, GA4
└── pages/
    ├── [...path].astro     # Generates every language × page (17 pages × 8 = 136)
    ├── 404.astro
    ├── sitemap.xml.ts      # Sitemap with hreflang alternates
    ├── llms.txt.ts         # /llms.txt for AI assistants, built from routes.json + en.json
    └── sw.js.ts            # Offline service worker, generated per build (see "Offline" below)
scripts/check-i18n.mjs      # Runs before every build; fails on key/placeholder/number drift
scripts/check-dist.mjs      # Runs after every build; fails on broken links, missing canonical/hreflang/JSON-LD, missing sw.js/llms.txt/sitemap
test/search.test.mjs        # Search: misspellings, look-alike names (Kata/Kathu, two Surins), places with no stop
test/nextbus.test.mjs       # `npm test`: next-departure logic, run twice (device in and out of Phuket time)
scripts/indexnow.mjs        # After a deploy: pings Bing/Yandex/Naver with every sitemap URL (key file in public/)
scripts/share-cards.mjs     # Draws public/og/<page-key>.png link-preview cards (needs CHROME, see the file); run after a route name changes
public/                     # favicons, robots.txt, site.webmanifest
vercel.json                 # framework astro, cleanUrls, host redirects
```

URLs: English at `/`, `/phuket-smart-bus`; other languages prefixed: `/th`, `/th/phuket-smart-bus`.

Pages: home, 6 route pages, airport hub (`/phuket-airport-bus`), trip pages (`/patong-bus`, `/airport-to-kata-karon`, `/airport-to-rawai`, `/airport-to-kamala-surin`, `/airport-to-phuket-town`), bus map, `/bus-to-phuket-airport`, `/last-bus-phuket`, `/about`. Smart Bus trip pages read arrival times from the P1 `stopTimes` matrix via `TRIPS` in `lib/pages.ts`.

## Data rules (accuracy is the product)
- Facts live only in `src/data/routes.json`. Copy pulls numbers in through `{placeholders}` filled by `lib/content.ts`, so a timetable change updates all 8 languages at once.
- Never invent a time, fare or stop. If a fact is unverified, flag it (see P3 `fareUnconfirmed` and its `noteOut`/`noteIn`) instead of guessing. Temporary notices live in `src/data/notices.json`.
- Operator Facebook pages are the real source; official sites lag (P3's site now redirects to ads). The P1 `stopTimes` matrix is transcribed from the operator's "Start 16 January 2026" timetable images.
- After a data check, update `lastVerified` on the route.
- Next departure: computed in the browser from `data-times` in the HTML, always in Phuket time, never from the device time zone. Lists that feed it must be confirmed times: a direction flagged `inboundUnverified` and frequency-only routes (Dragon Line) get no countdown. Labels say "next departure" and "scheduled", never "live". After the last bus the page shows the first bus tomorrow.
- Home picker (`HomePicker.astro`): tiles are real links to trip pages; with scripts they open an answer already in the HTML. Every answer is built from `routes.json` (Smart Bus legs from the `stopTimes` matrix). Unverified directions show their note and no countdown.
- Home search (`lib/search.mjs`, `lib/places.ts`): spelling guesses show only when nothing matches as typed, and never open by themselves. `SPELLINGS` holds other spellings of the same names only. Hotels and sights live in `data/sights.json` with their OpenStreetMap location and id; the nearest stop and distance are computed at build, never typed in. Over 1 km the row says there is no stop nearby. OpenStreetMap must stay credited (home page, sources).
- Stop pins: `pin` (and `pinBack` for the other side of the road) in `routes.json`. P1, P4, P5 come from the operator tracker (`https://smartbus.phuket.cloud/api/stops`), P2 from Phuket OneMap (`https://onemap.phuket.cloud`, 2025 map). The tracker and OneMap share the same coordinates and both can be outdated, so they count as ONE source: a pin stays only if OpenStreetMap shows the stop or its namesake beside it, or the operator's Facebook map does (checked 2026-12-31). Where they disagree with an operator's Facebook post on times, stops or routes, Facebook wins. No support, no pin: the link then searches the name (all of P3, Thalang, Boat Lagoon and Phuket Town on P2, PTT Kathu on P4, Suriyadet Circle and Downtown Market on P5).
- Home answers live in the address hash. Phones: opening one adds a history entry so Back returns to the tiles. Set the hash, never `pushState`/`replaceState` (Umami counts those as page views).
- Feedback form (`Feedback.astro`), for mistakes and ideas, with optional topic buttons (`KINDS` in `api/report.js` must match): posts to `api/report.js`, a small Vercel function that passes it to the owner's private Telegram bot. It stores nothing. `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` live only in the Vercel project settings; this repo is public, so never write them here. Optional email, used only to reply. Limits: Vercel firewall rule `report-form` (per IP), then in the function 3 per visitor and 20 in total per 10 minutes, 60 a day, no repeats, no links, 1,000 characters, nothing sent within 2 seconds of opening the form.
- Page order on every page: heading, next departure with boarding and fare, the one-line notice, then the intro (`PageHead` default slot).
- P6 (8580): the operator's Facebook page "PPAO Smartbus" posts a dated timetable every day; that wins. The stop lists come from its route viewer, linked from `https://smartbus.phuketpao.go.th/` (some English names there are wrong and corrected here). The fare table is the sheet posted inside the bus, November 2026. No pins, and only QR payment is confirmed.
- Bus drawings: colours come from `livery` in `routes.json`, which must name its source. A route without `livery` gets a dashed outline and no colour word (P4, P5 today).
- The site's P1–P6 codes are internal. Do not show them to visitors, except "P3", which is painted on the Express bus.

## Offline (service worker)
Travellers often land without data, so `/sw.js` saves every page of the visitor's language on their first online visit. Guards against showing an old timetable:
1. Network first: online visitors always get the live page.
2. `VERSION` is the build time, so every deploy deletes all older saved pages on the next online visit.
3. Saved pages older than 14 days (`MAX_AGE_DAYS`) are never shown offline; the visitor gets a "connect to check" page.
4. Any saved page shown offline gets a banner with the date it was saved (`ui.offline*` strings).

## Share cards
`public/og/<key>.png` (1200×630) carry names and places only, never times or fares, so they can't go stale. Regenerate with `CHROME=<path to chrome-headless-shell> node scripts/share-cards.mjs` if a route name or summary changes, then raise `?v=` on `ogImage` in `Base.astro` so chat apps fetch the new picture.

## Copy rules
- `en.json` is the source. Edit it first, then mirror the change in every other language file.
- Thai copy says "รถบัส", never "รถเมล์". Never claim "checked by hand" in any language.
- `npm run check:i18n` must pass: same keys, same placeholders, same digits as English. Write numbers in other languages as digits only where English has them.
- Thai is held to the same bar as English; never translate Thai literally from English.

## Hard restrictions
- **NEVER** edit `dist/**` — generated output
- **NEVER** reintroduce a server or real API endpoints — static-only on Vercel. The one exception, approved by Mint on 2026-12-31, is `api/report.js`
- **NEVER** invoke Replit-specific commands or flows

## Dev commands
```bash
npm install
npm run dev          # Astro dev server
npm run build        # i18n check + astro build → dist/ + check of the built pages
npm test             # next-departure tests
npm run preview      # Serve dist/ locally
npm run check:i18n   # Translation drift check only
npm run indexnow     # After deploy to main: notify Bing/Yandex/Naver of all URLs
```

## Deployment
- **Prod**: Vercel auto-deploys on push to `main`. Live-site changes go on a branch first; check the Vercel preview, then merge.
- **Domain**: `phuketbusroutes.com` (Namecheap DNS → Vercel); `www` and `phuketbusroutes.mintprin.com` 301 to the apex via `vercel.json`
- **Analytics**: GA4 `G-ZFXLE1TQXE` (property 490613933); Search Console domain property `sc-domain:phuketbusroutes.com`. Automated browsers, previews and localhost are not counted (`Base.astro`)

## History
- 2025: Replit Express + Vite app; `replit.md` kept as backstory
- 2026-05-11: moved to Vercel as a static React SPA
- 2026-12-31: redesign (bright cut-paper look, destination tiles, next departure, bus drawings, Thai driver card, boarding steps); real icon files replaced text placeholders. Last commit before it: `b184c80`
- 2026-12-31 (later the same day): home place picker with directions and in-place answers, next departure first on every page, hero scene redrawn, three new pages (to the airport, last bus, about). Commit before this round: `baafdae`
- 2026-10-15: `/th` had returned 404 since the Vercel move (rewrite never matched under `cleanUrls`); fixed, then rebuilt in Astro with per-route pages and 8 languages

## Workflow preferences (from owner)
- Simple, direct language
- Ask before adding new external deps or reintroducing a backend
- Mobile-first design preserved
- Interaction events: only `driver_card` and `place_pick` (GA4 + Umami) and `direction`, `search_none` (GA4). `search_none` carries the search text that found nothing, only if it is 3 to 40 letters with no digits or @. Umami's free plan caps events across all of the owner's sites, so add none without asking. No personal data in events.
- Design tokens live in `tailwind.config.mjs` and `src/styles/global.css`: text never below 15px, tap targets 44px, motion only under `motion-safe`.
