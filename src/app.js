// The shell: holds the game, tells the stage what to play, and shows the words and the buttons.

import { CHAPTERS, CHAPTER_ORDER, NORMAL } from './days.js';
import { h, play, reduceMotion, s, toast } from './dom.js';
import { inr } from './format.js';
import {
  COMMITS, HIGHEST, LOWEST, clerkSays, crowdAt, moods, newGame, offerCopy, outcome, playing, reduce, restore, shows, today,
} from './game.js';
import { rateFor } from './market.js';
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
  APP.log(`${action.type} ${action.choice ?? action.chapter ?? ''} at ${state.chapter} ${state.step} ${state.day + 1}`);
  state = next;
  write(KEYS.game, JSON.stringify(state));
  return true;
}

/* ---------- The page ---------- */

const root = document.getElementById('app');
const stage = createStage();
const potCoin = s('circle', { class: 'pot-coin', cx: 26, cy: 14, r: 5 });
const pot = s('svg', { class: 'pot', viewBox: '0 0 52 52', 'aria-hidden': 'true' }, potCoin, draw(POT));
const savedText = h('span', { class: 'saved' });
const tally = s('svg', { class: 'tally', viewBox: '0 0 130 26', role: 'img' });
const purse = h('div', { class: 'purse', 'data-part': 'purse' }, pot, savedText, tally);
const title = h('h1', { class: 'title' });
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
  h('header', { class: 'top' }, purse, title,
    h('button', { class: 'go-home', type: 'button', 'data-part': 'home', 'data-press': true, 'aria-label': 'Home', onclick: goHome },
      s('svg', { viewBox: '0 0 28 28', 'aria-hidden': 'true' }, draw(houseIcon)))),
  news, acts, home);

