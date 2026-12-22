# Progress

## Current state

Version 1 is complete: both stories, the ending, and the scaffolding in the best-principles checklist. The game is a static page with no runtime packages and no build step for development. Merging to `main` publishes it at https://pranjalparashar1.github.io/ecosim/.

## Next steps

1. Play both stories on a real phone and confirm the items under “Only a phone can confirm”.
2. Pick the next story. The plan suggests an oil importer, then foreign investors leaving, then the RBI selling dollars, then India in 1991.

## Open decisions

None.

## Only a phone can confirm

- The main button springs back on release, and does nothing if the finger slides off it first.
- Blocks join the queue smoothly on “The queue is out of the door”.
- Added to the Home Screen, the board stays clear of the status bar while a long screen scrolls.

## Working rules

- **Merge authority:** pranjal has let Claude merge pull requests (22 December 2026). Merge only when CI is green.
- **Packages:** none at runtime. Playwright is approved for tests and for redrawing icons, and is not listed in `package.json`.
- Rules go in `src/market.js`, words and numbers in `src/story.js`, movement in `src/flow.js`. None of these touch the page.
- Results are always worked out by the formulas, never typed in.
- Copy follows the rules in `DESIGN.md`. The tests enforce the ones that can be checked.
- Each release changes one thing, and gets a version and a changelog entry here.

## Decisions made while building

- The two files beside the plan asked for different shapes: one self-contained page, and separate tested modules. The site is built from modules, and `npm run build` also writes `the-dollar-counter.html`, the whole game in one file.
- The best principles ask for a phone tap (haptics) on main buttons that don't scroll. Every screen here can scroll, so Android gets a short vibration and iOS gets none.
- The sample-data preview is left out because the game never starts empty.

## Changelog

Newest first.

### 1.0.0

22 December 2026. First version: the gold importer, the textile exporter, and the ending.
