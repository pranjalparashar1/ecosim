// Playing the game. Pure: every function takes a state and returns a new one or an answer.

import { CHAPTERS, CHAPTER_ORDER, DECK, EVENTS, NORMAL, PERSON, ROLES } from './days.js';
import { inr, usd } from './format.js';
import { exporterProfit, importerProfit, rateFor, rupeeMove, rupeesFor } from './market.js';
import { random } from './sketch.js';

export const newGame = (seed) => ({
  chapter: 'meera',
  day: 0,
  step: 'choose', // choose, then result, then the next day. 'end' closes a chapter.
  choice: null,
  saved: 0, // rupees in the pot this chapter
  run: 0, // good calls in a row on "Any day"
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

/** Everything the screen needs to know about the day, with each option already worked out. */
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
  return { ...day, options: optionsFor(day, plan.deals) };
}

/* ---------- What each choice is worth ---------- */

function optionsFor(day, deals) {
  const { role, kind } = day;
  const [before, after] = [rateFor(day.from), rateFor(day.to)];

  if (kind === 'deal') {
    return deals.map(({ id, label, says, extra, ...order }) => ({
      id,
      label,
      says,
      rate: after,
      profit: exporterProfit({ ...ROLES.exporter, ...order, rate: after })
        + (extra ? exporterProfit({ ...ROLES.exporter, ...extra, rate: after }) : 0),
    }));
  }

  const { goldPrice } = day;
  const { shirts, price } = ROLES.exporter;
  const dollars = role === 'importer' ? goldPrice : shirts * price;
  const profit = (rate) => (role === 'importer'
    ? importerProfit({ ...ROLES.importer, goldPrice, rate })
    : exporterProfit({ ...ROLES.exporter, rate }));
  const swapped = inr(rupeesFor(dollars, before));

  if (kind === 'first') {
    const label = role === 'importer' ? `Swap ${swapped} for ${usd(dollars)}` : `Swap ${usd(dollars)} for ${swapped}`;
    return [{ id: 'now', label, rate: before, profit: profit(before) }];
  }
  return [
    { id: 'now', label: role === 'importer' ? 'Buy dollars now' : 'Sell dollars now', amount: swapped, rate: before, profit: profit(before) },
    { id: 'wait', label: 'Wait a day', amount: '₹ ?', rate: after, profit: profit(after) },
  ];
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

/** How the chosen option turned out beside the other one. */
export function outcome(state) {
  const day = today(state);
  const chosen = day.options.find((o) => o.id === state.choice);
  const other = day.options.find((o) => o !== chosen);
  const best = Math.max(...day.options.map((o) => o.profit));
  const gap = other ? Math.abs(chosen.profit - other.profit) : 0;
  const good = chosen.profit === best;
  return {
    profit: chosen.profit,
    good,
    matters: gap > 0,
    move: rupeeMove(rateFor(day.to), rateFor(day.from)),
    lines: linesFor(day, chosen, { gap, good }),
  };
}

function linesFor(day, chosen, { gap, good }) {
  if (day.kind === 'first') {
    return day.role === 'importer'
      ? [`Gold sold for ${inr(ROLES.importer.sellPrice)}.`, `You keep ${inr(chosen.profit)}.`]
      : [`Making them cost ${inr(ROLES.exporter.shirts * ROLES.exporter.cost)}.`, `You keep ${inr(chosen.profit)}.`];
  }
  if (day.kind === 'deal') return [chosen.says, `You keep ${inr(chosen.profit)}.`];
  if (gap === 0) return [reason(day), 'The sign didn’t move.'];
  const waited = chosen.id === 'wait';
  if (good) return [reason(day), `${waited ? 'Waiting' : 'Not waiting'} ${day.role === 'importer' ? 'saved' : 'made'} you ${inr(gap)}.`];
  return [reason(day), waited ? `Waiting cost you ${inr(gap)}.` : `Tomorrow was better by ${inr(gap)}.`];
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

/* ---------- Moves ---------- */

/** Actions that change the game. Developer mode can hold these back. */
export const COMMITS = new Set(['choose', 'next', 'chapter']);

export function reduce(state, action) {
  switch (action.type) {
    case 'choose': {
      if (state.step !== 'choose' || !today(state).options.some((o) => o.id === action.id)) return state;
      const chosen = { ...state, step: 'result', choice: action.id };
      const { profit, good } = outcome(chosen);
      const counts = state.chapter === 'anyday';
      return { ...chosen, saved: state.saved + profit, run: counts ? (good ? state.run + 1 : 0) : state.run };
    }
    case 'next': {
      if (state.step === 'end') return reduce(state, { type: 'chapter', chapter: CHAPTER_ORDER[CHAPTER_ORDER.indexOf(state.chapter) + 1] });
      if (state.step !== 'result') return state;
      const { days } = CHAPTERS[state.chapter];
      if (days && state.day === days.length - 1) return { ...state, step: 'end', choice: null };
      return { ...state, day: state.day + 1, step: 'choose', choice: null };
    }
    case 'chapter':
      return { ...newGame(state.seed + 1), chapter: action.chapter };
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
  if (!s || !CHAPTER_ORDER.includes(s.chapter) || !whole(s.day) || !whole(s.run) || !whole(s.seed) || !Number.isFinite(s.saved)) return null;
  const { days } = CHAPTERS[s.chapter];
  if (days && s.day >= days.length) return null;
  if (!['choose', 'result', 'end'].includes(s.step) || (s.step === 'end' && !days)) return null;
  if (s.step === 'result' && !today(s).options.some((o) => o.id === s.choice)) return null;
  const { chapter, day, step, choice, saved, run, seed } = s;
  return { chapter, day, step, choice, saved, run, seed };
}
