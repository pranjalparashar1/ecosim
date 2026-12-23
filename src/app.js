// The shell: holds the game, moves the line along, and shows the sign, the drawers and the notebook.

import { h, play, reduceMotion, s, toast } from './dom.js';
import { inr, usd } from './format.js';
import {
  COMMITS, FLAME, HIGHEST, LOWEST, calendar, canMove, face, isNew, newGame, reduce, restore, shops,
} from './game.js';
import { DOLLAR_NOTE, FACE, ITEMS, NEWS, RUPEE_NOTE } from './pictures.js';
import { trackPresses } from './press.js';
import { line, shape, traceAll } from './sketch.js';
import { body, createStage, draw, startBreathing } from './stage.js';
import { KEYS, onStorageFail, read, write } from './storage.js';
import { CALM, DAYS, EVENTS, NOTE, PEOPLE, STORY } from './town.js';
import { startUpdates } from './updates.js';
import { BUILD, ONE_FILE, VERSION } from './version.js';

// `pace` is how long one person takes at the counter, in milliseconds.
const APP = { version: VERSION, build: BUILD, lastError: null, dev: null, pace: 650, log: () => {} };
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
  APP.log(`${action.type} ${action.by ?? ''} at year ${state.year + 1} day ${state.day + 1}`);
  state = next;
  write(KEYS.game, JSON.stringify(state));
  return true;
}

/* ---------- The page ---------- */

