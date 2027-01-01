// Tests guardián del personaje Cuerno (estilo §7.3.2 de la spec).
// Ejecutar: node --test cuerno-gallop.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  GALLOP_OFFSETS, HOOF_EVENT_PHASES, LEG_NAMES, IDLE_GESTURES,
  FLOURISH_SEC, PROVOCATION_SEC, REST_AFTER_IDLE_SEC,
  cuernoGallopPose, gallopTransition, gallopFrequencyHz,
  advanceGallopPhase, phaseFromRigRadians, crossedPhase,
  cuernoFormIdentity, cuernoFlourishPose, cuernoIdlePose,
  cuernoRestPose, cuernoProvocationPose,
} from "../characters/cuerno-gallop.js";

const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;
const full = (phase, extra = {}) =>
  cuernoGallopPose({ phase, speedNorm: 1, form: 3, ...extra });

test("offsets: 4 tiempos distintos y en orden, no pares diagonales", () => {
  assert.deepEqual([...GALLOP_OFFSETS], [0, 0.12, 0.5, 0.62]);
  assert.equal(new Set(GALLOP_OFFSETS).size, 4);
  for (let i = 1; i < 4; i++) assert.ok(GALLOP_OFFSETS[i] > GALLOP_OFFSETS[i - 1]);
  // El trote diagonal viejo sincronizaba hindFar=foreNear y hindNear=foreFar.
  assert.notEqual(GALLOP_OFFSETS[0], GALLOP_OFFSETS[3]);
  assert.notEqual(GALLOP_OFFSETS[1], GALLOP_OFFSETS[2]);
  assert.deepEqual([...LEG_NAMES], ["hindFar", "hindNear", "foreFar", "foreNear"]);
  assert.deepEqual([...HOOF_EVENT_PHASES], [0.12, 0.62]);
});

test("legPhase es 0 en el apoyo de cada pata y legStance lo marca", () => {
  for (let i = 0; i < 4; i++) {
    const g = full(GALLOP_OFFSETS[i]);
    assert.ok(near(g.legPhase[i], 0), `pata ${i}`);
    assert.equal(g.legStance[i], true);
    assert.equal(g.legLift[i], 0);
    // Al apoyar, el casco llega adelantado (swing máximo positivo).
    assert.ok(g.legSwing[i] > 0.9, `swing pata ${i}: ${g.legSwing[i]}`);
  }
});

test("swing asimétrico: avance (40%) más rápido que retroceso en apoyo (60%)", () => {
  // Derivada numérica de una pata en mitad de apoyo vs mitad de avance.
  const d = 0.001;
  const swingAt = (phase) => full(phase).legSwing[0];
  const stanceRate = Math.abs(swingAt(0.3 + d) - swingAt(0.3 - d)) / (2 * d);
  const swingRate = Math.abs(swingAt(0.8 + d) - swingAt(0.8 - d)) / (2 * d);
  assert.ok(swingRate > stanceRate * 1.4, `${swingRate} vs ${stanceRate}`);
  // En avance el casco se levanta; en apoyo no.
  assert.ok(full(0.8).legLift[0] > 0.9);
  assert.equal(full(0.3).legLift[0], 0);
});

test("suspensión extendida en .80: stretchX>1.05, stretchY<1, bob máximo", () => {
  const g = full(0.8);
  assert.equal(g.suspension.kind, "extended");
  assert.ok(g.suspension.extended > 0.99);
  assert.ok(g.stretchX > 1.05, `stretchX ${g.stretchX}`);
  assert.ok(g.stretchY < 0.96, `stretchY ${g.stretchY}`);
  assert.ok(g.bob < -3, `bob ${g.bob}`); // -3,2u a fondo
  assert.ok(g.headReach > 0.99);
});

test("suspensión recogida en .30: squash stretchX<0.97, stretchY>1", () => {
  const g = full(0.3);
  assert.equal(g.suspension.kind, "gathered");
  assert.ok(g.stretchX < 0.97, `stretchX ${g.stretchX}`);
  assert.ok(g.stretchY > 1.03, `stretchY ${g.stretchY}`);
  // Segundo impulso de bob, menor que el de la extendida (0,6×).
  assert.ok(g.bob < -1.5 && g.bob > full(0.8).bob);
});

