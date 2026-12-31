import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const engine = read('experiments/mirai-renacer/codigo/mirai_reborn.js');
const shell = read('experiments/mirai-renacer/index.html');

test('MIRAI Aurora shell is standalone and loads only experiment assets', () => {
  assert.match(shell, /codigo\/mirai_reborn\.css/);
  assert.match(shell, /codigo\/mirai_reborn\.js/);
  assert.doesNotMatch(shell, /game\.js|systems\/|characters\//);
});

test('MIRAI Aurora uses only its dedicated save key', () => {
  assert.match(engine, /const SAVE_KEY='mirai_reborn_rpg_1'/);
  const storage = [...engine.matchAll(/localStorage\.(?:getItem|setItem|removeItem)\(([^,)]*)/g)];
  assert.ok(storage.length > 0);
  for (const [, arg] of storage) assert.equal(arg.trim(), 'SAVE_KEY');
});

test('main campaign does not import or link the experiment', () => {
  for (const file of ['index.html', 'game.js', 'sw.js']) {
    assert.doesNotMatch(read(file), /mirai-renacer|mirai_reborn/, file);
  }
});

test('experiment files exist and stay out of the offline core', () => {
  for (const file of [
    'experiments/mirai-renacer/index.html',
    'experiments/mirai-renacer/codigo/mirai_reborn.js',
    'experiments/mirai-renacer/codigo/mirai_reborn.css',
  ]) assert.ok(existsSync(new URL('../' + file, import.meta.url)), file);
  // Not precached: the service worker runtime-caches it after first visit,
  // so the <5 MiB offline core is untouched.
  assert.doesNotMatch(read('sw.js'), /experiments\//);
});
