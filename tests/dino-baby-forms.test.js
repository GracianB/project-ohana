// ohana-839 · Guardián bebé Dino: cresta crema, panza, valor y silueta f1.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  DINO_VALUE, DINO_BABY_CREST, DINO_FORM_SILHOUETTE, DINO_POSE_TIMING, DINO_PALETTE,
} from "../characters/art/dino.js";
import { FLOURISH_TIMING } from "../characters/rig.js";
import { DINO_DRAGON_HEIGHT, CANVAS_ANATOMY_HEIGHT } from "../characters/visual-size.js";

const lum = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const contrast = (a, b) => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const art = fs.readFileSync("characters/art/dino.js", "utf8");

test("bebé: cresta crema 3 brotes, central +8px, panza y doble contorno", () => {
  assert.equal(DINO_BABY_CREST.brotes, 3);
  assert.equal(DINO_BABY_CREST.centralExtraPx, 8);
  assert.equal(DINO_BABY_CREST.lenRatio[1], 1);
  assert.equal(DINO_VALUE.cream, "#fff3d2");
  assert.equal(DINO_PALETTE[0].spot, "#4c9a3e", "manchas f0 oscurecidas por valor");
  assert.match(art, /DINO_VALUE\.cream/, "brotes crema en drawHead");
  assert.match(art, /panza media luna SOBRE/, "panza sobre la cáscara, no tapada");
  assert.match(art, /function dinoRim/, "doble contorno crema+tinta");
  assert.ok((art.match(/dinoRim\(ctx/g) || []).length >= 2, "rim en cráneo y cáscara/panza");
  assert.match(art, /DINO_VALUE\.dorsalBand/, "banda dorsal oscura f0");
});

test("bebé: polos de valor separan del verde del capítulo (tinta/crema/banda)", () => {
  for (const bg of ["#b8ef6b", "#6fd38b"]) {
    assert.ok(contrast(DINO_VALUE.ink, bg) >= 3, `tinta vs ${bg}: ${contrast(DINO_VALUE.ink, bg).toFixed(2)}`);
    assert.ok(contrast(DINO_VALUE.cream, bg) >= 1.2, `crema vs ${bg}: polo claro, manda la tinta`);
  }
  assert.ok(contrast(DINO_VALUE.dorsalBand, "#b8ef6b") >= 2.5, "banda dorsal vs fondo claro");
  assert.ok(contrast(DINO_VALUE.spot, DINO_PALETTE[0].body) >= 1.8, "mancha vs cuerpo");
});

test("silueta: cada forma difiere de la anterior y f1 cierra el hueco dorsal", () => {
  assert.equal(DINO_FORM_SILHOUETTE.length, 5);
  for (let f = 1; f < 5; f++) {
    const prev = new Set(DINO_FORM_SILHOUETTE[f - 1]);
    assert.ok(DINO_FORM_SILHOUETTE[f].some((tok) => !prev.has(tok)), `F${f} aporta contorno nuevo`);
  }
  assert.ok(DINO_FORM_SILHOUETTE[1].includes("2-protuberancias-dorsales"));
  assert.ok(DINO_FORM_SILHOUETTE[3].includes("2-placas-residuales"));
  assert.match(art, /Hueco f1 cerrado: 2 protuberancias/);
  assert.match(art, /2 placas residuales/);
  assert.match(art, /2 botones de cresta/);
});

test("poses: flourish 60/66, idle 192f, todo gesto ≤72f (1,2 s)", () => {
  assert.deepEqual({ ...FLOURISH_TIMING.dino }, { need: 60, dur: 66 });
  assert.deepEqual({ ...FLOURISH_TIMING.stitcho }, { need: 70, dur: 110 }, "Stitcho intacto");
  assert.equal(DINO_POSE_TIMING.idleCycle, 192);
  assert.ok(DINO_POSE_TIMING.flourishDur <= 72 && DINO_POSE_TIMING.idleNeed <= 60);
  assert.match(art, /% DINO_POSE_TIMING\.idleCycle/, "idle ya no es 240f");
  assert.match(art, /Rest bebé: se sienta sobre la cáscara/);
  assert.match(art, /provocación: brotes erizados/);
});

test("escala: curva y anatomía intactas, excepción bbox declarada", () => {
  assert.deepEqual([...DINO_DRAGON_HEIGHT], [64, 82, 100, 120, 140]);
  assert.equal(CANVAS_ANATOMY_HEIGHT.dino[0], 124.6);
  assert.match(fs.readFileSync("characters/visual-size.js", "utf8"), /bbox f0 70-74 declarada/);
  assert.match(fs.readFileSync("tests/browser/character-size.mjs", "utf8"), /excepción declarada Dino f0/);
});