test("stretch/bob/lean/headPitch escalan con speedNorm", () => {
  const slow = cuernoGallopPose({ phase: 0.8, speedNorm: 0.15, form: 3 });
  const fast = full(0.8);
  assert.ok(slow.stretchX < fast.stretchX);
  assert.ok(Math.abs(slow.bob) < Math.abs(fast.bob));
  assert.ok(Math.abs(slow.lean) < Math.abs(fast.lean));
  // Lean de crucero §2.1: magnitud base 0,06+0,05·sn (signo rotate: negativo).
  assert.ok(Math.abs(full(0.55).lean) > 0.08);
  // Cabeceo: morro abajo en apoyo delantero, arriba en suspensión.
  assert.ok(full(0.56).headPitch > 0.08, `${full(0.56).headPitch}`);
  assert.ok(full(0.8).headPitch < -0.08, `${full(0.8).headPitch}`);
  assert.equal(cuernoGallopPose({ phase: 0.56, speedNorm: 0 }).headPitch, 0);
});

test("frecuencia 1,6->3,0 Hz y forma 5 ×1,15; avance de fase con wrap", () => {
  assert.ok(near(gallopFrequencyHz(0, 2), 1.6));
  assert.ok(near(gallopFrequencyHz(1, 2), 3.0));
  assert.ok(near(gallopFrequencyHz(1, 5), 3.0 * 1.15));
  assert.ok(gallopFrequencyHz(0.5, 3) > gallopFrequencyHz(0.2, 3));
  const p = advanceGallopPhase(0.97, 1 / 60, 1, 2);
  assert.ok(p >= 0 && p < 1 && near(p, 0.97 + 3 / 60 - 1));
  assert.ok(near(phaseFromRigRadians(Math.PI), 0.5));
  assert.ok(near(phaseFromRigRadians(Math.PI * 5), 0.5));
});

test("crin: lag creciente i·0,09, amplitud a la punta, bandera a fondo", () => {
  const g = cuernoGallopPose({ phase: 0.25, speedNorm: 0.5, form: 3, maneStrands: 5 });
  assert.deepEqual([...g.maneLag], [0, 0.09, 0.18, 0.27, 0.36]);
  assert.equal(g.maneFlag, 0);
  // La punta se mueve más que la raíz (misma fase de onda: buscar el máximo).
  let rootMax = 0, tipMax = 0;
  for (let ph = 0; ph < 1; ph += 0.01) {
    const m = cuernoGallopPose({ phase: ph, speedNorm: 0.5, form: 3 }).mane;
    rootMax = Math.max(rootMax, Math.abs(m[0].wave));
    tipMax = Math.max(tipMax, Math.abs(m[4].wave));
  }
  assert.ok(tipMax > rootMax * 2, `${tipMax} vs ${rootMax}`);
  // A fondo: bandera, onda apagada y ángulo fijo -0,5 rad (§2.2).
  const flag = full(0.25);
  assert.equal(flag.maneFlag, 1);
  for (const strand of flag.mane) {
    assert.ok(near(strand.wave, 0));
    assert.ok(near(strand.angle, -0.5));
  }
});

test("cola con lag y abanico en el aire; orejas plegadas ∝ velocidad", () => {
  const g = full(0.8);
  assert.ok(g.tail.lagCycles > 0);
  assert.ok(g.tailLift > 0.9); // suspensión extendida levanta la cola
  const air = full(0.1, { air: true });
  assert.equal(air.tail.fan, 1);
  assert.ok(air.tailLift > 0.5);
  // Tijera en el aire: delanteras adelante, traseras atrás.
  assert.ok(air.legSwing[2] > 0 && air.legSwing[0] < 0);
  assert.equal(cuernoGallopPose({ speedNorm: 0 }).earFold, 0);
  assert.ok(cuernoGallopPose({ speedNorm: 0.5 }).earFold
    < cuernoGallopPose({ speedNorm: 1 }).earFold);
  assert.ok(full(0).earAngle < -0.8);
});

