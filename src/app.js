// Runs the page: loads the day, draws the parish, and answers taps.

import {
  clockLabel, compareAt, entryAt, flowById, hoursAwake, imagePrompts, lifeById, lightAt,
  nextScene, orderedLives, placeById, previousScene, sceneAt, scenesOf, sourcesFor, toMinutes, whoIsAt,
} from './engine.js';
import { drawMap } from './map.js';
import { drawSceneIllustration } from './scenes.js';
import { BUILD } from './version.js';

const CONTENT_URL = 'content/regency-1811.json';
const SAVE_KEY = 'wenbury-1811';
const PLAY_SPEED = 24; // game minutes per real second
const LIGHT_LABELS = { night: 'Night', dawn: 'Dawn', day: 'Daylight', dusk: 'Dusk' };

const $ = (id) => document.getElementById(id);

function h(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (key === 'class') node.className = value;
    else if (key === 'style') node.setAttribute('style', value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const state = {
  content: null,
  map: null,
  life: null,
  minutes: 0,
  playing: false,
  money: false,
  moneyFocus: null,
  sheet: null, // { kind, id }
  openObject: null,
  shownScene: null,
};

function load() {
  try {
    return JSON.parse(localStorage.getItem(SAVE_KEY)) ?? {};
  } catch {
    return {};
  }
}

function save() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify({ life: state.life, minutes: state.minutes, started: true }));
  } catch {
    // Private browsing can refuse storage. The page works without it.
  }
}

function toast(text) {
  const node = $('toast');
  node.textContent = text;
  node.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => { node.hidden = true; }, 2200);
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const area = h('textarea', { style: 'position:fixed;opacity:0' }, text);
    document.body.append(area);
    area.select();
    document.execCommand('copy');
    area.remove();
  }
  toast('Copied');
}

// ---- Portraits, artwork & lightbox ------------------------------------------

function avatar(life, { size = 'md' } = {}) {
  if (life.portrait) {
    return h('span', { class: `avatar avatar-${size}`, style: `--life:${life.color}` },
      h('img', { src: life.portrait, alt: life.name, loading: 'lazy' }));
  }
  return h('span', { class: `life-badge avatar-${size}`, style: `--life:${life.color}` }, life.initial);
}

function renderArtwork(life, scene) {
  if (scene.image) {
    return h('img', { src: scene.image, alt: scene.title, loading: 'lazy' });
  }
  return drawSceneIllustration(life.id, scene.index, lightAt(scene.minutes));
}

function openLightbox(life, scene) {
  const place = placeById(state.content, scene.place);
  const body = $('lightbox-body');
  const art = scene.image
    ? h('img', { src: scene.image, alt: scene.title })
    : drawSceneIllustration(life.id, scene.index, lightAt(scene.minutes));
  body.replaceChildren(
    h('figure', { class: 'lightbox-figure' },
      art,
      h('figcaption', {},
        h('strong', {}, scene.title),
        h('span', { class: 'lightbox-meta' }, `${life.name}, ${clockLabel(scene.minutes)}, ${place.name}`),
        h('p', {}, scene.text))),
  );
  $('lightbox').hidden = false;
  $('lightbox-close').focus({ preventScroll: true });
}

function closeLightbox() {
  $('lightbox').hidden = true;
}

// ---- Tags and sources -------------------------------------------------------

function tagMark(tag) {
  const spec = state.content.tags[tag];
  if (!spec) return null;
  return h('span', { class: `tag tag-${tag}`, title: spec.label, 'aria-label': spec.label }, spec.mark);
}

function sourceLine(ids) {
  const sources = sourcesFor(state.content, ids);
  if (!sources.length) return null;
  return h('p', { class: 'sources-inline' }, 'Source: ',
    sources.map((s, i) => [i ? '; ' : '', h('a', { href: s.url, target: '_blank', rel: 'noopener' }, `${s.author.split(',')[0]}${s.year ? `, ${s.year}` : ''}`)]));
}

// ---- The map and the clock --------------------------------------------------

function positions() {
  return state.content.lives.map((life) => [life.id, entryAt(life, state.minutes).place]);
}

