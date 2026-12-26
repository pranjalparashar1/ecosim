// The content file is the whole piece, so these tests hold it to the handover's rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scenesOf, toMinutes } from '../src/engine.js';

const content = JSON.parse(readFileSync(new URL('../content/regency-1811.json', import.meta.url), 'utf8'));
const placeIds = new Set(content.places.map((p) => p.id));
const sourceIds = new Set(content.sources.map((s) => s.id));
const flowIds = new Set(content.flows.map((f) => f.id));
const lifeIds = new Set(content.lives.map((l) => l.id));
const tags = new Set(Object.keys(content.tags));

function* marked() {
  for (const life of content.lives) {
    for (const scene of scenesOf(life)) {
      yield { where: `${life.id}: ${scene.title}`, item: scene };
      for (const object of scene.objects) yield { where: `${life.id}: ${scene.title} / ${object.name}`, item: object };
    }
  }
  for (const flow of content.flows) yield { where: `flow ${flow.id}`, item: flow };
}

test('four main lives, each with five scenes', () => {
  const main = content.lives.filter((l) => !l.parent);
  assert.deepEqual(main.map((l) => l.id), ['farmer', 'gentleman', 'landowner', 'clergyman']);
  for (const life of main) assert.equal(scenesOf(life).length, 5, life.id);
});

test('linked lives belong to a main life and have at least three scenes', () => {
  for (const life of content.lives.filter((l) => l.parent)) {
    assert.ok(lifeIds.has(life.parent), life.id);
    assert.ok(scenesOf(life).length >= 3, life.id);
  }
});

test('every timeline is in order, inside the day, and starts at the start of the day', () => {
  const start = toMinutes(content.meta.dayStart);
  const end = toMinutes(content.meta.dayEnd);
  for (const life of content.lives) {
    const times = life.timeline.map((e) => toMinutes(e.t));
    assert.equal(times[0], start, `${life.id} starts at ${life.timeline[0].t}`);
    for (let i = 1; i < times.length; i++) assert.ok(times[i] > times[i - 1], `${life.id} out of order at ${life.timeline[i].t}`);
    assert.ok(times.at(-1) <= end, life.id);
  }
});

test('every place, life and flow named anywhere exists', () => {
  for (const life of content.lives) {
    assert.ok(placeIds.has(life.home), `${life.id} home`);
    for (const entry of life.timeline) assert.ok(placeIds.has(entry.place), `${life.id} ${entry.t} ${entry.place}`);
  }
  for (const { where, item } of marked()) {
    if (item.flow) assert.ok(flowIds.has(item.flow), `${where} names flow ${item.flow}`);
    if (item.life) assert.ok(lifeIds.has(item.life), `${where} names life ${item.life}`);
  }
  for (const flow of content.flows) {
    assert.ok(placeIds.has(flow.from), flow.id);
    assert.ok(placeIds.has(flow.to), flow.id);
    assert.ok(content.flowTypes[flow.type], flow.id);
  }
});

test('the money overlay covers every flow the handover asks for', () => {
  const types = new Set(content.flows.map((f) => f.type));
  for (const type of ['rent', 'tithe', 'poor', 'tax', 'living', 'wages']) assert.ok(types.has(type), type);
});

test('everything shown is marked, and anything marked as sourced names a real source', () => {
  for (const { where, item } of marked()) {
    assert.ok(tags.has(item.tag), `${where} has no known tag`);
    for (const id of item.src ?? []) assert.ok(sourceIds.has(id), `${where} names unknown source ${id}`);
    if (['fact', 'approx', 'austen'].includes(item.tag)) assert.ok(item.src?.length, `${where} is marked ${item.tag} but names no source`);
  }
});

test('approximate money is said to be approximate', () => {
  for (const flow of content.flows) {
    if (/£|shilling|guinea/.test(flow.amount) && flow.tag !== 'approx' && flow.tag !== 'fact') {
      assert.fail(`flow ${flow.id} gives an amount but is marked ${flow.tag}`);
    }
  }
});

test('every source is used, and has a link and a note on its reliability', () => {
  const used = new Set();
  for (const { item } of marked()) for (const id of item.src ?? []) used.add(id);
  for (const source of content.sources) {
    assert.ok(used.has(source.id), `${source.id} is never cited`);
    assert.match(source.url, /^https:\/\//, source.id);
    assert.ok(source.note.length > 20, `${source.id} needs a note`);
  }
});

test('scene text stays short, as the handover asks (one or two lines)', () => {
  for (const life of content.lives) {
    for (const scene of scenesOf(life)) {
      const sentences = scene.text.split(/(?<=[.!?'])\s+(?=[A-Z'])/).length;
      assert.ok(sentences <= 2, `${life.id}: "${scene.title}" has ${sentences} sentences`);
      assert.ok(scene.text.length <= 190, `${life.id}: "${scene.title}" is ${scene.text.length} characters`);
      assert.ok(scene.objects.length >= 1 && scene.objects.length <= 4, `${life.id}: "${scene.title}" objects`);
      assert.ok(scene.prompt.length > 40, `${life.id}: "${scene.title}" needs an image prompt`);
    }
  }
});

test('Austen quotations stay short', () => {
  for (const { where, item } of marked()) {
    const text = item.note ?? item.text ?? '';
    for (const [, quote] of text.matchAll(/'([^']{12,})'/g)) {
      assert.ok(quote.split(/\s+/).length <= 25, `${where} quotes ${quote.split(/\s+/).length} words`);
    }
  }
});

test('nothing in the piece refers to a film or television adaptation', () => {
  const text = JSON.stringify(content.lives) + JSON.stringify(content.flows);
  assert.doesNotMatch(text, /2005|Keira|Macfadyen|Firth|BBC/i);
});

test('the compare hours fall inside the day', () => {
  for (const hour of content.meta.compareHours) {
    const m = toMinutes(hour);
    assert.ok(m >= toMinutes(content.meta.dayStart) && m <= toMinutes(content.meta.dayEnd), hour);
  }
});
