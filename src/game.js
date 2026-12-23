// Playing the game. Pure: every function takes a state and returns a new one or an answer.

import { CHAPTERS, CHAPTER_ORDER, EVENTS, NOTE, PERSON, ROLES, RUMOUR_TRUE, SHIPPING, SPREAD } from './days.js';
import { inr, usd } from './format.js';
import { rateFor } from './market.js';
import { random } from './sketch.js';

const NOBODY = { wanted: 6, offered: 6 }; // people on each side when there is no news
const FEWEST = 1;
const FADE = 2; // people your own trades drew who go home each night
const COUNTER = 3; // customers who can wait at once
const SIZES = [1, 2, 1, 3, 2]; // hundreds of dollars a customer deals in, day by day
const DEAR = 4; // rupees over a normal dollar at which more buyers come to Kabir

/** A chapter from its first line. `kept` carries what outlasts it: best results and tries. */
function begin(chapter, seed, kept = {}, round = 0) {
  const { best = {}, tries = {} } = kept;
  const state = {
    chapter,
    round, // festivals passed on "Any day"
    seed: seed >>> 0,
    step: 'intro', // intro, play, end
    beat: 0,
    day: 0,
    rupees: 0,
    dollars: 0,
    push: 0, // people your own trades drew: buying brings buyers, selling brings sellers
    orders: [], // customers waiting: { id, dollars, rupees, left, asks, limit }
    due: [], // dollars on their way to Kabir: { dollars, days }
    rates: [], // the rate each day closed at
    best,
    tries, // how many times each chapter has been played to its end
  };
  const { rupees } = ROLES[roleOf(state)];
  return { ...state, rupees, orders: arrivals({ ...state, rupees }) };
}

export const newGame = (seed) => begin('meera', seed);

/** Whose shop it is. "Any day" swaps the two each festival. */
export const roleOf = ({ chapter, round }) => CHAPTERS[chapter].role ?? (round % 2 ? 'exporter' : 'importer');

export const goalOf = ({ chapter, round }) => CHAPTERS[chapter].goal + round * (CHAPTERS[chapter].raise ?? 0);

/** A dice stream for one purpose on one day, the same each time it is asked for. */
const dice = ({ seed, round }, day, purpose) => {
  const next = random(seed + round * 104729 + day * 7919 + purpose * 15485863);
  next();
  return next;
};
const pick = (items, next) => items[Math.floor(next() * items.length)];

/* ---------- News and rumours ---------- */

/** The news and the rumour for every day of the chapter. A rumour is about the next day. */
export function calendar(state) {
  const { days, news, rumours } = CHAPTERS[state.chapter];
  if (news && !state.tries[state.chapter]) return { news, rumours };
  const next = dice(state, 0, 1);
  const deck = Object.keys(EVENTS);
  for (let i = deck.length - 1; i > 0; i--) {
    const k = Math.floor(next() * (i + 1));
    [deck[i], deck[k]] = [deck[k], deck[i]];
  }
  const dealt = Array.from({ length: days }, (_, d) => (d > 0 && next() < 0.6 ? deck.pop() : null));
  const talk = dealt.map((_, d) => {
    const coming = dealt[d + 1];
    if (d === days - 1 || next() < 0.3) return null;
    if (coming) return next() < RUMOUR_TRUE ? coming : pick(deck, next);
    return next() < 1 - RUMOUR_TRUE ? pick(deck, next) : null;
  });
  return { news: dealt, rumours: talk };
}

/* ---------- The market ---------- */

/** The people at the counter: the usual ones, those the news brought, and those you drew yourself. */
export function people(state) {
  const { news } = calendar(state);
  const count = (side) => news.reduce((sum, key, d) => sum + (key ? (EVENTS[key][side] ?? 0) * (SPREAD[state.day - d] ?? 0) : 0), 0);
  return {
    wanted: Math.max(FEWEST, Math.round(NOBODY.wanted + count('wanted')) + Math.max(0, state.push)),
    offered: Math.max(FEWEST, Math.round(NOBODY.offered + count('offered')) + Math.max(0, -state.push)),
  };
}

