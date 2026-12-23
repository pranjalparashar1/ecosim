# The Dollar Counter

A little drawn game about what moves the rupee. Help Nani at her dollar counter: buy dollars, sell them for more, and earn a new roof before Diwali. The game tells you how to play. Why the price keeps moving is yours to find out. Made for someone preparing for the RBI Grade B exam, to play for a few minutes before bed.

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
| `npm test` | Tests the first lessons, the trades, the news, the words and saving, and that listening and reading the news pay |
| `npm run check` | Checks syntax, the offline file list, part names, contrast and versions |
| `npm run e2e` | Plays the game in a browser at phone and laptop size. Needs `npm install --no-save playwright` first |

To add news, add an event to `src/town.js` with a picture in `src/pictures.js`. Start with `PROGRESS.md` for how the project is run.
