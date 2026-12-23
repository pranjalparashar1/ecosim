// The drawn scene: the counter under its roof, the line of people, and Meera's and Kabir's shops behind.
// The middle 360 by 190 units always fit on screen. Wider screens see more of the town.

import { play, s } from './dom.js';
import {
  BOARD, COIN, DESK, DOLLAR_NOTE, FACE, FIGURE, FLAME_SHAPE, ITEMS, KABIR, LAMP, MEERA, MOON, NANI, ROOF, RUPEE_NOTE, SCOOTER, SHOPS, SUN, TOWN, YOU, person,
} from './pictures.js';
import { oval, traceAll } from './sketch.js';
import { PEOPLE } from './town.js';

const CORE = { width: 360, height: 190 };
const IN_SIGHT = 5; // how much of the line is close enough to make out
const LARGEST = 2.5; // pixels per unit, so the scene never looms on a big laptop screen
const STREET = 92; // where the town stands
const GROUND = 180; // where people stand
const DESK_X = 58;
const FIRST = 134; // the head of the line
const SPACE = 38;
const SIZE = 1.25;
const WALK = 460;
const NANI_X = DESK_X - 22;
const SKY = [218, 22]; // where the sun and moon hang
const NIGHT = 800;
const EASE = 'cubic-bezier(0.25, 0.6, 0.3, 1)';
const CLOTHES = ['ochre', 'sage', 'clay', 'moss', 'brick'];

const setAt = (x, y, size = 1) => `translate(${x}px, ${y}px) scale(${size})`;
const stand = (x, y, el, size) => { el.style.transform = setAt(x, y, size); return el; };
const group = (...children) => s('g', {}, ...children);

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

/** What someone looks like. The same person always looks the same. */
export function body({ who, name, id }) {
  if (name === 'Meera') return MEERA;
  if (name === 'Kabir') return KABIR;
  const kind = Object.keys(PEOPLE).indexOf(who);
  return person((id + kind) % 4, CLOTHES[(id * 3 + kind) % CLOTHES.length]);
}

