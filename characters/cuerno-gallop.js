// cuerno-gallop.mjs — PERSONAJE Cuerno (Project Ohana), módulo puro.
//
// Implementa la §2 y la parte de personaje de la §7 de
// ohana-revoluciones/nacar-cuerno-frita-pizza/02-cuerno.md:
//   · galope transversal de 4 tiempos, offsets [0, .12, .50, .62]
//   · dos suspensiones por ciclo (recogida ~.30, extendida ~.80)
//   · stretch/bob/lean/headPitch continuos, proporcionales a speedNorm
//   · crin/cola/orejas con lag de fase por hebra
//   · hoofEvents en los apoyos cercanos (.12/.62) para polvo + sonido
//   · poses idle / rest / provocación visibles en ≤1,2 s
//   · identidad de movimiento por forma (§2.6) y reduceMotion
//
// Contrato: sin DOM, sin aleatorios, sin Date, sin estado global.
// Mismas entradas -> mismas salidas. Testeable en Node (node:test).
//
// Convenciones de unidades/signos (pensadas para enchufar en el arte vivo
// characters/art/cuerno-v373.js, origen en cascos, mirando a la derecha):
//   · phase: ciclos de galope 0..1 (0 = apoyo trasera lejana). El rig da
//     radianes acumulados: usar phaseFromRigRadians(pose.phase).
//   · bob: unidades de arte `u` (negativo = hacia arriba, como el bob
//     actual de drawForm). El arte hace ctx.translate(0, g.bob * u).
//   · lean / headPitch / earAngle / tailSwing / mane[].angle: radianes
//     listos para ctx.rotate (positivo = horario en canvas).
//   · legSwing[i]: radianes para el parámetro `swing` de leg() del arte
//     vivo (positivo = casco hacia delante).
//   · stretchX/stretchY: factores para ctx.scale.
//   · form: 1..5 (1 Cuernín … 5 Cuerno Eclipse). OJO: draw() del arte vivo
//     usa pose.form 0..4; al enchufar pasar f + 1 (ver README).

const TAU = Math.PI * 2;

/** Orden fijo de patas en todos los arrays de salida. */
export const LEG_NAMES = Object.freeze([
  "hindFar",   // trasera lejana
  "hindNear",  // trasera cercana
  "foreFar",   // delantera lejana
  "foreNear",  // delantera cercana
]);

/** Fase del ciclo en la que apoya cada pata (§2.1). 4 tiempos, no diagonales. */
export const GALLOP_OFFSETS = Object.freeze([0, 0.12, 0.5, 0.62]);

/** Apoyos que emiten polvo/sonido (§2.4): solo el par cercano, ritmo 2+2. */
export const HOOF_EVENT_PHASES = Object.freeze([0.12, 0.62]);

/** Centros de las dos suspensiones del ciclo (§2.1). */
export const SUSPENSION = Object.freeze({ gathered: 0.3, extended: 0.8 });

/** Fracción del ciclo en apoyo por pata; el avance (swing) es el 40 %
 *  restante: avance rápido en suspensión, retroceso lento en apoyo (§2.1). */
export const STANCE_FRACTION = 0.6;

/** Duraciones de pose (§2.5/§7.2): flourish 66 frames = 1,1 s a 60 Hz. */
export const FLOURISH_SEC = 1.1;
export const PROVOCATION_SEC = 1.2;
export const REST_AFTER_IDLE_SEC = 6;
export const REST_RISE_SEC = 0.25;
export const START_CROUCH_SEC = 0.18;
export const STOP_SKID_SEC = 0.25;

/**
 * Identidad de movimiento por forma (§2.6): no solo tamaño.
 *  freqMul        multiplicador de frecuencia de galope (F5 ×1,15, §2.1)
 *  suspensionMul  exageración de squash/stretch (F1 torpe y exagerado)
 *  swingMul       amplitud de zancada
 *  hoofGainDb     volumen relativo de cascos (F5 silencioso, -6 dB)
 *  levitatePx     prance levitante (F4/F5; §2.5.5 dice 6 px en F5)
 *  wingFan        alas en abanico al encabritarse (F4/F5, §2.5.7)
 *  curledRest     descanso acurrucado de potrito (F1/F2, §2.5.6)
 */