export const crowdOf = (state) => {
  const { wanted, offered } = people(state);
  return { wanted: wanted * PERSON, offered: offered * PERSON };
};

/** What the counter charges for $1. It pays ₹1 less, so buying and selling straight back changes nothing. */
export const rateOf = (state) => rateFor(crowdOf(state));
/** The rate the day before, to say which way the rupee moved. */
export const rateBefore = (state) => state.rates.at(-1) ?? rateFor({ wanted: 0, offered: 0 });
export const buyCost = (state) => NOTE * rateOf(state);
export const sellSize = (state) => Math.min(NOTE, state.dollars);
export const sellPay = (state) => sellSize(state) * (rateOf(state) - 1);

/* ---------- Customers ---------- */

function arrivals(state) {
  const { days } = CHAPTERS[state.chapter];
  const room = COUNTER - state.orders.length;
  if (state.day >= days || room <= 0) return [];
  const next = dice(state, state.day, 2);
  const buys = roleOf(state) === 'importer';
  const active = new Set(calendar(state).news.filter((key, d) => key && SPREAD[state.day - d] > 0));
  let coming = state.day % 3 === 2 ? 2 : 1;
  if (!buys && rateOf(state) >= rateFor({ wanted: 0, offered: 0 }) + DEAR) coming += 1;
  if (!buys && active.has('recession')) coming -= 1;
  return Array.from({ length: Math.max(0, Math.min(room, coming)) }, (_, i) => {
    const notes = SIZES[(state.day + i * 2) % SIZES.length];
    const each = buys ? 95 + Math.floor(next() * 10) : 74 + Math.floor(next() * 9);
    const limit = [0.8, 0.5, 0.2].filter(((roll) => (p) => roll < p)(next())).length;
    return {
      id: state.day * 10 + i,
      dollars: notes * (!buys && active.has('tariff') ? 80 : NOTE),
      rupees: notes * NOTE * each,
      left: pick([2, 3, 4, 5], next),
      asks: 0,
      limit, // how many times they can be asked for more before they walk off
    };
  });
}

/** What a customer adds when asked for more: rupees for Meera's gold, dollars for Kabir's shirts. */
export function asked(state, order) {
  const notes = Math.max(1, Math.round(order.dollars / NOTE));
  const each = ROLES[roleOf(state)].ask;
  return roleOf(state) === 'importer'
    ? { ...order, rupees: order.rupees + notes * NOTE * each, asks: order.asks + 1 }
    : { ...order, dollars: order.dollars + notes * each, asks: order.asks + 1 };
}

/** What is missing to serve a customer: dollars for Meera, rupees for Kabir. 0 when nothing is. */
export const missing = (state, order) => Math.max(0, roleOf(state) === 'importer'
  ? order.dollars - state.dollars
  : order.rupees - state.rupees);

/** What a customer's face gives away. A smile can always be asked for more, and a frown never can.
    A straight face may have one more in it, or none: some people hide it well. */
export function face({ limit, asks, rupees }) {
  const patience = limit - asks;
  if (patience >= 2) return 'happy';
  const hides = (rupees / NOTE) % 2 === 0;
  return patience === 1 || hides ? 'flat' : 'sad';
}

/** How each lead feels about the sign: Meera likes a cheap dollar, Kabir a dear one. */
export function moods(state) {
  const over = rateOf(state) - rateFor({ wanted: 0, offered: 0 });
  const [low, high] = [['happy', 'sad'], ['sad', 'happy']].map(([below, above]) => (over > 0 ? above : over < 0 ? below : 'flat'));
  return { importer: low, exporter: high };
}

/** Everything you own in rupees, with your dollars at today's rate. */
export const worth = (state) => state.rupees
  + (state.dollars + state.due.reduce((sum, d) => sum + d.dollars, 0)) * (rateOf(state) - 1);

export const won = (state) => state.rupees >= goalOf(state);

/* ---------- Words ---------- */

