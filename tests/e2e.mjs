// Plays the built game in a real browser. Run npm run build first.
// Checks on every step: no scrolling, 44 pt targets, words that fit, a bubble that points at whoever
// is talking, and the words, the scene and the buttons each keeping to their own space.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { serve } from '../scripts/serve.mjs';
import { GOALS } from '../src/town.js';
import { BOTS } from './bots.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const { server, url } = await serve('_site');
const browser = await chromium.launch();

/** Everything wrong with the screen as it stands. */
const faults = () => {
  const out = [];
  const box = (el) => el.getBoundingClientRect();
  const visible = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const meets = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const root = document.documentElement;
  if (root.scrollWidth > innerWidth || root.scrollHeight > innerHeight) out.push('the page scrolls');
  for (const el of document.querySelectorAll('button, a[href]')) {
    if (!visible(el)) continue;
    const b = box(el);
    if (b.width < 43.5 || b.height < 43.5) out.push(`small target ${el.dataset.part} ${b.width}×${b.height}`);
    if (!el.dataset.part) out.push(`${el.tagName} has no data-part`);
    if (b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight) out.push(`${el.dataset.part} is off screen`);
  }
  if (document.getElementById('app').dataset.view === 'home') return out;
  const boxes = [...document.querySelectorAll('.slip, .note-line, .drawer, .sign, .panel .choice, .goal, .icon')].filter(visible);
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => meets(box(a), box(b)) && out.push(`${a.className} meets ${b.className}`)));
  for (const el of document.querySelectorAll('.slip p, .drawer :is(b, small), .sign p *, .goal > :is(b:not(.gain), span), .note-line, .choice')) {
    const b = box(el);
    const around = box(el.closest('.slip, .drawer, .sign, .goal, .note-line, .choice'));
    if (b.left < around.left - 1 || b.right > around.right + 1 || b.bottom > around.bottom + 1) out.push(`“${el.textContent}” spills out`);
  }
  for (const el of document.querySelectorAll('.goal, .goal > :is(b, span), .note-line, .choice')) if (el.scrollWidth > el.clientWidth + 1) out.push(`“${el.textContent}” is cut off`);
  const bubble = document.querySelector('.voice');
  if (bubble && !(parseFloat(bubble.style.getPropertyValue('--tail')) >= 20)) out.push('the bubble points at nobody');
  return out;
};

