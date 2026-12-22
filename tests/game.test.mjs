// Playing the game: every chapter plays through, every line stays short, and a saved game comes back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAPTERS, CHAPTER_ORDER, DECK, EVENTS, NORMAL, PERSON } from '../src/days.js';
import { clerkSays, crowdAt, moods, newGame, offerCopy, outcome, playing, rateAt, reason, reduce, restore, shows, today } from '../src/game.js';
import { NEWS } from '../src/pictures.js';

const words = (text) => text.trim().split(/\s+/).length;
const MOST = 8;

const pastIntro = (state) => {
  let s = state;
  while (s.step === 'intro') s = reduce(s, { type: 'beat' });
  return s;
};

const start = (chapter) => pastIntro(reduce(newGame(1), { type: 'chapter', chapter }));

/** Haggling styles: each names a price for a turn. */
const STYLES = {
  // Holds out for the best price of the day.
  patient: (day) => day.best,
  // Opens low and creeps up by ₹1 a turn (down, when selling).
  creeping: (day) => (day.role === 'importer' ? day.start + (day.turn > 0 ? 1 : 0) : day.start - (day.turn > 0 ? 1 : 0)),
  // Pays well over the sign at once.
  eager: (day) => day.shown + (day.role === 'importer' ? 4 : -4),
};

/** Plays the day out: haggles in `style` until a deal, or takes deal number `k`. */
function playDay(state, style = 'creeping', k = 0) {
  let s = state;
  const day = today(s);
  if (day.kind === 'deal') return reduce(s, { type: 'choose', choice: day.options[k % day.options.length].id });
  for (let turn = 0; s.step === 'choose'; turn++) {
    assert.ok(turn < 30, 'a haggle ends');
    s = reduce(s, { type: 'offer', price: STYLES[style](today(s)) });
  }
  return s;
}

/** Plays `days` days of a chapter and returns the state after every deal. */
function playThrough(chapter, style = 'creeping', days = CHAPTERS[chapter].days?.length ?? 40, k = 0) {
  let state = start(chapter);
  const seen = [];
  for (let i = 0; i < days; i++) {
    state = playDay(state, style, k);
    seen.push(state);
    state = reduce(state, { type: 'next' });
  }
  return { seen, last: state };
}

