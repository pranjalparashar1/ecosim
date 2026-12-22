// Small DOM helpers. Text always goes in as text nodes, never as HTML.

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (name.startsWith('on')) el.addEventListener(name.slice(2), value);
    else if (name === 'vars') for (const [k, v] of Object.entries(value)) el.style.setProperty(k, v);
    else el.setAttribute(name, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let toastTimer;
/** One calm message at the bottom of the screen. Tapping it runs `onTap`, if given. */
export function toast(text, { onTap, ms = 4000 } = {}) {
  document.querySelector('[data-part="toast"]')?.remove();
  clearTimeout(toastTimer);
  const el = h(onTap ? 'button' : 'div', { class: 'toast', 'data-part': 'toast', role: 'status', onclick: onTap }, text);
  document.body.append(el);
  if (!onTap) toastTimer = setTimeout(() => el.remove(), ms);
}
