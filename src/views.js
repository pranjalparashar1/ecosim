// Turns story data into elements. No rules and no story text beyond control labels live here.

import { h } from './dom.js';
import { inr, usd, usdMillions } from './format.js';
import {
  mainAction, partsRight, questionKey, screenAt, showsBlock, shuffled,
} from './flow.js';
import {
  DECISIONS, MARKETS, NOTE, NUMBERS, PREDICTIONS, STORIES, boardFor, moveOf, rateOf,
} from './story.js';

const MOVE_MARK = { weaker: '▼', stronger: '▲', unchanged: '=' };

/** The rupee's direction, always as a word with a shape beside it. */
const moveWord = (move, { loud = false, than = '' } = {}) =>
  h('span', { class: `move move-${move}`, 'data-move': move },
    h('span', { class: 'move-mark', 'aria-hidden': 'true' }, MOVE_MARK[move]),
    loud ? move.toUpperCase() : `${move}${than && ` ${than}`}`);

/* ---------- The board ---------- */

export function boardView(market, { decimals } = {}) {
  const b = boardFor(market);
  return h('section', { class: 'board', 'data-part': 'board', 'aria-label': 'Today’s rate' },
    h('p', { class: 'board-rate' },
      h('span', {}, '$1 costs '),
      h('strong', { 'data-rate': b.now }, inr(b.now, decimals)),
      h('span', { class: 'board-was' }, ` (was ${inr(b.was)})`)),
    h('p', { class: 'board-move' }, 'Rupee: ',
      market.hideMove ? h('span', { class: 'move', 'data-move': 'hidden' }, 'you tell me') : moveWord(b.move, { loud: true })),
    h('p', { class: 'board-buys' },
      market.hideMove
        ? 'Which way did it go?'
        : `${inr(NUMBERS.stripRupees)} buys ${usd(b.buys, 2)} (was ${usd(b.bought, 2)})`));
}

/* ---------- The crowd ---------- */

const BLOCK = 10; // $ million in one block
const USUAL_BLOCKS = MARKETS.normal.wanted / BLOCK;
const COLUMNS = 15;

/** Two rows of blocks. The returned element has a `show(market)` method that moves the crowd. */
export function crowdView(now, was, animate) {
  const row = (side, title) => {
    const label = h('p', { class: 'crowd-label' });
    const cells = Array.from({ length: COLUMNS }, (_, i) =>
      h('span', { class: `block ${i < USUAL_BLOCKS ? 'block-usual' : 'block-extra'}`, vars: { '--i': Math.max(0, i - USUAL_BLOCKS) } },
        h('span', { class: 'block-fill' })));
    const el = h('div', { class: `crowd-row side-${side}` }, label, h('div', { class: 'blocks', 'aria-hidden': 'true' }, cells));
    return {
      el,
      show(amount) {
        label.textContent = `${title}: ${usdMillions(amount)}`;
        cells.forEach((cell, i) => {
          const part = Math.min(1, Math.max(0, amount / BLOCK - i));
          cell.firstChild.style.setProperty('--part', part);
          cell.classList.toggle('is-missing', i < USUAL_BLOCKS && part < 0.5);
        });
      },
    };
  };
  const wanted = row('importer', 'Dollars wanted');
  const offered = row('exporter', 'Dollars offered');
  const caption = h('p', { class: 'crowd-caption' });
  const el = h('figure', { class: 'crowd', 'data-part': 'crowd' },
    wanted.el, offered.el,
    h('figcaption', {}, caption, h('p', { class: 'crowd-key' }, `One block is $${BLOCK} million.`)));

  el.show = (market) => {
    const m = MARKETS[market];
    wanted.show(m.wanted);
    offered.show(m.offered);
    const gap = m.wanted - m.offered;
    const change = Math.abs(rateOf(market) - rateOf('normal'));
    caption.textContent = gap === 0
      ? 'The two sides match.'
      : `${usdMillions(Math.abs(gap))} more ${gap > 0 ? 'wanted than offered' : 'offered than wanted'}, so $1 costs ${inr(Math.round(change * 100) / 100)} ${gap > 0 ? 'more' : 'less'} than on a normal day.`;
  };

  if (animate && now !== was) {
    // Start from the earlier crowd, then let the blocks arrive or leave.
    el.show(was);
    requestAnimationFrame(() => requestAnimationFrame(() => el.show(now)));
  } else {
    el.show(now);
  }
  return el;
}

