import test from "node:test";
import assert from "node:assert/strict";
import { STITCH_TUNING as T, nextStitchV2, makeAnchor, threadSegments,
  tetherImpulses, echoDamage, sharedKnockback, segmentCrossed,
  pointInTriangle, yankImpulses, stitchHudModel, stitchTutorial }
  from "../systems/stitcho-costura.js";

const foe = (x, y, extra = {}) => ({ x, y, w: 40, h: 40, hp: 100, ...extra });

test("v2: potenciar exige 3 slots distintos, en cualquier orden", () => {
  for (const order of [[0,1,2],[2,0,1],[1,2,0]]) {
    let s = {}; order.forEach((slot, i) => { s = nextStitchV2(s, slot, i * 1000); });
    assert.equal(s.empowered, true, order.join("-"));
    assert.deepEqual(s.sequence, []);
  }
});

test("v2 anti-spam: J-K-J ya NO potencia (hoy sí); es nudo y no refresca ventana", () => {
  let s = nextStitchV2({}, 0, 0); s = nextStitchV2(s, 1, 500);
  const knot = nextStitchV2(s, 0, 900);
  assert.equal(knot.event, "knot"); assert.equal(knot.empowered, false);
  assert.deepEqual(knot.sequence, [0, 1]); assert.equal(knot.at, 500);
  // y la ventana caduca desde la última puntada real, no desde el nudo
  assert.equal(nextStitchV2(knot, 2, 500 + T.windowMs + 1).event, "expired-sew");
});

test("v2: repetir el último deshace; lockout de 3 s tras potenciar", () => {
  let s = nextStitchV2({}, 0, 0); s = nextStitchV2(s, 0, 400);
  assert.equal(s.event, "undo"); assert.equal(s.count, 0);
  s = nextStitchV2({}, 0, 0); s = nextStitchV2(s, 1, 400); s = nextStitchV2(s, 2, 800);
  assert.equal(s.empowered, true);
  assert.equal(nextStitchV2(s, 0, 1500).event, "lockout");
  assert.equal(nextStitchV2(s, 0, 800 + T.lockoutMs).event, "sew");
});

test("v2: forma bebé solo cose J; HUD anuncia la tercera puntada en forma 3", () => {
  assert.equal(nextStitchV2({}, 1, 0, [0]).event, "locked");
  const hud = stitchHudModel({}, 0, 0);
  assert.deepEqual(hud.pips.map((p) => p.state), ["missing", "locked", "locked"]);
  assert.match(hud.label, /forma 3/);
  const ready = stitchHudModel({ sequence: [0, 1], at: 0 }, 2, 1000);
  assert.equal(ready.ready, true); assert.match(ready.label, /falta L/);
  assert.ok(ready.remaining > 0.7 && ready.remaining < 0.9);
});

test("hilo: 2 anclas = 1 segmento; 3 = triángulo cerrado (parche)", () => {
  const a = [makeAnchor(0, 0, 0), makeAnchor(1, 200, 0)];
  assert.equal(threadSegments(a).length, 1);
  const b = [...a, makeAnchor(2, 100, 160)];
  const segs = threadSegments(b);
  assert.equal(segs.length, 3); assert.equal(segs[2].closing, true);
  assert.equal(pointInTriangle({ x: 100, y: 50 }, b.map((v) => ({ x: v.x, y: v.y }))), true);
  assert.equal(pointInTriangle({ x: 400, y: 400 }, b.map((v) => ({ x: v.x, y: v.y }))), false);
});

test("coser enemigos: el hilo tira solo estirado, con tope; el boss no se mueve", () => {
  const near = [makeAnchor(0, 0, 0, foe(0, 0)), makeAnchor(1, 0, 0, foe(100, 0))];
  assert.equal(tetherImpulses(near).length, 0); // 100px < reposo 190
  const far = [makeAnchor(0, 0, 0, foe(0, 0)), makeAnchor(1, 0, 0, foe(600, 0))];
  const imp = tetherImpulses(far);
  assert.equal(imp.length, 2);
  assert.ok(imp.every((i) => Math.abs(i.vx) <= T.tetherCap));
  assert.ok(imp[0].vx > 0 && imp[1].vx < 0); // se atraen
  const boss = [makeAnchor(0, 0, 0, foe(0, 0, { boss: true })), makeAnchor(1, 0, 0, foe(600, 0))];
  const bImp = tetherImpulses(boss);
  assert.equal(bImp.length, 1); assert.equal(bImp[0].enemy.boss, undefined);
});

test("eco y empuje compartido: acotados y sin recursión", () => {
  assert.equal(echoDamage(16), 3);
  assert.equal(echoDamage(500), T.echoCap);
  assert.equal(echoDamage(500, true), 0);
  assert.equal(sharedKnockback(12), T.sharedKxCap);
  assert.equal(sharedKnockback(-4), -1.4);
});

test("trampa de hilo: cruzar el segmento dispara; pasar al lado no", () => {
  const seg = { a: { x: 0, y: 100 }, b: { x: 300, y: 100 } };
  assert.equal(segmentCrossed({ x: 150, y: 60 }, { x: 150, y: 140 }, seg), true);
  assert.equal(segmentCrossed({ x: 400, y: 60 }, { x: 400, y: 140 }, seg), false);
  assert.equal(segmentCrossed({ x: 150, y: 60 }, { x: 150, y: 90 }, seg), false);
});

test("tirón al potenciar: hacia el centroide, tope 9, boss ancla sin moverse", () => {
  const anchors = [makeAnchor(0, 0, 0, foe(0, 0)), makeAnchor(1, 0, 0, foe(300, 0)),
    makeAnchor(2, 0, 0, foe(150, 200, { boss: true }))];
  const { impulses, centroid } = yankImpulses(anchors);
  assert.equal(impulses.length, 2);
  assert.ok(impulses.every((i) => Math.hypot(i.vx, i.vy + 2) <= T.yankCap + 0.001));
  assert.ok(centroid.x > 100 && centroid.x < 200);
  assert.equal(yankImpulses([makeAnchor(0, 0, 0, foe(0, 0))]).impulses.length, 0);
});

test("balance plasma: boost ≈x3 sin el 7º proyectil de hoy", () => {
  const total = (evo, emp) => T.plasmaBolts(evo, emp) * T.plasmaDmg(emp);
  assert.equal(total(0, false), 27); assert.equal(total(0, true), 80);
  assert.ok(total(0, true) / total(0, false) > 2.8 && total(0, true) / total(0, false) < 3.1);
  assert.equal(total(4, true), 96); // hoy: 7x16=112
});

test("tutorial: una etapa cada vez y se apaga al completar", () => {
  assert.equal(stitchTutorial({}).stage, 1);
  assert.equal(stitchTutorial({ anchored: true }).stage, 2);
  assert.equal(stitchTutorial({ anchored: true, tethered: true }).stage, 3);
  assert.equal(stitchTutorial({ anchored: true, tethered: true, empowered: true }).stage, 4);
  assert.equal(stitchTutorial({ anchored: true, tethered: true, empowered: true, tripwire: true }), null);
});
