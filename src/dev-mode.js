// Developer tools. Loaded only when switched on, by tapping the version seven times.
// Everything draws inside one fixed root that ignores touches except on its own controls.

import { h, toast } from './dom.js';
import { KEYS, read, write } from './storage.js';

const TARGETS = 'button, a[href], summary, label.choice, textarea';
const MIN = 43.5;
const COLOURS = ['color', 'background-color'];

const CSS = `
#dev { position: fixed; inset: 0; z-index: 20; pointer-events: none; font: 500 13px/1.4 ui-monospace, monospace; color: #fff; }
#dev canvas.dev-boxes { position: absolute; inset: 0; width: 100%; height: 100%; }
#dev .dev-ui { pointer-events: auto; }
#dev .dev-dock { position: absolute; width: 44px; height: 44px; border-radius: 22px; background: #000; border: 2px solid var(--dev-hit); color: #fff; touch-action: none; }
#dev .dev-panel { position: absolute; left: 8px; right: 8px; bottom: max(24px, env(safe-area-inset-bottom)); max-width: 420px; margin: 0 auto; padding: 8px 12px; border-radius: 12px; background: rgb(0 0 0 / 0.9); }
#dev .dev-panel button { min-height: 44px; min-width: 44px; padding: 0 10px; color: #fff; text-align: left; }
#dev .dev-panel button[aria-pressed='true'] { color: var(--dev-hit); }
#dev .dev-panel pre { margin: 0; white-space: pre-wrap; overflow-wrap: anywhere; font: inherit; }
#dev .dev-mark { position: absolute; border: 2px solid var(--dev-hit); }
#dev .dev-frames { position: absolute; left: 8px; top: calc(env(safe-area-inset-top) + 8px); width: 180px; height: 48px; background: rgb(0 0 0 / 0.8); }
#dev-probe { position: fixed; visibility: hidden; padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left); }
`;

function insets(probe) {
  const s = getComputedStyle(probe);
  return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map(parseFloat);
}

async function loadGlossary() {
  const response = await fetch('docs/Glossary.md');
  if (!response.ok) throw new Error(`Glossary: ${response.status}`);
  return new Map([...(await response.text()).matchAll(/^\| `([\w-]+)` \| (.+?) \|/gm)].map((m) => [m[1], m[2]]));
}

/** Which colour token an element's colour came from, or a flag that it came from none. */
function tokenFor(value) {
  const root = getComputedStyle(document.documentElement);
  const sample = document.createElement('i');
  document.body.append(sample);
  let found = null;
  for (const name of ['bg', 'surface', 'fg', 'muted', 'line', 'accent', 'dusk', 'card', 'ochre', 'sage', 'clay', 'brick', 'moss', 'wood', 'dark', 'mist']) {
    sample.style.color = root.getPropertyValue(`--${name}`);
    if (getComputedStyle(sample).color === value) { found = `--${name}`; break; }
  }
  sample.remove();
  return found ?? `${value} (no token)`;
}

