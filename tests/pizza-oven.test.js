// ohana-841 · Horno encendido (Pizza oleada S): guardianes del módulo puro
// y del cableado. Tibio identidad total, ventilación manteniendo K,
// quemado con drenaje y forzada, HUD anti-flash, input mantenido.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  TEMP, createTempState, tempZone, tempMods, effectiveDamageMul,
  kitSnapshot, nextTemp, tickTemp, hudModel, ovenSpeedMul,
} from "../characters/pizza-oven.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const gain = (s, type, now = 0, extra = {}) => nextTemp(s, { type, ...extra }, now);
const tickN = (s, ms, ctx = {}, start = 0) => {
  let state = s, events = [];
  for (let t = 0; t < ms; t += 10) {
    const r = tickTemp(state, Math.min(10, ms - t), ctx, start + t + 10);
    state = r.state; events = events.concat(r.events);
  }
  return { state, events };
};

test("fronteras de zona exactas", () => {
  assert.equal(tempZone(0), "cold"); assert.equal(tempZone(29.9), "cold");
  assert.equal(tempZone(30), "warm"); assert.equal(tempZone(69.9), "warm");
  assert.equal(tempZone(70), "hot"); assert.equal(tempZone(99.9), "hot");
  assert.equal(tempZone(100), "burn");
});

test("tibio identidad total: ningún número actual cambia (evo 0-4)", () => {
  for (const temp of [30, 35, 55, 69.9]) for (let evo = 0; evo <= 4; evo++) {
    const snap = kitSnapshot(temp, evo, 1.18);
    assert.equal(snap.jMaxBounces, 7 + evo);
    assert.equal(snap.kReachPx, 280 + 20 * evo);
    assert.equal(snap.lRadiusPx, 220 + 28 * evo);
    assert.equal(snap.flatDmgMul, 1);
    assert.deepEqual({ ...snap.mods }, { dmg: 1, speed: 1, squash: 1, jBounces: 0, kReach: 1, bounce: 1, lRadius: 1, inertia: 1 });
  }
  for (const flow of [1, 1.1, 1.18]) assert.equal(effectiveDamageMul(50, flow), flow);
});

test("tope anti-apilado con flow y extremos frío/rojo", () => {
  assert.ok(near(effectiveDamageMul(80, 1.18), 1.32));
  assert.ok(near(effectiveDamageMul(100, 1.18), 1.54));
  assert.ok(near(effectiveDamageMul(10, 1.18), 1.062));
  assert.equal(kitSnapshot(10, 0).jMaxBounces, 5);
  assert.equal(kitSnapshot(10, 0).kReachPx, 210);
  assert.equal(kitSnapshot(80, 0).jMaxBounces, 9);
  assert.equal(kitSnapshot(80, 0).kReachPx, 322);
  assert.equal(kitSnapshot(80, 0).lRadiusPx, 286);
  assert.equal(kitSnapshot(74.9, 2).lWillBurn, false);
  assert.equal(kitSnapshot(75, 2).lWillBurn, true);
});

test("rotación J+K+H calienta a 62 y completar H a 75 al rojo una vez", () => {
  let s = createTempState(0);
  for (const type of ["jCast", "jHit", "jBounceHit", "kEnemy", "h1"]) s = gain(s, type).state;
  assert.equal(s.temp, 62);
  let events = [];
  for (const type of ["h2", "h3"]) { const r = gain(s, type); s = r.state; events = events.concat(r.events); }
  assert.equal(s.temp, 75);
  assert.equal(events.filter((e) => e.type === "crossedHot").length, 1);
});

test("L enciende: desde 45 a 70 exacto al rojo", () => {
  const r = gain(createTempState(0, 45), "lCast");
  assert.equal(r.state.temp, 70);
  assert.equal(tempZone(r.state.temp), "hot");
  assert.ok(r.events.some((e) => e.type === "crossedHot"));
});

