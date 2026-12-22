// Plays the built game in a real browser. Run npm run build first.
// Checks on every step: no scrolling, 44 pt targets, a direction beside the rate,
// and the news, the scene and the buttons each keeping to their own space.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { serve } from '../scripts/serve.mjs';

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
  const scene = document.querySelector('[data-part="scene"]');
  const signShown = getComputedStyle(scene.querySelector('.sign-price').closest('.part')).opacity === '1';
  if (signShown && !/^rupee (weaker|stronger|the same)$/.test(scene.querySelector('.sign-word').textContent)) out.push('the rate has no direction');
  const slip = document.querySelector('.slip');
  const acts = document.querySelector('[data-part="actions"]');
  const sign = scene.querySelector('.sign-price');
  if (slip && signShown && meets(box(slip), box(sign))) out.push('the news covers the sign');
  for (const lead of scene.querySelectorAll('.lead')) {
    if (getComputedStyle(lead).opacity !== '0' && box(lead).bottom > box(acts).top + 12) out.push('a lead stands under the buttons');
  }
  const buttons = [...acts.querySelectorAll('button')];
  buttons.forEach((a, i) => buttons.slice(i + 1).forEach((b) => meets(box(a), box(b)) && out.push('two buttons overlap')));
  const said = acts.querySelector('.said');
  if (said && buttons.some((b) => meets(box(b), box(said)))) out.push('what happened runs into the button');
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
const news = (page) => page.textContent('[data-part="news"]');

/** Taps a button once the scene is still. Taps straight after a change are swallowed on purpose. */
async function tap(page, selector) {
  await page.waitForFunction(() => !window.APP.busy);
  await page.waitForTimeout(260);
  await page.click(selector);
}

/** Reads an intro to its end, checking each line. */
async function readIntro(page, name) {
  for (let beat = 0; (await state(page)).step === 'intro'; beat++) {
    await page.waitForSelector('[data-part="next"]');
    assert.deepEqual(await page.evaluate(faults), [], `${name}, intro line ${beat + 1}`);
    await tap(page, '[data-part="next"]');
    await page.waitForFunction(() => !window.APP.busy);
  }
}

/** Haggles to a deal, or takes a deal. `last` opens generously; `first` opens where the game suggests and creeps by ₹1 a turn. */
async function choose(page, pick) {
  await page.waitForSelector('[data-part="offer"], [data-part="choice"]');
  await page.waitForTimeout(260);
  if (!(await page.locator('[data-part="offer"]').count())) {
    await page.click(`[data-part="choice"] >> nth=${pick === 'first' ? 0 : -1}`);
    return;
  }
  const toward = /^Ask/.test(await page.textContent('[data-part="offer"]')) ? '[data-part="less"]' : '[data-part="more"]';
  if (pick === 'last') for (let i = 0; i < 5; i++) await page.click(toward);
  for (let turn = 0; ; turn++) {
    assert.ok(turn < 20, 'the haggle ends');
    await page.click('[data-part="offer"]');
    await page.waitForFunction(() => !window.APP.busy);
    await page.waitForSelector('[data-part="offer"], [data-part="next"]');
    if (await page.locator('[data-part="next"]').count()) return;
    assert.match(await page.textContent('[data-part="clerk"]'), /^“Too (low|high)\. (Others|Buyers) pay ₹\d+\.”$/);
    assert.deepEqual(await page.evaluate(faults), [], `haggling, turn ${turn + 2}`);
    await page.waitForTimeout(260);
    await page.click(toward);
  }
}

/** Plays `days` days and checks every step. */
async function playDays(page, days, pick, name) {
  for (let i = 0; i < days; i++) {
    await page.waitForSelector('[data-part="offer"], [data-part="choice"]');
    const where = `${name}, day ${i + 1}`;
    assert.deepEqual(await page.evaluate(faults), [], `${where}, choosing`);
    await choose(page, pick);
    await page.waitForSelector('[data-part="next"]');
    assert.equal((await state(page)).step, 'result');
    assert.ok((await page.textContent('.said')).length > 0, `${where} says what happened`);
    assert.deepEqual(await page.evaluate(faults), [], `${where}, after`);
    await tap(page, '[data-part="next"]');
  }
}

async function chapter({ name, size, scheme, id, pick, days }) {
  const page = await newPage({ viewport: size, colorScheme: scheme, hasTouch: true });
  await page.goto(url);
  assert.deepEqual(await page.evaluate(faults), [], `${name}, home`);
  await tap(page, `[data-part="chapter"][data-id="${id}"]`);
  await readIntro(page, name);
  await playDays(page, days, pick, name);
  if (id !== 'anyday') {
    await page.waitForFunction(() => window.APP.state().step === 'end');
    assert.deepEqual(await page.evaluate(faults), [], `${name}, the end`);
  }
  console.log(`✓ ${name}: ${days} days`);
  await page.context().close();
}