export function startDevMode(APP) {
  const on = { elements: false, boxes: false, dryRun: false, frames: false, state: false };
  const style = h('style', {}, CSS);
  const probe = h('div', { id: 'dev-probe' });
  const boxes = h('canvas', { class: 'dev-boxes' });
  const layer = h('div');
  const root = h('div', { id: 'dev' }, boxes, layer);
  document.head.append(style);
  document.body.append(probe, root);

  let glossary = new Map();
  loadGlossary().then((map) => { glossary = map; }).catch((error) => APP.log(error.message));

  /* ---------- Elements ---------- */

  function inspect(e) {
    if (root.contains(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.type !== 'click') return;
    const el = e.target.closest('[data-part]') ?? e.target;
    const box = el.getBoundingClientRect();
    const name = el.dataset.part ?? `${el.tagName.toLowerCase()} (no data-part)`;
    const css = getComputedStyle(el);
    const small = el.matches(TARGETS) && (box.width < MIN || box.height < MIN);
    const text = [
      name,
      glossary.get(name) ?? '',
      `${Math.round(box.width)}×${Math.round(box.height)} pt${small ? ', under 44' : ''}`,
      ...COLOURS.filter((c) => css.getPropertyValue(c) !== 'rgba(0, 0, 0, 0)').map((c) => `${c}: ${tokenFor(css.getPropertyValue(c))}`),
    ].filter(Boolean).join('\n');
    const mark = h('div', { class: 'dev-mark' });
    Object.assign(mark.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    if (small) mark.style.borderColor = 'var(--dev-bad)';
    const copy = h('button', {
      type: 'button',
      onclick: () => navigator.clipboard.writeText(text).then(() => { copy.textContent = 'Copied'; }, () => { copy.textContent = 'Copying is blocked here'; }),
    }, 'Copy');
    panel(h('pre', {}, text), copy);
    layer.append(mark);
  }
  const BLOCKED = ['pointerdown', 'pointerup', 'click'];
  const watchTaps = (add) => BLOCKED.forEach((type) =>
    document[add ? 'addEventListener' : 'removeEventListener'](type, inspect, true));

  /* ---------- Hitboxes ---------- */

  let drawQueued = false;
  function queueBoxes() {
    if (!on.boxes || drawQueued) return;
    drawQueued = true;
    requestAnimationFrame(() => { drawQueued = false; if (on.boxes) drawBoxes(); });
  }

  function drawBoxes() {
    const scale = devicePixelRatio;
    boxes.width = innerWidth * scale;
    boxes.height = innerHeight * scale;
    const c = boxes.getContext('2d');
    c.scale(scale, scale);
    const css = getComputedStyle(document.documentElement);
    const hit = css.getPropertyValue('--dev-hit');
    const bad = css.getPropertyValue('--dev-bad');
    const outside = (el) => !root.contains(el);

    const [top, , bottom] = insets(probe);
    c.fillStyle = 'rgb(255 69 58 / 0.15)';
    c.fillRect(0, 0, innerWidth, top * 1.45);
    c.fillRect(0, innerHeight - Math.max(20, bottom), innerWidth, Math.max(20, bottom));

    c.setLineDash([5, 4]);
    c.strokeStyle = hit;
    for (const el of [...document.querySelectorAll('[data-part]')].filter((e) => outside(e) && !e.matches(TARGETS))) {
      const b = el.getBoundingClientRect();
      c.strokeRect(b.left, b.top, b.width, b.height);
    }

    c.setLineDash([]);
    c.lineWidth = 2;
    c.font = '12px monospace';
    const targets = [...document.querySelectorAll(TARGETS)].filter(outside)
      .map((el) => ({ el, b: el.getBoundingClientRect() })).filter(({ b }) => b.width > 0);
    for (const { b } of targets) {
      const small = b.width < MIN || b.height < MIN;
      c.strokeStyle = small ? bad : hit;
      c.strokeRect(b.left, b.top, b.width, b.height);
      if (small) {
        c.fillStyle = bad;
        c.fillText(`${Math.round(b.width)}×${Math.round(b.height)}`, b.left + 2, b.top - 3);
      }
    }
    c.fillStyle = 'rgb(255 69 58 / 0.4)';
    targets.forEach((a, i) => targets.slice(i + 1).forEach((d) => {
      if (a.el.contains(d.el) || d.el.contains(a.el)) return;
      const x = Math.max(a.b.left, d.b.left);
      const y = Math.max(a.b.top, d.b.top);
      const w = Math.min(a.b.right, d.b.right) - x;
      const hgt = Math.min(a.b.bottom, d.b.bottom) - y;
      for (let s = 0; w > 0 && hgt > 0 && s < w; s += 6) c.fillRect(x + s, y, 3, hgt);
    }));
  }
  const mutations = new MutationObserver(queueBoxes);

  /* ---------- Frames ---------- */

  let frameGraph = null;
  function runFrames() {
    frameGraph = h('canvas', { class: 'dev-frames', width: 180, height: 48 });
    root.append(frameGraph);
    const c = frameGraph.getContext('2d');
    const times = [];
    let last = performance.now();
    const step = (now) => {
      if (!on.frames) return;
      times.push(now - last);
      last = now;
      if (times.length > 90) times.shift();
      c.clearRect(0, 0, 180, 48);
      times.forEach((t, i) => {
        c.fillStyle = t > 20 ? '#ff453a' : '#ffd60a';
        c.fillRect(i * 2, 48 - Math.min(48, t * 1.5), 1.5, 48);
      });
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Live state ---------- */

  let stateTimer;
  function showState() {
    const out = h('pre');
    const update = () => {
      const s = APP.state();
      out.textContent = [
        `version ${APP.version}, build ${APP.build}`,
        `theme ${document.documentElement.dataset.theme}`,
        `year ${s.year + 1}, day ${s.day + 1}, ${s.step}${s.open ? ', open' : ''}, ${s.line.length} in line`,
        `sign ₹${s.price}, town used to ₹${s.trend}, seed ${s.seed}`,
        `₹${s.rupees}, $${s.dollars}, lamp ${s.flame}, hats ${s.hats}`,
        `insets ${insets(probe).join(' ')}`,
        `display ${screen.width}×${screen.height}, window ${innerWidth}×${innerHeight}`,
        `updates ${APP.updates.status}`,
        `last error ${APP.lastError?.message ?? 'none'}`,
      ].join('\n');
    };
    update();
    stateTimer = setInterval(update, 500);
    panel(out, h('button', { type: 'button', onclick: () => APP.updates.check() }, 'Check for an update'));
  }

  /* ---------- Dock and panels ---------- */

  function panel(...content) {
    clearInterval(stateTimer);
    layer.replaceChildren(h('div', { class: 'dev-panel dev-ui' }, content,
      h('button', { type: 'button', onclick: closePanel }, 'Close')));
  }
  function closePanel() {
    clearInterval(stateTimer);
    layer.replaceChildren();
  }

  const TOOLS = {
    elements: ['Elements', () => watchTaps(on.elements)],
    boxes: ['Hitboxes', () => {
      if (on.boxes) {
        mutations.observe(document.getElementById('app'), { childList: true, subtree: true, attributes: true });
        queueBoxes();
      } else {
        mutations.disconnect();
        boxes.width = 0;
      }
    }],
    dryRun: ['UI testing', () => {}],
    frames: ['Frames', () => (on.frames ? runFrames() : frameGraph?.remove())],
  };

  function menu() {
    panel(
      Object.entries(TOOLS).map(([key, [label, apply]]) => h('button', {
        type: 'button', 'aria-pressed': String(on[key]),
        onclick: () => { on[key] = !on[key]; apply(); menu(); },
      }, `${label}: ${on[key] ? 'on' : 'off'}`)),
      h('button', { type: 'button', onclick: showState }, 'Live state'));
  }

  const dock = h('button', { class: 'dev-dock dev-ui', type: 'button', 'aria-label': 'Developer tools' }, 'dev');
  const place = (y, side) => {
    const [top, , bottom] = insets(probe);
    const clear = Math.min(Math.max(y, top + 60), innerHeight - Math.max(20, bottom) - 48);
    Object.assign(dock.style, { top: `${clear}px`, left: side === 'left' ? '4px' : 'auto', right: side === 'left' ? 'auto' : '4px' });
    return clear;
  };
  let drag = null;
  dock.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: false };
    dock.setPointerCapture(e.pointerId);
  });
  dock.addEventListener('pointermove', (e) => {
    if (!drag) return;
    drag.moved ||= Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6;
    if (drag.moved) Object.assign(dock.style, { left: `${e.clientX - 22}px`, right: 'auto', top: `${e.clientY - 22}px` });
  });
  dock.addEventListener('pointerup', (e) => {
    if (drag.moved) {
      const side = e.clientX < innerWidth / 2 ? 'left' : 'right';
      write(KEYS.dock, `${side} ${Math.round(place(e.clientY - 22, side))}`);
    }
  });
  dock.addEventListener('click', () => {
    if (!drag?.moved) (layer.firstChild ? closePanel : menu)();
    drag = null;
  });
  root.append(dock);
  const [side, y] = (read(KEYS.dock) ?? 'right 200').split(' ');
  place(Number(y), side);

  addEventListener('scroll', queueBoxes, { passive: true });
  addEventListener('resize', queueBoxes);

  return {
    get dryRun() { return on.dryRun; },
    blocked: (name) => toast(`UI testing: “${name}” was held back`, { ms: 1500 }),
    stop() {
      for (const key of Object.keys(TOOLS)) {
        if (!on[key]) continue;
        on[key] = false;
        TOOLS[key][1]();
      }
      closePanel();
      removeEventListener('scroll', queueBoxes);
      removeEventListener('resize', queueBoxes);
      for (const el of [root, probe, style]) el.remove();
      APP.dev = null;
    },
  };
}
