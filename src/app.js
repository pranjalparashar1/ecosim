// The shell: holds the state, draws the screen, and connects the browser to the pure flow.

import { h, reduceMotion, toast } from './dom.js';
import { COMMITS, HOME, boardOf, hasProgressIn, mainAction, newGame, questionKey, reduce, screenAt } from './flow.js';
import { trackPresses } from './press.js';
import { KEYS, onStorageFail, read, write } from './storage.js';
import { STORIES } from './story.js';
import { startUpdates } from './updates.js';
import { boardView, homeView, mainLabel, placeName, screenView } from './views.js';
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
onStorageFail(() => toast('This browser isn’t letting the game store its settings. You can still play.'));

/* ---------- State ---------- */

let state = newGame();
let whatIf = null; // the crowd being tried out on "Take people out of the queue"
APP.state = () => state;

/** True when this action would write something into the game, not only move around it. */
const commits = (action) =>
  COMMITS.has(action.type)
  || (action.type === 'next' && Boolean(screenAt(state)?.predict) && !state.checked[questionKey(screenAt(state))]);

function dispatch(action) {
  if (APP.dev?.dryRun && commits(action)) {
    APP.dev.blocked(action.type);
    return;
  }
  const before = state;
  state = reduce(state, action);
  if (state === before) return;
  APP.log(`${action.type}${action.choice ? ` ${action.choice}` : ''} at ${before.at}`);

  if (state.at !== before.at) {
    whatIf = null;
    if (action.type !== 'goto') history.pushState({ at: state.at, depth: (history.state?.depth ?? 0) + 1 }, '');
    drawScreen(true);
  } else if (action.type === 'check') {
    drawScreen(false);
    showVerdict();
  } else {
    drawMainButton();
  }
}
APP.dispatch = dispatch;

/* ---------- Drawing ---------- */

const root = document.getElementById('app');
const mainButton = h('button', { class: 'button-main', type: 'button', 'data-part': 'main-button', 'data-press': true, onclick: pressMain });
let swallowUntil = 0;

function pressMain() {
  const action = mainAction(state);
  if (action === 'pick' || action === 'none') return;
  navigator.vibrate?.(10);
  dispatch({ type: action });
}

function drawMainButton() {
  mainButton.disabled = mainAction(state) === 'pick';
  mainButton.textContent = mainLabel(state);
}

const goBack = () => (history.state?.depth > 0 ? history.back() : dispatch({ type: 'back' }));

function headerView(screen) {
  return h('header', { class: 'top' },
    h('button', { class: 'button-icon', type: 'button', 'data-part': 'back', 'data-press': true, 'aria-label': 'Back', onclick: goBack },
      h('span', { class: 'chevron', 'aria-hidden': 'true' })),
    h('p', { class: 'place' }, placeName(screen)),
    h('button', { class: 'button-text', type: 'button', 'data-part': 'stories', 'data-press': true, onclick: openStories }, 'Stories'));
}

const boardSlot = h('div', { class: 'board-slot' });

function drawBoard() {
  const market = whatIf ? { now: whatIf.market, was: whatIf.was } : boardOf(state);
  boardSlot.replaceChildren(...(market ? [boardView(market, { decimals: whatIf?.decimals })] : []));
}

function drawScreen(moved) {
  const screen = screenAt(state);
  if (!screen) {
    root.replaceChildren(homeView(dispatch, VERSION, versionTapped));
  } else {
    drawMainButton();
    drawBoard();
    const view = screenView(state, {
      dispatch,
      picks: state.picks,
      animate: moved && !reduceMotion(),
      whatIf: whatIf?.id,
      onWhatIf: (option, was) => {
        whatIf = { ...option, was };
        drawBoard();
      },
    });
    root.replaceChildren(headerView(screen), boardSlot, view, h('footer', { class: 'bottom' }, mainButton));
  }
  if (!moved) return;

  // A tap that changed the screen must not also land on whatever is now under the finger.
  swallowUntil = performance.now() + 300;
  scrollTo(0, 0);
  const view = root.querySelector('article');
  view.querySelector('h1').focus({ preventScroll: true });
  if (!reduceMotion()) view.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'cubic-bezier(0.25, 0.6, 0.3, 1)' });
  updates.tryApply();
}