export const CUERNO_FORM_IDENTITY = Object.freeze([
  Object.freeze({
    form: 1, name: "Cuernín · Semilla", epithet: "El brote que galopa",
    signature: "Trote torpe, suspensión exagerada, tropieza al frenar",
    evoLine: "¡Tengo patas! ¡Cuatro! ¡A estrenarlas!",
    freqMul: 0.92, suspensionMul: 1.18, swingMul: 0.82, hoofGainDb: 0,
    levitatePx: 0, wingFan: 0, curledRest: true,
  }),
  Object.freeze({
    form: 2, name: "Destello · Naciente", epithet: "La primera luz que corre",
    signature: "Galope limpio, estela corta de destellos",
    evoLine: "El alba llega antes si la persigues.",
    freqMul: 1, suspensionMul: 1.05, swingMul: 0.95, hoofGainDb: 0,
    levitatePx: 0, wingFan: 0, curledRest: true,
  }),
  Object.freeze({
    form: 3, name: "Kirín Aurora", epithet: "El puente entre dos cielos",
    signature: "Escamas que refractan al galopar, doble salto arcoíris",
    evoLine: "Cruzo el cielo sin pedir permiso.",
    freqMul: 1.04, suspensionMul: 1, swingMul: 1.05, hoofGainDb: -1,
    levitatePx: 0, wingFan: 0, curledRest: false,
  }),
  Object.freeze({
    form: 4, name: "Serafín Aurora", epithet: "La vela que no se apaga",
    signature: "Alas-vela que reman en suspensión, prance levitante",
    evoLine: "Que nadie se pierda: yo alumbro el camino.",
    freqMul: 1.09, suspensionMul: 0.98, swingMul: 1.08, hoofGainDb: -3,
    levitatePx: 4, wingFan: 1, curledRest: false,
  }),
  Object.freeze({
    form: 5, name: "Cuerno Eclipse", epithet: "La noche que eligió galopar",
    signature: "Galope silencioso, corona creciente, estela de estrellas",
    evoLine: "No tapo el sol. Le doy un respiro.",
    freqMul: 1.15, suspensionMul: 1, swingMul: 1.1, hoofGainDb: -6,
    levitatePx: 6, wingFan: 1, curledRest: false,
  }),
]);

// ---------------------------------------------------------------- utilidades

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const finite = (v, fallback = 0) => (Number.isFinite(v) ? v : fallback);
const frac = (v) => v - Math.floor(v);
const lerp = (a, b, k) => a + (b - a) * k;
const smoothstep = (a, b, v) => {
  const k = clamp((v - a) / (b - a), 0, 1);
  return k * k * (3 - 2 * k);
};
/** Campana suave 0..1 centrada en `center` (en ciclos), semiancho `half`. */
const bump = (phase, center, half = 0.16) => {
  let d = Math.abs(frac(phase) - center);
  d = Math.min(d, 1 - d);
  if (d >= half) return 0;
  const c = Math.cos((d / half) * (Math.PI / 2));
  return c * c;
};
/** Envolvente 0->1->0 sobre t en [start, end]; 0 fuera. */
const envelope = (t, start, end) => {
  if (!(t > start && t < end)) return 0;
  return Math.sin(((t - start) / (end - start)) * Math.PI);
};

/** Identidad de una forma 1..5 (fuera de rango se acota, nunca explota). */
export function cuernoFormIdentity(form = 1) {
  const f = clamp(Math.round(finite(form, 1)), 1, 5);
  return CUERNO_FORM_IDENTITY[f - 1];
}

/** El rig acumula fase en radianes (rig.js: phase += …); aquí ciclos 0..1. */
export function phaseFromRigRadians(radians) {
  return frac(finite(radians) / TAU);
}

/** Frecuencia de galope en Hz (§2.1): 1,6 al arranque -> 3,0 a fondo. */
export function gallopFrequencyHz(speedNorm = 0, form = 1) {
  const sn = clamp(finite(speedNorm), 0, 1);
  return (1.6 + 1.4 * sn) * cuernoFormIdentity(form).freqMul;
}

