// Running the counter: the first two days teach one thing at a time, money always adds up, listening
// beats tapping, reading the news beats only listening, and nothing on screen says why the price moves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DAYS, EVENTS, FIRST_LINES, FIRST_YEAR, GOALS, SAYS, PEOPLE, REPLIES } from '../src/town.js';
import {
  HIGHEST, LOWEST, TRIES, amount, calendar, canMove, canOffer, canPass, goalOf, goingPrice, introLines, isNew, lesson, newGame, reduce, restore, shops,
} from '../src/game.js';
import { inr, usd } from '../src/format.js';
import { GOAL_ICONS, ITEMS, NEWS, SHOPS } from '../src/pictures.js';
import { BOTS, playYear } from './bots.mjs';

const act = (state, type, more = {}) => reduce(state, { type, ...more });
const setTo = (state, price) => act(state, 'price', { by: price - state.price });
const offer = (state, price) => act(setTo(state, price), 'offer');
/** The first customer of the first day. */
const start = (seed = 1) => SAYS.intro.reduce((s) => act(s, 'beat'), newGame(seed));
/** A day with Nani gone and a customer of our choosing at the counter. */
const facing = (person, more = {}) => ({
  ...start(), taught: true, day: 4, prices: [90, 90, 90, 90], dollars: 300, paid: 25500, ...more,
  line: [{ id: 1, who: person.wants ? 'gold' : 'shirts', notes: 1, ...person }, { id: 2, who: 'trip', wants: true, notes: 1, limit: 95 }],
});
const seeds = Array.from({ length: 100 }, (_, i) => i * 31 + 1);

test('the first day brings one person and one control at a time', () => {
  assert.ok(isNew(newGame(1)));
  const kabir = start();
  assert.deepEqual([kabir.step, kabir.line[0].name, lesson(kabir), kabir.dollars], ['deal', 'Kabir', 'buy', 0]);
  assert.deepEqual([canMove(kabir), canOffer(kabir), canPass(kabir)], [false, true, false]);
  const meera = act(kabir, 'offer');
  assert.deepEqual([meera.line[0].name, lesson(meera), meera.dollars], ['Meera', 'sell', 100]);
  assert.deepEqual([canMove(meera), canOffer(meera), canPass(meera)], [true, false, false], 'she can be asked for more, and must be');
  assert.ok(canOffer(setTo(meera, 86)));
  const evening = offer(meera, 90);
  assert.deepEqual([evening.step, evening.saved, evening.today, evening.dollars], ['evening', 500, 500, 0]);
  const second = act(evening, 'next');
  assert.deepEqual([second.day, second.step, lesson(second)], [1, 'deal', 'less']);
});

test('nobody walks out while Nani is teaching, and she goes on the third morning', () => {
  let s = act(start(), 'offer');
  for (let i = 0; i < 9; i++) s = offer(s, 120 - i);
  assert.deepEqual([s.line[0].name, s.reply], ['Meera', 'far']);
  s = act(offer(s, 90), 'next');
  while (s.step === 'deal') s = canOffer(s) ? offer(s, s.line[0].limit) : act(s, 'pass');
  s = act(s, 'next');
  assert.deepEqual([s.day, s.step, s.taught, calendar(s)[s.day]], [2, 'morning', true, null]);
  assert.ok(canPass(act(s, 'next')));
});

test('buying takes rupees from the drawer, and selling puts them back and saves the rest', () => {
  const buying = facing({ wants: false, limit: 80 }, { dollars: 100, paid: 9000 });
  const bought = offer(buying, 84);
  assert.deepEqual([bought.dollars, bought.paid, bought.rupees, bought.saved], [200, 17400, buying.rupees - 8400, 0]);
  const sold = offer({ ...bought, line: facing({ wants: true, limit: 99 }).line }, 95);
  assert.deepEqual([sold.dollars, sold.paid, sold.rupees, sold.saved], [100, 8700, bought.rupees + 8700, 800]);
  assert.deepEqual([sold.last.cost, sold.last.price, sold.last.earned], [87, 95, 800]);
});

test('a loss comes out of the savings, then the drawer', () => {
  const s = facing({ wants: true, limit: 99 }, { dollars: 100, paid: 9000, saved: 300 });
  const after = offer(s, 80);
  assert.deepEqual([after.saved, after.today, after.rupees], [0, -1000, s.rupees + 9000 - 700]);
});

test('no money is made or lost except across the counter', () => {
  for (const bot of Object.keys(BOTS)) {
    let before = null;
    playYear(newGame(7), bot, (s) => {
      if (before && before.year === s.year && before.step === 'deal') {
        const traded = s.last?.price && s.line.length < before.line.length ? (s.dollars - before.dollars) * s.last.price : 0;
        assert.equal(s.rupees + s.saved, before.rupees + before.saved - traded);
        assert.ok(s.rupees >= 0 && s.dollars >= 0 && s.paid >= 0);
      }
      before = s;
    });
  }
});

