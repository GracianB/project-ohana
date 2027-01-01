// Guardián Revolución Yomi · La Senda de los Faroles.
// Al aplicar el parche vive en tests/ y corre con `npm test` del repo.
import test from "node:test";
import assert from "node:assert/strict";
import {
  YOMI_FORMS, YOMI_LINES, YOMI_LINE_TRIGGERS, YOMI_PALETTE,
  nextVigilia, createVigilia, vigiliaHud, lanternState,
  illuminatedDamage, createCustodian, nextCustodian,
  yomiGradientKey, YOMI_WORLD_BUDGET, yomiMoment, yomiPoseBoost,
} from "../characters/yomi-revolution.js";

test("identidad: 5 formas ámbar, sin menta de IA", () => {
  assert.equal(YOMI_FORMS.length, 5);
  for (const f of YOMI_FORMS) assert.notEqual(f.accent.toLowerCase(), "#4ff0c8");
  assert.equal(YOMI_PALETTE.amber, "#ffb84d");
});

test("voz: toda línea tiene disparador, ninguna muerta ni alias", () => {
  for (const ctx of Object.keys(YOMI_LINES)) {
    assert.ok(YOMI_LINE_TRIGGERS[ctx], `sin disparador: ${ctx}`);
    for (const line of YOMI_LINES[ctx]) {
      assert.ok(line.length <= 64, line);
      assert.doesNotMatch(line, /626|PIKA|STITCH/i);
    }
  }
});

const cast=(s,slot,now,form=2)=>nextVigilia(s,{type:"cast",slot,form},now);

test("vigilia: alternar J/K/L arma a la tercera y se gasta donde Yomi elige", () => {
  let r = cast(createVigilia(),0,0); r = cast(r.state,1,100); r = cast(r.state,2,200);
  assert.equal(r.state.mechas,3); assert.equal(r.state.ready,true); assert.equal(r.fx,"ready");
  assert.equal(r.empowered,false); // el cast que arma no sale potenciado
  const spent = cast(r.state,2,5000); // espera y gasta en L, repetir vale
  assert.equal(spent.empowered,true); assert.equal(spent.multiplier,1.7);
  assert.equal(spent.state.mechas,0); assert.equal(spent.state.offUntil,6200);
});

test("vigilia: repetir es paciente y no refresca la ventana", () => {
  let r = cast(createVigilia(),0,0);
  const deadline=r.state.deadlineAt;
  r = cast(r.state,0,6000);
  assert.equal(r.fx,"repeat"); assert.equal(r.state.mechas,1);
  assert.equal(r.state.deadlineAt,deadline);
});

test("vigilia por forma: bebé dormida, evo1 arma con J/K, L bloqueada", () => {
  assert.equal(cast(createVigilia(),0,0,0).fx,"locked");
  assert.match(vigiliaHud(createVigilia(),0).hint,/Forma 2/);
  let r=cast(createVigilia(),0,0,1); r=cast(r.state,1,100,1); r=cast(r.state,0,200,1);
  assert.equal(r.state.ready,true);
  assert.equal(cast(createVigilia(),2,0,1).fx,"locked"); // nunca promete L en evo1
});

test("vigilia: apagado no enciende, tick reenciende y degrada de una en una", () => {
  let r=cast(createVigilia(),0,0); r=cast(r.state,1,100); r=cast(r.state,2,200);
  const spent=cast(r.state,0,300);
  assert.equal(cast(spent.state,1,400).fx,"off-cast");
  assert.equal(nextVigilia(spent.state,{type:"tick"},1500).fx,"relight");
  let two=cast(cast(createVigilia(),0,0).state,1,100);
  two=nextVigilia(two.state,{type:"tick"},7100);
  assert.equal(two.fx,"decay"); assert.equal(two.state.mechas,1);
});

test("vigilia: daño quita una mecha máx. por segundo; lista cae a 2", () => {
  let r=cast(cast(createVigilia(),0,0).state,1,100);
  r=nextVigilia(r.state,{type:"hurt"},200);
  assert.equal(r.state.mechas,1);
  r=nextVigilia(r.state,{type:"hurt"},300);
  assert.equal(r.state.mechas,1); // hurt-lock
  let ready=cast(cast(cast(createVigilia(),0,0).state,1,100).state,2,200);
  ready=nextVigilia(ready.state,{type:"hurt"},300);
  assert.equal(ready.state.ready,false); assert.equal(ready.state.mechas,2);
});