test('the game opens on Meera’s first line, with nothing on the scene but her', () => {
  const game = newGame(42);
  assert.deepEqual({ ...game, seed: 0 }, { chapter: 'meera', step: 'intro', beat: 0, day: 0, offers: [], choice: null, saved: 0, run: 0, done: [], seed: 0 });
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

test('the first trade is a haggle: open low, hear the going price, meet it', () => {
  let state = start('meera');
  let day = today(state);
  assert.deepEqual([day.kind, day.turn, day.shown, day.start, day.best, day.dollars], ['first', 0, 90, 88, 90, 400]);
  assert.equal(clerkSays(day), '“What will you pay for a dollar?”');
  assert.deepEqual(offerCopy(day, 88), { price: '₹88 a dollar', sum: '$400 × ₹88 = ₹35,200', action: 'Offer ₹88' });
  state = reduce(state, { type: 'offer', price: 88 });
  day = today(state);
  assert.deepEqual([state.step, day.turn, day.start], ['choose', 1, 88]);
  assert.equal(clerkSays(day), '“Too low. Others pay ₹90.”');
  state = reduce(state, { type: 'offer', price: 90 });
  assert.deepEqual([state.step, state.choice, state.saved], ['result', 90, 7200]);
  assert.deepEqual(outcome(state).lines, ['4 bars sold for ₹43,200.', 'You keep ₹7,200.']);
});

test('paying over the odds still buys, but costs', () => {
  const state = reduce(start('meera'), { type: 'offer', price: 93 });
  assert.equal(state.saved, 6000);
  assert.deepEqual(outcome(state).lines, ['Deal at ₹93. ₹90 was possible.', 'You keep ₹6,000.']);
});

test('in a scare the price climbs while you haggle, two people a turn', () => {
  const scare = reduce(reduce(start('meera'), { type: 'offer', price: 90 }), { type: 'next' });
  const day = today(scare);
  assert.deepEqual([0, 1, 2, 3].map((t) => rateAt(day, t)), [92, 94, 95, 95]);
  assert.deepEqual(crowdAt(day, 1), { wanted: 120, offered: 100 });
  assert.equal(day.best, 92);
  const quick = reduce(scare, { type: 'offer', price: 92 });
  assert.deepEqual(outcome(quick).lines, ['5 more people want dollars.', 'Deal at ₹92, the day’s best price.']);
  let slow = reduce(scare, { type: 'offer', price: 90 });
  assert.equal(clerkSays(today(slow)), '“Too low. Others pay ₹92.”');
  slow = reduce(slow, { type: 'offer', price: 92 });
  assert.equal(clerkSays(today(slow)), '“Too low. Others pay ₹94.”');
  slow = reduce(slow, { type: 'offer', price: 95 });
  assert.deepEqual(outcome(slow).lines, ['5 more people want dollars.', 'Deal at ₹95. ₹92 was possible.']);
  assert.deepEqual([outcome(quick).good, outcome(slow).good], [true, false]);
});

test('when the scare passes, holding out pays Meera', () => {
  const meera = start('meera');
  const calm = { ...meera, day: 2 };
  const day = today(calm);
  assert.deepEqual([0, 1, 2].map((t) => rateAt(day, t)), [93, 91, 90]);
  let state = calm;
  for (let turn = 0; state.step === 'choose'; turn++) state = reduce(state, { type: 'offer', price: 90 });
  assert.deepEqual([state.offers.length, state.choice], [3, 90]);
  assert.equal(outcome(state).lines[1], 'Deal at ₹90, the day’s best price.');
});

test('Kabir asks; in a scare, asking high and holding pays', () => {
  const scare = reduce(reduce(start('kabir'), { type: 'offer', price: 90 }), { type: 'next' });
  const day = today(scare);
  assert.deepEqual([day.start, day.best, clerkSays(day)], [92, 95, '“What do you want per dollar?”']);
  assert.equal(offerCopy(day, 95).action, 'Ask ₹95');
  const quick = reduce(scare, { type: 'offer', price: 92 });
  assert.deepEqual(outcome(quick).lines[1], 'Deal at ₹92. ₹95 was possible.');
  let held = scare;
  for (const price of [96, 95, 95]) held = reduce(held, { type: 'offer', price });
  assert.deepEqual(held.offers, [96, 95, 95]);
  assert.equal(held.step, 'result');
  assert.equal(outcome(held).profit, 4 * (100 * 950 - 80000));
  assert.equal(clerkSays(today(reduce(scare, { type: 'offer', price: 99 }))), '“Too high. Buyers pay ₹92.”');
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
    for (const style of Object.keys(STYLES)) {
      for (const k of [0, 1]) {
        for (const state of playThrough(id, style, CHAPTERS[id].days?.length ?? DECK.length * 2, k).seen) {
          const day = today({ ...state, offers: [] });
          lines.push(...outcome(state).lines);
          if (day.kind === 'deal') lines.push(...day.options.map((o) => o.label));
          else {
            for (let t = 0; t < state.offers.length; t++) lines.push(clerkSays(today({ ...state, step: 'choose', offers: state.offers.slice(0, t) })));
            for (const price of [70, 89, 120]) lines.push(...Object.values(offerCopy(day, price)));
          }
        }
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
    if (day.moves) moved += 1;
    assert.equal(playing(state), day.role);
    state = reduce(playDay(state, 'patient'), { type: 'next' });
  }
  for (let round = 0; round < 3; round++) {
    assert.equal(new Set(seen.slice(round * DECK.length, (round + 1) * DECK.length)).size, DECK.length);
  }
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
  assert.equal(state.run, moved, 'a day when the sign holds still neither counts nor breaks the run');
  assert.notEqual(state.step, 'end');
});

test('a deal far from the day’s best starts the tally again', () => {
  let state = start('anyday');
  while (state.run < 2) state = reduce(playDay(state, 'patient'), { type: 'next' });
  while (!today(state).moves) state = reduce(playDay(state, 'patient'), { type: 'next' });
  const day = today(state);
  const near = playDay(state, 'patient');
  assert.equal(near.run, 3);
  const far = reduce(state, { type: 'offer', price: day.best + (day.role === 'importer' ? 3 : -3) });
  assert.equal(far.step, 'result');
  assert.equal(far.run, 0);
});

test('moves that make no sense change nothing', () => {
  const game = newGame(1);
  assert.equal(reduce(game, { type: 'next' }), game);
  assert.equal(reduce(game, { type: 'offer', price: 90 }), game);
  const ready = pastIntro(game);
  assert.equal(reduce(ready, { type: 'beat' }), ready);
  assert.equal(reduce(ready, { type: 'choose', choice: 'keep' }), ready);
  for (const bad of [69, 121, 90.5, '90']) assert.equal(reduce(ready, { type: 'offer', price: bad }), ready, String(bad));
  const dealDay = { ...start('kabir'), day: 2 };
  assert.equal(reduce(dealDay, { type: 'offer', price: 90 }), dealDay);
  const done = reduce(ready, { type: 'offer', price: 95 });
  assert.equal(reduce(done, { type: 'offer', price: 95 }), done);
  assert.throws(() => reduce(game, { type: 'dance' }));
});

test('a saved game comes back exactly, and a broken one is set aside', () => {
  const { seen } = playThrough('kabir', 'creeping');
  const midHaggle = reduce({ ...start('kabir'), day: 1 }, { type: 'offer', price: 99 });
  const states = [newGame(3), reduce(newGame(3), { type: 'beat' }), midHaggle, ...seen];
  for (const state of states) assert.deepEqual(restore(JSON.stringify(state)), state);
  const good = seen[1];
  for (const broken of [
    'not json', 'null', '[]',
    { ...good, chapter: 'nobody' }, { ...good, day: 99 }, { ...good, day: -1 }, { ...good, step: 'later' },
    { ...good, choice: 77 }, { ...good, offers: [] }, { ...midHaggle, offers: [80] }, { ...good, offers: ['x'] },
    { ...good, saved: 'lots' }, { ...good, run: 1.5 }, { ...seen[2], offers: [90] },
    { ...good, chapter: 'anyday', step: 'end' }, { ...good, step: 'intro', beat: 40 }, { ...good, done: ['nowhere'] },
  ]) {
    assert.equal(restore(typeof broken === 'string' ? broken : JSON.stringify(broken)), null, JSON.stringify(broken));
  }
});
