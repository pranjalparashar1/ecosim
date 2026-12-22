# Design

## Brand slot

- **Name:** The Dollar Counter
- **Idea:** everything happens at one counter. The dark board is the counter's rate board, and the two crowds are rows of blocks that can be counted.
- **Themes:** `light` and `dark`. The game follows the phone's setting, and there is no switch.
- **Paper and ink:** the lavender of the ₹100 note, with deep violet ink.
- **Accent:** violet, `--accent`. At least 4.5:1 on every surface, checked by `npm run check`.
- **Fonts:** `system-ui` for reading. Anek Latin, drawn by Ek Type in Mumbai, for headings and the board. It is under the SIL Open Font License (`fonts/OFL.txt`) and cut down to 36 KB.
- **Icon:** a teller's window, yellow on violet.

## Colour roles

Components use the tokens at the top of `styles.css` and never a literal colour.

| Token | Use |
| --- | --- |
| `--bg`, `--surface` | The page, and anything that can be tapped or that holds the crowd |
| `--fg`, `--muted` | Main text, and secondary text |
| `--fill`, `--fill-strong`, `--line` | Ink at low strength, for quiet boxes and rules |
| `--accent`, `--cta` | Selection and small controls, and the main button |
| `--board`, `--board-fg`, `--board-num` | The rate board |
| `--importer`, `--exporter` | People who want dollars, and people who have them |

Colour is never the only signal. The rupee's direction is always a word with a mark (▼ weaker, ▲ stronger, = unchanged). Blocks added since a normal day are striped, and missing ones are dashed outlines.

## Type scale

| Token | Size | Use |
| --- | --- | --- |
| `--t-small` | 14 | Notes, tables, the board's second line |
| `--t-body` | 17 | Story text |
| `--t-lead` | 20 | Questions, buttons, totals |
| `--t-title` | 30 | Screen titles |
| `--t-rate` | 40 | The rate on the board |
| `--t-hero` | 64 | The name on the start page |

Numbers use `tabular-nums`.

## Copy rules

1. Never say that a rate rose or fell. Write the full form: “$1 now costs ₹95. It was ₹90. The rupee is weaker.”
2. Every rate on screen has “stronger”, “weaker” or “unchanged” with it. The one exception is while that is the question being asked.
3. Never use “wrong”, “incorrect” or “failed”. A missed prediction starts with “Not quite”.
4. Sentence case, short sentences, Indian number format.
5. A button says what happens next in the story, not “Next”.

## Motion

| Moment | What moves | Curve | Time |
| --- | --- | --- | --- |
| A new screen | Opacity | `cubic-bezier(0.25, 0.6, 0.3, 1)` | 320 ms |
| Blocks joining or leaving | `scaleX`, one after another | the same | 320 ms, 70 ms apart |
| Pressing | Scale to 0.97, at once | none | 0 ms |
| Letting go | Back to full size | `cubic-bezier(0.3, 1.6, 0.5, 1)` | 360 ms |

With reduced motion on, all of these jump to their end state.