/** Avanza la fase (ciclos) dt segundos a la frecuencia de la velocidad. */
export function advanceGallopPhase(phase, dtSec, speedNorm = 0, form = 1) {
  const dt = clamp(finite(dtSec), 0, 0.25); // un frame perdido no teletransporta
  return frac(finite(phase) + dt * gallopFrequencyHz(speedNorm, form));
}

/**
 * ¿Se cruzó la fase `target` al avanzar de prev a curr (ciclos, con wrap)?
 * Intervalo (prev, curr]: el evento salta una sola vez por cruce.
 */
export function crossedPhase(prev, curr, target) {
  const p = frac(finite(prev));
  const c = frac(finite(curr));
  const t = frac(finite(target));
  if (p === c) return false;
  return p < c ? t > p && t <= c : t > p || t <= c;
}

// ------------------------------------------------------------------- galope

/**
 * Pose completa de galope para una fase del ciclo.
 *
 * @param {object} o
 * @param {number} o.phase        ciclos 0..1 (cualquier finito; se envuelve)
 * @param {number} [o.prevPhase]  fase del frame anterior; sin ella no hay
 *                                hoofEvents (nunca eventos espurios al nacer)
 * @param {number} [o.speedNorm]  0..1 velocidad normalizada (pose.speed del rig)
 * @param {number} [o.form]       1..5
 * @param {boolean} [o.air]       en el aire (salto): sin eventos de casco,
 *                                cola en abanico, patas recogidas en tijera
 * @param {boolean} [o.reduceMotion] amplitudes ×0,25, sin suspensión exagerada
 * @param {number} [o.maneStrands]  mechones de crin a calcular (def. 5)
 * @param {number} [o.tailStrands]  hebras de cola a calcular (def. 4)
 */
