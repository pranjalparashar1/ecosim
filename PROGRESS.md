# Progress

## Current state

Version 2 is a redesign after pranjal played version 1 and found it too wordy, too much like revision notes, and too loud in colour. It is now a little drawn game on paper: each day brings one piece of news and one or two choices, the crowd at the counter walks in or out, and the sign, the rupee coin and the two leads react. Two story chapters (Meera the gold importer, Kabir the shirt exporter) lead into “Any day”, which never ends. Progress is saved after every step. Merging to `main` publishes it at https://pranjalparashar1.github.io/ecosim/.

## Next steps

1. Hear how pranjal finds the new version on a laptop at night.
2. Add news to “Any day” as new lessons are wanted: foreign investors leaving, the RBI selling dollars, interest rates.

## Open decisions

None.

## Only a phone can confirm

- The buttons spring back on release, and do nothing if the finger slides off them first.
- Added to the Home Screen, the header stays clear of the status bar and the buttons clear of the home bar.

## Working rules

- **Merge authority:** pranjal has let Claude merge pull requests (22 December 2026). Merge only when CI is green.
- **Packages:** none at runtime. Playwright is approved for tests and for redrawing icons, and is not listed in `package.json`.
- Rules go in `src/market.js`, news and chapters in `src/days.js`, playing the game in `src/game.js`, drawings in `src/pictures.js`. None of these touch the page. `src/stage.js` animates the drawing and `src/app.js` runs the page.
- Results are always worked out by the formulas, never typed in.
- At most eight words are asked of the player at a time. The tests check every line.
- No scores and no “wrong”. A worse call is told as what happened and what it cost.
- Each release changes one thing, and gets a version and a changelog entry here.

## Decisions made while building

- pranjal’s feedback overrides the original plan’s five-screen format, script, exam question and “no animation” line. The market rule and the lessons stand.
- One person in the crowd stands for $10 million, so each extra person who wants dollars makes $1 cost ₹1 more. The player can count the change on the sign.
- Meera’s profit is worked out per bar of gold and Kabir’s per order of 100 shirts, so the amounts stay small enough to read at a glance.
- The site is built from modules, and `npm run build` also writes `the-dollar-counter.html`, the whole game in one file.

## Changelog

Newest first.

### 2.0.0

22 December 2026. Redesigned as a drawn game on paper: one piece of news and one choice a day, a living counter scene, two story chapters and an endless “Any day”. Progress is saved.

### 1.0.0

22 December 2026. First version: the gold importer, the textile exporter, and the ending.