function renderSceneTicks(life) {
  const host = $('scene-ticks');
  if (!life) {
    host.replaceChildren();
    return;
  }
  const min = toMinutes(state.content.meta.dayStart);
  const max = toMinutes(state.content.meta.dayEnd);
  const span = max - min;
  const active = sceneAt(life, state.minutes);
  host.replaceChildren(...scenesOf(life).map((scene) => {
    const pct = ((scene.minutes - min) / span) * 100;
    const isActive = active && active.index === scene.index;
    return h('button', {
      type: 'button',
      class: `scene-tick${isActive ? ' is-active' : ''}`,
      style: `left:${pct.toFixed(2)}%;--life:${life.color}`,
      title: `${clockLabel(scene.minutes)} — ${scene.title}`,
      'aria-label': `Jump to ${scene.title} at ${clockLabel(scene.minutes)}`,
      onclick: () => {
        state.playing = false;
        state.minutes = scene.minutes;
        render();
        save();
        showScene(life.id, scene.index);
      },
    });
  }));
}

function render() {
  const { content } = state;
  state.map.placeTokens(positions(), state.life);
  const life = state.life ? lifeById(content, state.life) : null;
  state.map.markPlace(life ? entryAt(life, state.minutes).place : null);

  const light = lightAt(state.minutes);
  $('time').textContent = clockLabel(state.minutes);
  $('light-label').textContent = state.minutes < 6 * 60 + 15 ? 'Before dawn' : LIGHT_LABELS[light];
  $('slider').value = String(state.minutes);
  document.body.dataset.light = light;
  $('play').textContent = state.playing ? '❚❚' : '▶';
  $('play').setAttribute('aria-label', state.playing ? 'Pause' : 'Play the day');
  renderSceneTicks(life);

  const now = $('now');
  if (life) {
    const entry = entryAt(life, state.minutes);
    const place = placeById(content, entry.place);
    now.replaceChildren(
      h('button', { class: 'now-chip', type: 'button', style: `--life:${life.color}`, onclick: () => openPanel('lives') },
        avatar(life, { size: 'xs' }),
        h('span', { class: 'now-who' }, h('strong', {}, life.name), h('span', { class: 'muted' }, life.role))),
      h('p', { class: 'now-line' }, entry.doing, h('span', { class: 'muted' }, ` at ${place.name}`)),
    );
  } else {
    now.replaceChildren(h('p', { class: 'now-line' }, 'Everyone in the parish. ', h('button', { type: 'button', class: 'link', onclick: () => openPanel('lives') }, 'Choose a life to follow')));
  }
}

function setMinutes(minutes, { fromPlay = false } = {}) {
  const { content } = state;
  const min = toMinutes(content.meta.dayStart);
  const max = toMinutes(content.meta.dayEnd);
  const before = state.minutes;
  state.minutes = Math.max(min, Math.min(max, minutes));
  if (state.minutes >= max) state.playing = false;
  render();
  if (state.life) {
    const life = lifeById(content, state.life);
    const scene = sceneAt(life, state.minutes);
    const crossed = scene && scene.minutes > before && scene.minutes <= state.minutes;
    if (fromPlay && crossed) {
      state.playing = false;
      state.minutes = scene.minutes;
      render();
      showScene(life.id, scene.index);
    } else if (!fromPlay && state.sheet?.kind === 'scene') {
      if (scene) showScene(life.id, scene.index, { quiet: true });
      else closeSheet();
    }
  }
  save();
}

let lastFrame = 0;
function playLoop(now) {
  if (!state.playing) return;
  const dt = lastFrame ? (now - lastFrame) / 1000 : 0;
  lastFrame = now;
  setMinutes(state.minutes + dt * PLAY_SPEED, { fromPlay: true });
  if (state.playing) requestAnimationFrame(playLoop);
}

function togglePlay() {
  const max = toMinutes(state.content.meta.dayEnd);
  if (!state.playing && state.minutes >= max) setMinutes(toMinutes(state.content.meta.dayStart));
  state.playing = !state.playing;
  lastFrame = 0;
  if (state.playing) {
    if (state.sheet?.kind === 'scene') closeSheet();
    requestAnimationFrame(playLoop);
  }
  render();
}