export function cuernoGallopPose(o = {}) {
  const phase = frac(finite(o.phase));
  const sn = clamp(finite(o.speedNorm), 0, 1);
  const id = cuernoFormIdentity(o.form);
  const air = o.air === true;
  const reduced = o.reduceMotion === true;
  // §2.1: en reduceMotion la amplitud va ×0,25. La información (qué pata
  // apoya, eventos) se conserva; lo que se apaga es la exageración.
  const motion = reduced ? 0.25 : 1;
  const drive = 0.35 + 0.65 * sn; // a velocidad baja, trote amable

  // --- patas: 4 tiempos. legPhase 0 = instante de apoyo de esa pata.
  const amp = lerp(0.38, 1.02, sn) * id.swingMul * (reduced ? 0.55 : 1);
  const legPhase = [];
  const legSwing = [];
  const legLift = [];
  const legStance = [];
  for (let i = 0; i < 4; i++) {
    const p = frac(phase - GALLOP_OFFSETS[i]);
    legPhase.push(p);
    if (air) {
      // En el aire: tijera recogida (delanteras adelante, traseras atrás).
      legSwing.push((i < 2 ? -0.55 : 0.65) * drive * (reduced ? 0.6 : 1));
      legLift.push(0.8);
      legStance.push(false);
    } else if (p < STANCE_FRACTION) {
      // Apoyo (60 % del ciclo): retroceso lento +A -> -A, casco en el suelo.
      const k = p / STANCE_FRACTION;
      legSwing.push(amp * Math.cos(k * Math.PI));
      legLift.push(0);
      legStance.push(true);
    } else {
      // Avance (40 %): retorno rápido -A -> +A con el casco levantado.
      const k = (p - STANCE_FRACTION) / (1 - STANCE_FRACTION);
      legSwing.push(-amp * Math.cos(k * Math.PI));
      legLift.push(Math.sin(k * Math.PI) * (0.45 + 0.55 * sn));
      legStance.push(false);
    }
  }

  // --- suspensiones y squash/stretch continuo (§2.1)
  const gathered = bump(phase, SUSPENSION.gathered, 0.2);
  const extended = bump(phase, SUSPENSION.extended, 0.2);
  // s=+1 suspensión extendida (estirado 1,08×/0,94y), s=-1 recogida
  // (0,94×/1,06y). coseno centrado en .80 para que los extremos caigan
  // exactamente en las suspensiones de la tabla §2.1.
  const s = Math.cos((phase - SUSPENSION.extended) * TAU)
    * drive * id.suspensionMul * motion;
  const stretchX = clamp(1 + (s > 0 ? 0.08 * s : 0.06 * s), 0.92, 1.1);
  const stretchY = clamp(1 - 0.06 * s, 0.92, 1.08);

  // --- bob: dos impulsos por ciclo, máximo en suspensión extendida.
  // (La fórmula literal de §2.1 desplaza los picos a .05/.55; la tabla de
  // la misma sección pide bob máximo en .80, y manda la tabla.)
  const bob = -(extended + 0.6 * gathered) * 3.2 * sn * motion;

  // --- inclinación de crucero (§2.1): 0,06 + 0,05·speedNorm, pivote en
  // cascos. Signo listo para ctx.rotate: negativo = pecho levantado, como
  // el rotate(-.022+…) actual del arte vivo. Oscila con el ciclo.
  const lean = -((0.06 + 0.05 * sn) * (reduced ? 0.5 : 1)
    + Math.sin((phase - SUSPENSION.extended) * TAU) * 0.02 * sn * motion);

  // --- cabeceo contrafase (§2.1): cuello abajo en apoyo delantero
  // (.50–.62, positivo = morro abajo), arriba y estirado en suspensión.
  const headPitch = 0.1 * sn * motion
    * (bump(phase, 0.56, 0.18) - bump(phase, SUSPENSION.extended, 0.18));
  const headReach = extended * sn * motion; // 0..1 estirar el cuello al frente

  // --- crin (§2.2): lag i·0,09 ciclos, amplitud creciente hacia la punta;
  // a speedNorm>0,8 los mechones se alinean en bandera (ángulo -0,5 rad).
  const flag = smoothstep(0.8, 1, sn);
  const maneCount = clamp(Math.round(finite(o.maneStrands, 5)), 1, 12);
  const mane = [];
  const maneLag = [];
  for (let i = 0; i < maneCount; i++) {
    const lag = i * 0.09;
    const k = maneCount === 1 ? 1 : i / (maneCount - 1);
    const wave = Math.sin((phase - lag) * TAU)
      * (0.25 + 0.75 * k) * (1 - flag) * motion;
    // En suspensión extendida la crin se levanta; en recogida cae al cuello.
    const lift = (-0.35 * extended + 0.2 * gathered) * sn * motion;
    maneLag.push(lag);
    mane.push(Object.freeze({
      lagCycles: lag,
      phase: frac(phase - lag),
      wave,                                            // -1..1, ×u en el arte
      angle: lerp(wave * 0.35 + lift, -0.5, flag),     // rad para rotate
      flag,
    }));
  }

  // --- cola (§2.2): resorte con lag; se abre en abanico en el aire.
  const tailLag = 0.18;
  const tailCount = clamp(Math.round(finite(o.tailStrands, 4)), 1, 12);
  const tailStrands = [];
  for (let i = 0; i < tailCount; i++) {
    const lag = tailLag + i * 0.05;
    tailStrands.push(Object.freeze({
      lagCycles: lag,
      wave: Math.sin((phase - lag) * TAU) * (0.4 + 0.6 * (i / Math.max(1, tailCount - 1))) * motion,
    }));
  }
  const tail = Object.freeze({
    lagCycles: tailLag,
    swing: Math.sin((phase - tailLag) * TAU) * 0.3 * (0.3 + 0.7 * sn) * motion,
    lift: clamp(extended * sn + (air ? 0.7 : 0), 0, 1) * (reduced ? 0.4 : 1),
    fan: air ? 1 : extended * 0.6, // 0..1 apertura en abanico
    strands: Object.freeze(tailStrands),
  });

  // --- orejas (§2.2): plegadas atrás ∝ speedNorm.
  const earFold = Math.pow(sn, 1.2);
  const earAngle = -0.85 * earFold * (reduced ? 0.5 : 1);

  // --- eventos de casco (§2.4): polvo/sonido solo en apoyos cercanos.
  const hoofEvents = [];
  const supportEvents = [];
  if (o.prevPhase !== undefined && o.prevPhase !== null && !air && sn > 0.02) {
    for (let i = 0; i < 4; i++) {
      if (crossedPhase(o.prevPhase, phase, GALLOP_OFFSETS[i])) {
        const ev = Object.freeze({
          type: "hoof",
          leg: LEG_NAMES[i],
          legIndex: i,
          phase: GALLOP_OFFSETS[i],
          strength: sn,
          gainDb: id.hoofGainDb,
        });
        supportEvents.push(ev);
        if (HOOF_EVENT_PHASES.includes(GALLOP_OFFSETS[i])) hoofEvents.push(ev);
      }
    }
  }

  return Object.freeze({
    phase,
    speedNorm: sn,
    form: id.form,
    freqHz: gallopFrequencyHz(sn, id.form),
    legPhase: Object.freeze(legPhase),
    legSwing: Object.freeze(legSwing),
    legLift: Object.freeze(legLift),
    legStance: Object.freeze(legStance),
    suspension: Object.freeze({
      gathered,
      extended,
      airborne: Math.max(gathered, extended),
      kind: extended > 0.5 ? "extended" : gathered > 0.5 ? "gathered" : null,
    }),
    stretchX,
    stretchY,
    bob,
    lean,
    headPitch,
    headReach,
    mane: Object.freeze(mane),
    maneLag: Object.freeze(maneLag),
    maneFlag: flag,
    tail,
    tailSwing: tail.swing,
    tailLift: tail.lift,
    earFold,
    earAngle,
    hoofEvents: Object.freeze(hoofEvents),
    supportEvents: Object.freeze(supportEvents),
    reduceMotion: reduced,
  });
}

