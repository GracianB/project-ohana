import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const index = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');

test('ohana-822: arranque se auto-reintenta una vez ante mezcla de versiones', () => {
  assert.match(index, /ohana-boot-retry/);
  assert.match(index, /Date\.now\(\) - last > 60000/);
  assert.match(index, /Actualizando a la última versión de la isla/);
  // El botón manual limpia el guardián para poder reintentar siempre.
  assert.match(index, /sessionStorage\.removeItem\('ohana-boot-retry'\)/);
});

test('ohana-822: SW viejo no sirve módulos de otra versión desde su caché', () => {
  assert.match(sw, /requestedVersion[\s\S]*> Number\(VERSION/);
  assert.match(sw, /const VERSION = "ohana-822"/);
});

test('ohana-822: install del precache reintenta cada recurso una vez', () => {
  assert.match(sw, /One retry per asset/);
});