test('a customer says how far off a price is, and leaves after the third', () => {
  const wanter = facing({ wants: true, limit: 90 });
  assert.deepEqual([91, 93, 94, 98, 99, 120].map((p) => offer(wanter, p).reply), ['little', 'little', 'much', 'much', 'far', 'far']);
  const bringer = facing({ wants: false, limit: 90 });
  assert.deepEqual([89, 82, 70].map((p) => offer(bringer, p).reply), ['little', 'much', 'far']);
  let s = wanter;
  for (let i = 1; i < TRIES; i++) { s = offer(s, 95); assert.equal(s.tries, i); }
  s = offer(s, 95);
  assert.deepEqual([s.last.result, s.line.length, s.dollars, s.tries], ['gone', 1, wanter.dollars, 0]);
});

test('how gladly they take it shows how much more they would have borne', () => {
  const wanter = facing({ wants: true, limit: 95 });
  assert.deepEqual([86, 92, 95].map((p) => offer(wanter, p).last.result), ['glad', 'fine', 'just']);
});

test('a short drawer covers what it can, and an empty one can only say no', () => {
  assert.equal(amount(facing({ wants: true, limit: 95, notes: 2 }, { dollars: 100, paid: 8500 })), 100);
  const none = facing({ wants: true, limit: 95 }, { dollars: 0, paid: 0 });
  assert.deepEqual([amount(none), canOffer(none), canPass(none)], [0, false, true]);
  assert.equal(act(none, 'pass').last.result, 'refused');
  const poor = facing({ wants: false, limit: 80 }, { rupees: 8000 });
  assert.equal(amount(setTo(poor, 85)), 0);
  assert.equal(amount(setTo(poor, 80)), 100);
});

test('the next price starts from the last one that worked', () => {
  const s = offer(facing({ wants: true, limit: 95 }), 93);
  assert.deepEqual([s.line[0].wants, s.price], [true, 93]);
  assert.equal(setTo(s, 500).price, HIGHEST);
  assert.equal(setTo(s, 1).price, LOWEST);
});

test('a dear dollar grows Kabir’s shop and shrinks Meera’s, and a cheap one the reverse', () => {
  const base = start();
  assert.deepEqual(shops(base), { meera: 2, kabir: 2 });
  assert.deepEqual(shops({ ...base, trend: 98 }), { meera: 0, kabir: 4 });
  assert.deepEqual(shops({ ...base, trend: 82 }), { meera: 4, kabir: 0 });
});

test('news moves the going price the way it does in the world', () => {
  const with_ = (key) => {
    // Finds a dealt year with only this news in reach of its day.
    for (let seed = 0; seed < 5000; seed++) {
      const s = { ...start(), year: 1, trend: 92, seed };
      const news = calendar(s);
      for (let d = 1; d < DAYS - 1; d++) {
        if (news[d] === key && !news[d - 1] && !news[d - 2] && !news[d + 1]) return goingPrice({ ...s, day: d + 1 });
      }
    }
    return assert.fail(`${key} never comes alone`);
  };
  const calm = with_('cricket');
  for (const key of ['scare', 'oilUp', 'wedding', 'phoneAbroad', 'noRain', 'tariff', 'emptyCart', 'storm']) assert.ok(with_(key) > calm, `${key} makes dollars dear`);
  for (const key of ['oilDown', 'shirts', 'harvest', 'coders', 'tourists', 'shares']) assert.ok(with_(key) < calm, `${key} makes dollars cheap`);
});

test('paying for the goal ends the year at once, and the next year keeps the drawer', () => {
  const s = facing({ wants: true, limit: 99 }, { saved: GOALS[0].cost - 500 });
  const done = offer(s, 95);
  assert.deepEqual([done.step, done.saved], ['done', GOALS[0].cost + 500]);
  const next = act(done, 'next');
  assert.deepEqual([next.year, next.step, next.day, next.saved, next.dollars, next.rupees], [1, 'intro', 0, 500, done.dollars, done.rupees]);
  assert.deepEqual([goalOf(next).key, introLines(next).length], ['board', 1]);
  assert.notDeepEqual(calendar(next), FIRST_YEAR);
  assert.ok(isNew(act(next, 'new')), 'a new game forgets everything');
});

test('Diwali with too little saved means trying the same year again, without the lessons', () => {
  const end = playYear(newGame(1), 'tapper');
  assert.deepEqual([end.step, end.day], ['short', DAYS]);
  const again = act(end, 'next');
  assert.deepEqual([again.step, again.year, again.day, again.saved, again.dollars, lesson(again)], ['deal', 0, 0, 0, 0, null]);
  assert.deepEqual(again.book, end.book);
});