/**
 * Arranque y frenada (§2.1): donde se siente el peso.
 * kind "start": 0,18 s de agachada de salida. kind "stop": derrape de
 * 0,25 s (solo con sentido si venía a >70 % de velocidad; el caller decide,
 * aquí la intensidad escala con speedNorm).
 */
export function gallopTransition(o = {}) {
  const kind = o.kind === "stop" ? "stop" : "start";
  const t = finite(o.tSec);
  const sn = clamp(finite(o.speedNorm, kind === "stop" ? 1 : 0.4), 0, 1);
  const motion = o.reduceMotion === true ? 0.3 : 1;
  const dur = kind === "start" ? START_CROUCH_SEC : STOP_SKID_SEC;
  const amount = envelope(t, 0, dur) * motion;
  return Object.freeze({
    kind,
    durationSec: dur,
    amount,
    done: t >= dur,
    crouch: kind === "start" ? amount : amount * 0.4,        // grupa baja 0..1
    skid: kind === "stop" ? amount * sn : 0,                 // derrape 0..1
    forePlant: kind === "stop" ? amount : 0,                 // delanteras clavadas
    croupYaw: kind === "stop" ? 0.08 * amount * sn : 0,      // grupa cruzada, rad
    lean: kind === "start" ? 0.05 * amount : -0.07 * amount * sn,
    dust: kind === "stop" ? amount * sn : amount * 0.4,      // nube lateral 0..1
    shortStride: kind === "start" ? amount : 0,              // 1ª zancada corta
  });
}

// ------------------------------------------------------------- poses (§2.5)

// Campos comunes de pose para que el arte sume sin ramificar por nombre.
function poseBase(name, durationSec) {
  return {
    name, durationSec, amount: 0, done: false,
    paw: 0, rear: 0, headPitch: 0, headDrop: 0, legFold: 0, breath: 0,
    snort: 0, sneeze: 0, sneezeStars: 0, bow: 0, prance: 0, wingFan: 0,
    earFold: 0, earToward: 0, lying: 0, curled: 0, zzz: 0, maneShake: 0,
    levitatePx: 0, stretchX: 1, stretchY: 1, bob: 0,
  };
}

/** Banco de flourishes idle (§2.5.1–5), en orden de rotación. */
export const IDLE_GESTURES = Object.freeze(["paw", "toss", "sneeze", "bow", "prance"]);

