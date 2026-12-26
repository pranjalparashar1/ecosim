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

function defs(svg, flowTypes) {
  const d = el('defs', {}, svg);
  const stubble = el('pattern', { id: 'stubble', width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(20)' }, d);
  el('rect', { width: 6, height: 6, fill: '#dcc78f' }, stubble);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 6, stroke: '#c4a964', 'stroke-width': 1.2 }, stubble);
  const plough = el('pattern', { id: 'plough', width: 5, height: 5, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(-12)' }, d);
  el('rect', { width: 5, height: 5, fill: '#9c7c57' }, plough);
  el('line', { x1: 0, y1: 0, x2: 5, y2: 0, stroke: '#7f6143', 'stroke-width': 1.6 }, plough);
  const pasture = el('pattern', { id: 'pasture', width: 9, height: 9, patternUnits: 'userSpaceOnUse' }, d);
  el('rect', { width: 9, height: 9, fill: '#a8b47b' }, pasture);
  el('circle', { cx: 2, cy: 3, r: 0.8, fill: '#93a066' }, pasture);
  el('circle', { cx: 6.5, cy: 7, r: 0.8, fill: '#93a066' }, pasture);
  for (const [type, spec] of Object.entries(flowTypes)) {
    const marker = el('marker', { id: `arrow-${type}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, d);
    el('path', { d: 'M0,1 L9,5 L0,9 Z', fill: spec.color }, marker);
  }
}

function tree(g, x, y, r, rand) {
  el('circle', { cx: x + 1.2, cy: y + 1.5, r, fill: '#55663a', opacity: 0.35 }, g);
  el('circle', { cx: x, cy: y, r, fill: rand() > 0.5 ? '#6f8048' : '#64763f' }, g);
  el('circle', { cx: x - r * 0.3, cy: y - r * 0.3, r: r * 0.45, fill: '#83935a', opacity: 0.8 }, g);
}

function house(g, x, y, w, h, wall, roof) {
  el('rect', { x: x - w / 2 + 1.5, y: y - h / 2 + 2, width: w, height: h, fill: '#000', opacity: 0.15 }, g);
  el('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, fill: wall, stroke: '#5b4a3a', 'stroke-width': 0.6 }, g);
  el('path', { d: `M${x - w / 2 - 1},${y - h / 2} L${x},${y - h / 2 - h * 0.55} L${x + w / 2 + 1},${y - h / 2} Z`, fill: roof, stroke: '#4d3e30', 'stroke-width': 0.6 }, g);
}

const BUILDINGS = {
  hall(g, x, y) {
    house(g, x, y, 46, 18, '#d8cbb0', '#7d7468');
    house(g, x - 30, y + 4, 14, 12, '#d2c4a6', '#7d7468');
    house(g, x + 30, y + 4, 14, 12, '#d2c4a6', '#7d7468');
    for (let i = -18; i <= 18; i += 6) el('rect', { x: x + i - 1.2, y: y - 4, width: 2.4, height: 4, fill: '#5d6670' }, g);
    el('rect', { x: x - 3, y: y + 3, width: 6, height: 6, fill: '#5b4a3a' }, g);
  },
  servants(g, x, y) {
    house(g, x, y, 20, 11, '#c9b79a', '#8a6b55');
  },
  manor(g, x, y) {
    house(g, x, y, 28, 14, '#c98c6b', '#6e5a4a');
    for (let i = -9; i <= 9; i += 6) el('rect', { x: x + i - 1, y: y - 3, width: 2, height: 3.5, fill: '#4a4f57' }, g);
  },
  church(g, x, y) {
    el('rect', { x: x - 6, y: y - 22, width: 12, height: 30, fill: '#b8b2a4', stroke: '#5b5448', 'stroke-width': 0.6 }, g);
    el('path', { d: `M${x - 7},${y - 22} L${x},${y - 30} L${x + 7},${y - 22} Z`, fill: '#8f897c' }, g);
    house(g, x + 16, y + 2, 22, 11, '#bdb6a8', '#7a7468');
  },
  parsonage(g, x, y) {
    house(g, x, y, 18, 12, '#c79a78', '#6e5a4a');
  },
  cottages(g, x, y) {
    for (let i = 0; i < 4; i++) house(g, x - 15 + i * 10, y, 9, 8, '#d9ccad', '#b08d4e');
  },
  farm(g, x, y) {
    house(g, x, y, 16, 11, '#c6957a', '#8a6b55');
    el('rect', { x: x + 12, y: y - 9, width: 18, height: 14, fill: '#6d5843', stroke: '#4a3a2c', 'stroke-width': 0.6 }, g);
    el('ellipse', { cx: x - 15, cy: y + 2, rx: 4, ry: 5, fill: '#cfae63' }, g);
    el('ellipse', { cx: x - 15, cy: y - 3, rx: 3, ry: 2, fill: '#b8974f' }, g);
  },
  inn(g, x, y) {
    house(g, x, y, 30, 14, '#cfa184', '#6b5544');
    el('rect', { x: x + 18, y: y - 8, width: 2, height: 12, fill: '#4a3a2c' }, g);
    el('rect', { x: x + 13, y: y - 9, width: 8, height: 5, fill: '#a33a2e' }, g);
  },
  shops(g, x, y) {
    house(g, x - 12, y, 12, 12, '#d6b896', '#6e5a4a');
    house(g, x, y + 2, 12, 12, '#c9a07c', '#6e5a4a');
    house(g, x + 12, y, 12, 12, '#d9c2a2', '#6e5a4a');
  },
  camp(g, x, y) {
    for (const [dx, dy] of [[-10, 0], [0, -4], [10, 0]]) {
      el('path', { d: `M${x + dx - 6},${y + dy + 5} L${x + dx},${y + dy - 6} L${x + dx + 6},${y + dy + 5} Z`, fill: '#e8e0cc', stroke: '#8a7f6a', 'stroke-width': 0.6 }, g);
    }
    for (const dx of [-14, -6, 4, 14]) el('circle', { cx: x + dx, cy: y + 12, r: 2.2, fill: '#b0302a' }, g);
  },
  milestone(g, x, y) {
    el('rect', { x: x - 3, y: y - 6, width: 6, height: 9, rx: 2, fill: '#bdb6a8', stroke: '#5b5448', 'stroke-width': 0.6 }, g);
  },
};

/** Builds the map and returns handles the page uses to move people and show money. */
export function drawMap(container, content, { onPlace, onFlow }) {
  const rand = seeded(1811);
  const svg = el('svg', { viewBox: `0 0 ${VIEW.w} ${VIEW.h}`, class: 'map', role: 'img', 'aria-label': `Map of ${content.meta.title}` });
  defs(svg, content.flowTypes);

  const ground = el('g', { class: 'ground' }, svg);
  el('rect', { x: 0, y: 0, width: VIEW.w, height: VIEW.h, fill: '#b9c08f' }, ground);

  // The park: a wide lawn ringed by trees.
  el('ellipse', { cx: 92, cy: 128, rx: 86, ry: 66, fill: '#c3cc98', stroke: '#8d9a62', 'stroke-width': 1, 'stroke-dasharray': '2 3' }, ground);

  for (const field of content.fields) {
    el('path', { d: roughRect(field.x, field.y, field.w, field.h, rand), fill: `url(#${field.crop})`, stroke: '#5f6f3c', 'stroke-width': 1.6, 'stroke-linejoin': 'round', opacity: 0.95 }, ground);
  }

  el('path', { d: smoothPath(content.brook), fill: 'none', stroke: '#86a7ad', 'stroke-width': 4.5, 'stroke-linecap': 'round' }, ground);
  el('path', { d: smoothPath(content.brook), fill: 'none', stroke: '#a9c3c4', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, ground);

  for (const road of content.roads) {
    const wide = road.kind === 'turnpike';
    el('path', { d: smoothPath(road.points), fill: 'none', stroke: '#8f7f62', 'stroke-width': wide ? 9 : 5, 'stroke-linecap': 'round', opacity: 0.45 }, ground);
    el('path', { d: smoothPath(road.points), fill: 'none', stroke: '#e3d5b4', 'stroke-width': wide ? 6.5 : 3, 'stroke-linecap': 'round' }, ground);
  }
  const turnpike = content.roads.find((road) => road.kind === 'turnpike');

  const trees = el('g', { class: 'trees' }, svg);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    tree(trees, 92 + Math.cos(a) * (80 + rand() * 10), 128 + Math.sin(a) * (60 + rand() * 8), 4 + rand() * 3, rand);
  }
  for (let i = 0; i < 40; i++) {
    const x = rand() * VIEW.w;
    const y = 200 + rand() * 300;
    if (content.places.some((p) => Math.hypot(p.x - x, p.y - y) < 30)) continue;
    if (content.fields.some((f) => x > f.x - 4 && x < f.x + f.w + 4 && y > f.y - 4 && y < f.y + f.h + 4)) continue;
    tree(trees, x, y, 3 + rand() * 3, rand);
  }

  const places = el('g', { class: 'places' }, svg);
  const placeNodes = new Map();
  for (const place of content.places) {
    const g = el('g', { class: 'place', 'data-place': place.id, tabindex: 0, role: 'button', 'aria-label': place.name }, places);
    el('circle', { cx: place.x, cy: place.y, r: 24, class: 'place-halo' }, g);
    (BUILDINGS[place.kind] ?? BUILDINGS.milestone)(g, place.x, place.y);
    const left = place.label === 'left';
    const label = el('text', { x: left ? place.x - 9 : place.x, y: left ? place.y + 3 : place.y + 22, class: 'place-label', 'text-anchor': left ? 'end' : 'middle' }, g);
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
  el('rect', { x: -6, y: -4, width: 12, height: 7, rx: 2, fill: '#3d3a35' }, coach);
  el('rect', { x: -4, y: -3, width: 8, height: 3, fill: '#d8c79a' }, coach);
  el('circle', { cx: -4, cy: 4, r: 2, fill: '#2a2622' }, coach);
  el('circle', { cx: 4, cy: 4, r: 2, fill: '#2a2622' }, coach);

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

  const tokens = el('g', { class: 'tokens' }, svg);
  const tokenNodes = new Map();
  for (const life of content.lives) {
    const g = el('g', { class: 'token', 'data-life': life.id, 'aria-hidden': 'true' }, tokens);
    el('circle', { r: 8.5, class: 'token-ring' }, g);
    el('circle', { r: 7, fill: life.color, stroke: '#f6efdd', 'stroke-width': 1.4 }, g);
    const t = el('text', { class: 'token-initial', 'text-anchor': 'middle', y: 3 }, g);
    t.textContent = life.initial;
    tokenNodes.set(life.id, g);
  }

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
        const x = place.x + 14 * Math.cos(angle) + 12;
        const y = place.y + 14 * Math.sin(angle) - 2;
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

/** A small painted-looking stand-in for a scene picture that hasn't been made yet. */
export function placeholderScene(kind, light) {
  const skies = {
    night: ['#2b3346', '#4a5068'],
    dawn: ['#9fa9b8', '#e6c9a0'],
    day: ['#b9cbd3', '#e9e2c9'],
    dusk: ['#8c7a8a', '#e3a56f'],
  };
  const [top, bottom] = skies[light] ?? skies.day;
  const svg = el('svg', { viewBox: '0 0 160 90', class: 'scene-art', 'aria-hidden': 'true', preserveAspectRatio: 'xMidYMid slice' });
  const d = el('defs', {}, svg);
  const id = `sky-${light}`;
  const grad = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, d);
  el('stop', { offset: '0', 'stop-color': top }, grad);
  el('stop', { offset: '1', 'stop-color': bottom }, grad);
  el('rect', { width: 160, height: 90, fill: `url(#${id})` }, svg);
  el('path', { d: 'M0,62 Q40,52 80,58 T160,54 L160,90 L0,90 Z', fill: light === 'night' ? '#3b4433' : '#8f9a62' }, svg);
  el('path', { d: 'M0,72 Q50,64 100,70 T160,68 L160,90 L0,90 Z', fill: light === 'night' ? '#2f3729' : '#a6ab72' }, svg);
  const g = el('g', { transform: 'translate(0,0)' }, svg);
  const draw = BUILDINGS[kind] ?? BUILDINGS.milestone;
  const holder = el('g', { transform: 'translate(80,56) scale(1.6) translate(-80,-56)' }, g);
  draw(holder, 80, 56);
  if (light === 'night' || light === 'dusk') {
    el('circle', { cx: 132, cy: 18, r: 5, fill: '#efe6c8', opacity: light === 'night' ? 0.9 : 0.4 }, svg);
  }
  return svg;
}
