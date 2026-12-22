# The Dollar Counter

A story game about how trade moves the rupee. You live through the same currency market twice, first as a gold importer in Mumbai and then as a shirt exporter in Tiruppur. It takes about 10 minutes and is made for someone preparing for the RBI Grade B exam.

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
| `npm test` | Tests the market rules, the story's numbers and words, and the flow |
| `npm run check` | Checks syntax, the offline file list, part names, contrast and versions |
| `npm run e2e` | Plays both stories in a browser at phone size. Needs `npm install --no-save playwright` first |

To add a story, add its numbers, predictions, decisions and screens to `src/story.js`. Start with `PROGRESS.md` for how the project is run.
