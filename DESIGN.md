# Design

## The feel

A picture book left open on the desk at night. Ink lines on warm paper, a little watercolour under each drawing, and handwriting for every word. Nothing flashes and nothing hurries: a day lasts until the player ends it. The player learns by naming a price and hearing the answer.

## Brand slot

- **Name:** The Dollar Counter
- **Idea:** everything happens at one counter, one customer at a time, and the price is yours to name.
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
| `--skin`, `--pale` | Faces, and Nani's hair |
| `--dusk` | The veil that falls when a night passes |

Anything inside `.lit` takes the light theme's colours on either page: speech bubbles, news and the tags over people's heads. They are what the player must read first, so they stay bright in the dark.

Ink reads at least 3:1 on every wash and text at least 4.5:1 on paper, checked by `npm run check`. Colour is never the only signal: customers say what they think, faces smile or frown, and every sum is written out.

## Copy rules

1. At most eight words at a time. The tests check every line the game can show.
2. Say plainly how to play. Every screen answers four questions: who am I, what am I after, what can I do now, what did my last move do?
3. Never say why the price moves. News says what happened, and customers say who they are and what they want. Never “wrong”, “incorrect” or “failed”.
4. Sentence case, Indian number format for rupees.
5. A button says what happens, with the sum: “Sell $100 for ₹9,100”, “Say no”, “Next morning”.

## Motion

Only transform and opacity are animated. Nothing waits for an animation: the numbers and the sign change on the tap, and the drawing catches up.

| Moment | What moves | Time |
| --- | --- | --- |
| News arrives | The slip drops in and fades up | 320 ms |
| The price changes | The number and the sum on the button | At once |
| A no | The customer shakes their head and says how far off it is | 320 ms |
| A trade | Their note crosses one way and yours the other, and what was earned rises to the bar | 900 ms, 1400 ms |
| An answer | Stays up before the next customer steps up. A tap skips it | 1500 ms |
| Someone leaves | Past the counter if served, back the way they came if not | 460 ms |
| A shop changes size | Fades from one drawing to the next | 700 ms |
| A night passes | Sun sets, moon crosses, a dusk veil | 800 ms |
| Pressing | Scale to 0.97, springs back on release | 360 ms |

With reduced motion on, everything jumps to its end and the lines stop breathing.

## Layout

One page that never scrolls. What is being saved for sits at the top with the days left, the notebook and the way home. Under it is one space for words: a speech bubble that points at whoever is talking, or the day's news. The counter's panel is at the bottom: a line for Nani's advice or the result of the last sale, then the price with − and + on it, the rupee drawer on its left, the dollar drawer on its right with what those dollars cost, and the answers under all three. The scene fills the space between. On a phone held sideways the scene takes the left and the rest the right. Only the notebook scrolls.

## The first days

| When | Who and what is new |
| --- | --- |
| Intro | Nani, the counter, the goal. Three lines |
| Day 1, Kabir | Buying, at a set price. The dollar drawer appears |
| Day 1, Meera | − and +. She has to be asked for more than was paid |
| Day 2 | The line and its tags. Paying less. Some customers say no |
| Day 3 | Nani goes. “Say no”, the notebook, and customers who leave after three prices |
| Day 4 | News |

## Finding out

The rules are said. The economics is not. This is what there is to find, and where it shows:

| To find | Where it shows |
| --- | --- |
| Who wants dollars and who brings them | What each customer says, then the notebook |
| The price is whatever two people agree on | Every haggle |
| When many want dollars and few bring them, dollars get dear | The drawer empties, and sellers turn down yesterday's price |
| News changes who comes, a day or two later | The line, the prices people take, then the notebook |
| Buying before the price climbs pays, and so does selling before it drops | What a sale earns |
| Some people pay almost anything | Oil buyers say “Wonderful!” when others walk away |
| A dear dollar helps those who sell abroad and hurts those who buy | Kabir's shop grows, Meera's shrinks, and the line follows |
| Dollars get dearer over the years | Last year's price no longer works |
