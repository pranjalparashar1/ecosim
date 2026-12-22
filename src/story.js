// The whole game as data: numbers first, then words. No display code lives here.
// Every rate, cost and profit below is worked out from NUMBERS by the market rules.

import {
  crowdWithout, dollarsFor, exporterProfit, importerProfit, rateFor, rupeeMove,
  rupeesFor, unitsBought, withTariff,
} from './market.js';
import { aboutCount, count, inr, profitWord, usd, usdMillions } from './format.js';

/* ---------- Numbers ---------- */

const OTHER_BUYERS = 60; // $ million wanted by everyone who is not importing gold

export const NUMBERS = {
  stripRupees: 1000,
  otherBuyers: OTHER_BUYERS,
  goldBuyers: { normal: 40, rush: 90 },
  importer: { units: 100, sellPrice: 10800, partUnits: 50 },
  gold: { normal: 100, rush: 110, rushGrows: 112, rushFades: 104 },
  exporter: { shirts: 1000, price: 10, cost: 800 },
  haggle: { price: 9.5, movedOrder: 1600 },
  tariff: { rate: 0.2, order: 600, cutPrice: 9, britishShirts: 200, britishPrice: 9 },
  recessionOrder: 700,
};

const N = NUMBERS;
const usual = { wanted: OTHER_BUYERS + N.goldBuyers.normal, offered: 100 };
const rushCrowd = { wanted: OTHER_BUYERS + N.goldBuyers.rush, offered: 100 };

/** Each market is one day's crowd, or one what-if version of a day. */
export const MARKETS = {
  normal: usual,
  goldRush: rushCrowd,
  goldRushWithoutYou: crowdWithout(rushCrowd, N.importer.units * N.gold.rush),
  goldRushHalfGone: { wanted: OTHER_BUYERS + N.goldBuyers.rush / 2, offered: 100 },
  rushGrows: { wanted: 170, offered: 100 },
  rushFades: { wanted: 120, offered: 100 },
  familiesBuyLess: { wanted: OTHER_BUYERS + 40, offered: 100 },
  tariff: { wanted: 100, offered: 60 },
  exportBoom: { wanted: 100, offered: 150 },
  usRecession: { wanted: 100, offered: 70 },
};

export const rateOf = (market) => rateFor(MARKETS[market]);
export const moveOf = (now, was) => rupeeMove(rateOf(now), rateOf(was));

export const goldCost = (goldPrice, market) => rupeesFor(goldPrice, rateOf(market));
export const importerEarns = (goldPrice, market, units = N.importer.units) =>
  importerProfit({ units, sellPrice: N.importer.sellPrice, goldPrice, rate: rateOf(market) });
export const exporterEarns = (market, shirts = N.exporter.shirts, price = N.exporter.price) =>
  exporterProfit({ shirts, price, rate: rateOf(market), cost: N.exporter.cost });
const shirtRupees = (price, market) => rupeesFor(price, rateOf(market));

/* ---------- Phrases built from the numbers ---------- */

const r = (market) => inr(rateOf(market));

/** "$1 now costs ₹95. It was ₹90." The rupee's direction is added unless it is the next question. */
const costsNow = (now, was) =>
  moveOf(now, was) === 'unchanged'
    ? `$1 still costs ${r(now)}.`
    : `$1 now costs ${r(now)}. It was ${r(was)}.`;
const direction = (now, was) =>
  moveOf(now, was) === 'unchanged' ? 'The rupee is unchanged.' : `The rupee is ${moveOf(now, was)}.`;
const fullForm = (now, was) => `${costsNow(now, was)} ${direction(now, was)}`;

const shirtWorking = (shirts, price, market) =>
  `${count(shirts)} × (${inr(shirtRupees(price, market))} − ${inr(N.exporter.cost)})`;

const unitNormal = goldCost(N.gold.normal, 'normal');
const unitDearGold = goldCost(N.gold.rush, 'normal');
const unitRush = goldCost(N.gold.rush, 'goldRush');
const normalMargin = N.importer.sellPrice - unitNormal;
const rushMargin = N.importer.sellPrice - unitRush;
const T = N.tariff;
const shopPaysFull = withTariff(N.exporter.price, T.rate);
const shopPaysCut = withTariff(T.cutPrice, T.rate);
const idleShare = `${Math.round((1 - T.order / N.exporter.shirts) * 100)}%`;
const britishExtra = exporterEarns('tariff', T.britishShirts, T.britishPrice);
const heldAtTariff = exporterEarns('tariff', T.order);
const fewerShirtsOldRate = exporterEarns('normal', T.order);

export const NOTE = 'These numbers are invented and larger than life. The directions are real.';

/* ---------- Predictions ----------
   before / after: the market on the board before and after the answer is seen.
   hidesMove: the board must not name the rupee's direction, because that is the question.
   reveal: 'next' holds the answer back until the market screen that follows. */

const YES_NO = [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }];
const RUPEE_WAYS = [{ id: 'stronger', label: 'Stronger' }, { id: 'weaker', label: 'Weaker' }];
const NORMAL_DAY = { now: 'normal', was: 'normal' };

