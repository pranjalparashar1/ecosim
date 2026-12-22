// The story's words and numbers, and the rules for how it may be told.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECISIONS, MARKETS, NOTE, PREDICTIONS, SCREENS, STORIES, boardFor, rateOf } from '../src/story.js';
import { inr } from '../src/format.js';

function strings(value, found = []) {
  if (typeof value === 'string') found.push(value);
  else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, found));
  return found;
}
const everything = strings({ DECISIONS, NOTE, PREDICTIONS, SCREENS, STORIES });
const textOf = (value) => strings(value).join('\n');
const screen = (id) => SCREENS.find((s) => s.id === id);

test('every market gives the rate in the plan', () => {
  const rates = Object.fromEntries(Object.keys(MARKETS).map((m) => [m, Math.round(rateOf(m) * 100) / 100]));
  assert.deepEqual(rates, {
    normal: 90, goldRush: 95, goldRushWithoutYou: 95, goldRushHalfGone: 90.5, rushGrows: 97, rushFades: 92,
    familiesBuyLess: 90, tariff: 94, exportBoom: 85, usRecession: 93,
  });
  assert.equal(MARKETS.goldRush.wanted, 150);
  assert.equal(MARKETS.goldRushHalfGone.wanted, 105);
});

test('the board shows the rupee buying less when it is weaker', () => {
  assert.deepEqual(boardFor({ now: 'goldRush', was: 'normal' }), { now: 95, was: 90, move: 'weaker', buys: 10.53, bought: 11.11 });
});

test('decision results match the plan', () => {
  const outcome = (decision, id) => textOf(DECISIONS[decision].choices.find((c) => c.id === id).outcome);
  const expected = [
    ['buyGold', 'all', ['₹35,000 profit']],
    ['buyGold', 'half', ['₹17,500 profit']],
    ['buyGold', 'wait', ['₹6,400 loss', '₹1,23,200 profit', '₹10,864', '₹9,568', '$170m', '$120m']],
    ['haggle', 'keep', ['₹1,50,000 profit']],
    ['haggle', 'cut', ['₹1,64,000 profit', '₹1,02,500 profit', '₹902.50']],
    ['tariffAnswer', 'hold', ['₹84,000 profit', '40%']],
    ['tariffAnswer', 'cut', ['₹46,000 profit', '$10.80']],
    ['tariffAnswer', 'british', ['₹93,200 profit']],
  ];
  for (const [decision, id, parts] of expected) {
    for (const part of parts) assert.ok(outcome(decision, id).includes(part), `${decision}/${id} shows ${part}`);
  }
});

test('result screens show the plan’s numbers', () => {
  const expected = {
    's1-1-result': ['₹1,80,000', '₹1,800'],
    's1-3-result': ['₹9,000', '₹9,900', '₹900 more', '₹10,450', '₹550 more'],
    's1-4-decide': ['₹1,800', '₹350'],
    's1-5-market': ['$11,000', '₹95.00', '$105m', '₹90.50'],
    's1-6-result': ['4,00,000', 'about 8,18,000', 'about 3,64,000', '$90m', '₹10,450', '₹9,900'],
    's2-1-result': ['₹50,000', '₹900', '₹950', '₹1,00,000', '₹1,50,000'],
    's2-5-result': ['₹84,000', '₹60,000', '₹40,000 less', '₹24,000 more'],
    'end-both': ['₹9,000', '₹10,450', '₹9,400', '₹84,000'],
  };
  for (const [id, parts] of Object.entries(expected)) {
    for (const part of parts) assert.ok(textOf(screen(id)).includes(part), `${id} shows ${part}`);
  }
  assert.match(PREDICTIONS.exportBoom.reason, /₹85.*stronger.*₹8,500.*₹850.*₹50,000/s);
  assert.match(PREDICTIONS.usRecession.reason, /₹93.*weaker.*₹91,000.*₹1,00,000/s);
});

test('no line says that a rate rose or fell', () => {
  for (const line of everything) {
    assert.doesNotMatch(line, /\brates?\b[^.]*\b(up|down|rose|rises?|fell|falls?|moved?|moves|higher|lower|increased?|decreased?)\b/i, line);
  }
});

test('"$1 now costs" always says what it was', () => {
  for (const line of everything.filter((l) => l.includes('$1 now costs'))) assert.match(line, /\$1 now costs ₹[\d.]+\. It was ₹[\d.]+\./, line);
});

test('no punishing words, straight quotes or em dashes', () => {
  for (const line of everything.filter((l) => !l.startsWith('http'))) {
    assert.doesNotMatch(line, /\b(wrong|incorrect|failed)\b|["'—]/i, line);
  }
});

test('every answer is one of its choices, and every reference exists', () => {
  for (const [id, prediction] of Object.entries(PREDICTIONS)) {
    for (const part of prediction.parts) assert.ok(part.choices.some((c) => c.id === part.answer), id);
    for (const market of [prediction.before, prediction.after].filter(Boolean)) {
      assert.ok(MARKETS[market.now] && MARKETS[market.was], id);
    }
  }
  const ids = SCREENS.map((s) => s.id);
  assert.equal(new Set(ids).size, ids.length, 'screen ids are unique');
  for (const s of SCREENS) {
    if (s.predict) assert.ok(PREDICTIONS[s.predict], s.id);
    if (s.decide ?? s.outcomeOf) assert.ok(DECISIONS[s.decide ?? s.outcomeOf], s.id);
    assert.ok(s.next, `${s.id} names its main button`);
  }
});

test('the export boom offers ₹85, ₹90 and ₹95', () => {
  assert.deepEqual(PREDICTIONS.exportBoom.parts[0].choices.map((c) => c.label), [inr(85), inr(90), inr(95)]);
});
