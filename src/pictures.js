// Every drawing in the game, as data. Each has washes (soft colour, laid down first and a
// little out of line, like watercolour) and ink. Colours are token names from styles.css.
// News pictures are 80 by 80. People stand with their feet at 0,0.

import { box, curve, line, loop, oval, shape } from './sketch.js';

const move = (s, dx, dy) => ({ ...s, points: s.points.map(([x, y]) => [x + dx, y + dy]) });
const dot = (x, y) => oval(x, y, 0.7);

/* ---------- Parts used more than once ---------- */

const globe = {
  wash: [['sage', oval(40, 42, 26)]],
  ink: [oval(40, 42, 26), curve([15, 38], [40, 46], [65, 38]), curve([40, 16], [28, 42], [40, 68]), curve([40, 16], [54, 42], [40, 68])],
};
const shirt = shape([26, 18], [34, 22], [46, 22], [54, 18], [70, 32], [61, 43], [55, 38], [55, 68], [25, 68], [25, 38], [19, 43], [10, 32]);
const collar = curve([34, 21], [40, 30], [46, 21]);
const barrel = {
  wash: [['clay', loop([22, 22], [40, 16], [58, 22], [60, 46], [57, 68], [40, 73], [23, 68], [20, 46])]],
  ink: [oval(40, 22, 18, 6), curve([22, 22], [19, 46], [23, 68]), curve([58, 22], [61, 46], [57, 68]), curve([23, 68], [40, 75], [57, 68]), curve([20, 38], [40, 45], [60, 38]), curve([20, 54], [40, 61], [60, 54])],
};
const phone = {
  wash: [['sage', box(26, 12, 28, 56)]],
  ink: [loop([28, 12], [52, 12], [55, 16], [55, 64], [52, 68], [28, 68], [25, 64], [25, 16]), line([36, 17], [44, 17]), oval(40, 62, 2.5)],
};
const waves = [curve([4, 66], [12, 62], [20, 66], [28, 62], [36, 66], [44, 62], [52, 66], [60, 62], [68, 66], [76, 62]), curve([10, 74], [18, 70], [26, 74], [34, 70], [42, 74], [50, 70], [58, 74], [66, 70])];
const ship = [shape([12, 48], [66, 48], [58, 62], [20, 62]), box(24, 36, 12, 12), box(38, 36, 12, 12), box(31, 24, 12, 12)];
const upArrow = (x, y) => [line([x, y + 16], [x, y]), line([x - 5, y + 6], [x, y], [x + 5, y + 6])];
const downArrow = (x, y) => [line([x, y], [x, y + 16]), line([x - 5, y + 10], [x, y + 16], [x + 5, y + 10])];

/* ---------- News ---------- */

