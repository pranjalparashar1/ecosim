// Plays the built game in a real browser. Run npm run build first.
// Checks on every step: no scrolling, 44 pt targets, a direction beside the rate,
// and the news, the scene and the buttons each keeping to their own space.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { CHAPTERS } from '../src/days.js';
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
    if (getComputedStyle(lead).opacity !== '0' && meets({ ...box(lead).toJSON(), bottom: box(lead).bottom - 12 }, box(acts))) out.push('a lead stands under the buttons');
  }
  const buttons = [...acts.querySelectorAll('button')];
  buttons.forEach((a, i) => buttons.slice(i + 1).forEach((b) => meets(box(a), box(b)) && out.push('two buttons overlap')));
  for (const el of document.querySelectorAll('.card *, .trades *, .purse *, .slip *, .said *')) {
    if (el.closest('svg') || !visible(el)) continue;
    const b = box(el);
    const around = box(el.closest('.card, .trades .choice, .purse, .slip, .said'));
    if (b.left < around.left - 1 || b.right > around.right + 1 || b.top < around.top - 1 || b.bottom > around.bottom + 1) out.push(`“${el.textContent}” spills out`);
  }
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

/** Taps a button. One that ends a day or a step ignores a tap that comes straight after the last. */
async function tap(page, selector) {
  await page.waitForTimeout(310);
  await page.click(selector);
}

/** Reads an intro to its end, checking each line. */
async function readIntro(page, name) {
  for (let beat = 0; (await state(page)).step === 'intro'; beat++) {
    assert.deepEqual(await page.evaluate(faults), [], `${name}, intro line ${beat + 1}`);
    await tap(page, '[data-part="next"]');
  }
}

/** Plays `days` days, checking the screen after each kind of move. `greedy` keeps asking for more. */
async function playDays(page, days, name, { greedy = false } = {}) {
  for (let i = 0; i < days && (await state(page)).step === 'play'; i++) {
    const check = async (when) => assert.deepEqual(await page.evaluate(faults), [], `${name}, day ${(await state(page)).day + 1}, ${when}`);
    await check('morning');
    const ask = page.locator('[data-part="ask"]:visible');
    if (greedy && await ask.count()) {
      await ask.first().click();
      await check('after asking for more');
    }
    const { chapter: id, round } = await state(page);
    const buys = id === 'meera' || (id === 'anyday' && round % 2 === 0);
    const [get, spend] = buys ? ['buy', 'sell'] : ['sell', 'buy'];
    for (let n = 0; n < 2; n++) if (await page.isEnabled(`[data-part="${get}"]`)) await page.click(`[data-part="${get}"]`);
    await check('after trading');
    const ready = page.locator('[data-part="customer"]:not(.is-short)');
    while (await ready.count()) await ready.first().click();
    await check('after serving');
    if (i === 2 && await page.isEnabled(`[data-part="${spend}"]`)) await page.click(`[data-part="${spend}"]`);
    await tap(page, '[data-part="sleep"]');
  }
}

async function chapter({ name, size, scheme, id, greedy }) {
  const page = await newPage({ viewport: size, colorScheme: scheme, hasTouch: true });
  await page.goto(url);
  assert.deepEqual(await page.evaluate(faults), [], `${name}, home`);
  await tap(page, `[data-part="chapter"][data-id="${id}"]`);
  await readIntro(page, name);
  await playDays(page, 12, name, { greedy });
  assert.equal((await state(page)).step, 'end');
  assert.deepEqual(await page.evaluate(faults), [], `${name}, the end`);
  const { rupees } = await state(page);
  assert.equal(await page.locator('.said').count(), rupees < CHAPTERS[id].goal ? 1 : 0, `${name}, says how far off a missed goal was`);
  await tap(page, '[data-part="next"]');
  assert.ok(['play', 'intro'].includes((await state(page)).step), `${name}, goes on after the end`);
  assert.deepEqual(await page.evaluate(faults), [], `${name}, after the end`);
  console.log(`✓ ${name}`);
  await page.context().close();
}

