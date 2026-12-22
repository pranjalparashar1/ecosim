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
const bar = (x, y) => shape([x + 5, y], [x + 29, y], [x + 34, y + 15], [x, y + 15]);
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
  gold: { wash: [['ochre', bar(6, 54)], ['ochre', bar(42, 54)], ['ochre', bar(24, 36)]], ink: [bar(6, 54), bar(42, 54), bar(24, 36), line([40, 22], [40, 14]), line([24, 26], [18, 20]), line([56, 26], [62, 20])] },
  scare: { ...globe, ink: [...globe.ink, line([62, 4], [54, 18], [62, 18], [52, 34]), line([12, 10], [18, 20]), line([4, 26], [12, 30])] },
  calm: { ...globe, ink: [oval(40, 42, 26), curve([30, 38], [33, 35], [36, 38]), curve([44, 38], [47, 35], [50, 38]), curve([30, 48], [40, 56], [50, 48])] },
  goldDear: { wash: [['ochre', bar(10, 50)]], ink: [bar(10, 50), line([24, 50], [34, 32]), loop([36, 14], [70, 14], [70, 34], [36, 34], [30, 24]), line([42, 21], [62, 20]), line([42, 27], [58, 27]), ...upArrow(62, 48)] },
  wedding: { wash: [['ochre', oval(28, 46, 18)], ['ochre', oval(50, 40, 18)]], ink: [oval(28, 46, 18), oval(28, 46, 13), oval(50, 40, 18), oval(50, 40, 13), line([50, 14], [50, 8]), line([64, 20], [69, 14]), line([12, 24], [8, 18])] },
  oilUp: { ...barrel, ink: [...barrel.ink, ...upArrow(71, 24)] },
  oilDown: { ...barrel, ink: [...barrel.ink, ...downArrow(71, 24)] },
  oilFind: { wash: [['clay', loop([34, 22], [40, 6], [48, 22], [40, 26])]], ink: [line([24, 72], [40, 26], [56, 72]), line([31, 54], [49, 54]), line([31, 54], [52, 64]), line([36, 40], [44, 40]), line([12, 72], [68, 72]), curve([40, 26], [34, 14], [26, 12], [20, 20]), curve([40, 26], [46, 12], [56, 12], [60, 22]), curve([40, 26], [40, 14], [42, 6])] },
  shirts: { wash: [['sage', shirt]], ink: [shirt, collar, loop([40, 52], [32, 44], [35, 38], [40, 42], [45, 38], [48, 44])] },
  tariff: { wash: [['sage', shirt]], ink: [shirt, collar, move(box(0, 0, 30, 18), 46, 48), line([52, 62], [70, 52]), oval(54, 53, 2), oval(68, 61, 2)] },
  paid: { wash: [['sage', box(12, 28, 56, 32)]], ink: [box(12, 28, 56, 32), oval(40, 44, 9), curve([44, 39], [38, 38], [37, 43], [43, 45], [42, 50], [36, 49]), line([40, 36], [40, 52]), line([18, 34], [22, 34]), line([58, 54], [62, 54])] },
  call: { wash: [['clay', loop([14, 24], [24, 14], [34, 26], [28, 34], [46, 52], [54, 46], [66, 56], [56, 66], [36, 58], [22, 44])]], ink: [loop([14, 24], [24, 14], [34, 26], [28, 34], [46, 52], [54, 46], [66, 56], [56, 66], [36, 58], [22, 44]), curve([46, 22], [54, 26], [58, 34]), curve([50, 10], [64, 18], [70, 32])] },
  tea: { wash: [['clay', loop([16, 36], [58, 36], [54, 58], [44, 64], [30, 64], [20, 58])]], ink: [curve([16, 36], [20, 58], [30, 64], [44, 64], [54, 58], [58, 36]), oval(37, 36, 21, 5), curve([57, 42], [70, 42], [66, 54], [55, 54]), curve([10, 68], [37, 74], [64, 68]), curve([30, 28], [26, 22], [32, 17], [28, 10]), curve([42, 28], [38, 22], [44, 17], [40, 10])] },
  noRain: { wash: [['ochre', oval(56, 20, 11)]], ink: [oval(56, 20, 11), line([56, 3], [56, 0]), line([72, 20], [76, 20]), line([68, 32], [71, 35]), line([44, 8], [41, 5]), curve([4, 62], [40, 57], [76, 62]), line([20, 61], [26, 68], [22, 76]), line([48, 59], [44, 68], [52, 76]), curve([32, 58], [30, 44], [20, 38]), curve([31, 48], [36, 42], [34, 36])] },
  harvest: { wash: [['ochre', loop([28, 34], [40, 8], [52, 34], [46, 44], [34, 44])]], ink: [curve([40, 72], [40, 40], [40, 10]), curve([36, 72], [32, 46], [26, 16]), curve([44, 72], [48, 46], [54, 16]), line([30, 50], [50, 50]), line([30, 54], [50, 54]), ...[14, 21, 28].flatMap((y) => [line([40, y + 6], [35, y]), line([40, y + 6], [45, y]), line([29, y + 10], [23, y + 5]), line([51, y + 10], [57, y + 5])])] },
  emptyCart: { wash: [['clay', shape([20, 24], [68, 24], [62, 48], [26, 48])]], ink: [line([8, 14], [16, 14], [26, 48], [62, 48], [68, 24], [20, 24]), line([32, 24], [35, 48]), line([44, 24], [44, 48]), line([56, 24], [53, 48]), line([26, 48], [24, 56], [62, 56]), oval(31, 64, 4), oval(56, 64, 4)] },
  phoneAbroad: { ...phone, ink: [...phone.ink, line([62, 14], [68, 8]), line([64, 24], [72, 22]), line([18, 14], [12, 8]), line([16, 24], [8, 22])] },
  phoneHome: { ...phone, ink: [...phone.ink, shape([30, 40], [40, 30], [50, 40]), box(33, 40, 14, 11), line([40, 51], [40, 45])] },
  storm: { wash: [['clay', loop([14, 16], [28, 6], [46, 8], [62, 10], [66, 20], [48, 26], [22, 26])]], ink: [loop([14, 16], [28, 6], [46, 8], [62, 10], [66, 20], [48, 26], [22, 26]), line([42, 27], [36, 37], [43, 37], [37, 46]), shape([16, 50], [62, 50], [55, 62], [22, 62]), ...waves] },
  coders: { wash: [['sage', box(16, 18, 48, 32)]], ink: [box(16, 18, 48, 32), shape([10, 60], [70, 60], [64, 50], [16, 50]), line([32, 28], [26, 34], [32, 40]), line([48, 28], [54, 34], [48, 40]), line([43, 26], [37, 42])] },
  cricket: { wash: [['ochre', shape([44, 8], [54, 14], [30, 56], [18, 50])], ['clay', oval(60, 56, 9)]], ink: [shape([46, 10], [56, 16], [32, 58], [20, 51]), line([26, 55], [18, 70]), oval(60, 56, 9), curve([54, 50], [60, 56], [66, 62])] },
};

