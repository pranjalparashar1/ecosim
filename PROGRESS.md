# Progress

## What this is

An explorable day in an invented Hertfordshire parish, Wenbury, on Thursday 3 October 1811, for a reader about to start *Pride and Prejudice*. It shows the social and money ladder of rural England through what you see and tap: four lives (tenant farmer, small gentleman, great landowner, rector), two linked lives (the farmer's labourer and a housemaid at the great house), a "follow the money" overlay, and a same-hour comparison. It should feel like a calm museum diorama you can step into, not a game with scores.

The plan it was built from is the handover "A Day in Regency Hertfordshire" in pranjal's book-club channel (`book-club/regency/regency-day-in-the-life-handover.md`).

This repo used to hold The Dollar Counter (a rupee-exchange game, version 5.0.0, 46 files). pranjal asked for it to be wiped and replaced by this piece on 26 December 2026. The old game is still in git history before version 1.0.0 of this one.

## Current state

Version 2.0.0. The illustrated edition of the piece is built and visually verified in a desktop browser:

- **Watercolour portraits & panorama**: All six character portraits (`images/*-portrait.jpg`), a sweeping parish panorama cover (`images/parish-panorama.jpg`), and painted watercolour scenes for John Pollard's morning (`images/farmer-1.jpg` to `farmer-3.jpg`), all generated in the shared 1811 watercolour-and-ink style with no film or television likenesses.
- **Bespoke scene illustrations**: `src/scenes.js` renders 25 tailored Regency ink-and-wash SVG vignettes for the remaining scenes so there are no generic placeholders anywhere.
- **Upgraded 2D parish map**: `src/map.js` now draws Georgian Palladian and village architecture, candlelit dusk/night windows, autumn woodland, a stone bridge, compass rose, scale bar, and clickable circular portrait pins for all six lives.
- **Visual navigation**: Added a fullscreen picture lightbox, clickable scene tick marks along the timeline slider, a **Scenes** illustrated gallery panel filterable by person, and visual scene strips inside every place sheet.
- **Bug fixes**: Fixed falsy nodes rendering as literal `"null"` in sheets/panels, deep-flattened nested source links, and padded the map so the floating Now bar, Money legend, and toasts never overlap buildings or controls.

Still unchecked on a physical iPhone (touch ergonomics, Home Screen safe areas, and sheet slide-up feel).

## Next steps

1. pranjal opens it on his iPhone and checks the "Only a phone can confirm" list below.
2. Replace the remaining 25 SVG scene vignettes with painted watercolour JPEGs (`farmer-4.jpg`, `farmer-5.jpg`, `labourer-1.jpg`..`4.jpg`, `gentleman-1.jpg`..`5.jpg`, `landowner-1.jpg`..`5.jpg`, `housemaid-1.jpg`..`4.jpg`, `clergyman-1.jpg`..`5.jpg`) using the prompts in `docs/image-prompts.md` and wire each `"image": "images/<file>"` into `content/regency-1811.json`.
3. If he wants Hertfordshire's own figures checked, read Arthur Young's *General View of the Agriculture of Hertfordshire* (1804) on HathiTrust (records 008421500 and 100142208) for wages, rents, farm sizes and poor rates. Those hosts were out of reach from the cloud workspace.

### Only a phone can confirm

- The map fits the screen and its labels can be read.
- With a scene open, the map slides up so the person's current place shows above the sheet.
- The money legend doesn't cover too much of the town at the bottom.
- Tapping a money line is easy enough with a finger (each line has a 16-unit hit area).
- The coach and coins move smoothly, and stop moving with Reduce Motion on.
- Added to the Home Screen, the header clears the status bar and the clock clears the home bar.

## Open decisions

None. The handover's questions were answered by its own defaults: 2D first, phone first, and the servant view included because scope allowed.

## Working rules

- **Merging:** merge a pull request only on pranjal's word in the conversation. (The old game's rule that let Claude merge on green CI was not carried over.)
- **Packages:** none, at runtime or for tests. Plain HTML, CSS and JavaScript modules.
- **Content and code stay apart.** Facts, people, places, flows, sources and prompts live only in `content/regency-1811.json`. `src/engine.js` holds the logic and touches no page, `src/map.js` draws, `src/app.js` runs the page.
- **Every fact is marked** with a tag: `austen`, `fact`, `approx` or `recon`. Anything tagged `austen`, `fact` or `approx` must name a source, and every source must be used. The tests enforce this.
- **Approximate means a sourced range.** Never type a figure as certain if a source gives only a range, and say in the About notes when a figure comes from another place or decade.
- Scene text is at most two sentences. Austen quotations stay under 25 words.
- No imagery, costume or framing from the 2005 film or any other adaptation, in pictures or prompts.
- Before a release, play one life all the way through on a phone, and check the "Only a phone can confirm" list.
- When the deployed files change, update `SHELL` in `sw.js` if a new file must work offline (`npm run check` fails if a `src/` file is missing from it).
- Each release gets a version and a changelog entry here.

## Fact check (26 December 2026)

Checked against the sources now listed in the content file:

- Labourer's wage: about 10s to 14s a week. Clark's national series gives about 11s 5d a week for 1810–19; Essex was 12s 7d in 1807 and 15s on one farm in 1812 (Ernle). No Hertfordshire figure confirmed.
- Rent: Clark gives £1.57 an acre (rent and tithe together) for the South East in 1810–14. The 150-acre farm and £180 rent are a reconstruction inside that range.
- Dinner: Netherfield dines at half past six (P&P ch. 8). Austen's letters: half past three in 1798, "never dine now till five" in 1808 (quoted secondhand).
- Income tax: 1799 (Pitt), repealed 1802, back in 1803 at 1s in the pound, 2s (10%) from 1806, abolished 1816. Sources disagree on the 1816 vote margin.
- Tithe: mostly cash compositions by this time, roughly 2s to 7s an acre, paid by the occupier. Some sources say tithe in kind was still common, so this is marked approximate.
- Servants: *The Complete Servant* (1825) lists 11 servants for £1,500–2,000 a year and 24 for £4,000–5,000. It has no £10,000 band, and it is fourteen years late and prescriptive.
- Poor rate: national spending £6.7m in 1813, about 13s a head in 1812 (Boyer). No verified Hertfordshire rate in the pound.
- Living: average about £185 in the 1811 returns, quoted by a bishop who was defending clergy pay. Wenbury's £300 is invented and marked so.
- Assessed taxes other than windows are from an 1823 table and may differ from 1811.

## Changelog

Newest first.

### 2.0.0

26 December 2026. Visual overhaul: generated watercolour-and-ink portraits for all six lives, a parish panorama cover, and painted scenes for John Pollard's morning; added 25 bespoke Regency SVG scene vignettes (`src/scenes.js`); upgraded the 2D parish map with Georgian architecture, candlelit dusk/night windows, autumn woodland, compass rose, scale bar, and clickable portrait pins; added a fullscreen lightbox, timeline scene ticks, visual place scene strips, and a Scenes gallery; fixed literal `"null"` rendering, nested source link formatting, and map/toast overlaps.

### 1.0.0

26 December 2026. A new piece replaces The Dollar Counter: a day in Wenbury, 1811, with six lives, the money overlay, the comparison panel, sources and picture prompts.
