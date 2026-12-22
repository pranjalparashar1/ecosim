// Playing the game. Pure: every function takes a state and returns a new one or an answer.

import { CHAPTERS, CHAPTER_ORDER, DECK, EVENTS, NORMAL, PERSON, ROLES } from './days.js';
import { inr, usd } from './format.js';
import { exporterProfit, importerProfit, rateFor, rupeeMove, rupeesFor } from './market.js';
import { random } from './sketch.js';

const STEPS = ['intro', 'choose', 'result', 'end'];

export const newGame = (seed) => ({
  chapter: 'meera',
  step: 'intro', // intro, then choose and result for each day. 'end' closes a chapter.
  beat: 0, // the line of the intro being read
  day: 0,
  offers: [], // the prices offered so far today, one a turn
  choice: null, // the price of today's deal, or the id of the deal taken
  saved: 0, // rupees in the pot this chapter
  run: 0, // good calls in a row on "Any day"
  done: [], // chapters played to the end
  seed: seed >>> 0,
});

/* ---------- Which day it is ---------- */

function shuffled(items, next) {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const k = Math.floor(next() * (i + 1));
    [out[i], out[k]] = [out[k], out[i]];
  }
  return out;
}

function anyDay({ seed, day }) {
  const round = Math.floor(day / DECK.length);
  const deck = (n) => shuffled(DECK, random(seed + n));
  const now = deck(round);
  // A new round never opens with the news the last one closed on.
  if (round > 0 && now[0] === deck(round - 1).at(-1)) now.push(now.shift());
  const role = random(seed + 7919 * (day + 1))() < 0.5 ? 'importer' : 'exporter';
  return { kind: 'time', event: now[day % DECK.length], role };
}

/** Everything the screen needs to know about the day, with every choice already worked out. */
export function today(state) {
  const chapter = CHAPTERS[state.chapter];
  const plan = chapter.days ? { role: chapter.role, ...chapter.days[state.day] } : anyDay(state);
  const event = EVENTS[plan.event];
  const from = plan.after ? EVENTS[plan.after].crowd : NORMAL;
  const day = {
    kind: plan.kind,
    role: plan.role,
    art: plan.art ?? event.art,
    news: plan.news ?? event.news,
    from,
    to: event.crowd,
    goldPrice: event.goldPrice ?? ROLES.importer.goldPrice,
  };
  return plan.kind === 'deal' ? { ...day, options: dealOptions(day, plan.deals) } : { ...day, ...haggle(day, state.offers ?? []) };
}

/* ---------- Haggling ---------- */

/** People who react to the news each turn. The rest come on later turns. */
export const REACT = 2;

/** The crowd once the news has had `turns` turns to spread. */
export function crowdAt({ from, to }, turns) {
  const toward = (a, b) => a + Math.sign(b - a) * Math.min(Math.abs(b - a), REACT * PERSON * turns);
  return { wanted: toward(from.wanted, to.wanted), offered: toward(from.offered, to.offered) };
}

/** Turns until the news has fully spread. */
const settles = ({ from, to }) => Math.ceil(Math.max(Math.abs(to.wanted - from.wanted), Math.abs(to.offered - from.offered)) / (REACT * PERSON));

/** The rate the clerk answers offer number `turn` with: the crowd moves after you speak. */
export const rateAt = (day, turn) => rateFor(crowdAt(day, turn + 1));

const buys = (role) => role === 'importer';
const accepts = (day, price, turn) => (buys(day.role) ? price >= rateAt(day, turn) : price <= rateAt(day, turn));

export const LOWEST = 70;
export const HIGHEST = 120;

function haggle(day, offers) {
  const { role, goldPrice } = day;
  const turn = offers.length;
  const shown = rateFor(crowdAt(day, turn));
  const rates = Array.from({ length: settles(day) + 1 }, (_, t) => rateAt(day, t));
  const best = buys(role) ? Math.min(...rates) : Math.max(...rates);
  const lots = ROLES[role].lots;
  const dollars = lots * (buys(role) ? goldPrice : ROLES.exporter.shirts * ROLES.exporter.price);
  // A haggler opens a little to their own side of the sign, then moves from their last offer.
  const start = turn > 0 ? offers.at(-1) : shown + (buys(role) ? -2 : 2);
  return { lots, dollars, turn, shown, best, start, moves: rateFor(day.from) !== rateFor(day.to) };
}