export const PREDICTIONS = {
  unitCost: {
    before: NORMAL_DAY,
    reveal: 'here',
    parts: [{
      ask: `$1 costs ${r('normal')}. How many rupees do you need for one ${usd(N.gold.normal)} unit of gold?`,
      choices: [
        { id: 'rate', label: r('normal') },
        { id: 'cost', label: inr(unitNormal) },
        { id: 'sell', label: inr(N.importer.sellPrice) },
      ],
      answer: 'cost',
    }],
    reason: `${usd(N.gold.normal)} × ${r('normal')} = ${inr(unitNormal)}. The jeweller’s ${inr(N.importer.sellPrice)} is what you sell it for.`,
  },

  rushRate: {
    before: NORMAL_DAY,
    after: { now: 'goldRush', was: 'normal' },
    reveal: 'next',
    parts: [{
      ask: 'Every gold importer in India is now heading to the dollar counter. What will $1 cost?',
      choices: [
        { id: 'less', label: `Less than ${r('normal')}` },
        { id: 'same', label: `Still ${r('normal')}` },
        { id: 'more', label: `More than ${r('normal')}` },
      ],
      answer: 'more',
    }],
    reason: `${costsNow('goldRush', 'normal')} More people want dollars, and exporters brought no more than yesterday.`,
  },

  rushMove: {
    before: { now: 'goldRush', was: 'normal' },
    hidesMove: true,
    reveal: 'here',
    parts: [{
      ask: `$1 went from ${r('normal')} to ${r('goldRush')}. Is the rupee stronger or weaker?`,
      choices: RUPEE_WAYS,
      answer: 'weaker',
    }],
    reason: `You need ${inr(rateOf('goldRush') - rateOf('normal'))} more to buy the same dollar. ${fullForm('goldRush', 'normal')}`,
  },

  stayedHome: {
    before: { now: 'goldRush', was: 'normal' },
    reveal: 'here',
    recap: 'It is the day of the gold rush, and you need dollars for 100 units.',
    parts: [{
      ask: 'Suppose you had stayed at home. What would $1 have cost?',
      choices: [
        { id: 'normal', label: r('normal') },
        { id: 'some', label: 'About ₹92' },
        { id: 'same', label: `Still about ${r('goldRush')}` },
      ],
      answer: 'same',
    }],
    reason: `You needed only ${usd(N.importer.units * N.gold.rush)}. The whole crowd wanted ${usdMillions(MARKETS.goldRush.wanted)}, so $1 costs ${r('goldRush')} with you or without you.`,
  },

  buyLess: {
    before: NORMAL_DAY,
    after: { now: 'familiesBuyLess', was: 'normal' },
    reveal: 'next',
    recap: `Gold is ${usd(N.gold.rush)} a unit, and Indian families decide to buy less of it.`,
    parts: [{
      ask: 'Gold costs more, as before. Does the rupee weaken this time?',
      choices: YES_NO,
      answer: 'no',
    }],
    reason: `Each unit costs more dollars, but India buys fewer units, so its gold bill stays at ${usdMillions(N.goldBuyers.normal)}. ${fullForm('familiesBuyLess', 'normal')}`,
  },

  exporterDay: {
    before: { now: 'goldRush', was: 'normal' },
    reveal: 'here',
    recap: 'It is the day of the gold rush. You are the shirt exporter, arriving with dollars.',
    parts: [{
      ask: 'The gold importer is having a terrible day. What kind of day are you having?',
      choices: [
        { id: 'worse', label: 'Worse than normal' },
        { id: 'normal', label: 'Normal' },
        { id: 'better', label: 'Better than normal' },
      ],
      answer: 'better',
    }],
    reason: `Each ${usd(N.exporter.price)} shirt now brings you ${inr(shirtRupees(N.exporter.price, 'goldRush'))}. On a normal day it brings ${inr(shirtRupees(N.exporter.price, 'normal'))}.`,
  },

  whoPays: {
    before: NORMAL_DAY,
    reveal: 'here',
    recap: 'America puts a 20% tariff on Indian goods.',
    parts: [{
      ask: 'Who pays the tariff to the American government?',
      choices: [
        { id: 'you', label: 'You' },
        { id: 'buyer', label: 'The American buyer' },
        { id: 'india', label: 'The Indian government' },
      ],
      answer: 'buyer',
    }],
    reason: `The ${usd(N.exporter.price)} shirt now costs the shop ${usd(shopPaysFull)}, so the shop wants fewer of them. That is how the tariff reaches you.`,
  },

  tariffMove: {
    before: NORMAL_DAY,
    after: { now: 'tariff', was: 'normal' },
    reveal: 'next',
    recap: 'After the American tariff, orders fall for every exporter on your street.',
    parts: [{
      ask: 'Exporters now bring fewer dollars to the counter. What happens to the rupee?',
      choices: [
        { id: 'stronger', label: 'It gets stronger' },
        { id: 'same', label: 'No change' },
        { id: 'weaker', label: 'It gets weaker' },
      ],
      answer: 'weaker',
    }],
    reason: `${fullForm('tariff', 'normal')} The same number of people want dollars, and there are fewer to go round.`,
  },

  friend: {
    before: { now: 'tariff', was: 'normal' },
    reveal: 'here',
    parts: [{
      ask: 'A friend says, “The rupee is weak, so exporters must be happy.” You have now lived through two days with a weak rupee. Is your friend right?',
      choices: [
        { id: 'always', label: 'Always' },
        { id: 'never', label: 'Never' },
        { id: 'orders', label: 'Only if the orders are still there' },
      ],
      answer: 'orders',
    }],
    reason: `In the gold rush you kept your order and earned ${inr(exporterEarns('goldRush'))}. After the tariff you lost ${idleShare} of it and earned ${inr(heldAtTariff)}.`,
  },

  exportBoom: {
    transfer: true,
    before: NORMAL_DAY,
    after: { now: 'exportBoom', was: 'normal' },
    reveal: 'here',
    parts: [
      {
        ask: 'What does $1 cost?',
        choices: [
          { id: 'low', label: r('exportBoom') },
          { id: 'same', label: r('normal') },
          { id: 'high', label: r('goldRush') },
        ],
        answer: 'low',
      },
      {
        ask: 'Who is happier?',
        choices: [
          { id: 'importer', label: 'The gold importer' },
          { id: 'exporter', label: 'The shirt exporter' },
        ],
        answer: 'importer',
      },
    ],
    reason: `${fullForm('exportBoom', 'normal')} Gold at ${usd(N.gold.normal)} now costs the importer ${inr(goldCost(N.gold.normal, 'exportBoom'))}. The exporter earns ${inr(shirtRupees(N.exporter.price, 'exportBoom'))} a shirt, so profit on ${count(N.exporter.shirts)} shirts falls to ${inr(exporterEarns('exportBoom'))}.`,
  },

  usRecession: {
    transfer: true,
    before: NORMAL_DAY,
    after: { now: 'usRecession', was: 'normal' },
    reveal: 'here',
    parts: [
      { ask: 'Is the rupee stronger or weaker?', choices: RUPEE_WAYS, answer: 'weaker' },
      {
        ask: 'Do you earn more or less than normal?',
        choices: [{ id: 'more', label: 'More' }, { id: 'less', label: 'Less' }],
        answer: 'less',
      },
    ],
    reason: `${fullForm('usRecession', 'normal')} You earn ${shirtWorking(N.recessionOrder, N.exporter.price, 'usRecession')} = ${inr(exporterEarns('usRecession', N.recessionOrder))}. A normal day earns ${inr(exporterEarns('normal'))}.`,
  },

  backToNormal: {
    transfer: true,
    before: { now: 'normal', was: 'goldRush' },
    hidesMove: true,
    reveal: 'here',
    parts: [{ ask: 'Is the rupee stronger or weaker?', choices: RUPEE_WAYS, answer: 'stronger' }],
    reason: `The same dollar takes fewer rupees. ${fullForm('normal', 'goldRush')}`,
  },
};

