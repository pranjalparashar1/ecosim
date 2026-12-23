// The shell: holds the game, and shows who is talking, the price, the drawers, the savings and the notebook.

import { h, play, reduceMotion, s, toast } from './dom.js';
import { inr, usd } from './format.js';
import {
  COMMITS, HIGHEST, LOWEST, TRIES, amount, calendar, canMove, canOffer, canPass, goalOf, introLines, isNew, lesson, newGame, reduce, restore, shops,
} from './game.js';
import { DOLLAR_NOTE, FACE, GOAL_ICONS, ITEMS, NEWS, RUPEE_NOTE } from './pictures.js';
import { trackPresses } from './press.js';
import { line, shape, traceAll } from './sketch.js';
import { body, createStage, draw, startBreathing } from './stage.js';
import { KEYS, onStorageFail, read, write } from './storage.js';
import { CALM, DAYS, EVENTS, GOALS, NOTE, PEOPLE, REPLIES, SAYS } from './town.js';
import { startUpdates } from './updates.js';
import { BUILD, ONE_FILE, VERSION } from './version.js';

// `pace` is how long a customer's answer stays up before the next one steps up, in milliseconds.
const APP = { version: VERSION, build: BUILD, lastError: null, dev: null, pace: 1500, log: () => {} };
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

const goalIcon = h('div', { class: 'goal-icon' });
const goalBar = h('i');
const goalSum = h('b');
const daysLeft = h('span');
const gain = h('b', { class: 'gain', 'aria-hidden': 'true' });
const goal = h('div', { class: 'goal', 'data-part': 'goal' }, goalIcon, h('div', { class: 'bar' }, goalBar), daysLeft, goalSum, gain);
const news = h('section', { class: 'news', 'data-part': 'news', 'aria-live': 'polite' });
const panel = h('section', { class: 'panel', 'data-part': 'actions' });
const bookButton = iconButton({ part: 'notebook' }, 'Notebook', NOTEBOOK, openBook);
const top = h('header', { class: 'top' }, goal, bookButton, iconButton({ part: 'home' }, 'Home', HOUSE, goHome));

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
  point();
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

/** Fills the space over the scene with what someone says, or with news. A speaker's words point at them. */
function say(text, { from, name, art } = {}) {
  const key = text ? `${state.year} ${state.day} ${state.line.length} ${state.tries} ${text}` : '';
  if (news.dataset.key === key) return;
  news.dataset.key = key;
  news.replaceChildren(...(text ? [h('div', { class: from ? 'slip voice lit' : 'slip lit', 'data-from': from },
    art && icon(art, from ? 28 : 80), h('p', {}, name && h('b', {}, name), text))] : []));
  if (!text) return;
  if (from && art) news.querySelector('svg').setAttribute('viewBox', '-13 -13 26 26');
  point();
  appear(news.firstChild, from ? 8 : -12);
}

/** Aims the tail of a speech bubble at whoever is talking. */
function point() {
  const bubble = news.querySelector('.voice');
  if (!bubble) return;
  const { left, width } = bubble.getBoundingClientRect();
  bubble.style.setProperty('--tail', `${Math.min(width - 34, Math.max(20, stage.across(bubble.dataset.from) - left - 8))}px`);
}

/** What has been saved, what it is for, and how long is left. */
function drawGoal() {
  const { key, name: thing, cost } = goalOf(state);
  if (goalIcon.dataset.key !== key) goalIcon.replaceChildren(icon(GOAL_ICONS[key]));
  goalIcon.dataset.key = key;
  goalBar.style.transform = `scaleX(${Math.min(1, state.saved / cost)})`;
  goalSum.textContent = `${inr(state.saved)} of ${inr(cost)}`;
  const left = DAYS - state.day;
  daysLeft.textContent = left > 1 ? `${left} days left` : left === 1 ? 'Last day' : 'Diwali';
  goal.setAttribute('aria-label', `Saved for ${thing}`);
}

function showGain(earned) {
  if (!earned) return;
  gain.textContent = `${earned > 0 ? '+' : ''}${inr(earned)}`;
  play(gain, [{ transform: 'translateY(26px)', opacity: 0 }, { transform: 'translateY(12px)', opacity: 1, offset: 0.25 }, { transform: 'translateY(8px)', opacity: 1, offset: 0.8 }, { transform: 'none', opacity: 0 }], { duration: 1400, easing: EASE_OUT });
}

