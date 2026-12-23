// Running the counter. Pure: every function takes a state and returns a new one or an answer.

import { CALM, DAYS, EVENTS, FIRST_LINES, FIRST_PRICE, FIRST_YEAR, NOTE, PEOPLE, STORY, WAVES } from './town.js';
import { random } from './sketch.js';

export const LOWEST = 70;
export const HIGHEST = 125;
export const FLAME = 12; // the lamp at its brightest
export const IN_SIGHT = 5; // how much of the line can be seen. The rest are still on their way.
const START = { dollars: 600, rupees: 54000, flame: 10 };
const GUTTER = 1.25; // what the lamp loses when someone leaves empty-handed
const FEED = 0.6; // what it gains when someone is served
const FEWEST = 4;
const LONGEST = 10; // people in a line
const HARDER = 0.12; // how much bigger the news gets each year
const DRIFT = 2; // rupees a year by which the town needs dollars more
const FAR = 4; // rupees from a fair price at which the men in hats hear of it
const HAT_NOTES = 3;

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
  return Object.fromEntries(Object.entries(PEOPLE).map(([who, { usual, shop, side }]) => {
    let n = usual * (shop ? 0.4 + 0.3 * shops(state)[shop] : 1);
    news.forEach((key, d) => { n += (key ? EVENTS[key].sends[who] ?? 0 : 0) * (WAVES[state.day - d] ?? 0) * grown; });
    if (who === 'oil') n += state.year * 0.4;
    return [who, side === 'either' ? 0 : Math.max(0, n)];
  }));
}

/** The size of each shop, from 0 (shut) to 4. Meera's does well when dollars are cheap, Kabir's when they are dear. */
export function shops({ trend, year }) {
  const over = trend - CALM - year * DRIFT;
  const size = (n) => Math.min(4, Math.max(0, Math.round(n)));
  return { meera: size(2 - over / 4), kabir: size(2 + over / 4) };
}

/** The price at which as many dollars would be brought as wanted. The game never shows it. */
export function fairPrice(state) {
  const crowd = expected(state);
  const base = CALM + state.year * DRIFT;
  const willing = (price, side) => Object.entries(PEOPLE).reduce((sum, [who, p]) => {
    if (p.side !== side) return sum;
    const share = Math.min(1, Math.max(0, (price - base - p.from) / (p.to - p.from)));
    return sum + crowd[who] * (side === 'wants' ? 1 - share : share);
  }, 0);
  let price = LOWEST;
  while (price < HIGHEST && willing(price, 'wants') > willing(price, 'brings')) price += 1;
  return price;
}

function morning(state) {
  const id = (i) => state.year * 10000 + state.day * 100 + i;
  if (state.year === 0 && FIRST_LINES[state.day]) {
    return FIRST_LINES[state.day].map((p, i) => ({ id: id(i), notes: 1, wants: PEOPLE[p.who].side === 'wants', ...p }));
  }
  const next = dice(state, state.day, 2);
  const base = CALM + state.year * DRIFT;
  const crowd = expected(state);
  let line = Object.entries(crowd).flatMap(([who, n]) => {
    const count = Math.floor(n) + (next() < n % 1 ? 1 : 0);
    const { from, to, side } = PEOPLE[who];
    return Array.from({ length: count }, () => ({
      who, wants: side === 'wants', notes: next() < 0.2 ? 2 : 1, limit: base + from + Math.round(next() * (to - from)), order: next(),
    }));
  });
  while (line.length < FEWEST) line.push({ who: line.length % 2 ? 'letter' : 'trip', wants: line.length % 2 === 0, notes: 1, limit: base + (line.length % 2 ? -8 : 8), order: next() });
  line = line.sort((a, b) => a.order - b.order).slice(0, LONGEST);
  const fair = fairPrice(state);
  for (let i = 0; i < state.hats; i++) {
    line.splice(1 + i * 2, 0, { who: 'hat', wants: state.price < fair, notes: HAT_NOTES, limit: state.price < fair ? fair - 2 : fair + 2 });
  }
  return line.map(({ order, ...p }, i) => ({ id: id(i), ...p }));
}

/* ---------- A new game ---------- */

const EMPTY_BOOK = { people: {}, news: {} };

function begin(seed, year, book = EMPTY_BOOK, best = 0) {
  const state = {
    seed: seed >>> 0,
    year,
    step: 'intro', // intro, day, diwali, out
    beat: 0,
    day: 0,
    open: false, // whether the line is moving
    begun: false, // whether anyone has stepped up today
    moved: false, // whether the sign has moved since the last person stepped up
    price: year === 0 ? FIRST_PRICE : CALM + year * DRIFT,
    trend: CALM + year * DRIFT, // the price the town has got used to
    rupees: START.rupees,
    dollars: START.dollars,
    flame: START.flame,
    hats: 0,
    line: [],
    prices: [], // what the sign said at the end of each day
    served: 0,
    last: null, // the last person at the counter: { id, who, wants, result }
    book,
    best,
  };
  return { ...state, line: morning(state) };
}

export const newGame = (seed) => begin(seed, 0);

/** Whether nothing has been done yet, so there is nothing to start over. */
export const isNew = (s) => s.year === 0 && s.step === 'intro' && s.beat === 0 && s.best === 0 && Object.keys(s.book.people).length === 0;

/* ---------- At the counter ---------- */

/** How someone in the line feels about the sign. Everyone but a frowning person will trade. */
export function face(person, price) {
  const room = person.wants ? person.limit - price : price - person.limit;
  if (room < 0) return 'sad';
  return room < 3 ? 'flat' : 'happy';
}

