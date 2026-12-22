# Design

## The feel

A picture book left open on the desk at night. Ink lines on warm paper, a little watercolour under each drawing, and handwriting for every word. Nothing flashes and nothing is graded. The player learns by watching the counter: news comes, people walk up or leave, and the sign changes.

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
| `--fg`, `--muted`, `--line` | Ink, faint pencil, and the edge of a slip |
| `--accent` | The current chapter in the menu, and keyboard focus |
| `--ochre`, `--clay`, `--brick` | Washes for gold, rupees, earth and Meera |
| `--sage`, `--moss`, `--mist` | Washes for dollars, shirts and Kabir |
| `--wood`, `--card`, `--dark` | The desk, the sign, and windows |
| `--dusk` | The veil that falls when a night passes |

Ink reads at least 3:1 on every wash and text at least 4.5:1 on paper, checked by `npm run check`. Colour is never the only signal: the sign always says “rupee weaker”, “stronger” or “the same”, the coin shrinks or grows, and faces frown or smile.

## Copy rules

1. At most eight words at a time. The tests check every line the game can show.
2. The sign always reads “$1 = ₹95” with the rupee’s direction in words under it.
3. Never “wrong”, “incorrect” or “failed”. A worse call reads as what it cost: “Waiting cost you ₹500.”
4. Sentence case, Indian number format for rupees.
5. A button says what happens: “Offer ₹92”, “Go on”, “Next day”.

## Motion

Only transform and opacity are animated.

| Moment | What moves | Time |
| --- | --- | --- |
| News arrives | The slip drops in and fades up | 420 ms |
| A night passes (between days) | Sun sets, moon crosses, a dusk veil | 1.9 s |
| Someone joins or leaves | Walks in from the side with a bob | 1 s each, 340 ms apart |
| The sign changes | The price pops once | 320 ms |
| An offer | Your money crosses to the clerk, then comes back (turned down) or the other money comes back (taken) | 700 ms each |
| Turned down | The clerk shakes their head | 700 ms |
| A good call | The lead hops twice | 920 ms |
| Something new in the scene | Fades in | 600 ms |
| Pressing | Scale to 0.97, springs back on release | 360 ms |

With reduced motion on, everything jumps to its end and the lines stop breathing.

## Layout

One page that never scrolls. The home screen has the name, Meera and Kabir standing in the town, and the three chapters as slips of paper. In a chapter the header (pot, chapter name, the house that goes home) sits at the top, the news slip under it, the buttons at the bottom, and the scene fills the space between. On a wide screen the scene keeps its size and shows more of the town on either side.

## Pacing

A chapter opens like a picture book: one line at a time, each line bringing one new thing into the scene (the lead, what they trade, the counter, the sign, one crowd, then the other). During the days only the lead being played is drawn. The other lead walks in at the end of the chapter, as the story crosses the counter.

## The trade

Each trade is a haggle, one turn at a time. The clerk speaks first (“What will you pay for a dollar?”). You set your price with − and + either side of it, which shows what your dollars come to: “$400 × ₹92 = ₹36,800”. The button says what you do: “Offer ₹92”, or “Ask ₹92” when selling. Then your money goes over the counter, people walk in or out as the news spreads (two a turn) with the sign ticking after each one, and the clerk either takes it or shakes their head: “Too low. Others pay ₹94.”
