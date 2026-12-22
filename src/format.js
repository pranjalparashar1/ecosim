// Number and money formatting. Pure.

const MINUS = '\u2212';

function grouped(n, locale, decimals) {
  const places = decimals ?? (Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2);
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  }).format(n);
}

/** ₹1,80,000 */
export const inr = (n, decimals) =>
  `${n < 0 ? MINUS : ''}₹${grouped(Math.abs(n), 'en-IN', decimals)}`;

/** $10.80 */
export const usd = (n, decimals) =>
  `${n < 0 ? MINUS : ''}$${grouped(Math.abs(n), 'en-US', decimals)}`;

/** $150m */
export const usdMillions = (n) => `${usd(n)}m`;

/** 4,00,000 */
export const count = (n) => grouped(n, 'en-IN', 0);

/** "about 8,18,000" when rounding to the nearest thousand changes the number. */
export function aboutCount(n) {
  const rounded = Math.round(n / 1000) * 1000;
  return rounded === n ? count(n) : `about ${count(rounded)}`;
}

/** "₹6,400 loss" or "₹35,000 profit" */
export const profitWord = (n) => `${inr(Math.abs(n))} ${n < 0 ? 'loss' : 'profit'}`;