async function newPage(options) {
  const context = await browser.newContext({ serviceWorkers: 'block', reducedMotion: 'reduce', ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', (e) => assert.fail(`page error: ${e.message}`));
  return page;
}

const state = (page) => page.evaluate(() => window.APP.state());

/** Taps a button. One that ends a step ignores a tap that comes straight after the last. */
async function tap(page, part) {
  await page.waitForTimeout(310);
  await page.click(`[data-part="${part}"]`);
}

/** Opens the game and goes to the counter, checking each line of the intro. */
async function start(page, name, address = url) {
  await page.goto(address);
  await page.evaluate(() => { window.APP.pace = 15; });
  assert.deepEqual(await page.evaluate(faults), [], `${name}, home`);
  await tap(page, 'play');
  while ((await state(page)).step === 'intro') {
    assert.deepEqual(await page.evaluate(faults), [], `${name}, intro`);
    await tap(page, 'next');
  }
}

/** Sets the price by tapping − or +. */
async function setPrice(page, to) {
  await page.evaluate((price) => {
    const by = price - window.APP.state().price;
    for (let n = 0; n < Math.abs(by); n++) document.querySelector(`[data-part="${by > 0 ? 'more' : 'less'}"]`).click();
  }, to);
  assert.equal((await state(page)).price, to);
}

/** One customer's turn, or one tap on a page without a customer. */
async function turn(page, bot) {
  const s = await state(page);
  if (s.step !== 'deal') { await tap(page, 'next'); return; }
  const price = BOTS[bot](s);
  if (price !== null && await page.isVisible('[data-part="more"]')) await setPrice(page, price);
  if (await page.isDisabled('[data-part="offer"]')) await setPrice(page, s.price + 5);
  await tap(page, price === null && await page.isVisible('[data-part="pass"]') ? 'pass' : 'offer');
  await page.waitForFunction(() => !document.querySelector('.counter[data-answering]'));
}

/** Plays until `done` says so, checking every screen on the way. */
async function playUntil(page, bot, name, done) {
  for (;;) {
    const s = await state(page);
    if (done(s)) return s;
    assert.deepEqual(await page.evaluate(faults), [], `${name}, day ${s.day + 1}, ${s.step}, ${await page.textContent('[data-part="news"]')}`);
    await turn(page, bot);
  }
}

async function year({ name, size, scheme, bot, ends }) {
  const page = await newPage({ viewport: size, colorScheme: scheme, hasTouch: true });
  await start(page, name);
  const { step, saved } = await playUntil(page, bot, name, (s) => ['done', 'short'].includes(s.step));
  if (ends) assert.equal(step, ends);
  assert.equal(step === 'done', saved >= GOALS[0].cost);
  assert.deepEqual(await page.evaluate(faults), [], `${name}, the end`);
  await tap(page, 'notebook');
  assert.ok(await page.isVisible('[data-part="book"] .met'));
  assert.ok(await page.evaluate(() => { const b = document.querySelector('.book'); return b.scrollWidth <= b.clientWidth; }), 'the notebook fits across');
  await tap(page, 'close-book');
  await tap(page, 'next');
  const after = await state(page);
  assert.deepEqual([after.step, after.day, after.year], step === 'done' ? ['intro', 0, 1] : ['deal', 0, 0]);
  assert.deepEqual(await page.evaluate(faults), [], `${name}, the next year`);
  console.log(`✓ ${name}: ${step}`);
  await page.context().close();
}

async function saving() {
  const page = await newPage({ viewport: { width: 375, height: 667 } });
  await start(page, 'saving');
  await playUntil(page, 'haggler', 'saving', (s) => s.day === 2 && s.step === 'deal');
  await page.click('[data-part="more"]');
  const before = await state(page);
  await page.reload();
  assert.match(await page.textContent('[data-part="play"]'), /Carry on/);
  await tap(page, 'play');
  assert.deepEqual(await state(page), { ...before, last: null }, 'the same place after a reload');

  // A press is cancelled when the finger slides off.
  const button = page.locator('[data-part="offer"]');
  const box = await button.boundingBox();
  await page.waitForTimeout(310);
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  assert.ok(await button.evaluate((el) => el.classList.contains('is-pressed')));
  await page.mouse.move(box.x + 20, box.y - 300);
  await page.mouse.up();
  assert.deepEqual((await state(page)).line, before.line, 'a cancelled press does nothing');

  // The keyboard moves the price, and holding + keeps it going.
  await page.keyboard.press('ArrowUp');
  assert.equal((await state(page)).price, before.price + 1);
  const more = await page.locator('[data-part="more"]').boundingBox();
  await page.mouse.move(more.x + 20, more.y + 20);
  await page.mouse.down();
  await page.waitForFunction((n) => window.APP.state().price > n, before.price + 3);
  await page.mouse.up();
  const { price } = await state(page);
  await page.waitForTimeout(250);
  assert.equal((await state(page)).price, price, 'it stops when let go');

  // A new game takes two taps, and starts at the first line with an empty notebook.
  await tap(page, 'home');
  await tap(page, 'new-game');
  assert.equal((await state(page)).day, 2, 'one tap only asks');
  assert.deepEqual(await page.evaluate(faults), [], 'asking about a new game');
  await tap(page, 'new-game');
  const fresh = await state(page);
  assert.deepEqual([fresh.step, fresh.beat, fresh.day, fresh.book], ['intro', 0, 0, { people: {}, news: {} }]);
  await tap(page, 'home');
  assert.equal(await page.locator('[data-part="new-game"]').count(), 0, 'nothing to start over');
  console.log('✓ saving, press, keyboard and new game');
  await page.context().close();
}

/** The first two customers: one control at a time, each answer stays up long enough to read, and a tap skips it. */
async function firstMinute() {
  const page = await newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
  await start(page, 'first minute');
  await page.evaluate(() => { window.APP.pace = 900; });
  const words = () => page.textContent('[data-part="news"]');
  const shows = (part) => page.isVisible(`[data-part="${part}"]`);
  assert.match(await words(), /Kabir/);
  assert.deepEqual([await shows('more'), await shows('pass'), await shows('dollars'), await shows('notebook')], [false, false, false, false]);
  await tap(page, 'offer');
  assert.match(await words(), /Deal/);
  assert.ok(await shows('dollars'), 'the dollars appear with the first purchase');
  await page.waitForFunction(() => /Meera/.test(document.querySelector('[data-part="news"]').textContent));
  assert.ok(await page.isDisabled('[data-part="offer"]'), 'she must be asked for more than was paid');
  const shown = await page.evaluate(() => Array.from({ length: 6 }, () => {
    document.querySelector('[data-part="more"]').click();
    return `${document.querySelector('[data-part="price"]').textContent} ${document.querySelector('[data-part="offer"]').textContent}`;
  }));
  assert.deepEqual([shown[0], shown[5]], ['₹86 Sell $100 for ₹8,600', '₹91 Sell $100 for ₹9,100'], 'every tap shows at once');
  await page.evaluate(() => { window.APP.pace = 60000; });
  await tap(page, 'offer');
  assert.equal(await page.textContent('[data-part="note"]'), 'Paid ₹85, sold at ₹91. ₹600 earned.');
  assert.match(await page.textContent('[data-part="goal"]'), /₹600 of ₹20,000/);
  await page.waitForTimeout(310);
  await page.click('[data-part="note"]');
  assert.match(await words(), /₹600 earned today/, 'a tap skips the wait');
  console.log('✓ the first minute');
  await page.context().close();
}

async function developerMode() {
  const page = await newPage({ viewport: { width: 393, height: 852 } });
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(url);
  assert.ok(!requests.some((r) => r.includes('dev-mode')), 'costs nothing when off');
  for (let i = 0; i < 7; i++) await page.click('[data-part="version"]');
  await page.click('.dev-dock');
  await page.click('text=Hitboxes: off');
  await page.click('text=UI testing: off');
  await page.click('text=Close');
  await tap(page, 'play');
  await tap(page, 'next');
  assert.equal((await state(page)).beat, 0, 'UI testing holds back a move');
  await page.click('.dev-dock');
  await page.click('text=UI testing: on');
  await page.click('text=Elements: off');
  await page.click('text=Close');
  await page.click('[data-part="next"]');
  assert.match(await page.textContent('.dev-panel'), /next\s+The button that moves on/);
  assert.match(await page.textContent('.dev-panel'), /background-color: --fg/);
  await page.click('.dev-panel >> text=Close');
  await page.click('.dev-dock');
  await page.click('text=Live state');
  assert.match(await page.textContent('.dev-panel'), /year 1, day 1, intro/);
  console.log('✓ developer mode');
  await page.context().close();
}

/** Installs the game, plays offline, then ships a second build and checks when it lands. */
async function offlineAndUpdate() {
  const context = await browser.newContext({ reducedMotion: 'reduce', viewport: { width: 375, height: 667 } });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const build = () => page.evaluate(() => window.APP.build);
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const first = await build();
  await context.setOffline(true);
  await page.reload();
  assert.equal(await page.textContent('.name'), 'The Dollar Counter');
  await context.setOffline(false);

  await start(page, 'update');
  execFileSync(process.execPath, ['scripts/build.mjs', 'second-build']);
  await page.evaluate(() => window.APP.updates.check());
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration()).waiting);
  await playUntil(page, 'haggler', 'update', (s) => s.day === 2);
  assert.equal(await build(), first, 'an update never interrupts a day');
  await Promise.all([page.waitForEvent('load'), tap(page, 'home')]);
  await page.waitForFunction(() => window.APP?.build === 'second-build');
  assert.deepEqual([(await state(page)).day, (await state(page)).step], [2, 'morning'], 'the reload keeps the place');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.curtain), undefined);
  console.log('✓ offline play, and an update that waits for the home screen');
  await context.close();
}

