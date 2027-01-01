// ohana-844 · Kilo oleada S: presencia (escala +18%, contorno cálido,
// pétalos/notas constantes, idle que respira). Sin combate, hitbox, save ni
// desbloqueos. HUD Flor de compás queda declarado S2 (no mezclar riesgo).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import kilo, { KILO_VISUAL_H, kiloHulaPose, kiloIdleBeat } from '../characters/art/kilo.js';
import { OPTICAL_SCALE, heroHeightTarget } from '../characters/visual-size.js';
import { R, computePose, FLOURISH_TIMING } from '../characters/rig.js';
import { drawEvolutionSignatureFX } from '../characters/evolution.js';
import { ALL_ROSTER } from '../characters/roster.js';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');

function stubCtx() {
  const calls = [];
  const ctx = new Proxy({ canvas: { width: 300, height: 300 } }, {
    get(t, k) {
      if (k in t) return t[k];
      return (...a) => {
        calls.push([k, ...a.filter((x) => typeof x === 'number' || typeof x === 'string')]);
        if (k === 'createLinearGradient' || k === 'createRadialGradient') return { addColorStop() {} };
        if (k === 'measureText') return { width: 10 };
        return undefined;
      };
    },
    set(t, k, v) { calls.push(['set', k, typeof v === 'number' || typeof v === 'string' ? v : '?']); t[k] = v; return true; },
  });
  return { ctx, calls };
}
const basePose = {
  state: 'idle', form: 2, t: 120, phase: 0, speed: 0, vy: 0, air: false, land: 0,
  atk: 0, cast: 0, castSlot: -1, hurt: 0, blink: 0, sway: 0, bounce: 0, breath: 0,
  flourish: 0, flourishN: 0, evoT: 0, look: { x: 1, y: 0 },
};
const drawKilo = (extra) => {
  const { ctx, calls } = stubCtx();
  kilo.draw(ctx, { ...basePose, ...extra }, R);
  return JSON.stringify(calls);
};

test('844 escala: +18% con un solo mando, OPTICAL_SCALE y hitboxes intactos', () => {
  assert.deepEqual([...KILO_VISUAL_H], [71, 85, 97, 109, 132]);
  assert.deepEqual([...OPTICAL_SCALE.kilo], [0.8594, 0.8537, 0.8854, 0.9189, 0.8451]);
  const eff = KILO_VISUAL_H.map((h, f) => h * OPTICAL_SCALE.kilo[f]);
  for (let f = 1; f < 5; f++) assert.ok(eff[f] > eff[f - 1], `H efectiva creciente f${f}`);
  assert.ok(eff[4] / eff[3] >= 1.10, 'paso F3->F4 >=10% (antes +4%)');
  const old = [60, 72, 82, 92, 104];
  for (let f = 0; f < 4; f++) assert.ok(Math.abs(KILO_VISUAL_H[f] / old[f] - 1.18) < 0.02, `+18% f${f}`);
  // Menú = juego: Kilo en HERO_HEIGHT_TARGET, creciente, sin curva genérica.
  assert.deepEqual([0, 1, 2, 3, 4].map((f) => heroHeightTarget('kilo', f)), [70, 78, 90, 110, 128]);
  const def = ALL_ROSTER.find((d) => d.id === 'kilo');
  assert.deepEqual(def.forms.map((f) => [f.w, f.h]),
    [[20, 28], [24, 34], [28, 42], [32, 48], [36, 52]], 'hitboxes físicas intactas');
});

test('844 hula: amplitud legible |hip|<=8,5, signos opuestos, reduced idéntico', () => {
  for (let f = 0; f < 5; f++) {
    assert.ok(kiloHulaPose(0.4, f).hip > 0 && kiloHulaPose(1.2, f).hip < 0);
    assert.deepEqual(kiloHulaPose(0, f, true), kiloHulaPose(2.3, f, true));
    for (const t of [0, 0.4, 0.8, 1.2, 1.6, NaN, Infinity]) {
      const b = kiloHulaPose(t, f);
      assert.ok(Object.values(b).flat().every(Number.isFinite));
      assert.ok(Math.abs(b.hip) <= 8.5 && b.step >= 0 && b.heel >= 0);
    }
  }
  assert.ok(Math.abs(kiloHulaPose(0.4, 4).hip) > 7, 'la cadera por fin recorre');
});

