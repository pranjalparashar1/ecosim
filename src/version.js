// The one place the version lives. package.json and PROGRESS.md are tested against it.
export const VERSION = '5.0.0';
// scripts/build.mjs replaces this with the commit SHA.
export const BUILD = '__BUILD__';
// The one-file build has no other files beside it to load, and nothing to update.
export const ONE_FILE = BUILD === 'one-file';