test("farol: siluetas por estado y HUD legible", () => {
  assert.equal(lanternState({offUntil:9999},0).glyph,"○");
  assert.equal(lanternState({mechas:1},0).glyph,"◐");
  assert.equal(lanternState({mechas:3,ready:true},0).glyph,"●");
  assert.match(vigiliaHud({mechas:2},2).text,/●●○ 2\/3/);
});

test("iluminado: +15 % redondeado", () => {
  assert.equal(illuminatedDamage(100, true), 115);
  assert.equal(illuminatedDamage(100, false), 100);
});

test("custodio: se reenciende, no se mata; canal 1,5 s = redención", () => {
  let s = nextCustodian(createCustodian(), { type: "hit", damage: 999 }, 0);
  assert.equal(s.phase, "kneeling");
  s = nextCustodian(s, { type: "channel", ms: 1500 }, 100);
  assert.equal(s.redeemed, true);
  assert.equal(createCustodian().hp, 640);
  assert.equal(createCustodian(480).hp, 480);
});

test("custodio: ventana vencida vuelve hostil a media oscuridad", () => {
  let s = nextCustodian(createCustodian(), { type: "hit", damage: 999 }, 0);
  s = nextCustodian(s, { type: "tick" }, 6001);
  assert.equal(s.phase, "hostile"); assert.equal(s.hp, 320);
});

test("mundo: 0 gradientes/frame en régimen y clave de caché estable", () => {
  assert.equal(YOMI_WORLD_BUDGET.gradientsPerFrame, 0);
  assert.equal(yomiGradientKey("sky", 1280, 720, ["#241a2e", "#4a2b4f"]),
               yomiGradientKey("sky", 1283, 718, ["#241a2e", "#4a2b4f"]));
});

test("momento y pose: deterministas", () => {
  assert.equal(yomiMoment("boss", 4, 0).pose, "attack");
  assert.deepEqual(yomiPoseBoost({ state: "rest" }, 0), yomiPoseBoost({ state: "rest" }, 0));
});

// --- ohana-835 · 5 puros añadidos (parts/02 §8) ------------------------------
test("vigilia: orden libre K-J-K también arma en evo 1", () => {
  let r = cast(createVigilia(), 1, 0, 1); r = cast(r.state, 0, 100, 1); r = cast(r.state, 1, 200, 1);
  assert.equal(r.fx, "ready"); assert.equal(r.state.mechas, 3); assert.equal(r.empowered, false);
});

test("vigilia: cascada de degradación anclada, de una en una hasta 0", () => {
  let r = cast(cast(createVigilia(), 0, 0).state, 1, 0); // deadline 7000
  r = nextVigilia(r.state, { type: "tick" }, 7000);
  assert.equal(r.fx, "decay"); assert.equal(r.state.mechas, 1); assert.equal(r.state.deadlineAt, 14000);
  r = nextVigilia(r.state, { type: "tick" }, 14000);
  assert.equal(r.fx, "decay"); assert.equal(r.state.mechas, 0);
  assert.equal(r.state.last, -1); assert.equal(r.state.deadlineAt, null);
});

test("vigilia: lista sin gastar 8000 ms cae a 2 y rearma alternando", () => {
  let r = cast(cast(cast(createVigilia(), 0, 0).state, 1, 100).state, 2, 200); // lista, deadline 8200
  r = nextVigilia(r.state, { type: "tick" }, 8200);
  assert.equal(r.fx, "ready-decay"); assert.equal(r.state.ready, false); assert.equal(r.state.mechas, 2);
  r = cast(r.state, 0, 8300); // alterna contra last=2
  assert.equal(r.fx, "ready"); assert.equal(r.state.mechas, 3);
});

test("vigilia: spam de J cada 560 ms nunca pasa de 1 mecha ni extiende", () => {
  let r = cast(createVigilia(), 0, 0);
  const deadline = r.state.deadlineAt;
  for (let t = 560; t < 7000; t += 560) {
    r = cast(r.state, 0, t);
    assert.equal(r.fx, "repeat"); assert.equal(r.state.mechas, 1);
    assert.equal(r.state.deadlineAt, deadline);
  }
});

test("vigilia: determinismo y estado de entrada no mutado", () => {
  const run = () => {
    let s = Object.freeze(createVigilia());
    for (const [slot, now] of [[0, 0], [1, 100], [0, 200], [1, 300]])
      s = Object.freeze(cast(s, slot, now, 1).state);
    return s;
  };
  assert.deepEqual(run(), run());
  const frozen = Object.freeze({ ...createVigilia(), mechas: 2, last: 1, deadlineAt: 7000 });
  nextVigilia(frozen, { type: "tick" }, 7000);
  assert.equal(frozen.mechas, 2);
});

