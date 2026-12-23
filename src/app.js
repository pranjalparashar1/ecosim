// The shell: holds the game, tells the stage what to play, and shows the words and the buttons.

import { CHAPTERS, CHAPTER_ORDER, NOTE } from './days.js';
import { h, play, reduceMotion, s, toast } from './dom.js';
import { inr, usd } from './format.js';
import {
  COMMITS, buyCost, endCopy, face, goalOf, moods, newGame, newsOf, noteOf, orderCopy, people, rateBefore, rateOf,
  reduce, restore, roleOf, sellPay, sellSize, whisper, won,
} from './game.js';
import { CUSTOMERS, FACE, NEWS, POT } from './pictures.js';
import { trackPresses } from './press.js';
import { line, traceAll } from './sketch.js';
import { createStage, draw, startBreathing } from './stage.js';
import { KEYS, onStorageFail, read, write } from './storage.js';
import { startUpdates } from './updates.js';
import { BUILD, ONE_FILE, VERSION } from './version.js';

const APP = { version: VERSION, build: BUILD, lastError: null, dev: null, log: () => {} };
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
  APP.log(`${action.type} ${action.id ?? action.chapter ?? ''} at ${state.chapter} ${state.step} ${state.day + 1}`);
  state = next;
  write(KEYS.game, JSON.stringify(state));
  return true;
}

/* ---------- The page ---------- */

const root = document.getElementById('app');
const stage = createStage();
const potCoin = s('circle', { class: 'pot-coin', cx: 26, cy: 14, r: 5 });
const pot = s('svg', { class: 'pot', viewBox: '0 0 52 52', 'aria-hidden': 'true' }, potCoin, draw(POT));
const cash = h('b', { class: 'cash' });
const goal = h('span', { class: 'faint' });
const dollars = h('b', { class: 'dollars' });
const coming = h('span', { class: 'faint' });
const purse = h('div', { class: 'purse', 'data-part': 'purse' }, pot, h('div', {}, cash, goal), h('div', { class: 'held' }, dollars, coming));
const path = s('svg', { class: 'path', viewBox: '0 0 200 32', role: 'img', 'data-part': 'days' });
const news = h('section', { class: 'news', 'data-part': 'news', 'aria-live': 'polite' });
const acts = h('section', { class: 'acts', 'data-part': 'actions', 'aria-live': 'polite' });
const chapterList = h('nav', { class: 'chapters', 'aria-label': 'Chapters' });
const tagline = h('p', { class: 'tagline' }, 'A little game about the rupee.');
const home = h('section', { class: 'home', 'data-part': 'home-screen' },
  h('h1', { class: 'name' }, 'The Dollar Counter'),
  tagline,
  chapterList,
  h('button', { class: 'version', type: 'button', 'data-part': 'version', onclick: versionTapped }, `Version ${VERSION}`));

/** A drawn house: the way back to the home screen. */
const houseIcon = { wash: [], ink: [line([5, 14], [14, 6], [23, 14]), line([8, 12], [8, 23], [20, 23], [20, 12]), line([12, 23], [12, 17], [16, 17], [16, 23])] };

root.append(
  stage.svg,
  h('header', { class: 'top' }, purse, path,
    h('button', { class: 'go-home', type: 'button', 'data-part': 'home', 'data-press': true, 'aria-label': 'Home', onclick: goHome },
      s('svg', { viewBox: '0 0 28 28', 'aria-hidden': 'true' }, draw(houseIcon)))),
  news, acts, home);

const onItsSide = matchMedia('(max-height: 480px) and (orientation: landscape)');

/** Gives the scene whatever room the words and buttons leave. */
function fit() {
  const screen = { width: innerWidth, height: innerHeight };
  const box = { left: 0, right: innerWidth };
  if (root.dataset.view === 'home') {
    stage.fit({ ...box, top: tagline.getBoundingClientRect().bottom, bottom: chapterList.getBoundingClientRect().top }, screen);
  } else if (onItsSide.matches) {
    stage.fit({ left: 0, right: acts.offsetLeft, top: news.offsetTop, bottom: innerHeight }, screen);
  } else {
    stage.fit({ ...box, top: news.offsetTop + news.offsetHeight, bottom: acts.offsetTop }, screen);
  }
}
window.addEventListener('resize', fit);

