// Plays the built game in a real browser. Run npm run build first.
// Checks section 9 of the plan on screen: no sideways scrolling, 44 pt targets, a direction
// beside every rate, and predictions answered before their results.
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
  const visible = (el) => el.getClientRects().length > 0;
  if (document.documentElement.scrollWidth > innerWidth) out.push('scrolls sideways');
  for (const el of document.querySelectorAll('button, a[href], summary, label.choice, textarea')) {
    const b = el.getBoundingClientRect();
    if (visible(el) && (b.width < 43.5 || b.height < 43.5)) out.push(`small target ${el.dataset.part} ${b.width}×${b.height}`);
    if (!el.dataset.part) out.push(`${el.tagName} has no data-part`);
  }
  for (const el of document.querySelectorAll('[data-rate]')) {
    const holder = el.closest('.board') ?? el;
    if (!holder.querySelector('[data-move]')) out.push(`₹${el.dataset.rate} has no direction`);
  }
  const article = document.querySelector('article');
  if (/\$1 (now |still )?costs? ₹/.test(article.textContent) && !document.querySelector('.board')) out.push('a rate without the board');
  for (const el of article.querySelectorAll('*')) {
    if (visible(el) && el.getBoundingClientRect().right > innerWidth + 0.5) out.push(`${el.className || el.tagName} runs off the edge`);
  }
  for (const row of article.querySelectorAll('tr')) {
    const cells = [...row.children];
    cells.forEach((cell, i) => {
      const range = document.createRange();
      range.selectNodeContents(cell);
      const next = cells[i + 1]?.getBoundingClientRect();
      if (next && range.getBoundingClientRect().right > next.left + 0.5) out.push(`"${cell.textContent}" runs into the next column`);
    });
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

const at = (page) => page.getAttribute('article', 'data-screen');
const pressMain = async (page) => {
  await page.waitForTimeout(310); // Taps just after a screen change are swallowed on purpose.
  await page.click('[data-part="main-button"]');
};

/** Plays from the start page to the end. `pick` chooses a place in each list of choices. */
async function play(page, story, pick) {
  await page.click(`[data-part="start-story"][data-story="${story}"]`);
  const seen = [];
  for (let i = 0; i < 90; i++) {
    const id = await at(page);
    if (id === 'home') return seen;
    seen.push(id);
    const open = page.locator('fieldset:not(:disabled)');
    if (await open.count()) {
      assert.ok(await page.isDisabled('[data-part="main-button"]'), `${id} waits for an answer`);
      assert.equal(await page.locator(`article .verdict`).count(), 0, `${id} shows no result yet`);
      await page.waitForTimeout(310);
      for (const set of await open.all()) {
        const choices = set.locator('.choice');
        await choices.nth(pick(await choices.count())).click();
      }
      if ((await page.textContent('[data-part="main-button"]')) === 'Check my answer') await pressMain(page);
    }
    if (id === 'end-exam') await page.fill('textarea', '<b>Gold</b> is paid for in dollars.');
    if (id === 'end-model') assert.match(await page.textContent('[data-part="your-answer"]'), /<b>Gold<\/b>/);
    for (const fold of await page.locator('details').all()) await fold.evaluate((el) => { el.open = true; });
    assert.deepEqual(await page.evaluate(faults), [], `${id} at ${page.viewportSize().width} wide`);
    await pressMain(page);
  }
  return assert.fail('the game did not end');
}

async function playThrough({ size, scheme, story, pick, name }) {
  const page = await newPage({ viewport: size, colorScheme: scheme, hasTouch: true });
  await page.goto(url);
  assert.deepEqual(await page.evaluate(faults), [], 'start page');
  const seen = await play(page, story, pick);
  console.log(`✓ ${name}: ${seen.length} screens`);
  await page.context().close();
}

async function controls() {
  const page = await newPage({ viewport: { width: 375, height: 667 } });
  await page.goto(url);
  await page.click('[data-story="s1"]');
  await pressMain(page);
  await pressMain(page);
  assert.equal(await at(page), 's1-1-predict');
  await page.waitForTimeout(310);
  await page.click('[data-part="back"]');
  await page.waitForFunction(() => document.querySelector('article').dataset.screen === 's1-1-news');
  await pressMain(page);
  await page.waitForTimeout(310);
  await page.click('.choice >> nth=1');
  await pressMain(page);
  assert.match(await page.textContent('.verdict'), /Yes, that’s it/);

  // Restarting asks twice once there is an answer to lose.
  await page.waitForTimeout(310);
  await page.click('[data-part="stories"]');
  assert.deepEqual(await page.evaluate(faults), [], 'stories menu');
  await page.click('[data-part="story-link"][data-story="s1"]');
  assert.match(await page.textContent('[data-part="story-link"][data-story="s1"]'), /Tap again/);
  await page.click('[data-part="story-link"][data-story="s1"]');
  assert.equal(await at(page), 's1-intro');

  // Browser back can't reach a result whose question is open again.
  await page.goBack();
  await page.waitForFunction(() => document.querySelector('article').dataset.screen !== 's1-intro');
  assert.equal(await page.evaluate(() => window.APP.state().checked.unitCost), undefined);
  assert.equal(await page.locator('.verdict').count(), 0);

  // A press is cancelled when the finger slides off.
  await page.reload();
  const seat = page.locator('[data-story="s1"]');
  const box = await seat.boundingBox();
  await page.mouse.move(box.x + 20, box.y + 20);
  await page.mouse.down();
  assert.ok(await seat.evaluate((el) => el.classList.contains('is-pressed')));
  await page.mouse.move(box.x + 20, box.y - 60);
  assert.ok(!(await seat.evaluate((el) => el.classList.contains('is-pressed'))));
  await page.mouse.up();
  console.log('✓ back, restart, browser back and press');
  await page.context().close();
}

async function whatIf() {
  const page = await newPage({ viewport: { width: 360, height: 640 } });
  await page.goto(url);
  await page.evaluate(() => {
    const { dispatch, state } = window.APP;
    dispatch({ type: 'start', story: 's1' });
    for (let i = 0; i < 60 && state().at !== 's1-5-market'; i++) {
      const picks = document.querySelectorAll('fieldset:not(:disabled) .choice:first-of-type input');
      picks.forEach((p) => p.click());
      if (document.querySelector('.button-main').textContent === 'Check my answer') dispatch({ type: 'check' });
      dispatch({ type: 'next' });
    }
  });
  const board = () => page.textContent('.board');
  await page.waitForTimeout(310);
  await page.click('[data-id="you"]');
  assert.match(await board(), /₹95\.00.*WEAKER/);
  await page.click('[data-id="half"]');
  assert.match(await board(), /₹90\.50.*WEAKER/);
  assert.match(await page.textContent('.crowd'), /Dollars wanted: \$105m/);
  console.log('✓ taking people out of the queue');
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
  await page.click('[data-story="s1"]');
  assert.equal(await at(page), 'home', 'UI testing holds back a start');
  await page.click('.dev-dock');
  await page.click('text=UI testing: on');
  await page.click('text=Elements: off');
  await page.click('text=Close');
  await page.click('[data-story="s1"]');
  assert.match(await page.textContent('.dev-panel'), /start-story\s+One side of the counter/);
  assert.match(await page.textContent('.dev-panel'), /background-color: --surface/);
  await page.click('.dev-panel >> text=Close');
  await page.click('.dev-dock');
  await page.click('text=Live state');
  assert.match(await page.textContent('.dev-panel'), /screen home/);
  console.log('✓ developer mode');
  await page.context().close();
}

/** Installs the game, plays offline, then ships a second build and checks when it lands. */
async function offlineAndUpdate() {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const build = () => page.evaluate(() => window.APP.build);
  await page.goto(url);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  const first = await build();
  await context.setOffline(true);
  await page.reload();
  assert.equal(await page.textContent('h1'), 'The Dollar Counter');
  await context.setOffline(false);

  await page.click('[data-story="s1"]');
  execFileSync(process.execPath, ['scripts/build.mjs', 'second-build']);
  await page.evaluate(() => window.APP.updates.check());
  await page.waitForFunction(async () => (await navigator.serviceWorker.getRegistration()).waiting);
  assert.equal(await at(page), 's1-intro', 'an update never interrupts a story');
  assert.equal(await build(), first);
  await page.waitForTimeout(310);
  await Promise.all([page.waitForEvent('load'), page.click('[data-part="back"]')]);
  await page.waitForFunction(() => window.APP?.build === 'second-build');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.curtain), undefined);
  console.log('✓ offline play, and an update that waits for the start page');
  await context.close();
}

async function oneFile() {
  const page = await newPage({ viewport: { width: 360, height: 640 } });
  const requests = [];
  page.on('request', (r) => requests.push(r.url()));
  await page.goto(new URL('the-dollar-counter.html', url).href);
  await page.click('[data-story="s2"]');
  assert.equal(await at(page), 's2-intro');
  assert.deepEqual(requests.filter((r) => !r.startsWith('data:')).length, 1, 'the one-file build asks for nothing else');
  console.log('✓ the one-file build');
  await page.context().close();
}

const first = () => 0;
const last = (n) => n - 1;
const phone = { width: 360, height: 640 };
const checks = {
  small: () => playThrough({ name: 'story 1, 360 wide, first choices', size: phone, scheme: 'light', story: 's1', pick: first }),
  night: () => playThrough({ name: 'story 1, 393 wide, last choices, night', size: { width: 393, height: 852 }, scheme: 'dark', story: 's1', pick: last }),
  sideways: () => playThrough({ name: 'story 2, on its side', size: { width: 852, height: 393 }, scheme: 'light', story: 's2', pick: last }),
  controls, whatIf, developerMode, oneFile,
};

// Run some of them by name: npm run e2e -- controls whatIf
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
