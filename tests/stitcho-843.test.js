// ohana-843 · Stitcho oleada S: Costura v2 en juego (anti-spam 3 distintos,
// nudo, ventana 5 s, lockout), botones/hilo en mundo, HUD pips falta X y
// tutorial. El módulo puro tiene su suite (tests/stitcho-costura.test.js, 11).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { useAbility, updateAbilityFx, clearAbilityFx, stitchHit, hitEnemy } from "../systems/abilities.js";
import { combatCoach } from "../systems/combat-coach.js";

const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const foe = (x, y, extra = {}) => ({ x, y, w: 40, h: 40, hp: 500, max: 500, vx: 0, vy: 0, ...extra });
const mk = (evo = 2) => {
  const p = { id: "stitcho", x: 100, y: 100, w: 24, h: 24, facing: 1, evo,
    abilities: ["plasma", "rollo", "caos"], cds: {}, health: 90, maxHealth: 90,
    speed: 4.4, vx: 0, vy: 0, grounded: true, color: "#2f6bff" };
  const g = { player: p, enemies: [], projectiles: [], platforms: [], ghosts: [],
    t: 0, combo: 0, reduceMotion: true, nums: { add() {} }, fx: { emit() {} } };
  return { p, g };
};
const cast = (g, i, dt = 60) => { g.t += dt; g.player.cds = {}; return useAbility(g, i); };

test("843 anti-spam: J-K-J ya NO potencia (nudo); J-K-L sí y lockout 3 s", () => {
  const { p, g } = mk();
  cast(g, 0); cast(g, 1);
  assert.deepEqual(p._stitch.sequence, [0, 1]);
  cast(g, 0); // nudo: no suma, no deshace
  assert.deepEqual(p._stitch.sequence, [0, 1]);
  assert.equal(p._stitch.empowered, false);
  cast(g, 2); // tercera distinta: potenciada
  assert.equal(p._stitch.empowered, true);
  assert.equal(p._stitchCount, 3);
  cast(g, 0, 60); // aguja caliente: cose no, habilidad sí
  assert.equal(p._stitch.event, "lockout");
  assert.deepEqual(p._stitch.sequence, []);
  cast(g, 0, 200); // pasado el lockout (3 s = 180 ticks) vuelve a coser
  assert.equal(p._stitch.event, "sew");
  clearAbilityFx();
});

test("843 botones: cast crea botón, acierto lo migra al enemigo, undo lo retira", () => {
  const { p, g } = mk();
  const e = foe(300, 100); g.enemies = [e];
  cast(g, 0);
  assert.equal(p._stitchAnchors.length, 1);
  assert.equal(p._stitchAnchors[0].enemy, null);
  stitchHit(g, e, 9, { stitchSlot: 0, kx: 5 }); // bolt J acierta ≤90 ticks
  assert.equal(p._stitchAnchors[0].enemy, e);
  assert.equal(p._stitchTutorial.tethered, true);
  cast(g, 1);
  assert.equal(p._stitchAnchors.length, 2);
  cast(g, 1); // repetir el último deshace y retira su botón
  assert.deepEqual(p._stitch.sequence, [0]);
  assert.equal(p._stitchAnchors.length, 1);
  clearAbilityFx();
  assert.equal(p._stitchAnchors.length, 0); // cambio de sala/muerte limpia
});

test("843 eco: dos cosidos comparten daño una vez, acotado y no recursivo", () => {
  const { p, g } = mk();
  const a = foe(300, 100), b = foe(500, 100); g.enemies = [a, b];
  cast(g, 0); stitchHit(g, a, 9, { stitchSlot: 0 });
  cast(g, 1); stitchHit(g, b, 9, { stitchSlot: 1 });
  const hpB = b.hp;
  g.t += 40;
  hitEnemy(g, a, 50, { kx: 10, hitstop: 0 }); // eco 20% de 50 = 10 (tope)
  assert.equal(hpB - b.hp, 10);
  const hpA = a.hp;
  hitEnemy(g, a, 50, { kx: 10, hitstop: 0 }); // CD 30 ticks: sin segundo eco
  assert.equal(hpB - b.hp, 10);
  assert.ok(a.hp < hpA);
  clearAbilityFx();
});

test("843 tirón al potenciar: cosidos se juntan con choque y botones se cortan", () => {
  const { p, g } = mk();
  const a = foe(200, 100), b = foe(420, 100); g.enemies = [a, b];
  cast(g, 0); stitchHit(g, a, 9, { stitchSlot: 0 });
  cast(g, 1); stitchHit(g, b, 9, { stitchSlot: 1 });
  const hpA = a.hp, hpB = b.hp;
  cast(g, 2);
  assert.equal(p._stitch.empowered, true);
  assert.ok(a.vx > 0 && b.vx < 0, "tirón hacia el centroide");
  assert.ok(a.hp < hpA && b.hp < hpB, "choque 14 a ambos");
  assert.ok(a.stun >= 24 && b.stun >= 24);
  g.t += 13; updateAbilityFx(g); // corte a los 12 ticks
  assert.equal(p._stitchAnchors.length, 0);
  clearAbilityFx();
});

test("843 ventana 5 s: caduca y deshila botones; bebé solo cose J", () => {
  const { p, g } = mk();
  cast(g, 0);
  g.t += 320; updateAbilityFx(g); // >5 s sin coser
  assert.deepEqual(p._stitch.sequence, []);
  assert.equal(p._stitchAnchors.length, 0);
  const baby = mk(0);
  cast(baby.g, 0);
  assert.deepEqual(baby.p._stitch.sequence, [0]);
  assert.equal(useAbility(baby.g, 1), false); // K bloqueada en forma 1
  clearAbilityFx();
});

test("843 HUD/coach/ayuda: pips forma+letra, falta X, tutorial por etapas", () => {
  const game = src("game.js"), css = src("hud.css"), html = src("index.html");
  assert.match(game, /data-slot="0">●J<\/i><i data-slot="1">▲K<\/i><i data-slot="2">■L<\/i>/);
  assert.match(game, /stitchHudModel\(game\.player\._stitch/);
  assert.match(game, /"falta "\+hud\.missing\[0\]/);
  assert.match(css, /stitch-pip-sewn/);
  assert.match(css, /stitch-pip-locked/);
  assert.match(html, /distintos<\/em> en 5 s/);
  assert.match(html, /aguja queda caliente 3 s/);
  const { p, g } = mk();
  assert.match(combatCoach(g).title, /J COSE UN BOTÓN/);
  p._stitchTutorial = { anchored: true, tethered: true };
  assert.match(combatCoach(g).title, /J \+ K \+ L DISTINTOS/);
  p._stitchTutorial = { anchored: true, tethered: true, empowered: true, tripwire: true };
  p._stitch = { sequence: [0, 1], at: g.t * 16.7 };
  assert.match(combatCoach(g).title, /FALTA L/);
});

test("843 aislamiento: escala 826 y Kilo intactos, sin save de anclas", () => {
  const abilities = src("systems/abilities.js");
  assert.doesNotMatch(abilities, /nextStitch\(/); // v1 fuera del cableado
  assert.match(abilities, /nextStitchV2\(p\._stitch/);
  assert.doesNotMatch(src("systems/save.js"), /_stitchAnchors|_stitchPending/);
  assert.doesNotMatch(src("characters/visual-size.js"), /843/);
});