/** A customer's card. For gold it gives the price per dollar, to hold up against the sign. */
export function orderCopy(state, order) {
  const short = missing(state, order);
  const buys = roleOf(state) === 'importer';
  const more = asked(state, order);
  const gain = buys ? more.rupees - order.rupees : more.dollars - order.dollars;
  return {
    gives: buys ? inr(order.rupees) : usd(order.dollars),
    needs: buys ? `${usd(order.dollars)} at ${inr(order.rupees / order.dollars)}` : `Costs ${inr(order.rupees)}`,
    stays: order.left === 1 ? 'Leaves tonight' : `Waits ${order.left} days`,
    short,
    ask: `Ask +${buys ? inr(gain) : usd(gain)}`,
    serve: buys ? `Sell gold for ${inr(order.rupees)}` : `Make shirts for ${usd(order.dollars)}`,
  };
}

/** The day's news, or a quiet day. */
export function newsOf(state) {
  const key = calendar(state).news[state.day];
  return key ? { art: EVENTS[key].art, text: EVENTS[key].news } : { art: 'tea', text: 'A quiet day.' };
}

/** The small line under the news: a nudge the first time round, or else what people whisper about tomorrow. */
export function whisper(state) {
  const nudge = !state.tries[state.chapter] && coach(state);
  if (nudge) return nudge;
  const key = calendar(state).rumours[state.day];
  if (key) return `They whisper of ${EVENTS[key].rumour}.`;
  return state.day === CHAPTERS[state.chapter].days - 1 ? 'The last day before the festival.' : '';
}

function coach(state) {
  const served = state.orders.length === 0;
  if (state.chapter === 'meera') {
    if (state.day === 0 && served) return 'Now end the day.';
    if (state.day === 0) return state.dollars ? 'Now tap your customer.' : 'They want gold. Buy $100 for it.';
    if (state.day === 1) return 'Dollars will cost more. Stock up?';
    if (state.day === 3) return 'A smile may pay more. Ask.';
  }
  if (state.chapter === 'kabir') {
    if (state.day === 0) return served ? 'Dollars come in two days. End the day.' : 'An order! Tap it to make shirts.';
    if (state.day === 1) return 'Dollars will be worth more soon.';
    if (state.day === 2 && state.dollars) return 'Your dollars came. Sell now, or hold?';
  }
  return '';
}

/** What a chapter's card on the home screen says about it. */
export function noteOf(state, chapter) {
  const { days, goal } = CHAPTERS[chapter];
  if (state.chapter === chapter && state.step === 'play') return `Day ${state.day + 1} of ${days}`;
  const best = state.best[chapter];
  if (!best) return '';
  if (chapter === 'anyday') return `Best: ${best} festival${best === 1 ? '' : 's'}`;
  return `${best >= goal ? 'Goal met' : 'Best'}: ${inr(best)}`;
}

/** How a chapter closed, in two lines. */
export function endCopy(state) {
  const gap = goalOf(state) - state.rupees;
  return [`You ended with ${inr(state.rupees)}.`, gap > 0 ? `${inr(gap)} more would have done it.` : `The goal was ${inr(goalOf(state))}.`];
}

/* ---------- Moves ---------- */

/** Actions that change the game. Developer mode can hold these back. */
export const COMMITS = new Set(['beat', 'buy', 'sell', 'serve', 'ask', 'sleep', 'next', 'chapter']);

function sleep(state) {
  const { days } = CHAPTERS[state.chapter];
  const due = state.due.map((d) => ({ ...d, days: d.days - 1 }));
  const landed = due.filter((d) => d.days <= 0).reduce((sum, d) => sum + d.dollars, 0);
  const next = {
    ...state,
    day: state.day + 1,
    rates: [...state.rates, rateOf(state)],
    dollars: state.dollars + landed,
    due: due.filter((d) => d.days > 0),
    push: state.push > 0 ? Math.max(0, state.push - FADE) : Math.min(0, state.push + FADE),
    orders: state.orders.map((o) => ({ ...o, left: o.left - 1 })).filter((o) => o.left > 0),
  };
  if (next.day < days) return { ...next, orders: [...next.orders, ...arrivals(next)] };
  // The festival: whatever dollars are left, and any still on their way, are changed at the last rate.
  const rupees = worth(next);
  const settled = { ...next, step: 'end', rupees, dollars: 0, due: [], orders: [] };
  const mark = state.chapter === 'anyday' ? state.round + (won(settled) ? 1 : 0) : rupees;
  return { ...settled, best: { ...state.best, [state.chapter]: Math.max(state.best[state.chapter] ?? 0, mark) } };
}

