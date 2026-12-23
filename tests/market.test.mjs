// The market rule, and how money is written. Every number here can be worked out by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NORMAL_RATE, rateFor, rupeeMove } from '../src/market.js';
import { inr, usd } from '../src/format.js';

test('a calm counter charges ₹90 for $1', () => {
  assert.equal(rateFor({ wanted: 100, offered: 100 }), NORMAL_RATE);
  assert.equal(NORMAL_RATE, 90);
});

test('every extra $10 million wanted makes $1 cost ₹1 more', () => {
  assert.equal(rateFor({ wanted: 150, offered: 100 }), 95);
  assert.equal(rateFor({ wanted: 100, offered: 60 }), 94);
  assert.equal(rateFor({ wanted: 60, offered: 100 }), 86);
  assert.equal(rateFor({ wanted: 100, offered: 150 }), 85);
});

test('which way the rupee moved', () => {
  assert.equal(rupeeMove(95, 90), 'weaker');
  assert.equal(rupeeMove(85, 90), 'stronger');
  assert.equal(rupeeMove(90, 90), 'same');
});

test('amounts read the Indian way in rupees and the American way in dollars', () => {
  assert.equal(inr(180000), '₹1,80,000');
  assert.equal(inr(-500), '−₹500');
  assert.equal(inr(902.5), '₹902.50');
  assert.equal(usd(1000), '$1,000');
  assert.equal(usd(9.5), '$9.50');
});