/* ---------- The counter's panel: a drawer either side of the price ---------- */

const MOST_NOTES = 24;
function drawer({ part }, note) {
  const under = h('small');
  const pile = s('svg', { class: 'pile', viewBox: '0 0 72 60', 'aria-hidden': 'true' });
  const sum = h('b');
  let shown = -1;
  return {
    el: h('div', { class: 'drawer', 'data-part': part }, pile, sum, under),
    set(count, text, more = '') {
      under.textContent = more;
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
const which = h('span');
const pass = h('button', { class: 'choice', type: 'button', 'data-part': 'pass', 'data-press': true, onclick: () => decide('pass') }, 'Say no');
const deal = h('button', { class: 'choice primary', type: 'button', 'data-part': 'offer', 'data-press': true, onclick: () => decide(amount(state) ? 'offer' : 'pass') });
const note = h('p', { class: 'note-line', 'data-part': 'note', 'aria-live': 'polite' });
const counter = h('div', { class: 'counter' }, note, rupees.el,
  h('div', { class: 'sign' }, less, h('p', {}, which, price, h('span', {}, 'for $1')), more),
  dollars.el, h('div', { class: 'answers' }, deal, pass));

function drawDrawers() {
  rupees.set(state.rupees / (NOTE * CALM), inr(state.rupees));
  dollars.set(state.dollars / NOTE, usd(state.dollars), state.dollars ? `paid ${inr(Math.round(state.paid / state.dollars))}` : '');
  // The dollar drawer first appears when there is something in it.
  dollars.el.style.visibility = state.dollars || state.taught || state.day || state.today ? '' : 'hidden';
}

function drawOffer() {
  const { wants } = state.line[0];
  const size = amount(state);
  which.textContent = wants ? 'You ask' : 'You pay';
  price.textContent = inr(state.price);
  for (const [el, end] of [[less, LOWEST], [more, HIGHEST]]) {
    el.disabled = state.price === end;
    el.style.visibility = canMove(state) ? '' : 'hidden';
  }
  deal.textContent = size ? `${wants ? 'Sell' : 'Buy'} ${usd(size)} for ${inr(size * state.price)}` : wants ? 'Sorry, no dollars left' : 'Sorry, not enough rupees';
  deal.disabled = !canOffer(state) && !canPass(state);
  pass.style.display = canPass(state) && size ? '' : 'none';
}

/** Whoever is at the counter, what they say, and what can be done about it. */
function drawCustomer() {
  const [person] = state.line;
  const { wants, who, name: called } = person;
  const lines = REPLIES[wants ? 'wants' : 'brings'];
  const words = state.reply ? [lines[state.reply], state.taught && state.tries === TRIES - 1 && REPLIES.last].filter(Boolean).join(' ')
    : PEOPLE[who].says.replace('{n}', usd(person.notes * NOTE));
  say(words, { from: 'customer', name: state.reply ? null : called, art: ITEMS[who] });
  stage.mood(state.reply ? 'sad' : 'happy');
  stage.label(`At the counter: ${words} ${state.line.length - 1} more waiting.`);
  const hint = lesson(state);
  note.textContent = hint ? `Nani: ${SAYS[hint]}` : '';
  drawOffer();
}

function drawTown() {
  const { step, year } = state;
  const bought = GOALS.slice(0, year + (step === 'done' ? 1 : 0)).map(({ key }) => key);
  stage.town({ bought, shops: shops(state), festive: ['done', 'short'].includes(step) || bought.includes('lights') });
}

/** Kabir and Meera come one at a time on the first day. After that the line can be seen. */
const inLine = () => (['morning', 'deal'].includes(state.step) ? state.line.slice(0, state.taught || state.day ? undefined : 1) : []);

/* ---------- Playing ---------- */

function setPrice(by) {
  if (answering || !commit({ type: 'price', by })) return;
  drawOffer();
}

let answering = null; // the timer while a customer's last words are up

/** Makes the offer, or says no. They answer at once, and the next customer steps up a moment later. */
function decide(type) {
  if (answering || performance.now() - shownAt < GUARD) return;
  shownAt = performance.now();
  const waiting = state.line.length;
  if (!commit({ type })) return;
  navigator.vibrate?.(10);
  if (state.line.length === waiting) { drawCustomer(); stage.shake(); return; }
  const { result, wants, price: at, cost, earned } = state.last;
  const words = REPLIES[result];
  say(words, { from: 'customer' });
  stage.label(words);
  stage.mood({ gone: 'sad', refused: 'sad', just: 'flat' }[result] ?? 'happy');
  if (at) stage.swap(wants);
  note.textContent = !at || !wants ? '' : `Paid ${inr(cost)}, sold at ${inr(at)}. ${inr(Math.abs(earned))} ${earned < 0 ? 'lost' : 'earned'}.`;
  drawDrawers();
  drawGoal();
  showGain(earned);
  counter.dataset.answering = '';
  answering = setTimeout(moveOn, APP.pace);
}

/** A tap while a customer is answering brings the next one at once. */
function moveOn() {
  clearTimeout(answering);
  answering = null;
  delete counter.dataset.answering;
  shownAt = performance.now();
  resume();
}
panel.addEventListener('click', () => { if (answering && performance.now() - shownAt > GUARD) moveOn(); });

const page = (label) => {
  panel.replaceChildren(button(label, { part: 'next', className: 'choice primary', onpick: goOn }));
  shownAt = performance.now();
  appear(panel.firstChild);
  panel.firstChild.focus({ preventScroll: true });
};

const filled = (text) => text.replace('{n}', inr(goalOf(state).cost));

/** The words and the button for each step without a customer. */
function pages() {
  const { step, beat, day } = state;
  const key = calendar(state)[day];
  const { bought, cost } = goalOf(state);
  return {
    intro: () => [filled(introLines(state)[beat]), { from: 'nani', name: 'Nani' }, beat < introLines(state).length - 1 ? 'Go on' : 'Open the counter'],
    morning: () => (key ? [EVENTS[key].line, { art: NEWS[key] }, 'Open the counter'] : [SAYS.bye, { from: 'nani', name: 'Nani' }, 'Open the counter']),
    evening: () => [state.today > 0 ? `${inr(state.today)} earned today.` : state.today < 0 ? `${inr(-state.today)} lost today.` : 'Nothing earned today.', {}, 'Next morning'],
    done: () => [bought, {}, 'Go on'],
    short: () => [`It’s Diwali. We’re ${inr(cost - state.saved)} short.`, {}, 'Try again'],
  }[step]();
}

/** Draws the game as it stands. */
function resume() {
  const { step, beat, day, year, taught } = state;
  const still = root.dataset.view !== 'play';
  goal.style.visibility = step === 'intro' && year === 0 && beat === 0 ? 'hidden' : '';
  bookButton.style.visibility = taught ? '' : 'hidden';
  stage.evening(['evening', 'done', 'short'].includes(step));
  stage.cast(step === 'intro' || !taught || (step === 'morning' && !calendar(state)[day]) ? 'nani' : 'nobody');
  drawGoal();
  drawTown();
  stage.line(inLine(), { served: Boolean(state.last?.price), still });
  if (step === 'deal') {
    if (!counter.isConnected) panel.replaceChildren(counter);
    drawDrawers();
    drawCustomer();
    deal.focus({ preventScroll: true });
  } else {
    const [words, look, label] = pages();
    say(words, look);
    stage.mood('happy');
    stage.label(words);
    page(label);
    if (['done', 'short'].includes(step)) updates?.tryApply();
  }
  fit();
}

function goOn() {
  const { step } = state;
  if (!commit({ type: step === 'intro' ? 'beat' : 'next' })) return;
  if (step === 'evening') stage.night();
  resume();
  if (step === 'morning' && !calendar(state)[state.day]) stage.cast('going');
}

/* ---------- The notebook: only what has been seen ---------- */

const personPage = ([who, side]) => h('li', {},
  s('svg', { viewBox: '-20 -82 40 84', 'aria-hidden': 'true' }, draw(body({ who, id: 3 }), 5), draw(FACE.happy, 5), s('g', { transform: 'translate(0 -69)' }, draw(ITEMS[who], 8))),
  h('p', {}, side === 'wants' ? 'wants $' : 'has $'));

function openBook() {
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
  clearTimeout(answering);
  answering = null;
  delete counter.dataset.answering;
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
  if (!by || book.open || root.dataset.view !== 'play' || state.step !== 'deal') return;
  e.preventDefault();
  setPrice(by);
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
// Every move is saved, so a reload loses nothing once the page is hidden, a year has ended,
// or the player is on the home screen.
const updates = startUpdates({
  isSafe: () => document.hidden || ['done', 'short'].includes(state.step) || root.dataset.view === 'home',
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
