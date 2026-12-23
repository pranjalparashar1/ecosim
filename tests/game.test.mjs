// Running the counter: money always adds up, watching the line beats standing still, learning who
// comes beats only watching, nothing on screen explains the dollar, and a saved game comes back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CALM, DAYS, EVENTS, FIRST_LINES, FIRST_YEAR, NOTE, PEOPLE, STORY } from '../src/town.js';
import {
  FLAME, HIGHEST, LOWEST, calendar, canMove, face, fairPrice, isNew, newGame, outcome, reduce, restore, shops,
} from '../src/game.js';
import { inr, usd } from '../src/format.js';
import { ITEMS, NEWS, SHOPS } from '../src/pictures.js';
import { BOTS, playYear } from './bots.mjs';

const act = (state, type, more = {}) => reduce(state, { type, ...more });
const start = (seed = 1) => act(act(newGame(seed), 'beat'), 'beat');
const setTo = (state, price) => act(state, 'price', { by: price - state.price });
/** Lets everyone in the line step up, and the night pass. */
function runDay(state) {
  let s = act(state, 'open');
  while (s.line.length && s.step === 'day') s = act(s, 'step');
  return act(s, 'night');
}
const seeds = Array.from({ length: 100 }, (_, i) => i * 31 + 1);

test('Nani leaves, and the first morning has Kabir smiling and Meera frowning at her price', () => {
  assert.ok(isNew(newGame(1)));
  const s = start();
  assert.deepEqual([s.step, s.day, s.price], ['day', 0, 97]);
  assert.deepEqual(s.line.map((p) => [p.name, face(p, s.price)]), [['Kabir', 'happy'], ['Meera', 'sad']]);
  assert.deepEqual(s.line.map((p) => face(p, 90)), ['happy', 'happy']);
  assert.deepEqual(s.line.map((p) => face(p, 80)), ['sad', 'happy'], 'they pull opposite ways');
});

test('a trade moves dollars one way and rupees the other, at the price on the sign', () => {
  const morning = setTo(start(), 90);
  const [kabir, meera] = morning.line;
  const one = act(act(morning, 'open'), 'step');
  assert.deepEqual([one.last.result, one.last.wants], ['served', false]);
  assert.deepEqual([one.dollars, one.rupees], [morning.dollars + kabir.notes * NOTE, morning.rupees - kabir.notes * NOTE * 90]);
  const two = act(one, 'step');
  assert.deepEqual([two.dollars, two.rupees], [one.dollars - meera.notes * NOTE, one.rupees + meera.notes * NOTE * 90]);
  assert.deepEqual(two.book.people, { shirts: 'brings', gold: 'wants' });
});

test('someone who frowns leaves, and the lamp sinks; someone served feeds it', () => {
  const s = act(start(), 'open');
  const kabir = act(s, 'step');
  assert.ok(kabir.flame > s.flame);
  const meera = act(kabir, 'step');
  assert.equal(meera.last.result, 'left');
  assert.ok(meera.flame < kabir.flame);
  assert.equal(meera.dollars, kabir.dollars);
  assert.equal(meera.book.people.gold, undefined, 'the notebook only has people you traded with');
});

test('an empty drawer turns people away, whichever drawer it is', () => {
  const s = setTo(start(), 90);
  const [kabir, meera] = s.line;
  assert.equal(outcome({ ...s, dollars: 0 }, meera), 'dry');
  assert.equal(outcome({ ...s, rupees: 0 }, kabir), 'dry');
  assert.equal(outcome({ ...s, dollars: 0 }, kabir), 'served');
});

test('the sign goes anywhere in the morning, then ₹1 for each person', () => {
  let s = setTo(start(), 85);
  assert.equal(s.price, 85);
  s = act(act(s, 'open'), 'step');
  assert.equal(act(s, 'price', { by: 2 }), s);
  s = act(s, 'price', { by: 1 });
  assert.equal(s.price, 86);
  assert.ok(!canMove(s));
  assert.equal(act(s, 'price', { by: 1 }), s);
  assert.ok(canMove(act(s, 'step')));
  assert.equal(setTo(start(), 500).price, HIGHEST);
  assert.equal(setTo(start(), 1).price, LOWEST);
});