test("dedupe por id: mismo id suma una, distintos suman dos", () => {
  let s = createTempState(0);
  s = gain(s, "jHit", 0, { id: "disc:1:hit" }).state;
  s = gain(s, "jHit", 0, { id: "disc:1:hit" }).state;
  assert.equal(s.temp, 41);
  s = gain(s, "jHit", 0, { id: "disc:2:hit" }).state;
  assert.equal(s.temp, 47);
});

test("decaimiento con gracia 2 s: 35 intacta a 2 s, 30 a 4 s, frío después", () => {
  let s = createTempState(0);
  s = tickN(s, 2000, { grounded: true }).state;
  assert.equal(s.temp, 35);
  s = tickN(s, 2000, { grounded: true }, 2000).state;
  assert.ok(near(s.temp, 30, 0.03));
  const r = tickN(s, 200, { grounded: true }, 4000);
  assert.ok(r.state.temp < 30);
  assert.equal(r.events.filter((e) => e.type === "crossedCold").length, 1);
});

test("correr sostenido: 1 s no suma ni enfría, 3 s suma +3, en aire nada", () => {
  let s = tickN(createTempState(0), 1000, { grounded: true, running: true }).state;
  assert.equal(s.temp, 35);
  s = tickN(s, 2000, { grounded: true, running: true }, 1000).state;
  assert.ok(near(s.temp, 38, 0.03));
  const air = tickN(createTempState(0), 3000, { grounded: false, running: true }).state;
  assert.ok(air.temp <= 35);
});

test("daño −12 con throttle 500 ms, agua fría −15 con 1000 ms, suelo 0", () => {
  let s = createTempState(0, 60);
  s = gain(s, "hurt", 1000).state; assert.equal(s.temp, 48);
  s = gain(s, "hurt", 1300).state; assert.equal(s.temp, 48);
  s = gain(s, "hurt", 1500).state; assert.equal(s.temp, 36);
  s = gain(s, "coldWater", 2000).state; assert.equal(s.temp, 21);
  s = gain(s, "coldWater", 2500).state; assert.equal(s.temp, 21);
  s = gain(s, "coldWater", 3000).state; assert.equal(s.temp, 6);
  s = gain(s, "hurt", 4000).state; assert.equal(s.temp, 0);
});

test("histéresis de avisos: oscilar 69-71 no repite, re-arma bajo 68", () => {
  let s = { ...createTempState(0, 60), temp: 69 }; // armado (nació bajo 68)
  let r = gain(s, "jCast"); s = r.state; // 71 aviso
  assert.equal(r.events.filter((e) => e.type === "crossedHot").length, 1);
  s = gain(s, "hurt", 1000).state; // 59
  s = { ...s, temp: 69, hotArmed: s.hotArmed };
  r = gain(s, "jCast", 2000); s = r.state; // 71 sin aviso (no re-armó: nunca <68 tras aviso... 59 sí re-armó)
  // tras bajar a 59 el aviso re-armó: debe avisar de nuevo
  assert.equal(r.events.filter((e) => e.type === "crossedHot").length, 1);
  // oscilación corta sin bajar de 68: sin segundo aviso
  s = { ...s, temp: 69 };
  r = gain(s, "jCast", 3000);
  assert.equal(r.events.filter((e) => e.type === "crossedHot").length, 0);
});

