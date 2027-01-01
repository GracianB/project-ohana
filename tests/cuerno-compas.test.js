// Tests guardián del kit de Cuerno (spec 02-cuerno.md §3, §4, §7.3).
// Ejecutar: node --test cuerno-compas.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  COMPAS_WINDOW_MS,
  ECLIPSE_CROWNS,
  ECLIPSE_COOLDOWN_MS,
  ECLIPSE_COOLDOWN_F5_MS,
  ECLIPSE_DURATION_MS,
  CUERNO_ABILITIES,
  cooldownFrames,
  hDamage,
  hDamageEffective,
  isGallopHit,
  jDamage,
  kDamage,
  lDamage,
  trailTickDamage,
  uDamage,
  eclipseRingDamage,
  ttkHits,
  balanceTable,
  abilityParams,
  totalityModifiers,
  createCompasState,
  nextCompas,
  refreshCompasWindow,
  cancelEclipse,
  eclipsePhase,
  eclipsePhaseAt,
  hudState,
} from "../systems/cuerno-compas.js";

// Cierra un compás completo J→K→L empezando en t; devuelve el último resultado.
function closeCompas(state, t, opts) {
  let r = nextCompas(state, "J", t, opts);
  r = nextCompas(r.state, "K", t + 100, opts);
  r = nextCompas(r.state, "L", t + 200, opts);
  return r;
}

// Gana n coronas cerrando compases espaciados 1 s (sin Eclipse: nunca se
// pulsa L con 3 coronas porque el tercer cierre solo llega a 3).
function earnCrowns(n, opts) {
  let state = createCompasState();
  let last;
  for (let i = 0; i < n; i++) {
    last = closeCompas(state, i * 1000, opts);
    state = last.state;
  }
  return { state, last };
}

// --- Compás del Alba: marcar, alternar, potenciar (§4.1) ---

test("alternar J→K→L marca tres tiempos, potencia el cierre y gana corona", () => {
  let r = nextCompas(createCompasState(), 0, 0);
  assert.equal(r.marked, true);
  assert.equal(r.empowered, false);
  assert.deepEqual(r.beats, [0]);
  assert.equal(r.note, 0);

  r = nextCompas(r.state, 1, 1000);
  assert.deepEqual(r.beats, [0, 1]);
  assert.equal(r.empowered, false);

  r = nextCompas(r.state, 2, 2000);
  assert.equal(r.empowered, true);
  assert.equal(r.gainedCrown, true);
  assert.equal(r.crowns, 1);
  assert.deepEqual(r.beats, []); // el compás se consume al cerrar
  assert.deepEqual(r.notes, [0, 1, 2]); // motivo completo Sol-Si-Re
  assert.equal(r.eclipseReady, false);
});

test("cualquier orden distinto cierra el compás (L→J→K potencia la K)", () => {
  let r = nextCompas(createCompasState(), "L", 0);
  r = nextCompas(r.state, "J", 500);
  r = nextCompas(r.state, "K", 900);
  assert.equal(r.empowered, true);
  assert.equal(r.crowns, 1);
});

test("repetir la misma habilidad no marca, no borra y no castiga", () => {
  let r = nextCompas(createCompasState(), "J", 0);
  r = nextCompas(r.state, "K", 1000);
  const before = r.state;
  r = nextCompas(r.state, "J", 2000); // repetida
  assert.equal(r.repeated, true);
  assert.equal(r.marked, false);
  assert.equal(r.empowered, false);
  assert.deepEqual(r.beats, [0, 1]); // nada borrado
  assert.equal(r.state.windowExpiresAt, before.windowExpiresAt); // ni refresca
  // Y el compás sigue cerrable después de repetir:
  r = nextCompas(r.state, "L", 3000);
  assert.equal(r.empowered, true);
  assert.equal(r.crowns, 1);
});

test("la ventana es de 6 s entre tiempos y caduca en el instante exacto", () => {
  assert.equal(COMPAS_WINDOW_MS, 6000);
  let r = nextCompas(createCompasState(), "J", 0);
  r = nextCompas(r.state, "K", 5999); // dentro por 1 ms
  assert.deepEqual(r.beats, [0, 1]);
  assert.equal(r.expired, false);

  // La ventana se renueva con cada tiempo: 5999+6000 es el nuevo límite.
  r = nextCompas(r.state, "L", 5999 + 6000);
  assert.equal(r.expired, true);
  assert.deepEqual(r.beats, [2]); // L abre compás nuevo, sin castigo extra
  assert.equal(r.empowered, false);
  assert.equal(r.crowns, 0);
});

