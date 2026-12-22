// Automatic updates. A new build waits until the player is on the start page, because
// progress is not saved and a reload mid-story would lose it.

import { BUILD, ONE_FILE } from './version.js';
import { KEYS, read, write } from './storage.js';

const HOUR = 60 * 60 * 1000;

export function startUpdates({ isSafe, log }) {
  const updates = { status: 'off', tryApply: () => {}, check: async () => {} };
  if (BUILD.startsWith('__') || ONE_FILE || !('serviceWorker' in navigator)) return updates;

  const hadController = Boolean(navigator.serviceWorker.controller);
  let registration;
  let applying = false;

  updates.tryApply = () => {
    const waiting = registration?.waiting;
    if (!waiting || !hadController || applying || !isSafe()) return;
    if (read(KEYS.reloadedFrom) === BUILD) return; // This build already reloaded once and came back.
    applying = true;
    write(KEYS.reloadedFrom, BUILD);
    write(KEYS.curtain, '1');
    document.documentElement.dataset.curtain = 'on';
    log('update: applying');
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true });
    waiting.postMessage('skip-waiting');
  };

  updates.check = async () => {
    try {
      await registration?.update();
    } catch (error) {
      log(`update: check did not go through (${error.message})`); // Usually offline. The next check retries.
    }
  };

  const watch = (worker) => worker?.addEventListener('statechange', () => {
    updates.status = worker.state;
    if (worker.state === 'installed') updates.tryApply();
  });

  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    registration = reg;
    updates.status = 'registered';
    if (read(KEYS.reloadedFrom) !== BUILD) write(KEYS.reloadedFrom, null);
    watch(reg.installing);
    reg.addEventListener('updatefound', () => watch(reg.installing));
    updates.tryApply();
  }).catch((error) => {
    updates.status = 'unavailable';
    log(`update: ${error.message}`);
  });

  window.addEventListener('online', updates.check);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') setTimeout(updates.check, 4000);
    else updates.tryApply();
  });
  setInterval(() => document.visibilityState === 'visible' && updates.check(), HOUR);
  return updates;
}