test("ventilar: 399 ms no, 400 ventStart, −20/s, suelo 45, soltar ventEnd", () => {
  let s = createTempState(0, 95);
  let r = tickN(s, 390, { grounded: true, ventHeld: true });
  assert.equal(r.state.venting, false); assert.equal(r.state.temp, 95);
  r = tickN(r.state, 110, { grounded: true, ventHeld: true }, 390);
  assert.equal(r.state.venting, true);
  assert.ok(r.events.some((e) => e.type === "ventStart"));
  r = tickN(r.state, 500, { grounded: true, ventHeld: true }, 500);
  assert.ok(near(r.state.temp, 83, 0.3)); // ventila desde los 400 ms: 600 ms × 20/s
  const released = tickTemp(r.state, 16.7, { grounded: true, ventHeld: false }, 1017);
  assert.ok(released.events.some((e) => e.type === "ventEnd"));
  // suelo 45 con ventEnd automático
  r = tickN(createTempState(0, 60), 3000, { grounded: true, ventHeld: true });
  assert.equal(r.state.temp, 45); assert.equal(r.state.venting, false);
  // tap 200 ms nunca ventila; aire/blocked/temp≤50 nunca entra
  assert.equal(tickN(createTempState(0, 95), 200, { grounded: true, ventHeld: true }).state.venting, false);
  assert.equal(tickN(createTempState(0, 95), 1000, { grounded: false, ventHeld: true }).state.venting, false);
  assert.equal(tickN(createTempState(0, 95), 1000, { grounded: true, ventHeld: true, blocked: true }).state.venting, false);
  assert.equal(tickN(createTempState(0, 50), 1000, { grounded: true, ventHeld: true }).state.venting, false);
});

test("quemado: clavada, drenaje a 1 s y 2 s, forzada a 2,5 s a 45", () => {
  let r = gain(createTempState(0, 90), "lCast", 0); // 115 -> 100 quemada
  assert.equal(r.state.temp, 100);
  assert.ok(r.events.some((e) => e.type === "burned"));
  let s = gain(r.state, "kEnemy", 100).state;
  assert.equal(s.temp, 100); // ganancias ignoradas
  const t1 = tickN(s, 1000, { grounded: true, ventHeld: true }); // ventilar ignorado
  assert.equal(t1.state.temp, 100);
  assert.equal(t1.events.filter((e) => e.type === "burnDrain").length, 1);
  const t2 = tickN(t1.state, 1000, { grounded: true }, 1000);
  assert.equal(t2.events.filter((e) => e.type === "burnDrain").length, 1);
  const t3 = tickN(t2.state, 500, { grounded: true }, 2000);
  const forced = t3.events.find((e) => e.type === "forcedVent");
  assert.ok(forced && forced.radius === 120);
  assert.equal(t3.state.temp, 45);
  assert.equal(t3.state.recoveryUntil, 3500);
});

test("salidas: pConsume 100→60 sin forzada, suelo 30; uLock 85 y restaura", () => {
  let s = gain(createTempState(0, 90), "lCast", 0).state;
  s = gain(s, "pConsume", 100).state;
  assert.equal(s.temp, 60); assert.equal(s.overheatUntil, 0);
  assert.equal(gain(createTempState(0, 50), "pConsume").state.temp, 30);
  s = gain(createTempState(0, 90), "lCast", 0).state;
  s = gain(s, "uLock", 100).state;
  assert.equal(s.temp, 85); assert.equal(s.overheatUntil, 0);
  const locked = tickN(s, 3000, { grounded: true }, 100);
  assert.equal(locked.state.temp, 85);
  assert.equal(hudModel(locked.state, { now: 3100 }).label, "HORNO REAL");
  const out = tickN(locked.state, 3200, { grounded: true }, 3100);
  assert.ok(out.events.some((e) => e.type === "unlocked"));
  assert.equal(out.state.temp, 85); // clamp(pre=100,35,85)
});

test("determinismo, inmutabilidad y dt gigante clamp 100 ms", () => {
  const seq = (s0) => ["jCast", "kEnemy", "h3"].reduce((s, t, i) => gain(s, t, i * 100).state, s0);
  assert.deepEqual(seq(createTempState(0)), seq(createTempState(0)));
  const frozen = Object.freeze(createTempState(0, 80));
  const r = tickTemp(frozen, 100000, { grounded: true }, 100000);
  assert.ok(r.state.temp >= 79.7); // solo 100 ms de decaimiento como mucho
  assert.equal(frozen.temp, 80);
});