/** What a deal at `price` a dollar leaves in the pot. */
export function profitAt(day, price) {
  return day.role === 'importer'
    ? day.lots * importerProfit({ ...ROLES.importer, goldPrice: day.goldPrice, rate: price })
    : day.lots * exporterProfit({ ...ROLES.exporter, rate: price });
}

/** The words beside the − and + buttons, and on the button that makes the offer. */
export function offerCopy(day, price) {
  return {
    price: `${inr(price)} a dollar`,
    sum: `${usd(day.dollars)} × ${inr(price)} = ${inr(rupeesFor(day.dollars, price))}`,
    action: `${buys(day.role) ? 'Offer' : 'Ask'} ${inr(price)}`,
  };
}

/** What the clerk says before your offer: a question on the first turn, then the answer to your last. */
export function clerkSays(day) {
  if (day.turn === 0) return buys(day.role) ? '“What will you pay for a dollar?”' : '“What do you want per dollar?”';
  return buys(day.role) ? `“Too low. Others pay ${inr(day.shown)}.”` : `“Too high. Buyers pay ${inr(day.shown)}.”`;
}

/* ---------- Deals ---------- */

function dealOptions(day, deals) {
  const rate = rateFor(day.to);
  return deals.map(({ id, label, says, extra, ...order }) => ({
    id,
    label,
    says,
    profit: exporterProfit({ ...ROLES.exporter, ...order, rate })
      + (extra ? exporterProfit({ ...ROLES.exporter, ...extra, rate }) : 0),
  }));
}

const people = (n, more, verb) => (n === 1 ? `1 ${more} person ${verb}s` : `${n} ${more} people ${verb}`);

/** Why the sign moved, in a few words. */
export function reason({ from, to }) {
  const wanted = (to.wanted - from.wanted) / PERSON;
  const offered = (to.offered - from.offered) / PERSON;
  if (wanted !== 0) return `${people(Math.abs(wanted), wanted > 0 ? 'more' : 'fewer', 'want')} dollars.`;
  if (offered !== 0) return `${people(Math.abs(offered), offered > 0 ? 'more' : 'fewer', 'bring')} dollars.`;
  return 'Nobody new at the counter.';
}

/** How the day's deal turned out. A good call is within ₹1 of the day's best price. */
export function outcome(state) {
  const day = today(state);
  const move = rupeeMove(rateFor(day.to), rateFor(day.from));
  if (day.kind === 'deal') {
    const chosen = day.options.find((o) => o.id === state.choice);
    const good = chosen.profit === Math.max(...day.options.map((o) => o.profit));
    return { profit: chosen.profit, good, matters: true, move, lines: [chosen.says, `You keep ${inr(chosen.profit)}.`] };
  }
  const paid = state.choice;
  const profit = profitAt(day, paid);
  const good = Math.abs(paid - day.best) <= 1;
  const deal = paid === day.best ? `Deal at ${inr(paid)}, the day’s best price.` : `Deal at ${inr(paid)}. ${inr(day.best)} was possible.`;
  if (day.kind === 'first') {
    const first = day.role === 'importer'
      ? `${day.lots} bars sold for ${inr(day.lots * ROLES.importer.sellPrice)}.`
      : `Making the shirts cost ${inr(day.lots * ROLES.exporter.shirts * ROLES.exporter.cost)}.`;
    return { profit, good, matters: false, move, lines: [paid === day.best ? first : deal, `You keep ${inr(profit)}.`] };
  }
  return { profit, good, matters: day.moves, move, lines: [reason(day), deal] };
}

/** How each lead feels about the rate on the sign. Kabir minds losing orders more. */
export function moods(crowd) {
  const rate = rateFor(crowd);
  const lostOrders = crowd.offered < NORMAL.offered;
  const feel = (gain) => (gain > 0 ? 'happy' : gain < 0 ? 'sad' : 'flat');
  return {
    importer: feel(rateFor(NORMAL) - rate),
    exporter: lostOrders ? 'sad' : feel(rate - rateFor(NORMAL)),
  };
}

