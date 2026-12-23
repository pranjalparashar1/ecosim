// The drawn scene: the counter with its lamp, the line of people, and Meera's and Kabir's shops behind.
// The middle 360 by 190 units always fit on screen. Wider screens see more of the town.

import { play, s } from './dom.js';
import { IN_SIGHT } from './game.js';
import {
  COIN, DESK, DOLLAR_NOTE, FACE, FIGURE, FLAME_SHAPE, HAT, ITEMS, KABIR, LAMP, MEERA, MOON, NANI, RUPEE_NOTE, SHOPS, SUN, TOWN, YOU, person,
} from './pictures.js';
import { traceAll } from './sketch.js';
import { PEOPLE } from './town.js';

const CORE = { width: 360, height: 190 };
const LARGEST = 2.5; // pixels per unit, so the scene never looms on a big laptop screen
const STREET = 92; // where the town stands
const GROUND = 180; // where people stand
const DESK_X = 58;
const FIRST = 134; // the head of the line
const SPACE = 38;
const SIZE = 1.25;
const WALK = 460;
const NIGHT = 800;
const EASE = 'cubic-bezier(0.25, 0.6, 0.3, 1)';
const CLOTHES = ['ochre', 'sage', 'clay', 'moss', 'mist', 'brick', 'wood'];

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
  if (who === 'hat') return HAT;
  const kind = Object.keys(PEOPLE).indexOf(who);
  return person((id + kind) % 4, CLOTHES[(id * 3 + kind) % CLOTHES.length]);
}