function whatIfView(block, ctx) {
  const start = block.options.find((o) => o.id === ctx.whatIf) ?? block.options[0];
  const crowd = crowdView(start.market, block.was, false);
  const text = h('p', { class: 'what-if-text', role: 'status' }, start.text);
  const buttons = block.options.map((option) =>
    h('button', {
      class: 'button-quiet', type: 'button', 'data-part': 'what-if', 'data-press': true, 'data-id': option.id,
      'aria-pressed': String(option === start),
      onclick: () => {
        crowd.show(option.market);
        text.textContent = option.text;
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === option.id)));
        ctx.onWhatIf(option, block.was);
      },
    }, option.label));
  return h('div', { class: 'what-if' }, crowd, h('div', { class: 'what-if-buttons' }, buttons), text);
}

/* ---------- Result blocks ---------- */

const cellView = (cell) =>
  typeof cell === 'string'
    ? cell
    : h('span', { class: 'rate-cell', 'data-rate': rateOf(cell.rate) },
      h('span', {}, inr(rateOf(cell.rate))), moveWord(moveOf(cell.rate, cell.was), { than: cell.than }));

const tableView = ({ head, rows }) =>
  h('table', { 'data-part': 'table', class: `cols-${head.length}` },
    h('thead', {}, h('tr', {}, head.map((t) => (t ? h('th', { scope: 'col' }, t) : h('td', {}))))),
    h('tbody', {}, rows.map(([label, ...cells]) =>
      h('tr', {}, h('th', { scope: 'row' }, label), cells.map((c) => h('td', {}, cellView(c)))))));

const sumView = ({ rows }) =>
  h('dl', { class: 'sum', 'data-part': 'sum' }, rows.map(([label, value]) =>
    h('div', {}, h('dt', {}, label), h('dd', {}, value))));

const totalView = ({ working, shown }) =>
  h('div', { class: 'total', 'data-part': 'total' }, h('p', {}, working), h('strong', {}, shown));

function ladderView({ steps, limit, side }) {
  const most = limit?.value ?? Math.max(...steps.map((s) => s.value));
  const share = (n) => `${(n / most) * 100}%`;
  return h('figure', { class: `ladder side-${side}`, 'data-part': 'ladder' },
    h('ol', {}, steps.map((step, i) => {
      const before = steps[i - 1]?.value ?? step.value;
      return h('li', {},
        h('p', { class: 'ladder-top' }, h('span', {}, step.label), h('strong', {}, step.shown)),
        h('p', { class: 'ladder-sub' }, h('span', {}, step.working), step.change && h('span', {}, step.change)),
        h('div', { class: 'ladder-bar', 'aria-hidden': 'true' },
          h('span', { class: 'bar-kept', vars: { '--w': share(Math.min(before, step.value)) } }),
          before !== step.value && h('span', {
            class: before < step.value ? 'bar-added' : 'bar-lost',
            vars: { '--w': share(Math.abs(step.value - before)) },
          })));
    })),
    limit && h('figcaption', {}, `Full width is ${limit.shown}, the price ${limit.label.toLowerCase()}. The empty part is your profit.`));
}

const casesView = ({ cases }) =>
  h('div', { class: 'cases', 'data-part': 'cases' }, cases.map((c) =>
    h('section', {}, h('h3', {}, c.title),
      h('dl', {}, c.rows.map(([label, value]) => h('div', {}, h('dt', {}, label), h('dd', {}, cellView(value))))),
      h('p', { class: 'case-total' }, c.total))));