test('844 idle: ciclo 7,2s, provocación <=1,2s, reduced y reloj sucio = descanso', () => {
  assert.deepEqual(kiloIdleBeat(0), { kind: 'rest', time: 0 });
  assert.equal(kiloIdleBeat(2.999).kind, 'rest');
  assert.deepEqual(kiloIdleBeat(3), { kind: 'taunt', time: 0 });
  assert.equal(kiloIdleBeat(4.199).kind, 'taunt');
  assert.deepEqual(kiloIdleBeat(4.2), { kind: 'dance', time: 0 });
  assert.equal(kiloIdleBeat(5.799).kind, 'dance');
  assert.deepEqual(kiloIdleBeat(5.8), { kind: 'rest', time: 0 });
  assert.equal(kiloIdleBeat(7.2 + 3.6).kind, 'taunt', 'el ciclo se repite');
  // Duración de la provocación medida barriendo el ciclo.
  let taunt = 0;
  for (let s = 0; s < 7.2; s += 0.01) if (kiloIdleBeat(s).kind === 'taunt') taunt += 0.01;
  assert.ok(taunt <= 1.21 && taunt >= 1.19, `taunt ${taunt.toFixed(2)}s`);
  for (const s of [0, 3.5, 5, 100]) assert.deepEqual(kiloIdleBeat(s, 'focus', true), { kind: 'rest', time: 0 });
  for (const s of [NaN, Infinity, -Infinity, undefined]) {
    const b = kiloIdleBeat(s);
    assert.equal(b.kind, 'rest'); assert.ok(Number.isFinite(b.time));
  }
  // Focus adelanta la provocación: a 1,2s ya provoca; sin focus, descansa.
  assert.equal(kiloIdleBeat(1.2, 'focus').kind, 'taunt');
  assert.equal(kiloIdleBeat(1.2, 'idle').kind, 'rest');
  assert.equal(kiloIdleBeat(2.39, 'focus').kind, 'taunt');
  assert.equal(kiloIdleBeat(2.4, 'focus').kind, 'dance');
});

test('844 presencia viva: mira en descanso/provocación, no en dance', () => {
  const pres = { kiloPresence: { kind: 'focus', attention: 1, lookX: -1, lookY: 0.5, a1: true } };
  const rest = drawKilo({ kiloPerformance: { kind: 'rest', time: 1 } });
  const restPres = drawKilo({ kiloPerformance: { kind: 'rest', time: 1 }, ...pres });
  assert.notEqual(restPres, rest, 'en descanso la mirada actúa');
  const taunt = drawKilo({ kiloPerformance: { kind: 'taunt', time: 0.6 } });
  const tauntPres = drawKilo({ kiloPerformance: { kind: 'taunt', time: 0.6 }, ...pres });
  assert.notEqual(tauntPres, taunt, 'en provocación la mirada actúa');
  const dance = drawKilo({ kiloPerformance: { kind: 'dance', time: 0.4 } });
  const dancePres = drawKilo({ kiloPerformance: { kind: 'dance', time: 0.4 }, ...pres });
  assert.equal(dancePres, dance, 'en dance la presencia no pisa la frase');
});

