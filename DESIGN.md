# Design

## The feel

A picture book left open on the desk at night. Ink lines on warm paper, a little watercolour under each drawing, and handwriting for every word. Nothing flashes and nothing hurries: a day lasts until the player ends it. The player learns by running a shop at the counter, where every trade, theirs included, moves the sign.

## Brand slot

- **Name:** The Dollar Counter
- **Idea:** everything happens at one counter. People who want dollars queue on the left, people who have dollars on the right, and the sign above the clerk says what $1 costs.
- **Themes:** `light` (paper by day) and `dark` (the same page by lamplight). The game follows the device's setting, and there is no switch.
- **Font:** Kalam, a handwriting face by the Indian Type Foundry, under the SIL Open Font License (`fonts/OFL.txt`). Cut down to Latin and the ₹ sign.
- **Icon:** the rupee coin from the game, smiling.

## Drawing

- Every drawing is a list of shapes in `src/pictures.js`. `src/sketch.js` traces them with a seeded wobble, so the same drawing always wobbles the same way.
- The ink is traced twice and the two tracings take turns a little over twice a second, so lines seem to breathe. Reduced motion stops it.
- Washes sit slightly off the ink, as a quick watercolour would.

## Colour roles

Components use the tokens at the top of `styles.css` and never a literal colour.

| Token | Use |
| --- | --- |
| `--bg`, `--surface` | The paper, and slips of paper that sit on it (news, buttons) |
| `--fg`, `--muted`, `--line` | Ink, faint pencil, and the edge of a slip. The one filled button on a screen is `--fg` |
| `--accent` | Keyboard focus |
| `--ochre`, `--clay`, `--brick` | Washes for gold, rupees, earth and Meera |
| `--sage`, `--moss`, `--mist` | Washes for dollars, shirts and Kabir |
| `--wood`, `--card`, `--dark` | The desk, the sign, and windows |
| `--dusk` | The veil that falls when a night passes |

Ink reads at least 3:1 on every wash and text at least 4.5:1 on paper, checked by `npm run check`. Colour is never the only signal: the sign always says “rupee weaker”, “stronger” or “the same”, the coin shrinks or grows, and faces frown or smile.

## Copy rules

1. At most eight words at a time. The tests check every line the game can show.
2. The sign always reads “$1 = ₹95” with the rupee’s direction in words under it.
3. Never “wrong”, “incorrect” or “failed”. A missed goal reads as “Diwali came too soon” and how much more was needed.
4. Sentence case, Indian number format for rupees.
5. A button says what happens: “Buy $100”, “Go on”, “End the day”.

## Motion

Only transform and opacity are animated. Nothing waits for an animation: the numbers and the sign change on the tap, and the drawing catches up.

| Moment | What moves | Time |
| --- | --- | --- |
| News arrives | The slip drops in and fades up | 320 ms |
| A night passes (between days) | Sun sets, moon crosses, a dusk veil | 700 ms |
| Someone joins or leaves | Walks in from the side with a bob | 700 ms each, 70 ms apart |
| The sign changes | The price pops once | 320 ms |
| A trade | Rupees cross the counter one way and dollars the other | 420 ms |
| Money changes | The number pops once | 280 ms |
| A customer is served | The lead hops twice | 920 ms |
| A customer arrives or goes | Their card rises in, or leaves a word if it was not served (“Walked off.”) | 320 ms, 1.1 s |
| Something is missing | The button that gets it shakes once | 260 ms |
| Something new in the scene | Fades in | 600 ms |
| Pressing | Scale to 0.97, springs back on release | 360 ms |

With reduced motion on, everything jumps to its end and the lines stop breathing.

## Layout

One page that never scrolls. The home screen has the name, Meera and Kabir standing in the town, and the three chapters as slips of paper. In a chapter the header (money and goal, the days as small suns, the house that goes home) sits at the top, the news slip under it (none on a day with nothing to say), the shop at the bottom, and the scene fills the space between. The shop is a row of up to three customers over a row of three buttons: sell, buy, end the day. On a wide screen the scene keeps its size and shows more of the town on either side. On a phone held sideways the scene takes the left half and the words and buttons the right.

## Pacing

A chapter opens with two lines: who this is, and what they need by Diwali. Then the shop opens and stays open. The first day has one customer and no “Ask”; the first news comes on day 2. On the first try the whisper under the news gives a few hints, and after that only rumours. The other lead walks in when a goal is met.

## The shop

- **The sign is everyone.** Each $100 you buy adds a person who wants dollars and the sign goes up ₹1. Each $100 you sell does the reverse. Your pull fades by two people a night.
- **News takes nights to arrive.** It moves the sign a little the next day, fully for two days, then fades. So there is time to act on it, and a price to pay for acting late.
- **Rumours are bets.** About seven in ten are right.
- **Customers wait.** A card shows what they pay, what they need, and how many days they will wait. A dashed edge means something is missing, and tapping it shakes the button that gets it.
- **Faces are the haggle.** A smile can be asked for more. A frown will walk off. A straight face might do either.
- **The trail of suns** at the top traces the price of a dollar over the days gone by.