test('only tapping loses, listening does better, and reading the news does best', () => {
  const share = (bot) => seeds.filter((seed) => playYear(newGame(seed), bot).step === 'done').length / seeds.length;
  const [tapper, haggler, reader] = ['tapper', 'haggler', 'reader'].map(share);
  assert.equal(tapper, 0);
  assert.ok(haggler > 0.6 && haggler < 0.9, `listening: ${haggler}`);
  assert.ok(reader > haggler + 0.1, `reading the news: ${reader}`);
});

test('everything said is short, and nothing says why the price moves', () => {
  const news = Object.values(EVENTS).map((e) => e.line);
  const said = [
    ...news, ...Object.values(PEOPLE).map((p) => p.says), ...Object.values(SAYS).flat(),
    ...GOALS.flatMap((g) => [g.bought, g.ask]).filter(Boolean), ...Object.values(REPLIES).flatMap((r) => (typeof r === 'string' ? r : Object.values(r))),
  ];
  assert.deepEqual(said.filter((line) => line.split(/\s+/).length > 8), []);
  assert.deepEqual(said.filter((line) => /because|\bso\b|demand|supply|market|strong|weak|\brises?\b|\bfalls?\b|wrong|incorrect|failed/i.test(line)), []);
  assert.deepEqual(news.filter((line) => /dollar|rupee|abroad|price|\$|₹/i.test(line)), []);
});

test('the notebook holds the price from before each piece of news and two days after', () => {
  let s = { ...start(), taught: true };
  for (const price of [91, 92, 94, 95, 96, 97]) {
    s = act(offer({ ...s, step: 'deal', line: [{ id: 1, who: 'shirts', wants: false, notes: 1, limit: 60 }], rupees: 50000 }, price), 'next');
  }
  assert.equal(FIRST_YEAR[3], 'wedding');
  assert.deepEqual(s.book.news.wedding, { from: 94, to: 97 });
  assert.deepEqual(s.book.people, { shirts: 'brings' });
});

test('everything that can come or happen is drawn', () => {
  for (const who of Object.keys(PEOPLE)) assert.ok(ITEMS[who], who);
  for (const key of Object.keys(EVENTS)) {
    assert.ok(NEWS[key], key);
    for (const who of Object.keys(EVENTS[key].sends)) assert.ok(PEOPLE[who], who);
  }
  for (const { key } of GOALS) assert.ok(GOAL_ICONS[key], key);
  for (const key of FIRST_YEAR.filter(Boolean)) assert.ok(EVENTS[key], key);
  for (const { who } of FIRST_LINES.flat()) assert.ok(PEOPLE[who], who);
  assert.equal(FIRST_YEAR.length, DAYS);
  assert.deepEqual([SHOPS.meera.length, SHOPS.kabir.length], [5, 5]);
});

test('moves that make no sense change nothing', () => {
  const intro = newGame(1);
  for (const type of ['offer', 'pass', 'next']) assert.equal(act(intro, type), intro, type);
  assert.equal(act(intro, 'price', { by: 1 }), intro);
  const s = facing({ wants: true, limit: 95 });
  for (const type of ['beat', 'next']) assert.equal(act(s, type), s, type);
  assert.equal(act(s, 'price', { by: 0.5 }), s);
  assert.throws(() => act(s, 'dance'));
});

test('a saved game comes back, and a broken one is set aside', () => {
  const seen = [newGame(3)];
  for (const bot of Object.keys(BOTS)) {
    let s = newGame(9);
    for (let y = 0; y < 3; y++) {
      s = playYear(s, bot, (now) => seen.push(now));
      s = act(s, 'next');
      seen.push(s);
    }
  }
  for (const state of seen) assert.deepEqual(restore(JSON.stringify(state)), { ...state, last: null });
  const good = seen.find((s) => s.day === 3 && s.step === 'deal');
  for (const broken of [
    'not json', 'null', '[]', { ...good, step: 'later' }, { ...good, day: 99 }, { ...good, day: -1 }, { ...good, price: 9 },
    { ...good, saved: -4 }, { ...good, rupees: 'lots' }, { ...good, line: [{}] }, { ...good, line: [] }, { ...good, prices: [] }, { ...good, book: null },
    { ...good, book: { people: { nobody: 'wants' }, news: {} } }, { ...good, book: { people: {}, news: { nothing: {} } } },
    { ...good, step: 'intro', beat: 9 }, { ...good, taught: 1 }, { ...good, usual: null }, { ...good, reply: 'maybe' },
  ]) {
    assert.equal(restore(typeof broken === 'string' ? broken : JSON.stringify(broken)), null, JSON.stringify(broken).slice(0, 80));
  }
});

test('amounts read the Indian way in rupees and the American way in dollars', () => {
  assert.equal(inr(180000), '₹1,80,000');
  assert.equal(usd(1000), '$1,000');
});
