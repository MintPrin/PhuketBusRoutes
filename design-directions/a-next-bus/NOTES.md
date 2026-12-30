# Direction A: "Next bus" (time-first)

**The idea.** The page knows what time it is in Phuket, so the first screen is a departures board: pick where you are and see the next bus of every route from there, soonest first. It is the printed timetable, still paper and ink, with the times as the heroes and a countdown laid on top.

**What the first screen answers.** At 360×740, without scrolling: which bus is next from the airport, when it leaves and in how many minutes, where it goes, where to stand, and the fare. The other routes from the same place follow as cards, then every remaining departure today in one list.

Open `home.html` and `route.html` (P1; `?r=P2…P5` also work, less polished). Test parameters: `?now=HH:MM` (keeps ticking), `?speed=60` (one minute per second, to watch a departure roll over: try `home.html?now=14:28&speed=60`), `?lang=en|th|ru`, `?from=airport|patong|town|karon|kata|rawai|oldtown`, `?static=1`, `?fs=200` (stands in for 200% text zoom), `?nofont=1` (no web fonts). `sh shoot.sh` re-shoots everything, `node test.mjs` checks the time logic, contrast and that no time or fare is typed into the source, `node a11y-check.mjs` checks overflow at 360px, target sizes and text under 14px.

## Static HTML vs live enhancement
- **Static (`?static=1`, what the server would render):** every card with first and last bus, where to board, fare, checked date and warnings; the full day's departures in one list; on the route page the full timetable grid, the stop-by-stop times and the stop-time table. Complete without the clock.
- **Live layer (JS only):** "next" time and countdown, hero ordering, "then" times, dimming of past departures and the "now" divider, last-bus / no-more-buses states, the still-on-the-road block, progress bar, all motion.
- In this prototype the static page is also drawn by JS from `../shared/data.js` (no build step allowed); on the real site Astro would render it and the script would only add the layer above. The place picker and direction toggle are real links that carry state; JS only saves the page load.

## Motion and what it means
| Motion | Means |
|---|---|
| Digits roll (clock, hero time, countdown) | this number just changed; only the changed digits move |
| Progress bar fills over the last 60 minutes | time left until that departure, same scale on every card. It is elapsed time, never a bus position |
| Top row of "Later today" slides out | that bus has left |
| Cards glide to a new order | a different bus is now the next one |

Nothing else moves. Under `prefers-reduced-motion` all of it is off and values simply change. One polite `aria-live` message fires only when the next bus itself changes, never per minute.

## Honesty rules built in
- Clock is Asia/Bangkok, never the device zone. The line under the picker says the times are from timetables, not GPS; each card shows that route's own "checked" date; P1's route page points to ViaBus for real tracking.
- P2's 22:30: outlined digits, a "Doubtful" tag, the full conflict text, and it never takes the hero spot from a confirmed departure (see `shots/home-phone-doubtful.png`). P3 never shows a fare number, and both its warnings print wherever it appears.
- Dragon Line gets "Every 30 min · 07:00–19:00" and running / not running. No departure times are generated from the frequency.
- After midnight the service day continues until 03:00: at 00:05 Patong still shows the 00:15 Smart Bus, and the airport says no more buses tonight, first bus today.

## Accessibility (measured)
Text on bus colours: ink on #3A86FF 5.55:1, paper on #B5301A 5.72:1, paper on #1B2A5B 12.73:1, ink on #F5B300 10.42:1, paper on #C2185B 5.44:1. Muted text 6.37:1 on paper, accent red (#A32A16) 6.20:1. Colour swatches carry an ink outline and always sit next to the bus name. Past departures use muted colour plus a dashed border or strike-through plus the "now" divider. No text under 14px, body 16px, targets ≥44px, no horizontal scroll at 360px in en/th/ru or at 200% text, real table headers, Thai tagged `lang="th"` and set without letter-spacing.

## Trade-offs and risks
- **A countdown reads as a promise.** However calm the wording, "in 12 min" looks more certain than a timetable is. Phuket buses run late; a tourist may blame the site.
- **Wrong when the device clock is wrong, and silently wrong if the timetable is stale.** An offline copy two weeks old would still count down confidently. The real build must switch to the static view when the saved copy is old (the service worker already knows its age).
- **One bus per screen on a phone.** The first screen shows the next bus in full, not three buses at once. Someone who wants the 8411 rather than the Smart Bus must scroll one card.
- **The place decides everything.** Airport is the default; a visitor in Patong who does not notice the picker sees airport times. No geolocation was used on purpose (permission prompt, weak signal).
- **More JS than the current site** and a full re-render each minute. Keyboard focus is put back after each one, but a screen reader can still lose its reading position; the real build should update only the nodes that changed.
- The place-to-stop map (which stop stands for "Patong", "Kata"…) is a small table in `pbr.js` keyed by `routes.json` stop names and checked at load; a renamed stop throws instead of showing nothing.
- SEO value is unchanged only if the static layer really is server-rendered.

## Data it wished it had
- A per-departure flag for the doubtful 22:30 (now derived as "last outbound time of a route flagged `lastBusConflict`").
- Times at intermediate stops for P2, P3 and P4. Without them Patong and Karon cannot list the Airport Bus Express, and Phuket Town can only list buses that start at Bus Terminal 1.
- Boarding text for non-airport stops (Patong, Karon, Kata, Rawai, P2 at Terminal 1). Those cards show the stop name in English and Thai instead of directions.
- Russian (and other language) stop names: only `en` and `th` exist, so Russian pages show English stop names.
- Stop coordinates, for a "nearest stop" default. Operating days or holiday changes. Whether the Phromthep Cape extension has times.
- Kata is shown from Kata Night Plaza and Karon from Karon Circle, the same choice the site's trip pages make; Kata Palm and Sai Yuan are not offered as places.

## Known weak spots
- On the route page at midnight the three still-on-the-road runs push "where to board" down the card.
- The hero card on desktop has an empty lower-right corner when the route has few facts.
- Roster cards repeat the P2/P3 warnings already shown on the board (required, but it makes the home page long).
- "Finished for today" tags wrap the bus name onto two lines on narrow phones.
- The slide-out of a departed row and the card reorder were checked in one captured frame (`shots/home-motion-departure.png`) and by reading the code, not watched frame by frame; open `home.html?now=14:28&speed=60` to judge the feel.
- The 200% shots are taken at 360px, harsher than WCAG asks; long words break mid-word there.
- Only en/th/ru were tested; German and French strings will be longer than Russian in places.
- Route pages for P2 to P5 reuse the P1 layout without a stop-by-stop view (no data), so they feel thinner.
- Thai and Russian UI words were written by the model and need a native read before shipping.