test("H en galope refresca la ventana; H parado no; no revive caducados", () => {
  let r = nextCompas(createCompasState(), "J", 0);
  let h = refreshCompasWindow(r.state, 5000, { speedNorm: 0.3 });
  assert.equal(h.refreshed, false);
  assert.equal(h.state.windowExpiresAt, 6000);

  h = refreshCompasWindow(r.state, 5000, { speedNorm: 0.9 });
  assert.equal(h.refreshed, true);
  assert.equal(h.state.windowExpiresAt, 11000);
  assert.deepEqual(h.beats, [0]); // H no marca tiempo

  // Con la ventana refrescada, K a los 10 s aún cuenta:
  r = nextCompas(h.state, "K", 10000);
  assert.deepEqual(r.beats, [0, 1]);

  // Pero un compás ya caducado no revive con H:
  const dead = nextCompas(createCompasState(), "J", 0).state;
  assert.equal(refreshCompasWindow(dead, 6000, { speedNorm: 1 }).refreshed, false);
  // Ni se crea compás de la nada:
  assert.equal(refreshCompasWindow(createCompasState(), 0, { speedNorm: 1 }).refreshed, false);
});

test("nextCompas no muta el estado de entrada", () => {
  const s0 = createCompasState();
  const r = nextCompas(s0, "J", 0);
  assert.deepEqual(s0.beats, []);
  assert.equal(s0.crowns, 0);
  assert.notEqual(r.state, s0);
});

test("slots inválidos y now no finito lanzan", () => {
  assert.throws(() => nextCompas(createCompasState(), "U", 0), RangeError);
  assert.throws(() => nextCompas(createCompasState(), 3, 0), RangeError);
  assert.throws(() => nextCompas(createCompasState(), "J", NaN), TypeError);
});

// --- Coronas y Eclipse (§3.1) ---

test("tres compases = 3 coronas = eclipseReady; la siguiente L es ECLIPSE", () => {
  const { state, last } = earnCrowns(3);
  assert.equal(last.crowns, ECLIPSE_CROWNS);
  assert.equal(last.eclipseReady, true);

  const r = nextCompas(state, "L", 10000);
  assert.equal(r.eclipseTriggered, true);
  assert.equal(r.empowered, false); // no es una L+ : es el evento
  assert.equal(r.marked, false);
  assert.deepEqual(r.beats, []);
  assert.equal(eclipsePhaseAt(r.state, 10000), "anticipation");
  assert.equal(eclipsePhaseAt(r.state, 10000 + 2000), "totality");
});

test("con 3 coronas, J/K marcan pero la L dispara Eclipse aunque cierre compás", () => {
  const { state } = earnCrowns(3);
  const r = closeCompas(state, 5000); // J,K marcan; la L es Eclipse, no L+
  assert.equal(r.eclipseTriggered, true);
  assert.equal(r.empowered, false);
});

test("durante el Eclipse L está bloqueada y J/K no marcan tiempos", () => {
  const { state } = earnCrowns(3);
  const started = nextCompas(state, "L", 10000).state;

  const l = nextCompas(started, "L", 12000); // totalidad
  assert.equal(l.blocked, true);
  assert.equal(l.marked, false);

  const j = nextCompas(started, "J", 12000);
  assert.equal(j.eclipseModified, true);
  assert.equal(j.marked, false);
  assert.deepEqual(j.beats, []);
  assert.equal(j.crowns, 3); // coronas intactas hasta la resaca
});

