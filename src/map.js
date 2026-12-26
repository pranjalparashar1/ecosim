// Draws the parish from the content file as one SVG: fields, roads, buildings, people and money.
// Only shapes live here. What anything means is in the content file.

const NS = 'http://www.w3.org/2000/svg';
export const VIEW = { w: 360, h: 640 };

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (parent) parent.appendChild(node);
  return node;
}

/** A small seeded random, so the hand-drawn wobble is the same on every load. */
function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function smoothPath(points) {
  if (points.length < 2) return '';
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    d += ` Q${x},${y} ${(x + nx) / 2},${(y + ny) / 2}`;
  }
  const last = points.at(-1);
  return `${d} L${last[0]},${last[1]}`;
}

/** A rectangle whose corners wander a little, like a field drawn by hand. */
function roughRect(x, y, w, h, rand) {
  const j = () => (rand() - 0.5) * 4;
  return `M${x + j()},${y + j()} L${x + w + j()},${y + j()} L${x + w + j()},${y + h + j()} L${x + j()},${y + h + j()} Z`;
}

function defs(svg, flowTypes, lives) {
  const d = el('defs', {}, svg);

  // Warm watercolour meadow gradient
  const groundGrad = el('linearGradient', { id: 'meadow-wash', x1: 0, y1: 0, x2: 0.3, y2: 1 }, d);
  el('stop', { offset: '0%', 'stop-color': '#c7cea0' }, groundGrad);
  el('stop', { offset: '45%', 'stop-color': '#bcc492' }, groundGrad);
  el('stop', { offset: '100%', 'stop-color': '#b0b884' }, groundGrad);

  // Subtle paper vignette
  const vig = el('radialGradient', { id: 'map-vignette', cx: '50%', cy: '50%', r: '70%' }, d);
  el('stop', { offset: '70%', 'stop-color': '#52442c', 'stop-opacity': 0 }, vig);
  el('stop', { offset: '100%', 'stop-color': '#52442c', 'stop-opacity': 0.16 }, vig);

  const stubble = el('pattern', { id: 'stubble', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(20)' }, d);
  el('rect', { width: 6, height: 6, fill: '#dfd099' }, stubble);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: '#c4ab67', 'stroke-width': 1.1 }, stubble);

  const plough = el('pattern', { id: 'plough', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-12)' }, d);
  el('rect', { width: 5, height: 5, fill: '#9f7f5a' }, plough);
  el('line', { x1: 0, y1: 0, x2: 5, y2: 0, stroke: '#7f6244', 'stroke-width': 1.5 }, plough);

  const pasture = el('pattern', { id: 'pasture', width: 9, height: 9, patternUnits: 'userSpaceOnUse' }, d);
  el('rect', { width: 9, height: 9, fill: '#abb87e' }, pasture);
  el('circle', { cx: 2, cy: 3, r: 0.8, fill: '#93a166' }, pasture);
  el('circle', { cx: 6.5, cy: 7, r: 0.8, fill: '#93a166' }, pasture);

  for (const [type, spec] of Object.entries(flowTypes)) {
    const marker = el('marker', { id: `arrow-${type}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, d);
    el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: spec.color }, marker);
  }

  for (const life of lives) {
    const clip = el('clipPath', { id: `clip-${life.id}` }, d);
    el('circle', { cx: 0, cy: 0, r: 9.5 }, clip);
  }
}

const AUTUMN_CANOPY = ['#6f8048', '#64763f', '#7c8446', '#9b864a', '#8c6d42'];

function tree(g, x, y, r, rand) {
  const fill = AUTUMN_CANOPY[Math.floor(rand() * AUTUMN_CANOPY.length)];
  el('circle', { cx: x + 1.3, cy: y + 1.6, r, fill: '#4c5932', opacity: 0.32 }, g);
  el('circle', { cx: x, cy: y, r, fill, stroke: '#4d5634', 'stroke-width': 0.35 }, g);
  el('circle', { cx: x - r * 0.28, cy: y - r * 0.28, r: r * 0.44, fill: '#b5b87c', opacity: 0.45 }, g);
}

function house(g, x, y, w, h, wall, roof) {
  el('rect', { x: x - w / 2 + 1.8, y: y - h / 2 + 2.2, width: w, height: h, fill: '#2c2214', opacity: 0.16 }, g);
  el('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, fill: wall, stroke: '#5b4a3a', 'stroke-width': 0.65 }, g);
  el('path', { d: `M${x - w / 2 - 1.2},${y - h / 2} L${x},${y - h / 2 - h * 0.55} L${x + w / 2 + 1.2},${y - h / 2} Z`, fill: roof, stroke: '#4d3e30', 'stroke-width': 0.65 }, g);
}

function win(g, x, y, w = 2.4, h = 3.8) {
  el('rect', { x, y, width: w, height: h, class: 'win' }, g);
}

const BUILDINGS = {
  hall(g, x, y) {
    // Sweeping carriage forecourt
    el('ellipse', { cx: x, cy: y + 14, rx: 28, ry: 8, fill: '#ddd0b2', stroke: '#b4a586', 'stroke-width': 0.6 }, g);
    // Flanking Palladian wings
    house(g, x - 31, y + 4, 15, 12, '#d5c7aa', '#7d7468');
    house(g, x + 31, y + 4, 15, 12, '#d5c7aa', '#7d7468');
    // Main Georgian stone house + pediment
    house(g, x, y, 48, 20, '#dfd2b8', '#7d7468');
    el('path', { d: `M${x - 10},${y - 10} L${x},${y - 17} L${x + 10},${y - 10} Z`, fill: '#e5dac2', stroke: '#5b4a3a', 'stroke-width': 0.6 }, g);
    // Chimneys
    el('rect', { x: x - 18, y: y - 16, width: 3.5, height: 6, fill: '#b9ac94', stroke: '#5b4a3a', 'stroke-width': 0.5 }, g);
    el('rect', { x: x + 14.5, y: y - 16, width: 3.5, height: 6, fill: '#b9ac94', stroke: '#5b4a3a', 'stroke-width': 0.5 }, g);
    // Symmetrical sash windows
    for (let i = -18; i <= 18; i += 6) {
      win(g, x + i - 1.2, y - 6, 2.4, 3.6);
      if (Math.abs(i) >= 6) win(g, x + i - 1.2, y + 1, 2.4, 3.6);
    }
    win(g, x - 33, y + 2, 2.2, 3.2);
    win(g, x + 31, y + 2, 2.2, 3.2);
    // Portico door
    el('rect', { x: x - 3, y: y + 2, width: 6, height: 8, fill: '#5b4a3a' }, g);
  },
  servants(g, x, y) {
    house(g, x, y, 22, 12, '#cbb99c', '#8a6b55');
    el('rect', { x: x + 6, y: y - 11, width: 3, height: 5, fill: '#9f6f58' }, g);
    win(g, x - 6, y - 2, 2.4, 3.2);
    win(g, x + 2, y - 2, 2.4, 3.2);
  },
  manor(g, x, y) {
    // Garden wall
    el('rect', { x: x - 18, y: y + 7, width: 36, height: 5, fill: 'none', stroke: '#9f7259', 'stroke-width': 0.8 }, g);
    house(g, x, y, 30, 15, '#cc8e6d', '#6e5a4a');
    el('rect', { x: x - 11, y: y - 13, width: 3, height: 5, fill: '#9c6248' }, g);
    el('rect', { x: x + 8, y: y - 13, width: 3, height: 5, fill: '#9c6248' }, g);
    for (let i = -10; i <= 10; i += 6.5) win(g, x + i - 1.1, y - 3.5, 2.2, 3.6);
    el('rect', { x: x - 2.2, y: y + 2, width: 4.4, height: 5.5, fill: '#4e3c2d' }, g);
  },
  church(g, x, y) {
    // Churchyard wall & tiny gravestones
    el('ellipse', { cx: x + 8, cy: y + 6, rx: 24, ry: 12, fill: '#a9b67e', stroke: '#7f8760', 'stroke-width': 0.7 }, g);
    for (const [gx, gy] of [[x - 11, y + 9], [x + 12, y + 11], [x + 22, y + 9]]) {
      el('rect', { x: gx, y: gy, width: 2.2, height: 3.4, rx: 0.8, fill: '#bdb6a8' }, g);
    }
    // Nave
    house(g, x + 15, y + 1, 22, 12, '#c0b9ab', '#7a7468');
    // Battlemented tower
    el('rect', { x: x - 6, y: y - 24, width: 12, height: 32, fill: '#bab4a6', stroke: '#5b5448', 'stroke-width': 0.65 }, g);
    el('path', { d: `M${x - 7},${y - 24} L${x - 7},${y - 27} L${x - 3},${y - 27} L${x - 3},${y - 24} L${x + 3},${y - 24} L${x + 3},${y - 27} L${x + 7},${y - 27} L${x + 7},${y - 24} Z`, fill: '#a49e90', stroke: '#5b5448', 'stroke-width': 0.5 }, g);
    el('path', { d: `M${x - 2.2},${y - 11} L${x - 2.2},${y - 16} Q${x},${y - 19} ${x + 2.2},${y - 16} L${x + 2.2},${y - 11} Z`, fill: '#5b5448' }, g);
    win(g, x + 10, y - 1, 2.2, 3.8);
    win(g, x + 18, y - 1, 2.2, 3.8);
  },
  parsonage(g, x, y) {
    house(g, x, y, 20, 13, '#caa07e', '#6e5a4a');
    win(g, x - 5.5, y - 2.5, 2.2, 3.2);
    win(g, x + 3.3, y - 2.5, 2.2, 3.2);
  },
  cottages(g, x, y) {
    for (let i = 0; i < 4; i++) {
      const cx = x - 15 + i * 10;
      house(g, cx, y, 9.5, 8.5, '#ded2b4', '#b49050');
      win(g, cx - 1.5, y - 1, 2.4, 2.6);
    }
  },
  farm(g, x, y) {
    house(g, x, y, 16, 11, '#c9987c', '#8a6b55');
    win(g, x - 4.5, y - 2, 2.2, 2.8);
    win(g, x + 2.2, y - 2, 2.2, 2.8);
    // Timber threshing barn
    el('rect', { x: x + 12, y: y - 9, width: 19, height: 14, fill: '#6d5843', stroke: '#4a3a2c', 'stroke-width': 0.65 }, g);
    el('rect', { x: x + 18, y: y - 2, width: 6, height: 7, fill: '#4a392a' }, g);
    // Golden hayricks
    el('ellipse', { cx: x - 15, cy: y + 2, rx: 4.5, ry: 5.2, fill: '#d4b366', stroke: '#8c7238', 'stroke-width': 0.5 }, g);
    el('ellipse', { cx: x - 15, cy: y - 3.2, rx: 3.2, ry: 2.2, fill: '#be9d50' }, g);
  },
  inn(g, x, y) {
    house(g, x, y, 32, 15, '#d2a284', '#6b5544');
    // Coaching arch
    el('path', { d: `M${x - 4},${y + 7.5} L${x - 4},${y + 1} Q${x},${y - 2} ${x + 4},${y + 1} L${x + 4},${y + 7.5} Z`, fill: '#4c3b2e' }, g);
    win(g, x - 12, y - 3, 2.6, 3.5);
    win(g, x + 9, y - 3, 2.6, 3.5);
    // Hanging inn sign
    el('rect', { x: x + 18, y: y - 9, width: 2, height: 13, fill: '#4a3a2c' }, g);
    el('rect', { x: x + 13, y: y - 10, width: 8, height: 5.5, fill: '#a33a2e', stroke: '#4a2620', 'stroke-width': 0.5 }, g);
  },
  shops(g, x, y) {
    house(g, x - 12, y, 12, 12, '#d8ba98', '#6e5a4a');
    house(g, x, y + 2, 12, 12, '#cca27e', '#6e5a4a');
    house(g, x + 12, y, 12, 12, '#dcc4a4', '#6e5a4a');
    win(g, x - 14, y - 1, 3.5, 3);
    win(g, x - 2, y + 1, 3.5, 3);
    win(g, x + 10, y - 1, 3.5, 3);
  },
  camp(g, x, y) {
    for (const [dx, dy] of [[-11, 0], [0, -4], [11, 0]]) {
      el('path', { d: `M${x + dx - 6.5},${y + dy + 5.5} L${x + dx},${y + dy - 6.5} L${x + dx + 6.5},${y + dy + 5.5} Z`, fill: '#ece4d0', stroke: '#8a7f6a', 'stroke-width': 0.65 }, g);
      el('line', { x1: x + dx, y1: y + dy - 6.5, x2: x + dx, y2: y + dy - 10, stroke: '#5d4d3a', 'stroke-width': 0.7 }, g);
    }
    el('path', { d: `M${x},${y - 14} L${x + 6},${y - 12.5} L${x},${y - 11} Z`, fill: '#a8322a' }, g);
    for (const dx of [-14, -6, 4, 14]) el('circle', { cx: x + dx, cy: y + 12, r: 2.3, fill: '#b0302a', stroke: '#5d1c18', 'stroke-width': 0.4 }, g);
  },
  milestone(g, x, y) {
    el('rect', { x: x - 3.5, y: y - 7, width: 7, height: 10, rx: 2.5, fill: '#c5beb0', stroke: '#5b5448', 'stroke-width': 0.65 }, g);
  },
};

function drawCompass(svg, x, y) {
  const g = el('g', { class: 'map-ornament', transform: `translate(${x},${y})`, 'aria-hidden': 'true' }, svg);
  el('circle', { r: 15, fill: 'rgba(239, 231, 210, 0.72)', stroke: '#7b6c52', 'stroke-width': 0.7 }, g);
  el('circle', { r: 12.5, fill: 'none', stroke: '#a09070', 'stroke-width': 0.4, 'stroke-dasharray': '1.5 1.5' }, g);
  el('path', { d: 'M0,-12 L2.5,-2.5 L0,-4 L-2.5,-2.5 Z', fill: '#a33a2e' }, g);
  el('path', { d: 'M0,12 L2.5,2.5 L0,4 L-2.5,2.5 Z', fill: '#6c5d46' }, g);
  el('path', { d: 'M-11,0 L-2.5,-2 L-4,0 L-2.5,2 Z M11,0 L2.5,-2 L4,0 L2.5,2 Z', fill: '#7b6c52' }, g);
  const n = el('text', { x: 0, y: -17, 'text-anchor': 'middle', class: 'compass-n' }, g);
  n.textContent = 'N';
}

function drawScaleBar(svg, x, y) {
  const g = el('g', { class: 'map-ornament', transform: `translate(${x},${y})`, 'aria-hidden': 'true' }, svg);
  el('rect', { x: -4, y: -11, width: 62, height: 17, rx: 4, fill: 'rgba(239, 231, 210, 0.72)' }, g);
  el('line', { x1: 0, y1: 0, x2: 54, y2: 0, stroke: '#5b4d3a', 'stroke-width': 1.1 }, g);
  for (const tx of [0, 27, 54]) el('line', { x1: tx, y1: -2.5, x2: tx, y2: 2.5, stroke: '#5b4d3a', 'stroke-width': 1.1 }, g);
  const t = el('text', { x: 27, y: -4.5, 'text-anchor': 'middle', class: 'scale-label' }, g);
  t.textContent = '½ mile';
}

/** Builds the map and returns handles the page uses to move people and show money. */
export function drawMap(container, content, { onPlace, onFlow, onLife }) {
  const rand = seeded(1811);
  const svg = el('svg', { viewBox: `0 0 ${VIEW.w} ${VIEW.h}`, class: 'map', role: 'img', 'aria-label': `Map of ${content.meta.title}` });
  defs(svg, content.flowTypes, content.lives);

  const ground = el('g', { class: 'ground' }, svg);
  el('rect', { x: 0, y: 0, width: VIEW.w, height: VIEW.h, fill: 'url(#meadow-wash)' }, ground);

  // Gentle contour washes suggesting Hertfordshire rises
  el('ellipse', { cx: 110, cy: 110, rx: 145, ry: 88, fill: '#cfd6a8', opacity: 0.45 }, ground);
  el('ellipse', { cx: 88, cy: 365, rx: 95, ry: 54, fill: '#cad1a2', opacity: 0.35 }, ground);

  // The park: wide lawn ringed by pale fence & ornamental pond
  el('ellipse', { cx: 92, cy: 128, rx: 86, ry: 66, fill: '#c8d29d', stroke: '#88945e', 'stroke-width': 1.1, 'stroke-dasharray': '3 2.5' }, ground);
  el('ellipse', { cx: 52, cy: 130, rx: 16, ry: 8, fill: '#8eaeb3', stroke: '#729297', 'stroke-width': 0.7, opacity: 0.85 }, ground);

  for (const field of content.fields) {
    el('path', { d: roughRect(field.x, field.y, field.w, field.h, rand), fill: `url(#${field.crop})`, stroke: '#5c6b3b', 'stroke-width': 1.6, 'stroke-linejoin': 'round', opacity: 0.94 }, ground);
  }

  // The brook with soft highlight & stone bridge
  el('path', { d: smoothPath(content.brook), fill: 'none', stroke: '#7d9fa6', 'stroke-width': 5.2, 'stroke-linecap': 'round' }, ground);
  el('path', { d: smoothPath(content.brook), fill: 'none', stroke: '#b2cccd', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, ground);

  for (const road of content.roads) {
    const wide = road.kind === 'turnpike';
    el('path', { d: smoothPath(road.points), fill: 'none', stroke: '#8c7a5d', 'stroke-width': wide ? 9.5 : 5.2, 'stroke-linecap': 'round', opacity: 0.48 }, ground);
    el('path', { d: smoothPath(road.points), fill: 'none', stroke: '#e6d8b8', 'stroke-width': wide ? 6.8 : 3.2, 'stroke-linecap': 'round' }, ground);
  }
  // Small stone bridge where the village lane crosses the brook
  el('rect', { x: 191, y: 465, width: 10, height: 10, rx: 1.5, fill: '#cfc6b2', stroke: '#6c6252', 'stroke-width': 0.8 }, ground);

  const turnpike = content.roads.find((road) => road.kind === 'turnpike');

  const trees = el('g', { class: 'trees' }, svg);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    tree(trees, 92 + Math.cos(a) * (80 + rand() * 11), 128 + Math.sin(a) * (60 + rand() * 9), 4 + rand() * 3.2, rand);
  }
  for (let i = 0; i < 46; i++) {
    const x = rand() * VIEW.w;
    const y = 196 + rand() * 320;
    if (content.places.some((p) => Math.hypot(p.x - x, p.y - y) < 30)) continue;
    if (content.fields.some((f) => x > f.x - 4 && x < f.x + f.w + 4 && y > f.y - 4 && y < f.y + f.h + 4)) continue;
    tree(trees, x, y, 3 + rand() * 3.2, rand);
  }

  const places = el('g', { class: 'places' }, svg);
  const placeNodes = new Map();
  for (const place of content.places) {
    const g = el('g', { class: 'place', 'data-place': place.id, tabindex: 0, role: 'button', 'aria-label': place.name }, places);
    el('circle', { cx: place.x, cy: place.y, r: 25, class: 'place-halo' }, g);
    (BUILDINGS[place.kind] ?? BUILDINGS.milestone)(g, place.x, place.y);
    const left = place.label === 'left';
    const lx = left ? place.x - 9 : place.id === 'cottages' ? place.x - 18 : place.x;
    const ly = left ? place.y + 3 : place.y + 23;
    const label = el('text', { x: lx, y: ly, class: 'place-label', 'text-anchor': left ? 'end' : 'middle' }, g);
    label.textContent = place.name;
    g.addEventListener('click', () => onPlace(place.id));
    g.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onPlace(place.id);
      }
    });
    placeNodes.set(place.id, g);
  }

  // The coach to London and back, and the money, sit above the buildings.
  const coachRoad = el('path', { d: smoothPath(turnpike.points), fill: 'none', stroke: 'none' }, svg);
  const coach = el('g', { class: 'coach', 'aria-hidden': 'true' }, svg);
  el('rect', { x: -7, y: -4.5, width: 14, height: 7.5, rx: 2, fill: '#3d3a35', stroke: '#1f1c19', 'stroke-width': 0.5 }, coach);
  el('rect', { x: -4.5, y: -3.2, width: 9, height: 3.2, fill: '#e0cfa2' }, coach);
  el('circle', { cx: -4.5, cy: 4, r: 2.2, fill: '#2a2622' }, coach);
  el('circle', { cx: 4.5, cy: 4, r: 2.2, fill: '#2a2622' }, coach);

  const flowLayer = el('g', { class: 'flows', 'aria-hidden': 'false' }, svg);
  const flowPaths = [];
  const byPair = new Map();
  for (const flow of content.flows) {
    const from = content.places.find((p) => p.id === flow.from);
    const to = content.places.find((p) => p.id === flow.to);
    const key = [flow.from, flow.to].sort().join('|');
    const n = byPair.get(key) ?? 0;
    byPair.set(key, n + 1);
    const mx = (from.x + to.x) / 2;
    const my = (from.y + to.y) / 2;
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.hypot(dx, dy) || 1;
    const bend = 0.18 * len * (n % 2 ? -1 : 1) + n * 8;
    const cx = mx - (dy / len) * bend;
    const cy = my + (dx / len) * bend;
    const spec = content.flowTypes[flow.type];
    const g = el('g', { class: 'flow', 'data-flow': flow.id, 'data-type': flow.type, tabindex: -1, role: 'button', 'aria-label': `${spec.label}: ${flow.line}` }, flowLayer);
    const d = `M${from.x},${from.y} Q${cx},${cy} ${to.x},${to.y}`;
    el('path', { d, class: 'flow-hit' }, g);
    const line = el('path', { d, class: 'flow-line', stroke: spec.color, 'marker-end': `url(#arrow-${flow.type})`, ...(spec.dashed ? { 'stroke-dasharray': '5 4' } : {}) }, g);
    const coins = [0, 1, 2].map(() => el('circle', { r: 3, class: 'coin', fill: spec.color }, g));
    g.addEventListener('click', (event) => {
      event.stopPropagation();
      onFlow(flow.id);
    });
    g.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onFlow(flow.id);
      }
    });
    flowPaths.push({ flow, g, line, coins, length: 0 });
  }

  // Clickable character portrait pins
  const tokens = el('g', { class: 'tokens' }, svg);
  const tokenNodes = new Map();
  for (const life of content.lives) {
    const g = el('g', { class: 'token', 'data-life': life.id, role: 'button', tabindex: 0, 'aria-label': `Follow ${life.name}` }, tokens);
    el('circle', { r: 12.5, class: 'token-ring' }, g);
    el('circle', { r: 10.5, fill: life.color, stroke: '#f6efdd', 'stroke-width': 1.6 }, g);
    const t = el('text', { class: 'token-initial', 'text-anchor': 'middle', y: 3.2 }, g);
    t.textContent = life.initial;
    if (life.portrait) {
      el('image', {
        href: life.portrait,
        x: -10,
        y: -10,
        width: 20,
        height: 20,
        preserveAspectRatio: 'xMidYMin slice',
        'clip-path': `url(#clip-${life.id})`,
      }, g);
      el('circle', { r: 10, fill: 'none', stroke: life.color, 'stroke-width': 2 }, g);
    }
    if (onLife) {
      g.addEventListener('click', (event) => {
        event.stopPropagation();
        onLife(life.id);
      });
      g.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onLife(life.id);
        }
      });
    }
    tokenNodes.set(life.id, g);
  }

  drawCompass(svg, 330, 48);
  drawScaleBar(svg, 22, 622);
  el('rect', { width: VIEW.w, height: VIEW.h, fill: 'url(#map-vignette)', 'pointer-events': 'none' }, svg);

  container.replaceChildren(svg);
  for (const item of flowPaths) item.length = item.line.getTotalLength();
  const coachLength = coachRoad.getTotalLength();

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let moneyOn = false;
  let highlight = null;
  let start = performance.now();
  let frame = 0;

  function tick(now) {
    const t = (now - start) / 1000;
    const still = reduceMotion.matches;
    // The coach takes about forty seconds each way, there and back.
    const phase = still ? 0.62 : (t / 40) % 2;
    const along = (phase <= 1 ? phase : 2 - phase) * coachLength;
    const p = coachRoad.getPointAtLength(along);
    coach.setAttribute('transform', `translate(${p.x},${p.y - 3})`);
    if (moneyOn) {
      for (const item of flowPaths) {
        const dim = highlight && highlight !== item.flow.type && highlight !== item.flow.id;
        item.coins.forEach((coin, i) => {
          const f = still ? 0.33 + i * 0.25 : ((t * 0.18 + i / 3 + item.length * 0.001) % 1);
          const q = item.line.getPointAtLength(f * item.length);
          coin.setAttribute('cx', q.x);
          coin.setAttribute('cy', q.y);
          coin.setAttribute('opacity', dim ? 0.15 : 0.95);
        });
      }
    }
    frame = requestAnimationFrame(tick);
  }
  frame = requestAnimationFrame(tick);

  const offsets = new Map();
  return {
    svg,
    /** Puts each life's token at a place; several at one place stand side by side. */
    placeTokens(positions, selected) {
      offsets.clear();
      for (const [lifeId, placeId] of positions) {
        const place = content.places.find((p) => p.id === placeId);
        const n = offsets.get(placeId) ?? 0;
        offsets.set(placeId, n + 1);
        const angle = -Math.PI / 2 + n * 1.25;
        const x = place.x + 16 * Math.cos(angle) + 12;
        const y = place.y + 16 * Math.sin(angle) - 2;
        const node = tokenNodes.get(lifeId);
        node.style.transform = `translate(${x}px, ${y}px)`;
        node.classList.toggle('is-selected', lifeId === selected);
        node.classList.toggle('is-faded', Boolean(selected) && lifeId !== selected);
      }
    },
    markPlace(placeId) {
      for (const [id, node] of placeNodes) node.classList.toggle('is-current', id === placeId);
    },
    setMoney(on) {
      moneyOn = on;
      svg.classList.toggle('money-on', on);
      for (const item of flowPaths) item.g.setAttribute('tabindex', on ? 0 : -1);
    },
    highlightFlow(idOrType) {
      highlight = idOrType;
      for (const item of flowPaths) {
        const lit = !idOrType || item.flow.id === idOrType || item.flow.type === idOrType;
        item.g.classList.toggle('is-dim', !lit);
        item.g.classList.toggle('is-lit', Boolean(idOrType) && lit);
      }
    },
    stop() {
      cancelAnimationFrame(frame);
    },
    restartClock() {
      start = performance.now();
    },
  };
}
