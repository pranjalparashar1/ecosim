# Design

## The feel

A picture book left open on the desk at night. Ink lines on warm paper, a little watercolour under each drawing, and handwriting for every word. Nothing flashes and nothing hurries: a day lasts until the player ends it. The player learns by setting a price and watching who smiles.

## Brand slot

- **Name:** The Dollar Counter
- **Idea:** everything happens at one counter, and the price on its sign is yours.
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

Ink reads at least 3:1 on every wash and text at least 4.5:1 on paper, checked by `npm run check`. Colour is never the only signal: faces frown or smile, the coin and the shops change size, and the drawers show their sums.

## Copy rules

1. At most eight words at a time. The tests check every line the game can show.
2. The sign reads “$1” over “₹95”, and nothing else. The coin on the desk shrinks as a dollar gets dearer.
3. Never “wrong”, “incorrect” or “failed”. News says what happened, never what follows from it.
4. Sentence case, Indian number format for rupees.
5. A button says what happens: “Open”, “Pause”, “Another year”.

## Motion

Only transform and opacity are animated. Nothing waits for an animation: the numbers and the sign change on the tap, and the drawing catches up.

| Moment | What moves | Time |
| --- | --- | --- |
| News arrives | The slip drops in and fades up | 320 ms |
| The sign changes | Every face, the coin and the trail of suns | At once |
| The line moves | One person at the counter | 650 ms each |
| A trade | Their note crosses one way and yours the other | 480 ms |
| Someone leaves | Past the counter if served, back the way they came if not | 460 ms |
| The lamp | The flame grows or sinks | 420 ms |
| A shop changes size | Fades from one drawing to the next | 700 ms |
| A night passes | Sun sets, moon crosses, a dusk veil | 800 ms |
| Pressing | Scale to 0.97, springs back on release | 360 ms |

With reduced motion on, everything jumps to its end and the lines stop breathing.

## Layout

One page that never scrolls. The days, the notebook and the way home sit at the top, the news slip under them, and the counter's panel at the bottom: the sign with − and + on it, the rupee drawer on its left, the dollar drawer on its right, and Open under all three. The scene fills the space between. On a phone held sideways the scene takes the left and the rest the right. Only the notebook scrolls.

## Finding out

Nothing is explained. This is what there is to find, and where it shows:

| To find | Where it shows |
| --- | --- |
| Some people want dollars and some bring them | The notes that cross the counter, then the notebook |
| The two groups want opposite prices | Faces, from the first morning: Kabir smiles and Meera frowns |
| A cheap dollar runs out | The dollar drawer empties and people turn back |
| News changes who comes | The line over the next three days, then the notebook |
| Some people pay almost anything | Oil buyers keep smiling when others frown |
| A dear dollar helps those who sell abroad and hurts those who buy | Kabir's shop grows, Meera's shrinks, and the line follows |
| A price can't be held against the market | Men in hats arrive with big orders |
| A drawer is a cushion for a shock | Serving everyone through bad news drains it |
| Dollars get dearer over the years | Last year's price no longer works |