test("cooldown 45 s tras el evento: potencia sí, coronas no (F5: 30 s)", () => {
  assert.equal(ECLIPSE_COOLDOWN_MS, 45000);
  assert.equal(ECLIPSE_COOLDOWN_F5_MS, 30000);

  const { state } = earnCrowns(3);
  const started = nextCompas(state, "L", 10000).state;
  const eventEnd = 10000 + ECLIPSE_DURATION_MS;

  // Justo tras el evento: coronas a 0 y dormidas.
  const hud = hudState(started, eventEnd);
  assert.equal(hud.crownCount, 0);
  assert.equal(hud.crownsDormant, true);
  assert.equal(hud.cooldownRemainingMs, 45000);

  // Cerrar compás en cooldown potencia pero no da corona:
  const r = closeCompas(started, eventEnd + 1000);
  assert.equal(r.empowered, true);
  assert.equal(r.gainedCrown, false);
  assert.equal(r.crownBlockedByCooldown, true);
  assert.equal(r.crowns, 0);

  // Pasado el cooldown, las coronas vuelven:
  const r2 = closeCompas(r.state, eventEnd + 45000);
  assert.equal(r2.gainedCrown, true);
  assert.equal(r2.crowns, 1);

  // Forma 5: cooldown de 30 s.
  const f5 = earnCrowns(3, { form: 5 }).state;
  const f5Started = nextCompas(f5, "L", 10000, { form: 5 }).state;
  assert.equal(hudState(f5Started, eventEnd).cooldownRemainingMs, 30000);
  assert.equal(hudState(f5Started, eventEnd).crownsDormant, true);
});

test("cancelación: golpe >15% HP en anticipación pierde 1 corona, sin cooldown", () => {
  const { state } = earnCrowns(3);
  const started = nextCompas(state, "L", 10000).state;

  // Golpe leve en anticipación: no cancela.
  assert.equal(cancelEclipse(started, 10300, 0.15).cancelled, false);
  // Golpe fuerte en totalidad: no cancela.
  assert.equal(cancelEclipse(started, 12000, 0.5).cancelled, false);
  // Golpe fuerte en anticipación: cancela, 3→2 coronas, sin cooldown.
  const r = cancelEclipse(started, 10300, 0.16);
  assert.equal(r.cancelled, true);
  assert.equal(r.crowns, 2);
  assert.equal(r.eclipseReady, false);
  assert.equal(hudState(r.state, 10300).crownsDormant, false);
  // Y puede volver a ganar la tercera corona enseguida:
  assert.equal(closeCompas(r.state, 11000).crowns, 3);
});

// --- eclipsePhase: 4,2 s en 5 tramos (§3.2) ---

test("eclipsePhase cubre los 5 tramos y null fuera de rango", () => {
  assert.equal(ECLIPSE_DURATION_MS, 4200);
  assert.equal(eclipsePhase(-1), null);
  assert.equal(eclipsePhase(0), "anticipation");
  assert.equal(eclipsePhase(599), "anticipation");
  assert.equal(eclipsePhase(600), "contact");
  assert.equal(eclipsePhase(1099), "contact");
  assert.equal(eclipsePhase(1100), "totality");
  assert.equal(eclipsePhase(3099), "totality");
  assert.equal(eclipsePhase(3100), "exit");
  assert.equal(eclipsePhase(3699), "exit");
  assert.equal(eclipsePhase(3700), "afterglow");
  assert.equal(eclipsePhase(4199), "afterglow");
  assert.equal(eclipsePhase(4200), null);
  assert.equal(eclipsePhase(NaN), null);
});

// --- Potenciadas J/K/L y régimen de totalidad (§4.1, §3.3) ---

test("J+ : +1 lanza en abanico y daño ×1,25", () => {
  const normal = abilityParams("J", { form: 1 });
  assert.equal(normal.damage, 22);
  assert.equal(normal.pierce, 3);
  assert.equal(normal.extraLances, 0);
  const plus = abilityParams("J", { form: 1, empowered: true });
  assert.equal(plus.extraLances, 1);
  assert.equal(plus.damage, Math.round(22 * 1.25));
});

test("K+ : galope de verdad vx=max(15,speed*2,55), estela +1 s, ticks ×1,5", () => {
  assert.equal(abilityParams("K", { form: 1 }).vx, 10); // 9+form
  assert.equal(abilityParams("K", { form: 5 }).vx, 14);
  assert.equal(abilityParams("K", { form: 1, empowered: true, speed: 4 }).vx, 15);
  assert.equal(abilityParams("K", { form: 1, empowered: true, speed: 8 }).vx, 20.4);
  assert.equal(abilityParams("K", { form: 1 }).trailSeconds, 3);
  assert.equal(abilityParams("K", { form: 1, empowered: true }).trailSeconds, 4);
  assert.equal(
    abilityParams("K", { form: 1, empowered: true }).trailTickDamage,
    trailTickDamage(1, 1) * 1.5,
  );
});

