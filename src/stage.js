// The drawn scene: the counter, its sign, the two crowds, Meera and Kabir.
// The middle 360 by 300 units always fit on screen. Wider screens see more of the town.

import { PERSON, ROLES } from './days.js';
import { play, s } from './dom.js';
import { inr, usd } from './format.js';
import { rateFor, rupeeMove } from './market.js';
import {
  BOARD, CLERK, COIN, DESK, DOLLARS, FACE, LEADS, MOON, ORDER, RUPEES, SUN, THOUGHT, TOWN, person,
} from './pictures.js';
import { traceAll } from './sketch.js';

const CORE = { width: 360, height: 300 };
const LARGEST = 2.4; // pixels per unit, so the scene never looms on a big laptop screen
const WALK = 1000;
const GAP = 340;
const EASE = 'cubic-bezier(0.25, 0.6, 0.3, 1)';

const SIDES = {
  importer: { x: 124, out: -1, clothes: ['ochre', 'clay', 'wood'], holds: 'ochre', stands: 104, thinks: 42 },
  exporter: { x: 236, out: 1, clothes: ['sage', 'moss', 'mist'], holds: 'sage', stands: 256, thinks: 318 },
};
const ROWS = 3;
const LEAD_SIZE = 1.65;
const GROUND = 292;

const put = (x, y, size = 1) => `translate(${x}px, ${y}px) scale(${size})`;

/** A drawing as an SVG group. The ink is traced twice, and the two take turns, so lines breathe. */
export function draw({ wash, ink }, seed = 1) {
  return s('g', {},
    wash.map(([colour, shape], i) => s('path', { class: 'wash', style: `fill: var(--${colour})`, d: traceAll([shape], seed + i, 0.9) })),
    ink.length > 0 && [0, 1].map((frame) => s('path', { class: `ink ink-${frame}`, d: traceAll(ink, seed * 31 + frame) })));
}

/** Swaps the two tracings a little over twice a second, unless motion is reduced. */
export function startBreathing(isStill) {
  let frame = 0;
  setInterval(() => {
    if (document.hidden || isStill()) return;
    frame = 1 - frame;
    document.documentElement.dataset.ink = frame;
  }, 430);
}