const lifeView = (block) =>
  h('details', { class: 'fold' },
    h('summary', { 'data-part': 'real-life', 'data-press': true }, 'In real life, as of December 2026'),
    h('div', { class: 'fold-body' },
      h('p', {}, block.text),
      h('a', { class: 'source', href: block.url, target: '_blank', rel: 'noopener noreferrer', 'data-part': 'source-link' }, `Source: ${block.source}`)));

/* ---------- Questions ---------- */

const labelOf = (part, id) => part.choices.find((c) => c.id === id)?.label;

export function verdictView(predict, picks) {
  const { parts, reason } = PREDICTIONS[predict];
  const right = partsRight(predict, picks);
  const allRight = right.every(Boolean);
  return h('section', { class: 'verdict', 'data-part': 'verdict', 'data-right': String(allRight), tabindex: '-1' },
    h('h2', {}, allRight ? 'Yes, that’s it' : 'Not quite'),
    !allRight && parts.map((part, i) =>
      h('p', { class: 'verdict-answer' }, right[i]
        ? `${labelOf(part, part.answer)} is right.`
        : `You said “${labelOf(part, picks[i])}”. The answer is “${labelOf(part, part.answer)}”.`)),
    h('p', {}, reason));
}

const choiceView = ({ name, id, label, detail, chosen, locked, tag, onpick }) =>
  h('label', { class: 'choice', 'data-part': 'choice', 'data-press': !locked, 'data-tag': tag },
    h('input', { type: 'radio', name, value: id, checked: chosen, disabled: locked, onchange: onpick }),
    h('span', { class: 'choice-text' }, h('span', { class: 'choice-label' }, label),
      detail && h('span', { class: 'choice-detail' }, detail)),
    tag && h('span', { class: 'choice-tag' }, tag === 'answer' ? '✓ Answer' : 'Your pick'));

function questionView(state, screen, dispatch) {
  const key = questionKey(screen);
  const picks = state.picks[key] ?? {};
  const done = Boolean(state.checked[key]);
  const { parts } = PREDICTIONS[screen.predict];
  return [
    parts.map((part, i) =>
      h('fieldset', { disabled: done },
        h('legend', {}, part.ask),
        (screen.retry ? shuffled(part.choices) : part.choices).map((c) => choiceView({
          name: `${key}-${i}`, id: c.id, label: c.label, chosen: picks[i] === c.id, locked: done,
          tag: done && (c.id === part.answer ? 'answer' : picks[i] === c.id && 'pick'),
          onpick: () => dispatch({ type: 'pick', part: i, choice: c.id }),
        })))),
    done && verdictView(screen.predict, picks),
  ];
}

const decisionView = (state, screen, dispatch) => {
  const { ask, choices } = DECISIONS[screen.decide];
  return h('fieldset', {}, h('legend', {}, ask),
    choices.map((c) => choiceView({
      name: screen.decide, id: c.id, label: c.label, detail: c.cost, chosen: state.decisions[screen.decide] === c.id,
      onpick: () => dispatch({ type: 'decide', choice: c.id }),
    })));
};

function outcomeView(state, screen, ctx) {
  const { choices } = DECISIONS[screen.outcomeOf];
  const chosen = choices.find((c) => c.id === state.decisions[screen.outcomeOf]);
  const rest = choices.filter((c) => c !== chosen);
  return [
    h('section', { class: 'outcome', 'data-part': 'outcome' }, h('h2', {}, chosen.label), chosen.outcome.map((b) => blockView(b, ctx))),
    blocksView(state, screen, ctx),
    h('h2', { class: 'rest-title' }, rest.length > 1 ? 'The other choices' : 'The other choice'),
    rest.map((c) => h('details', { class: 'fold' },
      h('summary', { 'data-part': 'other-choice', 'data-press': true }, c.label),
      h('div', { class: 'fold-body' }, c.outcome.map((b) => blockView(b, ctx))))),
  ];
}

/* ---------- Screens ---------- */