/* ---------- Decisions ---------- */

const total = (working, value) => ({ type: 'total', working, shown: profitWord(value) });

export const DECISIONS = {
  buyGold: {
    ask: 'What do you do?',
    choices: [
      {
        id: 'all',
        label: `Buy all ${N.importer.units} now`,
        cost: `Spend ${inr(unitRush * N.importer.units)} today and keep every promise.`,
        outcome: [
          { type: 'p', text: 'Every promise is kept, at a thin profit.' },
          total(`${N.importer.units} × ${inr(rushMargin)}`, importerEarns(N.gold.rush, 'goldRush')),
        ],
      },
      {
        id: 'half',
        label: `Buy ${N.importer.partUnits} and cancel the rest`,
        cost: `Spend ${inr(unitRush * N.importer.partUnits)} today and let some customers down.`,
        outcome: [
          { type: 'p', text: `You spend less and earn half. Customers for the other ${N.importer.units - N.importer.partUnits} units go elsewhere.` },
          total(`${N.importer.partUnits} × ${inr(rushMargin)}`, importerEarns(N.gold.rush, 'goldRush', N.importer.partUnits)),
        ],
      },
      {
        id: 'wait',
        label: 'Wait until tomorrow',
        cost: 'Spend nothing today and pay whatever tomorrow asks.',
        outcome: [
          { type: 'p', text: 'You are betting on tomorrow’s queue. It could go either way.' },
          {
            type: 'cases',
            cases: [
              ['The rush grows', 'rushGrows', N.gold.rushGrows],
              ['The rush fades', 'rushFades', N.gold.rushFades],
            ].map(([title, market, gold]) => ({
              title,
              rows: [
                ['Gold', usd(gold)],
                ['Dollars wanted', usdMillions(MARKETS[market].wanted)],
                ['$1 costs', { rate: market, was: 'goldRush', than: 'than today' }],
                ['One unit costs', inr(goldCost(gold, market))],
              ],
              total: profitWord(importerEarns(gold, market)),
            })),
          },
          { type: 'p', text: 'Waiting was a bet on two prices at once, the price of gold and the price of a dollar.' },
        ],
      },
    ],
  },

  haggle: {
    ask: 'What do you tell the buyer?',
    choices: [
      {
        id: 'keep',
        label: `Keep the price at ${usd(N.exporter.price)}`,
        cost: 'Give up the chance of a bigger order.',
        outcome: [
          total(shirtWorking(N.exporter.shirts, N.exporter.price, 'goldRush'), exporterEarns('goldRush')),
        ],
      },
      {
        id: 'cut',
        label: `Cut to ${usd(N.haggle.price)}`,
        cost: `Give up ${inr(shirtRupees(N.exporter.price, 'goldRush') - shirtRupees(N.haggle.price, 'goldRush'))} on every shirt.`,
        outcome: [
          { type: 'p', text: 'The buyer said “might”, so there are two ways this can go.' },
          {
            type: 'cases',
            cases: [
              ['The buyer moves the order', N.haggle.movedOrder],
              ['The buyer orders the same', N.exporter.shirts],
            ].map(([title, shirts]) => ({
              title,
              rows: [
                ['Shirts', count(shirts)],
                ['Working', shirtWorking(shirts, N.haggle.price, 'goldRush')],
              ],
              total: profitWord(exporterEarns('goldRush', shirts, N.haggle.price)),
            })),
          },
        ],
      },
    ],
  },

  tariffAnswer: {
    ask: 'How do you answer the tariff?',
    choices: [
      {
        id: 'hold',
        label: `Hold at ${usd(N.exporter.price)}`,
        cost: `${idleShare} of the factory sits idle.`,
        outcome: [
          { type: 'p', text: `You sell ${count(T.order)} shirts, and ${idleShare} of the factory sits idle.` },
          total(shirtWorking(T.order, N.exporter.price, 'tariff'), heldAtTariff),
        ],
      },
      {
        id: 'cut',
        label: `Cut to ${usd(T.cutPrice)}`,
        cost: `Give up ${usd(N.exporter.price - T.cutPrice)} on every shirt to keep the full order.`,
        outcome: [
          { type: 'p', text: `The shop pays ${usd(shopPaysCut)} after tariff and keeps the full order. Everyone keeps working, for very little profit.` },
          total(shirtWorking(N.exporter.shirts, T.cutPrice, 'tariff'), exporterEarns('tariff', N.exporter.shirts, T.cutPrice)),
        ],
      },
      {
        id: 'british',
        label: `Hold at ${usd(N.exporter.price)} and find a British buyer`,
        cost: `Sell the British shop its shirts for ${usd(T.britishPrice)}.`,
        outcome: [
          { type: 'p', text: `The British shop takes ${count(T.britishShirts)} shirts at ${usd(T.britishPrice)}, on top of the ${count(T.order)} going to America.` },
          total(`${inr(heldAtTariff)} + ${shirtWorking(T.britishShirts, T.britishPrice, 'tariff')}`, heldAtTariff + britishExtra),
        ],
      },
    ],
  },
};

