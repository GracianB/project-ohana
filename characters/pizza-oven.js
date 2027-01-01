// PIZZA · HORNO ENCENDIDO · ohana-841 oleada S. Termómetro puro y
// determinista (sin DOM, sin Date.now, sin Math.random): sube peleando,
// baja esperando o al recibir daño. En tibio [30,70) todo es identidad:
// el balance actual de Pizza no cambia. Ventilar = mantener K en el suelo
// ≥400 ms (−20/s, suelo 45). Quemado a 100: 2,5 s de poder con drenaje y
// ventilación forzada a 45. Estado transitorio de sesión, nunca en save.

export const TEMP = Object.freeze({
  start: 35, coldBelow: 30, hotFrom: 70, warnFrom: 90, burnAt: 100,
  decayPerSec: 2.5, decayGraceMs: 2000,
  runGainPerSec: 1.5, runAfterMs: 1000,
  ventPerSec: 20, ventFloor: 45, ventWindupMs: 400, ventMinStart: 50,
  overheatMs: 2500, overheatDrainEveryMs: 1000, // 1 HP a 1 s y 2 s, suelo 1 HP
  recoveryMs: 1000, forcedVentRadius: 120,
  lockTemp: 85, lockMs: 6000,                 // U · HORNO REAL
  hurtThrottleMs: 500, coldThrottleMs: 1000,
  gains: Object.freeze({ jCast: 2, jHit: 6, jBounceHit: 4, kEnemy: 10,
    kPlatform: 6, kMiss: 0, linkJK: 8, h1: 5, h2: 5, h3: 8, hExtra: 2,
    bounce: 8, lCast: 25, iCast: 6, iHit: 6, iCatch: 8, orb: 12 }),
  losses: Object.freeze({ hurt: 12, coldWater: 15, basil: 10 }),
});

const MODS = Object.freeze({
  cold: Object.freeze({ dmg: .90, speed: .92, squash: .40, jBounces: -2, kReach: .75,  bounce: .80,  lRadius: 1,    inertia: 1 }),
  warm: Object.freeze({ dmg: 1,   speed: 1,   squash: 1,   jBounces: 0,  kReach: 1,    bounce: 1,    lRadius: 1,    inertia: 1 }),
  hot:  Object.freeze({ dmg: 1.20,speed: 1.08,squash: 1.15,jBounces: 2,  kReach: 1.15, bounce: 1.25, lRadius: 1.30, inertia: 1 }),
  burn: Object.freeze({ dmg: 1.40,speed: .80, squash: 1.20,jBounces: 2,  kReach: 1.15, bounce: 1.40, lRadius: 1.30, inertia: .60 }),
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a));

export function tempZone(temp) {
  const t = clamp(temp, 0, 100);
  return t >= 100 ? "burn" : t >= TEMP.hotFrom ? "hot"
       : t >= TEMP.coldBelow ? "warm" : "cold";
}
export function tempMods(temp) { return MODS[tempZone(temp)]; }

/** Daño térmico sin doble conteo con el flow de pw(p). Tibio = pw exacto. */
export function effectiveDamageMul(temp, flow = 1) {
  const z = tempZone(temp);
  const cap = (z === "hot" || z === "burn") ? 1.10 : 1.18;
  return MODS[z].dmg * clamp(flow, 1, cap);
}

/** Snapshot de kit al lanzar: el proyectil en vuelo no cambia después. */
export function kitSnapshot(temp, evo = 0, flow = 1) {
  const e = clamp(Math.floor(evo), 0, 4), m = tempMods(temp);
  return Object.freeze({
    zone: tempZone(temp), mods: m,
    dmgMul: effectiveDamageMul(temp, flow),       // × base · (1+.35e) en J/K/L/H/pasiva
    flatDmgMul: m.dmg,                            // I/P: tibio = 35/45/40 exactos
    jMaxBounces: Math.max(3, 7 + e + m.jBounces),
    kReachPx: (280 + 20 * e) * m.kReach,          // solo enemigos; plataforma intacta
    lRadiusPx: (220 + 28 * e) * m.lRadius,
    lWillBurn: temp + TEMP.gains.lCast >= 100,    // aviso ⚠ en slot L (temp ≥ 75)
  });
}

export function createTempState(now = 0, temp = TEMP.start) {
  const t = clamp(temp, 0, 99); // nunca se nace quemada
  return Object.freeze({
    temp: t, lastGainAt: now, runMs: 0,
    ventHeldMs: 0, venting: false,
    overheatUntil: 0, drainNextAt: 0, recoveryUntil: 0,
    lockedUntil: 0, preLockTemp: t,
    hotArmed: t < 68, coldArmed: t >= 32, warnArmed: t < 88,
    lastHurtAt: -Infinity, lastColdAt: -Infinity,
    recentIds: Object.freeze([]),
  });
}

