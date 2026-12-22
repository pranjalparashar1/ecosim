# Glossary

One plain name for each part of the interface. Each name is the part's `data-part` value, and `npm run check` fails if this list and the code differ. The Elements tool in developer mode reads its descriptions from here.

Parts of the drawing have no `data-part`, but have plain names too: the **counter** (the clerk's desk), the **sign** (the board above it with today's cost of $1), the **rupee coin** beside the sign (it shrinks and frowns when the rupee is weak), the two **crowds** (people who want dollars on the left, people who have dollars on the right), **Meera** and **Kabir** (the two leads in front), the **thought bubble** (what the lead trades and its price in dollars, shown while a chapter opens), and the **sun and moon** (a day passing).

A chapter opens with its **intro**: one line at a time, with the scene filling in as it goes. A **lot** is what a lead trades in one go: one bar of gold for Meera, the dollars from one order of shirts for Kabir. Each day they trade 4. A **turn** is one offer: you name a price, the crowd reacts to the news, and the clerk answers.

| Name | What it is |
| --- | --- |
| `actions` | The space at the bottom for the day's buttons, or for what happened and “Next day”. |
| `chapter` | One chapter on the home screen, with how far it has got. Tapping it carries on, or starts it. |
| `clerk` | What the clerk says while you haggle: a question first, then “Too low” or “Too high” with the going price. |
| `choice` | One of the offers on a deal day, such as “Keep $10” or “Say yes”. |
| `home` | The house at the top right that goes back to the home screen. |
| `home-screen` | The first screen: the game's name, the three chapters and the version. |
| `less` | The − button that takes ₹1 off your price. |
| `more` | The + button that adds ₹1 to your price. |
| `news` | The slip of paper at the top with the day's news, or a line of the intro. |
| `next` | The button that moves on: “Go on” in an intro, “Next day”, or the one that ends a chapter. |
| `offer` | The button under your price that offers it to the clerk: “Offer ₹92”, or “Ask ₹92” when selling. |
| `price` | Your price between − and +, and what your dollars come to at it. |
| `purse` | The pot at the top left with what you have kept this chapter. On “Any day” it shows tally marks for good calls in a row. |
| `scene` | The drawing of the counter, the sign, the crowds and the two leads. |
| `toast` | A short message at the bottom of the screen that goes away by itself. |
| `version` | The version number at the bottom of the home screen. Seven quick taps turn developer mode on or off. |