export const NEWS = {
  scare: { ...globe, ink: [...globe.ink, line([62, 4], [54, 18], [62, 18], [52, 34]), line([12, 10], [18, 20]), line([4, 26], [12, 30])] },
  wedding: { wash: [['ochre', oval(28, 46, 18)], ['ochre', oval(50, 40, 18)]], ink: [oval(28, 46, 18), oval(28, 46, 13), oval(50, 40, 18), oval(50, 40, 13), line([50, 14], [50, 8]), line([64, 20], [69, 14]), line([12, 24], [8, 18])] },
  oilUp: { ...barrel, ink: [...barrel.ink, ...upArrow(71, 24)] },
  oilDown: { ...barrel, ink: [...barrel.ink, ...downArrow(71, 24)] },
  shirts: { wash: [['sage', shirt]], ink: [shirt, collar, loop([40, 52], [32, 44], [35, 38], [40, 42], [45, 38], [48, 44])] },
  tariff: { wash: [['sage', shirt]], ink: [shirt, collar, move(box(0, 0, 30, 18), 46, 48), line([52, 62], [70, 52]), oval(54, 53, 2), oval(68, 61, 2)] },
  noRain: { wash: [['ochre', oval(56, 20, 11)]], ink: [oval(56, 20, 11), line([56, 3], [56, 0]), line([72, 20], [76, 20]), line([68, 32], [71, 35]), line([44, 8], [41, 5]), curve([4, 62], [40, 57], [76, 62]), line([20, 61], [26, 68], [22, 76]), line([48, 59], [44, 68], [52, 76]), curve([32, 58], [30, 44], [20, 38]), curve([31, 48], [36, 42], [34, 36])] },
  harvest: { wash: [['ochre', loop([28, 34], [40, 8], [52, 34], [46, 44], [34, 44])]], ink: [curve([40, 72], [40, 40], [40, 10]), curve([36, 72], [32, 46], [26, 16]), curve([44, 72], [48, 46], [54, 16]), line([30, 50], [50, 50]), line([30, 54], [50, 54]), ...[14, 21, 28].flatMap((y) => [line([40, y + 6], [35, y]), line([40, y + 6], [45, y]), line([29, y + 10], [23, y + 5]), line([51, y + 10], [57, y + 5])])] },
  emptyCart: { wash: [['clay', shape([20, 24], [68, 24], [62, 48], [26, 48])]], ink: [line([8, 14], [16, 14], [26, 48], [62, 48], [68, 24], [20, 24]), line([32, 24], [35, 48]), line([44, 24], [44, 48]), line([56, 24], [53, 48]), line([26, 48], [24, 56], [62, 56]), oval(31, 64, 4), oval(56, 64, 4)] },
  phoneAbroad: { ...phone, ink: [...phone.ink, line([62, 14], [68, 8]), line([64, 24], [72, 22]), line([18, 14], [12, 8]), line([16, 24], [8, 22])] },
  storm: { wash: [['clay', loop([14, 16], [28, 6], [46, 8], [62, 10], [66, 20], [48, 26], [22, 26])]], ink: [loop([14, 16], [28, 6], [46, 8], [62, 10], [66, 20], [48, 26], [22, 26]), line([42, 27], [36, 37], [43, 37], [37, 46]), shape([16, 50], [62, 50], [55, 62], [22, 62]), ...waves] },
  coders: { wash: [['sage', box(16, 18, 48, 32)]], ink: [box(16, 18, 48, 32), shape([10, 60], [70, 60], [64, 50], [16, 50]), line([32, 28], [26, 34], [32, 40]), line([48, 28], [54, 34], [48, 40]), line([43, 26], [37, 42])] },
  tourists: { wash: [['clay', box(12, 26, 56, 38)], ['sage', oval(40, 46, 13)]], ink: [box(12, 26, 56, 38), shape([28, 26], [33, 17], [47, 17], [52, 26]), oval(40, 46, 13), oval(40, 46, 7), box(56, 31, 7, 5), line([18, 34], [24, 34]), line([66, 8], [70, 14]), line([74, 18], [68, 19])] },
  shares: { wash: [['sage', box(16, 50, 11, 18)], ['sage', box(34, 38, 11, 30)], ['sage', box(52, 24, 11, 44)]], ink: [line([8, 68], [72, 68]), box(16, 50, 11, 18), box(34, 38, 11, 30), box(52, 24, 11, 44), line([12, 38], [30, 26], [44, 22], [64, 8]), line([54, 8], [64, 8], [63, 18])] },
  cricket: { wash: [['ochre', shape([44, 8], [54, 14], [30, 56], [18, 50])], ['clay', oval(60, 56, 9)]], ink: [shape([46, 10], [56, 16], [32, 58], [20, 51]), line([26, 55], [18, 70]), oval(60, 56, 9), curve([54, 50], [60, 56], [66, 62])] },
};

/* ---------- People ---------- */

