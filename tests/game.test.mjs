// Playing the game: every chapter plays through, every line stays short, and a saved game comes back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, CHAPTER_ORDER, DECK, EVENTS, NORMAL, PERSON } from '../src/days.js';
import { lotCopy, moods, newGame, outcome, playing, reason, reduce, restore, shows, today } from '../src/game.js';
import { NEWS } from '../src/pictures.js';

const words = (text) => text.trim().split(/\s+/).length;
const MOST = 8;

/** The choices a day offers: every number of lots, or every deal. */
const choices = (day) => (day.kind === 'deal'
  ? day.options.map((o) => o.id)
  : Array.from({ length: day.lots - day.least + 1 }, (_, i) => day.least + i));

/** The choice that makes the most money. */
const best = (day) => (day.kind === 'deal'
  ? day.options.reduce((a, b) => (b.profit > a.profit ? b : a)).id
  : day.each.now >= day.each.later ? day.lots : day.least);

const pastIntro = (state) => {
  let s = state;
  while (s.step === 'intro') s = reduce(s, { type: 'beat' });
  return s;
};

const start = (chapter) => pastIntro(reduce(newGame(1), { type: 'chapter', chapter }));

/** Plays `days` days of a chapter, choosing with `pick(day, i)`, and returns every state seen. */
function playThrough(chapter, pick = (day) => choices(day)[0], days = CHAPTERS[chapter].days?.length ?? 40) {
  let state = start(chapter);
  const seen = [];
  for (let i = 0; i < days; i++) {
    state = reduce(state, { type: 'choose', choice: pick(today(state), i) });
    seen.push(state);
    state = reduce(state, { type: 'next' });
  }
  return { seen, last: state };
}

test('the game opens on Meera’s first line, with nothing on the scene but her', () => {
  const game = newGame(42);
  assert.deepEqual({ ...game, seed: 0 }, { chapter: 'meera', step: 'intro', beat: 0, day: 0, choice: null, saved: 0, run: 0, done: [], seed: 0 });
  assert.deepEqual(shows(game), ['lead']);
  assert.equal(playing(game), 'importer');
});

test('each intro adds to the scene one piece at a time, then the days begin', () => {
  for (const id of CHAPTER_ORDER) {
    let state = reduce(newGame(1), { type: 'chapter', chapter: id });
    const { intro } = CHAPTERS[id];
    for (let i = 0; i < intro.length; i++) {
      assert.equal(state.step, 'intro');
      assert.deepEqual(shows(state), intro[i].show);
      state = reduce(state, { type: 'beat' });
    }
    assert.equal(state.step, 'choose');
    assert.deepEqual(shows(state), ['lead', 'counter', 'sign', 'wanted', 'offered']);
  }
  const meera = CHAPTERS.meera.intro.map((b) => b.show.length);
  assert.deepEqual(meera, [...meera].sort((a, b) => a - b), 'Meera’s scene only ever fills in');
});

test('the first trade lets you choose how many bars, at the rate on the sign', () => {
  const day = today(start('meera'));
  assert.equal(day.kind, 'first');
  assert.deepEqual([day.least, day.start, day.lots, day.rate], [1, 4, 4, 90]);
  assert.deepEqual(lotCopy(day, 4), { count: '4 bars', sum: '$400 × ₹90 = ₹36,000', action: 'Buy 4 bars' });
  assert.deepEqual(lotCopy(day, 1), { count: '1 bar', sum: '$100 × ₹90 = ₹9,000', action: 'Buy 1 bar' });
  const state = reduce(start('meera'), { type: 'choose', choice: 3 });
  assert.equal(state.saved, 5400);
  assert.deepEqual(outcome(state).lines, ['3 bars sold for ₹32,400.', 'You keep ₹5,400.']);
});

test('a scare: every bar Meera buys today saves ₹500, every one she waits on costs it', () => {
  const scare = reduce(reduce(start('meera'), { type: 'choose', choice: 4 }), { type: 'next' });
  const day = today(scare);
  assert.deepEqual([day.least, day.start, day.lots], [0, 2, 4]);
  assert.deepEqual(day.each, { now: 1800, later: 1300 });
  assert.equal(lotCopy(day, 2).action, 'Buy 2 today, 2 tomorrow');
  assert.equal(lotCopy(day, 4).action, 'Buy all 4 today');
  assert.equal(lotCopy(day, 0).action, 'Wait, buy all tomorrow');
  const after = (n) => outcome(reduce(scare, { type: 'choose', choice: n }));
  assert.deepEqual(after(0).lines, ['5 more people want dollars.', 'Waiting cost you ₹2,000.']);
  assert.deepEqual(after(3).lines, ['5 more people want dollars.', 'Buying 3 today saved ₹1,500.']);
  assert.deepEqual([after(0).lean, after(2).lean, after(3).lean], ['wrong', 'even', 'right']);
  assert.equal(after(1).profit, 1800 + 3 * 1300);
});

test('the same scare pays Kabir for waiting', () => {
  let state = reduce(start('kabir'), { type: 'choose', choice: 4 });
  assert.equal(state.saved, 40000);
  state = reduce(state, { type: 'next' });
  assert.equal(lotCopy(today(state), 1).action, 'Sell 1 today, 3 tomorrow');
  assert.deepEqual(outcome(reduce(state, { type: 'choose', choice: 0 })).lines, ['5 more people want dollars.', 'Waiting on 4 earned ₹20,000 extra.']);
  assert.deepEqual(outcome(reduce(state, { type: 'choose', choice: 4 })).lines[1], 'Waiting would have earned ₹20,000 extra.');
});