/* ---------- Screens ----------
   kind: news, predict, market, decide or result, plus the intros and the exam question.
   board: the market shown on the strip. Leave it out before the market has opened. */

const RUSH = { now: 'goldRush', was: 'normal' };
const LESS = { now: 'familiesBuyLess', was: 'normal' };
const CALM_AGAIN = { now: 'normal', was: 'goldRush' };
const TARIFF = { now: 'tariff', was: 'normal' };

const p = (text) => ({ type: 'p', text });
const rateCell = (now, was = 'normal') => ({ rate: now, was });

export const SCREENS = [
  {
    id: 's1-intro', story: 's1', scene: 1, kind: 'news',
    title: 'You import gold',
    blocks: [
      p('You run a small gold import business in Mumbai. You buy from a refinery in Switzerland, which wants to be paid in dollars. You sell to jewellers, who pay you in rupees.'),
      p(`In this game gold is sold in “units” that start at ${usd(N.gold.normal)} each. It is a made-up unit.`),
    ],
    next: 'Open the shop',
  },
  {
    id: 's1-1-news', story: 's1', scene: 1, kind: 'news',
    title: 'A normal day',
    blocks: [
      p(`You have promised ${N.importer.units} units of gold to your jewellers at ${inr(N.importer.sellPrice)} each. The price is fixed. The refinery charges ${usd(N.gold.normal)} a unit. You have rupees, and the refinery wants dollars, so you walk to the dollar counter.`),
      p('Across the counter stands a shirt exporter from Tiruppur. An American shop has just paid them in dollars, and they need rupees for wages. You have what they want, and they have what you want.'),
    ],
    next: 'Work out the cost',
  },
  { id: 's1-1-predict', story: 's1', scene: 1, kind: 'predict', title: 'What will you pay?', predict: 'unitCost', next: 'See the counter' },
  {
    id: 's1-1-market', story: 's1', scene: 1, kind: 'market', board: NORMAL_DAY,
    title: 'The dollar counter',
    blocks: [
      p('People who want dollars are importers. They bring rupees. People who have dollars are exporters. They want rupees.'),
      { type: 'crowd', now: 'normal', was: 'normal' },
      p('Every extra block of $10 million wanted would make a dollar cost ₹1 more.'),
      { type: 'note' },
    ],
    next: 'Sell the gold',
  },
  {
    id: 's1-1-result', story: 's1', scene: 1, kind: 'result', board: NORMAL_DAY,
    title: `A normal day earns ${inr(importerEarns(N.gold.normal, 'normal'))}`,
    blocks: [
      {
        type: 'sum',
        rows: [
          ['One unit sells for', inr(N.importer.sellPrice)],
          ['One unit costs', inr(unitNormal)],
          ['You make', `${inr(normalMargin)} a unit`],
          [`On ${N.importer.units} units`, profitWord(importerEarns(N.gold.normal, 'normal'))],
        ],
      },
    ],
    next: 'Next morning',
  },

  {
    id: 's1-2-news', story: 's1', scene: 2, kind: 'news', board: NORMAL_DAY,
    title: 'World on edge: families rush to buy gold',
    blocks: [
      p('People everywhere are worried about the economy and want something safe.'),
      p(`The refinery calls. Gold is now ${usd(N.gold.rush)} a unit. Your phone keeps ringing too, because every jeweller in India wants more gold.`),
    ],
    next: 'Make a prediction',
  },
  { id: 's1-2-predict', story: 's1', scene: 2, kind: 'predict', board: NORMAL_DAY, title: 'Before you reach the counter', predict: 'rushRate', next: 'Go to the counter' },

  {
    id: 's1-3-market', story: 's1', scene: 3, kind: 'market', board: RUSH, hideMoveUntil: 'rushMove',
    title: 'The queue is out of the door',
    blocks: [
      p(`The exporter from Tiruppur is there with the same number of dollars as yesterday. Someone ahead of you calls out ₹92. Someone else offers ₹94. By the time you reach the counter, a dollar costs ${r('goldRush')}.`),
      { type: 'crowd', now: 'goldRush', was: 'normal' },
      { type: 'verdict', of: 'rushRate' },
      p(`Gold importers wanted ${usdMillions(N.goldBuyers.normal)} on a normal day. Today they want ${usdMillions(N.goldBuyers.rush)}.`),
    ],
    next: 'Think about the rupee',
  },
  { id: 's1-3-predict', story: 's1', scene: 3, kind: 'predict', board: RUSH, title: 'Which way did the rupee move?', predict: 'rushMove', next: 'Count the damage' },
  {
    id: 's1-3-result', story: 's1', scene: 3, kind: 'result', board: RUSH,
    title: 'You were hit twice',
    blocks: [
      {
        type: 'ladder', side: 'importer',
        limit: { label: 'You sell at', value: N.importer.sellPrice, shown: inr(N.importer.sellPrice) },
        steps: [
          { label: 'Normal day', working: `${usd(N.gold.normal)} × ${r('normal')}`, value: unitNormal, shown: inr(unitNormal) },
          { label: 'Gold gets dearer in dollars', working: `${usd(N.gold.rush)} × ${r('normal')}`, value: unitDearGold, shown: inr(unitDearGold), change: `${inr(unitDearGold - unitNormal)} more` },
          { label: 'The rupee gets weaker', working: `${usd(N.gold.rush)} × ${r('goldRush')}`, value: unitRush, shown: inr(unitRush), change: `${inr(unitRush - unitDearGold)} more` },
        ],
      },
      p('The world raised the price of gold, and then the queue at the counter raised the price of the dollars you pay with.'),
    ],
    next: 'Decide what to do',
  },

  {
    id: 's1-4-decide', story: 's1', scene: 4, kind: 'decide', board: RUSH,
    title: 'Your jewellers need the gold by tomorrow evening',
    blocks: [
      p(`Your jewellers are still paying the ${inr(N.importer.sellPrice)} you agreed. Your profit has dropped from ${inr(normalMargin)} a unit to ${inr(rushMargin)}.`),
    ],
    decide: 'buyGold', next: 'Make this choice',
  },
  { id: 's1-4-result', story: 's1', scene: 4, kind: 'result', board: RUSH, title: 'What your choice did', outcomeOf: 'buyGold', next: 'Think it over' },

  { id: 's1-5-predict', story: 's1', scene: 5, kind: 'predict', board: RUSH, title: 'Was it you?', predict: 'stayedHome', next: 'Try it at the counter' },
  {
    id: 's1-5-market', story: 's1', scene: 5, kind: 'market', board: RUSH,
    title: 'Take people out of the queue',
    blocks: [
      {
        type: 'whatIf',
        was: 'normal',
        options: [
          { id: 'everyone', label: 'Everyone is here', market: 'goldRush', text: `The whole crowd wants ${usdMillions(MARKETS.goldRush.wanted)}.` },
          { id: 'you', label: 'Remove yourself', market: 'goldRushWithoutYou', decimals: 2, text: `You needed only ${usd(N.importer.units * N.gold.rush)}. $1 still costs ${inr(rateOf('goldRushWithoutYou'), 2)}.` },
          { id: 'half', label: 'Remove half the gold importers', market: 'goldRushHalfGone', text: `Dollars wanted drop to ${usdMillions(MARKETS.goldRushHalfGone.wanted)}, and $1 costs ${r('goldRushHalfGone')}.` },
        ],
      },
      p(`One importer is too small to move the rupee. All of them together moved it by ${inr(rateOf('goldRush') - rateOf('normal'))}.`),
    ],
    next: 'Rewind the morning',
  },

  {
    id: 's1-6-news', story: 's1', scene: 6, kind: 'news', board: NORMAL_DAY,
    title: 'Families look at the price and walk away',
    blocks: [
      p(`Rewind to this morning. Gold is again ${usd(N.gold.rush)} a unit. This time Indian families look at the price and decide to buy less.`),
    ],
    next: 'Make a prediction',
  },
  { id: 's1-6-predict', story: 's1', scene: 6, kind: 'predict', board: NORMAL_DAY, title: 'Same price, different crowd', predict: 'buyLess', next: 'Go to the counter' },
  {
    id: 's1-6-market', story: 's1', scene: 6, kind: 'market', board: LESS,
    title: 'No queue today',
    blocks: [
      { type: 'crowd', now: 'familiesBuyLess', was: 'normal' },
      { type: 'verdict', of: 'buyLess' },
    ],
    next: 'Compare the days',
  },
  {
    id: 's1-6-result', story: 's1', scene: 6, kind: 'result', board: LESS,
    title: 'The total bill is what counts',
    blocks: [
      {
        type: 'table',
        head: ['', 'Normal day', 'Case A: families rush to buy', 'Case B: families buy less'],
        rows: [
          ['Price of a unit', usd(N.gold.normal), usd(N.gold.rush), usd(N.gold.rush)],
          ['Units India buys', aboutCount(unitsBought(N.goldBuyers.normal, N.gold.normal)), aboutCount(unitsBought(N.goldBuyers.rush, N.gold.rush)), aboutCount(unitsBought(N.goldBuyers.normal, N.gold.rush))],
          ['India’s gold bill', usdMillions(N.goldBuyers.normal), usdMillions(N.goldBuyers.rush), usdMillions(N.goldBuyers.normal)],
          ['$1 costs', rateCell('normal'), rateCell('goldRush'), rateCell('familiesBuyLess')],
          ['Your cost per unit', inr(unitNormal), inr(unitRush), inr(goldCost(N.gold.rush, 'familiesBuyLess'))],
        ],
      },
      p('The price of gold rose in both cases. The rupee weakened only in Case A, because only there did India need more dollars in total.'),
      { type: 'exam', text: 'Demand for crude oil barely falls when its price rises, so dearer oil usually behaves like Case A.' },
      {
        type: 'life', id: 'gold',
        text: 'In November 2026 the average world gold price was about 7% lower than in October. India’s gold import bill still rose 76%, to $9.68 billion, during the festival season. The bill can rise when the price falls, if people buy enough.',
        source: 'MetalsCost, citing the Commerce Ministry and Financial Express',
        url: 'https://metalscost.com/news/india-gold-imports-more-than-double-9-68-billion-november-record-trade-gap',
      },
    ],
    next: 'Cross the counter',
  },

  {
    id: 's2-intro', story: 's2', scene: 1, kind: 'news',
    title: 'You export shirts',
    blocks: [
      p('You are now the person from Tiruppur who was standing across the counter. You make shirts for an American shop.'),
      p(`The shop pays ${usd(N.exporter.price)} a shirt. Your cotton and wages cost ${inr(N.exporter.cost)} a shirt, paid in rupees. A normal order is ${count(N.exporter.shirts)} shirts.`),
    ],
    next: 'Go to the counter',
  },
  {
    id: 's2-1-news', story: 's2', scene: 1, kind: 'news', board: RUSH,
    title: 'The gold rush, from the other side',
    blocks: [
      p(`It is the day of the gold rush. You arrive with your dollars. Yesterday people were polite. Today a gold importer is almost pleading with you to sell. A dollar gets you ${r('goldRush')}.`),
    ],
    next: 'Make a prediction',
  },
  { id: 's2-1-predict', story: 's2', scene: 1, kind: 'predict', board: RUSH, title: 'How is your day going?', predict: 'exporterDay', next: 'See the crowd' },
  {
    id: 's2-1-market', story: 's2', scene: 1, kind: 'market', board: RUSH,
    title: 'Everyone wants what you have',
    blocks: [
      { type: 'crowd', now: 'goldRush', was: 'normal' },
      p('Gold importers fill the queue. You and the other exporters brought the same dollars as yesterday.'),
      { type: 'note', onlyIfSkipped: 's1' },
    ],
    next: 'Count your money',
  },
  {
    id: 's2-1-result', story: 's2', scene: 1, kind: 'result', board: RUSH,
    title: `The weaker rupee paid you ${inr(exporterEarns('goldRush') - exporterEarns('normal'))} more`,
    blocks: [
      {
        type: 'table',
        head: ['', 'Normal day', 'Gold rush'],
        rows: [
          ['$1 costs', rateCell('normal'), rateCell('goldRush')],
          [`Rupees from one ${usd(N.exporter.price)} shirt`, inr(shirtRupees(N.exporter.price, 'normal')), inr(shirtRupees(N.exporter.price, 'goldRush'))],
          ['Profit per shirt', inr(exporterEarns('normal', 1)), inr(exporterEarns('goldRush', 1))],
          [`Profit on ${count(N.exporter.shirts)} shirts`, inr(exporterEarns('normal')), inr(exporterEarns('goldRush'))],
        ],
      },
      p(`You made the same shirts for the same ${usd(N.exporter.price)}.`),
    ],
    next: 'Answer the phone',
  },

  {
    id: 's2-2-decide', story: 's2', scene: 2, kind: 'decide', board: RUSH,
    title: 'The American buyer calls',
    blocks: [
      p(`“Your rupee has fallen. Can you do ${usd(N.haggle.price)}? If you can, I might move an order to you from Bangladesh.”`),
    ],
    decide: 'haggle', next: 'Give this answer',
  },
  {
    id: 's2-2-result', story: 's2', scene: 2, kind: 'result', board: RUSH,
    title: 'What your answer did', outcomeOf: 'haggle',
    blocks: [
      p(`At ${usd(N.haggle.price)} you still earn slightly more per shirt than on a normal day. This is why a weaker rupee makes Indian exports cheaper abroad: you can lower the dollar price and still cover your rupee costs. Whether it pays depends on how many extra shirts the buyer orders.`),
    ],
    next: 'A new day',
  },

  {
    id: 's2-3-news', story: 's2', scene: 3, kind: 'news', board: CALM_AGAIN,
    title: 'America puts a 20% tariff on Indian goods',
    blocks: [p(`The gold rush is over and $1 costs ${r('normal')} again. Then the news comes in.`)],
    next: 'Think about who pays',
  },
  { id: 's2-3-predict', story: 's2', scene: 3, kind: 'predict', board: CALM_AGAIN, title: 'Who pays?', predict: 'whoPays', next: 'Wait for the call' },
  {
    id: 's2-3-call', story: 's2', scene: 3, kind: 'news', board: NORMAL_DAY,
    title: 'The buyer cuts your order',
    blocks: [p(`A day later the phone rings. You were making ${count(N.exporter.shirts)} shirts. Now the shop wants ${count(T.order)}. Every exporter on your street gets the same call.`)],
    next: 'Make a prediction',
  },
  { id: 's2-3-predict2', story: 's2', scene: 3, kind: 'predict', board: NORMAL_DAY, title: 'Fewer dollars are coming', predict: 'tariffMove', next: 'Go to the counter' },
  {
    id: 's2-3-market', story: 's2', scene: 3, kind: 'market', board: TARIFF,
    title: 'Your side of the counter is half empty',
    blocks: [
      { type: 'crowd', now: 'tariff', was: 'normal' },
      { type: 'verdict', of: 'tariffMove' },
      p('Nobody rushed to buy dollars this time. The rupee weakened because fewer dollars arrived.'),
    ],
    next: 'Decide what to do',
  },

  {
    id: 's2-4-decide', story: 's2', scene: 4, kind: 'decide', board: TARIFF,
    title: 'The shop wants fewer shirts',
    blocks: [
      p(`At ${usd(N.exporter.price)}, the shop pays ${usd(shopPaysFull)} a shirt after tariff and takes ${count(T.order)}. You can live with that, cut your price, or look for another buyer.`),
    ],
    decide: 'tariffAnswer', next: 'Make this choice',
  },
  {
    id: 's2-4-result', story: 's2', scene: 4, kind: 'result', board: TARIFF,
    title: 'What your choice did', outcomeOf: 'tariffAnswer',
    blocks: [p(`Every choice earns less than the normal ${inr(exporterEarns('normal'))}.`)],
    next: 'Meet a friend',
  },

  { id: 's2-5-predict', story: 's2', scene: 5, kind: 'predict', board: TARIFF, title: 'Is a weak rupee always good for you?', predict: 'friend', next: 'Compare the days' },
  {
    id: 's2-5-result', story: 's2', scene: 5, kind: 'result', board: TARIFF,
    title: 'Two weak rupees, two different days',
    blocks: [
      {
        type: 'table',
        head: ['', 'Normal day', 'Case A: gold rush', `Case B: tariff, price held at ${usd(N.exporter.price)}`],
        rows: [
          ['Why the rupee moved', 'It did not', 'More dollars wanted', 'Fewer dollars offered'],
          ['$1 costs', rateCell('normal'), rateCell('goldRush'), rateCell('tariff')],
          ['Shirts ordered', count(N.exporter.shirts), count(N.exporter.shirts), count(T.order)],
          ['Your profit', inr(exporterEarns('normal')), inr(exporterEarns('goldRush')), inr(heldAtTariff)],
        ],
      },
      { type: 'h', text: 'Two forces inside Case B' },
      {
        type: 'ladder', side: 'exporter',
        steps: [
          { label: 'Normal day', working: `${count(N.exporter.shirts)} shirts at ${r('normal')} a dollar`, value: exporterEarns('normal'), shown: inr(exporterEarns('normal')) },
          { label: `You lose ${count(N.exporter.shirts - T.order)} shirts`, working: `${count(T.order)} shirts at ${r('normal')} a dollar`, value: fewerShirtsOldRate, shown: inr(fewerShirtsOldRate), change: `${inr(exporterEarns('normal') - fewerShirtsOldRate)} less` },
          { label: 'The rupee gets weaker', working: `${count(T.order)} shirts at ${r('tariff')} a dollar`, value: heldAtTariff, shown: inr(heldAtTariff), change: `${inr(heldAtTariff - fewerShirtsOldRate)} more` },
        ],
      },
      p('The weaker rupee softened the blow. It did not cancel it.'),
      {
        type: 'life', id: 'tariff',
        text: 'In December 2026 India and the US announced a trade deal with a 17% US tariff on eligible Indian goods. It was not yet in force on 15 December.',
        source: 'Business Standard',
        url: 'https://www.business-standard.com/economy/news/from-penalties-to-proposed-17-rate-a-timeline-of-us-tariffs-on-india-126121500208_1.html',
      },
    ],
    next: 'See both sides',
  },

  {
    id: 'end-both', story: 'end', kind: 'result', board: NORMAL_DAY,
    title: 'One counter, two people',
    blocks: [
      {
        type: 'table',
        head: ['Day', '$1 costs', 'Gold importer: cost of one unit', 'Shirt exporter: profit'],
        rows: [
          ['Normal', rateCell('normal'), inr(unitNormal), inr(exporterEarns('normal'))],
          ['Gold rush', rateCell('goldRush'), inr(unitRush), inr(exporterEarns('goldRush'))],
          ['Tariff', rateCell('tariff'), inr(goldCost(N.gold.normal, 'tariff')), inr(heldAtTariff)],
        ],
      },
      p('Next come three new situations, with no hints.'),
    ],
    next: 'Try the first one',
  },
  {
    id: 'end-q1', story: 'end', kind: 'predict', board: NORMAL_DAY,
    title: 'American shoppers suddenly love Indian clothes',
    blocks: [p(`Dollars offered rise to ${usdMillions(MARKETS.exportBoom.offered)}. Your own order stays at ${count(N.exporter.shirts)} shirts.`)],
    predict: 'exportBoom', next: 'Next situation',
  },
  {
    id: 'end-q2', story: 'end', kind: 'predict', board: NORMAL_DAY,
    title: 'America falls into recession',
    blocks: [p(`Your order drops to ${count(N.recessionOrder)} shirts, and dollars offered fall to ${usdMillions(MARKETS.usRecession.offered)}. There is no tariff.`)],
    predict: 'usRecession', next: 'Next situation',
  },
  {
    id: 'end-q3', story: 'end', kind: 'predict', board: CALM_AGAIN,
    title: 'Another morning at the counter',
    blocks: [p(`Yesterday $1 cost ${r('goldRush')}. Today it costs ${r('normal')}.`)],
    predict: 'backToNormal', next: 'Keep going',
  },
  // Any story prediction the player missed is asked again here. See sequence() in flow.js.
  {
    id: 'end-exam', story: 'end', kind: 'exam',
    title: 'One question, the way an exam asks it',
    blocks: [p('Explain how a rise in gold imports can weaken the rupee, and who gains and who loses.')],
    next: 'Compare with a model answer',
  },
  {
    id: 'end-model', story: 'end', kind: 'model',
    title: 'Your answer and a model answer',
    model: [
      'Importers pay for gold in dollars, so a rise in India’s gold bill raises the demand for dollars. If the supply of dollars does not rise to match, each dollar costs more rupees, and the rupee weakens.',
      'Importers lose because every dollar purchase costs more rupees. Exporters gain because each dollar they earn brings more rupees, as long as their orders hold up.',
      'The effect depends on the total gold bill, so a higher gold price with fewer units bought may leave the rupee unchanged.',
    ],
    blocks: [
      {
        type: 'life', id: 'rate',
        text: 'The real rate on 21 December 2026 was ₹92.37 to a dollar. The real market also includes foreign investors and the RBI, which this game leaves out.',
        source: 'Business Recorder, citing Reuters',
        url: 'https://www.brecorder.com/news/40454619/indian-rupee-ends-subdued-trading-session-a-tad-lower-as-traders-gauge-oil-flows',
      },
    ],
    next: 'Back to the start',
  },
];

export const STORIES = {
  s1: { name: 'Story 1', role: 'The gold importer', has: 'Has rupees, needs dollars' },
  s2: { name: 'Story 2', role: 'The shirt exporter', has: 'Has dollars, needs rupees' },
};

/** The two lines on the board, as numbers. */
export function boardFor({ now, was }) {
  const nowRate = rateOf(now);
  const wasRate = rateOf(was);
  return {
    now: nowRate,
    was: wasRate,
    move: rupeeMove(nowRate, wasRate),
    buys: dollarsFor(N.stripRupees, nowRate),
    bought: dollarsFor(N.stripRupees, wasRate),
  };
}