function step(direction) {
  state.playing = false;
  const life = state.life ? lifeById(state.content, state.life) : null;
  if (life) {
    const scene = direction > 0 ? nextScene(life, state.minutes) : previousScene(life, state.minutes);
    if (scene) {
      state.minutes = scene.minutes;
      render();
      save();
      showScene(life.id, scene.index);
      return;
    }
    if (direction > 0) {
      setMinutes(toMinutes(state.content.meta.dayEnd));
      toast(`End of ${life.name}'s day`);
      return;
    }
  }
  setMinutes(Math.round((state.minutes + direction * 60) / 30) * 30);
}

// ---- The sheet: a scene, a place or a flow ----------------------------------

function openSheet(kind, id, body) {
  state.sheet = { kind, id };
  $('sheet-body').replaceChildren(...body.flat(Infinity).filter((n) => n !== null && n !== undefined && n !== false));
  const sheet = $('sheet');
  sheet.hidden = false;
  sheet.dataset.kind = kind;
  document.body.classList.add('has-sheet');
  requestAnimationFrame(() => focusMap(sheetPlace()));
}

/** The place the open sheet is about, so the map can keep it in view. */
function sheetPlace() {
  const sheet = state.sheet;
  if (!sheet) return null;
  if (sheet.kind === 'place') return sheet.id;
  if (sheet.kind === 'flow') return flowById(state.content, sheet.id).from;
  if (sheet.kind === 'scene') {
    const [lifeId, index] = sheet.id.split(':');
    return scenesOf(lifeById(state.content, lifeId))[Number(index)].place;
  }
  return null;
}

/** On a phone the sheet covers the lower map, so slide the map up until the place shows. */
function focusMap(placeId) {
  const wrap = $('map');
  const sheet = $('sheet');
  const narrow = window.matchMedia('(max-width: 899px)').matches;
  if (!placeId || !narrow || sheet.hidden) {
    wrap.style.transform = '';
    return;
  }
  const place = placeById(state.content, placeId);
  const svg = state.map.svg;
  const box = svg.getBoundingClientRect();
  const stage = wrap.parentElement.getBoundingClientRect();
  const scale = Math.min(box.width / 360, box.height / 640);
  const drawnTop = box.top + (box.height - 640 * scale) / 2;
  const current = Number(wrap.style.transform.match(/-?[\d.]+/)?.[0] ?? 0);
  const placeY = drawnTop - current + place.y * scale;
  const visibleBottom = Math.min(stage.bottom, sheet.getBoundingClientRect().top);
  const target = stage.top + 56 + (visibleBottom - stage.top - 56) / 2;
  const shift = Math.min(0, Math.max(-(stage.height * 0.6), target - placeY));
  wrap.style.transform = `translateY(${Math.round(shift)}px)`;
}

function closeSheet() {
  state.sheet = null;
  state.openObject = null;
  $('sheet').hidden = true;
  document.body.classList.remove('has-sheet');
  focusMap(null);
  if (state.money) state.map.highlightFlow(state.moneyFocus);
}

function sceneArt(life, scene) {
  return h('figure', { class: 'art' },
    h('button', {
      type: 'button',
      class: 'art-trigger',
      'aria-label': `Enlarge picture: ${scene.title}`,
      onclick: () => openLightbox(life, scene),
    },
    renderArtwork(life, scene),
    h('span', { class: 'art-expand', 'aria-hidden': 'true' }, '⤢')));
}

function objectButton(life, scene, object, i) {
  const open = state.openObject === i;
  return h('button', {
    type: 'button',
    class: `object${open ? ' is-open' : ''}`,
    'aria-expanded': open ? 'true' : 'false',
    onclick: () => {
      state.openObject = open ? null : i;
      showScene(life.id, scene.index, { quiet: true });
    },
  }, object.name);
}