test('each story chapter plays to its end, then opens the next', () => {
  const meera = playThrough('meera');
  assert.equal(meera.last.step, 'end');
  assert.deepEqual(shows(meera.last), ['lead', 'counter', 'sign', 'wanted', 'offered', 'other']);
  const kabir = reduce(meera.last, { type: 'next' });
  assert.deepEqual([kabir.chapter, kabir.step, kabir.saved, kabir.done], ['kabir', 'intro', 0, ['meera']]);
  const kabirEnd = playThrough('kabir').last;
  assert.equal(kabirEnd.step, 'end');
  assert.equal(reduce(kabirEnd, { type: 'next' }).chapter, 'anyday');
});

test('the deals turn out as the numbers say', () => {
  const at = (day) => ({ ...start('kabir'), day });
  const profits = (day) => Object.fromEntries(today(at(day)).options.map((o) => [o.id, o.profit]));
  assert.deepEqual(profits(2), { keep: 15000, cut: 16400 });
  assert.deepEqual(profits(4), { keep: 8400, cut: 4600 });
  assert.deepEqual(profits(5), { yes: 9320, no: 8400 });
});

test('no line asks more than eight words of the player', () => {
  const lines = [];
  for (const event of Object.values(EVENTS)) lines.push(event.news);
  for (const id of CHAPTER_ORDER) {
    const { days, end, title, intro } = CHAPTERS[id];
    lines.push(title, ...intro.map((b) => b.line));
    if (end) lines.push(end.line, end.next);
    for (const plan of days ?? []) if (plan.news) lines.push(plan.news);
  }
  for (const id of CHAPTER_ORDER) {
    for (const k of [0, 1, 2, 3, 4]) {
      const { seen } = playThrough(id, (day) => choices(day)[k % choices(day).length], CHAPTERS[id].days?.length ?? DECK.length * 2);
      for (const state of seen) {
        const day = today(state);
        lines.push(...outcome(state).lines);
        if (day.kind === 'deal') lines.push(...day.options.map((o) => o.label));
        else for (const n of choices(day)) lines.push(...Object.values(lotCopy(day, n)));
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
  let state = start('anyday');
  const seen = [];
  let moved = 0;
  for (let i = 0; i < DECK.length * 3; i++) {
    const day = today(state);
    seen.push(day.news);
    if (day.each.now !== day.each.later) moved += 1;
    assert.equal(playing(state), day.role);
    state = reduce(reduce(state, { type: 'choose', choice: best(day) }), { type: 'next' });
  }
  for (let round = 0; round < 3; round++) {
    assert.equal(new Set(seen.slice(round * DECK.length, (round + 1) * DECK.length)).size, DECK.length);
  }
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  assert.equal(state.run, moved, 'a day when the sign holds still neither counts nor breaks the run');
  assert.notEqual(state.step, 'end');
});

test('leaning the worse way starts the tally again; an even split keeps it', () => {
  let state = start('anyday');
  while (state.run < 2) state = reduce(reduce(state, { type: 'choose', choice: best(today(state)) }), { type: 'next' });
  while (today(state).each.now === today(state).each.later) state = reduce(reduce(state, { type: 'choose', choice: 2 }), { type: 'next' });
  assert.equal(reduce(state, { type: 'choose', choice: 2 }).run, 2);
  const day = today(state);
  const worst = day.each.now > day.each.later ? 0 : day.lots;
  assert.equal(reduce(state, { type: 'choose', choice: worst }).run, 0);
});

test('moves that make no sense change nothing', () => {
  const game = newGame(1);
  assert.equal(reduce(game, { type: 'next' }), game);
  assert.equal(reduce(game, { type: 'choose', choice: 2 }), game);
  const ready = pastIntro(game);
  assert.equal(reduce(ready, { type: 'beat' }), ready);
  for (const bad of [0, 5, 2.5, 'now']) assert.equal(reduce(ready, { type: 'choose', choice: bad }), ready, String(bad));
  const chosen = reduce(ready, { type: 'choose', choice: 4 });
  assert.equal(reduce(chosen, { type: 'choose', choice: 4 }), chosen);
  assert.throws(() => reduce(game, { type: 'dance' }));
});

test('a saved game comes back exactly, and a broken one is set aside', () => {
  const { seen } = playThrough('kabir', (day, i) => choices(day)[i % choices(day).length]);
  const states = [newGame(3), reduce(newGame(3), { type: 'beat' }), ...seen];
  for (const state of states) assert.deepEqual(restore(JSON.stringify(state)), state);
  const good = seen[2];
  for (const broken of [
    'not json', 'null', '[]',
    { ...good, chapter: 'nobody' }, { ...good, day: 99 }, { ...good, day: -1 }, { ...good, step: 'later' },
    { ...good, choice: 'maybe' }, { ...seen[1], choice: 9 }, { ...good, saved: 'lots' }, { ...good, run: 1.5 },
    { ...good, chapter: 'anyday', step: 'end' }, { ...good, step: 'intro', beat: 40 }, { ...good, done: ['nowhere'] },
  ]) {
    assert.equal(restore(typeof broken === 'string' ? broken : JSON.stringify(broken)), null, JSON.stringify(broken));
  }
});