// --- ohana-835 · integración (abilities/hero-specials/game/index) -----------
import fs from "node:fs";
import { useAbility, updateAbilityFx, clearAbilityFx, hitEnemy } from "../systems/abilities.js";
import { yomiLanternCast } from "../systems/hero-specials.js";
import { ROSTER } from "../characters/roster.js";

function arena(id = "yomi", evo = 1) {
  return {
    player: { id, abilities: ["ofuda", "sleeve", "maw"], x: 400, y: 260, w: 28, h: 34,
      facing: 1, evo, health: 50, maxHealth: 120, cds: {}, cdDur: {}, dead: false, vx: 0, vy: 0, grounded: true },
    enemies: [{ x: 475, y: 260, w: 34, h: 40, hp: 500, max: 500, kind: "cucaracho", dying: false, invuln: 0, vx: 0, vy: 0, stun: 0, flash: 0 }],
    projectiles: [], ghosts: [], platforms: [{ x: 0, y: 300, w: 1600, h: 40 }],
    cam: { x: 0, y: 0 }, worldW: 1600, worldH: 900, t: 0, reduceMotion: true, shake: 0, flash: 0,
    nums: { add() {} }, fx: { emit() {} },
  };
}
const advance = (g, frames) => { for (let i = 0; i < frames; i++) { g.t++; updateAbilityFx(g); } };
const readyState = () => ({ mechas: 3, ready: true, last: 2, deadlineAt: 1e9, offUntil: 0, hurtLockUntil: 0 });

test("integración: evo1 J-K-J-K, el 4º cast K sale potenciado (×1,5, radio, cura ×2, escudo, CD igual)", () => {
  clearAbilityFx();
  const normal = arena(); assert.equal(useAbility(normal, 1), true);
  const normalCd = normal.player.cdDur.sleeve;
  clearAbilityFx();
  const g = arena();
  g.enemies[0].x = 400 - 430; // detrás: fuera del radio normal 345, dentro del potenciado 466
  for (const slot of [0, 1, 0]) { assert.equal(useAbility(g, slot), true); g.player.cds = {}; advance(g, 40); }
  assert.equal(g.player._vigilia.ready, true);
  const hpBefore = g.player.health;
  assert.equal(useAbility(g, 1), true); // gasto elegido en K
  assert.equal(g.player.health - hpBefore, 12, "cura K evo1 6 ×2");
  assert.equal(g.player._lanternShield.amount, 15, "escudo de papel 12+3·evo");
  assert.ok(g.player._lanternShield.until > g.t);
  assert.equal(g.player._vigilia.mechas, 0);
  assert.ok(g.player._vigilia.offUntil > g.t * 16.7, "farol apagado 1,2 s");
  advance(g, 30);
  assert.ok(g.enemies[0].hp < 500, "radio potenciado alcanza a 430 px");
  clearAbilityFx();
  const empOnly = arena(); empOnly.player._vigilia = readyState();
  assert.equal(useAbility(empOnly, 1), true);
  assert.equal(empOnly.player.cdDur.sleeve, normalCd, "CD de K potenciado = CD normal (mismo flow)");
  clearAbilityFx();
});

test("integración: J potenciada +2 ofudas ×1,6 y L potenciada ancho ×1,6 (planes de cast)", () => {
  const collect = (kind, evo, vig) => {
    const fx = [], g = { t: 0, reduceMotion: true, nums: { add() {} }, fx: { emit() {} } };
    const p = { x: 0, y: 0, w: 28, h: 34, facing: 1, evo, health: 50, maxHealth: 120 };
    yomiLanternCast(kind, g, p, evo, { add: (f) => fx.push(f), boom() {}, hand: () => ({ x: 0, y: 0 }),
      healPlayer() {}, pw: () => 1 }, vig);
    return fx;
  };
  const j = collect("ofuda", 2, { empowered: true, multiplier: 1.6 });
  assert.equal(j.length, 4, "evo2: 2 base + 2 de Vigilia");
  assert.ok(Math.abs(j[0].dmg - 23 * 1.6) < 1e-9);
  assert.equal(collect("ofuda", 2, null).length, 2);
  const l = collect("maw", 2, { empowered: true, multiplier: 1.7 })[0];
  assert.ok(Math.abs(l.half - 28 * 1.6) < 1e-9); assert.equal(l.len, 344, "largo intacto");
  assert.ok(Math.abs(l.dmg - 40 * 1.7) < 1e-9);
});

