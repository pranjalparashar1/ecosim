// Offline reading and fresh updates for A Day in Wenbury.
// Online, every file comes from the network, so a new version shows on the next open.
// Offline, the last copy seen is used. scripts/build.mjs stamps BUILD.
//
// This repo used to hold The Dollar Counter, whose service worker kept its own caches.
// This worker replaces it at the same address, deletes those caches, and reloads any page
// the old worker was still serving, once.

const BUILD = '__BUILD__';
const CACHE = 'wenbury-1811';
const OLD_PREFIX = 'dollar-counter';
const SHELL = ['./', 'index.html', 'styles.css', 'manifest.webmanifest', 'content/regency-1811.json',
  'src/app.js', 'src/engine.js', 'src/map.js', 'src/scenes.js', 'src/version.js', 'icons/icon.svg', 'icons/icon-180.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(SHELL.map((path) => new Request(path, { cache: 'reload' })))).catch(() => {}));
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    let replacedOld = false;
    for (const name of await caches.keys()) {
      if (name.startsWith(OLD_PREFIX)) {
        await caches.delete(name);
        replacedOld = true;
      }
    }
    await self.clients.claim();
    if (replacedOld) {
      for (const client of await self.clients.matchAll({ type: 'window' })) client.navigate(client.url).catch(() => {});
    }
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const fresh = await fetch(request, { cache: 'no-cache' });
      if (fresh.ok) event.waitUntil(cache.put(request, fresh.clone()));
      return fresh;
    } catch (error) {
      const saved = await cache.match(request, { ignoreSearch: true });
      if (saved) return saved;
      if (request.mode === 'navigate') {
        const shell = await cache.match('index.html');
        if (shell) return shell;
      }
      throw error;
    }
  })());
});

void BUILD;