function blockView(block, ctx) {
  switch (block.type) {
    case 'p': return h('p', {}, block.text);
    case 'h': return h('h2', {}, block.text);
    case 'note': return h('p', { class: 'note', 'data-part': 'note' }, NOTE);
    case 'exam': return h('p', { class: 'note', 'data-part': 'note' }, h('strong', {}, 'For the exam: '), block.text);
    case 'crowd': return crowdView(block.now, block.was, ctx.animate);
    case 'whatIf': return whatIfView(block, ctx);
    case 'table': return tableView(block);
    case 'sum': return sumView(block);
    case 'total': return totalView(block);
    case 'ladder': return ladderView(block);
    case 'cases': return casesView(block);
    case 'life': return lifeView(block);
    case 'verdict': return verdictView(block.of, ctx.picks[block.of]);
    default: throw new Error(`Unknown block: ${block.type}`);
  }
}

const blocksView = (state, screen, ctx) =>
  (screen.blocks ?? []).filter((b) => showsBlock(state, b)).map((b) => blockView(b, ctx));

export function mainLabel(state) {
  const screen = screenAt(state);
  switch (mainAction(state)) {
    case 'pick': return screen.decide ? 'Choose one to go on' : 'Choose an answer';
    case 'check': return 'Check my answer';
    default: return screen.next;
  }
}

const SCENES = { s1: 6, s2: 5 };

export const placeName = (screen) => {
  if (screen.story !== 'end') return `${STORIES[screen.story].name}, scene ${screen.scene} of ${SCENES[screen.story]}`;
  return 'Ending';
};

export function screenView(state, ctx) {
  const screen = screenAt(state);
  const body = [];
  if (screen.kind === 'model') {
    body.push(h('div', { class: 'answers' },
      h('section', { 'data-part': 'your-answer' }, h('h2', {}, 'Yours'),
        h('p', { class: 'essay' }, state.essay.trim() || 'You left this one blank. Go back if you want to try it first.')),
      h('section', { 'data-part': 'model-answer' }, h('h2', {}, 'Model answer'), screen.model.map((t) => h('p', {}, t)))));
  }
  if (screen.outcomeOf) body.push(outcomeView(state, screen, ctx));
  else body.push(blocksView(state, screen, ctx));
  if (screen.predict) body.push(questionView(state, screen, ctx.dispatch));
  if (screen.decide) body.push(decisionView(state, screen, ctx.dispatch));
  if (screen.kind === 'exam') {
    const box = h('textarea', {
      class: 'essay-box', 'data-part': 'exam-answer', rows: '8', 'aria-label': 'Your answer', placeholder: 'Write your answer here',
      oninput: (e) => ctx.dispatch({ type: 'essay', text: e.target.value }),
    });
    box.value = state.essay;
    body.push(box);
  }
  return h('article', { class: `screen screen-${screen.kind}`, 'data-screen': screen.id },
    h('h1', { tabindex: '-1' }, screen.title), body);
}

/* ---------- Home ---------- */

const seat = (story, dispatch) => {
  const s = STORIES[story];
  return h('button', {
    class: `seat seat-${story}`, type: 'button', 'data-part': 'start-story', 'data-press': true, 'data-story': story,
    onclick: () => dispatch({ type: 'start', story }),
  },
  h('span', { class: 'seat-role' }, s.role),
  h('span', { class: 'seat-has' }, s.has),
  h('span', { class: 'seat-go' }, `Start ${s.name.toLowerCase()}`));
};

export const homeView = (dispatch, version, onVersionTap) =>
  h('article', { class: 'home', 'data-screen': 'home' },
    h('h1', { tabindex: '-1' }, 'The Dollar Counter'),
    h('p', { class: 'home-lead' }, 'Live through the same market twice, once from each side of the counter. See what moves the rupee, and what the rupee does to you.'),
    h('div', { class: 'home-counter' },
      seat('s1', dispatch),
      h('div', { class: 'slab', 'aria-hidden': 'true' }, h('span', {}, '₹'), h('span', {}, '$')),
      seat('s2', dispatch)),
    h('p', { class: 'home-time' }, 'Both stories take about 10 minutes. Start with the importer if you’re new.'),
    h('button', { class: 'version', type: 'button', 'data-part': 'version', onclick: onVersionTap }, `Version ${version}`));
