// Bespoke Regency watercolour-and-ink SVG vignettes for scenes without painted JPEGs.
// Only visual shapes live here; all facts and copy remain in content/regency-1811.json.

const NS = 'http://www.w3.org/2000/svg';
let uid = 0;

function el(name, attrs = {}, parent) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (parent) parent.appendChild(node);
  return node;
}

function grad(defs, id, stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = {}) {
  const g = el('linearGradient', { id, x1, y1, x2, y2 }, defs);
  for (const [offset, color, opacity = 1] of stops) {
    el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }, g);
  }
  return `url(#${id})`;
}

function radGrad(defs, id, stops) {
  const g = el('radialGradient', { id, cx: '50%', cy: '50%', r: '50%' }, defs);
  for (const [offset, color, opacity = 1] of stops) {
    el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }, g);
  }
  return `url(#${id})`;
}

function makeCanvas(light) {
  const n = ++uid;
  const svg = el('svg', {
    viewBox: '0 0 320 180',
    class: 'scene-art',
    'aria-hidden': 'true',
    preserveAspectRatio: 'xMidYMid slice',
  });
  const defs = el('defs', {}, svg);
  const paper = grad(defs, `p-${n}`, [['0%', '#f5eedb'], ['100%', '#e8dcc0']]);
  const glow = radGrad(defs, `g-${n}`, [['0%', '#ffe8a3', 0.92], ['45%', '#f2b85c', 0.35], ['100%', '#f2b85c', 0]]);
  const vig = radGrad(defs, `v-${n}`, [['65%', '#2f261b', 0], ['100%', '#2f261b', light === 'night' ? 0.38 : 0.14]]);
  el('rect', { width: 320, height: 180, fill: paper }, svg);
  return { svg, defs, n, glow, vig };
}

function finish(svg, vig) {
  el('rect', { width: 320, height: 180, fill: vig, 'pointer-events': 'none' }, svg);
  return svg;
}

// ---- Shared Regency motifs --------------------------------------------------

function skyFill(defs, n, light) {
  const palettes = {
    night: [['0%', '#1e2433'], ['60%', '#31394d'], ['100%', '#4a4e5e']],
    dawn: [['0%', '#7f8da3'], ['55%', '#c7b8a8'], ['100%', '#e8c796']],
    day: [['0%', '#b4c6cc'], ['65%', '#ded9c4'], ['100%', '#efe7cf']],
    dusk: [['0%', '#6c6375'], ['55%', '#b88370'], ['100%', '#e6b27c']],
  };
  return grad(defs, `sky-${n}`, palettes[light] ?? palettes.day);
}

function roomShell(svg, { wall = '#dfd3b7', floor = '#9b7b56', wainscot = '#bfa985', dark = false } = {}) {
  el('rect', { x: 0, y: 0, width: 320, height: 124, fill: wall }, svg);
  if (wainscot) {
    el('rect', { x: 0, y: 84, width: 320, height: 40, fill: wainscot, stroke: dark ? '#3c3125' : '#8b775b', 'stroke-width': 0.8 }, svg);
    for (let x = 16; x < 320; x += 48) {
      el('rect', { x, y: 90, width: 36, height: 28, fill: 'none', stroke: dark ? '#4b3d2f' : '#9c8768', 'stroke-width': 0.7 }, svg);
    }
  }
  el('rect', { x: 0, y: 124, width: 320, height: 56, fill: floor }, svg);
  for (let y = 132; y < 180; y += 9) {
    el('line', { x1: 0, y1: y, x2: 320, y2: y, stroke: '#5a432c', 'stroke-width': 0.5, opacity: 0.3 }, svg);
  }
}

function sashWindow(svg, x, y, w, h, skyColor, viewFn) {
  el('rect', { x: x - 3, y: y - 3, width: w + 6, height: h + 6, fill: '#f0e7d0', stroke: '#6c5d49', 'stroke-width': 1 }, svg);
  el('rect', { x, y, width: w, height: h, fill: skyColor }, svg);
  if (viewFn) viewFn(x, y, w, h);
  // Panes
  el('line', { x1: x + w / 2, y1: y, x2: x + w / 2, y2: y + h, stroke: '#f0e7d0', 'stroke-width': 1.4 }, svg);
  el('line', { x1: x, y1: y + h * 0.35, x2: x + w, y2: y + h * 0.35, stroke: '#f0e7d0', 'stroke-width': 1.4 }, svg);
  el('line', { x1: x, y1: y + h * 0.7, x2: x + w, y2: y + h * 0.7, stroke: '#f0e7d0', 'stroke-width': 1.4 }, svg);
  el('rect', { x, y, width: w, height: h, fill: 'none', stroke: '#6c5d49', 'stroke-width': 0.8 }, svg);
}

function candle(svg, x, y, glow, radius = 26) {
  el('circle', { cx: x, cy: y - 6, r: radius, fill: glow }, svg);
  el('rect', { x: x - 1.3, y: y - 4, width: 2.6, height: 10, fill: '#f6eedb', stroke: '#8c7a5c', 'stroke-width': 0.4 }, svg);
  el('ellipse', { cx: x, cy: y - 6.5, rx: 1.5, ry: 2.8, fill: '#fff5c4' }, svg);
}