test("L+ : radio ×1,3 y 3 estrellas de sueño de 1 s", () => {
  const normal = abilityParams("L", { form: 1 });
  assert.equal(normal.radiusMultiplier, 1);
  assert.equal(normal.sleepStars, 0);
  const plus = abilityParams("L", { form: 1, empowered: true });
  assert.equal(plus.radiusMultiplier, 1.3);
  assert.equal(plus.sleepStars, 3);
  assert.equal(plus.sleepSeconds, 1);
  assert.equal(plus.damage, normal.damage); // L+ no infla daño: gana control
});

test("totalidad: J lanza de corona, K i-frames, L bloqueada, régimen enemigo", () => {
  const j = abilityParams("J", { inTotality: true });
  assert.equal(j.pierce, Infinity);
  assert.equal(j.starSeconds, 2);
  const k = abilityParams("K", { inTotality: true, speed: 8 });
  assert.equal(k.vx, 20.4);
  assert.equal(k.iFramesSeconds, 0.2);
  assert.equal(k.trailCostFree, true);
  assert.equal(abilityParams("L", { inTotality: true }).blocked, true);

  const mods = totalityModifiers("totality");
  assert.equal(mods.lightEnemySpeedMultiplier, 0.7);
  assert.equal(mods.shadowEnemySpeedMultiplier, 1.2);
  assert.equal(mods.bossDamageTakenMultiplier, 1.25);
  assert.equal(mods.bossDisoriented, false);
  assert.equal(mods.hAlwaysGallopBonus, true);
  assert.equal(mods.uBecomesEclipseChorus, true);
  assert.equal(totalityModifiers("contact").active, false);
  assert.equal(totalityModifiers(null).bossDamageTakenMultiplier, 1);
});

// --- Balance TTK (§4.3) ---

test("H forma 1 = 19, en galope 26; TTK 156 HP: 9 parado, 6 en galope", () => {
  assert.equal(hDamage(1), 19); // round(22*0,85), antes 13
  assert.equal(hDamage(5), 32); // round(38*0,85)
  const gallop = hDamageEffective(1, { speedNorm: 1 });
  assert.equal(gallop.damage, 26); // 19 ×1,35
  assert.equal(gallop.knockbackMultiplier, 1.4);
  assert.equal(hDamageEffective(5, { speedNorm: 1 }).damage, 43);
  assert.equal(ttkHits(156, 19), 9); // antes 12
  assert.equal(ttkHits(156, 26), 6);
  assert.equal(ttkHits(50, 19), 3); // enemigo típico de su sala (§4.3)
  assert.equal(ttkHits(50, 26), 2);
});

test("puya en galope: umbral speedNorm>0,6, K/estela/totalidad también cuentan", () => {
  assert.equal(isGallopHit({ speedNorm: 0.6 }), false);
  assert.equal(isGallopHit({ speedNorm: 0.61 }), true);
  assert.equal(isGallopHit({ inGallop: true }), true);
  assert.equal(isGallopHit({ inTrail: true }), true);
  assert.equal(isGallopHit({ inTotality: true }), true);
  assert.equal(hDamageEffective(1, { speedNorm: 0.2 }).damage, 19);
});

test("daños J/K/L por forma: F1 22/22/30, F5 con pw 2,4 → 82/82/130", () => {
  assert.equal(jDamage(1, 1), 22);
  assert.equal(kDamage(1, 1), 22);
  assert.equal(lDamage(1, 1), 30);
  assert.equal(jDamage(5, 2.4), 82);
  assert.equal(kDamage(5, 2.4), 82);
  assert.equal(lDamage(5, 2.4), 130);
  assert.equal(trailTickDamage(1, 1), 6); // L/5 = 30/5
  assert.equal(uDamage(1, 1), 28);
  assert.equal(eclipseRingDamage(1, 1), 30);
  assert.equal(eclipseRingDamage(1, 1, { boss: true }), 15); // jefe 50%
  assert.equal(eclipseRingDamage(5, 2.4), Math.round(62 * 2.4));
});

