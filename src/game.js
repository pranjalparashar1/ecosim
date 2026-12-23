// Running the counter. Pure: every function takes a state and returns a new one or an answer.

import { CALM, DAYS, EVENTS, FIRST_LINES, FIRST_PRICE, FIRST_YEAR, GOALS, SAYS, NOTE, PEOPLE, WAVES } from './town.js';
import { random } from './sketch.js';

export const LOWEST = 60;
export const HIGHEST = 130;
export const TRIES = 3; // prices a customer will hear before they go
const START_RUPEES = 45000; // the money Nani leaves in the drawer to trade with
const FEWEST = 2; // people from each side in a day
const LONGEST = 8; // people in a day
const HARDER = 0.12; // how much bigger the news gets each year
const DRIFT = 2; // rupees a year by which the town needs dollars more
const PULL = 22; // how far a one-sided crowd moves the going price
const ROOM = [2, 10]; // how far past the going price people will go, at least and at most

/* ---------- Chance ---------- */

const dice = ({ seed, year }, day, purpose) => {
  const next = random(seed + year * 104729 + day * 7919 + purpose * 15485863);
  next();
  return next;
};

/** The news for each day of the year. */
export function calendar(state) {
  if (state.year === 0) return FIRST_YEAR;
  const next = dice(state, 0, 1);
  const deck = Object.keys(EVENTS);
  for (let i = deck.length - 1; i > 0; i--) {
    const k = Math.floor(next() * (i + 1));
    [deck[i], deck[k]] = [deck[k], deck[i]];
  }
  return Array.from({ length: DAYS }, () => (next() < 0.65 ? deck.pop() : null));
}

/* ---------- Who comes ---------- */

/** How many of each kind of person today's news, the year and the two shops bring, before rounding. */
function expected(state) {
  const news = calendar(state);
  const grown = 1 + state.year * HARDER;
  return Object.fromEntries(Object.entries(PEOPLE).map(([who, { usual, shop }]) => {
    let n = usual * (shop ? 0.4 + 0.3 * shops(state)[shop] : 1);
    news.forEach((key, d) => { n += (key ? EVENTS[key].sends[who] ?? 0 : 0) * (WAVES[state.day - d] ?? 0) * grown; });
    return [who, Math.max(0, n)];
  }));
}

/** The size of each shop, from 0 (shut) to 4. Meera's does well when dollars are cheap, Kabir's when they are dear. */
export function shops({ trend, year }) {
  const over = trend - CALM - year * DRIFT;
  const size = (n) => Math.min(4, Math.max(0, Math.round(n)));
  return { meera: size(2 - over / 4), kabir: size(2 + over / 4) };
}

/** What a dollar is going for in town. It is dear when more people want dollars than bring them. Never shown. */
export function goingPrice(state) {
  const crowd = Object.entries(expected(state));
  const count = (side) => crowd.reduce((sum, [who, n]) => sum + (PEOPLE[who].side === side ? n : 0), 0);
  const [wants, brings] = [count('wants'), count('brings')];
  return Math.round(CALM + state.year * DRIFT + (PULL * (wants - brings)) / (wants + brings));
}

function peopleFor(state) {
  const id = (i) => state.year * 10000 + state.day * 100 + i;
  if (state.year === 0 && FIRST_LINES[state.day]) {
    return FIRST_LINES[state.day].map((p, i) => ({ id: id(i), notes: 1, wants: PEOPLE[p.who].side === 'wants', ...p }));
  }
  const next = dice(state, state.day, 2);
  const going = goingPrice(state);
  const someone = (who) => {
    const { side, eager } = PEOPLE[who];
    const wants = side === 'wants';
    const room = ROOM[0] + Math.round(next() * (ROOM[1] - ROOM[0])) + eager;
    return { who, wants, notes: next() < 0.25 ? 2 : 1, limit: going + (wants ? room : -room), order: next() };
  };
  const crowd = Object.entries(expected(state)).flatMap(([who, n]) => Array.from({ length: Math.floor(n) + (next() < n % 1 ? 1 : 0) }, () => someone(who)));
  const side = (wants) => crowd.filter((p) => p.wants === wants).sort((a, b) => a.order - b.order);
  // However one-sided the news, a few come from the other side, so no day is all sorry and no trade.
  const [wants, brings] = [[true, 'trip'], [false, 'letter']].map(([way, who]) => {
    const some = side(way).slice(0, LONGEST - FEWEST);
    while (some.length < FEWEST) some.push(someone(who));
    return some;
  });
  const line = [...wants, ...brings].sort((a, b) => a.order - b.order).slice(0, LONGEST);
  // Nor does a day start with someone an empty drawer can't serve.
  const first = line.findIndex((p) => (p.wants ? state.dollars > 0 : state.rupees >= NOTE * HIGHEST));
  if (first > 0) line.unshift(...line.splice(first, 1));
  return line.map(({ order, ...p }, i) => ({ id: id(i), ...p }));
}

