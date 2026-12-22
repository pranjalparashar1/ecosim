// The shell: holds the game, tells the stage what to play, and shows the news and the buttons.

import { CHAPTERS, CHAPTER_ORDER, NORMAL, ROLES } from './days.js';
import { h, play, reduceMotion, s, toast } from './dom.js';
import { inr, usd } from './format.js';
import { COMMITS, moods, newGame, outcome, reduce, restore, today } from './game.js';
import { NEWS, POT } from './pictures.js';
import { trackPresses } from './press.js';
import { line, traceAll } from './sketch.js';
import { createStage, draw, startBreathing } from './stage.js';
import { KEYS, onStorageFail, read, write } from './storage.js';
import { startUpdates } from './updates.js';
import { BUILD, ONE_FILE, VERSION } from './version.js';

const APP = { version: VERSION, build: BUILD, lastError: null, dev: null, busy: false, log: () => {} };
window.APP = APP;

/* ---------- Error net ---------- */

function caught(error) {
  APP.lastError = error;
  APP.log(`error: ${error?.message ?? error}`);
  toast('Something went off. Tap to reload.', { onTap: () => location.reload() });
}
window.addEventListener('error', (e) => caught(e.error ?? e.message));
window.addEventListener('unhandledrejection', (e) => caught(e.reason));
onStorageFail(() => toast('This browser won’t save your place. You can still play.'));

/* ---------- State ---------- */

let state = restore(read(KEYS.game)) ?? newGame(Date.now());
APP.state = () => state;

function commit(action) {
  if (APP.dev?.dryRun && COMMITS.has(action.type)) {
    APP.dev.blocked(action.type);
    return false;
  }
  const next = reduce(state, action);
  if (next === state) return false;
  APP.log(`${action.type} ${action.id ?? action.chapter ?? ''} at ${state.chapter} ${state.day + 1}`);
  state = next;
  write(KEYS.game, JSON.stringify(state));
  return true;
}

/* ---------- The page ---------- */

const stage = createStage();
const potCoin = s('circle', { class: 'pot-coin', cx: 26, cy: 14, r: 5 });
const pot = s('svg', { class: 'pot', viewBox: '0 0 52 52', 'aria-hidden': 'true' }, potCoin, draw(POT));
const savedText = h('span', { class: 'saved' });
const tally = s('svg', { class: 'tally', viewBox: '0 0 130 26', role: 'img' });
const purse = h('div', { class: 'purse', 'data-part': 'purse' }, pot, savedText, tally);
const title = h('h1', { class: 'title' });
const news = h('section', { class: 'news', 'data-part': 'news', 'aria-live': 'polite' });
const acts = h('section', { class: 'acts', 'data-part': 'actions', 'aria-live': 'polite' });

document.getElementById('app').append(
  stage.svg,
  h('header', { class: 'top' }, purse, title,
    h('button', { class: 'pages', type: 'button', 'data-part': 'chapters', 'data-press': true, 'aria-label': 'Chapters', onclick: openChapters },
      s('svg', { viewBox: '0 0 28 28', 'aria-hidden': 'true' }, draw({ wash: [], ink: [line([5, 8], [23, 8]), line([5, 14], [23, 14]), line([5, 20], [23, 20])] })))),
  news, acts);

function fit() {
  stage.fit({
    width: innerWidth,
    height: innerHeight,
    top: news.offsetTop + news.offsetHeight,
    bottom: acts.offsetTop,
  });
}
window.addEventListener('resize', fit);

/** Good calls in a row, as tally marks: four strokes and one across. */
function drawTally(n) {
  const marks = Array.from({ length: Math.min(n, 25) }, (_, i) => {
    const x = 6 + Math.floor(i / 5) * 25;
    return i % 5 === 4 ? line([x - 3, 19], [x + 17, 6]) : line([x + (i % 5) * 4.5, 4], [x + (i % 5) * 4.5, 22]);
  });
  tally.replaceChildren(s('path', { class: 'ink', d: traceAll(marks, 11) }));
  tally.setAttribute('aria-label', `${n} good calls in a row`);
}