test("balanceTable forma 1 reproduce la tabla TTK de §4.3", () => {
  const t = balanceTable(1, 1);
  assert.deepEqual(
    { h: t.h, hGallop: t.hGallop, j: t.j, l: t.l },
    { h: 19, hGallop: 26, j: 22, l: 30 },
  );
  assert.deepEqual(
    { h: t.ttk.h, hGallop: t.ttk.hGallop, j: t.ttk.j, l: t.ttk.l },
    { h: 9, hGallop: 6, j: 8, l: 6 },
  );
});

// --- Avisos y cooldowns únicos (§4.3.3, §4.3.5) ---

test("avisos J7/K10/L24 y cooldowns únicos J480/K1400/L5600/U18000", () => {
  assert.equal(CUERNO_ABILITIES.J.telegraphFrames, 7);
  assert.equal(CUERNO_ABILITIES.K.telegraphFrames, 10);
  assert.equal(CUERNO_ABILITIES.L.telegraphFrames, 24);
  assert.equal(CUERNO_ABILITIES.J.cooldownMs, 480);
  assert.equal(CUERNO_ABILITIES.K.cooldownMs, 1400);
  assert.equal(CUERNO_ABILITIES.L.cooldownMs, 5600);
  assert.equal(CUERNO_ABILITIES.U.cooldownMs, 18000);
  // Espejo en frames derivado de la misma fuente (adiós doble verdad):
  assert.equal(cooldownFrames("J"), 29);
  assert.equal(cooldownFrames("K"), 84);
  assert.equal(cooldownFrames("L"), 336);
  assert.equal(cooldownFrames("U"), 1080);
  assert.throws(() => cooldownFrames("P"), RangeError);
});

// --- HUD permanente (§3.4, §4.2) ---

test("HUD: herraduras por tiempo con su color, fade final sin parpadeo", () => {
  let r = nextCompas(createCompasState(), "J", 0);
  r = nextCompas(r.state, "L", 1000);
  const hud = hudState(r.state, 2000);
  assert.deepEqual(hud.beats.map((b) => b.lit), [true, false, true]);
  assert.deepEqual(hud.beats.map((b) => b.color.name), ["dorado", "rosa", "arcoíris"]);
  assert.equal(hud.beatCount, 2);
  assert.equal(hud.windowRemainingMs, 5000);
  assert.equal(hud.beatAlpha, 1);
  assert.equal(hud.synergyName, "Compás del Alba");

  // Últimos 500 ms: fade lineal hacia 0.
  assert.equal(hudState(r.state, 6750).beatAlpha, 0.5);
  // Caducada la ventana, las herraduras se apagan solas en el HUD.
  const dead = hudState(r.state, 7000);
  assert.equal(dead.beatCount, 0);
  assert.deepEqual(dead.beats.map((b) => b.lit), [false, false, false]);
});

test("HUD: coronas, L-luna con 3 coronas y pulso senoidal acotado", () => {
  const { state } = earnCrowns(2);
  let hud = hudState(state, 5000);
  assert.deepEqual(hud.crowns, [true, true, false]);
  assert.equal(hud.eclipseReady, false);
  assert.equal(hud.lIcon, "rainbow");

  const ready = earnCrowns(3).state;
  hud = hudState(ready, 5000);
  assert.deepEqual(hud.crowns, [true, true, true]);
  assert.equal(hud.eclipseReady, true);
  assert.equal(hud.lIcon, "moon");
  assert.equal(hud.lLabel, "ECLIPSE — L");
  for (let t = 0; t < 2400; t += 100) {
    const a = hudState(ready, t).readyPulseAlpha;
    assert.ok(a >= 0 && a <= 0.35, `pulso fuera de rango: ${a}`);
  }
});

test("HUD durante el Eclipse: fase, luna-cuenta-atrás y totalidad restante", () => {
  const { state } = earnCrowns(3);
  const started = nextCompas(state, "L", 10000).state;
  const hud = hudState(started, 10000 + 2100); // mitad del evento, en totalidad
  assert.equal(hud.eclipseActive, true);
  assert.equal(hud.eclipsePhase, "totality");
  assert.equal(hud.moonProgress, 0.5);
  assert.equal(hud.totalityRemainingMs, 1000);
  assert.equal(hud.lIcon, "moon");
  assert.equal(hud.eclipseReady, false);
});
