// Draws the PNG home-screen icons from the same simple shapes as icons/icon.svg,
// with no packages: a tiny rasteriser and a PNG writer.
//   node scripts/icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

// The icon on a 64-unit grid, painted in order.
const SHAPES = [
  ['rect', 0, 0, 64, 64, '#efe7d2'],
  ['rect', 0, 40, 64, 24, '#a8b47b'],
  ['rect', 0, 50, 64, 14, '#dcc78f'],
  ['rect', 24, 16, 10, 28, '#b8b2a4'],
  ['tri', [[23, 16], [29, 8], [35, 16]], '#8f897c'],
  ['rect', 34, 30, 18, 14, '#bdb6a8'],
  ['tri', [[33, 30], [43, 23], [53, 30]], '#7a7468'],
  ['circle', 14, 38, 6, '#6f8048'],
  ['rect', 26.5, 22, 5, 6, '#5d6670'],
  ['circle', 50, 14, 4, '#a33a2e'],
];

function inside(shape, x, y) {
  const [kind] = shape;
  if (kind === 'rect') {
    const [, rx, ry, w, h] = shape;
    return x >= rx && x < rx + w && y >= ry && y < ry + h;
  }
  if (kind === 'circle') {
    const [, cx, cy, r] = shape;
    return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
  }
  const [a, b, c] = shape[1];
  const sign = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1]);
  const pt = [x, y];
  const d1 = sign(pt, a, b), d2 = sign(pt, b, c), d3 = sign(pt, c, a);
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0));
}

function render(size) {
  const px = Buffer.alloc(size * size * 3);
  const s = 4; // 4x4 samples per pixel for smooth edges
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sum = [0, 0, 0];
      for (let sy = 0; sy < s; sy++) {
        for (let sx = 0; sx < s; sx++) {
          const gx = ((x + (sx + 0.5) / s) / size) * 64;
          const gy = ((y + (sy + 0.5) / s) / size) * 64;
          let color = [0, 0, 0];
          for (const shape of SHAPES) if (inside(shape, gx, gy)) color = hex(shape.at(-1));
          for (let i = 0; i < 3; i++) sum[i] += color[i];
        }
      }
      for (let i = 0; i < 3; i++) px[(y * size + x) * 3 + i] = Math.round(sum[i] / (s * s));
    }
  }
  return px;
}

const table = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc(buf) {
  let c = -1;
  for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
}
function png(size) {
  const px = render(size);
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) px.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

for (const size of [180, 192, 512]) {
  writeFileSync(`icons/icon-${size}.png`, png(size));
  console.log(`icons/icon-${size}.png`);
}
