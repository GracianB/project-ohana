// ohana-842 · Cuerno oleada S+: audio desmudo en Sol, galope 4 tiempos,
// Compás del Alba (herraduras/coronas) y Eclipse. Guardianes de integración;
// los módulos puros tienen sus suites (audio 20 + compás 25 + galope 19).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SFX_NAMES } from "../engine/audio.js";
import { useAbility, compasState, tickCompas, hurtCompas } from "../systems/abilities.js";
import { createCompasState } from "../systems/cuerno-compas.js";
import { markAt } from "../characters/signature.js";
import { abilityDef } from "../systems/ability-catalog.js";
import { getCuernoKit, cuernoDamage, trailTickDamage } from "../systems/cuerno-kit.js";

const src = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const mkGame = (evo = 2) => {
  const p = { id: "cuerno", x: 100, y: 100, w: 22, h: 26, facing: 1, evo,
    abilities: ["gleam", "gallop", "rainbow"], cds: {}, health: 100, maxHealth: 100,
    speed: 7, vx: 0, grounded: true, color: "#fff6c8" };
  const g = { player: p, enemies: [], t: 0, cuernoFx: {}, combo: 0, reduceMotion: true,
    nums: { add() {} }, fx: { emit() {} } };
  return { p, g };
};

test("842 audio: kit desmudo registrado en BANK (gleam/gallop/rainbow/hoof/eclipse)", () => {
  for (const n of ["gleam", "gallop", "rainbow", "hoof", "eclipseIn", "eclipseOut"])
    assert.ok(SFX_NAMES.includes(n), n + " sigue mudo");
  const audio = src("engine/audio.js");
  assert.match(audio, /\.\.\.CUERNO_BANK/);
  assert.match(audio, /prrrf: false/, "prrrf no duplicado con rainbowPuff");
  assert.match(audio, /export function cuernoHoof/);
  assert.match(audio, /export function cuernoMotif/);
});

test("842 balance: H 19→26 en galope (TTK 9/6), avisos 7/10/24, cd K único 1400", () => {
  assert.equal(markAt("cuerno", 0).dmg, 19);
  assert.equal(markAt("cuerno", 4).dmg, 32);
  assert.equal(Math.round(19 * 1.35), 26);
  assert.deepEqual([getCuernoKit().J.warn, getCuernoKit().K.warn, getCuernoKit().L.warn], [7, 10, 24]);
  assert.equal(getCuernoKit().K.cd, 84);
  assert.equal(abilityDef("gallop", "cuerno").cd, 1400);
  assert.equal(cuernoDamage("J", { evo: 0 }), 22);
  assert.equal(cuernoDamage("L", { evo: 0 }), 30);
  assert.equal(trailTickDamage({ evo: 0 }), 6); // L/5
  assert.equal(trailTickDamage({ evo: 0 }, true), 9); // K+ ×1,5
});

test("842 compás: J→K→L marca tiempos, L+ potenciado y gana corona", () => {
  const { p, g } = mkGame(2);
  for (const i of [0, 1]) { g.t += 120; assert.equal(useAbility(g, i), true); }
  assert.deepEqual([...compasState(p).beats], [0, 1]);
  g.t += 120; assert.equal(useAbility(g, 2), true);
  const st = compasState(p);
  assert.deepEqual([...st.beats], []);
  assert.equal(st.crowns, 1);
  const actL = p._cuernoKit.acts.find((a) => a.key === "L");
  assert.equal(actL.params.empowered, true);
  assert.equal(actL.params.radiusMultiplier, 1.3);
  assert.equal(actL.params.sleepStars, 3);
});

test("842 compás: repetir no marca ni castiga; cast fallido no compromete tiempo", () => {
  const { p, g } = mkGame(2);
  g.t += 120; assert.equal(useAbility(g, 0), true);
  p._cuernoKit.acts = []; p._cuernoKit.cd.J = 0; // frames pasan: acto J termina
  g.t += 120; assert.equal(useAbility(g, 0), true); // J otra vez: repetido
  assert.deepEqual([...compasState(p).beats], [0]);
  // K con cd interno ocupado: castCuerno falla y el tiempo no se compromete
  g.t += 120; assert.equal(useAbility(g, 1), true);
  p.cds = {}; g.t += 30; // catalog libre, kit K aún en cd/acto
  assert.equal(useAbility(g, 1), false);
  assert.deepEqual([...compasState(p).beats], [0, 1]);
});

test("842 eclipse: 3 coronas + L lo dispara, L bloqueada dentro, anillo en contacto", () => {
  const { p, g } = mkGame(4);
  const foe = { x: 130, y: 100, w: 24, h: 24, hp: 999 };
  g.enemies = [foe];
  p._compas = { ...createCompasState(), crowns: 3 };
  g.t += 120; assert.equal(useAbility(g, 2), true);
  assert.ok(compasState(p).eclipseStartedAt != null, "eclipse arrancó");
  assert.equal(p._cuernoKit?.acts.some((a) => a.key === "L") ?? false, false, "no es Estampida");
  // contacto (600 ms): anillo daña
  g.t += 40; tickCompas(g, p);
  assert.equal(g._cuernoEclipsePhase, "contact");
  assert.ok(foe.hp < 999, "anillo de contacto golpeó");
  // totalidad: L bloqueada sin cobrar cd nuevo
  g.t += 80; tickCompas(g, p);
  assert.equal(g._cuernoTotality, true);
  p.cds = {}; const cdBefore = p.cds.rainbow;
  assert.equal(useAbility(g, 2), false);
  assert.equal(p.cds.rainbow, cdBefore);
  // fin del evento: coronas a 0
  g.t += 200; tickCompas(g, p);
  assert.equal(compasState(p).crowns, 0);
  assert.equal(compasState(p).eclipseStartedAt, null);
});

test("842 eclipse: golpe >15% HP en anticipación cancela perdiendo 1 corona", () => {
  const { p, g } = mkGame(4);
  p._compas = { ...createCompasState(), crowns: 3 };
  g.t += 120; assert.equal(useAbility(g, 2), true);
  g.t += 10; // anticipación
  assert.equal(hurtCompas(g, p, 20), true);
  assert.equal(compasState(p).crowns, 2);
  assert.equal(compasState(p).eclipseStartedAt, null);
});

test("842 galope/HUD/voz: arte 4 tiempos, herraduras en su sitio, voz cableada", () => {
  const art = src("characters/art/cuerno-v373.js");
  assert.match(art, /cuernoGallopPose/);
  assert.match(art, /legSwing\[0,2,1,3\]|swDead\[0\]/);
  assert.doesNotMatch(art, /const sw = \(k\) => run \? Math\.sin\(ph \+ k\)/, "trote diagonal fuera");
  const game = src("game.js");
  assert.match(game, /compas-slot/);
  assert.match(game, /function syncCompasHud\(\)/);
  assert.match(game, /syncCompasHud\(\); \}/, "sync sin rebuild de barra");
  assert.match(game, /cuernoMoment\("victory"/);
  assert.match(game, /cuernoMoment\("boss"/);
  assert.match(src("systems/family-camp.js"), /cuernoMoment\('selector'/);
  assert.match(src("systems/abilities.js"), /compasVoice\(game,p,"duo","kilo"\)/);
  assert.match(src("index.html"), /id="cuerno-kit-help"/);
  assert.match(src("hud.css"), /\.compas-slot/);
});
