import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  clockLabel, compareAt, entryAt, hoursAwake, imagePrompts, lifeById, lightAt, nextScene,
  orderedLives, previousScene, sceneAt, toMinutes,
} from '../src/engine.js';

const content = JSON.parse(readFileSync(new URL('../content/regency-1811.json', import.meta.url), 'utf8'));
const farmer = lifeById(content, 'farmer');

test('times read and print the way people say them', () => {
  assert.equal(toMinutes('07:30'), 450);
  assert.equal(clockLabel(450), '7:30 am');
  assert.equal(clockLabel(12 * 60), '12:00 pm');
  assert.equal(clockLabel(18 * 60 + 30), '6:30 pm');
  assert.equal(clockLabel(0), '12:00 am');
  assert.throws(() => toMinutes('7.30'));
});

test('light follows an October day', () => {
  assert.equal(lightAt(toMinutes('05:00')), 'night');
  assert.equal(lightAt(toMinutes('07:00')), 'dawn');
  assert.equal(lightAt(toMinutes('12:00')), 'day');
  assert.equal(lightAt(toMinutes('18:00')), 'dusk');
  assert.equal(lightAt(toMinutes('21:00')), 'night');
});

test('a life is where its last started entry says', () => {
  assert.equal(entryAt(farmer, toMinutes('04:30')).doing, 'Asleep');
  assert.equal(entryAt(farmer, toMinutes('13:30')).place, 'inn');
  assert.equal(entryAt(farmer, toMinutes('15:29')).place, 'inn');
  assert.equal(entryAt(farmer, toMinutes('15:30')).place, 'park');
});

test('scenes step forward and back in order', () => {
  assert.equal(sceneAt(farmer, toMinutes('05:00')), null);
  assert.equal(sceneAt(farmer, toMinutes('08:00')).title, 'Ploughing the stubble');
  assert.equal(nextScene(farmer, toMinutes('07:00')).title, 'Threshing in the barn');
  assert.equal(previousScene(farmer, toMinutes('07:00')).title, 'The yard before light');
  assert.equal(nextScene(farmer, toMinutes('15:30')), null);
});

test('the comparison puts each linked life after its own', () => {
  assert.deepEqual(orderedLives(content).map((l) => l.id), ['farmer', 'labourer', 'gentleman', 'landowner', 'housemaid', 'clergyman']);
  const rows = compareAt(content, toMinutes('07:00'));
  const by = Object.fromEntries(rows.map((r) => [r.life.id, r]));
  assert.equal(by.gentleman.asleep, true);
  assert.equal(by.landowner.asleep, true);
  assert.equal(by.farmer.asleep, false);
  assert.ok(hoursAwake(farmer, toMinutes('07:00')) > 1.5);
  assert.equal(hoursAwake(lifeById(content, 'gentleman'), toMinutes('07:00')), 0);
});

test('one picture prompt per scene and per life, each ending in the style sentence', () => {
  const prompts = imagePrompts(content);
  const scenes = content.lives.reduce((n, l) => n + l.timeline.filter((e) => e.scene).length, 0);
  assert.equal(prompts.length, scenes + content.lives.length);
  for (const p of prompts) assert.ok(p.prompt.endsWith(content.meta.styleSentence), p.id);
  assert.equal(new Set(prompts.map((p) => p.id)).size, prompts.length);
});
