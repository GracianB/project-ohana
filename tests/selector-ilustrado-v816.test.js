import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';

const atlas = readFileSync(new URL('../systems/hoku-atlas.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('rescate #499: arte ilustrado sin peticiones a WebP ausentes', () => {
  // The three startup WebP are not in the repo yet (binary upload pending).
  // Referencing them anyway logs 404 resource errors and turns the browser
  // audit red, so runtime must not request them until the files exist.
  for (const asset of ['hoku-harbor.webp', 'hoku-showroom.webp', 'lantern-island.webp']) {
    assert.ok(!atlas.includes(`assets/startup/${asset}`), asset);
    assert.ok(!index.includes(`assets/startup/${asset}`), asset);
  }
});

test('rescate #499: perfil de héroe, aria-pressed y acento por tarjeta', () => {
  assert.ok(atlas.includes('id="atlas-hero-profile"'));
  assert.ok(atlas.includes("setAttribute('aria-pressed'"));
  assert.ok(atlas.includes('--hero-card-accent'));
  assert.ok(atlas.includes('id="atlas-stage-form"'));
});
