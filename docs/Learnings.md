# Learnings

Numbered root causes, so the same mistake isn't made twice. Add to the end and never renumber.

1. **The board can give the answer away.** The strip has to name the rupee's direction on every screen, but on two questions the direction is the question. Those predictions carry `hidesMove`, and the board says “you tell me” until the answer is checked. The market screen before the first one uses `hideMoveUntil` for the same reason.
2. **“Was” has to mean the last rate the player saw.** Measuring everything against ₹90 made the calm day after the gold rush read “unchanged” just after the board had shown ₹95. Each screen now names both markets, `now` and `was`.
3. **A held answer still has to be committed.** Some predictions are answered on the market screen that follows. The answer is locked as the player leaves the question, before the market can be seen, and browser back and forward refuse any screen with an open question before it.
4. **Two builds must not mix on one page.** Refreshing cached modules one by one could pair a new `story.js` with an old `flow.js`. Shell files are served only from their own build's cache, and a new build replaces the whole set at once.
5. **A reload loses the player's place.** Progress isn't saved in version 1, so a waiting update is applied only on the start page. (Version 2 saves every step, and updates when the page is hidden or a chapter has ended.)
6. **A blanket reduced-motion rule starts transitions of its own.** Giving every element a 1 ms transition made each colour change readable only a frame later, which broke the Elements tool. Only the elements that really move are switched off.
7. **A toast can sit on top of the thing being tapped.** The countdown to developer mode covered the version label and swallowed the last taps. A toast with nothing to tap now lets touches through.
8. **Too much reading is not a game.** Version 1 taught through screens of text and questions, and read like revision notes. Version 2 shows the lesson happening instead: people walk to the counter, and the sign follows them one person at a time. If a line is needed to explain a scene, change the scene first.