const bell = loop([-7, -30], [0, -33], [7, -30], [11, -8], [6, -5], [-6, -5], [-11, -8]);
const legs = [line([-4, -5], [-4, 0], [-7, 0]), line([4, -5], [4, 0], [7, 0])];
const arms = [curve([7, -27], [12, -20], [9, -16]), curve([-7, -27], [-12, -20], [-9, -16])];
const head = oval(0, -41, 8.5);
const HAIR = [
  loop([-9, -42], [-7, -50], [0, -52], [7, -50], [9, -42], [4, -47], [-4, -47]), // short
  loop([-9, -44], [-9, -51], [0, -55], [9, -51], [9, -44], [0, -47]), // turban
  loop([-9, -40], [-7, -50], [0, -51], [7, -50], [9, -40], [5, -46], [-5, -46]), // under a bun
  loop([-9, -34], [-9, -47], [0, -52], [9, -47], [9, -34], [6, -45], [-6, -45]), // long
];
const EXTRAS = [[], [curve([-8, -46], [0, -50], [8, -47])], [oval(0, -54, 4)], []];
const HAIR_WASH = ['dark', 'clay', 'dark', 'dark'];

/** Someone in the line. `look` picks one of four heads. Faces are drawn apart from bodies, so that they can change. */
export const person = (look, clothes) => ({
  wash: [[clothes, bell], ['skin', head], [HAIR_WASH[look], HAIR[look]]],
  ink: [bell, head, HAIR[look], ...EXTRAS[look], ...legs, ...arms],
});

/** Someone too far off to make out. */
export const FIGURE = { wash: [['mist', bell]], ink: [bell, head, ...legs] };

export const MEERA = {
  wash: [['brick', bell], ['skin', head], ['dark', HAIR[3]], ['ochre', oval(0, -28, 3)]],
  ink: [bell, head, HAIR[3], ...legs, curve([-6, -30], [0, -25], [6, -30]), ...arms, dot(0, -45)],
};
export const KABIR = {
  wash: [['moss', bell], ['skin', head], ['dark', HAIR[0]]],
  ink: [bell, head, HAIR[0], ...legs, line([0, -32], [0, -14]), dot(2, -26), dot(2, -20), ...arms, curve([-4, -38.5], [0, -40], [4, -38.5])],
};
/** Nani: white hair in a bun, glasses, a shawl, and a bag packed for the hills. */
export const NANI = {
  wash: [['ochre', bell], ['skin', head], ['pale', HAIR[2]], ['clay', loop([-8, -30], [0, -33], [8, -30], [10, -18], [0, -14], [-10, -18])], ['brick', box(12, -12, 15, 11)]],
  ink: [bell, head, HAIR[2], ...EXTRAS[2], ...legs, ...arms, oval(-3, -41, 2.6), oval(3, -41, 2.6), line([-0.6, -41], [0.6, -41]), curve([-3, -36.5], [0, -34.8], [3, -36.5]), curve([-9, -26], [0, -16], [9, -26]), box(12, -12, 15, 11), curve([16, -12], [19.5, -17], [23, -12])],
};
export const FACE = {
  flat: { wash: [], ink: [dot(-3, -41), dot(3, -41), line([-2, -37], [2, -37])] },
  happy: { wash: [], ink: [dot(-3, -42), dot(3, -42), curve([-3, -38], [0, -35.5], [3, -38])] },
  sad: { wash: [], ink: [dot(-3, -41), dot(3, -41), curve([-3, -36], [0, -38], [3, -36])] },
};