/** What outlasts a chapter. Reaching the end counts as a try, so a story left halfway starts over unchanged. */
const keep = ({ step, chapter, best, tries }) => ({
  best,
  tries: step === 'end' ? { ...tries, [chapter]: (tries[chapter] ?? 0) + 1 } : tries,
});

export function reduce(state, action) {
  const playing = state.step === 'play';
  const order = playing && state.orders.find((o) => o.id === action.id);
  const others = () => state.orders.filter((o) => o !== order);
  const buys = roleOf(state) === 'importer';
  switch (action.type) {
    case 'beat':
      if (state.step !== 'intro') return state;
      return state.beat === CHAPTERS[state.chapter].intro.length - 1
        ? { ...state, step: 'play', beat: 0 } : { ...state, beat: state.beat + 1 };
    case 'buy':
      if (!playing || state.rupees < buyCost(state)) return state;
      return { ...state, rupees: state.rupees - buyCost(state), dollars: state.dollars + NOTE, push: state.push + 1 };
    case 'sell':
      if (!playing || state.dollars <= 0) return state;
      return { ...state, rupees: state.rupees + sellPay(state), dollars: state.dollars - sellSize(state), push: state.push - 1 };
    case 'serve':
      if (!order || missing(state, order)) return state;
      return buys
        ? { ...state, orders: others(), dollars: state.dollars - order.dollars, rupees: state.rupees + order.rupees }
        : { ...state, orders: others(), rupees: state.rupees - order.rupees, due: [...state.due, { dollars: order.dollars, days: SHIPPING }] };
    case 'ask':
      if (!order) return state;
      return { ...state, orders: order.asks >= order.limit ? others() : state.orders.map((o) => (o === order ? asked(state, o) : o)) };
    case 'sleep':
      return playing ? sleep(state) : state;
    case 'next': {
      if (state.step !== 'end') return state;
      const seed = state.seed + 1;
      const again = !won(state) || state.chapter === 'anyday';
      // The introduction is only told once.
      if (again) return { ...begin(state.chapter, seed, keep(state), won(state) ? state.round + 1 : 0), step: 'play' };
      return begin(CHAPTER_ORDER[CHAPTER_ORDER.indexOf(state.chapter) + 1], seed, keep(state));
    }
    case 'chapter':
      return begin(action.chapter, state.seed + 1, keep(state));
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

/** A saved game, or null if it can't be played on from. */
export function restore(text) {
  let s;
  try {
    s = JSON.parse(text);
  } catch {
    return null;
  }
  const whole = (n) => Number.isInteger(n) && n >= 0;
  const all = (list, keys) => Array.isArray(list) && list.every((item) => item && keys.every((k) => whole(item[k])));
  const tally = (o) => o && typeof o === 'object' && Object.entries(o).every(([k, n]) => CHAPTER_ORDER.includes(k) && whole(n));
  if (!s || !CHAPTER_ORDER.includes(s.chapter) || !['intro', 'play', 'end'].includes(s.step)) return null;
  if (![s.round, s.seed, s.beat, s.day, s.rupees, s.dollars].every(whole) || !Number.isInteger(s.push)) return null;
  if (!all(s.orders, ['id', 'dollars', 'rupees', 'left', 'asks', 'limit']) || !all(s.due, ['dollars', 'days'])) return null;
  if (!tally(s.best) || !tally(s.tries)) return null;
  if (!Array.isArray(s.rates) || s.rates.length !== s.day || !s.rates.every(whole)) return null;
  const { intro, days } = CHAPTERS[s.chapter];
  if (s.beat >= intro.length || (s.step === 'end' ? s.day !== days : s.day >= days)) return null;
  const { chapter, round, seed, step, beat, day, rupees, dollars, push, orders, due, rates, best, tries } = s;
  return { chapter, round, seed, step, beat, day, rupees, dollars, push, orders, due, rates, best, tries };
}
