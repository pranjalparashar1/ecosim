// The log drawer. Loaded only when the address ends in ?debug.

import { h } from './dom.js';

export function startDebug(APP) {
  const lines = h('pre', { style: 'margin:0;white-space:pre-wrap' });
  const drawer = h('div', {
    style: 'position:fixed;inset:auto 0 0;z-index:15;max-height:30vh;overflow:auto;padding:8px 12px;'
      + 'background:rgb(0 0 0 / 0.88);color:#fff;font:12px/1.5 ui-monospace,monospace;pointer-events:none',
  }, lines);
  document.body.append(drawer);
  document.body.style.paddingBottom = '30vh';

  APP.log = (line) => {
    lines.append(`${new Date().toISOString().slice(11, 23)} ${line}\n`);
    drawer.scrollTop = drawer.scrollHeight;
  };
  APP.log(`version ${APP.version}, build ${APP.build}`);
  for (const type of ['online', 'offline', 'pageshow', 'pagehide']) window.addEventListener(type, () => APP.log(type));
  document.addEventListener('visibilitychange', () => APP.log(document.visibilityState));
}