function fit() {
  const onHome = root.dataset.view === 'home';
  stage.fit({
    width: innerWidth,
    height: innerHeight,
    top: onHome ? tagline.getBoundingClientRect().bottom : news.offsetTop + news.offsetHeight,
    bottom: onHome ? chapterList.getBoundingClientRect().top : acts.offsetTop,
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
  purse.style.visibility = state.step === 'intro' ? 'hidden' : '';
  if (endless) drawTally(state.run);
  else savedText.textContent = inr(state.saved);
}

/* ---------- Buttons ---------- */

const GUARD = 250; // A tap that ended one step must not also start the next.
let shownAt = 0;

function button(label, { part, onpick, className = 'choice', ...rest }) {
  return h('button', {
    class: className, type: 'button', 'data-part': part, 'data-press': true, ...rest,
    onclick: () => {
      if (APP.busy || performance.now() - shownAt < GUARD) return;
      navigator.vibrate?.(10);
      onpick().catch(caught);
    },
  }, label);
}

const appear = (el, distance = 10) =>
  play(el, [{ opacity: 0, transform: `translateY(${distance}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)' });

function showNews(text, art) {
  const slip = h('div', { class: 'slip' },
    art && s('svg', { viewBox: '0 0 80 80', 'aria-hidden': 'true' }, draw(NEWS[art], 21)),
    h('p', {}, text));
  news.replaceChildren(slip);
  return appear(slip, -14);
}

function showActs(...content) {
  acts.replaceChildren(...content);
  shownAt = performance.now();
  for (const el of content) appear(el);
  content.at(-1)?.focus?.({ preventScroll: true });
}

/* ---------- Each step ---------- */

function showBeat() {
  const { line: words } = CHAPTERS[state.chapter].intro[state.beat];
  showNews(words);
  showActs(button('Go on', { part: 'next', onpick: goOn }));
}

/** The clerk's words, then − and + either side of your price, and the button that offers it. */
function haggler(day) {
  let price = day.start;
  const each = h('span', { class: 'count' });
  const sum = h('span', { class: 'sum' });
  const go = button('', { part: 'offer', onpick: () => offer(price) });
  const step = ({ by, label, part }) => h('button', {
    class: 'step', type: 'button', 'data-part': part, 'data-press': true, 'aria-label': label,
    onclick: () => { price = Math.min(HIGHEST, Math.max(LOWEST, price + by)); render(); },
  }, by < 0 ? '−' : '+');
  const less = step({ by: -1, label: 'One rupee less', part: 'less' });
  const more = step({ by: 1, label: 'One rupee more', part: 'more' });
  function render() {
    const copy = offerCopy(day, price);
    each.textContent = copy.price;
    sum.textContent = copy.sum;
    go.textContent = copy.action;
    less.disabled = price === LOWEST;
    more.disabled = price === HIGHEST;
  }
  render();
  return [
    h('p', { class: 'clerk-says', 'data-part': 'clerk' }, clerkSays(day)),
    h('div', { class: 'picker' }, less, h('output', { class: 'lots', 'data-part': 'price' }, each, sum), more),
    go,
  ];
}

function showChoices(day) {
  if (day.kind === 'deal') {
    showActs(h('div', { class: 'choices' }, day.options.map((o) =>
      button(o.label, { part: 'choice', onpick: () => choose(o.id) }))));
  } else {
    showActs(...haggler(day));
  }
}

function showResult() {
  const { lines } = outcome(state);
  showActs(h('p', { class: 'said' }, h('span', {}, lines[0]), ' ', h('span', {}, lines[1])),
    button('Next day', { part: 'next', onpick: goOn }));
}

function showEnd() {
  const { line: words, next } = CHAPTERS[state.chapter].end;
  stage.evening(true);
  stage.feel({ importer: 'happy', exporter: 'happy' });
  showNews(words, 'tea');
  showActs(button(next, { part: 'next', onpick: goOn }));
  updates.tryApply();
}

/* ---------- Playing ---------- */

/** Nothing can be tapped while the scene plays. */
async function scene(run) {
  APP.busy = true;
  acts.replaceChildren();
  try {
    await run();
  } finally {
    APP.busy = false;
  }
}

/** The crowds an intro line asks for: nobody until a crowd is introduced. */
const introCrowd = (names) => ({ wanted: names.includes('wanted') ? NORMAL.wanted : 0, offered: names.includes('offered') ? NORMAL.offered : 0 });

/** The pot fills and a good call earns a hop. */
function takings(day) {
  const { good, matters } = outcome(state);
  drawTop();
  if (good && matters) stage.cheer(day.role);
  play(potCoin, [{ transform: 'translateY(-14px)', opacity: 0 }, { transform: 'translateY(-10px)', opacity: 1, offset: 0.3 }, { transform: 'translateY(6px)', opacity: 1 }], { duration: 620, easing: 'ease-in' });
}

/** One turn: your money goes over, people react to the news, and the clerk answers. */
async function offer(price) {
  const day = today(state);
  if (!commit({ type: 'offer', price })) return;
  const taken = state.step === 'result';
  await scene(async () => {
    await stage.send(day.role);
    const crowd = crowdAt(day, day.turn + 1);
    await stage.crowdTo(crowd);
    stage.feel(moods(crowd));
    await stage.answer(day.role, taken);
    if (taken) takings(day);
  });
  if (taken) showResult();
  else showChoices(today(state));
}

/** A deal day: the buyer's offer is taken or not, then the news plays out. */
async function choose(id) {
  const day = today(state);
  if (!commit({ type: 'choose', choice: id })) return;
  await scene(async () => {
    await stage.crowdTo(day.to);
    stage.feel(moods(day.to));
    await stage.swap(day.role);
    takings(day);
  });
  showResult();
}

async function goOn() {
  if (commit({ type: state.step === 'intro' ? 'beat' : 'next' })) await stepIn();
}

/** Plays the scene into the step the game is now on, then shows its words and buttons. */
async function stepIn() {
  drawTop();
  const role = playing(state);
  if (state.step === 'intro') {
    await scene(async () => {
      const names = shows(state);
      stage.evening(false);
      stage.show(names, role);
      stage.rate(rateFor(NORMAL));
      await stage.crowdTo(introCrowd(names), { sign: false });
    });
    showBeat();
  } else if (state.step === 'end') {
    await scene(() => stage.night());
    stage.show(shows(state), role);
    showEnd();
  } else {
    await scene(async () => {
      const day = today(state);
      stage.evening(false);
      stage.show(shows(state), role);
      const now = stage.crowd();
      if (now.wanted !== day.from.wanted || now.offered !== day.from.offered) {
        await Promise.all([state.day > 0 ? stage.night() : null, stage.crowdTo(day.from, { quick: true })]);
      }
      stage.open();
      stage.feel(moods(day.from));
      await showNews(day.news, day.art);
    });
    showChoices(today(state));
  }
  fit();
}

/** Draws the game where it was left, without playing anything. */
function resume() {
  drawTop();
  stage.show(shows(state), playing(state));
  stage.evening(false);
  if (state.step === 'intro') {
    stage.begin(introCrowd(shows(state)));
    stage.rate(rateFor(NORMAL));
    stage.feel(moods(NORMAL));
    return showBeat();
  }
  if (state.step === 'end') {
    stage.begin(NORMAL);
    return showEnd();
  }
  const day = today(state);
  const was = rateFor(day.from);
  const now = day.kind === 'deal' ? (state.step === 'result' ? day.to : day.from) : crowdAt(day, day.turn);
  stage.begin(now, was);
  stage.feel(moods(now));
  showNews(day.news, day.art);
  return state.step === 'choose' ? showChoices(day) : showResult();
}

/* ---------- Home ---------- */

function drawHome() {
  chapterList.replaceChildren(...CHAPTER_ORDER.map((id, i) => {
    const here = id === state.chapter;
    const begun = here && (state.step !== 'intro' || state.beat > 0);
    const { days } = CHAPTERS[id];
    let note = '';
    if (begun && state.step === 'end') note = 'The end';
    else if (begun && state.step !== 'intro') note = days ? `Day ${state.day + 1} of ${days.length}` : `Day ${state.day + 1}`;
    else if (begun) note = 'Just begun';
    else if (state.done.includes(id)) note = 'Played';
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
  if (APP.busy) return;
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
async function openChapter(id) {
  if (id !== state.chapter && !commit({ type: 'chapter', chapter: id })) return;
  root.dataset.view = 'play';
  resume();
  fit();
}

/* ---------- Keyboard, developer mode ---------- */

window.addEventListener('keydown', (e) => {
  const arrow = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (e.key === 'Tab' || arrow) document.documentElement.dataset.kbd = '';
  if (!arrow || root.dataset.view === 'home') return;
  if (acts.querySelector('.picker')) {
    acts.querySelector(arrow < 0 ? '[data-part="less"]' : '[data-part="more"]').click();
    return;
  }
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
// Every step is saved, so a reload loses nothing once the scene is still and the page is hidden,
// a chapter has ended, or the player is on the home screen.
const updates = startUpdates({
  isSafe: () => !APP.busy && (document.hidden || state.step === 'end' || root.dataset.view === 'home'),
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