test("hoofEvents solo en cruces .12/.62 (polvo/sonido), supportEvents en los 4", () => {
  const step = (prev, curr, extra = {}) =>
    cuernoGallopPose({ phase: curr, prevPhase: prev, speedNorm: 0.9, form: 3, ...extra });
  assert.deepEqual(step(0.1, 0.14).hoofEvents.map((e) => e.leg), ["hindNear"]);
  assert.deepEqual(step(0.6, 0.65).hoofEvents.map((e) => e.leg), ["foreNear"]);
  // Apoyo lejano: hay supportEvent pero no hoofEvent (sin polvo).
  const far = step(0.48, 0.52);
  assert.deepEqual(far.supportEvents.map((e) => e.leg), ["foreFar"]);
  assert.equal(far.hoofEvents.length, 0);
  // Sin cruce, sin eventos; sin prevPhase, sin eventos espurios.
  assert.equal(step(0.2, 0.4).hoofEvents.length, 0);
  assert.equal(full(0.12).hoofEvents.length, 0);
  // Wrap de ciclo: cruzar 0,0 emite el apoyo trasero lejano una sola vez.
  const wrap = step(0.97, 0.03);
  assert.deepEqual(wrap.supportEvents.map((e) => e.leg), ["hindFar"]);
  assert.equal(step(0.12, 0.12).supportEvents.length, 0);
  // En el aire o casi parado no suenan cascos.
  assert.equal(step(0.1, 0.14, { air: true }).hoofEvents.length, 0);
  assert.equal(cuernoGallopPose({ phase: 0.14, prevPhase: 0.1, speedNorm: 0 })
    .hoofEvents.length, 0);
  // Un ciclo entero a pasos de frame emite exactamente 2 hoofEvents (2+2).
  let prev = 0, count = 0;
  for (let i = 1; i <= 60; i++) {
    count += step(prev, i / 60).hoofEvents.length;
    prev = i / 60;
  }
  assert.equal(count, 2);
});

test("crossedPhase: intervalo (prev, curr] con wrap", () => {
  assert.equal(crossedPhase(0.1, 0.12, 0.12), true);
  assert.equal(crossedPhase(0.12, 0.2, 0.12), false);
  assert.equal(crossedPhase(0.9, 0.1, 0.95), true);
  assert.equal(crossedPhase(0.9, 0.1, 0.5), false);
  assert.equal(crossedPhase(0.5, 0.5, 0.5), false);
});

test("reduceMotion acota amplitudes pero conserva la información", () => {
  const normal = full(0.8);
  const reduced = full(0.8, { reduceMotion: true });
  assert.ok(Math.abs(reduced.stretchX - 1) < Math.abs(normal.stretchX - 1) * 0.3);
  assert.ok(Math.abs(reduced.bob) <= Math.abs(normal.bob) * 0.25 + 1e-9);
  assert.ok(Math.abs(reduced.headPitch) < Math.abs(normal.headPitch));
  // Qué pata apoya y los eventos siguen ahí (es información, no movimiento).
  assert.deepEqual([...reduced.legStance], [...normal.legStance]);
  const ev = cuernoGallopPose({
    phase: 0.14, prevPhase: 0.1, speedNorm: 1, reduceMotion: true,
  });
  assert.equal(ev.hoofEvents.length, 1);
});

test("identidad por forma: 5 formas distintas con firma de movimiento", () => {
  const ids = [1, 2, 3, 4, 5].map(cuernoFormIdentity);
  assert.equal(new Set(ids.map((i) => i.name)).size, 5);
  assert.equal(new Set(ids.map((i) => i.signature)).size, 5);
  for (const id of ids) assert.ok(id.epithet && id.evoLine);
  // F1 suspensión exagerada, F5 galope silencioso y más frecuente.
  assert.ok(ids[0].suspensionMul > ids[2].suspensionMul);
  assert.equal(ids[4].hoofGainDb, -6);
  assert.ok(ids[4].freqMul > ids[3].freqMul);
  assert.equal(ids[4].levitatePx, 6);
  assert.ok(ids[0].curledRest && ids[1].curledRest && !ids[4].curledRest);
  assert.ok(ids[3].wingFan && ids[4].wingFan && !ids[2].wingFan);
  // Fuera de rango se acota.
  assert.equal(cuernoFormIdentity(0).form, 1);
  assert.equal(cuernoFormIdentity(99).form, 5);
  assert.equal(cuernoFormIdentity(NaN).form, 1);
  // La exageración de F1 se ve en la pose (con tope de seguridad).
  const f1 = cuernoGallopPose({ phase: 0.8, speedNorm: 1, form: 1 });
  assert.ok(f1.stretchX > full(0.8).stretchX && f1.stretchX <= 1.1);
});

