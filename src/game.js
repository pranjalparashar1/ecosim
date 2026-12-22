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
  choice: null, // lots swapped today on a split day, or a deal's id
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
  return plan.kind === 'deal' ? { ...day, options: dealOptions(day, plan.deals) } : { ...day, ...lotsFor(day) };
}

/* ---------- What each choice is worth ---------- */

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

/** A day of lots: how many there are, what one is worth in dollars, and its profit today and tomorrow. */
function lotsFor(day) {
  const { role, goldPrice } = day;
  const { lots } = ROLES[role];
  const [today, tomorrow] = [rateFor(day.from), rateFor(day.to)];
  const dollars = role === 'importer' ? goldPrice : ROLES.exporter.shirts * ROLES.exporter.price;
  const profit = (rate) => (role === 'importer'
    ? importerProfit({ ...ROLES.importer, goldPrice, rate })
    : exporterProfit({ ...ROLES.exporter, rate }));
  return {
    lots,
    least: day.kind === 'first' ? 1 : 0,
    start: day.kind === 'first' ? lots : lots / 2,
    dollars,
    rate: today,
    each: { now: profit(today), later: profit(tomorrow) },
  };
}

const lotWord = (role, n) => ROLES[role].lot[n === 1 ? 0 : 1];

/** The words beside the − and + buttons, and on the button that makes the swap. */
export function lotCopy(day, n) {
  const verb = day.role === 'importer' ? 'Buy' : 'Sell';
  const dollars = n * day.dollars;
  const sum = `${usd(dollars)} × ${inr(day.rate)} = ${inr(rupeesFor(dollars, day.rate))}`;
  let action;
  if (day.kind === 'first') action = `${verb} ${n} ${lotWord(day.role, n)}`;
  else if (n === day.lots) action = `${verb} all ${n} today`;
  else if (n === 0) action = `Wait, ${verb.toLowerCase()} all tomorrow`;
  else action = `${verb} ${n} today, ${day.lots - n} tomorrow`;
  return { count: `${n} ${lotWord(day.role, n)}`, sum, action };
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

/** How the choice turned out. `lean` says whether it leaned the better way: right, even or wrong. */
export function outcome(state) {
  const day = today(state);
  const move = rupeeMove(rateFor(day.to), rateFor(day.from));
  if (day.kind === 'deal') {
    const chosen = day.options.find((o) => o.id === state.choice);
    const best = Math.max(...day.options.map((o) => o.profit));
    const good = chosen.profit === best;
    return { profit: chosen.profit, lean: good ? 'right' : 'wrong', good, matters: true, move, lines: [chosen.says, `You keep ${inr(chosen.profit)}.`] };
  }
  const now = state.choice;
  if (day.kind === 'first') {
    const profit = now * day.each.now;
    const lines = day.role === 'importer'
      ? [`${now} ${lotWord('importer', now)} sold for ${inr(now * ROLES.importer.sellPrice)}.`, `You keep ${inr(profit)}.`]
      : [`Making the shirts cost ${inr(now * ROLES.exporter.shirts * ROLES.exporter.cost)}.`, `You keep ${inr(profit)}.`];
    return { profit, lean: 'even', good: true, matters: false, move, lines };
  }
  const later = day.lots - now;
  const profit = now * day.each.now + later * day.each.later;
  const gain = day.each.now - day.each.later; // what each lot swapped today made over waiting
  const lean = gain === 0 || now * 2 === day.lots ? 'even' : (gain > 0) === (now * 2 > day.lots) ? 'right' : 'wrong';
  return { profit, lean, good: lean !== 'wrong', matters: gain !== 0, move, lines: [reason(day), verdict(day, now, gain)] };
}

function verdict({ role, lots }, now, gain) {
  if (gain === 0) return 'The sign didn’t move.';
  const [won, extra] = role === 'importer' ? ['saved', ''] : ['earned', ' extra'];
  const doing = role === 'importer' ? 'Buying' : 'Selling';
  const later = lots - now;
  if (gain > 0) return now > 0 ? `${doing} ${now} today ${won} ${inr(now * gain)}${extra}.` : `Waiting cost you ${inr(lots * gain)}.`;
  return later > 0 ? `Waiting on ${later} ${won} ${inr(-later * gain)}${extra}.` : `Waiting would have ${won} ${inr(-lots * gain)}${extra}.`;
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
export const COMMITS = new Set(['beat', 'choose', 'next', 'chapter']);

const allowed = (state, choice) => {
  const day = today(state);
  if (day.kind === 'deal') return day.options.some((o) => o.id === choice);
  return Number.isInteger(choice) && choice >= day.least && choice <= day.lots;
};

export function reduce(state, action) {
  switch (action.type) {
    case 'beat': {
      if (state.step !== 'intro') return state;
      const last = state.beat === CHAPTERS[state.chapter].intro.length - 1;
      return last ? { ...state, step: 'choose', beat: 0 } : { ...state, beat: state.beat + 1 };
    }
    case 'choose': {
      if (state.step !== 'choose' || !allowed(state, action.choice)) return state;
      const chosen = { ...state, step: 'result', choice: action.choice };
      const { profit, lean } = outcome(chosen);
      const run = state.chapter !== 'anyday' || lean === 'even' ? state.run : lean === 'right' ? state.run + 1 : 0;
      return { ...chosen, saved: state.saved + profit, run };
    }
    case 'next': {
      if (state.step === 'end') {
        const next = CHAPTER_ORDER[CHAPTER_ORDER.indexOf(state.chapter) + 1];
        return reduce({ ...state, done: [...new Set([...state.done, state.chapter])] }, { type: 'chapter', chapter: next });
      }
      if (state.step !== 'result') return state;
      const { days } = CHAPTERS[state.chapter];
      if (days && state.day === days.length - 1) return { ...state, step: 'end', choice: null };
      return { ...state, day: state.day + 1, step: 'choose', choice: null };
    }
    case 'chapter':
      return { ...newGame(state.seed + 1), chapter: action.chapter, done: state.done };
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
  if (!s || !CHAPTER_ORDER.includes(s.chapter) || !STEPS.includes(s.step)) return null;
  if (![s.day, s.beat, s.run, s.seed].every(whole) || !Number.isFinite(s.saved)) return null;
  if (!Array.isArray(s.done) || !s.done.every((c) => CHAPTER_ORDER.includes(c))) return null;
  const { days, intro } = CHAPTERS[s.chapter];
  if ((days && s.day >= days.length) || s.beat >= intro.length) return null;
  if (s.step === 'end' && !days) return null;
  if (s.step === 'result' && !allowed(s, s.choice)) return null;
  const { chapter, step, beat, day, choice, saved, run, done, seed } = s;
  return { chapter, step, beat, day, choice: step === 'result' ? choice : null, saved, run, done, seed };
}
