import test from "node:test";
import assert from "node:assert/strict";
import {
  DRAGON_FORM_SPEC, DRAGON_PALETTE, DRAGON_HALO,
  DRAGON_BABY_IDLE_F, dragonBabyIdle, DRAGON_POSE_F, dragonPoseEnvelope,
} from "../characters/art/dragon.js";
import { heroHeightTarget, CANVAS_ANATOMY_HEIGHT } from "../characters/visual-size.js";

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

test("spec bebé: ala firma 46, masa repartida y ratios monótonos en 5 formas", () => {
  const [f0] = DRAGON_FORM_SPEC;
  assert.equal(f0.wing, 46);
  assert.ok(f0.r * 2 < f0.bh * 1.5, "la cabeza ya no es el cuerpo");
  assert.ok(f0.neck > 0, "cuello corto: panza y garganta crema conectan");
  for (const key of ["wing", "neck", "tail"]) {
    const ratios = DRAGON_FORM_SPEC.map((f) => f[key] / f.bh);
    for (let i = 1; i < 5; i++) assert.ok(ratios[i] > ratios[i - 1], `${key}/bh crece F${i}`);
  }
  const horn = DRAGON_FORM_SPEC.map((f) => f.horn / f.r);
  for (let i = 1; i < 5; i++) assert.ok(horn[i] > horn[i - 1], `horn/r crece F${i}`);
  const head = DRAGON_FORM_SPEC.map((f) => f.r / f.bh);
  for (let i = 1; i < 5; i++) assert.ok(head[i] < head[i - 1], `crece el dragón, no la cabeza F${i}`);
});

test("suelo de luminancia f0-f3: la masa nunca se apaga", () => {
  for (let f = 0; f < 4; f++) {
    assert.ok(lum(DRAGON_PALETTE[f].body) >= 0.12, `body F${f} ${DRAGON_PALETTE[f].body}`);
    assert.ok(lum(DRAGON_PALETTE[f].mem) >= 0.03, `mem F${f} ${DRAGON_PALETTE[f].mem}`);
  }
  for (let f = 1; f < 4; f++) {
    const drop = 1 - lum(DRAGON_PALETTE[f].body) / lum(DRAGON_PALETTE[f - 1].body);
    assert.ok(drop <= 0.3, `sin precipicio F${f - 1}->F${f}: ${(drop * 100).toFixed(0)}%`);
  }
  assert.equal(DRAGON_PALETTE[0].belly, "#fff0d6", "panza crema faro");
  assert.equal(DRAGON_PALETTE[4].body, "#fff0dc", "perla f4 intacta");
});

test("doble contorno crema+INK >=3,5 contra cualquier fondo", () => {
  for (const bg of ["#ffffff", "#f3d9e8", "#8a7f96", "#241733", "#1a1026", "#000000"]) {
    const best = Math.max(contrast(DRAGON_HALO, bg), contrast("#241733", bg));
    assert.ok(best >= 3.5, `${bg}: ${best.toFixed(2)}`);
  }
});

test("idle bebé 96f: parpadeo garantizado, ala viva, reduced estático", () => {
  assert.equal(DRAGON_BABY_IDLE_F, 96);
  for (const start of [0, 96, 192]) {
    let peak = 0;
    for (let t = start; t < start + 96; t++) peak = Math.max(peak, dragonBabyIdle(t).blink);
    assert.ok(peak > 0.9, `parpadeo en ciclo ${start}`);
  }
  const wings = Array.from({ length: 48 }, (_, t) => dragonBabyIdle(t).wing);
  assert.ok(Math.max(...wings) - Math.min(...wings) >= 0.2, "recorrido de ala visible");
  assert.ok(Math.abs(dragonBabyIdle(0).wing + 0.18) < 0.15, "ala levantada, no plegada");
  const reduced = [0, 30, 60].map((t) => dragonBabyIdle(t, true));
  assert.deepEqual(reduced[0], reduced[1]);
  assert.deepEqual(reduced[1], reduced[2]);
  assert.ok(dragonBabyIdle(9).smoke > 0, "puff de humo en el ciclo");
});

test("poses rest/taunt <=1,2 s con envolvente pura", () => {
  assert.ok(DRAGON_POSE_F.taunt <= 72 && DRAGON_POSE_F.restEnter <= 36);
  const t0 = dragonPoseEnvelope("taunt", 0), t1 = dragonPoseEnvelope("taunt", 1);
  const peak = dragonPoseEnvelope("taunt", 0.5);
  assert.equal(t0.wOpen, 0); assert.ok(Math.abs(t1.wOpen) < 1e-9, "ida y vuelta neutra");
  assert.ok(peak.wOpen > 0.3 && peak.jaw > 0.4, "pico: alas abiertas y mandíbula");
  const rest = dragonPoseEnvelope("rest", 1);
  assert.ok(rest.wOpen < 0 && rest.bob > 3, "rest se acurruca y pliega");
});

test("escala: target 84, s en [0,90,0,94], eje ~72px, curva monótona", () => {
  const targets = [0, 1, 2, 3, 4].map((f) => heroHeightTarget("dragon", f));
  assert.deepEqual(targets, [84, 107, 130, 156, 182]);
  const s = targets[0] / CANVAS_ANATOMY_HEIGHT.dragon[0];
  assert.ok(s >= 0.9 && s <= 0.94, `s=${s.toFixed(3)}`);
  const axis = 78.6 * s; // hipY 15,5 + cuello 44,25 + coronilla 18,9 (unidades de arte)
  assert.ok(axis >= 70 && axis <= 74, `eje ${axis.toFixed(1)}px`);
});
