# Progress

## Current state

Version 2 is a redesign after pranjal played version 1 and found it too wordy, too much like revision notes, and too loud in colour. It is now a little drawn game on paper: each day brings one piece of news and one or two choices, the crowd at the counter walks in or out, and the sign, the rupee coin and the two leads react. It opens on a home screen with three chapters. Each story chapter opens like a picture book: you meet the character first, then the counter, the sign and the two crowds, one line at a time. Each trade is a haggle at the counter, turn by turn: you name a price for your dollars (Meera buys the dollars for 4 bars of gold, Kabir sells the dollars from 4 orders), then people react to the day's news, two at a time, and the sign moves, then the clerk takes your price or answers “Too low. Others pay ₹92.” The exchange rate forms in front of you as you go. Two story chapters (Meera, Kabir) lead into “Any day”, which never ends. Progress is saved after every step. Merging to `main` publishes it at https://pranjalparashar1.github.io/ecosim/.

## Next steps

1. Hear how pranjal finds the haggling in version 2.2: does seeing the price form turn by turn feel live enough?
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
- One thing new on screen at a time. A chapter’s intro adds the scene piece by piece, and only the lead being played is drawn during the days.
- Each release changes one thing, and gets a version and a changelog entry here.

## Decisions made while building

- pranjal’s feedback overrides the original plan’s five-screen format, script, exam question and “no animation” line. The market rule and the lessons stand.
- One person in the crowd stands for $10 million, so each extra person who wants dollars makes $1 cost ₹1 more. The player can count the change on the sign.
- Meera’s profit is worked out per bar of gold and Kabir’s per order of 100 shirts, so the amounts stay small enough to read at a glance.
- 2.1: pranjal judged 2.0 right in direction but short on depth (“a vector: the direction is excellent, the magnitude not yet”).
- 2.2: pranjal asked for a turn-based game where the price is seen forming live, like haggling or an auction, at every layer. Each trade is now a haggle. You speak first, then the crowd moves, then the clerk answers, so on bad news a low offer is overtaken and on good news holding out pays. You pay the price you name, so offering too much costs. A deal within ₹1 of the day's best price counts toward the “Any day” tally. The split between today and tomorrow from 2.1 is gone: waiting now happens turn by turn inside the haggle. Kabir's deals with his buyers stay as two offers to pick from.
- The site is built from modules, and `npm run build` also writes `the-dollar-counter.html`, the whole game in one file.

## Changelog

Newest first.

### 2.2.0

22 December 2026. Every trade is a turn-based haggle: you name a price, people react to the news, the sign moves, and the clerk takes it or tells you the going price.

### 2.1.0

22 December 2026. A home screen with the way back from any chapter; chapters open one line at a time, introducing the character and the counter piece by piece; each trade asks how many to swap today and how many to leave for tomorrow.

### 2.0.0

22 December 2026. Redesigned as a drawn game on paper: one piece of news and one choice a day, a living counter scene, two story chapters and an endless “Any day”. Progress is saved.

### 1.0.0

22 December 2026. First version: the gold importer, the textile exporter, and the ending.
