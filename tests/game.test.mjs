// Playing the game: money always adds up, the target can be missed, reading the news pays,
// every line stays short, and a saved game comes back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, CHAPTER_ORDER, EVENTS, NOTE, ROLES } from '../src/days.js';
import {
  asked, buyCost, calendar, face, goalOf, missing, moods, newGame, newsOf, noteOf, orderCopy, people,
  rateBefore, rateOf, reduce, restore, roleOf, sellPay, shortBy, whisper, won, worth,
} from '../src/game.js';
import { NEWS } from '../src/pictures.js';
import { BOTS } from './bots.mjs';

const act = (state, type, more = {}) => reduce(state, { type, ...more });
const pastIntro = (state) => {
  let s = state;
  while (s.step === 'intro') s = act(s, 'beat');
  return s;
};
const start = (chapter, seed = 1) => pastIntro(act(newGame(seed), 'chapter', { chapter }));

/** Plays one chapter, or one festival, to its end. `seen` holds every state on the way. */
function playOut(state, bot, seen = []) {
  let s = state;
  while (s.step === 'play') {
    s = BOTS[bot](s);
    seen.push(s);
    s = act(s, 'sleep');
    seen.push(s);
  }
  return s;
}

const middle = (numbers) => numbers.sort((a, b) => a - b)[Math.floor(numbers.length / 2)];
const seeds = Array.from({ length: 150 }, (_, i) => i * 37 + 1);

test('Meera opens her shop with ₹30,000, one customer and a calm sign', () => {
  const game = newGame(42);
  assert.deepEqual([game.chapter, game.step, game.day, game.rupees, game.dollars], ['meera', 'intro', 0, 30000, 0]);
  const shop = pastIntro(game);
  assert.equal(shop.step, 'play');
  assert.equal(shop.orders.length, 1);
  assert.deepEqual([shop.orders[0].dollars, rateOf(shop), rateBefore(shop)], [100, 90, 90]);
});

test('each buy costs the sign’s price, and makes the next dollar cost ₹1 more', () => {
  const shop = start('meera');
  const one = act(shop, 'buy');
  assert.deepEqual([one.rupees, one.dollars, rateOf(one)], [21000, 100, 91]);
  const two = act(one, 'buy');
  assert.deepEqual([two.rupees, two.dollars, rateOf(two)], [11900, 200, 92]);
  assert.deepEqual([people(two).wanted, people(two).offered], [8, 6]);
});

test('selling straight back undoes a buy, so a slip costs nothing', () => {
  const shop = start('meera');
  const back = act(act(shop, 'buy'), 'sell');
  assert.deepEqual([back.rupees, back.dollars, rateOf(back)], [30000, 0, 90]);
  const twice = act(act(act(act(shop, 'buy'), 'buy'), 'sell'), 'sell');
  assert.equal(twice.rupees, 30000);
});

test('your own pull on the price fades by two people a night', () => {
  let shop = start('meera');
  for (let i = 0; i < 3; i++) shop = act(shop, 'buy');
  assert.equal(rateOf(shop), 93);
  shop = act(shop, 'sleep');
  assert.equal(shop.push, 1);
  assert.equal(rateBefore(shop), 93);
});

test('money runs out', () => {
  let shop = start('meera');
  for (let i = 0; i < 10; i++) shop = act(shop, 'buy');
  assert.equal(shop.dollars, 300);
  assert.ok(shop.rupees < buyCost(shop));
  assert.equal(act(shop, 'buy'), shop);
});

test('Meera’s customer is served from dollars in hand, and pays in rupees', () => {
  const shop = start('meera');
  const [order] = shop.orders;
  assert.equal(missing(shop, order), 100);
  assert.equal(act(shop, 'serve', { id: order.id }), shop, 'nothing happens without the dollars');
  const sold = act(act(shop, 'buy'), 'serve', { id: order.id });
  assert.deepEqual([sold.dollars, sold.rupees, sold.orders.length], [0, 21000 + order.rupees, 0]);
});

test('Kabir pays to make shirts, and the dollars land two days later', () => {
  const shop = start('kabir');
  const [order] = shop.orders;
  const sent = act(shop, 'serve', { id: order.id });
  assert.deepEqual([sent.rupees, sent.dollars, sent.due], [30000 - order.rupees, 0, [{ dollars: order.dollars, days: 2 }]]);
  const tomorrow = act(sent, 'sleep');
  assert.equal(tomorrow.dollars, 0);
  const landed = act(tomorrow, 'sleep');
  assert.deepEqual([landed.dollars, landed.due], [order.dollars, []]);
  const sold = act(landed, 'sell');
  assert.equal(sold.rupees, landed.rupees + sellPay(landed));
});

