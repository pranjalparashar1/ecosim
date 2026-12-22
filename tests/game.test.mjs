// Playing the game: every chapter plays through, every line stays short, and a saved game comes back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, CHAPTER_ORDER, DECK, EVENTS, NORMAL, PERSON } from '../src/days.js';
import { moods, newGame, outcome, reason, reduce, restore, today } from '../src/game.js';
import { NEWS } from '../src/pictures.js';

const words = (text) => text.trim().split(/\s+/).length;
const MOST = 8;

/** Plays a chapter from its start, always picking the option at `pick(day, i)`, and returns every state seen. */
function playThrough(chapter, pick = () => 0, days = CHAPTERS[chapter].days?.length ?? 40) {
  let state = reduce(newGame(1), { type: 'chapter', chapter });
  const seen = [];
  for (let i = 0; i < days; i++) {
    const day = today(state);
    state = reduce(state, { type: 'choose', id: day.options[pick(day, i) % day.options.length].id });
    seen.push(state);
    state = reduce(state, { type: 'next' });
  }
  return { seen, last: state };
}

test('the game starts with Meera’s first day, nothing kept yet', () => {
  const game = newGame(42);
  assert.deepEqual({ ...game, seed: 0 }, { chapter: 'meera', day: 0, step: 'choose', choice: null, saved: 0, run: 0, seed: 0 });
  const day = today(game);
  assert.equal(day.kind, 'first');
  assert.equal(day.options.length, 1);
  assert.equal(day.options[0].label, 'Swap ₹9,000 for $100');
});

test('each story chapter plays to its end, then opens the next', () => {
  const meera = playThrough('meera');
  assert.equal(meera.last.step, 'end');
  const kabir = reduce(meera.last, { type: 'next' });
  assert.equal(kabir.chapter, 'kabir');
  assert.equal(kabir.saved, 0);
  const kabirEnd = playThrough('kabir').last;
  assert.equal(kabirEnd.step, 'end');
  assert.equal(reduce(kabirEnd, { type: 'next' }).chapter, 'anyday');
});

test('Meera keeps ₹1,800 on a calm first day, and the scare costs her ₹500 for waiting', () => {
  let state = newGame(1);
  state = reduce(state, { type: 'choose', id: 'now' });
  assert.equal(state.saved, 1800);
  state = reduce(reduce(state, { type: 'next' }), { type: 'choose', id: 'wait' });
  const { profit, good, matters, move, lines } = outcome(state);
  assert.deepEqual({ profit, good, matters, move }, { profit: 1300, good: false, matters: true, move: 'weaker' });
  assert.deepEqual(lines, ['5 more people want dollars.', 'Waiting cost you ₹500.']);
});

test('Kabir’s first scare day rewards waiting', () => {
  let state = reduce(newGame(1), { type: 'chapter', chapter: 'kabir' });
  state = reduce(reduce(state, { type: 'choose', id: 'now' }), { type: 'next' });
  state = reduce(state, { type: 'choose', id: 'wait' });
  assert.deepEqual(outcome(state).lines, ['5 more people want dollars.', 'Waiting made you ₹5,000.']);
});

test('the deals turn out as the numbers say', () => {
  const kabir = CHAPTERS.kabir.days;
  const at = (day) => ({ ...reduce(newGame(1), { type: 'chapter', chapter: 'kabir' }), day });
  const profits = (day) => Object.fromEntries(today(at(day)).options.map((o) => [o.id, o.profit]));
  assert.equal(kabir[2].kind, 'deal');
  assert.deepEqual(profits(2), { keep: 15000, cut: 16400 });
  assert.deepEqual(profits(4), { keep: 8400, cut: 4600 });
  assert.deepEqual(profits(5), { yes: 9320, no: 8400 });
});

test('no line asks more than eight words of the player', () => {
  const lines = [];
  for (const event of Object.values(EVENTS)) lines.push(event.news);
  for (const id of CHAPTER_ORDER) {
    const { days, end, title } = CHAPTERS[id];
    lines.push(title);
    if (end) lines.push(end.line, end.next);
    for (const plan of days ?? []) if (plan.news) lines.push(plan.news);
  }
  for (const id of ['meera', 'kabir', 'anyday']) {
    for (const pick of [() => 0, () => 1]) {
      for (const state of playThrough(id, pick, CHAPTERS[id].days?.length ?? DECK.length * 2).seen) {
        lines.push(...outcome(state).lines, ...today(state).options.map((o) => o.label));
      }
    }
  }
  const long = [...new Set(lines)].filter((line) => words(line) > MOST);
  assert.deepEqual(long, []);
});