/* What people have come about, shown over their heads and beside their words. About 20 across, around 0,0. */
const bars = { wash: [['sage', box(-8, 0, 4, 8)], ['sage', box(-2, -4, 4, 12)], ['sage', box(4, -8, 4, 16)]], ink: [box(-8, 0, 4, 8), box(-2, -4, 4, 12), box(4, -8, 4, 16), line([-10, 8], [10, 8])] };
export const ITEMS = {
  gold: { wash: [['ochre', oval(0, 0, 9)]], ink: [oval(0, 0, 9), oval(0, 0, 5.5), dot(0, -7), dot(6, 4), dot(-6, 4)] },
  oil: { wash: [['clay', box(-7, -8, 14, 17)]], ink: [oval(0, -8, 7, 2.4), line([-7, -8], [-7, 8]), line([7, -8], [7, 8]), curve([-7, 8], [0, 11], [7, 8]), curve([-7, -2], [0, 1], [7, -2]), curve([-7, 3], [0, 6], [7, 3])] },
  trip: { wash: [['brick', box(-10, -5, 20, 13)]], ink: [box(-10, -5, 20, 13), curve([-4, -5], [0, -11], [4, -5]), line([-5, -5], [-5, 8]), line([5, -5], [5, 8])] },
  phone: { wash: [['sage', box(-5, -9, 10, 18)]], ink: [box(-5, -9, 10, 18), line([-2, -7], [2, -7]), dot(0, 7)] },
  shirts: { wash: [['sage', shape([-5, -8], [5, -8], [11, -3], [8, 1], [6, 0], [6, 9], [-6, 9], [-6, 0], [-8, 1], [-11, -3])]], ink: [shape([-5, -8], [5, -8], [11, -3], [8, 1], [6, 0], [6, 9], [-6, 9], [-6, 0], [-8, 1], [-11, -3]), curve([-3, -8], [0, -4], [3, -8])] },
  laptop: { wash: [['sage', box(-8, -8, 16, 11)]], ink: [box(-8, -8, 16, 11), shape([-11, 8], [11, 8], [8, 3], [-8, 3]), line([-2, -5], [-5, -2.5], [-2, 0]), line([2, -5], [5, -2.5], [2, 0])] },
  camera: { wash: [['clay', box(-10, -5, 20, 13)]], ink: [box(-10, -5, 20, 13), oval(0, 1.5, 4.5), line([-4, -5], [-3, -8], [3, -8], [4, -5])] },
  letter: { wash: [['card', box(-10, -6, 20, 13)]], ink: [box(-10, -6, 20, 13), line([-10, -6], [0, 2], [10, -6])] },
  rice: { wash: [['wood', loop([-7, -5], [0, -4], [7, -5], [9, 5], [6, 9], [-6, 9], [-9, 5])]], ink: [loop([-7, -5], [0, -4], [7, -5], [9, 5], [6, 9], [-6, 9], [-9, 5]), line([-5, -9], [-3, -5], [3, -5], [5, -9]), line([0, 0], [0, 5]), line([-3, 1], [-3, 4]), line([3, 1], [3, 4])] },
  investor: bars,
  leaving: bars,
};

/* ---------- The counter ---------- */

