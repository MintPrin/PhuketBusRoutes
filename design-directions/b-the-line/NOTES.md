# Direction B: The Line (destination-first)

**The idea.** People think "I need to get to Kata", not "I need route P1". The first screen asks where you are going and answers with one card; on a route page the line of stops is the control.

## What the first screen answers
- Nothing picked: "Where to?", eight place tiles (English + Thai name), and the next departure of each of the three airport buses.
- Place picked (phone, 360×740, no scrolling): which bus (name + colour + colour word), next departure and "in N min", where to board, the stop to get off at in English and Thai, and the scheduled arrival there. Fare and payment sit just below.
- Three origins: from the airport (default), to the airport, from Phuket Town (Patong by Smart Bus Route 2, Old Town by Dragon Line, airport by 8411).

## Static HTML vs live layer
- **Static (`?static=1`, stands in for no-JS / stale offline copy):** every place as its own section: bus, first and last departure, where to board, get-off stop, fare, payment, warnings, checked date, and the full list of times in a `<details>`. Route page: both directions as a stop list with a CSS-drawn line, the full stop-time tables, fares. No clock, no "next", no markers.
- **Live layer:** Bangkok clock, "next bus / in N min", arrival time for that departure, "then" times, the last-bus state, tile picking, the next-time badge on each timed stop, bus markers, highlighted "next" rows.
- In this prototype the static content is also drawn by JS from `../shared/data.js` (rule: no typed facts). In the real build Astro would render it.

## Motion and what it means
- **Answer card lays down piece by piece** (bus header, then the trip line drawing from "board" to "get off", then fare rows): the answer is being put together for the place you tapped.
- **Trip line draws top to bottom:** direction of travel. Solid when the timetable gives an arrival time, dashed when it does not (Express, 8411).
- **Route line draws itself, then bus markers drive from their last timed stop to where the timetable puts them now:** scheduled position, labelled "not GPS", each marker tagged with its departure time.
- **Chosen stop pulses gently:** this is the stop the panel is about.
- All of it is off under `prefers-reduced-motion`.

## States covered (see shots/)
Empty, mid-day, two buses (Patong, Kata), change of bus (Old Town), after the last bus (uses the site's own `pages.airport.lateText`), before the first bus, 00:05 with late runs still on the line, unconfirmed fare (Express: "? Unconfirmed", never a number), 8411's doubtful 22:30 warning, static, reduced motion, EN / TH / RU.

## Checks done
- `?check=1` on every shot: no horizontal scroll, no leftover `{placeholder}`, no target under 44px, no text under 14px, plus three fixed-clock assertions against the data (14:10 Patong = 14:30 → 16:00; 00:05 = three buses on the road; 00:05 Rawai next = 00:20). These assertions will need updating when the timetable changes.
- No horizontal scroll at 320px either.
- Contrast (computed): ink #0E1733 on Smart Bus blue 5.07, on Route 2 yellow 9.53; white on 8411 6.17, Express 13.74, Dragon Line 5.87; secondary text on paper 9.0; lowest text pair is 5.07. Line colour vs paper 3.29, and it carries a dark keyline.
- Not tested with a real screen reader or at real 200% browser zoom. Only checked by narrow-viewport shots.

## Trade-offs and risks
- **It hides the network.** Someone who wants "show me all five routes" gets a place picker first. Dragon Line and Route 2 only appear through Old Town / "From Phuket Town".
- **Only eight places.** A hotel in Bang Tao, Nai Harn or Chalong is not on a tile. There is no search and no "nearest stop" because the data has no coordinates.
- **"Best first" is a fixed order** (Smart Bus before Express: known fare and arrival time), not computed. At some minutes the Express leaves sooner; both times are shown so the reader can see that.
- **Patong's get-off stop is "Patong Provincial Electricity Authority"**, which is what the data says, but a tourist may not recognise it as Patong.
- The service day is cut at 04:00, so at 00:05 the 23:30 run still counts as tonight. That is my rule, not the operator's.
- More JS than the current site (about 500 lines). The page is complete without it, but the headline feature is the live layer.
- The static home is very long (18 sections). In the real site those would be the existing trip pages.

## What the data did not support (left out)
- Arrival times for the Express and 8411: no stop matrix. Express shows "Arrival time not published"; 8411 shows the one duration the data has (airport to Bus Terminal 1).
- Express "to the airport" from Patong or Karon: only first-stop (Kata) departures exist, and the card says so.
- Old Town: no get-off stop and no transfer time, so it is two legs with the Dragon Line's frequency and hours, using the site's sentence that links them. "Old Town to airport" is not offered.
- Walking times, stop coordinates, real-time position, fares between intermediate 8411 stops.
- Colour names for Route 2 ("yellow") and Dragon Line ("pink") are not in the site copy; I named them from the hex values in routes.json. Worth a check against the real buses.

## Wished-for data
Stop coordinates (nearest stop, map link per stop), an Express and 8411 stop-time matrix, a confirmed Express fare, which Dragon Line stop is nearest Bus Terminal 1, a landmark hint per stop ("opposite Jungceylon").

## Known weak spots
- Route page hero on phone: title and summary sit over the hills and sun. Readable, but busy.
- Route page on phone opens with no stop selected; the per-stop panel only appears after a tap.
- Desktop stop buttons use `aria-expanded` although the panel sits in the side column (it is an `aria-live` region there).
- Open "All times" lists do not move their "next" mark when the minute changes; only the headline block does.
- Tile pictures are generic (sun + wave, hill, shophouses), not specific to each beach.
- Languages: only EN / TH / RU wired. Stop names exist only in English and Thai, so Russian shows English stop names.
- The full-page static home screenshots (`home-*-static-full.png`) are taller than Chrome's capture limit and repeat part-way down; open `home.html?static=1` to judge that state.
- `?check=1` in core.js holds three typed times as test expectations (never shown on the page).
- A selected tile's outline looks like the keyboard focus ring.
- `src/data/routes.json` was edited by someone else during this session and `../shared/data.js` was not regenerated, so the prototypes show the data as of the earlier build.
- Untimed stops on the route page (8 of 15) get no "next bus" claim, only the first-stop departures with a note; honest, but the least satisfying taps on the line.