test("arranque 0,18 s y derrape 0,25 s con envolvente cerrada", () => {
  const start = gallopTransition({ kind: "start", tSec: 0.09 });
  assert.ok(start.crouch > 0.9 && start.shortStride > 0.9 && !start.done);
  assert.equal(gallopTransition({ kind: "start", tSec: 0.18 }).done, true);
  assert.equal(gallopTransition({ kind: "start", tSec: 0 }).amount, 0);
  const stop = gallopTransition({ kind: "stop", tSec: 0.125, speedNorm: 1 });
  assert.ok(stop.skid > 0.9 && stop.forePlant > 0.9);
  assert.ok(near(stop.croupYaw, 0.08, 1e-6)); // grupa cruzada §2.1
  assert.ok(stop.dust > 0.9);
  assert.equal(gallopTransition({ kind: "stop", tSec: 0.25 }).done, true);
  // Derrape proporcional a la velocidad que traía.
  assert.ok(gallopTransition({ kind: "stop", tSec: 0.125, speedNorm: 0.3 }).skid
    < stop.skid);
});

test("idle: primera pose visible ≤1,2 s tras parar, para toda semilla", () => {
  for (let seed = 0; seed < IDLE_GESTURES.length; seed++) {
    let firstVisible = Infinity;
    for (let t = 0; t <= 1.2; t += 1 / 60) {
      if (cuernoIdlePose({ tSec: t, seed, form: 3 }).amount > 0.05) {
        firstVisible = t;
        break;
      }
    }
    assert.ok(firstVisible <= 1.2, `seed ${seed}: ${firstVisible}`);
    assert.ok(firstVisible < 0.2, `seed ${seed} tarda ${firstVisible}s`);
    assert.equal(cuernoIdlePose({ tSec: 0.5, seed }).name, IDLE_GESTURES[seed]);
  }
  // El flourish dura 1,1 s (66 frames) y luego respira sin congelarse.
  assert.ok(FLOURISH_SEC <= 1.2);
  assert.equal(cuernoFlourishPose({ gesture: "paw", tSec: FLOURISH_SEC }).done, true);
  const between = cuernoIdlePose({ tSec: 2, seed: 0 });
  assert.equal(between.name, "idle");
  assert.ok(Math.abs(between.breath) <= 0.02);
});

test("flourishes: cada gesto tiene su gesto firma dentro de 1,1 s", () => {
  const peak = (gesture, key, extra = {}) => {
    let m = 0;
    for (let t = 0; t <= FLOURISH_SEC; t += 1 / 120) {
      m = Math.max(m, Math.abs(cuernoFlourishPose({ gesture, tSec: t, ...extra })[key]));
    }
    return m;
  };
  assert.ok(peak("paw", "paw") > 0.9);
  assert.ok(peak("paw", "earToward") > 0.9);
  assert.ok(peak("toss", "snort") > 0.9);
  assert.ok(peak("toss", "headPitch") > 0.2);
  assert.ok(peak("sneeze", "sneeze") > 0.9);
  assert.equal(cuernoFlourishPose({ gesture: "sneeze", tSec: 0.7 }).sneezeStars, 3);
  assert.ok(peak("bow", "bow") > 0.9 && peak("bow", "headDrop") > 0.9);
  assert.ok(peak("prance", "prance") > 0.9 && peak("prance", "bob") > 1);
  // Prance levitante solo F4/F5; F5 levita 6 px (§2.5.5).
  assert.equal(peak("prance", "levitatePx", { form: 3 }), 0);
  assert.ok(peak("prance", "levitatePx", { form: 5 }) > 5);
  // reduceMotion: gesto presente pero acotado, sin bob.
  const r = cuernoFlourishPose({ gesture: "prance", tSec: 0.5, reduceMotion: true });
  assert.ok(r.amount > 0 && r.amount <= 0.35 && r.bob === 0);
});