test("integración: L normal contra Iluminado ×1,7 consume y cura; potenciada techo ×2,4 refresca sin curar", () => {
  const runL = (vigilia) => {
    clearAbilityFx();
    const g = arena("yomi", 2); // pw = 1+2·0,35 = 1,7; base L = 40
    if (vigilia) g.player._vigilia = readyState();
    g.enemies[0]._yomiMarkUntil = 240;
    assert.equal(useAbility(g, 2), true);
    advance(g, 14);
    const out = { dmg: 500 - g.enemies[0].hp, mark: g.enemies[0]._yomiMarkUntil, health: g.player.health, t: g.t };
    clearAbilityFx(); return out;
  };
  const normal = runL(false);
  assert.equal(normal.dmg, Math.round(40 * 1.7 * 1.7), "×1,7 sobre base·pw");
  assert.equal(normal.mark, 0, "consume la marca");
  assert.equal(normal.health, 54, "cura 2+evo");
  const emp = runL(true);
  assert.equal(emp.dmg, Math.round(40 * 1.7 * 2.4), "techo total ×2,4, no ×2,89");
  assert.ok(emp.mark >= emp.t + 200, "refresca la marca a 240f, no la consume");
  assert.equal(emp.health, 50, "sin cura de marca");
});

test("integración: Iluminado +15 % solo farol de Yomi; L exenta, IA no", () => {
  const hit = (id, opts, marked = true) => {
    const g = arena(id, 2);
    if (marked) g.enemies[0]._yomiMarkUntil = 240;
    hitEnemy(g, g.enemies[0], 100, { hitstop: 0, ...opts });
    return 500 - g.enemies[0].hp;
  };
  assert.equal(hit("yomi", { lantern: true }), 115);
  assert.equal(hit("yomi", { lantern: false }), 100, "L exenta");
  assert.equal(hit("yomi", {}), 100, "sin flag de farol no hay bonus");
  assert.equal(hit("ia", { lantern: true }), 100, "el menta no marca Iluminado");
  assert.equal(hit("yomi", { lantern: true }, false), 100);
});

test("integración: IA J-K-L no crea Vigilia; U/I/P con lista no gastan y J posterior sí", () => {
  clearAbilityFx();
  const ia = arena("ia", 2);
  for (const slot of [0, 1, 2]) { assert.equal(useAbility(ia, slot), true); ia.player.cds = {}; advance(ia, 40); }
  assert.equal(ia.player._vigilia, undefined);
  clearAbilityFx();
  for (const [slot, evo] of [[3, 2], [4, 3], [5, 4]]) {
    clearAbilityFx();
    const g = arena("yomi", evo);
    g.player._vigilia = readyState();
    if (slot === 5) g.player.finisherCharge = 100;
    assert.equal(useAbility(g, slot), true, "slot " + slot);
    assert.equal(g.player._vigilia.ready, true, "slot " + slot + " no gasta la Vigilia");
    g.player.cds = {}; advance(g, 5);
    assert.equal(useAbility(g, 0), true);
    assert.equal(g.player._vigilia.mechas, 0, "J posterior sí gasta");
    assert.ok(g.player._vigilia.offUntil > 0);
  }
  clearAbilityFx();
});

test("integración: HUD/ayuda por forma, color ámbar y guardianes de cableado", () => {
  assert.match(vigiliaHud(createVigilia(), 0, 0).hint, /FORMA 2|Forma 2/);
  const game = fs.readFileSync("game.js", "utf8");
  const index = fs.readFileSync("index.html", "utf8");
  const abilities = fs.readFileSync("systems/abilities.js", "utf8");
  assert.match(game, /syncVigiliaHud/);
  assert.match(game, /vigilia-slot/);
  assert.doesNotMatch(game.match(/abilityBarKey = [^;]+;/)[0], /_vigilia/);
  assert.doesNotMatch(game.match(/nextAbilityBarKey = [^;]+;/)[0], /_vigilia/);
  assert.match(index, /id="yomi-kit-help"/);
  const helpEvo1 = game.match(/evo===1\?"([^"]+)"/)[1];
  assert.doesNotMatch(helpEvo1, /\bL\b/, "la ayuda evo1 no nombra la tecla L");
  assert.equal((abilities.match(/registerVigilia\(g, p, [012]\)/g) || []).length, 3,
    "un solo punto de registro por caster, solo rama Yomi");
  assert.equal(ROSTER.find((h) => h.id === "yomi").color, "#ffb84d");
  assert.doesNotMatch(fs.readFileSync("characters/roster.js", "utf8"), /#4ff0c8/);
  const audio = fs.readFileSync("engine/audio.js", "utf8");
  for (const name of ["lanternMecha1", "lanternMecha2", "vigiliaReady", "vigiliaSpend", "lanternOut", "lanternLight"])
    assert.match(audio, new RegExp(name + ":"), name);
});