function objectNote(object) {
  const flow = object.flow ? flowById(state.content, object.flow) : null;
  const linked = object.life ? lifeById(state.content, object.life) : null;
  return h('div', { class: 'object-note' },
    h('p', {}, tagMark(object.tag), ' ', object.note),
    sourceLine(object.src),
    h('div', { class: 'note-actions' },
      flow && h('button', { type: 'button', class: 'pill', onclick: () => showFlow(flow.id, { turnOn: true }) }, `See the ${state.content.flowTypes[flow.type].label.toLowerCase()} on the map`),
      linked && h('button', { type: 'button', class: 'pill', onclick: () => chooseLife(linked.id, { keepTime: true }) }, `Follow ${linked.name}`)));
}

function showScene(lifeId, index, { quiet = false } = {}) {
  const life = lifeById(state.content, lifeId);
  const scenes = scenesOf(life);
  const scene = scenes[index];
  if (!scene) return;
  if (state.shownScene !== `${lifeId}:${index}`) state.openObject = null;
  state.shownScene = `${lifeId}:${index}`;
  const place = placeById(state.content, scene.place);
  const open = state.openObject !== null ? scene.objects[state.openObject] : null;
  const parent = life.parent ? lifeById(state.content, life.parent) : null;
  openSheet('scene', `${lifeId}:${index}`, [
    h('div', { class: 'scene-header' },
      avatar(life, { size: 'sm' }),
      h('div', { class: 'scene-head-text' },
        h('p', { class: 'kicker', style: `--life:${life.color}` }, `${life.name}, ${clockLabel(scene.minutes)}`),
        h('p', { class: 'kicker-place' }, place.name))),
    h('h2', {}, scene.title),
    sceneArt(life, scene),
    h('p', { class: 'scene-text' }, tagMark(scene.tag), ' ', scene.text),
    sourceLine(scene.src),
    h('p', { class: 'objects-label' }, 'Look closer'),
    h('div', { class: 'objects' }, scene.objects.map((object, i) => objectButton(life, scene, object, i))),
    open && objectNote(open),
    h('div', { class: 'scene-nav' },
      h('button', { type: 'button', class: 'pill', disabled: index === 0 ? true : null, onclick: () => step(-1) }, '‹ Earlier'),
      h('span', { class: 'muted' }, `${index + 1} of ${scenes.length}`),
      h('button', { type: 'button', class: 'pill pill-strong', onclick: () => step(1) }, index === scenes.length - 1 ? 'End of day ›' : 'Next ›')),
    parent && h('p', { class: 'muted small' }, `Part of ${parent.name}'s day. `,
      h('button', { type: 'button', class: 'link', onclick: () => chooseLife(parent.id, { keepTime: true }) }, `Back to ${parent.name}`)),
  ]);
  $('sheet').scrollTop = quiet ? $('sheet').scrollTop : 0;
}

function scenesAtPlace(placeId) {
  const out = [];
  for (const life of orderedLives(state.content)) {
    for (const scene of scenesOf(life)) {
      if (scene.place === placeId) out.push({ life, scene });
    }
  }
  return out;
}

function showPlace(placeId) {
  const { content } = state;
  const place = placeById(content, placeId);
  const here = whoIsAt(content, placeId, state.minutes);
  const homeOf = content.lives.filter((life) => life.home === placeId);
  const flows = content.flows.filter((f) => f.from === placeId || f.to === placeId);
  const placeScenes = scenesAtPlace(placeId);
  openSheet('place', placeId, [
    h('p', { class: 'kicker' }, clockLabel(state.minutes)),
    h('h2', {}, place.name),
    h('p', {}, place.note),
    homeOf.length > 0 && h('p', { class: 'muted' }, 'Home of ', homeOf.map((l, i) => [i ? ' and ' : '', l.name]), '.'),
    placeScenes.length > 0 && h('div', { class: 'place-scenes' },
      h('p', { class: 'objects-label' }, 'Scenes here'),
      h('div', { class: 'scene-strip' }, placeScenes.map(({ life, scene }) => h('button', {
        type: 'button',
        class: 'scene-thumb',
        onclick: () => jumpToScene(life.id, scene.index),
      },
      h('span', { class: 'scene-thumb-art' }, renderArtwork(life, scene)),
      h('span', { class: 'scene-thumb-title' }, scene.title),
      h('span', { class: 'scene-thumb-meta' }, `${life.name}, ${clockLabel(scene.minutes)}`))))),
    here.length > 0 && h('div', { class: 'here' },
      h('p', { class: 'objects-label' }, 'Here now'),
      here.map((life) => h('button', { type: 'button', class: 'row', style: `--life:${life.color}`, onclick: () => chooseLife(life.id, { keepTime: true }) },
        avatar(life, { size: 'xs' }), h('span', {}, h('strong', {}, life.name), ` ${entryAt(life, state.minutes).doing.toLowerCase()}`)))),
    flows.length > 0 && h('div', {},
      h('p', { class: 'objects-label' }, 'Money in and out'),
      h('div', { class: 'objects' }, flows.map((flow) => h('button', { type: 'button', class: 'object', style: `--flow:${content.flowTypes[flow.type].color}`, onclick: () => showFlow(flow.id, { turnOn: true }) },
        h('span', { class: 'swatch' }), `${content.flowTypes[flow.type].label}: ${flow.from === placeId ? 'out' : 'in'}`)))),
  ]);
}

