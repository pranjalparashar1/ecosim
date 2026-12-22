// Small DOM helpers. Text always goes in as text nodes, never as HTML.

const SVG = 'http://www.w3.org/2000/svg';

function fill(el, attrs, children) {
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith('on')) el.addEventListener(name.slice(2), value);
    else el.setAttribute(name, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export const h = (tag, attrs = {}, ...children) => fill(document.createElement(tag), attrs, children);
export const s = (tag, attrs = {}, ...children) => fill(document.createElementNS(SVG, tag), attrs, children);

export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays an animation and resolves when it ends. With reduced motion it resolves at once. */
export function play(el, frames, options) {
  if (reduceMotion()) return Promise.resolve();
  return el.animate(frames, { fill: 'backwards', ...options }).finished;
}

let toastTimer;
/** One calm message at the bottom of the screen. Tapping it runs `onTap`, if given. */
export function toast(text, { onTap, ms = 4000 } = {}) {
  document.querySelector('[data-part="toast"]')?.remove();
  clearTimeout(toastTimer);
  const el = h(onTap ? 'button' : 'div', { class: 'toast', 'data-part': 'toast', role: 'status', onclick: onTap }, text);
  document.body.append(el);
  if (!onTap) toastTimer = setTimeout(() => el.remove(), ms);
}
