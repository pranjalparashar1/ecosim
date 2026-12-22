// Hand-drawn lines. Pure: a shape and a seed always give the same path.
// A shape is { points, smooth, closed }. Coordinates are in stage units.

/** A small seeded random source: returns a function giving numbers from 0 to 1. */
export function random(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const line = (...points) => ({ points, smooth: false, closed: false });
export const curve = (...points) => ({ points, smooth: true, closed: false });
export const loop = (...points) => ({ points, smooth: true, closed: true });
export const shape = (...points) => ({ points, smooth: false, closed: true });
export const box = (x, y, w, h) => shape([x, y], [x + w, y], [x + w, y + h], [x, y + h]);
export const oval = (cx, cy, rx, ry = rx) =>
  loop(...Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2;
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
  }));

const STEP = 14; // A straight line bends about this often, the way a hand does.

function bent({ points, closed }) {
  const ends = closed ? [...points, points[0]] : points;
  const out = [ends[0]];
  for (let i = 1; i < ends.length; i++) {
    const [[x0, y0], [x1, y1]] = [ends[i - 1], ends[i]];
    const parts = Math.max(1, Math.round(Math.hypot(x1 - x0, y1 - y0) / STEP));
    for (let k = 1; k <= parts; k++) out.push([x0 + ((x1 - x0) * k) / parts, y0 + ((y1 - y0) * k) / parts]);
  }
  return out;
}

const at = (n) => n.toFixed(1);

/** The SVG path for one shape. `wobble` is how far, in units, the hand strays. */
export function trace(s, next, wobble) {
  const stray = ([x, y]) => [x + (next() - 0.5) * 2 * wobble, y + (next() - 0.5) * 2 * wobble];
  if (!s.smooth) {
    return bent(s).map(stray).map(([x, y], i) => `${i ? 'L' : 'M'}${at(x)} ${at(y)}`).join('');
  }
  const p = s.points.map(stray);
  const n = p.length;
  const pick = (i) => (s.closed ? p[(i + n) % n] : p[Math.min(n - 1, Math.max(0, i))]);
  let d = `M${at(p[0][0])} ${at(p[0][1])}`;
  for (let i = 0; i < (s.closed ? n : n - 1); i++) {
    const [a, b, c, e] = [pick(i - 1), pick(i), pick(i + 1), pick(i + 2)];
    d += `C${at(b[0] + (c[0] - a[0]) / 6)} ${at(b[1] + (c[1] - a[1]) / 6)} ${at(c[0] - (e[0] - b[0]) / 6)} ${at(c[1] - (e[1] - b[1]) / 6)} ${at(c[0])} ${at(c[1])}`;
  }
  return d + (s.closed ? 'Z' : '');
}

export const traceAll = (shapes, seed, wobble = 0.5) => {
  const next = random(seed);
  return shapes.map((s) => trace(s, next, wobble)).join('');
};