test("hudModel: etiquetas, marcas, anti-flash y aria", () => {
  assert.equal(hudModel(createTempState(0, 20)).label, "FRÍO");
  assert.equal(hudModel(createTempState(0, 50)).label, "TIBIO");
  assert.equal(hudModel(createTempState(0, 80)).label, "AL ROJO");
  assert.equal(hudModel(createTempState(0, 92)).label, "¡VENTILA · MANTÉN K!");
  assert.deepEqual([...hudModel(createTempState(0)).marks], [30, 70, 90]);
  assert.equal(hudModel(createTempState(0, 80)).pulseHz, 0.8);
  assert.equal(hudModel(createTempState(0, 80), { reduceMotion: true }).pulseHz, 0);
  const burn = { ...createTempState(0, 99), temp: 100, overheatUntil: 2500 };
  assert.equal(hudModel(burn).label, "¡QUEMADO!");
  assert.equal(hudModel(burn).pulseHz, 0); // quemado sin parpadeo
  assert.equal(hudModel(createTempState(0, 92), { reduceMotion: true }).tremble, false);
  assert.match(hudModel(createTempState(0, 72)).ariaText, /Horno 72, al rojo/);
  assert.equal(hudModel(createTempState(0, 75)).lWillBurn, true);
  assert.equal(ovenSpeedMul({ ...createTempState(0, 80), venting: true }, 0, true), 0.35);
  assert.equal(ovenSpeedMul(createTempState(0, 80), 0, false), 1); // aire intacto
});

test("guardián anti-flash/HUD/input/aislamiento (estático)", () => {
  const abilities = read("systems/abilities.js");
  const ovenBlock = abilities.slice(abilities.indexOf("registerTemp"), abilities.indexOf("tickVigilia"));
  assert.doesNotMatch(ovenBlock, /g\.flash\s*=/); // eventos térmicos sin flash
  assert.match(abilities, /p\.id==="pizza"\?5:14/); // L ≤5
  assert.match(abilities, /gentleAurora\|\|p\.id==="pizza" \? 5/); // U ≤5
  assert.match(abilities, /venting&&index!==1/);
  const game = read("game.js");
  const sync = game.slice(game.indexOf("function syncPizzaHud"), game.indexOf("function drawHudAvatar"));
  assert.doesNotMatch(sync, /innerHTML/);
  assert.match(game, /tickOven\(game,\{ventHeld:!!keys\.k\}\)/);
  assert.match(game, /oven-slot/);
  const input = read("engine/input.js");
  assert.match(input, /holdPower\(key, "keyboard:" \+ key, true\)/);
  assert.match(input, /holdPower\(key, "keyboard:" \+ key, false\); \/\/ limpia aunque !canAct\(\)/);
  assert.match(input, /holdPower\(key, "pointer:" \+ event\.pointerId, true\)/);
  const css = read("hud.css");
  assert.match(css, /ovenPulse 1\.25s/);
  assert.match(css, /ovenTremble \.5s/); // temblor 2 Hz máx, ninguna animación <0,5 s
  const catalog = read("systems/ability-catalog.js");
  assert.match(catalog, /pepperoni: \{ name: "Disco pepperoni", key: "J", cd: 620/);
  assert.match(catalog, /cheese: \{ name: "Hilo de queso", key: "K", cd: 1600/);
  assert.match(catalog, /oven: \{ name: "Horno total", key: "L", cd: 6500/);
  const audio = read("engine/audio.js");
  for (const name of ["pizzaMotif", "ovenBell", "ventWhistle", "overheatWarn", "steamBurst", "doughSlump", "cheeseStretch"])
    assert.match(audio, new RegExp(name + ":"));
  assert.match(audio, /N\(-12\), N\(-8\), N\(-5\)/); // La–Do#–Mi
});
