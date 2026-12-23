# The Dollar Counter

A little drawn game about what moves the rupee. Run Meera's gold shop, then Kabir's shirt workshop: buy and sell dollars, serve customers before they give up, bet on news and rumours, and reach your goal by Diwali. Every trade at the dollar counter moves the price of $1, yours included. Made for someone preparing for the RBI Grade B exam, to play for a few minutes before bed.

The numbers in the game are invented and larger than life. The directions are real.

## Play it on your computer

You need Node 22 or later. There is nothing to install.

```
npm start
```

Then open http://localhost:8080.

`npm run build` writes the site to `_site`, along with `the-dollar-counter.html`, which holds the whole game in one file.

## Work on it

| Command | What it does |
| --- | --- |
| `npm test` | Tests the market, money, customers, words and saving, and that careful play beats careless play |
| `npm run check` | Checks syntax, the offline file list, part names, contrast and versions |
| `npm run e2e` | Plays the game in a browser at phone and laptop size. Needs `npm install --no-save playwright` first |

To add news, add an event to `src/days.js` with a picture in `src/pictures.js`. Start with `PROGRESS.md` for how the project is run.