test('a smile can be asked for more, a frown can’t, and one ask too many sends them off', () => {
  const shop = start('meera');
  const patient = { ...shop, orders: [{ ...shop.orders[0], rupees: 9700, limit: 2 }] };
  const { id } = patient.orders[0];
  assert.equal(face(patient.orders[0]), 'happy');
  const once = act(patient, 'ask', { id });
  assert.deepEqual([once.orders[0].rupees, face(once.orders[0])], [10200, 'flat']);
  const twice = act(once, 'ask', { id });
  assert.equal(face(twice.orders[0]), 'sad');
  assert.deepEqual(act(twice, 'ask', { id }).orders, [], 'they walk off');
  assert.equal(face({ limit: 0, asks: 0, rupees: 9800 }), 'flat', 'some hide it');
  assert.equal(asked(start('kabir'), start('kabir').orders[0]).dollars, 105);
});

test('customers who wait too long leave', () => {
  let shop = start('meera');
  const [{ id, left }] = shop.orders;
  for (let i = 0; i < left; i++) shop = act(shop, 'sleep');
  assert.ok(!shop.orders.some((o) => o.id === id));
});

test('news reaches the counter over the next days, then fades', () => {
  let shop = start('meera'); // Its first story: a scare breaks on the second day.
  const rates = [rateOf(shop)];
  for (let i = 0; i < 3; i++) { shop = act(shop, 'sleep'); rates.push(rateOf(shop)); }
  assert.equal(calendar(shop).news[1], 'scare');
  assert.deepEqual(rates, [90, 90, 95, 98]);
});

test('doing nothing misses every target', () => {
  for (const id of CHAPTER_ORDER) {
    const end = playOut(start(id), 'idle');
    assert.deepEqual([end.step, end.rupees, won(end)], ['end', ROLES[roleOf(end)].rupees, false], id);
  }
});

test('the first time round, taking every customer usually falls short and reading the news usually gets there', () => {
  for (const id of ['meera', 'kabir']) {
    const share = (bot) => seeds.filter((seed) => won(playOut(start(id, seed), bot))).length / seeds.length;
    assert.ok(share('simple') < 0.5, `${id}, simple: ${share('simple')}`);
    assert.ok(share('reader') > 0.6, `${id}, reader: ${share('reader')}`);
  }
});

test('with new news, reading it still beats not reading it', () => {
  for (const id of ['meera', 'kabir']) {
    const again = (bot) => middle(seeds.map((seed) => playOut({ ...start(id, seed), tries: { [id]: 1 } }, bot).rupees));
    assert.ok(again('reader') > again('simple'), `${id}: ${again('reader')} against ${again('simple')}`);
  }
});

test('every rupee is accounted for at the festival', () => {
  const last = { ...start('kabir'), day: CHAPTERS.kabir.days - 1, rates: Array(9).fill(90), dollars: 200, due: [{ dollars: 100, days: 2 }] };
  const end = act(last, 'sleep');
  assert.deepEqual([end.step, end.dollars, end.due, end.orders], ['end', 0, [], []]);
  assert.equal(end.rupees, 30000 + 300 * (rateOf(end) - 1));
  assert.equal(end.best.kabir, end.rupees);
  assert.equal(worth(end), end.rupees);
});

test('missing the target tries the story again with new news; meeting it moves on', () => {
  const lost = playOut(start('meera'), 'idle');
  assert.equal(shortBy(lost), '₹15,000 short of the goal.');
  const again = act(lost, 'next');
  assert.deepEqual([again.chapter, again.step, again.rupees, again.tries], ['meera', 'play', 30000, { meera: 1 }]);
  assert.notDeepEqual(calendar(again).news, CHAPTERS.meera.news);
  const met = act({ ...lost, rupees: goalOf(lost) }, 'next');
  assert.deepEqual([met.chapter, met.step], ['kabir', 'intro']);
});

test('leaving a story halfway doesn’t use up its first news', () => {
  const left = act(act(start('meera'), 'sleep'), 'chapter', { chapter: 'kabir' });
  const back = act(left, 'chapter', { chapter: 'meera' });
  assert.deepEqual(calendar(back).news, CHAPTERS.meera.news);
});

test('“Any day” raises the target each festival and swaps shops, until one is missed', () => {
  let s = start('anyday');
  assert.deepEqual([goalOf(s), roleOf(s)], [38000, 'importer']);
  const end = playOut(s, 'idle');
  s = act({ ...end, rupees: 40000 }, 'next');
  assert.deepEqual([goalOf(s), roleOf(s), s.round, s.step], [39500, 'exporter', 1, 'play']);
  const over = act(playOut(s, 'idle'), 'next');
  assert.deepEqual([over.round, over.step], [0, 'play']);
});