export function createStage() {
  const at = (x, y, el, size) => { el.style.transform = put(x, y, size); return el; };
  const group = (...children) => s('g', {}, ...children);

  /* ---------- What never changes ---------- */

  const sun = at(52, 40, draw(SUN));
  const moon = at(52, 40, draw(MOON));
  moon.style.opacity = 0;
  const dusk = s('rect', { class: 'dusk', x: -2000, y: -2000, width: 4400, height: 4400 });

  const price = s('text', { class: 'sign-price', x: 180, y: 76, 'text-anchor': 'middle' });
  const word = s('text', { class: 'sign-word', x: 180, y: 96, 'text-anchor': 'middle' });
  const priceBox = s('g', { class: 'sign-pop' }, price);

  const coinFaces = Object.fromEntries(Object.entries(FACE).map(([mood, face]) => [mood, at(0, 50, draw(face, 3), 1.1)]));
  const coin = s('g', { class: 'coin' }, draw(COIN), s('text', { class: 'coin-mark', x: 0, y: 1, 'text-anchor': 'middle' }, '₹'), Object.values(coinFaces));
  at(304, 66, coin);

  const label = (x, text) => s('text', { class: 'crowd-word', x, y: 116, 'text-anchor': 'middle' }, text);

  /* ---------- Crowds ---------- */

  const crowds = Object.fromEntries(Object.keys(SIDES).map((side) => [side, {
    people: [],
    rows: Array.from({ length: ROWS }, () => group()),
  }]));

  const slot = (side, i) => {
    const { x, out } = SIDES[side];
    const [column, row] = [Math.floor(i / ROWS), i % ROWS];
    return [x + out * (column * 23 + row * 7), 180 + row * 11];
  };

  function addPerson(side) {
    const { people, rows } = crowds[side];
    const i = people.length;
    const { clothes, holds, out } = SIDES[side];
    const body = draw(person((i * 7 + (out > 0 ? 2 : 0)) % 4, clothes[(i * 5) % 3], holds), 40 + i + (out > 0 ? 100 : 0));
    const facing = s('g', { style: `transform: scale(${-out}, 1)` }, body);
    const step = group(facing);
    const el = at(...slot(side, i), group(step));
    people.push({ el, step, facing });
    rows[i % ROWS].append(el);
    return people.at(-1);
  }

  const bob = (step, delay) => play(step,
    [{ transform: 'rotate(-4deg)' }, { transform: 'rotate(4deg)' }],
    { duration: 250, iterations: WALK / 250, direction: 'alternate', delay });

  async function arrive(side, order, quick) {
    const i = crowds[side].people.length;
    const { el, step } = addPerson(side);
    const [x, y] = slot(side, i);
    const delay = order * (quick ? 60 : GAP);
    bob(step, delay);
    await play(el, [
      { transform: put(x + SIDES[side].out * 130, y), opacity: 0 },
      { opacity: 1, offset: 0.3 },
      { transform: put(x, y), opacity: 1 },
    ], { duration: WALK, delay, easing: EASE });
  }

  async function leave(side, order, quick) {
    const { el, step, facing } = crowds[side].people.pop();
    const [x, y] = slot(side, crowds[side].people.length);
    const { out } = SIDES[side];
    const delay = order * (quick ? 60 : GAP);
    bob(step, delay);
    facing.style.transform = `scale(${out}, 1)`;
    await play(el, [
      { transform: put(x, y), opacity: 1 },
      { opacity: 1, offset: 0.7 },
      { transform: put(x + out * 130, y), opacity: 0 },
    ], { duration: WALK, delay, easing: 'ease-in' });
    el.remove();
  }

  /* ---------- The sign ---------- */

  let shown = { rate: null, was: null };

  function setSign(rate, was) {
    if (shown.rate === rate && shown.was === was) return;
    const popped = shown.rate !== null && shown.rate !== rate;
    shown = { rate, was };
    const move = rupeeMove(rate, was);
    price.textContent = `$1 = ${inr(rate)}`;
    word.textContent = move === 'same' ? 'rupee the same' : `rupee ${move}`;
    svg.setAttribute('aria-label', `The counter's sign: one dollar costs ${inr(rate)}. Rupee ${move}.`);
    svg.dataset.rate = rate;
    svg.dataset.move = move;
    // The rupee itself shrinks and droops when it is weak, and grows and smiles when it is strong.
    const strength = rateFor({ wanted: 0, offered: 0 }) - rate;
    at(304, 66, coin, 1 + strength * 0.06);
    const mood = strength > 0 ? 'happy' : strength < 0 ? 'sad' : 'flat';
    for (const [name, face] of Object.entries(coinFaces)) face.style.opacity = name === mood ? 1 : 0;
    if (popped) play(priceBox, [{ transform: 'scale(1.12)' }, { transform: 'none' }], { duration: 320, easing: EASE });
  }

  /* ---------- Meera and Kabir ---------- */

  const leads = Object.fromEntries(Object.entries(LEADS).map(([role, look], i) => {
    const faces = Object.fromEntries(Object.entries(FACE).map(([mood, face]) => [mood, draw(face, 7 + i)]));
    const hop = group(draw(look, 70 + i), Object.values(faces));
    const el = at(SIDES[role].stands, GROUND, s('g', { class: 'lead' }, hop), LEAD_SIZE);
    return [role, { el, hop, faces }];
  }));

  // What each lead trades, and its price in dollars: a bar of gold, or an order of shirts.
  const lotPrice = { importer: ROLES.importer.goldPrice, exporter: ROLES.exporter.shirts * ROLES.exporter.price };
  const thought = Object.fromEntries(Object.keys(SIDES).map((role) => [role, at(SIDES[role].thinks, 246,
    s('g', { class: 'part' }, draw(THOUGHT, 5), at(-13, -19, draw(ORDER[role], 6), 0.62),
      s('text', { class: 'thought-amount', x: 0, y: 15, 'text-anchor': 'middle' }, usd(lotPrice[role]))))]));

  const clerk = s('g', { class: 'clerk' }, draw(CLERK));

  const parts = {
    sign: s('g', { class: 'part' }, draw(BOARD), priceBox, word, coin),
    counter: s('g', { class: 'part' }, at(180, 156, group(clerk)), draw(DESK, 9)),
    wanted: s('g', { class: 'part' }, label(66, 'want dollars'), crowds.importer.rows),
    offered: s('g', { class: 'part' }, label(294, 'have dollars'), crowds.exporter.rows),
  };

  const notes = {
    rupees: s('g', { class: 'note-flying' }, draw(RUPEES), s('text', { x: 0, y: 6, 'text-anchor': 'middle' }, '₹')),
    dollars: s('g', { class: 'note-flying' }, draw(DOLLARS), s('text', { x: 0, y: 6, 'text-anchor': 'middle' }, '$')),
  };

  const svg = s('svg', { class: 'stage', role: 'img', 'data-part': 'scene' },
    TOWN.map((part, i) => draw(part, 200 + i)),
    sun, moon,
    parts.sign, parts.counter, parts.wanted, parts.offered,
    leads.importer.el, leads.exporter.el,
    Object.values(thought),
    dusk, Object.values(notes));

  const notesFor = (role) => (role === 'importer' ? { give: notes.rupees, get: notes.dollars } : { give: notes.dollars, get: notes.rupees });
  const cross = (el, from, to) => play(el,
    [{ transform: from, opacity: 0 }, { opacity: 1, offset: 0.2 }, { opacity: 1, offset: 0.8 }, { transform: to, opacity: 0 }],
    { duration: 700, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' });

  /* ---------- What the game asks of it ---------- */

  const counts = () => ({ wanted: crowds.importer.people.length * PERSON, offered: crowds.exporter.people.length * PERSON });
  let dayBegan = null; // the rate this day started with

  return {
    svg,

    /** Fits the middle of the scene between two heights on the page, in pixels. */
    fit({ width, height, top, bottom }) {
      const scale = Math.min(width / CORE.width, (bottom - top) / CORE.height, LARGEST);
      const spare = (bottom - top - CORE.height * scale) / 2;
      const foot = bottom - Math.max(0, spare);
      svg.setAttribute('viewBox', [CORE.width / 2 - width / scale / 2, CORE.height - foot / scale, width / scale, height / scale].join(' '));
    },

    /** Draws this crowd at once. `was` is the rate the day began at, if not the rate now. */
    begin(crowd, was) {
      while (crowds.importer.people.length < crowd.wanted / PERSON) addPerson('importer');
      while (crowds.exporter.people.length < crowd.offered / PERSON) addPerson('exporter');
      for (const side of Object.keys(crowds)) {
        const want = (side === 'importer' ? crowd.wanted : crowd.offered) / PERSON;
        while (crowds[side].people.length > want) crowds[side].people.pop().el.remove();
      }
      this.open(was);
    },

    /** Puts the rate now on the sign, beside the rate the day began at (by default, this one). */
    open(was = rateFor(counts())) {
      dayBegan = was;
      setSign(rateFor(counts()), was);
    },

    crowd: counts,

    /** People walk in or out one by one, and the sign follows each of them. */
    async crowdTo(crowd, { quick = false, sign = true } = {}) {
      const target = { importer: crowd.wanted / PERSON, exporter: crowd.offered / PERSON };
      let rate = rateFor(counts());
      const moving = [];
      for (const side of Object.keys(crowds)) {
        const change = target[side] - crowds[side].people.length;
        const effect = Math.sign(change) * (side === 'importer' ? 1 : -1);
        for (let i = 0; i < Math.abs(change); i++) {
          moving.push((change > 0 ? arrive : leave)(side, i, quick).then(() => {
            rate += effect;
            if (sign && !quick) setSign(rate, dayBegan);
          }));
        }
      }
      await Promise.all(moving);
      if (sign && !quick) setSign(rateFor(crowd), dayBegan);
    },

    /** The sun sets, the moon crosses, and it is tomorrow. */
    async night() {
      await Promise.all([
        play(sun, [{ transform: put(52, 40), opacity: 1 }, { transform: put(52, 110), opacity: 0, offset: 0.35 }, { transform: put(52, 110), opacity: 0, offset: 0.65 }, { transform: put(52, 40), opacity: 1 }], { duration: 1900 }),
        play(moon, [{ transform: put(52, 90), opacity: 0 }, { transform: put(52, 40), opacity: 1, offset: 0.5 }, { transform: put(52, 90), opacity: 0 }], { duration: 1900, easing: 'ease-in-out' }),
        play(dusk, [{ opacity: 0 }, { opacity: 0.38, offset: 0.5 }, { opacity: 0 }], { duration: 1900, easing: 'ease-in-out' }),
      ]);
    },

    /** Leaves the moon up, for the end of a chapter. */
    evening(on) {
      sun.style.opacity = on ? 0 : 1;
      moon.style.opacity = on ? 1 : 0;
      dusk.style.opacity = on ? 0.22 : 0;
    },

    /** Your money goes over the counter with your offer. */
    send(role) {
      return cross(notesFor(role).give, put(SIDES[role].stands, 236), put(180, 156));
    },

    /** Taken: the other money comes back to you. Turned down: your own money comes back, and the clerk shakes their head. */
    answer(role, taken) {
      const { give, get } = notesFor(role);
      if (taken) return cross(get, put(180, 156), put(SIDES[role].stands, 236));
      return Promise.all([
        cross(give, put(180, 156), put(SIDES[role].stands, 236)),
        play(clerk, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-7deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(0deg)' }], { duration: 700, easing: 'ease-in-out' }),
      ]);
    },

    /** A deal made without haggling: your money goes over and the other comes back. */
    async swap(role) {
      await this.send(role);
      await this.answer(role, true);
    },

    /** Fades in what `names` lists and fades out the rest. `role` is the lead being played. */
    show(names, role) {
      const on = new Set(names);
      for (const [name, el] of Object.entries(parts)) el.style.opacity = on.has(name) ? 1 : 0;
      for (const [name, { el }] of Object.entries(leads)) el.style.opacity = on.has(name === role ? 'lead' : 'other') ? 1 : 0;
      for (const [name, el] of Object.entries(thought)) el.style.opacity = name === role && on.has('order') ? 1 : 0;
    },

    /** Shows a rate on the sign with nothing to compare it with. */
    rate(rate) {
      dayBegan = rate;
      setSign(rate, rate);
    },

    feel(moods) {
      for (const [role, { faces }] of Object.entries(leads)) {
        for (const [mood, face] of Object.entries(faces)) face.style.opacity = mood === moods[role] ? 1 : 0;
      }
    },

    cheer(role) {
      return play(leads[role].hop, [{ transform: 'none' }, { transform: 'translateY(-9px)', offset: 0.4 }, { transform: 'none' }], { duration: 460, iterations: 2, easing: 'ease-in-out' });
    },
  };
}
