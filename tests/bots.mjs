// Players for the tests and for tuning. They use only what a player can see: what each customer
// says, the drawer, and the past. The reader has also learned what each piece of news does.
import { DAYS } from '../src/town.js';
import { canOffer, canPass, goingPrice, reduce } from '../src/game.js';

const BACK = { little: 2, much: 6, far: 10 }; // how far to give way after each kind of no

/** Gives way when turned down, and asks for a little more after an easy deal. */
function haggle(state, bold = 2) {
  const [{ wants }] = state.line;
  const way = wants ? 1 : -1;
  if (state.reply) return state.price - way * BACK[state.reply];
  return state.price + way * bold;
}

export const BOTS = {
  /** Only ever taps the filled button. */
  tapper: (state) => state.price,
  /** Listens to the customer, and won't sell for less than was paid. */
  haggler: (state) => {
    const price = haggle(state);
    return state.line[0].wants && price * state.dollars <= state.paid ? null : price;
  },
  /** Knows where the price is heading: fills the drawer before it climbs, and empties it before it falls. */
  reader: (state) => {
    const [{ wants }] = state.line;
    const now = goingPrice(state);
    const next = state.day < DAYS - 1 ? goingPrice({ ...state, day: state.day + 1 }) : now - 20;
    if (wants && next > now + 5 && state.dollars <= 200) return null;
    if (state.reply) return haggle(state);
    if (!wants && next < now - 5) return now - 8;
    return now + (wants ? 6 : -6);
  },
};

/** Plays from a state to the end of its year. */
export function playYear(state, bot, watch = () => {}) {
  let s = state;
  const go = (type, more) => { s = reduce(s, { type, ...more }); watch(s); };
  while (s.step === 'intro') go('beat');
  while (!['done', 'short'].includes(s.step)) {
    if (s.step !== 'deal') { go('next'); continue; }
    const price = BOTS[bot](s);
    if (price !== null) go('price', { by: price - s.price });
    if (!canOffer(s) && !canPass(s)) go('price', { by: 1 }); // Nani wants a profit
    go(price !== null && canOffer(s) || !canPass(s) ? 'offer' : 'pass');
  }
  return s;
}