test('the news deals no story twice, and rumours are more often right than wrong', () => {
  let [right, wrong] = [0, 0];
  for (const seed of seeds) {
    const { news, rumours } = calendar({ ...start('anyday', seed) });
    const told = news.filter(Boolean);
    assert.equal(new Set(told).size, told.length);
    rumours.forEach((key, d) => { if (key) news[d + 1] === key ? right++ : wrong++; });
  }
  const share = right / (right + wrong);
  assert.ok(share > 0.5 && share < 0.85, String(share));
});

test('no line asks more than eight words of the player', () => {
  const lines = Object.values(EVENTS).flatMap((e) => [e.news, `They whisper of ${e.rumour}.`]);
  for (const id of CHAPTER_ORDER) {
    const { title, intro, won: glad, lost, next } = CHAPTERS[id];
    lines.push(title, glad, lost, next, ...intro.map((b) => b.line));
    const seen = [start(id), act(start(id), 'buy')];
    for (const bot of Object.keys(BOTS)) playOut(start(id), bot, seen);
    for (const s of seen) {
      lines.push(newsOf(s).text ?? '', whisper(s), noteOf(s, id), shortBy(s));
      for (const order of s.orders) {
        const { short, ...copy } = orderCopy(s, order);
        lines.push(...Object.values(copy));
      }
    }
  }
  assert.deepEqual([...new Set(lines)].filter((line) => line.split(/\s+/).length > 8), []);
});

test('an introduction that names a target names the real one', () => {
  for (const id of ['meera', 'kabir']) {
    const goal = `₹${CHAPTERS[id].goal.toLocaleString('en-IN')}`;
    assert.ok(CHAPTERS[id].intro.some(({ line }) => line.includes(goal)), id);
  }
});

test('the first day’s hints follow what you have done', () => {
  let s = start('meera');
  assert.equal(whisper(s), 'They want gold. Buy $100 for it.');
  s = act(s, 'buy');
  assert.equal(whisper(s), 'Now tap your customer.');
  s = act(s, 'serve', { id: s.orders[0].id });
  assert.equal(whisper(s), 'Now end the day.');
});

test('every picture the news names is drawn, and scripts name real news', () => {
  for (const [key, event] of Object.entries(EVENTS)) assert.ok(NEWS[event.art], `${key} names ${event.art}`);
  for (const { art, days, news = [], rumours = [] } of Object.values(CHAPTERS)) {
    assert.ok(NEWS[art], art);
    for (const list of [news, rumours]) assert.ok(list.length === 0 || list.length === days);
    for (const key of [...news, ...rumours].filter(Boolean)) assert.ok(EVENTS[key], key);
  }
});

test('Meera smiles at a cheap dollar and Kabir at a dear one', () => {
  const shop = start('meera');
  assert.deepEqual(moods(shop), { importer: 'flat', exporter: 'flat' });
  assert.deepEqual(moods({ ...shop, push: 5 }), { importer: 'sad', exporter: 'happy' });
  assert.deepEqual(moods({ ...shop, push: -5 }), { importer: 'happy', exporter: 'sad' });
});

test('moves that make no sense change nothing', () => {
  const intro = newGame(1);
  for (const type of ['buy', 'sell', 'serve', 'ask', 'sleep', 'next']) assert.equal(act(intro, type, { id: 0 }), intro, type);
  const shop = pastIntro(intro);
  for (const type of ['beat', 'sell', 'next']) assert.equal(act(shop, type), shop, type);
  for (const type of ['serve', 'ask']) assert.equal(act(shop, type, { id: 99 }), shop, type);
  assert.throws(() => act(shop, 'dance'));
});

test('a saved game comes back exactly, and a broken one is set aside', () => {
  const seen = [newGame(3), act(newGame(3), 'beat'), act(start('meera'), 'buy')];
  for (const id of CHAPTER_ORDER) playOut(start(id), 'reader', seen);
  for (const state of seen) assert.deepEqual(restore(JSON.stringify(state)), state);
  const good = seen.find((s) => s.day === 3);
  for (const broken of [
    'not json', 'null', '[]',
    { ...good, chapter: 'nobody' }, { ...good, day: 99 }, { ...good, day: -1 }, { ...good, step: 'later' },
    { ...good, rupees: 'lots' }, { ...good, dollars: -NOTE }, { ...good, push: 1.5 }, { ...good, orders: [{}] },
    { ...good, due: null }, { ...good, rates: [90] }, { ...good, best: { nobody: 1 } }, { ...good, step: 'end' },
    { ...good, step: 'intro', beat: 40 },
  ]) {
    assert.equal(restore(typeof broken === 'string' ? broken : JSON.stringify(broken)), null, JSON.stringify(broken));
  }
});