function figure(svg, x, y, { coat = '#4d463b', hat = false, skirt = false, red = false, smock = false, white = false, scale = 1 } = {}) {
  const g = el('g', { transform: `translate(${x},${y}) scale(${scale})` }, svg);
  const fill = red ? '#a3322a' : smock ? '#d8ceb4' : white ? '#f2ebdc' : coat;
  // Head
  el('circle', { cx: 0, cy: -22, r: 4.2, fill: '#dfc2a3', stroke: '#4d3c2d', 'stroke-width': 0.7 }, g);
  if (hat) {
    el('path', { d: 'M-6,-24 Q0,-28 6,-24 L4,-28 Q0,-30 -4,-28 Z', fill: '#3d362d', stroke: '#2a241d', 'stroke-width': 0.6 }, g);
  }
  if (skirt) {
    el('path', { d: 'M-5,-17 L5,-17 L8,10 L-8,10 Z', fill, stroke: '#4a3d30', 'stroke-width': 0.8 }, g);
  } else {
    el('path', { d: 'M-5.5,-17 L5.5,-17 L6.5,-2 L-6.5,-2 Z', fill, stroke: '#3c3227', 'stroke-width': 0.8 }, g);
    el('line', { x1: -2.4, y1: -2, x2: -3, y2: 11, stroke: '#4b4032', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, g);
    el('line', { x1: 2.4, y1: -2, x2: 3, y2: 11, stroke: '#4b4032', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, g);
  }
  return g;
}

function horse(svg, x, y, { fill = '#7b5539', flip = false, scale = 1 } = {}) {
  const g = el('g', { transform: `translate(${x},${y}) scale(${flip ? -scale : scale},${scale})` }, svg);
  el('ellipse', { cx: 0, cy: 0, rx: 14, ry: 7.5, fill, stroke: '#432d1e', 'stroke-width': 0.8 }, g);
  el('path', { d: 'M10,-3 L18,-13 L23,-10 L17,-1 Z', fill, stroke: '#432d1e', 'stroke-width': 0.8 }, g);
  el('path', { d: 'M-13,-2 Q-18,3 -16,9', fill: 'none', stroke: '#3a271a', 'stroke-width': 2 }, g);
  for (const lx of [-9, -5, 6, 10]) {
    el('line', { x1: lx, y1: 5, x2: lx, y2: 17, stroke: '#4a3221', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, g);
  }
  return g;
}

function bookshelf(svg, x, y, w, h) {
  el('rect', { x, y, width: w, height: h, fill: '#6c4d32', stroke: '#3d2a1a', 'stroke-width': 1 }, svg);
  const tones = ['#8c4b37', '#5f6c47', '#9c8353', '#495a66', '#7b5d44', '#6d3f35'];
  let idx = 0;
  for (let sy = y + 6; sy < y + h - 8; sy += 16) {
    el('rect', { x: x + 3, y: sy + 11, width: w - 6, height: 2.5, fill: '#4e3622' }, svg);
    for (let bx = x + 4; bx < x + w - 7; bx += 5) {
      const bh = 8 + ((idx * 3) % 4);
      el('rect', { x: bx, y: sy + 11 - bh, width: 4, height: bh, fill: tones[idx++ % tones.length], stroke: '#38281b', 'stroke-width': 0.3 }, svg);
    }
  }
}

function rollingHills(svg, light) {
  const c1 = light === 'night' ? '#363d34' : light === 'dusk' ? '#7b7c58' : '#a7b27b';
  const c2 = light === 'night' ? '#2c3329' : light === 'dusk' ? '#6b6d49' : '#939f68';
  el('path', { d: 'M0,104 Q70,84 150,96 T320,88 L320,180 L0,180 Z', fill: c1 }, svg);
  el('path', { d: 'M0,122 Q95,108 190,120 T320,114 L320,180 L0,180 Z', fill: c2 }, svg);
}

// ---- Individual scene renderers ---------------------------------------------

const SCENES = {
  // John Pollard: Market day at the George
  'farmer:3'(c, light) {
    el('rect', { width: 320, height: 180, fill: skyFill(c.defs, c.n, light) }, c.svg);
    // Coaching inn brick facade
    el('rect', { x: 18, y: 34, width: 170, height: 90, fill: '#c99374', stroke: '#5d4332', 'stroke-width': 1 }, c.svg);
    el('path', { d: 'M12,36 L103,14 L194,36 Z', fill: '#705848', stroke: '#4a392d', 'stroke-width': 1 }, c.svg);
    // Coaching archway
    el('path', { d: 'M82,124 L82,82 Q103,64 124,82 L124,124 Z', fill: '#57463a' }, c.svg);
    // Hanging sign
    el('line', { x1: 188, y1: 52, x2: 206, y2: 52, stroke: '#3c3228', 'stroke-width': 1.5 }, c.svg);
    el('rect', { x: 193, y: 53, width: 14, height: 11, fill: '#9e362c', stroke: '#4a2b24', 'stroke-width': 0.8 }, c.svg);
    // Courtyard cobbles
    el('rect', { x: 0, y: 122, width: 320, height: 58, fill: '#c9b796' }, c.svg);
    // Stagecoach on the right
    el('rect', { x: 218, y: 88, width: 58, height: 28, rx: 4, fill: '#3c3a35', stroke: '#23201c', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 226, y: 94, width: 42, height: 11, fill: '#e0cfa0' }, c.svg);
    el('circle', { cx: 230, cy: 120, r: 9, fill: 'none', stroke: '#3d3025', 'stroke-width': 2.2 }, c.svg);
    el('circle', { cx: 264, cy: 120, r: 9, fill: 'none', stroke: '#3d3025', 'stroke-width': 2.2 }, c.svg);
    // Corn dealers' table & grain sacks
    el('rect', { x: 44, y: 130, width: 58, height: 6, fill: '#7d5b3b', stroke: '#43301f', 'stroke-width': 0.8 }, c.svg);
    el('ellipse', { cx: 64, cy: 128, rx: 7, ry: 4, fill: '#dcc58a', stroke: '#7a6840', 'stroke-width': 0.7 }, c.svg);
    figure(c.svg, 38, 144, { coat: '#6e583f', hat: true });
    figure(c.svg, 108, 144, { coat: '#4c4940', hat: true });
    // Two militia officers in red coats strolling past
    figure(c.svg, 162, 148, { red: true, hat: true });
    figure(c.svg, 180, 146, { red: true, hat: true });
  },

  // John Pollard: Rent day at the Park
  'farmer:4'(c) {
    roomShell(c.svg, { wall: '#cfc09e', wainscot: '#9e8462', floor: '#7d6143' });
    sashWindow(c.svg, 224, 24, 64, 62, '#c8d2c6');
    // Steward's desk with ledger and coins
    el('rect', { x: 110, y: 98, width: 92, height: 40, fill: '#6b4d33', stroke: '#3d2b1b', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 132, y: 92, width: 28, height: 8, fill: '#f3ebd4', stroke: '#7a6a50', 'stroke-width': 0.7 }, c.svg);
    for (let i = 0; i < 4; i++) el('circle', { cx: 170 + i * 5, cy: 96, r: 2.2, fill: '#d6ae4b', stroke: '#7c5d1d', 'stroke-width': 0.5 }, c.svg);
    // Waiting bench on left
    el('rect', { x: 16, y: 122, width: 64, height: 8, fill: '#7b5b3e', stroke: '#453220', 'stroke-width': 0.8 }, c.svg);
    figure(c.svg, 34, 128, { coat: '#6d5b44', hat: true, scale: 0.9 });
    figure(c.svg, 60, 128, { coat: '#584c3d', hat: true, scale: 0.9 });
    // Steward & Pollard
    figure(c.svg, 152, 92, { coat: '#3c3934', scale: 0.95 });
    figure(c.svg, 186, 134, { coat: '#73583c', scale: 1.05 });
  },

  // Thomas Wren: The cottage before dawn
  'labourer:0'(c) {
    roomShell(c.svg, { wall: '#4d463c', wainscot: null, floor: '#3d342a', dark: true });
    // Low timber rafters
    for (let x = 20; x < 320; x += 58) el('line', { x1: x, y1: 0, x2: x, y2: 124, stroke: '#312920', 'stroke-width': 4 }, c.svg);
    el('rect', { x: 0, y: 0, width: 320, height: 18, fill: '#352d24' }, c.svg);
    // Small pre-dawn window
    sashWindow(c.svg, 244, 34, 38, 36, '#232c42');
    // Bed in corner
    el('rect', { x: 14, y: 98, width: 78, height: 30, fill: '#6c6252', stroke: '#332c24', 'stroke-width': 1 }, c.svg);
    el('path', { d: 'M18,104 Q48,96 86,104 L86,120 L18,120 Z', fill: '#887b64' }, c.svg);
    // Plain table with loaf & single rushlight
    el('rect', { x: 132, y: 112, width: 76, height: 8, fill: '#6b533b', stroke: '#35271a', 'stroke-width': 0.8 }, c.svg);
    el('ellipse', { cx: 156, cy: 109, rx: 11, ry: 5, fill: '#c8a66e', stroke: '#6c532e', 'stroke-width': 0.7 }, c.svg);
    candle(c.svg, 182, 108, c.glow, 48);
    // Man pulling on boots & woman cutting bread
    figure(c.svg, 224, 134, { smock: true, scale: 1.05 });
    figure(c.svg, 152, 118, { coat: '#736555', skirt: true, scale: 0.95 });
  },

  // Thomas Wren: Behind the plough
  'labourer:1'(c, light) {
    el('rect', { width: 320, height: 180, fill: skyFill(c.defs, c.n, light) }, c.svg);
    // Distant farmhouse
    el('path', { d: 'M0,88 Q100,76 200,84 T320,80 L320,180 L0,180 Z', fill: '#a9b07f' }, c.svg);
    el('rect', { x: 256, y: 66, width: 22, height: 14, fill: '#d1c2a5', stroke: '#665643', 'stroke-width': 0.8 }, c.svg);
    el('path', { d: 'M254,66 L267,57 L280,66 Z', fill: '#806853' }, c.svg);
    // Ploughed brown furrows
    el('path', { d: 'M0,104 L320,96 L320,180 L0,180 Z', fill: '#8f7050' }, c.svg);
    for (let y = 108; y < 180; y += 9) {
      el('path', { d: `M0,${y} Q160,${y - 4} 320,${y - 8}`, fill: 'none', stroke: '#6b5036', 'stroke-width': 1.4, opacity: 0.55 }, c.svg);
    }
    // Horses, boy, wooden plough & ploughman
    horse(c.svg, 178, 114, { fill: '#7d573b', scale: 1.05 });
    horse(c.svg, 154, 122, { fill: '#65452e', scale: 1.1 });
    figure(c.svg, 212, 122, { smock: true, hat: true, scale: 0.85 });
    // Wooden plough
    el('path', { d: 'M98,128 L138,136 L146,126 M98,128 L90,116', fill: 'none', stroke: '#4d3824', 'stroke-width': 2.5 }, c.svg);
    figure(c.svg, 86, 134, { smock: true, hat: true, scale: 1.15 });
  },

  // Thomas Wren: Dinner in the field
  'labourer:2'(c, light) {
    el('rect', { width: 320, height: 180, fill: skyFill(c.defs, c.n, light) }, c.svg);
    rollingHills(c.svg, light);
    // Autumn hawthorn hedge across mid-ground
    for (let x = 0; x < 340; x += 22) {
      el('circle', { cx: x, cy: 108 + (x % 7), r: 22, fill: x % 44 === 0 ? '#697841' : '#7a8248', stroke: '#4e592f', 'stroke-width': 0.7 }, c.svg);
    }
    // Resting plough horses
    horse(c.svg, 250, 116, { fill: '#785438', flip: true, scale: 0.9 });
    // Three labourers seated by hedge with cloth bundles & stoneware beer jar
    figure(c.svg, 78, 134, { smock: true, hat: true });
    figure(c.svg, 116, 138, { smock: true, hat: true });
    figure(c.svg, 154, 134, { smock: true, hat: true });
    el('ellipse', { cx: 136, cy: 146, rx: 5, ry: 7, fill: '#9f7b53', stroke: '#4d3822', 'stroke-width': 0.8 }, c.svg);
    el('circle', { cx: 98, cy: 148, r: 5, fill: '#e8dec5', stroke: '#7a6c52', 'stroke-width': 0.7 }, c.svg);
  },

  // Thomas Wren: Home at dusk
  'labourer:3'(c) {
    el('rect', { width: 320, height: 180, fill: skyFill(c.defs, c.n, 'dusk') }, c.svg);
    rollingHills(c.svg, 'dusk');
    // Distant church tower
    el('rect', { x: 256, y: 58, width: 16, height: 34, fill: '#8a8278', stroke: '#4c463e', 'stroke-width': 0.8 }, c.svg);
    el('path', { d: 'M254,58 L264,46 L274,58 Z', fill: '#6c655c' }, c.svg);
    // Row of thatched cottages with warm lit windows & chimney smoke
    for (let i = 0; i < 3; i++) {
      const cx = 128 + i * 42;
      el('rect', { x: cx, y: 90, width: 38, height: 26, fill: '#cbbd9c', stroke: '#5a4e3d', 'stroke-width': 0.9 }, c.svg);
      el('path', { d: `M${cx - 4},92 Q${cx + 19},70 ${cx + 42},92 Z`, fill: '#8c7246', stroke: '#534327', 'stroke-width': 0.9 }, c.svg);
      el('rect', { x: cx + 26, y: 74, width: 5, height: 12, fill: '#7a523e' }, c.svg);
      el('path', { d: `M${cx + 28},74 Q${cx + 33},60 ${cx + 26},48`, fill: 'none', stroke: '#dcd5c7', 'stroke-width': 2.5, opacity: 0.45 }, c.svg);
      el('rect', { x: cx + 10, y: 98, width: 8, height: 8, fill: '#f2c76e' }, c.svg);
      el('circle', { cx: cx + 14, cy: 102, r: 16, fill: c.glow, opacity: 0.5 }, c.svg);
    }
    // Muddy lane
    el('path', { d: 'M36,180 Q90,145 148,120 L176,120 Q135,148 112,180 Z', fill: '#7d6850' }, c.svg);
    figure(c.svg, 84, 150, { smock: true, hat: true, scale: 1.15 });
  },

  // Mr Hale: Breakfast and the post
  'gentleman:0'(c, light) {
    roomShell(c.svg, { wall: '#e4dac0', wainscot: '#c8b897', floor: '#9c7c58' });
    sashWindow(c.svg, 212, 18, 76, 72, skyFill(c.defs, c.n, light));
    // Round breakfast table
    el('ellipse', { cx: 146, cy: 126, rx: 56, ry: 20, fill: '#f4eedf', stroke: '#8f7d60', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 140, y: 146, width: 12, height: 22, fill: '#6c4d32' }, c.svg);
    // Tea things & letter
    el('circle', { cx: 144, cy: 122, r: 5, fill: '#b8a890', stroke: '#5a4e3f', 'stroke-width': 0.8 }, c.svg);
    el('rect', { x: 116, y: 120, width: 12, height: 9, fill: '#fffaf0', stroke: '#7a6c52', 'stroke-width': 0.6 }, c.svg);
    figure(c.svg, 98, 122, { coat: '#3c404a', scale: 1.05 });
    figure(c.svg, 148, 108, { white: true, skirt: true, scale: 0.92 });
    figure(c.svg, 178, 114, { coat: '#cfd4be', skirt: true, scale: 0.92 });
    figure(c.svg, 200, 126, { white: true, skirt: true, scale: 0.96 });
  },

  // Mr Hale: The library
  'gentleman:1'(c) {
    roomShell(c.svg, { wall: '#cbb997', wainscot: '#8f7453', floor: '#7c5c3e' });
    bookshelf(c.svg, 14, 14, 92, 110);
    bookshelf(c.svg, 220, 14, 86, 110);
    // Fireplace with warm fire
    el('rect', { x: 124, y: 66, width: 76, height: 58, fill: '#d6ccb8', stroke: '#6c6252', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 138, y: 82, width: 48, height: 42, fill: '#352c25' }, c.svg);
    el('circle', { cx: 162, cy: 112, r: 32, fill: c.glow, opacity: 0.75 }, c.svg);
    el('path', { d: 'M152,122 Q162,94 172,122 Z', fill: '#e59241' }, c.svg);
    // Armchair & gentleman reading + open ledger on side table
    el('rect', { x: 96, y: 118, width: 32, height: 34, rx: 5, fill: '#7d4a3a', stroke: '#45281e', 'stroke-width': 1 }, c.svg);
    figure(c.svg, 112, 134, { coat: '#383d46', scale: 1.05 });
    el('rect', { x: 146, y: 134, width: 34, height: 22, fill: '#6c4d32', stroke: '#3c2919', 'stroke-width': 0.8 }, c.svg);
    el('rect', { x: 152, y: 129, width: 22, height: 7, fill: '#f3ebd4', stroke: '#7a684e', 'stroke-width': 0.6 }, c.svg);
  },

  // Mr Hale: Morning calls (Hensford street)
  'gentleman:2'(c, light) {
    el('rect', { width: 320, height: 180, fill: skyFill(c.defs, c.n, light) }, c.svg);
    // Town shopfronts
    el('rect', { x: 0, y: 30, width: 130, height: 98, fill: '#d7c3a0', stroke: '#6c5a44', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 130, y: 22, width: 112, height: 106, fill: '#c89778', stroke: '#5d4332', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 242, y: 36, width: 78, height: 92, fill: '#d9ccb0', stroke: '#6c5a44', 'stroke-width': 1 }, c.svg);
    // Draper's bow window
    el('path', { d: 'M24,66 Q66,58 108,66 L108,116 L24,116 Z', fill: '#e7e2d0', stroke: '#5c4e3d', 'stroke-width': 1.2 }, c.svg);
    for (let x = 42; x < 100; x += 18) el('line', { x1: x, y1: 63, x2: x, y2: 116, stroke: '#5c4e3d', 'stroke-width': 0.8 }, c.svg);
    // Ribbons in window
    el('path', { d: 'M34,88 Q50,96 66,88 T98,88', fill: 'none', stroke: '#b4534a', 'stroke-width': 2 }, c.svg);
    // Muddy street
    el('rect', { x: 0, y: 126, width: 320, height: 54, fill: '#a99577' }, c.svg);
    // Young women in pelisses and bonnets + red-coated officer raising hat
    figure(c.svg, 78, 140, { coat: '#738162', skirt: true, hat: true, scale: 1.05 });
    figure(c.svg, 102, 142, { coat: '#8a7a63', skirt: true, hat: true, scale: 1.0 });
    figure(c.svg, 174, 144, { red: true, hat: true, scale: 1.08 });
    figure(c.svg, 214, 140, { coat: '#494740', hat: true, scale: 0.96 });
  },

  // Mr Hale: Dinner
  'gentleman:3'(c) {
    roomShell(c.svg, { wall: '#cfc2a4', wainscot: '#9e8867', floor: '#7d5e40' });
    sashWindow(c.svg, 22, 22, 54, 62, skyFill(c.defs, c.n, 'dusk'));
    // Mahogany dining table & sideboard
    el('rect', { x: 238, y: 86, width: 66, height: 38, fill: '#65442b', stroke: '#3a2617', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 86, y: 114, width: 132, height: 22, rx: 4, fill: '#5f3c25', stroke: '#342012', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 96, y: 116, width: 112, height: 14, fill: '#f3ebd8' }, c.svg);
    candle(c.svg, 128, 114, c.glow, 32);
    candle(c.svg, 176, 114, c.glow, 32);
    // Family & servants
    figure(c.svg, 78, 126, { coat: '#3c4048', scale: 0.95 });
    figure(c.svg, 124, 112, { white: true, skirt: true, scale: 0.85 });
    figure(c.svg, 152, 112, { coat: '#b8a990', skirt: true, scale: 0.85 });
    figure(c.svg, 180, 112, { white: true, skirt: true, scale: 0.85 });
    figure(c.svg, 224, 128, { coat: '#4a453e', scale: 0.95 });
    figure(c.svg, 272, 116, { coat: '#736c62', skirt: true, scale: 0.9 });
  },

  // Mr Hale: The assembly at the George
  'gentleman:4'(c) {
    roomShell(c.svg, { wall: '#c7b898', wainscot: '#947c5d', floor: '#8c6d4a' });
    // Chandeliers with candlelight
    for (const cx of [90, 160, 230]) {
      el('line', { x1: cx, y1: 0, x2: cx, y2: 26, stroke: '#5d4a30', 'stroke-width': 1.2 }, c.svg);
      el('path', { d: `M${cx - 18},30 Q${cx},38 ${cx + 18},30`, fill: 'none', stroke: '#a88743', 'stroke-width': 1.5 }, c.svg);
      candle(c.svg, cx - 14, 28, c.glow, 28);
      candle(c.svg, cx, 30, c.glow, 32);
      candle(c.svg, cx + 14, 28, c.glow, 28);
    }
    // Two lines of country dancers: white muslin gowns & red militia coats
    const xs = [66, 108, 150, 192, 234];
    for (let i = 0; i < xs.length; i++) {
      figure(c.svg, xs[i], 114, { white: true, skirt: true, scale: 0.92 });
      figure(c.svg, xs[i] + 10, 146, { red: i % 2 === 0, coat: '#383b44', scale: 1.0 });
    }
    // Older people watching from benches
    figure(c.svg, 24, 130, { coat: '#5b5246', skirt: true, scale: 0.9 });
    figure(c.svg, 294, 130, { coat: '#46413b', scale: 0.9 });
  },

  // Mr Ashby: With the steward
  'landowner:0'(c, light) {
    roomShell(c.svg, { wall: '#d5c9ad', wainscot: '#9a8466', floor: '#846546' });
    sashWindow(c.svg, 236, 18, 60, 74, skyFill(c.defs, c.n, light));
    // Large estate map on wall
    el('rect', { x: 26, y: 18, width: 112, height: 64, fill: '#efe5c8', stroke: '#6c5a40', 'stroke-width': 1.5 }, c.svg);
    el('path', { d: 'M36,46 Q68,36 96,54 T130,42', fill: 'none', stroke: '#84a4a8', 'stroke-width': 2 }, c.svg);
    el('rect', { x: 46, y: 30, width: 28, height: 18, fill: '#b8c08b', stroke: '#6a7448', 'stroke-width': 0.6 }, c.svg);
    el('rect', { x: 84, y: 48, width: 32, height: 22, fill: '#d6c18b', stroke: '#847044', 'stroke-width': 0.6 }, c.svg);
    // Table with ledger
    el('rect', { x: 96, y: 116, width: 114, height: 34, fill: '#63462d', stroke: '#3a2717', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 132, y: 110, width: 36, height: 9, fill: '#f5edd8', stroke: '#7b6a4e', 'stroke-width': 0.7 }, c.svg);
    figure(c.svg, 116, 126, { coat: '#2b3a4f', scale: 1.08 });
    figure(c.svg, 182, 126, { coat: '#544a3d', scale: 1.0 });
  },

  // Mr Ashby: The justice room
  'landowner:1'(c) {
    roomShell(c.svg, { wall: '#c9bc9d', wainscot: '#876f51', floor: '#73573c' });
    // Magistrate's table
    el('rect', { x: 28, y: 106, width: 92, height: 38, fill: '#5b3f28', stroke: '#342214', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 56, y: 100, width: 28, height: 8, fill: '#f2ead4', stroke: '#7a6c50', 'stroke-width': 0.6 }, c.svg);
    // Gentleman seated, parish officer, anxious labouring couple
    figure(c.svg, 72, 102, { coat: '#2a394d', scale: 1.0 });
    figure(c.svg, 144, 132, { coat: '#4e483f', scale: 1.02 });
    figure(c.svg, 214, 136, { smock: true, scale: 1.04 });
    figure(c.svg, 242, 136, { coat: '#7d6e5c', skirt: true, scale: 1.0 });
  },

  // Mr Ashby: Riding the estate
  'landowner:2'(c, light) {
    el('rect', { width: 320, height: 180, fill: skyFill(c.defs, c.n, light) }, c.svg);
    rollingHills(c.svg, light);
    // Young oak plantation
    for (let x = 200; x < 310; x += 20) {
      el('line', { x1: x, y1: 88, x2: x, y2: 104, stroke: '#5d4732', 'stroke-width': 1.8 }, c.svg);
      el('circle', { cx: x, cy: 84, r: 9, fill: '#6d7d44', stroke: '#4d592f', 'stroke-width': 0.6 }, c.svg);
    }
    // Drainage trenches in wet meadow
    el('path', { d: 'M14,158 L120,136 L132,140 L28,166 Z', fill: '#6c7c7b', stroke: '#4c5756', 'stroke-width': 0.8 }, c.svg);
    // Five-bar wooden gate
    el('rect', { x: 126, y: 108, width: 64, height: 28, fill: 'none', stroke: '#6c5238', 'stroke-width': 2 }, c.svg);
    for (let y = 114; y <= 130; y += 6) el('line', { x1: 126, y1: y, x2: 190, y2: y, stroke: '#6c5238', 'stroke-width': 1.4 }, c.svg);
    // Gentleman on chestnut horse + farmer beside gate
    horse(c.svg, 98, 118, { fill: '#8f4d2d', scale: 1.15 });
    figure(c.svg, 96, 102, { coat: '#2b3a4f', hat: true, scale: 0.95 });
    figure(c.svg, 198, 134, { coat: '#6e573e', hat: true, scale: 1.05 });
  },

  // Mr Ashby: A letter about the living
  'landowner:3'(c, light) {
    roomShell(c.svg, { wall: '#d5c7a8', wainscot: '#927b5d', floor: '#7b5b3d' });
    bookshelf(c.svg, 14, 14, 72, 110);
    sashWindow(c.svg, 186, 16, 102, 82, skyFill(c.defs, c.n, light), (x, y, w, h) => {
      el('rect', { x, y: y + h * 0.64, width: w, height: h * 0.36, fill: '#9ca86f' }, c.svg);
      el('rect', { x: x + 64, y: y + 26, width: 12, height: 28, fill: '#9f988a', stroke: '#5a5448', 'stroke-width': 0.6 }, c.svg);
      el('path', { d: `M${x + 62},${y + 26} L${x + 70},${y + 18} L${x + 78},${y + 26} Z`, fill: '#7f786c' }, c.svg);
    });
    // Fine writing desk
    el('rect', { x: 108, y: 112, width: 96, height: 36, fill: '#5d3e26', stroke: '#342113', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 138, y: 106, width: 22, height: 8, fill: '#f8f2e2', stroke: '#7b6c52', 'stroke-width': 0.6 }, c.svg);
    figure(c.svg, 128, 122, { coat: '#2b3a4f', scale: 1.05 });
  },

  // Mr Ashby: Dinner at the Park
  'landowner:4'(c) {
    roomShell(c.svg, { wall: '#b8a98a', wainscot: '#7d664a', floor: '#6c4f35', dark: true });
    // Long grand dining table with candelabra
    el('rect', { x: 46, y: 112, width: 228, height: 26, rx: 4, fill: '#4e311d', stroke: '#29180c', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 56, y: 115, width: 208, height: 16, fill: '#f4ecd8' }, c.svg);
    for (const cx of [100, 160, 220]) candle(c.svg, cx, 112, c.glow, 34);
    // Guests & footmen
    for (const gx of [78, 122, 160, 198, 240]) {
      figure(c.svg, gx, 110, { white: gx % 44 === 0, coat: gx === 240 ? '#242322' : '#2c3645', skirt: gx % 44 === 0, scale: 0.88 });
    }
    figure(c.svg, 24, 130, { coat: '#694a3b', scale: 0.96 });
    figure(c.svg, 294, 130, { coat: '#694a3b', scale: 0.96 });
  },

  // Sarah Cole: Fires before the family wakes
  'housemaid:0'(c) {
    roomShell(c.svg, { wall: '#55514a', wainscot: '#423d36', floor: '#3e352b', dark: true });
    sashWindow(c.svg, 232, 18, 62, 72, '#1f283d');
    // Marble fireplace
    el('rect', { x: 86, y: 58, width: 92, height: 66, fill: '#cfc9bc', stroke: '#5d574c', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 106, y: 78, width: 52, height: 46, fill: '#26221e' }, c.svg);
    // Dust-sheeted armchairs
    el('path', { d: 'M18,104 Q38,88 58,104 L62,142 L14,142 Z', fill: '#cbc4b3', stroke: '#6c6558', 'stroke-width': 0.8 }, c.svg);
    // Housemaid kneeling with candle & brush box
    candle(c.svg, 164, 130, c.glow, 42);
    el('rect', { x: 176, y: 132, width: 20, height: 12, fill: '#7d5b3b', stroke: '#402c1b', 'stroke-width': 0.8 }, c.svg);
    figure(c.svg, 138, 136, { coat: '#9a8e72', skirt: true, scale: 0.95 });
  },

  // Sarah Cole: The back stairs
  'housemaid:1'(c, light) {
    roomShell(c.svg, { wall: '#cfc3a7', wainscot: null, floor: '#8f7252' });
    sashWindow(c.svg, 238, 22, 36, 46, skyFill(c.defs, c.n, light));
    // Steep narrow wooden stairs rising left-to-right
    for (let i = 0; i < 8; i++) {
      el('rect', { x: 36 + i * 24, y: 156 - i * 14, width: 72, height: 14, fill: '#8c6d4c', stroke: '#4d3a26', 'stroke-width': 0.9 }, c.svg);
    }
    el('line', { x1: 30, y1: 118, x2: 224, y2: 18, stroke: '#5c422a', 'stroke-width': 3 }, c.svg);
    // Housemaid carrying two steaming copper cans
    figure(c.svg, 138, 108, { coat: '#9a8f74', skirt: true, scale: 1.0 });
    el('rect', { x: 122, y: 106, width: 8, height: 11, rx: 1, fill: '#b87042', stroke: '#5c361d', 'stroke-width': 0.7 }, c.svg);
    el('rect', { x: 148, y: 106, width: 8, height: 11, rx: 1, fill: '#b87042', stroke: '#5c361d', 'stroke-width': 0.7 }, c.svg);
  },

  // Sarah Cole: Turning out the bedrooms
  'housemaid:2'(c, light) {
    roomShell(c.svg, { wall: '#e4dbc2', wainscot: '#c7b899', floor: '#9c7c58' });
    sashWindow(c.svg, 214, 18, 78, 74, skyFill(c.defs, c.n, light), (x, y, w, h) => {
      el('rect', { x, y: y + h * 0.62, width: w, height: h * 0.38, fill: '#a4b278' }, c.svg);
    });
    // Canopied four-poster bed
    el('rect', { x: 36, y: 24, width: 124, height: 12, fill: '#7c8a6b', stroke: '#4b543f', 'stroke-width': 1 }, c.svg);
    for (const px of [40, 156]) el('rect', { x: px, y: 36, width: 4, height: 108, fill: '#63452c' }, c.svg);
    el('rect', { x: 42, y: 98, width: 116, height: 34, rx: 6, fill: '#f3ecd8', stroke: '#8c7e64', 'stroke-width': 1 }, c.svg);
    // Two housemaids shaking mattress + broom
    figure(c.svg, 78, 130, { coat: '#9a8f74', skirt: true, scale: 0.96 });
    figure(c.svg, 152, 130, { coat: '#8b836d', skirt: true, scale: 0.96 });
    el('line', { x1: 196, y1: 80, x2: 188, y2: 138, stroke: '#6c5034', 'stroke-width': 2 }, c.svg);
  },

  // Sarah Cole: Last to bed
  'housemaid:3'(c) {
    roomShell(c.svg, { wall: '#312f2e', wainscot: '#252321', floor: '#28231e', dark: true });
    // Tall hall arch & deep shadow
    el('path', { d: 'M186,124 L186,44 Q236,16 286,44 L286,124 Z', fill: '#22201e', stroke: '#453f37', 'stroke-width': 1 }, c.svg);
    // Tall candelabrum & single lit candle
    el('line', { x1: 146, y1: 72, x2: 146, y2: 142, stroke: '#9c834c', 'stroke-width': 2.5 }, c.svg);
    el('ellipse', { cx: 146, cy: 144, rx: 12, ry: 3, fill: '#8a7340' }, c.svg);
    candle(c.svg, 146, 72, c.glow, 52);
    figure(c.svg, 122, 132, { coat: '#8c836e', skirt: true, scale: 1.02 });
  },

  // The Revd Mr Lister: The sermon
  'clergyman:0'(c, light) {
    roomShell(c.svg, { wall: '#dfd5bc', wainscot: '#b5a283', floor: '#8c6d4c' });
    bookshelf(c.svg, 16, 16, 78, 108);
    sashWindow(c.svg, 206, 20, 82, 74, skyFill(c.defs, c.n, light), (x, y, w, h) => {
      el('rect', { x, y: y + h * 0.65, width: w, height: h * 0.35, fill: '#9ba872' }, c.svg);
      el('rect', { x: x + 22, y: y + 40, width: 8, height: 14, rx: 3, fill: '#a9a295' }, c.svg);
      el('rect', { x: x + 46, y: y + 44, width: 8, height: 12, rx: 3, fill: '#9f988c' }, c.svg);
    });
    // Desk with Bible & sermon papers
    el('rect', { x: 110, y: 112, width: 92, height: 34, fill: '#6c4e33', stroke: '#3c2919', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 132, y: 106, width: 22, height: 7, fill: '#f6efe0', stroke: '#7a6c52', 'stroke-width': 0.6 }, c.svg);
    el('rect', { x: 162, y: 104, width: 20, height: 9, fill: '#4c3426', stroke: '#2b1b12', 'stroke-width': 0.7 }, c.svg);
    figure(c.svg, 142, 106, { coat: '#242321', scale: 0.98 });
  },

  // The Revd Mr Lister: Visiting in Back Lane
  'clergyman:1'(c, light) {
    el('rect', { width: 320, height: 180, fill: skyFill(c.defs, c.n, light) }, c.svg);
    el('rect', { x: 0, y: 124, width: 320, height: 56, fill: '#a79578' }, c.svg);
    // Low thatched cottage doorway
    el('rect', { x: 34, y: 54, width: 146, height: 78, fill: '#dfd4b8', stroke: '#6c5c46', 'stroke-width': 1 }, c.svg);
    el('path', { d: 'M20,58 Q108,16 196,58 Z', fill: '#9d8350', stroke: '#5d4c2c', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 116, y: 78, width: 34, height: 54, fill: '#483b2e', stroke: '#2f261d', 'stroke-width': 1 }, c.svg);
    // Clergyman in black, woman with basket, child in doorway
    figure(c.svg, 168, 132, { coat: '#232220', hat: true, scale: 1.08 });
    figure(c.svg, 212, 134, { coat: '#7b8068', skirt: true, hat: true, scale: 1.0 });
    el('ellipse', { cx: 198, cy: 138, rx: 8, ry: 6, fill: '#c8a66c', stroke: '#6c542e', 'stroke-width': 0.8 }, c.svg);
    figure(c.svg, 132, 132, { smock: true, scale: 0.72 });
  },

  // The Revd Mr Lister: The vestry sets the poor rate
  'clergyman:2'(c) {
    roomShell(c.svg, { wall: '#c7c1b2', wainscot: '#9e9788', floor: '#868073' });
    // Gothic stone window
    el('path', { d: 'M242,78 L242,32 Q262,14 282,32 L282,78 Z', fill: '#cfd9db', stroke: '#6b655a', 'stroke-width': 1.2 }, c.svg);
    // Vestry table & open rate book
    el('rect', { x: 64, y: 112, width: 176, height: 32, fill: '#6c5035', stroke: '#3c2a1b', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 134, y: 105, width: 32, height: 9, fill: '#f4ecd8', stroke: '#7a6c50', 'stroke-width': 0.7 }, c.svg);
    figure(c.svg, 78, 108, { coat: '#232220', scale: 0.98 });
    figure(c.svg, 126, 108, { coat: '#6e573e', scale: 0.94 });
    figure(c.svg, 174, 108, { coat: '#5c5040', scale: 0.94 });
    figure(c.svg, 224, 128, { coat: '#4c473e', scale: 1.0 });
  },

  // The Revd Mr Lister: A baptism
  'clergyman:3'(c, light) {
    roomShell(c.svg, { wall: '#e8e2d2', wainscot: null, floor: '#aba596' });
    // Arched church window & autumn light shaft
    el('path', { d: 'M234,86 L234,24 Q256,6 278,24 L278,86 Z', fill: skyFill(c.defs, c.n, light), stroke: '#8c8678', 'stroke-width': 1.2 }, c.svg);
    el('polygon', { points: '234,40 278,86 152,164 106,144', fill: '#fff3ce', opacity: 0.28 }, c.svg);
    // Stone baptismal font
    el('path', { d: 'M136,104 L168,104 L162,120 L142,120 Z', fill: '#beb8a9', stroke: '#6c665a', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 146, y: 120, width: 12, height: 24, fill: '#b3ad9e', stroke: '#6c665a', 'stroke-width': 0.9 }, c.svg);
    // Clergyman in white surplice + couple & neighbours
    figure(c.svg, 122, 130, { white: true, scale: 1.06 });
    figure(c.svg, 184, 134, { coat: '#6e5c47', scale: 1.0 });
    figure(c.svg, 206, 134, { coat: '#7d7362', skirt: true, scale: 0.96 });
    figure(c.svg, 232, 136, { coat: '#584e42', scale: 0.92 });
  },

  // The Revd Mr Lister: Dining with his patron
  'clergyman:4'(c) {
    roomShell(c.svg, { wall: '#b8a98a', wainscot: '#7b6549', floor: '#694d33', dark: true });
    // Far end of candlelit table
    el('rect', { x: 40, y: 110, width: 240, height: 30, rx: 4, fill: '#4e311d', stroke: '#29180c', 'stroke-width': 1 }, c.svg);
    el('rect', { x: 52, y: 113, width: 216, height: 18, fill: '#f4ecd8' }, c.svg);
    candle(c.svg, 114, 110, c.glow, 36);
    candle(c.svg, 198, 110, c.glow, 36);
    // Silver covered dish
    el('ellipse', { cx: 156, cy: 122, rx: 14, ry: 7, fill: '#c8c5bc', stroke: '#6c6960', 'stroke-width': 0.8 }, c.svg);
    // Clergyman in black leaning attentively toward lady in turban + footman
    figure(c.svg, 134, 108, { coat: '#21201f', scale: 0.96 });
    figure(c.svg, 178, 108, { coat: '#a8968a', skirt: true, hat: true, scale: 0.96 });
    figure(c.svg, 258, 126, { coat: '#6b4b3c', scale: 1.0 });
  },
};

/** Renders a bespoke Regency watercolour-and-ink SVG illustration for any scene. */
export function drawSceneIllustration(lifeId, sceneIndex, light) {
  const c = makeCanvas(light);
  const key = `${lifeId}:${sceneIndex}`;
  const draw = SCENES[key];
  if (draw) {
    draw(c, light);
  } else {
    el('rect', { width: 320, height: 180, fill: skyFill(c.defs, c.n, light) }, c.svg);
    rollingHills(c.svg, light);
  }
  return finish(c.svg, c.vig);
}
