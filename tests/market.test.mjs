// The market rule and the money it gives. Every number here can be worked out by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NORMAL_RATE, exporterProfit, importerProfit, rateFor, rupeeMove, rupeesFor } from '../src/market.js';
import { inr, usd } from '../src/format.js';

const gold = (goldPrice, rate) => importerProfit({ goldPrice, sellPrice: 10800, rate });
const shirts = (n, rate, price = 10) => exporterProfit({ shirts: n, price, cost: 800, rate });

test('a calm counter charges ₹90 for $1', () => {
  assert.equal(rateFor({ wanted: 100, offered: 100 }), NORMAL_RATE);
  assert.equal(rupeesFor(100, 90), 9000);
  assert.equal(gold(100, 90), 1800);
  assert.equal(shirts(100, 90), 10000);
});

test('every extra $10 million wanted makes $1 cost ₹1 more', () => {
  assert.equal(rateFor({ wanted: 150, offered: 100 }), 95);
  assert.equal(rateFor({ wanted: 100, offered: 60 }), 94);
  assert.equal(rateFor({ wanted: 60, offered: 100 }), 86);
  assert.equal(rateFor({ wanted: 100, offered: 150 }), 85);
});

test('a weak rupee hurts the importer and helps the exporter', () => {
  assert.equal(gold(100, 95), 1300);
  assert.equal(shirts(100, 95), 15000);
  assert.equal(gold(100, 85), 2300);
  assert.equal(shirts(100, 85), 5000);
});

test('dearer gold eats the importer’s profit even at a calm rate', () => {
  assert.equal(gold(110, 90), 900);
});

test('cents and paise never leak floating point', () => {
  assert.equal(rupeesFor(9.5, 95), 902.5);
  assert.equal(shirts(160, 95, 9.5), 16400);
  assert.equal(shirts(100, 94, 9), 4600);
  assert.equal(rupeesFor(0.1 + 0.2, 90), 27);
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
