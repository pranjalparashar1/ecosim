// Offline play and updates. scripts/build.mjs stamps the build, and scripts/check.mjs
// fails if a file the game needs is missing from SHELL.

const BUILD = '__BUILD__';
const CACHE = `dollar-counter-${BUILD}`;
const RUNTIME = 'dollar-counter-runtime';

const SHELL = [
  './',
  'index.html',
  'styles.css',
  'manifest.webmanifest',
  'fonts/kalam-latin-400.woff2',
  'fonts/kalam-latin-700.woff2',
  'fonts/kalam-rupee-400.woff2',
  'fonts/kalam-rupee-700.woff2',
  'icons/icon.svg',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/paper.png',
  'src/app.js',
  'src/days.js',
  'src/debug.js',
  'src/dev-mode.js',
  'src/dom.js',
  'src/format.js',
  'src/game.js',
  'src/market.js',
  'src/pictures.js',
  'src/press.js',
  'src/sketch.js',
  'src/stage.js',
  'src/storage.js',
  'src/updates.js',
  'src/version.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) =>
    cache.addAll(SHELL.map((path) => new Request(path, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    for (const name of await caches.keys()) {
      if (name.startsWith('dollar-counter-') && name !== CACHE && name !== RUNTIME) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('message', (event) => {
  if (event.data === 'skip-waiting') self.skipWaiting();
});

// Shell files come only from this build's own cache, so two builds never mix on one page.
// Anything else on this site is served from cache and refreshed behind the scenes.
self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const shell = await (await caches.open(CACHE)).match(request, { ignoreSearch: true });
    if (shell) return shell;
    const runtime = await caches.open(RUNTIME);
    const saved = await runtime.match(request);
    const fresh = fetch(request).then((response) => {
      if (response.ok) event.waitUntil(runtime.put(request, response.clone()));
      return response;
    });
    if (!saved) return fresh;
    event.waitUntil(fresh.catch(() => {})); // Offline. The saved copy is already on its way.
    return saved;
  })());
});
