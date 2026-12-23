// The dollar counter's rules. Pure: no DOM, no storage, no clock, no randomness.
// Crowd amounts are in $ million. Rates are rupees per dollar.

export const NORMAL_RATE = 90;

/** Rupees per dollar. Every $10 million of extra demand makes a dollar cost ₹1 more. */
export const rateFor = ({ wanted, offered }) => NORMAL_RATE + (wanted - offered) / 10;

/** What happened to the rupee when $1 moved from `was` to `now`. */
export function rupeeMove(now, was) {
  if (now > was) return 'weaker';
  if (now < was) return 'stronger';
  return 'same';
}
