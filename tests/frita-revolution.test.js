// ohana-840 · Guardián Frita oleada S+M: velocidad visible 4 capas, Punto de
// sal solo-movimiento con HUD salero, chispas de aceite fuera del salt
// compartido, poses ≤1,2 s y paleta dorada/navy.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { FRITA_FORMS, FRITA_LINES, FRITA_FLOURISH, fritaFormIdentity, fritaLine,
  fritaPoseBoost, fritaSpeedLayers, nextSal, salEmpowers, salHud, corrodeShield,
  oilSpark, OIL_COLORS, fritaMoment } from "../characters/frita-revolution.js";
import { FLOURISH_TIMING } from "../characters/rig.js";
import { ROSTER } from "../characters/roster.js";

const read = (f) => fs.readFileSync(f, "utf8");

test("cinco formas con identidad y clamp", () => {
  assert.equal(FRITA_FORMS.length, 5);
  assert.equal(fritaFormIdentity(99).name, "Frita Centella");
  assert.equal(fritaFormIdentity(-3).name, "Palito");
  assert.equal(new Set(FRITA_FORMS.map((f) => f.silhouette)).size, 5);
  assert.equal(fritaLine("sal", 0), fritaLine("sal", 3));
  assert.ok(FRITA_LINES.boss.some((l) => l.includes("Eco")));
  assert.ok(FRITA_LINES.provoke.includes("Ven, que te frío."));
});

test("pose boost: velocidad inclina y alarga; derrape aplasta; reduceMotion neutro", () => {
  const slow = fritaPoseBoost({ state: "run", speedK: 0.2 });
  const fast = fritaPoseBoost({ state: "run", speedK: 1 });
  assert.ok(fast.lean > slow.lean && fast.squashX > slow.squashX && fast.squashY < slow.squashY);
  assert.equal(fast.ghost, true); assert.equal(slow.ghost, false);
  const slide = fritaPoseBoost({ state: "slide", speedK: 1 });
  assert.equal(slide.squashY, 0.62); assert.equal(slide.squashX, 1.35);
  assert.equal(fritaPoseBoost({ state: "run", speedK: 1, reduceMotion: true }).lean, 0);
  assert.equal(fritaPoseBoost({ flourishN: 4 }).rest, true);
  assert.equal(fritaPoseBoost({ flourishN: 5 }).provoke, true);
});

test("velocidad visible: 4 capas ∝|vx|, pools 6/90, apagado <0,25 s", () => {
  const layers = fritaSpeedLayers(1);
  assert.deepEqual(layers.map((l) => l.kind), ["lean", "ghosts", "streaks", "oil"]);
  assert.equal(layers[1].pool, 6); assert.equal(layers[3].pool, 90);
  assert.ok(fritaSpeedLayers(0.8)[0].intensity > fritaSpeedLayers(0.4)[0].intensity);
  assert.equal(fritaSpeedLayers(0.4)[1].intensity, 0); // fantasmas solo rápido o al punto
  assert.ok(fritaSpeedLayers(0.4, { sal: true })[1].intensity > 0);
  assert.equal(fritaSpeedLayers(1, { fadeAgeMs: 250 })[0].intensity, 0);
  assert.ok(fritaSpeedLayers(1, { fadeAgeMs: 125 })[0].intensity > 0);
  for (const l of fritaSpeedLayers(1, { reduceMotion: true })) assert.equal(l.intensity, 0);
});

test("Punto de sal: solo movimiento carga (tabla exacta)", () => {
  assert.equal(nextSal({}, { kind: "slideHit" }, 0).charge, 12);
  assert.equal(nextSal({}, { kind: "jHit" }, 0).charge, 0); // impacto J no carga
  assert.equal(nextSal({}, { kind: "poolTick", enemies: 3 }, 0).charge, 0); // charco K no carga
  assert.equal(nextSal({}, { kind: "slideHit", enemies: 9 }, 0).charge, 36); // tope 3
  assert.equal(nextSal({}, { kind: "geyser" }, 0).charge, 15);
  assert.equal(nextSal({}, { kind: "airCorrect" }, 0).charge, 8);
  assert.equal(nextSal({}, { kind: "pizca" }, 0).charge, 10);
  assert.equal(nextSal({}, { kind: "run", px: 900, speedK: 1 }, 0).charge, 10);
  assert.equal(nextSal({}, { kind: "run", px: 900, speedK: 0.4 }, 0).charge, 0);
});

test("Punto de sal: decaimiento, daño, activación y gracia", () => {
  let s = nextSal({ charge: 50, lastGain: 0 }, { kind: "tick", dtMs: 1000 }, 3000);
  assert.equal(s.charge, 50);
  s = nextSal({ charge: 50, lastGain: 0 }, { kind: "tick", dtMs: 1000 }, 5000);
  assert.equal(s.charge, 47); // −3/s
  s = nextSal({ charge: 50, lastGain: 0 }, { kind: "tick", dtMs: 1000, still: true }, 5000);
  assert.equal(s.charge, 44); // −6/s quieta
  assert.equal(nextSal({ charge: 50 }, { kind: "hurt" }, 0).charge, 25);
  s = nextSal({ charge: 95 }, { kind: "pizca" }, 1000);
  assert.equal(s.active, true); assert.equal(s.justActivated, true); assert.equal(s.until, 6000);
  assert.equal(nextSal(s, { kind: "hurt" }, 2000).until, 5000); // acorta, no cancela
  s = nextSal(s, { kind: "tick" }, 6000);
  assert.equal(s.active, false); assert.equal(s.charge, 0); assert.equal(s.graceUntil, 8000);
  assert.equal(nextSal(s, { kind: "geyser" }, 7000).charge, 0); // gracia: no recarga
});