export const ORDER = {
  importer: { wash: [['ochre', bar(6, 10)]], ink: [bar(6, 10)] },
  exporter: { wash: [['sage', move(shirt, -17, -18)]], ink: [move(shirt, -17, -18), move(collar, -17, -18)] },
};

/* ---------- People ---------- */

const bell = loop([-7, -30], [0, -33], [7, -30], [11, -8], [6, -5], [-6, -5], [-11, -8]);
const legs = [line([-4, -5], [-4, 0], [-7, 0]), line([4, -5], [4, 0], [7, 0])];
const head = oval(0, -41, 8.5);
const FACES = {
  flat: [dot(-3, -41), dot(3, -41), line([-2, -37], [2, -37])],
  happy: [dot(-3, -42), dot(3, -42), curve([-3, -38], [0, -35.5], [3, -38])],
  sad: [dot(-3, -41), dot(3, -41), curve([-3, -36], [0, -38], [3, -36])],
};
const HAIR = [
  loop([-9, -42], [-7, -50], [0, -52], [7, -50], [9, -42], [4, -47], [-4, -47]), // short
  loop([-9, -44], [-9, -51], [0, -55], [9, -51], [9, -44], [0, -47]), // turban
  loop([-9, -40], [-7, -50], [0, -51], [7, -50], [9, -40], [5, -46], [-5, -46]), // under a bun
  loop([-9, -34], [-9, -47], [0, -52], [9, -47], [9, -34], [6, -45], [-6, -45]), // long
];
const EXTRAS = [[], [curve([-8, -46], [0, -50], [8, -47])], [oval(0, -54, 4)], []];
const HAIR_WASH = ['dark', 'clay', 'dark', 'dark'];
const arm = curve([7, -27], [12, -23], [14, -26]);
const note = box(11, -34, 11, 7);

/** Someone in the crowd. `look` picks one of four heads. */
export const person = (look, clothes, holds) => ({
  wash: [[clothes, bell], [HAIR_WASH[look], HAIR[look]], [holds, note]],
  ink: [bell, head, HAIR[look], ...EXTRAS[look], ...legs, arm, note, ...FACES.flat],
});

/** Meera and Kabir. Their faces are drawn apart from them, so that they can change. */
export const LEADS = {
  importer: {
    wash: [['brick', bell], ['dark', HAIR[3]], ['ochre', oval(0, -28, 3)]],
    ink: [bell, head, HAIR[3], ...legs, curve([-6, -30], [0, -25], [6, -30]), curve([7, -27], [12, -20], [9, -16]), curve([-7, -27], [-12, -20], [-9, -16]), dot(0, -45)],
  },
  exporter: {
    wash: [['moss', bell], ['dark', HAIR[0]]],
    ink: [bell, head, HAIR[0], ...legs, line([0, -32], [0, -14]), dot(2, -26), dot(2, -20), curve([7, -27], [12, -20], [9, -16]), curve([-7, -27], [-12, -20], [-9, -16]), curve([-4, -38.5], [0, -40], [4, -38.5])],
  },
};
export const FACE = Object.fromEntries(Object.entries(FACES).map(([mood, ink]) => [mood, { wash: [], ink }]));