async function oneFile() {
  const page = await newPage({ viewport: { width: 360, height: 640 } });
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await start(page, 'one file', new URL('the-dollar-counter.html', url).href);
  await playUntil(page, 'haggler', 'one file', (s) => s.day === 2);
  assert.deepEqual(requests.filter((r) => !r.startsWith('data:')).length, 1, 'the one-file build asks for nothing else');
  console.log('✓ the one-file build');
  await page.context().close();
}

const checks = {
  small: () => year({ name: '360 wide, listening', size: { width: 360, height: 640 }, scheme: 'light', bot: 'haggler' }),
  night: () => year({ name: '393 wide, dark, only tapping', size: { width: 393, height: 852 }, scheme: 'dark', bot: 'tapper', ends: 'short' }),
  laptop: () => year({ name: 'laptop, dark, reading the news', size: { width: 1280, height: 800 }, scheme: 'dark', bot: 'reader' }),
  sideways: () => year({ name: 'on its side, listening', size: { width: 852, height: 393 }, scheme: 'dark', bot: 'haggler' }),
  firstMinute, saving, developerMode, oneFile,
};

// Run some of them by name: npm run e2e -- saving laptop
const wanted = process.argv.slice(2);
const chosen = Object.keys(checks).filter((name) => !wanted.length || wanted.includes(name));
try {
  await Promise.all(chosen.map((name) => checks[name]()));
  // On its own at the end, because it rebuilds _site.
  if (!wanted.length || wanted.includes('offlineAndUpdate')) await offlineAndUpdate();
} finally {
  await browser.close();
  server.close();
}
