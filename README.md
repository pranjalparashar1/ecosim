# A Day in Wenbury, 1811

An explorable day in an invented Hertfordshire parish in October 1811, the world *Pride and Prejudice* takes for granted. Follow a tenant farmer, a small gentleman, a great landowner or the rector from dawn to night, look closer at what they handle, compare the same hour across every life, and switch on the money to see rent, tithe, poor rate, taxes, patronage and wages move across the map.

Every fact is marked: from the novel, from a history source, approximate, or a reconstruction. The About panel lists the sources and what could not be checked.

## Try it on your computer

You need Node 22 or later. There is nothing to install.

```
npm start
```

Then open http://localhost:8080.

## How it is put together

- `content/regency-1811.json` holds everything the reader sees: places, lives, scenes, objects, money flows, sources and picture prompts. Another day, era or book can reuse the engine with a new content file.
- `src/engine.js` works out who is where at a given minute. `src/map.js` draws the parish. `src/app.js` runs the page.
- `npm test` checks the content against the rules (every fact marked, every source used, short scene text), `npm run check` checks the files, `npm run build` writes `_site`, and `npm run prompts` writes `docs/image-prompts.md`.

Austen's text is public domain. No imagery from any film or television adaptation is used.
