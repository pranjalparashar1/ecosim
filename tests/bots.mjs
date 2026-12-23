// Players for the tests. Each takes a state in the shop and returns it ready for the day to end.
import { CHAPTERS, EVENTS } from '../src/days.js';
import { calendar, face, missing, rateOf, reduce, roleOf } from '../src/game.js';

const act = (state, type, more = {}) => reduce(state, { type, ...more });

/** Buys until `dollars` are in hand, or the money or the patience for the price runs out. */
function stock(state, dollars, most = Infinity) {
  let s = state;
  while (s.dollars < dollars && rateOf(s) < most) {
    const next = act(s, 'buy');
    if (next === s) break;
    s = next;
  }
  return s;
}

/** Which way the dollar is heading, judged only from news and rumours the player has seen. */
function outlook(state) {
  const { news, rumours } = calendar(state);
  const pull = (key) => (key ? (EVENTS[key].wanted ?? 0) - (EVENTS[key].offered ?? 0) : 0);
  return pull(news[state.day]) + 0.4 * pull(news[state.day - 1]) - 0.5 * pull(news[state.day - 3])
    - 0.5 * pull(news[state.day - 4]) + 0.5 * pull(rumours[state.day]);
}

const each = (order) => order.rupees / order.dollars;

export const BOTS = {
  /** Never trades. */
  idle: (state) => state,

  /** Takes every customer as they come, at whatever the sign says. */
  simple(state) {
    let s = state;
    const buys = roleOf(s) === 'importer';
    while (!buys && s.dollars > 0) s = act(s, 'sell');
    for (const order of state.orders) {
      if (buys) s = stock(s, order.dollars);
      s = act(s, 'serve', { id: order.id });
    }
    return s;
  },

  /** Reads the news and the faces: stocks up before the dollar rises, waits when it is about to fall,
      sells what is left at a peak, and asks a smiling customer for more. */
  reader(state) {
    let s = state;
    const up = outlook(s);
    for (const { id } of state.orders) {
      for (let o = s.orders.find((x) => x.id === id); o && face(o) === 'happy'; o = s.orders.find((x) => x.id === id)) s = act(s, 'ask', { id });
    }
    const lastDays = s.day >= CHAPTERS[s.chapter].days - 2;
    if (roleOf(s) === 'importer') {
      for (const order of [...s.orders].sort((a, b) => each(b) - each(a))) {
        if (up < -1 && order.left > 1 && s.dollars < order.dollars) continue;
        s = stock(s, order.dollars, each(order) - 2);
        s = act(s, 'serve', { id: order.id });
      }
      if (up > 1 && !lastDays) s = stock(s, s.dollars + 300, 96);
      while (up < -2 && s.dollars > 0 && rateOf(s) > 95) s = act(s, 'sell');
      return s;
    }
    for (const order of [...s.orders].sort((a, b) => each(a) - each(b))) {
      if (each(order) > 86) continue; // The dollars may be worth less than the shirts cost.
      while (missing(s, order) && s.dollars > 0) s = act(s, 'sell');
      s = act(s, 'serve', { id: order.id });
    }
    for (let i = 0; i < 3 && s.dollars > 0 && (up < -1 || (up <= 1 && rateOf(s) >= 90)); i++) s = act(s, 'sell');
    return s;
  },
};