/** What would happen if this person stepped up now: 'served', 'left' (the price) or 'dry' (an empty drawer). */
export function outcome(state, person) {
  if (face(person, state.price) === 'sad') return 'left';
  const enough = person.wants ? state.dollars >= person.notes * NOTE : state.rupees >= person.notes * NOTE * state.price;
  return enough ? 'served' : 'dry';
}

/** Before the first person steps up the sign can go anywhere. After that it moves ₹1 at most for each person. */
export const canMove = ({ begun, moved }) => !begun || !moved;

function step(state) {
  const [person, ...line] = state.line;
  const result = outcome(state, person);
  const swap = result === 'served' ? person.notes * NOTE * (person.wants ? 1 : -1) : 0;
  const seen = result === 'served' && !state.book.people[person.who];
  // The men in hats don't care for the lamp, and the lamp doesn't care for them.
  const change = person.who === 'hat' ? 0 : result === 'served' ? FEED : -GUTTER;
  const flame = Math.round(Math.min(FLAME, Math.max(0, state.flame + change)) * 100) / 100;
  const next = {
    ...state,
    line,
    flame,
    begun: true,
    moved: false,
    dollars: state.dollars - swap,
    rupees: state.rupees + swap * state.price,
    served: state.served + (result === 'served' ? 1 : 0),
    last: { id: person.id, who: person.who, wants: person.wants, result },
    book: seen ? { ...state.book, people: { ...state.book.people, [person.who]: person.wants ? 'wants' : 'brings' } } : state.book,
  };
  return flame === 0 ? { ...next, step: 'out', open: false } : next;
}

/** The notebook's page on a piece of news: the price when it broke, the price two days on, and who came between. */
function writeNews(state) {
  const news = calendar(state);
  const broke = state.day - 2;
  const key = news[broke];
  if (!key) return state.book;
  const from = state.prices[broke - 1] ?? FIRST_PRICE;
  return { ...state.book, news: { ...state.book.news, [key]: { from, to: state.price } } };
}

function night(state) {
  const fair = fairPrice(state);
  const next = {
    ...state,
    open: false,
    begun: false,
    moved: false,
    last: null,
    prices: [...state.prices, state.price],
    trend: Math.round((state.trend * 0.7 + state.price * 0.3) * 10) / 10,
    hats: Math.abs(state.price - fair) >= FAR && state.day > 1 ? Math.min(3, state.hats + 1) : 0,
    book: writeNews(state),
    day: state.day + 1,
  };
  if (next.day === DAYS) return { ...next, step: 'diwali', line: [], best: Math.max(state.best, state.year + 1) };
  return { ...next, line: morning(next) };
}

/** Actions that change the game. Developer mode can hold these back. */
export const COMMITS = new Set(['beat', 'price', 'open', 'close', 'step', 'night', 'next', 'new']);

export function reduce(state, action) {
  const playing = state.step === 'day';
  switch (action.type) {
    case 'beat':
      if (state.step !== 'intro') return state;
      return state.beat === STORY.intro.length - 1 ? { ...state, step: 'day', beat: 0 } : { ...state, beat: state.beat + 1 };
    case 'price': {
      const price = Math.min(HIGHEST, Math.max(LOWEST, state.price + action.by));
      if (!playing || !canMove(state) || !Number.isInteger(price) || price === state.price) return state;
      if (state.begun && Math.abs(action.by) > 1) return state;
      return { ...state, price, moved: state.begun };
    }
    case 'open':
      return playing && !state.open && state.line.length ? { ...state, open: true } : state;
    case 'close':
      return state.open ? { ...state, open: false } : state;
    case 'step':
      return playing && state.open && state.line.length ? step(state) : state;
    case 'night':
      return playing && state.line.length === 0 ? night(state) : state;
    case 'next':
      if (state.step === 'diwali') return { ...begin(state.seed + 1, state.year + 1, state.book, state.best), step: 'day' };
      if (state.step === 'out') return { ...begin(state.seed + 1, state.year, state.book, state.best), step: 'day' };
      return state;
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
  const between = (n, low, high) => typeof n === 'number' && n >= low && n <= high;
  const someone = (p) => p && PEOPLE[p.who] && typeof p.wants === 'boolean' && whole(p.id) && whole(p.notes) && Number.isFinite(p.limit);
  if (!s || !['intro', 'day', 'diwali', 'out'].includes(s.step) || ![s.open, s.begun, s.moved].every((b) => typeof b === 'boolean')) return null;
  if (![s.seed, s.year, s.beat, s.day, s.rupees, s.dollars, s.hats, s.served, s.best].every(whole)) return null;
  if (!whole(s.price) || !between(s.price, LOWEST, HIGHEST) || !between(s.trend, LOWEST, HIGHEST) || !between(s.flame, 0, FLAME)) return null;
  if (s.beat >= STORY.intro.length || (s.step === 'diwali' ? s.day !== DAYS : s.day >= DAYS)) return null;
  if (!Array.isArray(s.line) || !s.line.every(someone) || !Array.isArray(s.prices) || s.prices.length !== s.day || !s.prices.every(whole)) return null;
  if (!s.book?.people || !s.book.news) return null;
  if (!Object.entries(s.book.people).every(([who, side]) => PEOPLE[who] && ['wants', 'brings'].includes(side))) return null;
  if (!Object.entries(s.book.news).every(([key, page]) => EVENTS[key] && whole(page?.from) && whole(page?.to))) return null;
  // A line that was moving waits for the player to open again.
  return { ...s, open: false };
}
