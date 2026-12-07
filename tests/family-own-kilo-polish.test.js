import test from 'node:test';
import assert from 'node:assert/strict';
import { drawContinuousBands, familyFormTransition, kiloCine } from '../systems/evo-cine/family-own.js';

test('Kilo activo pinta el cielo con un gradiente vertical único y continuo', () => {
  const fills = [], stops = [];
  const ctx = {
    createLinearGradient(x0, y0, x1, y1) {
      assert.deepEqual([x0, y0, x1, y1], [0, 0, 0, 101.5]);
      return { addColorStop(at, color) { stops.push([at, color]); } };
    },
    set fillStyle(value) { this.style = value; },
    fillRect(...args) { fills.push(args); }
  };
  drawContinuousBands(ctx, 320, 101.5, ['#000000', '#808080', '#ffffff']);
  assert.deepEqual(stops.map(([at]) => at), [0, .5, 1]);
  assert.deepEqual(fills, [[0, 0, 320, 101.5]]);
});

test('Kilo fallback sin imágenes/gradientes interpola filas sin cortes entre paneles', () => {
  const rows = [];
  const ctx = { set fillStyle(color) { this.color = color; }, fillRect(x, y, w, h) { rows.push([y, this.color, h]); } };
  drawContinuousBands(ctx, 80, 5.5, ['#000000', '#ffffff']);
  assert.deepEqual(rows.map(([y]) => y), [0, 1, 2, 3, 4, 5]);
  assert.ok(rows.every(([, , height]) => height === 1));
  assert.ok(rows.every(([, color], i) => i === 0 || color !== rows[i - 1][1]), 'el color cambia progresivamente, sin una costura de panel');
});

test('Kilo revela la forma destino con crossfade continuo; reduced motion entrega una forma estable', () => {
  const start = familyFormTransition(0), middle = familyFormTransition(.5), end = familyFormTransition(1);
  assert.deepEqual(start, { oldAlpha: 1, newAlpha: 0, scale: .86 });
  assert.ok(middle.oldAlpha > 0 && middle.newAlpha > 0);
  assert.ok(middle.scale > .86 && middle.scale < 1);
  assert.deepEqual(end, { oldAlpha: 0, newAlpha: 1, scale: 1 });
  assert.deepEqual(familyFormTransition(.2, true), end);
  assert.equal(kiloCine.evoCinePhase(4.3), 'revelacion');
});