// Cruces con histéresis de aviso: los mods cambian en la frontera exacta,
// los eventos se re-arman con margen para no repetir sonido/texto.
function crossings(s, events) {
  if (s.temp >= TEMP.hotFrom && s.temp < 100 && s.hotArmed) { s.hotArmed = false; events.push({ type: "crossedHot" }); }
  if (s.temp < 68) s.hotArmed = true;
  if (s.temp < TEMP.coldBelow && s.coldArmed) { s.coldArmed = false; events.push({ type: "crossedCold" }); }
  if (s.temp >= 32) s.coldArmed = true;
  if (s.temp >= TEMP.warnFrom && s.temp < 100 && s.warnArmed) { s.warnArmed = false; events.push({ type: "warnVent" }); }
  if (s.temp < 88) s.warnArmed = true;
}

function applyDelta(s, delta, now, events, floor = 0) {
  s.temp = clamp(Math.max(floor, s.temp + delta), 0, 100);
  if (delta > 0) s.lastGainAt = now;
  if (s.temp >= 100 && !s.overheatUntil) {
    s.temp = 100; s.overheatUntil = now + TEMP.overheatMs;
    s.drainNextAt = now + TEMP.overheatDrainEveryMs; s.venting = false;
    events.push({ type: "burned" });
  }
  crossings(s, events);
}

/**
 * Evento discreto: {type, id?, amount?}. Tipos: claves de gains/losses,
 * "world" (amount clamp [-15,12]), "pConsume", "uLock".
 * Devuelve {state, events:[crossedHot|crossedCold|warnVent|burned|…]}.
 */
export function nextTemp(state, event, now = 0) {
  const s = { ...(state || createTempState(now)), recentIds: [...(state?.recentIds || [])] };
  const events = [], type = event?.type;
  if (event?.id) {
    if (s.recentIds.includes(event.id)) return { state: Object.freeze(s), events };
    s.recentIds = [...s.recentIds.slice(-47), event.id];
  }
  const locked = s.lockedUntil > now, overheated = s.overheatUntil > now;
  if (type === "uLock") {                        // U cancela quemado/ventilación
    s.preLockTemp = clamp(s.temp, 35, 85); s.temp = TEMP.lockTemp;
    s.lockedUntil = now + TEMP.lockMs;
    s.overheatUntil = 0; s.venting = false; s.ventHeldMs = 0;
    events.push({ type: "locked" }); crossings(s, events);
  } else if (type === "pConsume") {              // P: snapshot ya hecho fuera
    const before = s.temp;
    s.temp = Math.max(30, s.temp - 40); s.overheatUntil = 0; s.venting = false;
    s.lastGainAt = now;
    events.push({ type: "consumed", amount: before - s.temp }); crossings(s, events);
  } else if (locked || overheated) {
    // Bloqueada/quemada: ganancias y pérdidas ignoradas (sin sorpresa).
  } else if (type in TEMP.gains) {
    applyDelta(s, TEMP.gains[type], now, events);
  } else if (type === "hurt") {
    if (now - s.lastHurtAt >= TEMP.hurtThrottleMs) {
      s.lastHurtAt = now; s.venting = false; s.ventHeldMs = 0; // daño cancela ventilar
      applyDelta(s, -TEMP.losses.hurt, now, events);
    }
  } else if (type === "coldWater") {
    if (now - s.lastColdAt >= TEMP.coldThrottleMs) {
      s.lastColdAt = now; applyDelta(s, -TEMP.losses.coldWater, now, events);
    }
  } else if (type === "basil") {
    applyDelta(s, -TEMP.losses.basil, now, events);
  } else if (type === "world") {
    applyDelta(s, clamp(event.amount, -15, 12), now, events);
  }
  s.recentIds = Object.freeze(s.recentIds);
  return { state: Object.freeze(s), events };
}

/**
 * Tick continuo. ctx: {grounded, running, ventHeld, blocked, paused, dead}.
 * Eventos: ventStart, ventEnd, burnDrain{hp:1}, forcedVent{radius}, unlocked.
 */
