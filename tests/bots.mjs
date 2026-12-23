// Players for the tests and for tuning. Each names the price they want, in the morning and as the line moves.
// They use only what a player can see: the faces in the line, the drawers and the past.
import { NOTE } from '../src/town.js';
import { HIGHEST, IN_SIGHT, LOWEST, face, fairPrice, reduce } from '../src/game.js';

/** What a price would do to today's line: how many leave, and how the dollars would end up. */
function forecast(state, price) {
  let left = 0;
  let { dollars, rupees } = state;
  for (const person of state.line.slice(0, IN_SIGHT)) {
    const size = person.notes * NOTE * (person.wants ? 1 : -1);
    const able = dollars - size >= 0 && rupees + size * price >= 0;
    if (face(person, price) === 'sad' || !able) { if (person.who !== 'hat') left += 1; } else {
      dollars -= size;
      rupees += size * price;
    }
  }
  return { left, dollars: dollars / NOTE, rupees: rupees / (NOTE * price) };
}

const best = (state, cost) => {
  let winner = state.price;
  let least = Infinity;
  for (let price = LOWEST; price <= HIGHEST; price++) {
    const c = cost(forecast(state, price), price) + Math.abs(price - state.price) * 0.001;
    if (c < least) [least, winner] = [c, price];
  }
  return winner;
};

export const BOTS = {
  /** Never touches the sign. */
  still: (state) => state.price,
  /** Puts the sign at ₹90 and holds it there. */
  fixed: () => 90,
  /** Pleases the line in front of them and never looks at the drawers. */
  pleaser: (state) => best(state, ({ left }) => left),
  /** Weighs the people who leave against a drawer running low. */
  keeper: (state) => best(state, ({ left, dollars, rupees }) => left + 4 / (1 + Math.min(dollars, rupees))),
  /** A keeper who has learned who comes after each piece of news. The fair price stands in for that knowledge. */
  knower: (state) => {
    const fair = fairPrice(state);
    return best(state, ({ left, dollars, rupees }, price) => left + 4 / (1 + Math.min(dollars, rupees)) + 0.2 * Math.abs(price - fair));
  },
};

/** Plays from a state to the end of its year. */
export function playYear(state, bot, watch = () => {}) {
  let s = state;
  while (s.step === 'intro') s = reduce(s, { type: 'beat' });
  while (s.step === 'day') {
    s = reduce(s, { type: 'price', by: BOTS[bot](s) - s.price });
    s = reduce(s, { type: 'open' });
    watch(s);
    while (s.line.length && s.step === 'day') {
      s = reduce(s, { type: 'step' });
      if (s.step === 'day') s = reduce(s, { type: 'price', by: Math.sign(BOTS[bot](s) - s.price) });
    }
    if (s.step === 'day') s = reduce(s, { type: 'night' });
  }
  return s;
}