test('a dear dollar grows Kabir’s shop and shrinks Meera’s, and a cheap one the reverse', () => {
  const base = start();
  assert.deepEqual(shops(base), { meera: 2, kabir: 2 });
  assert.deepEqual(shops({ ...base, trend: 98 }), { meera: 0, kabir: 4 });
  assert.deepEqual(shops({ ...base, trend: 82 }), { meera: 4, kabir: 0 });
});

test('news moves the fair price the way it does in the world', () => {
  const quiet = { ...start(), year: 1, day: 5 };
  const with_ = (key) => {
    // Finds a dealt year with only this news in reach of its day.
    for (let seed = 0; seed < 5000; seed++) {
      const s = { ...quiet, seed };
      const news = calendar(s);
      for (let d = 1; d < DAYS - 1; d++) {
        if (news[d] === key && !news[d - 1] && !news[d - 2] && !news[d + 1]) return fairPrice({ ...s, day: d + 1 });
      }
    }
    return assert.fail(`${key} never comes alone`);
  };
  const calm = with_('cricket');
  for (const key of ['scare', 'oilUp', 'wedding', 'phoneAbroad', 'noRain', 'tariff', 'emptyCart', 'storm']) assert.ok(with_(key) > calm, `${key} makes dollars dear`);
  for (const key of ['oilDown', 'shirts', 'harvest', 'coders', 'tourists', 'shares']) assert.ok(with_(key) < calm, `${key} makes dollars cheap`);
});

test('a price held far from the fair one draws the men in hats, and they go when it moves back', () => {
  let s = { ...start(), day: 3, prices: [90, 90, 90], price: 74, dollars: 5000, flame: FLAME };
  s = runDay(s);
  assert.equal(s.hats, 1);
  const [hat] = s.line.filter((p) => p.who === 'hat');
  assert.equal(hat.wants, true, 'they come for dollars that are too cheap');
  assert.equal(face(hat, fairPrice(s)), 'sad');
  const back = runDay(setTo({ ...s, flame: FLAME }, fairPrice(s)));
  assert.equal(back.hats, 0);
});

test('the lamp going out ends the year; try again starts the same year, and keeps the notebook', () => {
  let s = { ...setTo(start(), 97), flame: 1 };
  s = act(act(act(s, 'open'), 'step'), 'step');
  s = s.step === 'out' ? s : act(act({ ...start(), flame: 1, line: [start().line[1]] }, 'open'), 'step');
  assert.deepEqual([s.step, s.flame], ['out', 0]);
  const again = act({ ...s, book: { people: { gold: 'wants' }, news: {} } }, 'next');
  assert.deepEqual([again.step, again.year, again.day], ['day', 0, 0]);
  assert.deepEqual(again.book.people, { gold: 'wants' });
});

test('Diwali leads to another year, and a new game forgets everything', () => {
  const end = seeds.map((seed) => playYear(newGame(seed), 'knower')).find((s) => s.step === 'diwali');
  assert.deepEqual([end.best, end.day], [1, DAYS]);
  const next = act(end, 'next');
  assert.deepEqual([next.year, next.step, next.day], [1, 'day', 0]);
  assert.notDeepEqual(calendar(next), FIRST_YEAR);
  assert.ok(isNew(act(next, 'new')));
});

test('standing still loses, watching the line does better, and knowing who comes does best', () => {
  const share = (bot) => seeds.filter((seed) => playYear(newGame(seed), bot).step === 'diwali').length / seeds.length;
  const [still, fixed, keeper, knower] = ['still', 'fixed', 'keeper', 'knower'].map(share);
  assert.equal(still, 0);
  assert.ok(fixed < 0.5, `one good price all year: ${fixed}`);
  assert.ok(keeper > fixed + 0.2, `watching: ${keeper}`);
  assert.ok(knower > keeper + 0.05, `knowing: ${knower}`);
});

