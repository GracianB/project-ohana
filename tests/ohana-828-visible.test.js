import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { OPTICAL_SCALE } from "../characters/visual-size.js";
import { applyCinePose, computePose } from "../characters/rig.js";
import { createFamilyActor } from "../systems/family-actor.js";
import { buildWorld1Scene } from "../systems/world1-cine.js";

// cinema-kit llama a loadFonts() al importar y toca `document`: stub mínimo
// antes del import dinámico para poder probarlo en Node.
globalThis.document ??= {};
const { makeDummy, poseDummy } = await import("../systems/cinema-kit.js");

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");

// Regresión 826 (no duplicar): escala de Stitcho y ability-bar sin rebuild.
test("828 regresión 826: OPTICAL_SCALE.stitcho sigue siendo la curva de 826", () => {
  assert.deepEqual(OPTICAL_SCALE.stitcho, [1.22, 1.02, 1.18, 1.06, 1.08]);
});
test("828 regresión 826: las claves de la ability-bar coinciden sin _stitchCount", () => {
  const game = read("../game.js");
  const saved = game.match(/abilityBarKey = game\.player\.id[^;]+;/)[0];
  const next = game.match(/const nextAbilityBarKey = [^;]+;/)[0];
  assert.doesNotMatch(saved, /_stitchCount/);
  assert.doesNotMatch(next, /_stitchCount/);
  assert.match(game, /else \{ syncStitchHud\(\); syncMareaHud\(\); syncVigiliaHud\(\); syncOverloadHud\(\); syncDragonHud\(\); syncDinoHud\(\); syncSalHud\(\); syncPizzaHud\(\); syncCompasHud\(\); \}/); // ohana-842: +Compás espejo, sin rebuild
});

// b) Reloj vivo: cineClock = baseT + c.total, 0 con reduce-motion, y llega al actor.
test("828 b: game pasa cineClock vivo a drawWorld1Cine y al actor", () => {
  const game = read("../game.js"), cine = read("../systems/world1-cine.js");
  assert.match(game, /cineClock=\(game\.reduceMotion\|\|reduceMotion\)\?0:t\+\(game\.world1Cine\?\.total\|\|0\)/);
  assert.match(game, /drawWorld1Cine\(ctx,game,viewW,viewH,cineClock/);
  assert.match(cine, /clock:reduce\?0:t/);
  assert.match(game, /acting\?\.clock/);
});

// c) Cinemática derivada de la pose y mirada al interlocutor (local).
test("828 c: run/jump/idle derivan vx, vy y grounded", () => {
  const d = {};
  applyCinePose(d, { pose: "run", facing: -1, look: 1 });
  assert.equal(d.vx, -4.2); assert.equal(d.grounded, true);
  assert.equal(d._lookX, -1); // interlocutor a la derecha, cuerpo mirando a la izquierda
  applyCinePose(d, { pose: "jump", facing: 1 });
  assert.ok(d.vy < 0); assert.equal(d.grounded, false);
  applyCinePose(d, { pose: "idle", facing: 1 });
  assert.equal(d.vx, 0); assert.equal(d.vy, 0); assert.equal(d.grounded, true);
  assert.equal(d._lookX, 1); assert.equal("_lookY" in d, false);
});
test("828 c: computePose respeta _lookX/_lookY y sin ellos conserva el gameplay", () => {
  const base = { id: "kilo", evo: 0, vx: 0, vy: 0, grounded: true, rng: () => 0.5 };
  assert.equal(computePose({ ...base, _lookX: -1, _lookY: -0.15 }, 10).look.x, -1);
  assert.equal(computePose({ ...base, _lookX: -1, _lookY: -0.15 }, 10).look.y, -0.15);
  assert.equal(computePose({ ...base }, 10).look.x, 1);
});
test("828 c: poseDummy y el fallback family-actor también derivan cinemática", () => {
  const d = poseDummy(makeDummy("stitcho", 1, "#fff"), { pose: "run", facing: 1, look: -1 });
  assert.ok(d.vx > 0); assert.equal(d._lookX, -1);
  const a = createFamilyActor("stitcho", { form: 1, pose: "run", facing: 1, look: -1 });
  assert.ok(a.vx > 0); assert.equal(a._lookX, -1);
  const idle = createFamilyActor("kilo", { form: 0, pose: "idle" });
  assert.equal(idle.vx, 0); assert.equal(idle._lookX, 1); // llamantes actuales intactos
});

// e) Pausa: scroll siempre, 100dvh y media de altura para landscape.
test("828 e: el panel de pausa scrollea siempre y tiene media de altura", () => {
  const hud = read("../hud.css");
  const panel = hud.match(/#pause-overlay \.panel\.slim \{([^}]+)\}/)[1];
  assert.match(panel, /overflow-y:\s*auto/);
  assert.match(panel, /100dvh/);
  assert.doesNotMatch(panel, /overflow:\s*hidden/);
  assert.match(hud, /@media\(max-height:500px\)/);
});

// f) Sin IDs duplicados en la plantilla del Atlas.
test("828 f: cada id de diálogo del Atlas aparece una sola vez", () => {
  const atlas = read("../systems/hoku-atlas.js");
  for (const id of ["atlas-observatory-dialog", "observatory-title",
    "atlas-observatory-content", "atlas-battle-lab-dialog",
    "battle-lab-title", "atlas-battle-lab-content"])
    assert.equal(atlas.split(`id="${id}"`).length - 1, 1, id);
});

// g) Doce héroes / diez sellos donde aplica.
test("828 g: index habla de doce héroes y la cine de diez sellos", () => {
  const html = read("../index.html");
  assert.doesNotMatch(html, /diez personajes|Diez héroes/);
  assert.match(html, /doce héroes/);
  assert.equal(buildWorld1Scene("intro")[0].title, "Diez sellos, una canción");
  assert.equal(buildWorld1Scene("bossDefeat")[1].title, "Diez luces, diez sellos");
});

// Bump: una sola versión en index y sw (ohana-842 desde la oleada S+ de Cuerno).
test("828 bump: index.html y sw.js comparten versión", () => {
  const html = read("../index.html"), sw = read("../sw.js");
  assert.match(sw, /const VERSION = "ohana-842"/);
  assert.doesNotMatch(html, /ohana-830/);
  assert.ok((html.match(/ohana-842/g) || []).length >= 37);
});