export const YOU = {
  wash: [['sage', loop([-13, 0], [-11, -22], [0, -26], [11, -22], [13, 0])], ['skin', oval(0, -34, 9)], ['dark', loop([-10, -32], [-9, -42], [0, -46], [9, -42], [10, -32], [6, -39], [-6, -39])]],
  ink: [curve([-13, 0], [-11, -22], [0, -26], [11, -22], [13, 0]), oval(0, -34, 9), loop([-10, -32], [-9, -42], [0, -46], [9, -42], [10, -32], [6, -39], [-6, -39]), dot(-3, -34), dot(3, -34), curve([-3, -30.5], [0, -28.5], [3, -30.5])],
};
/** The desk stands on 0,0 and is 92 wide. */
export const DESK = {
  // Laid down three times, so whoever stands behind doesn't show through.
  wash: ['mist', 'mist', 'wood'].map((colour) => [colour, shape([-42, -50], [42, -50], [44, 0], [-44, 0])]),
  ink: [shape([-46, -58], [46, -58], [48, -50], [-48, -50]), line([-42, -50], [-44, 0], [44, 0], [42, -50])],
};
const AWNING = [[-60, -118], [60, -118], [48, -138], [-48, -138]];
const posts = [line([-52, -118], [-50, 0]), line([52, -118], [50, 0])];
const stripes = [-24, 0, 24].map((x) => line([x, -138], [x * 1.25, -118]));
/** The roof over the counter: first with a hole that drips into a bucket, then whole. Both stand on the desk's 0,0. */
export const ROOF = {
  leaking: {
    wash: [['clay', shape([-60, -118], [16, -118], [21, -126], [17, -138], [-48, -138])], ['clay', shape([40, -118], [60, -118], [48, -138], [38, -138], [35, -128])], ['sage', shape([25, -70], [45, -70], [42, -58], [28, -58])]],
    ink: [shape([-60, -118], [16, -118], [21, -126], [17, -138], [-48, -138]), shape([40, -118], [60, -118], [48, -138], [38, -138], [35, -128]), ...posts, stripes[0], line([0, -138], [0, -118]), shape([25, -70], [45, -70], [42, -58], [28, -58]), curve([25, -70], [35, -80], [45, -70]), line([30, -110], [29, -104]), line([34, -98], [33, -92]), line([31, -87], [30, -81])],
  },
  mended: { wash: [['brick', shape(...AWNING)]], ink: [shape(...AWNING), ...posts, ...stripes] },
};
/** The painted sign that hangs on the roof, and Nani's scooter, which stands on 0,0. */
export const BOARD = {
  wash: [['ochre', box(-30, -160, 60, 20)]],
  ink: [box(-30, -160, 60, 20), line([-19, -156], [-9, -156]), line([-19, -152.5], [-9, -152.5]), curve([-16, -156], [-10, -154], [-13, -150], [-19, -150]), line([-18, -150], [-11, -143.5]), curve([18, -154], [13, -156], [10, -152], [14, -150], [18, -147], [14, -144], [9, -146]), line([14, -158], [14, -142]), line([-4, -152], [4, -152]), line([4, -148], [-4, -148])],
};
export const SCOOTER = {
  wash: [['brick', loop([-15, -10], [-12, -18], [0, -18], [4, -8], [12, -8], [12, -5], [-14, -5]) ]],
  ink: [oval(-11, -4, 4.5), oval(13, -4, 4.5), loop([-15, -10], [-12, -18], [0, -18], [4, -8], [12, -8], [12, -5], [-14, -5]), line([13, -8], [9, -26], [5, -27]), line([-14, -19], [0, -19]), oval(11, -20, 2)],
};
/** What is being saved for. 28 by 28. */
export const GOAL_ICONS = {
  roof: { wash: [['clay', shape([3, 14], [25, 14], [21, 6], [7, 6])]], ink: [shape([3, 14], [25, 14], [21, 6], [7, 6]), line([5, 14], [5, 25]), line([23, 14], [23, 25]), line([14, 6], [14, 14])] },
  board: { wash: [['ochre', box(3, 9, 22, 12)]], ink: [box(3, 9, 22, 12), line([8, 9], [14, 3], [20, 9]), line([8, 15], [20, 15])] },
  scooter: { wash: [], ink: [oval(7, 22, 3.5), oval(22, 22, 3.5), line([10, 22], [18, 22], [21, 18], [18, 6], [14, 5]), line([4, 17], [6, 11], [13, 11], [15, 20])] },
  lights: { wash: [['ochre', loop([14, 16], [10, 11], [14, 3], [18, 11])]], ink: [loop([14, 16], [10, 11], [14, 3], [18, 11]), loop([4, 17], [14, 19], [24, 17], [20, 24], [14, 25], [8, 24])] },
};
/** A clay lamp, and its flame, which sits on 0,0. They come out at Diwali. */
export const LAMP = {
  wash: [['clay', loop([-13, 2], [0, 5], [15, 0], [10, 10], [0, 13], [-9, 10])]],
  ink: [loop([-13, 2], [0, 5], [15, 0], [10, 10], [0, 13], [-9, 10]), curve([-13, 2], [0, -1], [15, 0])],
};
export const FLAME_SHAPE = {
  wash: [['ochre', loop([0, 0], [-7, -8], [-3, -17], [1, -27], [5, -16], [7, -8])]],
  ink: [loop([0, 0], [-7, -8], [-3, -17], [1, -27], [5, -16], [7, -8]), curve([-1, -3], [-2, -8], [1, -13])],
};
export const COIN = { wash: [['ochre', oval(0, 0, 14)]], ink: [oval(0, 0, 14), oval(0, 0, 11), line([-4, -6], [5, -6]), line([-4, -2.5], [5, -2.5]), curve([-1, -6], [4, -4], [-2, 0], [-4, 0]), line([-3, 0], [3, 7])] };
export const RUPEE_NOTE = { wash: [['ochre', box(-15, -8, 30, 16)]], ink: [box(-15, -8, 30, 16), oval(0, 0, 4)] };
export const DOLLAR_NOTE = { wash: [['sage', box(-15, -8, 30, 16)]], ink: [box(-15, -8, 30, 16), oval(0, 0, 4)] };

