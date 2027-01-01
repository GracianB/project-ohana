import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createSaveStore } from '../systems/save.js';

// Anti-borrado: ninguna ruta «new» borra sin confirmación (title.js) y todo
// borrado/sobrescritura destructiva rota antes a ohana.bak (save.js).

function memory() {
  const data = new Map();
  return {
    data,
    get length() { return data.size; },
    key: i => [...data.keys()][i] ?? null,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, String(value)),
    removeItem: key => data.delete(key)
  };
}
const game = (id, xp) => ({ roomId: 'w1-' + id, world1Seals: ['kilo'], player: { id, xp, evo: 1, health: 100 } });
const NOW = () => new Date(2026, 11, 31, 19, 55, 0); // local: 20261231-195500

test('clear rota el guardado a ohana.bak y restoreBackup lo recupera (swap)', () => {
  const storage = memory(), store = createSaveStore(storage);
  assert.equal(store.write(game('kilo', 120)), true);
  assert.equal(store.clear(), true);
  assert.equal(store.readRaw(), null);
  assert.equal(JSON.parse(storage.data.get('ohana.bak')).xp, 120);
  assert.equal(store.write(game('dino', 5)), true); // partida nueva encima
  assert.equal(store.restoreBackup(), true);
  assert.equal(store.read('kilo').xp, 120);
  assert.equal(JSON.parse(storage.data.get('ohana.bak')).id, 'dino'); // swap, nada se pierde
});

test('sin backup no hay borrado: clear aborta si ohana.bak no se puede escribir', () => {
  const storage = memory(), store = createSaveStore(storage);
  store.write(game('kilo', 120));
  const quota = { ...storage, setItem: (key, value) => {
    if (key === 'ohana.bak') throw Error('quota');
    storage.setItem(key, value);
  } };
  assert.equal(createSaveStore(quota).clear(), false);
  assert.equal(store.read('kilo').xp, 120); // intacta
});

test('write del mismo héroe no toca ohana.bak; cambiar de héroe sí rota antes', () => {
  const storage = memory(), store = createSaveStore(storage);
  store.write(game('kilo', 10));
  store.write(game('kilo', 20)); // checkpoint normal
  assert.equal(storage.data.has('ohana.bak'), false);
  store.write(game('dino', 1)); // sobrescritura destructiva
  assert.equal(JSON.parse(storage.data.get('ohana.bak')).xp, 20);
  assert.equal(store.read('dino').xp, 1);
});

test('write de otro héroe aborta si el backup falla', () => {
  const storage = memory(), store = createSaveStore(storage);
  store.write(game('kilo', 120));
  const quota = { ...storage, setItem: (key, value) => {
    if (key === 'ohana.bak') throw Error('quota');
    storage.setItem(key, value);
  } };
  assert.equal(createSaveStore(quota).write(game('dino', 1)), false);
  assert.equal(store.read('kilo').xp, 120);
});

test('JSON corrupto va a cuarentena ohana.corrupt-<fecha> sin borrar el original', () => {
  const storage = memory();
  storage.setItem('ohana', '{broken');
  storage.setItem('ohana.tmp', JSON.stringify({ v: 3, id: 'kilo', xp: 80, revision: 2 }));
  const store = createSaveStore(storage, { now: NOW });
  assert.equal(store.read('kilo').xp, 80); // el staging válido sigue ganando
  assert.equal(storage.data.get('ohana.corrupt-20261231-195500'), '{broken');
  assert.equal(storage.data.get('ohana'), '{broken'); // original intacto hasta sobrescribir/borrar
  store.readRaw(); store.readRaw();
  assert.equal([...storage.data.keys()].filter(k => k.startsWith('ohana.corrupt-')).length, 1); // dedupe
});

test('cuarentena: forma inválida también, y se conservan como máximo 3', () => {
  const storage = memory();
  let tick = 0;
  const store = createSaveStore(storage, { now: () => new Date(2026, 11, 31, 19, 55, tick++) });
  for (const bad of ['{a', '{"v":999,"id":"kilo"}', '[1,2]', '{b', '{c']) {
    storage.setItem('ohana', bad);
    assert.equal(store.readRaw(), null);
  }
  const keys = [...storage.data.keys()].filter(k => k.startsWith('ohana.corrupt-')).sort();
  assert.equal(keys.length, 3);
  assert.equal(storage.data.get(keys.at(-1)), '{c'); // la más nueva sobrevive
});

test('summary expone héroe/sala/sellos para la confirmación', () => {
  const storage = memory(), store = createSaveStore(storage);
  assert.equal(store.summary(), null);
  store.write(game('kilo', 120));
  assert.deepEqual(store.summary(), {
    id: 'kilo', roomId: 'w1-kilo', evo: 1, xp: 120, score: 0, seals: ['kilo'], revision: 1
  });
});

test('guardián: title.js confirma antes de clear y Continuar es el defecto seguro', () => {
  const title = fs.readFileSync(new URL('../systems/title.js', import.meta.url), 'utf8');
  const atlas = fs.readFileSync(new URL('../systems/hoku-atlas.js', import.meta.url), 'utf8');
  // La puerta de confirmación precede al único clear() del menú.
  assert.ok(title.indexOf('confirmNewGame(source, save)') < title.indexOf('saveStore.clear()'));
  assert.match(title, /data-confirm="continue">Continuar tu historia/);
  assert.match(title, /canContinue \? continueBtn/); // foco por defecto en Continuar
  assert.match(title, /cont\.classList\.replace\("ghost", "primary"\)/);
  assert.match(atlas, /nueva partida/); // el paso final del Atlas avisa
});