const root = document.getElementById('app');
const stage = createStage();
const icon = (picture, size = 28) => s('svg', { viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true' }, draw(picture));
const HOUSE = { wash: [], ink: [line([5, 14], [14, 6], [23, 14]), line([8, 12], [8, 23], [20, 23], [20, 12]), line([12, 23], [12, 17], [16, 17], [16, 23])] };
const NOTEBOOK = { wash: [], ink: [shape([7, 5], [22, 5], [22, 23], [7, 23]), line([11, 5], [11, 23]), line([14, 10], [19, 10]), line([14, 14], [19, 14])] };
const CROSS = { wash: [], ink: [line([7, 7], [21, 21]), line([21, 7], [7, 21])] };

const iconButton = ({ part }, label, picture, onclick) => h('button', { class: 'icon', type: 'button', 'data-part': part, 'data-press': true, 'aria-label': label, onclick }, icon(picture));

const days = s('svg', { class: 'days', viewBox: '0 0 200 32', role: 'img', 'data-part': 'days' });
const news = h('section', { class: 'news', 'data-part': 'news', 'aria-live': 'polite' });
const panel = h('section', { class: 'panel', 'data-part': 'actions' });
const bookButton = iconButton({ part: 'notebook' }, 'Notebook', NOTEBOOK, openBook);
const top = h('header', { class: 'top' }, days, bookButton, iconButton({ part: 'home' }, 'Home', HOUSE, goHome));

const name = h('h1', { class: 'name' }, 'The Dollar Counter');
const homeActions = h('div', { class: 'home-actions' });
const home = h('section', { class: 'home', 'data-part': 'home-screen' }, name, homeActions,
  h('button', { class: 'version', type: 'button', 'data-part': 'version', onclick: versionTapped }, `Version ${VERSION}`));
const book = h('dialog', { class: 'book', 'data-part': 'book', 'aria-label': 'Notebook' });

root.append(stage.svg, top, news, panel, home);
document.body.append(book);

const onItsSide = matchMedia('(max-height: 480px) and (orientation: landscape)');

/** Gives the scene whatever room the words and buttons leave. */
function fit() {
  const screen = { width: innerWidth, height: innerHeight };
  const box = { left: 0, right: innerWidth };
  if (root.dataset.view === 'home') {
    stage.fit(onItsSide.matches ? { left: 0, right: homeActions.getBoundingClientRect().left, top: 0, bottom: innerHeight }
      : { ...box, top: name.getBoundingClientRect().bottom, bottom: homeActions.getBoundingClientRect().top - 12 }, screen);
  } else if (onItsSide.matches) {
    stage.fit({ left: 0, right: panel.offsetLeft, top: top.offsetHeight, bottom: innerHeight }, screen);
  } else {
    stage.fit({ ...box, top: news.offsetTop + news.offsetHeight, bottom: panel.offsetTop - 8 }, screen);
  }
}
window.addEventListener('resize', fit);

/* ---------- Pieces ---------- */

const EASE_OUT = 'cubic-bezier(0.25, 0.6, 0.3, 1)';
const GUARD = 300; // A tap that ended a step must not also end the next.
let shownAt = 0;

/** A slip of paper that moves the game on. */
function button(label, { part, onpick, className = 'choice' }) {
  return h('button', {
    class: className, type: 'button', 'data-part': part, 'data-press': true,
    onclick: () => {
      if (performance.now() - shownAt < GUARD) return;
      shownAt = performance.now();
      onpick();
    },
  }, label);
}

const appear = (el, distance = 10) =>
  play(el, [{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE_OUT });

function showNews(text, art) {
  const key = text ? `${state.year} ${state.day} ${text}` : '';
  if (news.dataset.key === key) return;
  news.dataset.key = key;
  news.replaceChildren(...(text ? [h('div', { class: 'slip' }, art && icon(NEWS[art], 80), h('p', {}, text))] : []));
  if (text) appear(news.firstChild, -12);
}

/** The days to Diwali as a line of small suns. The days gone by sit as high as the price they closed on. */
function drawDays() {
  const x = (d) => 8 + (d * 184) / (DAYS - 1);
  const y = (price) => Math.min(29, Math.max(3, 16 - (price - CALM) * 0.7));
  const known = [...state.prices, ...(state.step === 'day' ? [state.price] : [])].map((price, d) => [x(d), y(price)]);
  const suns = Array.from({ length: DAYS }, (_, d) => {
    const [cx, cy] = known[d] ?? [x(d), 16];
    return s('circle', { class: d === state.day ? 'sun-today' : d < state.day ? 'sun-gone' : 'sun-ahead', cx, cy, r: d === state.day ? 5 : 2.6 });
  });
  days.replaceChildren(...(known.length > 1 ? [s('path', { class: 'ink', d: traceAll([line(...known)], 5, 0.3) })] : []), ...suns);
  days.setAttribute('aria-label', `Day ${Math.min(DAYS, state.day + 1)} of ${DAYS}`);
}

/* ---------- The counter's panel: a drawer either side of the sign ---------- */

const MOST_NOTES = 24;
function drawer({ part }, note) {
  const pile = s('svg', { class: 'pile', viewBox: '0 0 72 60', 'aria-hidden': 'true' });
  const sum = h('b');
  let shown = -1;
  return {
    el: h('div', { class: 'drawer', 'data-part': part }, pile, sum),
    set(count, text) {
      const n = Math.min(MOST_NOTES, Math.ceil(count));
      if (n !== shown) {
        shown = n;
        pile.replaceChildren(...Array.from({ length: n }, (_, i) => {
          const el = draw(note, 3 + (i % 5));
          el.setAttribute('transform', `translate(${n > 12 ? 18 + Math.floor(i / 12) * 34 : 36} ${51 - (i % 12) * 3.8})`);
          return el;
        }));
      }
      if (sum.textContent === text) return;
      sum.textContent = text;
      play(sum, [{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 240, easing: EASE_OUT });
    },
  };
}
const rupees = drawer({ part: 'rupees' }, RUPEE_NOTE);
const dollars = drawer({ part: 'dollars' }, DOLLAR_NOTE);

const HOLD = { wait: 380, every: 90 };
/** − or +. Holding it down keeps it going. */
function nudger({ part }, by, label, sign) {
  let timer;
  let held = false;
  const stop = () => clearTimeout(timer);
  const again = () => { held = true; setPrice(by); timer = setTimeout(again, HOLD.every); };
  return h('button', {
    class: 'nudge', type: 'button', 'data-part': part, 'data-press': true, 'aria-label': label,
    onpointerdown: () => { held = false; stop(); timer = setTimeout(again, HOLD.wait); },
    onpointerup: stop, onpointerleave: stop, onpointercancel: stop,
    onclick: () => { if (!held) setPrice(by); held = false; },
  }, sign);
}
const price = h('output', { class: 'price', 'data-part': 'price' });
const less = nudger({ part: 'less' }, -1, 'One rupee less', '−');
const more = nudger({ part: 'more' }, 1, 'One rupee more', '+');
const shutter = h('button', { class: 'choice primary', type: 'button', 'data-part': 'shutter', 'data-press': true, onclick: () => setOpen(!state.open) });
const counter = h('div', { class: 'counter' }, rupees.el,
  h('div', { class: 'sign' }, less, h('p', {}, h('span', {}, '$1'), price), more),
  dollars.el, shutter);

function drawCounter() {
  price.textContent = inr(state.price);
  less.disabled = state.price === LOWEST || !canMove(state);
  more.disabled = state.price === HIGHEST || !canMove(state);
  rupees.set(state.rupees / (NOTE * CALM), inr(state.rupees));
  dollars.set(state.dollars / NOTE, usd(state.dollars));
  shutter.textContent = state.open ? 'Pause' : 'Open';
}

function drawTown() {
  const { flame } = state;
  stage.town({ lamp: flame / FLAME, worth: Math.min(1.45, Math.max(0.45, 1 - (state.price - CALM) * 0.028)), shops: shops(state), festive: state.step === 'diwali' });
}

function drawLine(still) {
  const moods = new Map(state.line.map((p) => [p.id, face(p, state.price)]));
  stage.line(state.line, { last: state.last, still });
  // Someone on their way out keeps the face they left with.
  stage.faces((id) => moods.get(id));
  const count = (mood) => [...moods.values()].filter((m) => m === mood).length;
  stage.label(`${state.line.length} in line: ${count('happy')} smiling, ${count('flat')} unsure, ${count('sad')} frowning. The lamp is ${['out', 'low', 'steady', 'bright'][Math.ceil((state.flame / FLAME) * 3)]}.`);
}

/* ---------- Playing ---------- */

function setPrice(by) {
  if (!commit({ type: 'price', by })) return;
  drawCounter();
  drawTown();
  drawDays();
  drawLine();
}

let timer;
/** Opens or pauses the counter. While it is open people step up by themselves, and the price can still move. */
function setOpen(open) {
  if (!commit({ type: open ? 'open' : 'close' })) return;
  navigator.vibrate?.(10);
  drawCounter();
  schedule();
}

function schedule() {
  clearTimeout(timer);
  if (root.dataset.view !== 'play' || state.step !== 'day') return;
  if (state.open && state.line.length) timer = setTimeout(stepUp, APP.pace);
  else if (!state.line.length) timer = setTimeout(nightfall, APP.pace);
}

function stepUp() {
  if (!commit({ type: 'step' })) return;
  const { last } = state;
  if (last.result === 'served') stage.swap(last.wants);
  drawLine();
  if (state.step === 'out') { timer = setTimeout(resume, APP.pace * 1.5); drawTown(); return; }
  drawCounter();
  drawTown();
  schedule();
}

function nightfall() {
  if (!commit({ type: 'night' })) return;
  stage.night();
  if (state.step === 'diwali') { resume(); return; }
  showNews(...headline());
  drawDays();
  drawCounter();
  drawTown();
  drawLine();
}

function headline() {
  const key = calendar(state)[state.day];
  return key ? [EVENTS[key].line, key] : [];
}

const page = (label) => {
  panel.replaceChildren(button(label, { part: 'next', className: 'choice primary', onpick: goOn }));
  shownAt = performance.now();
  appear(panel.firstChild);
  panel.firstChild.focus({ preventScroll: true });
};

/** Draws the game as it stands. */
function resume() {
  clearTimeout(timer);
  const { step, beat } = state;
  for (const el of [days, bookButton]) el.style.visibility = step === 'intro' ? 'hidden' : '';
  stage.evening(step === 'diwali' || step === 'out');
  stage.cast(step === 'intro' ? ['nani', 'going'][beat] : step === 'diwali' ? 'hosts' : 'nobody');
  drawDays();
  drawTown();
  stage.line(step === 'day' ? state.line : [], { still: root.dataset.view !== 'play' });
  if (step === 'day') {
    showNews(...headline());
    if (!counter.isConnected) panel.replaceChildren(counter);
    drawCounter();
    drawLine();
    schedule();
  } else {
    showNews({ intro: STORY.intro[beat], diwali: STORY.diwali, out: STORY.out }[step]);
    page({ intro: 'Go on', diwali: 'Another year', out: 'Try again' }[step]);
    if (step !== 'intro') updates?.tryApply();
  }
  fit();
}

function goOn() {
  if (commit({ type: state.step === 'intro' ? 'beat' : 'next' })) resume();
}

/* ---------- The notebook: only what has been seen ---------- */

const noteIcon = (picture) => s('svg', { class: 'note-icon', viewBox: '-17 -10 34 20', 'aria-hidden': 'true' }, draw(picture, 3));

function personPage([who, side]) {
  const [gave, got] = side === 'wants' ? [RUPEE_NOTE, DOLLAR_NOTE] : [DOLLAR_NOTE, RUPEE_NOTE];
  const arrow = { wash: [], ink: [line([4, 14], [23, 14]), line([17, 8], [23, 14], [17, 20])] };
  return h('li', { 'aria-label': side === 'wants' ? 'Gave rupees and took dollars' : 'Gave dollars and took rupees' },
    s('svg', { viewBox: '-20 -82 40 84', 'aria-hidden': 'true' }, draw(body({ who, id: 3 }), 5), draw(FACE.happy, 5), ITEMS[who] && s('g', { transform: 'translate(0 -69)' }, draw(ITEMS[who], 8))),
    h('div', { class: 'swap' }, noteIcon(gave), icon(arrow), noteIcon(got)));
}

function openBook() {
  if (state.open) setOpen(false);
  const people = Object.entries(state.book.people);
  const seen = Object.entries(state.book.news);
  const missing = Object.keys(PEOPLE).length - people.length;
  book.replaceChildren(
    h('header', {}, h('h2', {}, 'Notebook'), iconButton({ part: 'close-book' }, 'Close', CROSS, () => book.close())),
    h('ul', { class: 'met' }, people.map(personPage),
      Array.from({ length: missing }, () => h('li', { class: 'unmet', 'aria-label': 'Not met yet' }, '?'))),
    seen.length > 0 && h('ul', { class: 'happened' }, seen.map(([key, { from, to }]) =>
      h('li', {}, icon(NEWS[key], 80), h('p', {}, EVENTS[key].line), h('p', { class: 'moved' }, `${inr(from)} to ${inr(to)}`)))) || '');
  book.showModal();
  book.scrollTop = 0;
}
book.addEventListener('click', (e) => { if (e.target === book) book.close(); });

/* ---------- Home ---------- */

let sure = false;
let doubt;
/** Starting over loses the notebook too, so it takes a second tap. */
function drawHome(asking = false) {
  sure = asking;
  clearTimeout(doubt);
  if (asking) doubt = setTimeout(drawHome, 5000);
  const fresh = isNew(state);
  homeActions.replaceChildren(...[
    state.best > 0 && h('p', { class: 'best' }, `Best: ${state.best} Diwali${state.best === 1 ? '' : 's'}`),
    button(fresh ? 'Start' : 'Carry on', { part: 'play', className: 'choice primary', onpick: enter }),
    !fresh && button(asking ? 'Lose everything and start again?' : 'New game', { part: 'new-game', onpick: startOver }),
  ].filter(Boolean));
}

function startOver() {
  if (!sure) { drawHome(true); homeActions.querySelector('[data-part="new-game"]').focus({ preventScroll: true }); return; }
  if (commit({ type: 'new' })) enter();
}

function enter() {
  clearTimeout(doubt);
  root.dataset.view = 'play';
  resume();
}

function goHome() {
  clearTimeout(timer);
  commit({ type: 'close' });
  root.dataset.view = 'home';
  stage.evening(false);
  stage.line([]);
  stage.cast('hosts');
  drawTown();
  drawHome();
  shownAt = performance.now();
  fit();
  homeActions.querySelector('[data-part="play"]').focus({ preventScroll: true });
  updates?.tryApply();
}

/* ---------- Keyboard, developer mode ---------- */

window.addEventListener('keydown', (e) => {
  const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
  if (e.key === 'Tab' || by) document.documentElement.dataset.kbd = '';
  if (!by || book.open || root.dataset.view !== 'play' || state.step !== 'day') return;
  e.preventDefault();
  setPrice(by);
});
window.addEventListener('pointerdown', () => { delete document.documentElement.dataset.kbd; });
document.addEventListener('visibilitychange', () => { if (document.hidden && state.open) setOpen(false); });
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
// Every move is saved, so a reload loses nothing once the page is hidden, a year has ended,
// or the player is on the home screen.
const updates = startUpdates({
  isSafe: () => document.hidden || ['diwali', 'out'].includes(state.step) || root.dataset.view === 'home',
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