/* ---------- The place ---------- */

export const CLERK = {
  wash: [['clay', loop([-13, 0], [-11, -22], [0, -26], [11, -22], [13, 0])], ['dark', loop([-9, -36], [-8, -43], [0, -46], [8, -43], [9, -36], [0, -41])]],
  ink: [curve([-13, 0], [-11, -22], [0, -26], [11, -22], [13, 0]), oval(0, -34, 9), oval(-3.5, -34, 2.8), oval(3.5, -34, 2.8), line([-0.7, -34], [0.7, -34]), curve([-2, -28.5], [0, -27.5], [2, -28.5])],
};
export const DESK = {
  wash: [['wood', shape([142, 160], [218, 160], [222, 208], [138, 208])]],
  ink: [shape([138, 152], [222, 152], [224, 160], [136, 160]), line([142, 160], [140, 208], [220, 208], [218, 160]), line([180, 162], [180, 206]), box(150, 170, 22, 28), box(188, 170, 22, 28)],
};
export const BOARD = {
  wash: [['card', box(104, 32, 152, 72)]],
  ink: [box(104, 32, 152, 72), line([128, 32], [128, 14]), line([232, 32], [232, 14]), line([98, 14], [262, 13])],
};
export const POT = {
  wash: [['clay', loop([10, 20], [5, 34], [14, 48], [38, 48], [47, 34], [42, 20], [26, 13])]],
  ink: [loop([10, 20], [5, 34], [14, 48], [38, 48], [47, 34], [42, 20], [26, 13]), line([19, 20], [33, 20]), curve([8, 27], [26, 32], [44, 27])],
};
export const SUN = { wash: [['ochre', oval(0, 0, 15)]], ink: [oval(0, 0, 15)] };
export const MOON = { wash: [['card', loop([4, -14], [-10, -8], [-12, 6], [0, 15], [10, 10], [-1, 2])]], ink: [loop([4, -14], [-10, -8], [-12, 6], [0, 15], [10, 10], [-1, 2])] };
export const COIN = { wash: [['ochre', oval(0, 0, 19)]], ink: [oval(0, 0, 19), oval(0, 0, 15.5)] };
export const RUPEES = { wash: [['ochre', box(-17, -9, 34, 18)]], ink: [box(-17, -9, 34, 18)] };
export const DOLLARS = { wash: [['sage', box(-17, -9, 34, 18)]], ink: [box(-17, -9, 34, 18)] };
export const THOUGHT = { wash: [['card', loop([-30, -4], [-22, -24], [4, -28], [28, -20], [31, 4], [18, 20], [-12, 22], [-28, 14])]], ink: [loop([-30, -4], [-22, -24], [4, -28], [28, -20], [31, 4], [18, 20], [-12, 22], [-28, 14])] };

const house = (x, w, h, roof) => ({
  wash: [[roof, shape([x - 4, 150 - h], [x + w / 2, 134 - h], [x + w + 4, 150 - h])]],
  ink: [line([x, 150], [x, 150 - h]), line([x + w, 150 - h], [x + w, 150]), shape([x - 4, 150 - h], [x + w / 2, 134 - h], [x + w + 4, 150 - h]), box(x + w / 2 - 4, 150 - h + 9, 8, 10)],
});
const palm = (x, h) => ({
  wash: [],
  ink: [curve([x, 150], [x + 3, 150 - h / 2], [x - 2, 150 - h]), ...[[-18, 6], [-14, -8], [0, -13], [14, -8], [18, 6]].map(([dx, dy]) => curve([x - 2, 150 - h], [x - 2 + dx * 0.6, 148 - h + dy], [x - 2 + dx, 152 - h + dy]))],
});
/** The town behind the counter. It runs well past the phone's edges, for wide screens. */
export const TOWN = [
  { wash: [['mist', shape([-460, 150], [-330, 96], [-210, 128], [-90, 84], [40, 122], [150, 92], [290, 124], [410, 86], [540, 126], [680, 92], [820, 150])]], ink: [] },
  { wash: [], ink: [line([-460, 150], [820, 150])] },
  house(-330, 44, 40, 'brick'), house(-262, 34, 58, 'clay'), palm(-205, 74), house(-170, 48, 36, 'ochre'), palm(-92, 60), house(-66, 38, 50, 'brick'),
  house(392, 40, 46, 'clay'), palm(456, 70), house(484, 46, 36, 'brick'), house(552, 34, 60, 'ochre'), palm(612, 58), house(640, 46, 40, 'clay'),
];