export function createStage() {
  const sun = stand(26, 26, draw(SUN));
  const moon = stand(26, 26, draw(MOON));
  const dusk = s('rect', { class: 'dusk', x: -2000, y: -2000, width: 4400, height: 4400 });

  const shops = Object.fromEntries(Object.entries(SHOPS).map(([owner, sizes], i) => {
    const drawings = sizes.map((picture, size) => s('g', { class: 'fade' }, draw(picture, 300 + i * 10 + size)));
    return [owner, { el: stand(owner === 'meera' ? 158 : 282, STREET, group(...drawings)), drawings }];
  }));

  const flame = s('g', { class: 'flame' }, draw(FLAME_SHAPE, 5));
  const coin = s('g', { class: 'coin' }, draw(COIN, 4));
  const you = s('g', { class: 'fade' }, stand(DESK_X + 10, GROUND - 58, draw(YOU, 12), 1.15));
  const nani = stand(DESK_X + 74, GROUND, draw(NANI, 13), 1.35);
  const naniBox = s('g', { class: 'nani' }, nani);
  const counter = group(you, stand(DESK_X, GROUND, draw(DESK, 9)), stand(DESK_X, GROUND - 25, group(coin)),
    stand(DESK_X - 27, GROUND - 71, group(flame, draw(LAMP, 6))));
  const garland = s('g', { class: 'fade' }, Array.from({ length: 13 }, (_, i) => stand(-120 + i * 50, STREET + 4, group(draw(FLAME_SHAPE, i), draw(LAMP, i)), 0.5)));
  const queue = group();
  // People still on their way: too far off to see who they are.
  const far = Array.from({ length: 9 }, (_, i) => stand(322 + i * 11, STREET + 22 - (i % 2) * 4, s('g', { class: 'fade' }, draw(FIGURE, 90 + i)), 0.5));
  const notes = { rupees: s('g', { class: 'note' }, draw(RUPEE_NOTE, 3)), dollars: s('g', { class: 'note' }, draw(DOLLAR_NOTE, 3)) };
  const hosts = Object.fromEntries([['Meera', 150], ['Kabir', 250]].map(([name, x], i) =>
    [name, stand(x, GROUND, s('g', { class: 'fade' }, draw(body({ name }), 60 + i), draw(FACE.happy, 7 + i)), 1.35)]));

  const svg = s('svg', { class: 'stage', role: 'img', 'data-part': 'scene' },
    stand(0, STREET, group(...TOWN.map((part, i) => draw(part, 200 + i)))), sun, moon,
    shops.meera.el, shops.kabir.el, garland, Object.values(hosts), counter, naniBox, far, queue, dusk, Object.values(notes));

  /* ---------- The line ---------- */

  const people = new Map();
  const place = (i) => [FIRST + i * SPACE, GROUND - (i % 2) * 6];
  const put = (x, y) => setAt(x, y, SIZE);

  function join(someone, i, still) {
    const faces = Object.fromEntries(Object.entries(FACE).map(([mood, face]) => [mood, draw(face, someone.id % 50)]));
    const item = ITEMS[someone.who];
    const el = stand(...place(i), group(group(draw(body(someone), 40 + (someone.id % 90)), Object.values(faces)), item && stand(0, -66, draw(item, 8))), SIZE);
    people.set(someone.id, { el, faces, i });
    if (still) return;
    const [x, y] = place(i);
    play(el, [{ transform: put(x + 150, y), opacity: 0 }, { opacity: 1, offset: 0.4 }, { transform: put(x, y), opacity: 1 }], { duration: WALK * 1.4, delay: i * 45, easing: EASE });
  }

  function leave(id, result) {
    const { el, i, faces } = people.get(id);
    if (result !== 'served') for (const [name, drawing] of Object.entries(faces)) drawing.style.opacity = name === 'sad' ? 1 : 0;
    people.delete(id);
    const [x, y] = place(i);
    // Someone served goes on past the counter. Anyone else turns back the way they came.
    const to = result === 'served' ? put(x - 60, y + 30) : put(x + 70, y + 26);
    play(el, [{ transform: put(x, y), opacity: 1 }, { transform: to, opacity: 0 }], { duration: WALK, easing: 'ease-in' }).then(() => el.remove(), () => el.remove());
  }

  return {
    svg,

    /** Fits the middle of the scene into a box on the page. `screen` is the whole page. All in pixels. */
    fit({ left, right, top, bottom }, screen) {
      const scale = Math.min((right - left) / CORE.width, (bottom - top) / CORE.height, LARGEST);
      const foot = bottom - Math.max(0, (bottom - top - CORE.height * scale) / 2);
      svg.setAttribute('viewBox', [CORE.width / 2 - (left + right) / 2 / scale, CORE.height - foot / scale, screen.width / scale, screen.height / scale].join(' '));
    },

    /** Lines people up. Those already there move up, new ones walk in, and `last` is the one who just left. */
    line(all, { last, still = false } = {}) {
      const list = all.slice(0, IN_SIGHT);
      far.forEach((el, i) => { el.style.opacity = i < all.length - IN_SIGHT ? 0.55 : 0; });
      const here = new Set(list.map((p) => p.id));
      for (const id of [...people.keys()]) if (!here.has(id)) leave(id, last?.id === id ? last.result : 'left');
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
      // Those at the back are drawn first, and those standing further off behind them.
      queue.append(...[...people.values()].sort((a, b) => (b.i % 2) - (a.i % 2) || b.i - a.i).map(({ el }) => el));
    },

    /** Sets each face in the line. `moodOf` takes an id. */
    faces(moodOf) {
      for (const [id, { faces }] of people) {
        const mood = moodOf(id);
        for (const [name, el] of Object.entries(faces)) el.style.opacity = name === mood ? 1 : 0;
      }
    },

    /** Notes cross the counter: what they gave, and what they got. */
    swap(wants) {
      const [them, us] = [setAt(FIRST - 6, GROUND - 46), setAt(DESK_X + 14, GROUND - 74)];
      const cross = (el, from, to) => play(el, [{ transform: from, opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { transform: to, opacity: 0 }], { duration: 480, easing: EASE });
      cross(wants ? notes.rupees : notes.dollars, them, us);
      cross(wants ? notes.dollars : notes.rupees, us, them);
    },

    /** The lamp from 0 (out) to 1, the coin on the desk by what a rupee is worth, and the size of the two shops. */
    town({ lamp, worth, shops: sizes, festive }) {
      garland.style.opacity = festive ? 1 : 0;
      flame.style.transform = `scale(${lamp ? 0.3 + lamp * 1.05 : 0})`;
      coin.style.transform = `scale(${worth})`;
      for (const [owner, { drawings }] of Object.entries(shops)) drawings.forEach((el, size) => { el.style.opacity = size === sizes[owner] ? 1 : 0; });
    },

    /** Who is about: 'nani' with her bag, 'going' as she walks off, 'hosts' Meera and Kabir, or nobody. */
    cast(who) {
      naniBox.dataset.at = who === 'nani' ? 'here' : who === 'going' ? 'going' : 'gone';
      you.style.opacity = who === 'nani' ? 0 : 1;
      for (const el of Object.values(hosts)) el.style.opacity = who === 'hosts' ? 1 : 0;
    },

    night() {
      const time = { duration: NIGHT, easing: 'ease-in-out' };
      play(sun, [{ transform: setAt(26, 26), opacity: 1 }, { transform: setAt(26, 80), opacity: 0, offset: 0.4 }, { transform: setAt(26, 80), opacity: 0, offset: 0.6 }, { transform: setAt(26, 26), opacity: 1 }], time);
      play(moon, [{ transform: setAt(26, 70), opacity: 0 }, { transform: setAt(26, 26), opacity: 1, offset: 0.5 }, { transform: setAt(26, 70), opacity: 0 }], time);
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