export function tickTemp(state, dtMs, ctx = {}, now = 0) {
  const s = { ...(state || createTempState(now)) };
  const events = [], dt = clamp(dtMs, 0, 100);   // pausa de pestaña no enfría
  if (ctx.paused || ctx.dead || dt === 0) return { state: Object.freeze(s), events };

  if (s.lockedUntil > now) { s.temp = TEMP.lockTemp; return { state: Object.freeze(s), events }; }
  if (s.lockedUntil && s.lockedUntil <= now) {
    s.lockedUntil = 0; s.temp = s.preLockTemp; s.lastGainAt = now;
    events.push({ type: "unlocked" }); crossings(s, events);
    return { state: Object.freeze(s), events };
  }

  if (s.overheatUntil) {
    while (s.drainNextAt && s.drainNextAt < s.overheatUntil && now >= s.drainNextAt) {
      events.push({ type: "burnDrain", hp: 1 });  // adaptador: suelo 1 HP
      s.drainNextAt += TEMP.overheatDrainEveryMs;
    }
    if (now >= s.overheatUntil) {
      s.overheatUntil = 0; s.drainNextAt = 0; s.temp = TEMP.ventFloor;
      s.recoveryUntil = now + TEMP.recoveryMs; s.lastGainAt = now;
      events.push({ type: "forcedVent", radius: TEMP.forcedVentRadius });
      crossings(s, events);
    } else s.temp = 100;
    return { state: Object.freeze(s), events };
  }

  const canVent = ctx.ventHeld && ctx.grounded && !ctx.blocked && s.temp > TEMP.ventMinStart;
  if (canVent || (s.venting && ctx.ventHeld && ctx.grounded && !ctx.blocked)) {
    const wasVenting = s.venting;
    s.ventHeldMs += dt; s.runMs = 0;
    if (!s.venting && s.ventHeldMs >= TEMP.ventWindupMs) {
      s.venting = true; events.push({ type: "ventStart" });
    }
    if (s.venting) {
      // El tick que completa el windup solo ventila el exceso tras 400 ms.
      const ventMs = wasVenting ? dt : Math.max(0, s.ventHeldMs - TEMP.ventWindupMs);
      s.temp = Math.max(TEMP.ventFloor, s.temp - TEMP.ventPerSec * ventMs / 1000);
      s.lastGainAt = now;                          // gracia tras ventilar
      if (s.temp <= TEMP.ventFloor) { s.venting = false; s.ventHeldMs = 0; events.push({ type: "ventEnd" }); }
    }
    crossings(s, events);
    return { state: Object.freeze(s), events };
  }
  if (s.venting) events.push({ type: "ventEnd" });
  s.venting = false; s.ventHeldMs = 0;

  if (ctx.running && ctx.grounded) {
    const before = s.runMs; s.runMs += dt;
    const hotMs = Math.max(0, s.runMs - Math.max(before, TEMP.runAfterMs));
    if (hotMs > 0) applyDelta(s, TEMP.runGainPerSec * hotMs / 1000, now, events);
    else s.lastGainAt = Math.max(s.lastGainAt, now - TEMP.decayGraceMs + dt); // correr no enfría
  } else {
    s.runMs = 0;
    const decayMs = clamp(now - s.lastGainAt - TEMP.decayGraceMs, 0, dt);
    if (decayMs > 0) applyDelta(s, -TEMP.decayPerSec * decayMs / 1000, now, events);
  }
  return { state: Object.freeze(s), events };
}

/** Velocidad suelo: zona, ventilando ×0,35, recuperación ×0,85. Aire = 1. */
export function ovenSpeedMul(state, now = 0, grounded = true) {
  if (!grounded || !state) return 1;
  if (state.venting) return 0.35;
  if ((state.recoveryUntil || 0) > now) return 0.85;
  return tempMods(state.temp).speed;
}

/** Modelo de HUD puro: el DOM solo pinta esto. Anti-flash: pulso 0,8 Hz
 *  solo al rojo, quemado sin parpadeo, reduceMotion apaga pulso/temblor. */
export function hudModel(state, { reduceMotion = false, now = 0 } = {}) {
  const temp = clamp(state?.temp ?? TEMP.start, 0, 100), zone = tempZone(temp);
  const venting = !!state?.venting;
  const locked = (state?.lockedUntil || 0) > now && temp === TEMP.lockTemp;
  const label = venting ? "VENTILANDO…" : locked ? "HORNO REAL"
    : zone === "burn" ? "¡QUEMADO!" : temp >= TEMP.warnFrom ? "¡VENTILA · MANTÉN K!"
    : zone === "hot" ? "AL ROJO" : zone === "warm" ? "TIBIO" : "FRÍO";
  return Object.freeze({
    pct: Math.round(temp), zone, label, venting, locked,
    lWillBurn: temp >= 75 && zone !== "burn",
    marks: Object.freeze([30, 70, 90]),
    pulseHz: reduceMotion || zone !== "hot" ? 0 : 0.8,
    tremble: !reduceMotion && temp >= TEMP.warnFrom && zone !== "burn",
    ariaText: `Horno ${Math.round(temp)}, ${label.toLowerCase()}. Mantén K en el suelo para ventilar`,
  });
}