function drawTop() {
  title.textContent = CHAPTERS[state.chapter].title;
  const endless = state.chapter === 'anyday';
  purse.dataset.shows = endless ? 'tally' : 'pot';
  if (endless) drawTally(state.run);
  else savedText.textContent = inr(state.saved);
}

/* ---------- News and buttons ---------- */

const GUARD = 250; // A tap that ended one step must not also start the next.
let shownAt = 0;

function button(label, { amount, part, onpick }) {
  return h('button', {
    class: 'choice', type: 'button', 'data-part': part, 'data-press': true,
    onclick: () => {
      if (APP.busy || performance.now() - shownAt < GUARD) return;
      navigator.vibrate?.(10);
      onpick().catch(caught);
    },
  }, h('span', {}, label), amount && h('span', { class: 'amount' }, amount));
}

const appear = (el, distance = 10) =>
  play(el, [{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)' });

function showNews(art, text) {
  const slip = h('div', { class: 'slip' }, s('svg', { viewBox: '0 0 80 80', 'aria-hidden': 'true' }, draw(NEWS[art], 21)), h('p', {}, text));
  news.replaceChildren(slip);
  return appear(slip, -14);
}

function showActs(...content) {
  acts.replaceChildren(...content);
  shownAt = performance.now();
  for (const el of content) appear(el);
}

const clearActs = () => acts.replaceChildren();

function showChoices(day) {
  const { options } = day;
  const amount = day.role === 'importer' ? usd(day.goldPrice) : usd(ROLES.exporter.shirts * ROLES.exporter.price);
  stage.lead(day.role, { amount: day.kind === 'deal' ? null : amount });
  showActs(h('div', { class: 'choices' }, options.map((o) =>
    button(o.label, { amount: o.amount, part: 'choice', onpick: () => choose(o.id) }))));
}

function showResult() {
  const { lines } = outcome(state);
  stage.lead(today(state).role);
  const next = button('Next day', { part: 'next', onpick: goOn });
  showActs(h('p', { class: 'said' }, h('span', {}, lines[0]), ' ', h('span', {}, lines[1])), next);
  next.focus({ preventScroll: true });
}

function showEnd() {
  const { line: words, next } = CHAPTERS[state.chapter].end;
  stage.evening(true);
  stage.lead(CHAPTERS[state.chapter].role);
  stage.feel({ importer: 'happy', exporter: 'happy' });
  showNews('tea', words);
  const go = button(next, { part: 'next', onpick: goOn });
  showActs(go);
  go.focus({ preventScroll: true });
  updates.tryApply();
}

/* ---------- Playing a day ---------- */

/** Nothing can be tapped while the scene plays. */
async function scene(run) {
  APP.busy = true;
  clearActs();
  try {
    await run();
  } finally {
    APP.busy = false;
  }
}

async function choose(id) {
  const day = today(state);
  if (!commit({ type: 'choose', id })) return;
  await scene(async () => {
    stage.lead(day.role);
    const changes = async () => {
      if (day.kind === 'time') await stage.night();
      await stage.crowdTo(day.to);
      stage.feel(moods(day.to));
    };
    if (day.kind === 'first') await stage.swap(day.role);
    else if (id === 'now') {
      await stage.swap(day.role);
      await changes();
    } else {
      await changes();
      await stage.swap(day.role);
    }
    const { good, matters } = outcome(state);
    drawTop();
    if (good && matters) stage.cheer(day.role);
    play(potCoin, [{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'translateY(-10px)', opacity: 1, offset: 0.3 }, { transform: 'translateY(6px)', opacity: 1 }], { duration: 620, easing: 'ease-in' });
  });
  showResult();
}

async function goOn() {
  if (commit({ type: 'next' })) await openDay();
}

/** Brings the scene to the start of the day, then shows its news and its buttons. */
async function openDay() {
  if (state.step === 'end') {
    await scene(() => stage.night());
    showEnd();
    return;
  }
  await scene(async () => {
    const day = today(state);
    drawTop();
    stage.evening(false);
    stage.lead(day.role);
    const now = stage.crowd();
    if (now.wanted !== day.from.wanted || now.offered !== day.from.offered) {
      await Promise.all([stage.night(), stage.crowdTo(day.from, { quick: true })]);
    }
    stage.open();
    stage.feel(moods(day.from));
    await showNews(day.art, day.news);
  });
  showChoices(today(state));
  fit();
}

/** Draws a saved game where it was left, without playing anything. */
function resume() {
  const day = state.step === 'end' ? { from: NORMAL, to: NORMAL } : today(state);
  drawTop();
  stage.begin(day.from);
  stage.feel(moods(day.from));
  if (state.step === 'end') return showEnd();
  showNews(day.art, day.news);
  if (state.step === 'choose') return showChoices(day);
  return stage.crowdTo(day.to).then(() => {
    stage.feel(moods(day.to));
    showResult();
  });
}

/* ---------- Chapters ---------- */

const dialog = h('dialog', {
  class: 'sheet', 'data-part': 'chapters-menu', 'aria-label': 'Chapters',
  onclick: (e) => e.target === dialog && dialog.close(),
});
document.body.append(dialog);

function openChapters() {
  if (APP.busy) return;
  dialog.replaceChildren(
    ...CHAPTER_ORDER.map((id) => h('button', {
      class: 'choice', type: 'button', 'data-part': 'chapter', 'data-press': true, 'data-id': id,
      'aria-current': id === state.chapter && 'true',
      onclick: () => {
        dialog.close();
        if (commit({ type: 'chapter', chapter: id })) openDay().catch(caught);
      },
    }, CHAPTERS[id].title)),
    h('button', { class: 'version', type: 'button', 'data-part': 'version', onclick: versionTapped }, `Version ${VERSION}`));
  dialog.showModal();
}

/* ---------- Keyboard, developer mode ---------- */

window.addEventListener('keydown', (e) => {
  const arrow = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (e.key === 'Tab' || arrow) document.documentElement.dataset.kbd = '';
  if (!arrow || dialog.open) return;
  const buttons = [...acts.querySelectorAll('button')];
  const i = buttons.indexOf(document.activeElement);
  buttons[i < 0 ? (arrow > 0 ? buttons.length - 1 : 0) : Math.min(buttons.length - 1, Math.max(0, i + arrow))]?.focus();
});
window.addEventListener('pointerdown', () => { delete document.documentElement.dataset.kbd; });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.setTheme());

const DEV_TAPS = 7;
let taps = [];
function versionTapped() {
  if (ONE_FILE) return;
  const now = performance.now();
  taps = [...taps.filter((t) => now - t < 2000), now];
  if (taps.length < DEV_TAPS) return;
  taps = [];
  dialog.close();
  const on = read(KEYS.dev) === null;
  write(KEYS.dev, on ? '1' : null);
  toast(on ? 'Developer tools are on' : 'Developer tools are off');
  if (on) startDev();
  else APP.dev?.stop();
}

const startDev = async () => {
  const { startDevMode } = await import('./dev-mode.js');
  APP.dev = startDevMode(APP);
};

/* ---------- Start ---------- */

trackPresses(document);
startBreathing(reduceMotion);
// Every step is saved, so a reload loses nothing once the scene is still and the page is hidden or between chapters.
const updates = startUpdates({
  isSafe: () => !APP.busy && (document.hidden || state.step === 'end'),
  log: (text) => APP.log(text),
});
APP.updates = updates;
resume();
fit();
document.fonts.ready.then(fit);

if (document.documentElement.dataset.curtain) {
  write(KEYS.curtain, null);
  const lift = () => { delete document.documentElement.dataset.curtain; };
  play(document.getElementById('curtain'), [{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease' }).then(lift, lift);
}
if (!ONE_FILE && read(KEYS.dev)) startDev();
if (!ONE_FILE && new URLSearchParams(location.search).has('debug')) {
  import('./debug.js').then(({ startDebug }) => startDebug(APP));
}