test("rest tras 6 s idle: tumbado, respiro lento, zzz, acurrucado F1/F2", () => {
  assert.equal(cuernoIdlePose({ tSec: REST_AFTER_IDLE_SEC - 0.1 }).name !== "rest", true);
  const rest = cuernoIdlePose({ tSec: REST_AFTER_IDLE_SEC + 2, form: 1 });
  assert.equal(rest.name, "rest");
  assert.ok(rest.lying > 0.95 && rest.legFold > 0.95);
  assert.ok(rest.curled > 0.95); // potrito acurrucado
  const rest5 = cuernoRestPose({ tSec: 3, form: 5 });
  assert.ok(rest5.lying > 0.95 && rest5.curled === 0);
  // Respiro ±3 % y una z cada 2 s.
  let breathMax = 0, zzzMax = 0;
  for (let t = 0; t <= 4; t += 1 / 60) {
    const r = cuernoRestPose({ tSec: t, form: 3 });
    breathMax = Math.max(breathMax, Math.abs(r.breath));
    zzzMax = Math.max(zzzMax, r.zzz);
  }
  assert.ok(breathMax > 0.02 && breathMax <= 0.03);
  assert.ok(zzzMax > 0.9);
  // Levantarse: wakeProgress 0->1 en 0,25 s con sacudida de crin.
  const waking = cuernoRestPose({ tSec: 3, form: 3, wakeProgress: 0.25 });
  assert.ok(waking.lying < rest5.lying && Math.abs(waking.maneShake) > 0);
  const up = cuernoRestPose({ tSec: 3, form: 3, wakeProgress: 1 });
  assert.equal(up.lying, 0);
  assert.equal(up.done, true);
});

test("provocación completa en 1,2 s: escarba, resopla, encabrita, cabecea", () => {
  assert.ok(PROVOCATION_SEC <= 1.2);
  const peakIn = (key, a, b, extra = {}) => {
    let m = 0;
    for (let t = a; t <= b; t += 1 / 240) {
      m = Math.max(m, Math.abs(cuernoProvocationPose({ tSec: t, ...extra })[key]));
    }
    return m;
  };
  assert.ok(peakIn("paw", 0, 0.4) > 0.9);
  assert.ok(peakIn("snort", 0.3, 0.6) > 0.9);
  assert.ok(peakIn("rear", 0.45, 0.85) > 0.99); // encabritada de 0,4 s
  assert.ok(peakIn("headPitch", 0.8, 1.2) > 0.15);
  // Alas en abanico solo F4/F5 durante la encabritada.
  assert.equal(peakIn("wingFan", 0, 1.2, { form: 3 }), 0);
  assert.ok(peakIn("wingFan", 0, 1.2, { form: 5 }) > 0.99);
  // Cerrada: en 1,2 s todo a cero y done.
  const end = cuernoProvocationPose({ tSec: 1.2, form: 5 });
  assert.equal(end.done, true);
  assert.equal(end.rear, 0);
  assert.equal(end.amount, 0);
  // reduceMotion: encabritada acotada pero legible.
  assert.ok(peakIn("rear", 0, 1.2, { reduceMotion: true }) <= 0.35);
  assert.ok(peakIn("rear", 0, 1.2, { reduceMotion: true }) > 0.2);
});

test("entradas basura nunca producen NaN ni salen de rango", () => {
  const poses = [
    cuernoGallopPose(),
    cuernoGallopPose({ phase: NaN, speedNorm: Infinity, form: "x" }),
    cuernoGallopPose({ phase: -3.7, speedNorm: 42, maneStrands: 999 }),
    cuernoIdlePose({ tSec: NaN }),
    cuernoRestPose({ tSec: -5, wakeProgress: 99 }),
    cuernoProvocationPose({ tSec: Infinity }),
    gallopTransition({ kind: "???", tSec: NaN }),
  ];
  const walk = (v) => {
    if (typeof v === "number") assert.ok(Number.isFinite(v) || v === Infinity);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  poses.forEach(walk);
  const clamped = cuernoGallopPose({ phase: 0.8, speedNorm: 42 });
  assert.equal(clamped.speedNorm, 1);
  assert.ok(clamped.mane.length <= 12);
  // Determinismo: mismas entradas, misma salida.
  assert.deepEqual(full(0.37), full(0.37));
  assert.deepEqual(
    cuernoIdlePose({ tSec: 0.4, seed: 2 }),
    cuernoIdlePose({ tSec: 0.4, seed: 2 }),
  );
});