const EASE_OUT = 'cubic-bezier(0.25, 0.6, 0.3, 1)';

/** Sets a number, and pops it if it changed. */
function tell(el, text, still) {
  if (el.textContent === text) return;
  el.textContent = text;
  if (!still) play(el, [{ transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 280, easing: EASE_OUT });
}

/** The days to the festival, as a line of small suns. The days gone by sit as high as their dollar was dear. */
function drawPath() {
  const { days } = CHAPTERS[state.chapter];
  const x = (d) => 8 + (d * 184) / (days - 1);
  const y = (rate) => Math.min(28, Math.max(4, 16 - (rate - 90) * 1.1));
  const known = [...state.rates, ...(state.step === 'play' ? [rateOf(state)] : [])].map((rate, d) => [x(d), y(rate)]);
  const trail = known.length > 1 && s('path', { class: 'ink', d: traceAll([line(...known)], 5, 0.3) });
  const suns = Array.from({ length: days }, (_, d) => {
    const today = d === state.day;
    const [cx, cy] = known[d] ?? [x(d), 16];
    return s('circle', { class: today ? 'sun-today' : d < state.day ? 'sun-gone' : 'sun-ahead', cx, cy, r: today ? 5 : 2.6 });
  });
  path.replaceChildren(...[trail, ...suns].filter(Boolean));
  path.setAttribute('aria-label', `Day ${Math.min(days, state.day + 1)} of ${days}`);
}

function drawTop(still) {
  purse.style.visibility = path.style.visibility = state.step === 'intro' ? 'hidden' : '';
  tell(cash, inr(state.rupees), still);
  goal.textContent = `of ${inr(goalOf(state))}`;
  const due = state.due.reduce((sum, d) => sum + d.dollars, 0);
  tell(dollars, usd(state.dollars), still);
  coming.textContent = due ? `+${usd(due)} soon` : 'in hand';
  drawPath();
}

/* ---------- Buttons ---------- */

const GUARD = 300; // A tap that ended a day or a step must not also end the next.
let shownAt = 0;

/** A slip of paper that moves the game on. */
function button(label, { part, onpick, className = 'choice', ...rest }) {
  return h('button', {
    class: className, type: 'button', 'data-part': part, 'data-press': true, ...rest,
    onclick: () => {
      if (performance.now() - shownAt < GUARD) return;
      shownAt = performance.now();
      onpick();
    },
  }, label);
}

const appear = (el, distance = 10) =>
  play(el, [{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE_OUT });

function showNews(text, art, small = '') {
  const said = `${text}${small}`;
  if (news.dataset.said === said) return;
  // The small line can change by itself, and then the slip stays where it is.
  if (small && news.dataset.said?.startsWith(text) && news.querySelector('.whisper')) {
    news.querySelector('.whisper').textContent = small;
  } else {
    const slip = h('div', { class: 'slip' },
      art && s('svg', { viewBox: '0 0 80 80', 'aria-hidden': 'true' }, draw(NEWS[art], 21)),
      h('div', {}, h('p', {}, text), h('p', { class: 'whisper' }, small)));
    news.replaceChildren(slip);
    appear(slip, -12);
  }
  news.dataset.said = said;
}

function showActs(...content) {
  acts.replaceChildren(...content);
  shownAt = performance.now();
  for (const el of content) appear(el);
  content.at(-1)?.focus?.({ preventScroll: true });
}

/* ---------- The shop: always open, never waiting for the drawing ---------- */

const SLOTS = 3;
const FAREWELL = 1100;
const slots = Array.from({ length: SLOTS }, () => ({ el: h('div', { class: 'slot' }), id: null }));

function trade({ part }, label) {
  const sum = h('span', { class: 'faint' });
  const el = h('button', { class: 'choice', type: 'button', 'data-part': part, 'data-press': true, onclick: () => act({ type: part }) }, label, sum);
  return { el, sum };
}
const sellWord = h('span');
const buy = trade({ part: 'buy' }, h('span', {}, `Buy ${usd(NOTE)}`));
const sell = trade({ part: 'sell' }, sellWord);
const endDay = button('End the day', { part: 'sleep', className: 'choice sleep', onpick: () => act({ type: 'sleep' }) });
const shop = h('div', { class: 'shop' },
  h('div', { class: 'slots', 'data-part': 'customers' }, slots.map(({ el }) => el)),
  h('div', { class: 'trades' }, sell.el, buy.el, endDay));

/** A customer: their face and offer, which you tap to take, and a way to ask for more. */
function customerCard(order) {
  const { id } = order;
  const faces = Object.fromEntries(Object.entries(FACE).map(([mood, picture]) => [mood, draw(picture, id)]));
  const parts = { gives: h('b'), needs: h('span'), stays: h('span', { class: 'faint' }) };
  const serve = h('button', { class: 'serve', type: 'button', 'data-part': 'customer', 'data-id': id, 'data-press': true, onclick: () => act({ type: 'serve', id }) },
    s('svg', { class: 'face', viewBox: '-14 -59 28 33', 'aria-hidden': 'true' }, draw(CUSTOMERS[id % CUSTOMERS.length], id), Object.values(faces)),
    Object.values(parts));
  const ask = h('button', { class: 'ask', type: 'button', 'data-part': 'ask', 'data-press': true, onclick: () => act({ type: 'ask', id }) });
  return { el: h('div', { class: 'card' }, serve, ask), faces, parts, serve, ask };
}

function drawCustomers(action) {
  const waiting = new Set(state.orders.map((o) => o.id));
  for (const slot of slots) {
    if (slot.id === null || waiting.has(slot.id)) continue;
    slot.id = null;
    const bye = action.type === 'serve' ? 'Thank you!' : action.type === 'ask' ? 'Walked off.' : 'Gave up waiting.';
    const note = h('p', { class: 'bye' }, bye);
    slot.el.replaceChildren(note);
    appear(note, 6);
    setTimeout(() => note.remove(), FAREWELL);
  }
  for (const order of state.orders) {
    let slot = slots.find(({ id }) => id === order.id);
    if (!slot) {
      slot = slots.find(({ id }) => id === null);
      slot.id = order.id;
      slot.card = customerCard(order);
      slot.el.replaceChildren(slot.card.el);
      appear(slot.card.el, 14);
    }
    const { faces, parts, serve, ask } = slot.card;
    const copy = orderCopy(state, order);
    const mood = face(order);
    tell(parts.gives, copy.gives);
    parts.needs.textContent = copy.needs;
    parts.stays.textContent = copy.stays;
    for (const [name, el] of Object.entries(faces)) el.style.opacity = name === mood ? 1 : 0;
    serve.classList.toggle('is-short', copy.short > 0);
    serve.setAttribute('aria-label', `${copy.serve}. ${copy.stays}. They look ${{ happy: 'happy', flat: 'unsure', sad: 'cross' }[mood]}.`);
    ask.textContent = copy.ask;
    // Asking for more waits until the first day is over: one new thing at a time.
    ask.style.visibility = state.day === 0 && !state.tries[state.chapter] ? 'hidden' : '';
  }
}

function drawShop(action = {}) {
  const role = roleOf(state);
  const { art, text } = newsOf(state);
  showNews(text, art, whisper(state));
  stage.market(people(state), rateOf(state), rateBefore(state));
  stage.feel(moods(state));
  drawCustomers(action);
  buy.sum.textContent = `−${inr(buyCost(state))}`;
  buy.el.disabled = state.rupees < buyCost(state);
  sellWord.textContent = `Sell ${usd(sellSize(state) || NOTE)}`;
  sell.sum.textContent = state.dollars ? `+${inr(sellPay(state))}` : 'none yet';
  sell.el.disabled = state.dollars === 0;
  if (action.type === 'buy' || action.type === 'sell') stage.swap(role, action.type === 'buy');
  if (action.type === 'serve') {
    stage.cheer(role);
    play(potCoin, [{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'translateY(6px)', opacity: 1 }], { duration: 420, easing: 'ease-in' });
  }
}

/** Something is missing for this customer, so the button that gets it gives a nudge. */
function nudge() {
  const { el } = roleOf(state) === 'importer' ? buy : sell;
  play(el, [{ transform: 'none' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 260 });
}

/** One move in the shop. The page answers at once and the drawing catches up. */
function act(action) {
  if (!commit(action)) {
    if (action.type === 'serve') nudge();
    return;
  }
  navigator.vibrate?.(10);
  if (action.type === 'sleep') stage.night();
  if (state.step === 'end') return resume();
  drawTop();
  drawShop(action);
}

/* ---------- The first and last pages of a chapter ---------- */

const EVERYTHING = ['lead', 'counter', 'sign', 'wanted', 'offered'];

function showIntro() {
  const { intro } = CHAPTERS[state.chapter];
  const last = state.beat === intro.length - 1;
  stage.show(last ? EVERYTHING : ['lead', 'counter'], roleOf(state));
  stage.feel({ importer: 'happy', exporter: 'happy' });
  stage.market(people(state), rateOf(state), rateBefore(state));
  showNews(intro[state.beat].line);
  showActs(button(last ? 'Open the shop' : 'Go on', { part: 'next', onpick: goOn }));
}

function showEnd() {
  const { art, won: glad, lost, next } = CHAPTERS[state.chapter];
  const met = won(state);
  const mood = met ? 'happy' : 'flat';
  stage.show(met ? [...EVERYTHING, 'other'] : EVERYTHING, roleOf(state));
  stage.feel({ importer: mood, exporter: mood });
  if (met) stage.cheer(roleOf(state));
  showNews(met ? glad : lost, met ? art : 'tea');
  const [sum, gap] = endCopy(state);
  showActs(h('p', { class: 'said' }, h('b', {}, sum), h('span', {}, gap)),
    button(met ? next : 'Try again', { part: 'next', onpick: goOn }));
  updates?.tryApply();
}

function goOn() {
  if (commit({ type: state.step === 'intro' ? 'beat' : 'next' })) resume();
}

/** Draws the game as it stands. */
function resume() {
  drawTop(true);
  stage.evening(state.step === 'end');
  if (state.step === 'intro') showIntro();
  else if (state.step === 'end') showEnd();
  else {
    stage.show(EVERYTHING, roleOf(state));
    for (const slot of slots) { slot.id = null; slot.el.replaceChildren(); }
    showActs(shop);
    drawShop();
  }
  fit();
}

/* ---------- Home ---------- */

function drawHome() {
  chapterList.replaceChildren(...CHAPTER_ORDER.map((id, i) => {
    const here = id === state.chapter;
    const note = noteOf(state, id);
    return button([
      h('span', { class: 'chapter-number' }, `${i + 1}`),
      h('span', { class: 'chapter-title' }, CHAPTERS[id].title),
      note && h('span', { class: 'chapter-note' }, note),
    ], {
      part: 'chapter', className: 'choice chapter', 'data-id': id, 'aria-current': here ? 'true' : null,
      onpick: () => openChapter(id),
    });
  }));
}

function goHome() {
  root.dataset.view = 'home';
  // The home screen shows the two people the stories are about, and nothing else.
  stage.feel({ importer: 'happy', exporter: 'happy' });
  stage.show(['lead', 'other'], 'importer');
  stage.evening(false);
  drawHome();
  shownAt = performance.now();
  fit();
  chapterList.querySelector('[aria-current]')?.focus({ preventScroll: true });
  updates?.tryApply();
}

/** Picks the chapter up where it was left, or starts it from its first line. */
function openChapter(id) {
  if (id !== state.chapter && !commit({ type: 'chapter', chapter: id })) return;
  root.dataset.view = 'play';
  resume();
}

/* ---------- Keyboard, developer mode ---------- */

window.addEventListener('keydown', (e) => {
  const arrow = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (e.key === 'Tab' || arrow) document.documentElement.dataset.kbd = '';
  if (!arrow || root.dataset.view === 'home') return;
  const buttons = [...acts.querySelectorAll('button:not(:disabled)')];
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
// Every move is saved, so a reload loses nothing once the page is hidden,
// a chapter has ended, or the player is on the home screen.
const updates = startUpdates({
  isSafe: () => document.hidden || state.step === 'end' || root.dataset.view === 'home',
  log: (text) => APP.log(text),
});
APP.updates = updates;
goHome();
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