test('every picture the news names is drawn, and every crowd is whole people', () => {
  for (const [key, event] of Object.entries(EVENTS)) {
    assert.ok(NEWS[event.art], `${key} names ${event.art}`);
    assert.equal(event.crowd.wanted % PERSON, 0, key);
    assert.equal(event.crowd.offered % PERSON, 0, key);
  }
  for (const { days = [] } of Object.values(CHAPTERS)) {
    for (const plan of days) {
      assert.ok(EVENTS[plan.event], plan.event);
      if (plan.art) assert.ok(NEWS[plan.art], plan.art);
      if (plan.after) assert.ok(EVENTS[plan.after], plan.after);
    }
  }
  for (const key of DECK) assert.ok(EVENTS[key], key);
});

test('why the sign moved, in a few words', () => {
  assert.equal(reason({ from: NORMAL, to: { wanted: 150, offered: 100 } }), '5 more people want dollars.');
  assert.equal(reason({ from: NORMAL, to: { wanted: 90, offered: 100 } }), '1 fewer person wants dollars.');
  assert.equal(reason({ from: NORMAL, to: { wanted: 100, offered: 60 } }), '4 fewer people bring dollars.');
  assert.equal(reason({ from: NORMAL, to: NORMAL }), 'Nobody new at the counter.');
});

test('Meera smiles at a strong rupee; Kabir frowns when orders dry up', () => {
  assert.deepEqual(moods(NORMAL), { importer: 'flat', exporter: 'flat' });
  assert.deepEqual(moods({ wanted: 150, offered: 100 }), { importer: 'sad', exporter: 'happy' });
  assert.deepEqual(moods({ wanted: 100, offered: 150 }), { importer: 'happy', exporter: 'sad' });
  assert.deepEqual(moods({ wanted: 100, offered: 60 }), { importer: 'sad', exporter: 'sad' });
});

test('“Any day” deals every news once a round, never twice in a row, and counts good calls', () => {
  let state = reduce(newGame(7), { type: 'chapter', chapter: 'anyday' });
  const seen = [];
  for (let i = 0; i < DECK.length * 3; i++) {
    seen.push(today(state).news);
    const best = today(state).options.reduce((a, b) => (b.profit > a.profit ? b : a));
    state = reduce(reduce(state, { type: 'choose', id: best.id }), { type: 'next' });
  }
  for (let round = 0; round < 3; round++) {
    assert.equal(new Set(seen.slice(round * DECK.length, (round + 1) * DECK.length)).size, DECK.length);
  }
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  assert.equal(state.run, DECK.length * 3);
  assert.notEqual(state.step, 'end');
});

test('a worse call starts the tally again', () => {
  let state = reduce(newGame(7), { type: 'chapter', chapter: 'anyday' });
  for (let i = 0; i < 40 && state.run === 0; i++) {
    const best = today(state).options.reduce((a, b) => (b.profit > a.profit ? b : a));
    state = reduce(reduce(state, { type: 'choose', id: best.id }), { type: 'next' });
  }
  assert.ok(state.run > 0);
  for (let i = 0; i < 40; i++) {
    const { options } = today(state);
    const worst = options.reduce((a, b) => (b.profit < a.profit ? b : a));
    if (worst.profit === Math.max(...options.map((o) => o.profit))) {
      state = reduce(reduce(state, { type: 'choose', id: worst.id }), { type: 'next' });
      continue;
    }
    state = reduce(state, { type: 'choose', id: worst.id });
    assert.equal(state.run, 0);
    return;
  }
  assert.fail('no day with a worse call');
});

test('moves that make no sense change nothing', () => {
  const game = newGame(1);
  assert.equal(reduce(game, { type: 'next' }), game);
  assert.equal(reduce(game, { type: 'choose', id: 'wait' }), game);
  const chosen = reduce(game, { type: 'choose', id: 'now' });
  assert.equal(reduce(chosen, { type: 'choose', id: 'now' }), chosen);
  assert.throws(() => reduce(game, { type: 'dance' }));
});

test('a saved game comes back exactly, and a broken one is set aside', () => {
  const { seen } = playThrough('kabir', (d, i) => i);
  for (const state of seen) assert.deepEqual(restore(JSON.stringify(state)), state);
  const good = seen[2];
  for (const broken of [
    'not json', 'null', '[]',
    { ...good, chapter: 'nobody' }, { ...good, day: 99 }, { ...good, day: -1 }, { ...good, step: 'later' },
    { ...good, choice: 'maybe' }, { ...good, saved: 'lots' }, { ...good, run: 1.5 },
    { ...good, chapter: 'anyday', step: 'end' },
  ]) {
    assert.equal(restore(typeof broken === 'string' ? broken : JSON.stringify(broken)), null, JSON.stringify(broken));
  }
});