/**
 * Un flourish concreto, tSec desde que empieza. Dura FLOURISH_SEC (1,1 s)
 * y es visible desde el primer instante: amount > 0 para todo t en (0, 1,1).
 */
export function cuernoFlourishPose(o = {}) {
  const gesture = IDLE_GESTURES.includes(o.gesture) ? o.gesture : "paw";
  const t = finite(o.tSec);
  const id = cuernoFormIdentity(o.form);
  const reduced = o.reduceMotion === true;
  const motion = reduced ? 0.35 : 1;
  const p = poseBase(gesture, FLOURISH_SEC);
  p.amount = envelope(t, 0, FLOURISH_SEC) * motion;
  p.done = t >= FLOURISH_SEC;
  p.breath = Math.sin(t * TAU * 0.3) * 0.015; // respiro siempre, también reduced
  if (p.done || t <= 0) return Object.freeze(p);

  if (gesture === "paw") {
    // Escarbar: dos rascadas en 0,7 s, oreja hacia el jugador. «¿Vamos?»
    p.paw = Math.abs(Math.sin((t / 0.7) * Math.PI * 2)) * envelope(t, 0, 0.85) * motion;
    p.earToward = envelope(t, 0, FLOURISH_SEC);
    p.headPitch = 0.12 * p.amount;
    p.headDrop = 0.4 * p.amount;
  } else if (gesture === "toss") {
    // Cabeceo + resoplido: su firma. prrrf entre 0,3 y 1,0 s.
    p.headPitch = -0.28 * envelope(t, 0.05, 0.75) * motion
      + 0.14 * envelope(t, 0.55, FLOURISH_SEC) * motion;
    p.snort = envelope(t, 0.3, 1.0);
    p.maneShake = Math.sin(t * TAU * 3) * envelope(t, 0.1, 0.8) * motion;
    p.earFold = 0.4 * p.amount;
  } else if (gesture === "sneeze") {
    // Estornudo de luz: inhala (morro arriba), estornuda 3 estrellitas.
    p.headPitch = -0.2 * envelope(t, 0, 0.55) * motion
      + 0.3 * envelope(t, 0.5, 0.8) * motion;
    p.sneeze = envelope(t, 0.5, 0.95);
    p.sneezeStars = reduced ? 1 : 3;
    p.earFold = envelope(t, 0.45, 0.9);
  } else if (gesture === "bow") {
    // Reverencia: cuello abajo, pata adelantada. Su saludo.
    p.bow = envelope(t, 0, FLOURISH_SEC) * motion;
    p.headPitch = 0.34 * p.bow;
    p.headDrop = p.bow;
    p.paw = 0.55 * p.bow; // pata adelantada, sin rascar
    p.earToward = p.amount;
  } else if (gesture === "prance") {
    // Trote en el sitio 1 s, crin al aire; F4/F5 levitan.
    const beat = Math.sin(t * TAU * 2.2);
    p.prance = envelope(t, 0, 1.0) * motion;
    p.paw = Math.max(0, beat) * p.prance;
    p.bob = reduced ? 0 : -Math.abs(beat) * 1.6 * p.prance;
    p.headPitch = -0.12 * p.prance;
    p.maneShake = beat * 0.5 * p.prance;
    p.levitatePx = id.levitatePx * p.prance;
    p.wingFan = id.wingFan * p.prance;
  }
  return Object.freeze(p);
}

/**
 * Pose idle según el tiempo parado. Garantía §2.5: la primera pose empieza
 * en t=0 (visible ≤1,2 s tras parar, sin esperar al ciclo de 300 frames
 * actual). Después rota flourishes cada ~3,5 s y a los 6 s pasa a rest.
 * seed elige el primer gesto (determinista, p. ej. flourishN del rig).
 */
