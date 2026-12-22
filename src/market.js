// The dollar counter's rules. Pure: no DOM, no storage, no clock, no randomness.
// Crowd amounts are in $ million. Rates are rupees per dollar.

export const NORMAL_RATE = 90;
const MILLION = 1_000_000;

// Money is kept to the paisa so that floating point never leaks into a result.
const paise = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

/** Rupees per dollar. Every $10 million of extra demand makes a dollar cost ₹1 more. */
export function rateFor({ wanted, offered }) {
  return NORMAL_RATE + (wanted - offered) / 10;
}

/** What happened to the rupee when $1 moved from `was` to `now`. Compared to the paisa. */
export function rupeeMove(now, was) {
  const diff = paise(now) - paise(was);
  if (diff > 0) return 'weaker';
  if (diff < 0) return 'stronger';
  return 'unchanged';
}

export const dollarsFor = (rupees, rate) => paise(rupees / rate);
export const rupeesFor = (dollars, rate) => paise(dollars * rate);

export function importerProfit({ units, sellPrice, goldPrice, rate }) {
  return paise(units * (sellPrice - rupeesFor(goldPrice, rate)));
}

export function exporterProfit({ shirts, price, rate, cost }) {
  return paise(shirts * (rupeesFor(price, rate) - cost));
}

export const withTariff = (price, tariff) => paise(price * (1 + tariff));

/** How many units a dollar bill (in $ million) buys. */
export const unitsBought = (billMillions, goldPrice) => (billMillions * MILLION) / goldPrice;

/** The crowd without one small buyer, who needed `dollars`. */
export const crowdWithout = (crowd, dollars) => ({
  wanted: crowd.wanted - dollars / MILLION,
  offered: crowd.offered,
});