function showFlow(flowId, { turnOn = false } = {}) {
  const { content } = state;
  const flow = flowById(content, flowId);
  if (turnOn && !state.money) setMoney(true);
  state.map.highlightFlow(flow.id);
  const spec = content.flowTypes[flow.type];
  const from = placeById(content, flow.from);
  const to = placeById(content, flow.to);
  openSheet('flow', flowId, [
    h('p', { class: 'kicker', style: `--life:${spec.color}` }, h('span', { class: 'dot' }), spec.label),
    h('h2', {}, `${from.name} → ${to.name}`),
    h('p', {}, flow.line),
    h('p', { class: 'amount' }, tagMark(flow.tag), ' ', flow.amount),
    sourceLine(flow.src),
    h('div', { class: 'note-actions' },
      h('button', { type: 'button', class: 'pill', onclick: () => { state.moneyFocus = flow.type; closeSheet(); renderLegend(); } }, `All ${spec.label.toLowerCase()}`),
      h('button', { type: 'button', class: 'pill', onclick: () => { state.moneyFocus = null; closeSheet(); renderLegend(); } }, 'All money')),
  ]);
}

// ---- Money overlay ----------------------------------------------------------

function setMoney(on) {
  state.money = on;
  state.moneyFocus = null;
  state.map.setMoney(on);
  state.map.highlightFlow(null);
  $('nav-money').setAttribute('aria-pressed', on ? 'true' : 'false');
  document.body.classList.toggle('money-on', on);
  renderLegend();
  if (on) toast('Tap a line to see who pays whom');
}

function renderLegend() {
  const legend = $('legend');
  legend.hidden = !state.money;
  if (!state.money) return;
  const { flowTypes } = state.content;
  legend.replaceChildren(...Object.entries(flowTypes).map(([type, spec]) => h('button', {
    type: 'button',
    class: `legend-item${state.moneyFocus === type ? ' is-on' : ''}`,
    style: `--flow:${spec.color}`,
    'aria-pressed': state.moneyFocus === type ? 'true' : 'false',
    onclick: () => {
      state.moneyFocus = state.moneyFocus === type ? null : type;
      state.map.highlightFlow(state.moneyFocus);
      renderLegend();
    },
  }, h('span', { class: `swatch${spec.dashed ? ' dashed' : ''}` }), spec.label)));
  state.map.highlightFlow(state.moneyFocus);
}

// ---- Full panels: start, lives, gallery, compare, about ---------------------

function openPanel(kind, options = {}) {
  state.playing = false;
  render();
  const body = { start: startPanel, lives: livesPanel, gallery: galleryPanel, compare: comparePanel, about: aboutPanel }[kind](options);
  $('panel-body').replaceChildren(...body.flat(Infinity).filter((n) => n !== null && n !== undefined && n !== false));
  const panel = $('panel');
  panel.hidden = false;
  panel.dataset.kind = kind;
  panel.scrollTop = 0;
  $('panel-close').focus({ preventScroll: true });
}