/** What the scene shows at this point of the chapter. */
export function shows(state) {
  const chapter = CHAPTERS[state.chapter];
  if (state.step === 'intro') return chapter.intro[state.beat].show;
  if (state.step === 'end') return chapter.end.show;
  return ['lead', 'counter', 'sign', 'wanted', 'offered'];
}

/** Who is playing: the chapter's lead, or on "Any day" whoever today's news is for. */
export const playing = (state) => CHAPTERS[state.chapter].role ?? (state.step === 'intro' ? 'importer' : today(state).role);

/* ---------- Moves ---------- */

/** Actions that change the game. Developer mode can hold these back. */
export const COMMITS = new Set(['beat', 'offer', 'choose', 'next', 'chapter']);

const isDeal = (state) => today(state).kind === 'deal';
const fair = (price) => Number.isInteger(price) && price >= LOWEST && price <= HIGHEST;

/** Puts the day's takings in the pot and keeps the tally of good calls on "Any day". */
function settle(state) {
  const { profit, good, matters } = outcome(state);
  const run = state.chapter !== 'anyday' || !matters ? state.run : good ? state.run + 1 : 0;
  return { ...state, saved: state.saved + profit, run };
}

export function reduce(state, action) {
  switch (action.type) {
    case 'beat': {
      if (state.step !== 'intro') return state;
      const last = state.beat === CHAPTERS[state.chapter].intro.length - 1;
      return last ? { ...state, step: 'choose', beat: 0 } : { ...state, beat: state.beat + 1 };
    }
    case 'offer': {
      if (state.step !== 'choose' || isDeal(state) || !fair(action.price)) return state;
      const day = today(state);
      const offers = [...state.offers, action.price];
      if (!accepts(day, action.price, day.turn)) return { ...state, offers };
      return settle({ ...state, offers, step: 'result', choice: action.price });
    }
    case 'choose': {
      if (state.step !== 'choose' || !isDeal(state) || !today(state).options.some((o) => o.id === action.choice)) return state;
      return settle({ ...state, step: 'result', choice: action.choice });
    }
    case 'next': {
      if (state.step === 'end') {
        const next = CHAPTER_ORDER[CHAPTER_ORDER.indexOf(state.chapter) + 1];
        return reduce({ ...state, done: [...new Set([...state.done, state.chapter])] }, { type: 'chapter', chapter: next });
      }
      if (state.step !== 'result') return state;
      const { days } = CHAPTERS[state.chapter];
      if (days && state.day === days.length - 1) return { ...state, step: 'end', offers: [], choice: null };
      return { ...state, day: state.day + 1, step: 'choose', offers: [], choice: null };
    }
    case 'chapter':
      return { ...newGame(state.seed + 1), chapter: action.chapter, done: state.done };
    default:
      throw new Error(`Unknown action: ${action.type}`);
  }
}

/** Whether a saved day could have been played as saved: every offer but a deal's was turned down. */
function replays(s) {
  if (s.step !== 'choose' && s.step !== 'result') return s.offers.length === 0;
  const day = today({ ...s, offers: [] });
  if (day.kind === 'deal') return s.offers.length === 0 && (s.step === 'choose' || day.options.some((o) => o.id === s.choice));
  const taken = s.offers.findIndex((price, turn) => accepts(day, price, turn));
  return s.step === 'choose' ? taken === -1 : taken === s.offers.length - 1 && s.choice === s.offers.at(-1);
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
  if (!s || !CHAPTER_ORDER.includes(s.chapter) || !STEPS.includes(s.step)) return null;
  if (![s.day, s.beat, s.run, s.seed].every(whole) || !Number.isFinite(s.saved)) return null;
  if (!Array.isArray(s.done) || !s.done.every((c) => CHAPTER_ORDER.includes(c))) return null;
  const { days, intro } = CHAPTERS[s.chapter];
  if ((days && s.day >= days.length) || s.beat >= intro.length) return null;
  if (s.step === 'end' && !days) return null;
  if (!Array.isArray(s.offers) || !s.offers.every(fair)) return null;
  if (!replays(s)) return null;
  const { chapter, step, beat, day, offers, choice, saved, run, done, seed } = s;
  return { chapter, step, beat, day, offers, choice: step === 'result' ? choice : null, saved, run, done, seed };
}