async function saving() {
  const page = await newPage({ viewport: { width: 375, height: 667 } });
  await page.goto(url);
  await tap(page, '[data-part="chapter"][data-id="meera"]');
  await readIntro(page, 'saving');
  await playDays(page, 2, 'last', 'saving');
  await choose(page, 'first');
  await page.waitForSelector('[data-part="next"]');
  const before = { state: await state(page), news: await news(page), said: await page.textContent('.said') };
  await page.reload();
  assert.match(await page.textContent('[data-part="chapter"][data-id="meera"]'), /Day 3 of 6/);
  await tap(page, '[data-part="chapter"][data-id="meera"]');
  await page.waitForSelector('[data-part="next"]');
  assert.deepEqual(await state(page), before.state, 'the same place after a reload');
  assert.equal(await news(page), before.news);
  assert.equal(await page.textContent('.said'), before.said);

  // A press is cancelled when the finger slides off.
  const next = page.locator('[data-part="next"]');
  const box = await next.boundingBox();
  await page.waitForTimeout(260);
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  assert.ok(await next.evaluate((el) => el.classList.contains('is-pressed')));
  await page.mouse.move(box.x + 20, box.y - 80);
  assert.ok(!(await next.evaluate((el) => el.classList.contains('is-pressed'))));
  await page.mouse.up();
  assert.equal((await state(page)).day, 2, 'a cancelled press does nothing');

  // Home and back again, then another chapter, played by keyboard.
  await tap(page, '[data-part="home"]');
  assert.equal(await page.getAttribute('#app', 'data-view'), 'home');
  await tap(page, '[data-part="chapter"][data-id="kabir"]');
  await page.waitForSelector('[data-part="next"]');
  assert.deepEqual([(await state(page)).chapter, (await state(page)).step], ['kabir', 'intro']);
  await readIntro(page, 'keyboard');
  await page.waitForSelector('[data-part="offer"]');
  await page.waitForTimeout(260);
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.textContent('[data-part="offer"]'), 'Ask ₹91');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.APP.state().offers.length === 1 && !window.APP.busy);
  assert.equal((await state(page)).step, 'choose', 'asking over the going price is turned down');
  assert.equal(await page.textContent('[data-part="clerk"]'), '“Too high. Buyers pay ₹90.”');
  console.log('✓ saving, home, press and keyboard');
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
  await tap(page, '[data-part="chapter"][data-id="meera"]');
  await tap(page, '[data-part="next"]');
  assert.equal((await state(page)).beat, 0, 'UI testing holds back a move');
  await page.click('.dev-dock');
  await page.click('text=UI testing: on');
  await page.click('text=Elements: off');
  await page.click('text=Close');
  await page.click('[data-part="next"]');
  assert.match(await page.textContent('.dev-panel'), /next\s+The button that moves on/);
  assert.match(await page.textContent('.dev-panel'), /background-color: --surface/);
  await page.click('.dev-panel >> text=Close');
  await page.click('.dev-dock');
  await page.click('text=Live state');
  assert.match(await page.textContent('.dev-panel'), /chapter meera, day 1, intro/);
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

  await tap(page, '[data-part="chapter"][data-id="meera"]');
  await readIntro(page, 'update');
  execFileSync(process.execPath, ['scripts/build.mjs', 'second-build']);
  await page.evaluate(() => window.APP.updates.check());
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration()).waiting);
  await playDays(page, 2, 'last', 'update');
  assert.equal(await build(), first, 'an update never interrupts a chapter');
  await Promise.all([page.waitForEvent('load'), tap(page, '[data-part="home"]')]);
  await page.waitForFunction(() => window.APP?.build === 'second-build');
  assert.deepEqual([(await state(page)).day, (await state(page)).step], [2, 'choose'], 'the reload keeps the place');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.curtain), undefined);
  console.log('✓ offline play, and an update that waits for the home screen');
  await context.close();
}

async function oneFile() {
  const page = await newPage({ viewport: { width: 360, height: 640 } });
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(new URL('the-dollar-counter.html', url).href);
  await tap(page, '[data-part="chapter"][data-id="meera"]');
  await readIntro(page, 'one file');
  await choose(page, 'last');
  await page.waitForSelector('[data-part="next"]');
  assert.deepEqual(requests.filter((r) => !r.startsWith('data:')).length, 1, 'the one-file build asks for nothing else');
  console.log('✓ the one-file build');
  await page.context().close();
}

const first = 'first';
const last = 'last';
const checks = {
  small: () => chapter({ name: 'Meera, 360 wide, first choices', size: { width: 360, height: 640 }, scheme: 'light', id: 'meera', pick: first, days: 6 }),
  night: () => chapter({ name: 'Kabir, 393 wide, last choices, dark', size: { width: 393, height: 852 }, scheme: 'dark', id: 'kabir', pick: last, days: 7 }),
  laptop: () => chapter({ name: 'Meera, laptop, last choices', size: { width: 1280, height: 800 }, scheme: 'light', id: 'meera', pick: last, days: 6 }),
  sideways: () => chapter({ name: 'Any day, on its side', size: { width: 852, height: 393 }, scheme: 'dark', id: 'anyday', pick: first, days: 20 }),
  saving, developerMode, oneFile,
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
