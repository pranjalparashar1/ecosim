// The dollar counter's rules. Pure: no DOM, no storage, no clock, no randomness.
// Crowd amounts are in $ million. Rates are rupees per dollar.

export const NORMAL_RATE = 90;

// Money is kept to the paisa so that floating point never leaks into a result.
const paise = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Rupees per dollar. Every $10 million of extra demand makes a dollar cost ₹1 more. */
export const rateFor = ({ wanted, offered }) => NORMAL_RATE + (wanted - offered) / 10;

/** What happened to the rupee when $1 moved from `was` to `now`. */
export function rupeeMove(now, was) {
  if (now > was) return 'weaker';
  if (now < was) return 'stronger';
  return 'same';
}

export const rupeesFor = (dollars, rate) => paise(dollars * rate);

/** Rupees left after buying gold in dollars and selling it at a price fixed in rupees. */
export const importerProfit = ({ goldPrice, sellPrice, rate }) => paise(sellPrice - rupeesFor(goldPrice, rate));

/** Rupees left after selling shirts in dollars and paying for them in rupees. */
export const exporterProfit = ({ shirts, price, cost, rate }) => paise(shirts * (rupeesFor(price, rate) - cost));