/* ---------- A new game ---------- */

const EMPTY_BOOK = { people: {}, news: {} };

export const goalOf = ({ year }) => GOALS[Math.min(year, GOALS.length - 1)];

function begin(seed, year, kept = {}) {
  const calm = CALM + year * DRIFT;
  const state = {
    seed: seed >>> 0,
    year,
    step: 'intro', // intro, morning, deal, evening, done (the goal is met) or short (Diwali came first)
    beat: 0,
    day: 0,
    line: [], // today's customers. The first is at the counter.
    price: FIRST_PRICE, // the price being offered now
    usual: year === 0 ? { buy: FIRST_PRICE, sell: FIRST_PRICE } : { buy: calm - 4, sell: calm + 4 }, // the last price each way that was taken
    tries: 0, // prices this customer has turned down
    reply: null, // how they took the last one: little, much or far
    last: null, // how the last customer left
    rupees: START_RUPEES,
    dollars: 0,
    paid: 0, // rupees spent on the dollars still in the drawer
    saved: 0, // toward the goal
    today: 0, // earned today
    deals: [], // today's prices
    prices: [], // each past day's average price
    trend: calm, // the price the town has got used to
    taught: year > 0, // whether Nani has shown how it is done
    book: EMPTY_BOOK,
    ...kept,
  };
  return greet({ ...state, line: peopleFor(state) });
}

export const newGame = (seed) => begin(seed, 0);

/** Whether nothing has been done yet, so there is nothing to start over. */
export const isNew = (s) => s.year === 0 && s.step === 'intro' && s.beat === 0 && !s.taught;

export const introLines = ({ year }) => (year === 0 ? SAYS.intro : [goalOf({ year }).ask]);

/* ---------- At the counter ---------- */

/** Sets the price for whoever is at the counter to the last one that worked. */
const greet = (state) => ({ ...state, tries: 0, reply: null, price: state.line[0] ? state.usual[state.line[0].wants ? 'sell' : 'buy'] : state.price });

/** What Nani is showing right now: 'buy', then 'sell', then paying 'less'. */
export function lesson({ taught, day, line, step }) {
  if (taught || step !== 'deal') return null;
  if (day === 0) return line.length === 2 ? 'buy' : 'sell';
  return day === 1 && line.length === FIRST_LINES[1].length ? 'less' : null;
}

/** The dollars that can change hands: what they asked for, or as much as the drawer can cover. */
export function amount({ line: [person], dollars, rupees, price }) {
  const able = person.wants ? dollars / NOTE : Math.floor(rupees / (NOTE * price));
  return Math.min(person.notes, able) * NOTE;
}

/** Nani's first lesson has a set price, and her second one needs a profit. */
export const canMove = (state) => state.step === 'deal' && lesson(state) !== 'buy';
export const canOffer = (state) => state.step === 'deal' && amount(state) > 0 && !(lesson(state) === 'sell' && state.price <= state.usual.buy);
export const canPass = (state) => state.step === 'deal' && (state.taught || amount(state) === 0);

function leave(state, last) {
  const next = greet({ ...state, last, line: state.line.slice(1) });
  if (next.saved >= goalOf(state).cost) return { ...next, step: 'done' };
  return next.line.length ? next : { ...next, step: 'evening' };
}

function offer(state) {
  const [person] = state.line;
  const { price } = state;
  const { who, wants, id } = person;
  const room = wants ? person.limit - price : price - person.limit;
  if (room < 0) {
    const tries = state.tries + 1;
    // Nobody walks out while Nani is teaching.
    if (tries >= TRIES && state.taught) return leave(state, { id, who, wants, result: 'gone' });
    return { ...state, tries: Math.min(tries, TRIES - 1), reply: room >= -3 ? 'little' : room >= -8 ? 'much' : 'far' };
  }
  const size = amount(state);
  const total = size * price;
  const cost = wants ? Math.round((state.paid * size) / state.dollars) : total;
  const earned = wants ? total - cost : 0;
  const saved = state.saved + earned;
  return leave({
    ...state,
    usual: { ...state.usual, [wants ? 'sell' : 'buy']: price },
    dollars: state.dollars + (wants ? -size : size),
    paid: state.paid + (wants ? -cost : cost),
    // What was paid goes back in the drawer and the rest is saved. A loss too big for the savings comes out of the drawer.
    rupees: state.rupees + (wants ? cost + Math.min(0, saved) : -cost),
    saved: Math.max(0, saved),
    today: state.today + earned,
    deals: [...state.deals, price],
    book: { ...state.book, people: { ...state.book.people, [who]: wants ? 'wants' : 'brings' } },
  }, { id, who, wants, result: room >= 6 ? 'glad' : room >= 2 ? 'fine' : 'just', price, cost: Math.round(cost / size), earned });
}