export function createStage() {
  const sun = stand(...SKY, draw(SUN));
  const moon = stand(...SKY, draw(MOON));
  const dusk = s('rect', { class: 'dusk', x: -2000, y: -2000, width: 4400, height: 4400 });

  const shops = Object.fromEntries(Object.entries(SHOPS).map(([owner, sizes], i) => {
    const drawings = sizes.map((picture, size) => s('g', { class: 'fade' }, draw(picture, 300 + i * 10 + size)));
    return [owner, { el: stand(owner === 'meera' ? 158 : 282, STREET, group(...drawings)), drawings }];
  }));

  const nani = s('g', { class: 'nani' }, stand(NANI_X, GROUND - 24, draw(NANI, 13), 1.25));
  const you = stand(DESK_X + 14, GROUND - 58, draw(YOU, 12), 1.1);
  const things = {
    leaking: stand(DESK_X, GROUND, draw(ROOF.leaking, 21)),
    roof: stand(DESK_X, GROUND, draw(ROOF.mended, 22)),
    board: stand(DESK_X, GROUND, draw(BOARD, 23)),
    scooter: stand(222, STREET + 12, draw(SCOOTER, 24), 1.2),
  };
  for (const el of Object.values(things)) el.classList.add('fade');
  const counter = group(nani, you, stand(DESK_X, GROUND, draw(DESK, 9)), stand(DESK_X, GROUND - 25, draw(COIN, 4)), things.leaking, things.roof, things.board);
  const garland = s('g', { class: 'fade' }, Array.from({ length: 13 }, (_, i) => stand(-120 + i * 50, STREET + 4, group(draw(FLAME_SHAPE, i), draw(LAMP, i)), 0.5)));
  const queue = group();
  // People still on their way: too far off to see who they are.
  const far = Array.from({ length: 9 }, (_, i) => stand(322 + i * 11, STREET + 22 - (i % 2) * 4, s('g', { class: 'fade' }, draw(FIGURE, 90 + i)), 0.5));
  const notes = { rupees: s('g', { class: 'note' }, draw(RUPEE_NOTE, 3)), dollars: s('g', { class: 'note' }, draw(DOLLAR_NOTE, 3)) };
  const hosts = Object.fromEntries([['Meera', 150], ['Kabir', 250]].map(([name, x], i) =>
    [name, stand(x, GROUND, s('g', { class: 'fade' }, draw(body({ name }), 60 + i), draw(FACE.happy, 7 + i)), 1.35)]));

  const svg = s('svg', { class: 'stage', role: 'img', 'data-part': 'scene' },
    stand(0, STREET, group(...TOWN.map((part, i) => draw(part, 200 + i)))), sun, moon,
    shops.meera.el, shops.kabir.el, garland, things.scooter, Object.values(hosts), counter, far, queue, dusk, Object.values(notes));

  /* ---------- The line ---------- */

  const people = new Map();
  const place = (i) => [FIRST + i * SPACE, GROUND - (i % 2) * 6];
  const put = (x, y) => setAt(x, y, SIZE);

  function join(someone, i, still) {
    const faces = Object.fromEntries(Object.entries(FACE).map(([mood, face]) => [mood, draw(face, someone.id % 50)]));
    const item = ITEMS[someone.who];
    const el = stand(...place(i), group(draw(body(someone), 40 + (someone.id % 90)), Object.values(faces)), SIZE);
    // Whoever is at the counter says what they came about. Those behind show it on a tag.
    const tag = stand(0, -68, s('g', { class: 'tag lit' }, draw({ wash: [], ink: [oval(0, 0, 14)] }, 6), draw(item, 8)), 0.95);
    el.append(tag);
    people.set(someone.id, { el, faces, tag, i });
    if (still) return;
    const [x, y] = place(i);
    play(el, [{ transform: put(x + 150, y), opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: put(x, y), opacity: 1 }], { duration: WALK * 1.4, delay: i * 45, easing: EASE });
  }

  function leave(id, served) {
    const { el, i } = people.get(id);
    people.delete(id);
    const [x, y] = place(i);
    // Someone served goes on past the counter. Anyone else turns back the way they came.
    const to = served ? put(x - 60, y + 30) : put(x + 70, y + 26);
    play(el, [{ transform: put(x, y), opacity: 1 }, { transform: to, opacity: 0 }], { duration: WALK, easing: 'ease-in' }).then(() => el.remove(), () => el.remove());
  }

  return {
    svg,

    /** Fits the middle of the scene into a box on the page. `screen` is the whole page. All in pixels. */
    fit({ left, right, top, bottom }, screen) {
      const scale = Math.min((right - left) / CORE.width, (bottom - top) / CORE.height, LARGEST);
      const foot = bottom - Math.max(0, (bottom - top - CORE.height * scale) * 0.7); // nearer the words than the buttons
      svg.setAttribute('viewBox', [CORE.width / 2 - (left + right) / 2 / scale, CORE.height - foot / scale, screen.width / scale, screen.height / scale].join(' '));
    },

    /** Lines people up. Those already there move up and new ones walk in. `served` says how the last one left. */
    line(all, { served = false, still = false } = {}) {
      const list = all.slice(0, IN_SIGHT);
      far.forEach((el, i) => { el.style.opacity = i < all.length - IN_SIGHT ? 0.55 : 0; });
      const here = new Set(list.map((p) => p.id));
      for (const id of [...people.keys()]) if (!here.has(id)) leave(id, served);
      list.forEach((someone, i) => {
        const known = people.get(someone.id);
        if (!known) return;
        if (known.i === i) return;
        const from = place(known.i);
        known.i = i;
        stand(...place(i), known.el, SIZE);
        play(known.el, [{ transform: put(...from) }, { transform: put(...place(i)) }], { duration: 260, easing: EASE });
      });
      list.forEach((someone, i) => { if (!people.has(someone.id)) join(someone, i, still); });
      for (const { tag, i } of people.values()) tag.style.opacity = i === 0 ? 0 : 1;
      // Those at the back are drawn first, and those standing further off behind them.
      queue.append(...[...people.values()].sort((a, b) => (b.i % 2) - (a.i % 2) || b.i - a.i).map(({ el }) => el));
    },

    /** Sets the face of whoever is at the counter. The rest wait cheerfully. */
    mood(name) {
      for (const { faces, i } of people.values()) for (const [mood, el] of Object.entries(faces)) el.style.opacity = mood === (i === 0 ? name : 'happy') ? 1 : 0;
    },

    /** Whoever is at the counter shakes their head. */
    shake() {
      const front = [...people.values()].find(({ i }) => i === 0);
      const [x, y] = place(0);
      if (front) play(front.el, [0, -3, 3, -2, 0].map((dx) => ({ transform: put(x + dx, y) })), { duration: 320 });
    },

    /** How far across the page someone's head is, in pixels, so their words can point at them. */
    across(who) {
      const [left, , width] = svg.getAttribute('viewBox').split(' ').map(Number);
      return (((who === 'nani' ? NANI_X : FIRST) - left) / width) * svg.clientWidth;
    },

    /** Notes cross the counter: what they gave, and what they got. */
    swap(wants) {
      const [them, us] = [setAt(FIRST - 6, GROUND - 46), setAt(DESK_X + 14, GROUND - 74)];
      const cross = (el, from, to) => play(el, [{ transform: from, opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { transform: to, opacity: 0 }], { duration: 900, easing: EASE });
      cross(wants ? notes.rupees : notes.dollars, them, us);
      cross(wants ? notes.dollars : notes.rupees, us, them);
    },

    /** What the savings have bought so far, the size of the two shops, and the lamps out for Diwali. */
    town({ bought, shops: sizes, festive }) {
      garland.style.opacity = festive ? 1 : 0;
      for (const [name, el] of Object.entries(things)) el.style.opacity = (name === 'leaking' ? !bought.includes('roof') : bought.includes(name)) ? 1 : 0;
      for (const [owner, { drawings }] of Object.entries(shops)) drawings.forEach((el, size) => { el.style.opacity = size === sizes[owner] ? 1 : 0; });
    },

    /** Who is about besides the line: Nani at the counter ('nani') or walking off ('going'), 'hosts' Meera and Kabir, or nobody. */
    cast(who) {
      nani.dataset.at = who === 'nani' ? 'here' : who === 'going' ? 'going' : 'gone';
      for (const el of Object.values(hosts)) el.style.opacity = who === 'hosts' ? 1 : 0;
    },

    night() {
      const time = { duration: NIGHT, easing: 'ease-in-out' };
      play(sun, [{ transform: setAt(...SKY), opacity: 1 }, { transform: setAt(SKY[0], 80), opacity: 0, offset: 0.4 }, { transform: setAt(SKY[0], 80), opacity: 0, offset: 0.6 }, { transform: setAt(...SKY), opacity: 1 }], time);
      play(moon, [{ transform: setAt(SKY[0], 70), opacity: 0 }, { transform: setAt(...SKY), opacity: 1, offset: 0.5 }, { transform: setAt(SKY[0], 70), opacity: 0 }], time);
      play(dusk, [{ opacity: 0 }, { opacity: 0.38, offset: 0.5 }, { opacity: 0 }], time);
    },

    /** Leaves the moon up. */
    evening(on) {
      sun.style.opacity = on ? 0 : 1;
      moon.style.opacity = on ? 1 : 0;
      dusk.style.opacity = on ? 0.2 : 0;
    },

    label(text) { svg.setAttribute('aria-label', text); },
  };
}
