# Progress

## Current state

Version 5 keeps the discovery and makes the game itself plain, after pranjal played version 4 and said “I have no idea what’s actually going on”. You help Nani at her dollar counter. The goal is money: ₹20,000 for a new roof, by Diwali, ten days away. One customer stands at the counter at a time and says what they want. You buy dollars from some and sell them to others for more. You name a price; they take it, or say how far off you are, and leave after the third no. Whatever you make over what you paid goes to the roof, and the game says so after every sale. Nani teaches for two days, one person and one control at a time, then leaves. News says only what happened. Why the going price moves, who comes after what, and when to hold dollars back are left to find out. Each year saves for something new, which then stands in the scene. Every move is saved. Merging to `main` publishes it at https://pranjalparashar1.github.io/ecosim/.

## Next steps

1. Hear how pranjal finds the first five minutes of version 5: is it always clear what to do and what just happened?
2. Later years could bring the RBI: a big drawer that can lean against the price, and interest rates.

## Open decisions

None.

## Only a phone can confirm

- The buttons spring back on release, and do nothing if the finger slides off them first.
- Added to the Home Screen, the header stays clear of the status bar and the buttons clear of the home bar.

## Working rules

- **Merge authority:** pranjal has let Claude merge pull requests (22 December 2026). Merge only when CI is green.
- **Packages:** none at runtime. Playwright is approved for tests and for redrawing icons, and is not listed in `package.json`.
- People, news and story lines go in `src/town.js`, the rules in `src/game.js`, drawings in `src/pictures.js`. None of these touch the page. `src/stage.js` animates the drawing and `src/app.js` runs the page.
- Results are always worked out by the formulas, never typed in.
- At most eight words are asked of the player at a time. The tests check every line.
- A year can end short of its goal, but the words stay kind: how much is missing, and “Try again”. Never “wrong”.
- The player never waits for the drawing. Every tap changes the page at once and the animation catches up.
- Always say how to play in plain words: who you are, what you are after, what you can do now, and what your last move did.
- Never say why the price moves, on any screen. The tests refuse news that mentions dollars, rupees or prices, and any line that gives a reason.
- Simulated players already know the rules, so they can't tell whether a newcomer would. Before a release, walk the first three days screen by screen and answer those four questions on each.
- Leave out any text or picture the player can act without, and show each fact once. One filled button per screen: the one that moves the game on.
- Before a release, play it and count: moves should far outnumber taps that only advance, and careless play should end worse than careful play. `tests/bots.mjs` has players for this.
- Each release changes one thing, and gets a version and a changelog entry here.

## Decisions made while building

- pranjal’s feedback overrides the original plan’s five-screen format, script, exam question and “no animation” line. The market rule and the lessons stand.
- One person in the crowd stands for $10 million, so each extra person who wants dollars makes $1 cost ₹1 more. The player can count the change on the sign.
- Meera’s profit is worked out per bar of gold and Kabir’s per order of 100 shirts, so the amounts stay small enough to read at a glance.
- 2.1: pranjal judged 2.0 right in direction but short on depth (“a vector: the direction is excellent, the magnitude not yet”).
- 2.2: pranjal asked for a turn-based game where the price is seen forming live, like haggling or an auction, at every layer. Each trade is now a haggle. You speak first, then the crowd moves, then the clerk answers, so on bad news a low offer is overtaken and on good news holding out pays. You pay the price you name, so offering too much costs. A deal within ₹1 of the day's best price counts toward the “Any day” tally. The split between today and tomorrow from 2.1 is gone: waiting now happens turn by turn inside the haggle. Kabir's deals with his buyers stay as two offers to pick from.
- 3.0: the haggle over each price is gone, because it was one right answer reached by tapping. The price now forms from everyone’s trades, yours included, and the haggling is with customers, whose faces hint at how far they will go.
- 3.0: goals were set by simulation. On the first news, taking every customer as they come reaches Meera’s goal about 4 times in 10 and Kabir’s about 1 in 10; reading news and faces nearly always does.
- 3.0: selling pays ₹1 less than the sign, so buying and selling straight back returns every rupee and a slip costs nothing.
- One shop moving the rate by ₹1 with $100 is larger than life. It is there so the player can feel being part of demand.
- 4.0: the player sets the price, so the exchange rate is something they find, not something they are told. There is no stated formula any more: the price that works comes from who is in the line and how much each will bear.
- 4.0: once the line is moving the sign can change by only ₹1 for each person. Without that, the best play was a private price for everyone, which is tedious and hides the market.
- 4.0: only five people can be seen, so knowing who comes after a piece of news is worth something.
- 4.0: tuned with simulated players over 200 games each. The first year is survived 0% of the time by never touching the sign, 37% by holding ₹90, 81% by watching faces and drawers, and 96% by also knowing who will come. Reaching a third Diwali takes 0%, 0%, 37% and 56%.
- 5.0: the goal is a sum of money for a thing you can see, because a lamp that went out for no visible reason meant nothing.
- 5.0: one price for the whole line is gone. People stepped up by themselves and nothing tied a tap to a result. Now each customer is one short haggle, and a face in the line no longer gives the answer away: you hear how far off you are only by naming a price.
- 5.0: the choice that lasts is the drawer. Dollars sold cheaply today are missing tomorrow, when more people want them.
- 5.0: money paid for dollars goes back to the drawer on a sale and only the difference is saved, so the bar at the top moves only when you trade well.
- 5.0: every day has at least two customers from each side, and opens with one the drawer can serve. Without that, bad news gave whole days of “Sorry, no dollars left”.
- 5.0: tuned with simulated players over 200 games each. The roof is paid for 0% of the time by only tapping the filled button, 81% by listening to customers, and 99% by also knowing what the news does. By the fourth year it is 0%, 30% and 88%.
- The site is built from modules, and `npm run build` also writes `the-dollar-counter.html`, the whole game in one file.

## Changelog

Newest first.

### 5.0.0

23 December 2026. A clear goal and one customer at a time: buy dollars, sell them for more, and earn a new roof before Diwali. Nani teaches the first two days, every sale says what it earned, and words and tags are on lit paper that reads in the dark. Saved games from version 4 start fresh.

### 4.0.0

23 December 2026. A new game: you run the counter and set the price, faces answer it, a lamp must last to Diwali, and a notebook keeps what you find out. New game button. Saved games from version 3 start fresh.

### 3.0.1

23 December 2026. Less on screen: no pot, tagline, chapter numbers or filler lines, a quiet day has no news slip, each fact is shown once, and one filled button moves the game on.

### 3.0.0

23 December 2026. You run the shop: limited cash, a goal by Diwali that can be missed, customers who wait and can be asked for more, rumours to bet on, and a price your own trades move. Nothing blocks a tap any more.

### 2.2.0

22 December 2026. Every trade is a turn-based haggle: you name a price, people react to the news, the sign moves, and the clerk takes it or tells you the going price.

### 2.1.0

22 December 2026. A home screen with the way back from any chapter; chapters open one line at a time, introducing the character and the counter piece by piece; each trade asks how many to swap today and how many to leave for tomorrow.

### 2.0.0

22 December 2026. Redesigned as a drawn game on paper: one piece of news and one choice a day, a living counter scene, two story chapters and an endless “Any day”. Progress is saved.

### 1.0.0

22 December 2026. First version: the gold importer, the textile exporter, and the ending.