/** The notebook's page on a piece of news: the day's price before it broke, and the price two days on. */
function writeNews(book, news, prices) {
  const day = prices.length - 1;
  const key = news[day - 2];
  return key ? { ...book, news: { ...book.news, [key]: { from: prices[day - 3] ?? CALM, to: prices[day] } } } : book;
}

function night(state) {
  const { deals, day } = state;
  const price = deals.length ? Math.round(deals.reduce((a, b) => a + b, 0) / deals.length) : state.prices.at(-1) ?? CALM;
  const prices = [...state.prices, price];
  const next = {
    ...state,
    day: day + 1,
    last: null,
    today: 0,
    deals: [],
    prices,
    trend: Math.round((state.trend * 0.7 + price * 0.3) * 10) / 10,
    book: writeNews(state.book, calendar(state), prices),
  };
  if (next.day === DAYS) return { ...next, step: 'short', line: [] };
  const taught = next.day >= FIRST_LINES.length || next.taught;
  // A morning without news is the one on which Nani goes.
  const step = taught !== next.taught || calendar(next)[next.day] ? 'morning' : 'deal';
  return greet({ ...next, step, taught, line: peopleFor(next) });
}

/** Actions that change the game. Developer mode can hold these back. */
export const COMMITS = new Set(['beat', 'price', 'offer', 'pass', 'next', 'new']);

export function reduce(state, action) {
  switch (action.type) {
    case 'beat':
      if (state.step !== 'intro') return state;
      if (state.beat < introLines(state).length - 1) return { ...state, beat: state.beat + 1 };
      return { ...state, step: calendar(state)[0] ? 'morning' : 'deal', beat: 0 };
    case 'price': {
      const price = Math.min(HIGHEST, Math.max(LOWEST, state.price + action.by));
      return canMove(state) && Number.isInteger(price) && price !== state.price ? { ...state, price } : state;
    }
    case 'offer':
      return canOffer(state) ? offer(state) : state;
    case 'pass': {
      if (!canPass(state)) return state;
      const [{ id, who, wants }] = state.line;
      return leave(state, { id, who, wants, result: 'refused' });
    }
    case 'next': {
      const { step, seed, year, taught, book, rupees, dollars, paid, saved } = state;
      if (step === 'morning') return { ...state, step: 'deal' };
      if (step === 'evening') return night(state);
      // The drawer, and anything saved past the goal, come along to the next year.
      if (step === 'done') return begin(seed + 1, year + 1, { taught, book, rupees, dollars, paid, saved: saved - goalOf(state).cost });
      if (step === 'short') return { ...begin(seed + 1, year, { taught, book }), step: 'deal' };
      return state;
    }
    case 'new':
      return newGame(state.seed + 1);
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
  const price = (n) => whole(n) && n >= LOWEST && n <= HIGHEST;
  const someone = (p) => p && PEOPLE[p.who] && typeof p.wants === 'boolean' && whole(p.id) && whole(p.notes) && Number.isFinite(p.limit);
  if (!s || !['intro', 'morning', 'deal', 'evening', 'done', 'short'].includes(s.step) || typeof s.taught !== 'boolean') return null;
  if (![s.seed, s.year, s.beat, s.day, s.rupees, s.dollars, s.paid, s.saved, s.tries].every(whole) || !Number.isInteger(s.today)) return null;
  if (![s.price, s.usual?.buy, s.usual?.sell].every(price) || !(s.trend >= LOWEST && s.trend <= HIGHEST)) return null;
  if (s.beat >= introLines(s).length || (s.step === 'short' ? s.day !== DAYS : s.day >= DAYS)) return null;
  if (![null, 'little', 'much', 'far'].includes(s.reply)) return null;
  if (!Array.isArray(s.line) || !s.line.every(someone) || (['morning', 'deal'].includes(s.step) && s.line.length === 0)) return null;
  if (!Array.isArray(s.prices) || s.prices.length !== s.day || !s.prices.every(whole) || !Array.isArray(s.deals) || !s.deals.every(price)) return null;
  if (!s.book?.people || !s.book.news) return null;
  if (!Object.entries(s.book.people).every(([who, side]) => PEOPLE[who] && ['wants', 'brings'].includes(side))) return null;
  if (!Object.entries(s.book.news).every(([key, page]) => EVENTS[key] && whole(page?.from) && whole(page?.to))) return null;
  // How the last customer left is only worth saying as it happens.
  return { ...s, last: null };
}