/* ---------- The town ---------- */

export const SUN = { wash: [['ochre', oval(0, 0, 13)]], ink: [oval(0, 0, 13)] };
export const MOON = { wash: [['card', loop([4, -13], [-9, -8], [-11, 5], [0, 14], [9, 9], [-1, 2])]], ink: [loop([4, -13], [-9, -8], [-11, 5], [0, 14], [9, 9], [-1, 2])] };

/** A shop at each size from 0 (shut) to 4. It stands on 0,0 and hangs out a sign of what it makes. */
const building = (wash, sign) => Array.from({ length: 5 }, (_, size) => {
  const [w, wall] = [22 + size * 2.5, 20 + size * 9];
  const roof = shape([-w - 4, -wall], [-w + 6, -wall - 13], [w - 6, -wall - 13], [w + 4, -wall]);
  const walls = [line([-w, 0], [-w, -wall]), line([w, 0], [w, -wall]), roof];
  if (size === 0) return { wash: [['mist', roof]], ink: [...walls, box(-8, -15, 16, 15), line([-10, -13], [10, -3]), line([-10, -3], [10, -13])] };
  const windows = Array.from({ length: size - 1 }, (_, row) => [-12, 3].map((x) => box(x, -wall + 4 + row * 9, 9, 5.5))).flat();
  return {
    wash: [['card', box(-w, -wall, w * 2, wall)], [wash, roof], ...windows.map((pane) => ['ochre', pane]), ...ITEMS[sign].wash.map(([colour, s]) => [colour, move(s, w + 9, -20)])],
    ink: [...walls, ...windows, box(-6, -14, 12, 14), line([w, -33], [w + 14, -33]), line([w + 9, -33], [w + 9, -29]), ...ITEMS[sign].ink.map((s) => move(s, w + 9, -20))],
  };
});
export const SHOPS = { meera: building('brick', 'gold'), kabir: building('moss', 'shirts') };

const house = (x, w, h, roof) => ({
  wash: [[roof, shape([x - 4, -h], [x + w / 2, -h - 16], [x + w + 4, -h])]],
  ink: [line([x, 0], [x, -h]), line([x + w, -h], [x + w, 0]), shape([x - 4, -h], [x + w / 2, -h - 16], [x + w + 4, -h]), box(x + w / 2 - 4, -h + 9, 8, 10)],
});
const palm = (x, h) => ({
  wash: [],
  ink: [curve([x, 0], [x + 3, -h / 2], [x - 2, -h]), ...[[-18, 6], [-14, -8], [0, -13], [14, -8], [18, 6]].map(([dx, dy]) => curve([x - 2, -h], [x - 2 + dx * 0.6, -h - 2 + dy], [x - 2 + dx, -h + 2 + dy]))],
});
/** The town behind the counter, standing on 0. It runs well past a phone's edges, for wide screens. */
export const TOWN = [
  { wash: [['mist', shape([-560, 0], [-330, -54], [-210, -22], [-90, -66], [40, -28], [150, -58], [290, -26], [410, -64], [540, -24], [680, -58], [920, 0])]], ink: [] },
  { wash: [], ink: [line([-560, 0], [920, 0])] },
  house(-400, 40, 44, 'clay'), house(-330, 44, 40, 'brick'), house(-262, 34, 58, 'clay'), palm(-205, 74), house(-170, 48, 36, 'ochre'), palm(-92, 60), house(-66, 38, 50, 'brick'),
  house(392, 40, 46, 'clay'), palm(456, 70), house(484, 46, 36, 'brick'), house(552, 34, 60, 'ochre'), palm(612, 58), house(640, 46, 40, 'clay'), house(710, 40, 50, 'brick'),
];