test("potenciación una vez por slot y ventana; HUD salero 34/67/100 e histéresis", () => {
  let s = nextSal({ charge: 100 }, { kind: "tick" }, 0);
  let r = salEmpowers(s, "J"); assert.equal(r.empowered, true); s = r.state;
  assert.equal(salEmpowers(s, "J").empowered, false);
  assert.equal(salEmpowers(s, "K").empowered, true);
  assert.equal(salEmpowers({ active: false }, "J").empowered, false);
  assert.equal(salHud({ charge: 33 }, 0).pizcas, 0);
  assert.equal(salHud({ charge: 34 }, 0).pizcas, 1);
  assert.equal(salHud({ charge: 67 }, 0).pizcas, 2);
  assert.equal(salHud({ charge: 100, active: true, until: 5000 }, 0).pizcas, 3);
  assert.equal(salHud({ charge: 80 }, 0).label, "CASI AL PUNTO…");
  assert.equal(salHud({ charge: 75 }, 0, true).near, true); // histéresis
  assert.equal(salHud({ charge: 75 }, 0, false).near, false);
  assert.equal(salHud({ charge: 71 }, 0, true).near, false);
});

test("corrosión: 2 pilas rompen 4 s, tope por lanzamiento, inmunidad al reformarse", () => {
  const e = { campaignRole: "shield" };
  assert.equal(corrodeShield(e, 0, 1).stacks, 1);
  const broken = corrodeShield(e, 100, 1);
  assert.equal(broken.broken, true); assert.equal(e._guardBreak, 240); // 4 s en frames
  e._guardBreak = 0; // reformado a los 4 s
  assert.equal(corrodeShield(e, 4500, 2).stacks, 0); // inmunidad 2 s
  assert.equal(corrodeShield(e, 7000, 3).stacks, 1);
  const e2 = { campaignRole: "shield" };
  corrodeShield(e2, 0, 1); corrodeShield(e2, 10, 1);
  assert.equal(e2._guardBreak, 240);
  assert.equal(corrodeShield({ campaignRole: "runner" }, 0, 1).stacks, 0);
});

test("chispas de aceite deterministas, flotan, sin verde ni volcánico", () => {
  assert.deepEqual(oilSpark(3, 10, { x: 5, y: 50 }, 0.5), oilSpark(3, 10, { x: 5, y: 50 }, 0.5));
  assert.ok(oilSpark(3, 20, { x: 0, y: 50 }).y < 50);
  assert.equal(oilSpark(3, 10).kind, "oil");
  for (const c of Object.values(OIL_COLORS)) assert.ok(!["#379236", "#ff6a1a"].includes(c));
  const m = fritaMoment("boss", 4, 2);
  assert.equal(m.identity.name, "Frita Centella"); assert.ok(m.line.length > 0);
});

test("poses ≤1,2 s: flourish 66/72 y ciclo de 6 con siesta y provocación", () => {
  assert.deepEqual({ ...FRITA_FLOURISH }, { need: 66, dur: 72 });
  assert.equal(FLOURISH_TIMING.frita.need, 66);
  assert.ok(FLOURISH_TIMING.frita.dur <= 72);
  const art = read("characters/art/frita.js");
  assert.match(art, /flourishN \|\| 0\) % 6/);
  assert.match(art, /siesta en el cartón/);
  assert.match(art, /ven, que te frío/);
});

test("paleta dorada/navy y aceite fuera del salt compartido (Pizza lo conserva)", () => {
  const frita = ROSTER.find((c) => c.id === "frita");
  assert.equal(frita.color, "#ffcf3a");
  for (const f of frita.forms) assert.ok(!["#d42020", "#e82020"].includes(f.color), f.name);
  const draw = read("characters/draw.js");
  assert.match(draw, /frita:\s+\{ kind: "oil"/);
  assert.match(draw, /pizza:\s+\{ kind: "salt"/);
  assert.match(draw, /fritaSpeedLayers/);
  const mod = read("characters/frita-revolution.js");
  assert.doesNotMatch(mod, /shadowBlur|Math\.random/);
});

test("integración: HUD salero espejo, carga solo-movimiento y potenciados", () => {
  const game = read("game.js"), abilities = read("systems/abilities.js"), passives = read("systems/passives.js");
  assert.match(game, /sal-slot/);
  assert.match(game, /function syncSalHud\(\)/);
  assert.match(game, /p\.id==='frita'&&p\._sal\?\.active\?1\.18:1/);
  assert.match(abilities, /export function gainSal/);
  assert.match(abilities, /salEmpowers\(p\._sal/);
  assert.match(passives, /kind: "run"/);
  assert.match(passives, /kind: "slideHit"/);
  assert.doesNotMatch(abilities, /gainSal\([^)]*jHit/);
});
