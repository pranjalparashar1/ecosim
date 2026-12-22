// Section 9 of the plan: the formulas must give exactly these results.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exporterProfit, importerProfit, rateFor, rupeeMove, rupeesFor, withTariff } from '../src/market.js';
import { aboutCount, count, inr, profitWord, usd, usdMillions } from '../src/format.js';

const gold = (goldPrice, rate) => importerProfit({ units: 100, sellPrice: 10800, goldPrice, rate });
const shirts = (n, rate, price = 10) => exporterProfit({ shirts: n, price, rate, cost: 800 });

test('normal day', () => {
  const rate = rateFor({ wanted: 100, offered: 100 });
  assert.equal(rate, 90);
  assert.equal(rupeesFor(100, rate), 9000);
  assert.equal(gold(100, rate), 180000);
  assert.equal(shirts(1000, rate), 100000);
});

test('gold rush', () => {
  const rate = rateFor({ wanted: 150, offered: 100 });
  assert.equal(rate, 95);
  assert.equal(rupeesFor(110, rate), 10450);
  assert.equal(gold(110, rate), 35000);
  assert.equal(shirts(1000, rate), 150000);
});

test('the rush grows', () => {
  const rate = rateFor({ wanted: 170, offered: 100 });
  assert.equal(rate, 97);
  assert.equal(rupeesFor(112, rate), 10864);
  assert.equal(gold(112, rate), -6400);
});

test('the rush fades', () => {
  const rate = rateFor({ wanted: 120, offered: 100 });
  assert.equal(rate, 92);
  assert.equal(rupeesFor(104, rate), 9568);
  assert.equal(gold(104, rate), 123200);
});

test('half the gold importers leave', () => {
  assert.equal(rateFor({ wanted: 105, offered: 100 }), 90.5);
});

test('dearer gold, fewer units bought', () => {
  const rate = rateFor({ wanted: 100, offered: 100 });
  assert.equal(rate, 90);
  assert.equal(rupeesFor(110, rate), 9900);
});

test('tariff', () => {
  const rate = rateFor({ wanted: 100, offered: 60 });
  assert.equal(rate, 94);
  assert.equal(shirts(600, rate), 84000);
  assert.equal(shirts(1000, rate, 9), 46000);
  assert.equal(shirts(600, rate) + shirts(200, rate, 9), 93200);
  assert.equal(shirts(600, 90), 60000);
  assert.equal(withTariff(10, 0.2), 12);
  assert.equal(withTariff(9, 0.2), 10.8);
});

test('export boom', () => {
  const rate = rateFor({ wanted: 100, offered: 150 });
  assert.equal(rate, 85);
  assert.equal(rupeesFor(100, rate), 8500);
  assert.equal(shirts(1000, rate), 50000);
});

test('US recession', () => {
  const rate = rateFor({ wanted: 100, offered: 70 });
  assert.equal(rate, 93);
  assert.equal(shirts(700, rate), 91000);
});

test('the haggle over $9.50', () => {
  assert.equal(shirts(1600, 95, 9.5), 164000);
  assert.equal(shirts(1000, 95, 9.5), 102500);
});

test('a dearer dollar is a weaker rupee', () => {
  assert.equal(rupeeMove(95, 90), 'weaker');
  assert.equal(rupeeMove(85, 90), 'stronger');
  assert.equal(rupeeMove(90, 90), 'unchanged');
  assert.equal(rupeeMove(94.9989, 95), 'unchanged');
});

test('Indian grouping and money words', () => {
  assert.equal(inr(180000), '₹1,80,000');
  assert.equal(inr(90.5), '₹90.50');
  assert.equal(inr(94.9989, 2), '₹95.00');
  assert.equal(inr(-6400), '\u2212₹6,400');
  assert.equal(profitWord(-6400), '₹6,400 loss');
  assert.equal(usd(10.8), '$10.80');
  assert.equal(usd(11000), '$11,000');
  assert.equal(usdMillions(150), '$150m');
  assert.equal(count(400000), '4,00,000');
  assert.equal(aboutCount(90e6 / 110), 'about 8,18,000');
  assert.equal(aboutCount(40e6 / 110), 'about 3,64,000');
  assert.equal(aboutCount(400000), '4,00,000');
});
