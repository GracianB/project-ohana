import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createDragonRoom } from "../systems/dragon-room.js";
import { drawChasms } from "../worlds/terrain.js";
import { drawHazards } from "../systems/hazards.js";

const game = fs.readFileSync(new URL("../game.js", import.meta.url), "utf8");

// Ctx contador: registra estilos y gradientes creados.
function stubCtx() {
  const styles = [];
  let gradients = 0;
  const ctx = {
    canvas: { width: 1600, height: 1000 },
    save() {}, restore() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {},
    arc() {}, ellipse() {}, rect() {}, clip() {},
    fill() { styles.push(String(this.fillStyle)); },
    stroke() { styles.push(String(this.strokeStyle)); },
    fillRect() { styles.push(String(this.fillStyle)); },
    strokeRect() {}, fillText() {},
    createLinearGradient() {
      gradients++;
      return { addColorStop() {}, toString: () => "gradient" };
    },
    createRadialGradient() {
      gradients++;
      return { addColorStop() {}, toString: () => "gradient" };
    },
    get gradients() { return gradients; },
  };
  return { ctx, styles };
}
const grounds = [
  { x: 0, y: 1134, w: 1190, h: 126 },
  { x: 1290, y: 1134, w: 1050, h: 126 },
];

test("1 · capítulo Dragón nunca cae en living-realms: caldera única", () => {
  assert.match(game, /h!=="kilo"&&h!=="dragon"&&drawLivingRealm/);
  assert.match(game, /else if\(h==="dragon"\)drawDragonCalderaBackdrop/);
});

test("2 · sala personal declara hero dragon sin mutar el hub canónico", () => {
  const base = { id: "hub", name: "Claro", doors: { up: "x" }, plats: [[0, 0, 10, 10]] };
  const before = JSON.stringify(base);
  const room = createDragonRoom(base);
  assert.equal(room.hero, "dragon");
  assert.equal(room.dragonPersonal, true);
  assert.equal(room.composition, undefined, "sin composition: no activa landmarks de capítulo");
  assert.equal(JSON.stringify(base), before, "el hub compartido no se muta");
  assert.throws(() => createDragonRoom({ id: "w1-dragon" }), /canonical hub/);
});

test("3 · sala personal se ve sin trail y no secuestra el capítulo", () => {
  assert.match(game, /game\.dragonTrail\|\|\(game\.roomDef\?\.hero==='dragon'&&!game\.roomDef\?\.world1\)/);
  assert.match(game, /dragonPersonal\?'dragon'/);
  assert.match(game, /dragon:\{id:'ember-forge',groundTop:'#3a2320',ground:'#1d1216',edge:'#ff8a4a'/);
});

test("4 · abismo Dragón: lava con filo #ffd166 y cero línea cian; genérico conserva cian", () => {
  const lava = stubCtx();
  drawChasms(lava.ctx, grounds, { x: 0, y: 400 }, 40, { chapterHero: "dragon", id: "ember-forge" });
  assert.ok(!lava.styles.some((s) => s.includes("126,231,255")), "sin cian en la caldera");
  assert.ok(lava.styles.includes("#ffd166"), "filo de lava");
  assert.ok(lava.styles.includes("#ff5a1e"), "flujo de lava");
  assert.ok(lava.styles.includes("#2a0d0c"), "costra");
  const generic = stubCtx();
  drawChasms(generic.ctx, grounds, { x: 0, y: 400 }, 40, { id: "grove" });
  assert.ok(generic.styles.some((s) => s.includes("126,231,255")), "el cian sigue significando caída en otros mundos");
  assert.ok(!generic.styles.includes("#ffd166"));
});

test("5 · hazard lava pinta superficie; hazardXs evita duplicarla en el abismo", () => {
  const hz = stubCtx();
  globalThis.game = { roomId: "hub", roomDef: { hazards: [
    { id: "dragon-fall-0", x: 1190, y: 1100, w: 100, h: 360, type: "death", label: "MAGMA MORTAL", color: "#ff623a" },
  ] } };
  try {
    drawHazards(hz.ctx, "hub", { x: 0, y: 400 }, 40, false, 1600);
  } finally { delete globalThis.game; }
  assert.ok(hz.styles.includes("#ffd166"), "superficie de lava en el hazard");
  const both = stubCtx();
  drawChasms(both.ctx, grounds, { x: 0, y: 400 }, 40,
    { chapterHero: "dragon", hazardXs: [[1190, 100]] });
  assert.ok(!both.styles.includes("#ffd166"), "una sola superficie por hueco");
});

test("6 · segundo frame sin gradientes nuevos (caché por contexto)", () => {
  const { ctx } = stubCtx();
  drawChasms(ctx, grounds, { x: 0, y: 400 }, 40, { chapterHero: "dragon" });
  const afterFirst = ctx.gradients;
  assert.ok(afterFirst <= 1, "como mucho el degradado del pozo");
  drawChasms(ctx, grounds, { x: 0, y: 400 }, 41, { chapterHero: "dragon" });
  assert.equal(ctx.gradients, afterFirst, "frame 2: cero gradientes nuevos");
});