function closePanel() {
  $('panel').hidden = true;
  save();
}

function lifeCard(life, { small = false, showSummary = false } = {}) {
  const scenes = scenesOf(life);
  return h('button', { type: 'button', class: `life-card${small ? ' small' : ''}${state.life === life.id ? ' is-current' : ''}`, style: `--life:${life.color}`, onclick: () => chooseLife(life.id) },
    avatar(life, { size: small ? 'sm' : 'lg' }),
    h('span', { class: 'life-text' },
      h('strong', {}, life.name), h('span', { class: 'muted' }, ` ${life.role}`),
      showSummary && life.summary && h('span', { class: 'life-summary' }, life.summary),
      !small && h('span', { class: 'life-income' }, life.income),
      h('span', { class: 'life-meta' }, `${scenes.length} scenes, from ${clockLabel(scenes[0].minutes)}`)));
}

function livesBlock({ showSummary = false } = {}) {
  const { content } = state;
  return content.lives.filter((l) => !l.parent).map((life) => {
    const linked = content.lives.filter((l) => l.parent === life.id);
    return h('div', { class: 'life-group' }, lifeCard(life, { showSummary }), linked.map((l) => lifeCard(l, { small: true, showSummary })));
  });
}

function startPanel() {
  const { meta } = state.content;
  return [
    meta.coverImage && h('figure', { class: 'cover-art' },
      h('img', { src: meta.coverImage, alt: 'Watercolour panorama of Wenbury parish in October 1811' })),
    h('p', { class: 'kicker' }, meta.date),
    h('h1', {}, meta.title),
    h('p', { class: 'lead' }, meta.subtitle),
    h('p', { class: 'muted' }, meta.dateNote),
    h('h3', {}, 'Choose a life'),
    ...livesBlock(),
    h('div', { class: 'note-actions' },
      h('button', { type: 'button', class: 'pill', onclick: () => { closePanel(); chooseLife(null); } }, 'Explore the parish map'),
      h('button', { type: 'button', class: 'pill', onclick: () => openPanel('gallery') }, 'Browse all scenes'),
      h('button', { type: 'button', class: 'pill', onclick: () => { closePanel(); setMoney(true); } }, 'Follow the money')),
  ];
}

function livesPanel() {
  return [h('h2', {}, 'Whose day?'), h('p', { class: 'muted' }, 'Each life is the same Thursday, seen in five scenes or fewer.'), ...livesBlock({ showSummary: true }),
    state.life && h('button', { type: 'button', class: 'pill', onclick: () => { closePanel(); chooseLife(null); } }, 'Stop following anyone')];
}

function galleryPanel({ lifeId = null } = {}) {
  const lives = orderedLives(state.content);
  const shown = lifeId ? lives.filter((l) => l.id === lifeId) : lives;
  return [
    h('h2', {}, 'Scenes of Wenbury'),
    h('p', { class: 'muted' }, 'Tap any picture to step straight into that hour on the parish map.'),
    h('div', { class: 'hours', role: 'group', 'aria-label': 'Filter by person' },
      h('button', { type: 'button', class: `hour${!lifeId ? ' is-on' : ''}`, 'aria-pressed': !lifeId ? 'true' : 'false', onclick: () => openPanel('gallery') }, 'All'),
      ...lives.map((l) => h('button', {
        type: 'button',
        class: `hour${lifeId === l.id ? ' is-on' : ''}`,
        'aria-pressed': lifeId === l.id ? 'true' : 'false',
        onclick: () => openPanel('gallery', { lifeId: l.id }),
      }, l.name))),
    ...shown.map((life) => h('section', { class: 'gallery-section' },
      h('div', { class: 'gallery-person' },
        avatar(life, { size: 'sm' }),
        h('div', {},
          h('strong', {}, life.name),
          h('span', { class: 'muted small' }, ` — ${life.role}`))),
      h('div', { class: 'gallery-grid' }, scenesOf(life).map((scene) => {
        const place = placeById(state.content, scene.place);
        return h('button', {
          type: 'button',
          class: 'gallery-card',
          onclick: () => jumpToScene(life.id, scene.index),
        },
        h('span', { class: 'gallery-art' }, renderArtwork(life, scene)),
        h('span', { class: 'gallery-caption' },
          h('strong', {}, scene.title),
          h('span', { class: 'muted small' }, `${clockLabel(scene.minutes)}, ${place.name}`)));
      })))),
  ];
}