async function saving() {
  const page = await newPage({ viewport: { width: 375, height: 667 } });
  await page.goto(url);
  await tap(page, '[data-part="chapter"][data-id="meera"]');
  await readIntro(page, 'saving');
  await playDays(page, 2, 'saving');
  await page.click('[data-part="buy"]');
  const before = { state: await state(page), news: await news(page), cards: await page.textContent('[data-part="customers"]') };
  await page.reload();
  assert.match(await page.textContent('[data-part="chapter"][data-id="meera"]'), /Day 3 of 10/);
  await tap(page, '[data-part="chapter"][data-id="meera"]');
  assert.deepEqual(await state(page), before.state, 'the same place after a reload');
  assert.equal(await news(page), before.news);
  assert.equal(await page.textContent('[data-part="customers"]'), before.cards);

  // A press is cancelled when the finger slides off.
  const sleep = page.locator('[data-part="sleep"]');
  const box = await sleep.boundingBox();
  await page.waitForTimeout(310);
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  assert.ok(await sleep.evaluate((el) => el.classList.contains('is-pressed')));
  await page.mouse.move(box.x + 20, box.y - 200);
  assert.ok(!(await sleep.evaluate((el) => el.classList.contains('is-pressed'))));
  await page.mouse.up();
  assert.equal((await state(page)).day, 2, 'a cancelled press does nothing');

  // A double tap ends one day, not two.
  await sleep.dblclick();
  assert.equal((await state(page)).day, 3);

  // Home and back again, then another chapter, played by keyboard.
  await tap(page, '[data-part="home"]');
  assert.equal(await page.getAttribute('#app', 'data-view'), 'home');
  await tap(page, '[data-part="chapter"][data-id="kabir"]');
  assert.deepEqual([(await state(page)).chapter, (await state(page)).step], ['kabir', 'intro']);
  await readIntro(page, 'keyboard');
  await page.focus('[data-part="buy"]');
  await page.keyboard.press('Enter');
  assert.equal((await state(page)).dollars, 100);
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(310);
  await page.keyboard.press('Enter');
  assert.equal((await state(page)).day, 1, 'the arrows move to the next button');
  console.log('✓ saving, home, press and keyboard');
  await page.context().close();
}

/** With motion on, a quick player is never made to wait for the drawing. */
async function quick() {
  const page = await newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'no-preference' });
  await page.goto(url);
  await tap(page, '[data-part="chapter"][data-id="meera"]');
  await readIntro(page, 'quick');
  const [rates, crowd] = await page.evaluate(() => {
    const scene = document.querySelector('[data-part="scene"]');
    const seen = [];
    for (const part of ['buy', 'buy', 'sell', 'sell', 'buy']) {
      document.querySelector(`[data-part="${part}"]`).click();
      seen.push(scene.dataset.rate);
    }
    return [seen, scene.querySelector('.crowd-word').textContent];
  });
  assert.deepEqual(rates, ['91', '92', '91', '90', '91'], 'the sign answers every tap at once');
  assert.equal(crowd, '7 want dollars');
  console.log('✓ quick taps');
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
  assert.match(await page.textContent('.dev-panel'), /background-color: --fg/);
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
  await playDays(page, 2, 'update');
  assert.equal(await build(), first, 'an update never interrupts a chapter');
  await Promise.all([page.waitForEvent('load'), tap(page, '[data-part="home"]')]);
  await page.waitForFunction(() => window.APP?.build === 'second-build');
  assert.deepEqual([(await state(page)).day, (await state(page)).step], [2, 'play'], 'the reload keeps the place');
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
  await playDays(page, 1, 'one file');
  assert.deepEqual(requests.filter((r) => !r.startsWith('data:')).length, 1, 'the one-file build asks for nothing else');
  console.log('✓ the one-file build');
  await page.context().close();
}

const checks = {
  small: () => chapter({ name: 'Meera, 360 wide', size: { width: 360, height: 640 }, scheme: 'light', id: 'meera' }),
  night: () => chapter({ name: 'Kabir, 393 wide, dark, always asking', size: { width: 393, height: 852 }, scheme: 'dark', id: 'kabir', greedy: true }),
  laptop: () => chapter({ name: 'Meera, laptop, always asking', size: { width: 1280, height: 800 }, scheme: 'light', id: 'meera', greedy: true }),
  narrow: () => chapter({ name: 'Kabir, 360 wide', size: { width: 360, height: 640 }, scheme: 'light', id: 'kabir' }),
  sideways: () => chapter({ name: 'Any day, on its side', size: { width: 852, height: 393 }, scheme: 'dark', id: 'anyday' }),
  quick,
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