export function cuernoIdlePose(o = {}) {
  const t = Math.max(0, finite(o.tSec));
  const seed = Math.abs(Math.round(finite(o.seed)));
  if (t >= REST_AFTER_IDLE_SEC) {
    return cuernoRestPose({ ...o, tSec: t - REST_AFTER_IDLE_SEC });
  }
  const cycle = 3.5;
  const index = Math.floor(t / cycle);
  const local = t - index * cycle;
  if (local < FLOURISH_SEC) {
    return cuernoFlourishPose({
      ...o,
      gesture: IDLE_GESTURES[(seed + index) % IDLE_GESTURES.length],
      tSec: local,
    });
  }
  // Entre flourishes: respiro y oreja atenta, sin quedarse congelado.
  const p = poseBase("idle", cycle);
  p.breath = Math.sin(t * TAU * 0.3) * 0.02;
  p.earToward = 0.5 + 0.5 * Math.sin(t * TAU * 0.14);
  p.headPitch = Math.sin(t * TAU * 0.11) * 0.03 * (o.reduceMotion === true ? 0.3 : 1);
  return Object.freeze(p);
}

/**
 * Descanso (§2.5.6): decúbito esternal, patas plegadas, respiro lento
 * (pecho ±3 %), una «z» de luz cada 2 s. F1/F2 se acurrucan de potrito.
 * wakeProgress 0..1: levantarse en REST_RISE_SEC con sacudida de crin
 * (el caller avanza wakeProgress = dtAcumulado / 0,25 al recibir input).
 */
export function cuernoRestPose(o = {}) {
  const t = Math.max(0, finite(o.tSec));
  const id = cuernoFormIdentity(o.form);
  const reduced = o.reduceMotion === true;
  const wake = clamp(finite(o.wakeProgress), 0, 1);
  const settle = smoothstep(0, 0.6, t); // tumbarse no es un interruptor
  const lying = settle * (1 - wake);
  const p = poseBase("rest", Infinity);
  p.amount = lying;
  p.lying = lying;
  p.legFold = lying;
  p.curled = id.curledRest ? lying : 0;
  p.headDrop = lying * (id.curledRest ? 1 : 0.8);
  p.headPitch = 0.3 * lying;
  p.breath = Math.sin(t * TAU * 0.22) * 0.03 * (0.4 + 0.6 * lying);
  p.zzz = lying > 0.8 && !reduced ? envelope(t % 2, 0, 1.2) : 0;
  p.earToward = lying * (0.5 + 0.5 * Math.sin(t * TAU * 0.09)); // oreja a los ruidos
  p.maneShake = wake > 0 && wake < 1
    ? Math.sin(wake * TAU * 2) * (1 - wake) * (reduced ? 0.3 : 1)
    : 0;
  p.done = wake >= 1;
  return Object.freeze(p);
}

/**
 * Provocación / emote (§2.5.7), total PROVOCATION_SEC = 1,2 s:
 * escarba -> resopla -> encabritada corta (0,4 s) -> cabeceo
 * «a que no me pillas». F4/F5 abren las alas en abanico al encabritarse.
 */
export function cuernoProvocationPose(o = {}) {
  const t = finite(o.tSec);
  const id = cuernoFormIdentity(o.form);
  const reduced = o.reduceMotion === true;
  const motion = reduced ? 0.35 : 1;
  const p = poseBase("provocation", PROVOCATION_SEC);
  p.done = t >= PROVOCATION_SEC;
  if (p.done || t <= 0) return Object.freeze(p);
  p.amount = envelope(t, 0, PROVOCATION_SEC) * motion;
  p.paw = Math.abs(Math.sin((t / 0.35) * Math.PI)) * envelope(t, 0, 0.4) * motion;
  p.snort = envelope(t, 0.3, 0.6);
  p.rear = envelope(t, 0.45, 0.85) * (reduced ? 0.35 : 1); // encabritada 0,4 s
  p.wingFan = id.wingFan * p.rear;
  p.headPitch = -0.3 * p.rear + 0.22 * envelope(t, 0.8, PROVOCATION_SEC) * motion;
  p.maneShake = Math.sin(t * TAU * 2.5) * envelope(t, 0.45, 1.1) * motion;
  p.earToward = envelope(t, 0, PROVOCATION_SEC);
  p.levitatePx = id.levitatePx * p.rear * 0.5;
  return Object.freeze(p);
}