function comparePanel({ minutes } = {}) {
  const { content } = state;
  const at = minutes ?? state.minutes;
  const hours = content.meta.compareHours.map(toMinutes);
  const rows = compareAt(content, at);
  return [
    h('h2', {}, `${clockLabel(at)} across the parish`),
    h('div', { class: 'hours', role: 'group', 'aria-label': 'Hour to compare' },
      hours.map((m) => h('button', { type: 'button', class: `hour${m === at ? ' is-on' : ''}`, 'aria-pressed': m === at ? 'true' : 'false', onclick: () => openPanel('compare', { minutes: m }) }, clockLabel(m).replace(':00', '')))),
    h('div', { class: 'compare' }, rows.map(({ life, entry, place, asleep }) => {
      const awake = hoursAwake(life, at);
      return h('button', { type: 'button', class: `compare-row${life.parent ? ' linked' : ''}${asleep ? ' asleep' : ''}`, style: `--life:${life.color}`, onclick: () => { state.minutes = at; closePanel(); chooseLife(life.id, { keepTime: true }); } },
        avatar(life, { size: 'sm' }),
        h('span', { class: 'compare-text' },
          h('strong', {}, life.name), h('span', { class: 'muted' }, ` ${life.role}`),
          h('span', { class: 'compare-doing' }, entry.doing),
          h('span', { class: 'compare-meta' }, asleep ? place.name : `${place.name}, up ${awake < 1 ? 'under an hour' : `${Math.floor(awake)} hour${Math.floor(awake) === 1 ? '' : 's'}`}`)));
    })),
    h('p', { class: 'muted small' }, tagMark('recon'), ' The hours are reconstructions built from the sources in About.'),
  ];
}

function aboutPanel() {
  const { content } = state;
  const { meta, about, tags, sources } = content;
  const prompts = imagePrompts(content);
  return [
    h('h2', {}, 'About this'),
    h('p', { class: 'lead' }, about.intro),
    h('p', {}, meta.place),
    h('h3', {}, 'What the marks mean'),
    h('ul', { class: 'marks' }, Object.entries(tags).map(([tag, spec]) => h('li', {}, tagMark(tag), ' ', spec.label))),
    h('h3', {}, 'What could not be checked'),
    h('ul', {}, about.notes.map((note) => h('li', {}, note))),
    h('h3', {}, 'Sources'),
    h('ol', { class: 'source-list' }, sources.map((s) => h('li', {},
      h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.title), h('span', { class: 'muted' }, `, ${s.author}${s.year ? `, ${s.year}` : ''}. `), s.note))),
    h('details', { class: 'prompts' },
      h('summary', {}, `Picture prompts (${prompts.length})`),
      h('p', { class: 'muted' }, 'Every picture shares one style sentence:'),
      h('p', { class: 'style-sentence' }, meta.styleSentence),
      h('button', { type: 'button', class: 'pill', onclick: () => copy(prompts.map((p) => `${p.id}: ${p.title}\n${p.prompt}`).join('\n\n')) }, 'Copy all prompts'),
      h('ul', { class: 'prompt-list' }, prompts.map((p) => h('li', {},
        h('strong', {}, p.title), ' ', h('button', { type: 'button', class: 'link', onclick: () => copy(p.prompt) }, 'Copy'))))),
    h('p', { class: 'muted small' }, `Version ${BUILD.startsWith('__') ? 'local' : BUILD.slice(0, 7)}. Austen's text is public domain; no imagery from any film or television adaptation is used.`),
  ];
}

// ---- Choosing a life or jumping to a scene ----------------------------------