function showVerdict() {
  const verdict = root.querySelector('.verdict');
  verdict.focus({ preventScroll: true });
  mainButton.scrollIntoView({ block: 'end', behavior: reduceMotion() ? 'auto' : 'smooth' });
}

document.addEventListener('click', (e) => {
  if (performance.now() < swallowUntil && e.isTrusted) {
    e.preventDefault();
    e.stopPropagation();
  }
}, true);

/* ---------- Stories menu ---------- */

const storiesDialog = h('dialog', {
  class: 'sheet', 'data-part': 'stories-menu', 'aria-label': 'Stories',
  onclick: (e) => e.target === storiesDialog && storiesDialog.close(),
});
document.body.append(storiesDialog);

function storyButton(id) {
  const here = screenAt(state)?.story === id;
  const label = `${here ? 'Restart' : 'Go to'} ${STORIES[id].name.toLowerCase()}`;
  // Starting a story clears its answers and those after it, so ask once more if there are any.
  const cleared = id === 's1' ? ['s1', 's2', 'end'] : ['s2', 'end'];
  let armed = !cleared.some((s) => hasProgressIn(state, s));
  const text = h('span', { class: 'choice-label' }, label);
  return h('button', {
    class: 'button-quiet', type: 'button', 'data-part': 'story-link', 'data-press': true, 'data-story': id,
    onclick: () => {
      if (!armed) {
        armed = true;
        text.textContent = 'Tap again to clear those answers';
        return;
      }
      storiesDialog.close();
      dispatch({ type: 'start', story: id });
    },
  }, text, h('span', { class: 'choice-detail' }, STORIES[id].role));
}

function openStories() {
  storiesDialog.replaceChildren(
    h('h2', {}, 'Stories'),
    storyButton('s1'),
    storyButton('s2'),
    h('button', { class: 'button-text', type: 'button', 'data-part': 'close-stories', 'data-press': true, onclick: () => storiesDialog.close() }, 'Keep playing'));
  storiesDialog.showModal();
}

/* ---------- Browser back and forward ---------- */

history.replaceState({ at: HOME, depth: 0 }, '');
window.addEventListener('popstate', (e) => {
  storiesDialog.close();
  dispatch({ type: 'goto', at: e.state?.at ?? HOME });
});

/* ---------- Theme, keyboard, developer mode ---------- */

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.setTheme());

window.addEventListener('keydown', (e) => { if (e.key === 'Tab') document.documentElement.dataset.kbd = ''; });
window.addEventListener('pointerdown', () => { delete document.documentElement.dataset.kbd; });

const DEV_TAPS = 7;
let taps = [];
function versionTapped() {
  const now = performance.now();
  taps = [...taps.filter((t) => now - t < 2000), now];
  const left = DEV_TAPS - taps.length;
  if (ONE_FILE) return;
  if (left > 0 && left <= 3) toast(`${left} more for developer tools`, { ms: 1500 });
  if (left > 0) return;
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
const updates = startUpdates({ isSafe: () => state.at === HOME, log: (line) => APP.log(line) });
APP.updates = updates;
drawScreen(false);

if (document.documentElement.dataset.curtain) {
  write(KEYS.curtain, null);
  const curtain = document.getElementById('curtain');
  const lift = () => { delete document.documentElement.dataset.curtain; };
  if (reduceMotion()) lift();
  else curtain.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'ease' }).finished.then(lift, lift);
}
if (!ONE_FILE && read(KEYS.dev)) startDev();
if (!ONE_FILE && new URLSearchParams(location.search).has('debug')) {
  import('./debug.js').then(({ startDebug }) => startDebug(APP));
}
