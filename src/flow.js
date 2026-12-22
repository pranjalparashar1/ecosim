// Moving through the game. Pure: every function takes a state and returns a new one.

import { DECISIONS, PREDICTIONS, SCREENS } from './story.js';

const RETRY = 'retry:';
const ORDER = ['s1', 's2', 'end'];
const FIRST = Object.fromEntries(ORDER.map((s) => [s, SCREENS.find((x) => x.story === s).id]));

const screenById = new Map(SCREENS.map((s) => [s.id, s]));

export const HOME = 'home';

export const newGame = () => ({
  entry: null, // the story this run started from
  at: HOME,
  picks: {}, // question key -> { part index: choice id }
  checked: {}, // question key -> true, once the answer has been committed
  decisions: {},
  essay: '',
});

/** A question is keyed by its prediction, or by "retry:<prediction>" the second time round. */
export const questionKey = (screen) => (screen.retry ? RETRY + screen.predict : screen.predict);

export const partsRight = (predict, picks = {}) =>
  PREDICTIONS[predict].parts.map((part, i) => picks[i] === part.answer);

export const wasRight = (state, key) =>
  partsRight(key.replace(RETRY, ''), state.picks[key]).every(Boolean);

/** Story predictions answered with something other than the answer, in story order. */
export function missed(state) {
  return SCREENS
    .filter((s) => s.predict && s.story !== 'end')
    .map((s) => s.predict)
    .filter((id) => state.checked[id] && !wasRight(state, id));
}

/** Choices move one place along the second time, so position is no help. */
export const shuffled = (choices) => [...choices.slice(1), choices[0]];

function retryScreen(predict) {
  const source = PREDICTIONS[predict];
  return {
    id: RETRY + predict,
    story: 'end',
    kind: 'predict',
    retry: true,
    title: 'Another look at this one',
    board: source.before,
    blocks: source.recap ? [{ type: 'p', text: source.recap }] : [],
    predict,
    next: 'Keep going',
  };
}

/** Every screen of this run, in order. */
export function sequence(state) {
  const from = SCREENS.findIndex((s) => s.id === FIRST[state.entry ?? 's1']);
  const list = SCREENS.slice(from);
  const exam = list.findIndex((s) => s.id === 'end-exam');
  list.splice(exam, 0, ...missed(state).map(retryScreen));
  return list;
}

export function screenAt(state) {
  if (state.at === HOME) return null;
  if (state.at.startsWith(RETRY)) return retryScreen(state.at.slice(RETRY.length));
  return screenById.get(state.at);
}

/** The answer is shown on the question's own screen, or held for the market screen after it. */
export const revealsHere = (screen) =>
  Boolean(screen.retry) || PREDICTIONS[screen.predict].reveal === 'here';

const allPicked = (screen, picks = {}) =>
  PREDICTIONS[screen.predict].parts.every((_, i) => picks[i] !== undefined);

/** What the main button does now: 'pick' means it waits for an answer. */
export function mainAction(state) {
  const screen = screenAt(state);
  if (!screen) return 'none';
  if (screen.predict) {
    const key = questionKey(screen);
    if (state.checked[key]) return 'next';
    if (!allPicked(screen, state.picks[key])) return 'pick';
    return revealsHere(screen) ? 'check' : 'next';
  }
  if (screen.decide) return state.decisions[screen.decide] ? 'next' : 'pick';
  if (screen.id === 'end-model') return 'home';
  return 'next';
}

/** The strip's market, or null before the market has opened. */
export function boardOf(state) {
  const screen = screenAt(state);
  if (!screen) return null;
  if (screen.predict) {
    const question = PREDICTIONS[screen.predict];
    const answered = state.checked[questionKey(screen)];
    // Off the 'next' screens the board waits for the counter, so going back never contradicts it.
    const market = answered && revealsHere(screen) && question.after ? question.after : (screen.board ?? question.before);
    return { ...market, hideMove: Boolean(question.hidesMove && !answered) };
  }
  if (!screen.board) return null;
  return { ...screen.board, hideMove: Boolean(screen.hideMoveUntil && !state.checked[screen.hideMoveUntil]) };
}

export const showsBlock = (state, block) =>
  !block.onlyIfSkipped || state.entry !== block.onlyIfSkipped;

const omit = (record, drop) =>
  Object.fromEntries(Object.entries(record).filter(([key]) => !drop(key)));

/** Starting a story clears its answers and everything after it, and keeps what came before. */
function start(state, story) {
  const cleared = ORDER.slice(ORDER.indexOf(story));
  const keys = new Set(SCREENS.filter((s) => cleared.includes(s.story)).flatMap((s) => [s.predict, s.decide]));
  const drop = (key) => key.startsWith(RETRY) || keys.has(key);
  return {
    entry: story,
    at: FIRST[story],
    picks: omit(state.picks, drop),
    checked: omit(state.checked, drop),
    decisions: omit(state.decisions, drop),
    essay: '',
  };
}

export const hasProgressIn = (state, story) => {
  const keys = SCREENS.filter((s) => s.story === story).flatMap((s) => [s.predict, s.decide]);
  return keys.some((k) => k && (state.checked[k] || state.decisions[k]));
};

/** Actions that change the game, as opposed to moving around it. */
export const COMMITS = new Set(['check', 'decide', 'start', 'essay']);

export function reduce(state, action) {
  const screen = screenAt(state);
  switch (action.type) {
    case 'start':
      return start(state, action.story);

    case 'home':
      return { ...state, at: HOME };

    case 'pick': {
      const key = questionKey(screen);
      const part = PREDICTIONS[screen.predict].parts[action.part];
      if (state.checked[key] || !part.choices.some((c) => c.id === action.choice)) return state;
      return { ...state, picks: { ...state.picks, [key]: { ...state.picks[key], [action.part]: action.choice } } };
    }

    case 'check':
      if (mainAction(state) !== 'check') return state;
      return { ...state, checked: { ...state.checked, [questionKey(screen)]: true } };

    case 'decide':
      if (!DECISIONS[screen.decide].choices.some((c) => c.id === action.choice)) return state;
      return { ...state, decisions: { ...state.decisions, [screen.decide]: action.choice } };

    case 'essay':
      return { ...state, essay: action.text };

    case 'next': {
      if (mainAction(state) !== 'next') return state;
      // Leaving a held-back question commits it, before the market can be seen.
      const settled = screen.predict
        ? { ...state, checked: { ...state.checked, [questionKey(screen)]: true } }
        : state;
      const list = sequence(settled);
      const i = list.findIndex((s) => s.id === state.at);
      return { ...settled, at: list[i + 1].id };
    }

    case 'back': {
      if (!screen) return state;
      const list = sequence(state);
      const i = list.findIndex((s) => s.id === state.at);
      return { ...state, at: i > 0 ? list[i - 1].id : HOME };
    }

    // Browser back and forward. A screen whose earlier questions are open is never shown.
    case 'goto': {
      const list = sequence(state);
      const i = state.entry ? list.findIndex((s) => s.id === action.at) : -1;
      const open = list.slice(0, i).some((s) => (s.predict && !state.checked[questionKey(s)]) || (s.decide && !state.decisions[s.decide]));
      return { ...state, at: i < 0 || open ? HOME : action.at };
    }

    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}