function jumpToScene(lifeId, sceneIndex) {
  closePanel();
  const life = lifeById(state.content, lifeId);
  const scene = scenesOf(life)[sceneIndex];
  if (!scene) return;
  state.life = lifeId;
  state.playing = false;
  state.minutes = scene.minutes;
  render();
  save();
  showScene(lifeId, sceneIndex);
}

function chooseLife(lifeId, { keepTime = false } = {}) {
  closePanel();
  state.life = lifeId;
  state.playing = false;
  if (!lifeId) {
    closeSheet();
    render();
    save();
    return;
  }
  const life = lifeById(state.content, lifeId);
  const scenes = scenesOf(life);
  if (!keepTime) state.minutes = scenes[0].minutes;
  render();
  save();
  const scene = sceneAt(life, state.minutes);
  if (scene) showScene(life.id, scene.index);
  else {
    closeSheet();
    toast(`${life.name}'s first scene is at ${clockLabel(scenes[0].minutes)}. Press play or ›.`);
  }
}

// ---- Start ------------------------------------------------------------------

async function start() {
  const response = await fetch(CONTENT_URL, { cache: 'no-cache' });
  if (!response.ok) throw new Error(`Could not load ${CONTENT_URL}`);
  state.content = await response.json();
  const { content } = state;

  state.map = drawMap($('map'), content, {
    onPlace: (id) => showPlace(id),
    onFlow: (id) => showFlow(id),
    onLife: (id) => chooseLife(id, { keepTime: true }),
  });

  const measure = () => document.documentElement.style.setProperty('--clock-h', `${document.querySelector('.clock').offsetHeight}px`);
  measure();
  window.addEventListener('resize', () => { measure(); focusMap(sheetPlace()); });

  const slider = $('slider');
  slider.min = String(toMinutes(content.meta.dayStart));
  slider.max = String(toMinutes(content.meta.dayEnd));
  slider.addEventListener('input', () => {
    state.playing = false;
    setMinutes(Number(slider.value));
  });

  $('play').addEventListener('click', togglePlay);
  $('prev').addEventListener('click', () => step(-1));
  $('next').addEventListener('click', () => step(1));
  $('sheet-close').addEventListener('click', closeSheet);
  $('panel-close').addEventListener('click', closePanel);
  $('panel').addEventListener('click', (event) => { if (event.target === $('panel')) closePanel(); });
  $('lightbox-close').addEventListener('click', closeLightbox);
  $('lightbox').addEventListener('click', (event) => { if (event.target === $('lightbox')) closeLightbox(); });
  $('brand').addEventListener('click', () => openPanel('start'));
  $('nav-lives').addEventListener('click', () => openPanel('lives'));
  $('nav-gallery').addEventListener('click', () => openPanel('gallery'));
  $('nav-compare').addEventListener('click', () => openPanel('compare'));
  $('nav-about').addEventListener('click', () => openPanel('about'));
  $('nav-money').addEventListener('click', () => setMoney(!state.money));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!$('lightbox').hidden) closeLightbox();
      else if (!$('panel').hidden) closePanel();
      else if (state.sheet) closeSheet();
    }
    if (!$('lightbox').hidden || !$('panel').hidden || event.target.closest?.('input, textarea')) return;
    if (event.key === 'ArrowRight') step(1);
    if (event.key === 'ArrowLeft') step(-1);
  });

  const saved = load();
  state.minutes = toMinutes(content.meta.dayStart);
  if (saved.life && lifeById(content, saved.life)) state.life = saved.life;
  if (Number.isFinite(saved.minutes)) {
    state.minutes = Math.max(toMinutes(content.meta.dayStart), Math.min(toMinutes(content.meta.dayEnd), saved.minutes));
  }
  render();

  if (!saved.started) openPanel('start');
  else if (state.life) {
    const scene = sceneAt(lifeById(content, state.life), state.minutes);
    if (scene) showScene(state.life, scene.index);
  }
  if (orderedLives(content).length === 0) throw new Error('No lives in the content file');
}

start().catch((error) => {
  $('map').replaceChildren(h('p', { class: 'loading' }, `Something went wrong loading the parish: ${error.message}`));
  console.error(error);
});

if ('serviceWorker' in navigator && !BUILD.startsWith('__') && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
