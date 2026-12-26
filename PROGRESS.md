# Progress

## What this is

An explorable day in an invented Hertfordshire parish, Wenbury, on Thursday 3 October 1811, for a reader about to start *Pride and Prejudice*. It shows the social and money ladder of rural England through what you see and tap: four lives (tenant farmer, small gentleman, great landowner, rector), two linked lives (the farmer's labourer and a housemaid at the great house), a "follow the money" overlay, and a same-hour comparison. It should feel like a calm museum diorama you can step into, not a game with scores.

The plan it was built from is the handover "A Day in Regency Hertfordshire" in pranjal's book-club channel (`book-club/regency/regency-day-in-the-life-handover.md`).

This repo used to hold The Dollar Counter (a rupee-exchange game, version 5.0.0, 46 files). pranjal asked for it to be wiped and replaced by this piece on 26 December 2026. The old game is still in git history before version 1.0.0 of this one.

## Current state

Version 1.0.0. The whole v1 scope of the handover is built, plus the optional servant view:

- A 2D illustrated map of the parish, drawn in SVG from the content file, with the great house and park, a manor house, church and rectory, three farms, labourers' cottages, the market town's inn, shops and militia quarters, the turnpike to London and a coach on it. The light changes from night to dawn, day and dusk.
- Six lives with a timeline each. The four main lives have five scenes; the labourer has four and the housemaid four. Each scene has one or two lines of text, a picture placeholder with a "Copy its prompt" button, and two to four objects to tap for a one-line note.
- The clock: play, pause, step to the previous or next scene, and a slider. Playing stops at each scene of the life being followed.
- Money overlay: rent, tithe, poor rate and relief, taxes to the Crown, the living as patronage, and wages, as animated lines with moving coins. Tap a line for who pays whom, the rough amount and its source. A legend filters by kind.
- Compare: the same hour across all six lives, with how long each has been up.
- About: what the marks mean (✓ source, PP from the novel, ≈ approximate, ◇ reconstruction), what could not be checked, every source with a note on its slant, and all picture prompts with copy buttons.
- Works offline once opened, and picks up new versions on the next open. The new service worker also removes The Dollar Counter's caches from any phone that had it.

Not checked on a device: nothing has been opened in a browser yet. The cloud workspace has no browser, so layout, animation, the bottom sheet and the map sliding up above it are untested. Only the content and logic are tested.

## Next steps

1. pranjal opens it on his iPhone and says what feels off. The first things to look at are on the list below.
2. Make the pictures: `docs/image-prompts.md` has the style sentence and a prompt per scene and per life. Save each picture under the file name given, put it in `images/`, and add `"image": "images/<file>"` to that scene in the content file.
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

### 1.0.0

26 December 2026. A new piece replaces The Dollar Counter: a day in Wenbury, 1811, with six lives, the money overlay, the comparison panel, sources and picture prompts.
