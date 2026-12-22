// Number formatting. Pure.

function grouped(n, locale) {
  const places = Number.isInteger(n) ? 0 : 2;
  return new Intl.NumberFormat(locale, { minimumFractionDigits: places, maximumFractionDigits: places }).format(n);
}

/** ₹1,80,000, and −₹500 for a loss */
export const inr = (n) => `${n < 0 ? '−' : ''}₹${grouped(Math.abs(n), 'en-IN')}`;

/** $9.50 */
export const usd = (n) => `$${grouped(n, 'en-US')}`;