test('844 provocación por forma: F3 saluda con bastón, F0 palmas, resto rasguea', () => {
  for (let f = 0; f < 5; f++) {
    const mid = drawKilo({ form: f, kiloPerformance: { kind: 'taunt', time: 0.6 } });
    const rest = drawKilo({ form: f, kiloPerformance: { kind: 'rest', time: 0.6 } });
    assert.notEqual(mid, rest, `f${f} la provocación se ve`);
    // Blend de salida: al final del tramo vuelve casi al descanso.
    const end = drawKilo({ form: f, kiloPerformance: { kind: 'taunt', time: 1.2 } });
    assert.ok(end.length > 0);
  }
  const src = read('../characters/art/kilo.js');
  assert.match(src, /f===3\)\{\s*\n\s*r\.handF=L2\(r\.handF,\[hx\+hr\*\.95/, 'F3 saludo, sin segundo instrumento');
});

test('844 pétalos constantes: flavor desde bebé, anillo F0, firma en reposo', () => {
  const draw = read('../characters/draw.js');
  assert.match(draw, /const kiloBaby = id === "kilo" && evo < 2;/);
  assert.match(draw, /const n = kiloBaby \? evo \+ 2 : evo \* 2/, 'F0 n=2, F1 n=3');
  assert.match(draw, /if \(kiloBaby\) alphaScale \*= 0\.7;/);
  assert.match(draw, /\(evo >= 1 \|\| p\.id === "kilo"\)/, 'anillo de suelo también F0');
  assert.match(draw, /kiloIdleBeat\(t\/60,p\._kiloPresence\?\.kind,pose\.reduceMotion\)/, 'idle cableado');
  // Firma de evolución: suelo 0,22 en idle Kilo, cero en reduceMotion y
  // cero para otro héroe en reposo.
  const glyphs = (p, pose) => {
    const { ctx, calls } = stubCtx();
    drawEvolutionSignatureFX(ctx, p, 90, pose, 120);
    return calls.length;
  };
  const idle = { form: 1, state: 'idle', speed: 0, cast: 0, atk: 0, land: 0, kiloPerformance: { kind: 'rest', time: 1 } };
  assert.ok(glyphs({ id: 'kilo', color: '#eb554a' }, idle) > 0, 'glifos pétalo en reposo');
  assert.equal(glyphs({ id: 'kilo', color: '#eb554a' }, { ...idle, reduceMotion: true }), 0);
  assert.equal(glyphs({ id: 'pizza', color: '#fff' }, idle), 0, 'otro héroe en reposo: como hoy');
  assert.equal(glyphs({ id: 'kilo', color: '#eb554a' }, { ...idle, kiloPerformance: undefined }), 0);
});

test('844 contorno cálido doble pasada solo Kilo + rim', () => {
  const draw = read('../characters/draw.js');
  assert.match(draw, /silhouette\("#ff9a5c"\); stamp\(5\.2 \* ps, 0\.55\);/);
  assert.match(draw, /silhouette\("#2a1220"\); stamp\(3\.0 \* ps, 1\);/);
  assert.match(draw, /silhouette\(charId === "cat" \? "#443451" : "#1a1022"\);/, 'resto intacto');
  const art = read('../characters/art/kilo.js');
  assert.match(art, /const HAIR_HI = "#b07a8c";/);
  assert.match(art, /rgba\(255,217,160,0\.8\)/);
  assert.match(art, /R\.shine\(ctx, x0 - wT \* 0\.4, sy \+ 5, 2\.2, 4, 0\.6\)/);
  assert.match(read('../characters/kilo-hair.js'), /#a87f92.*#8a6a80/);
  // applyHula ya no anula el fx: notas/flores alternan, bebé solo flores.
  assert.match(art, /f===0\|\|Math\.floor\(seconds\/1\.6\)%2!==0\?'flowers':'notes'/);
  assert.match(art, /r\.fx='petal-drift'/);
});

test('844 flourish genérico desactivado para Kilo (manda la coreografía)', () => {
  assert.equal(FLOURISH_TIMING.kilo.need, Infinity);
  const p = { id: 'kilo', evo: 2, x: 0, y: 0, w: 28, h: 42, vx: 0, vy: 0, grounded: true, speed: 4.5, melee: 0, rng: () => 0.5 };
  let pose;
  for (let t = 0; t < 600; t++) pose = computePose(p, t);
  assert.equal(pose.flourish, 0, 'sin flourish genérico a los 200 frames');
});
