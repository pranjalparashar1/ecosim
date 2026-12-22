// Moving through the game: nothing is revealed early, and nothing gets stuck.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECISIONS, PREDICTIONS, SCREENS } from '../src/story.js';
import {
  HOME, boardOf, hasProgressIn, mainAction, missed, newGame, questionKey, reduce, screenAt, sequence, showsBlock, shuffled,
} from '../src/flow.js';

const right = (part) => part.answer;
const wrong = (part) => part.choices.find((c) => c.id !== part.answer).id;

function answer(state, choose) {
  PREDICTIONS[screenAt(state).predict].parts.forEach((part, i) => {
    state = reduce(state, { type: 'pick', part: i, choice: choose(part) });
  });
  return state;
}

const choiceAt = (decision, i) => {
  const { choices } = DECISIONS[decision];
  return choices[i % choices.length].id;
};

/** Plays until `stop`, and returns every state passed through. */
function play(state, choose, { decide = 0, stop = HOME } = {}) {
  const seen = [state];
  for (let i = 0; i < 200 && state.at !== stop; i++) {
    const screen = screenAt(state);
    if (mainAction(state) === 'pick') {
      state = screen.predict
        ? answer(state, choose)
        : reduce(state, { type: 'decide', choice: choiceAt(screen.decide, decide) });
    } else {
      state = reduce(state, { type: mainAction(state) });
    }
    seen.push(state);
  }
  assert.equal(state.at, stop);
  return seen;
}
const start = (story) => reduce(newGame(), { type: 'start', story });

test('both stories can be finished from the first screen, whatever is chosen', () => {
  for (const choose of [right, wrong]) {
    for (const decide of [0, 1, 2]) {
      const visited = new Set(play(start('s1'), choose, { decide }).map((s) => s.at));
      for (const screen of SCREENS) assert.ok(visited.has(screen.id), screen.id);
    }
  }
});

test('Story 2 can be started directly and still reaches the ending', () => {
  const visited = play(start('s2'), right).map((s) => s.at);
  assert.equal(visited[0], 's2-intro');
  assert.ok(visited.includes('end-model'));
  assert.ok(!visited.some((at) => at.startsWith('s1')));
});

test('the main button does nothing until a question is answered', () => {
  for (const state of play(start('s1'), wrong)) {
    if (mainAction(state) !== 'pick') continue;
    assert.equal(reduce(state, { type: 'next' }), state);
    assert.equal(reduce(state, { type: 'check' }), state);
  }
});

test('no later screen can be reached with an earlier question open', () => {
  const open = play(start('s1'), right).find((s) => s.at === 's1-3-predict');
  assert.equal(reduce(open, { type: 'goto', at: 's1-3-result' }).at, HOME);
  assert.equal(reduce(open, { type: 'goto', at: 's1-3-market' }).at, 's1-3-market');
  assert.equal(reduce(newGame(), { type: 'goto', at: 's1-1-result' }).at, HOME);
});

test('the board never names the direction while that is the question', () => {
  for (const state of play(start('s1'), right)) {
    const screen = screenAt(state);
    if (!screen?.predict || !PREDICTIONS[screen.predict].hidesMove) continue;
    assert.equal(boardOf(state).hideMove, !state.checked[questionKey(screen)], state.at);
  }
  const market = play(start('s1'), right).find((s) => s.at === 's1-3-market');
  assert.equal(boardOf(market).hideMove, true);
});

test('the board does not show the new rate before the counter does', () => {
  const states = play(start('s1'), right);
  const now = (at) => boardOf(states.findLast((s) => s.at === at)).now;
  assert.equal(now('s1-2-predict'), 'normal');
  assert.equal(now('s1-3-market'), 'goldRush');
  assert.equal(now('s2-3-predict2'), 'normal');
  assert.equal(now('s2-3-market'), 'tariff');
});

test('an answer is final once checked', () => {
  const checked = play(start('s1'), wrong).find((s) => s.at === 's1-1-predict' && s.checked.unitCost);
  assert.equal(reduce(checked, { type: 'pick', part: 0, choice: 'cost' }), checked);
});

test('your own decision never changes the board', () => {
  const boards = [0, 1, 2].map((decide) => play(start('s1'), right, { decide })
    .map((s) => s.at !== HOME && JSON.stringify([s.at, boardOf(s)])));
  assert.deepEqual(boards[1], boards[0]);
  assert.deepEqual(boards[2], boards[0]);
});

test('missed predictions come back before the exam question, in a new order', () => {
  const states = play(start('s1'), wrong);
  const story = SCREENS.filter((s) => s.predict && s.story !== 'end').map((s) => s.predict);
  const last = states.findLast((s) => s.at === 'end-exam');
  assert.deepEqual(missed(last), story);
  assert.deepEqual(sequence(last).filter((s) => s.retry).map((s) => s.predict), story);
  assert.equal(sequence(last).findIndex((s) => s.id === 'end-exam'), sequence(last).findLastIndex((s) => s.retry) + 1);
  for (const { parts } of Object.values(PREDICTIONS)) {
    for (const { choices } of parts) shuffled(choices).forEach((c, i) => assert.notEqual(c.id, choices[i].id));
  }
  assert.ok(!play(start('s1'), right).some((s) => s.at.startsWith('retry')));
});

test('back goes one screen, and from the first screen to the start page', () => {
  const states = play(start('s1'), right);
  const at = (id) => states.find((s) => s.at === id);
  assert.equal(reduce(at('s1-3-market'), { type: 'back' }).at, 's1-2-predict');
  assert.equal(reduce(at('s2-intro'), { type: 'back' }).at, 's1-6-result');
  assert.equal(reduce(start('s2'), { type: 'back' }).at, HOME);
});

test('restarting a story clears it and what follows, and keeps what came before', () => {
  const done = play(start('s1'), wrong).findLast((s) => s.at === 'end-model');
  const second = reduce(done, { type: 'start', story: 's2' });
  assert.equal(hasProgressIn(second, 's1'), true);
  assert.equal(hasProgressIn(second, 's2'), false);
  const first = reduce(done, { type: 'start', story: 's1' });
  assert.deepEqual([first.picks, first.checked, first.decisions, first.essay], [{}, {}, {}, '']);
});

test('the note about invented numbers shows once per run', () => {
  const count = (story) => sequence(start(story))
    .flatMap((s) => s.blocks ?? []).filter((b) => b.type === 'note' && showsBlock(start(story), b)).length;
  assert.equal(count('s1'), 1);
  assert.equal(count('s2'), 1);
});
