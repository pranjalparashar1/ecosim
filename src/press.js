// Press feel for anything marked data-press: down at once, cancelled if the finger leaves,
// and a spring on release. CSS :active is not used because phones keep it on after a drag.

import { reduceMotion } from './dom.js';

const SLOP = 8;
const SPRING = 'cubic-bezier(0.3, 1.6, 0.5, 1)';

export function trackPresses(root) {
  let held = null;

  const release = () => {
    held?.classList.remove('is-pressed');
    held = null;
  };

  root.addEventListener('pointerdown', (e) => {
    release();
    const target = e.target.closest?.('[data-press]');
    if (!target || target.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    held = target;
    held.classList.add('is-pressed');
  });

  root.addEventListener('pointermove', (e) => {
    if (!held) return;
    const box = held.getBoundingClientRect();
    const inside = e.clientX >= box.left - SLOP && e.clientX <= box.right + SLOP
      && e.clientY >= box.top - SLOP && e.clientY <= box.bottom + SLOP;
    if (!inside) release();
  }, { passive: true });

  for (const type of ['pointerup', 'pointercancel']) root.addEventListener(type, release);
  window.addEventListener('blur', release);

  root.addEventListener('click', (e) => {
    const target = e.target.closest?.('[data-press]');
    if (!target || target.disabled || reduceMotion()) return;
    target.animate([{ transform: 'scale(0.97)' }, { transform: 'none' }], { duration: 360, easing: SPRING });
  });
}
