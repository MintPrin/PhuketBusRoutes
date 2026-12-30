# Direction C: Kerb Card

## The idea
The hard part of a Phuket bus is standing in the right place and boarding the right one of three look-alike buses, so the site leads with wayfinding: where to stand, which colour to look for, then fare and time. Each bus is a ticket-shaped "kerb card", and any card flips to a large Thai "show the driver" card.

## What the first screen answers
"Where do I stand, and which of the three buses is mine?" A black airport-style sign gives the kerb (domestic terminal side, exit 3), then three rows name each bus by colour with a drawn bus, its destinations, fare and next scheduled departure. At 390x844 all three rows fit above the thumb bar. At 360x740 the third row is cut after its colour, name and time.

The sign is the airport-wide answer from the site's FAQ copy. The exact per-bus walk (the numbered steps) is one tap or one scroll down, on each bus's card. After the last bus the rows say so and give the first bus tomorrow, under a yellow banner with the site's taxi / ride-hailing text.

## Static HTML vs live layer
Static (everything in `?static=1`): sign, colours, boarding steps, destinations, fares, payment, warnings, first and last bus, every departure, stop-time tables for both directions, ride times, the way back, day passes, checked dates, the show-the-driver card.
Live (`K.startLive`, clock in Asia/Bangkok): Phuket clock, "next bus / in 20 min / then", past and next marks in the time grids and tables, "next bus arrives" per get-off stop, "next from here" on the way back, Dragon Line running or not, the yellow banner after the last bus or before the first, the direction toggle (static shows both directions stacked).
The prototype draws the page with JS from `../shared/data.js`; the real site would server-render the static part.

## Motion and what it means
- Walk steps appear one after another when a card scrolls into view: follow the signs in this order. Only on sequential boarding texts (Smart Bus, Express).
- The drawn bus pulls up to the stop pole when the next departure is 10 minutes away or less.
- The driver card flips in: the ticket turning to its driver side.
All three are off under `prefers-reduced-motion`. Nothing is hidden while waiting for an animation.

## Trade-offs and risks
- Boarding-first pushes the timetable down. A local who only wants times has to scroll or open "All departures".
- The home page is long on a phone: five full cards.
- The boarding text is split into steps by a heuristic (sentence ends, ";", "and" / "и" for walks; spaces between Thai clauses). It only cuts at boundaries present in the text and falls back to one block, but it is fragile. The real site should store steps as an array per language.
- The top sign reuses `pages.airport.faq[3].a` and the colour note reuses `pages.P1.faq[4].a` by index. Reordering the FAQ would break them; they need their own keys.
- Colour words sit in `strings.js`, copied from the site copy, because the data has no colour field.
- The drawn bus could be read as "this is what it looks like". It claims colour only (said in the footer), with no logos or lettering.
- The Thai sentence on the driver card is new copy written here; a Thai speaker should approve it.
- Fare on the driver card is the route fare, not the fare to that stop (8411 shows the 30-100 range).

## Data it wished it had
- Boarding as ordered steps per language, plus a "sequential or not" flag.
- Livery colour words as data, and for Route 2 and Dragon Line (they get a swatch only, no drawn bus).
- A walking time or photo of each stop sign (left out; not in the data).
- Stop names in Russian (the driver card and stop lists show Thai and English only).
- 8411 fare per stop; ride times for the Express and 8411 intermediate stops; inbound boarding text for the airport buses.
- The area-to-stop map lives in `RoutePage.astro`, not in the data; `route.js` mirrors it and asserts each stop exists.

## Known weak spots
- 360x740: third bus row partly below the fold.
- Lang switch offers only en, th, ru (what `data.js` carries).
- 8411 boarding text is two unordered points; the second is a condition, not a step.
- Smart Bus Route 2 card is tall (two boarding ends, two departure blocks).
- Thai splitting is by spaces, so Thai cards get more, shorter pieces than English (Express: 4 steps in Thai, 3 in English; Route 2: "ชานชาลา 11" is its own bullet). A Thai "ถ้า…" clause is kept with its instruction.
- 200% zoom was checked as a 195px-wide viewport in en, th, ru (home, route, driver card): no horizontal scroll; the bus drawing column and the brand text drop out, long Russian words in the headline break mid-word.
- Desktop route page: the kerb card is not sticky on normal laptop heights (it is taller than an 800px viewport), so it scrolls away.
- Not tested: real screen reader, keyboard-only pass, browser text-only zoom, real devices in sunlight. `?check=1` only checks overflow, target size, text under 14px, livery contrast, unfilled placeholders.
- Livery contrast: ink on light blue 5.4:1 and on yellow 10:1; white on orange-red 6.2:1, dark blue 13.7:1, magenta 5.9:1 (computed in `kerb.js`, asserted by `?check=1`).
- Only the Smart Bus has a route page; other cards do not link anywhere yet.