test('nothing on screen explains the dollar, and no line is over eight words', () => {
  const lines = [...STORY.intro, STORY.diwali, STORY.out, ...Object.values(EVENTS).map((e) => e.line)];
  assert.deepEqual(lines.filter((line) => /dollar|rupee|abroad|price|\$|₹/i.test(line)), []);
  assert.deepEqual(lines.filter((line) => line.split(/\s+/).length > 8), []);
});

test('the notebook holds the price from before each piece of news and two days after', () => {
  let s = start();
  for (const price of [91, 92, 94, 96, 97]) s = runDay({ ...setTo(s, price), flame: FLAME, dollars: 5000, rupees: 500000 });
  assert.equal(FIRST_YEAR[2], 'wedding');
  assert.deepEqual(s.book.news.wedding, { from: 92, to: 97 });
});

test('everything that can come or happen is drawn', () => {
  for (const who of Object.keys(PEOPLE)) assert.ok(who === 'hat' || ITEMS[who], who);
  for (const key of Object.keys(EVENTS)) {
    assert.ok(NEWS[key], key);
    for (const who of Object.keys(EVENTS[key].sends)) assert.ok(PEOPLE[who], who);
  }
  for (const key of FIRST_YEAR.filter(Boolean)) assert.ok(EVENTS[key], key);
  for (const { who } of FIRST_LINES.flat()) assert.ok(PEOPLE[who], who);
  assert.equal(FIRST_YEAR.length, DAYS);
  assert.equal(CALM, 90);
  assert.deepEqual([SHOPS.meera.length, SHOPS.kabir.length], [5, 5]);
});

test('moves that make no sense change nothing', () => {
  const intro = newGame(1);
  for (const type of ['open', 'close', 'step', 'night', 'next']) assert.equal(act(intro, type), intro, type);
  assert.equal(act(intro, 'price', { by: 1 }), intro);
  const s = start();
  for (const type of ['beat', 'close', 'step', 'night', 'next']) assert.equal(act(s, type), s, type);
  assert.equal(act(s, 'price', { by: 0.5 }), s);
  assert.throws(() => act(s, 'dance'));
});

test('a saved game comes back, and a broken one is set aside', () => {
  const seen = [newGame(3), act(newGame(3), 'beat')];
  for (const bot of Object.keys(BOTS)) {
    let s = newGame(9);
    for (let y = 0; y < 2; y++) {
      s = playYear(s, bot, (now) => seen.push(now));
      seen.push(s);
      s = act(s, 'next');
    }
  }
  for (const state of seen) assert.deepEqual(restore(JSON.stringify(state)), { ...state, open: false });
  const good = seen.find((s) => s.day === 3);
  for (const broken of [
    'not json', 'null', '[]', { ...good, step: 'later' }, { ...good, day: 99 }, { ...good, day: -1 }, { ...good, price: 9 },
    { ...good, flame: 99 }, { ...good, rupees: 'lots' }, { ...good, line: [{}] }, { ...good, prices: [] }, { ...good, book: null },
    { ...good, book: { people: { nobody: 'wants' }, news: {} } }, { ...good, book: { people: {}, news: { nothing: {} } } },
    { ...good, step: 'intro', beat: 9 }, { ...good, open: 1 },
  ]) {
    assert.equal(restore(typeof broken === 'string' ? broken : JSON.stringify(broken)), null, JSON.stringify(broken).slice(0, 80));
  }
});

test('amounts read the Indian way in rupees and the American way in dollars', () => {
  assert.equal(inr(180000), '₹1,80,000');
  assert.equal(usd(1000), '$1,000');
});
