// cuerno-compas.mjs — Kit puro de Cuerno: Compás del Alba + Eclipse.
//
// Fuente: ~/workspace/ohana-revoluciones/nacar-cuerno-frita-pizza/02-cuerno.md
// (§3 Eclipse como evento, §4 kit/sinergia/rebalance, §7 prototipo).
//
// Contrato: sin DOM, sin aleatorios, sin reloj propio, sin mutar la entrada.
// Todo el tiempo entra por parámetro (`now`, en ms, reloj monótono del juego)
// y todo el estado sale como objeto nuevo. Testeable en Node con node:test.
//
// Decisiones donde la spec no fija el detalle (documentadas también en README):
//  - La ventana del compás caduca EN el instante `lastBeatAt + 6000`
//    (válida mientras now < expiresAt).
//  - Durante el cooldown post-Eclipse el compás sigue marcando tiempos y
//    potenciando; lo único bloqueado es ganar coronas (§3.1: «45 s sin
//    ganar coronas», no «sin compás»).
//  - Durante el Eclipse (4,2 s) J/K se lanzan con modificadores de totalidad
//    pero no marcan tiempos ni coronas; L está bloqueada (es el evento).
//  - Las coronas se conservan durante el evento y pasan a 0 al terminar
//    (§3.2 resaca: «Coronas a 0»), lo que permite la cancelación en
//    anticipación perdiendo solo 1 corona (§3.2).
//  - `pw` (potencia por forma) lo sigue aportando el juego
//    (systems/cuerno-kit.js:34); aquí solo se fijan los extremos verificados
//    en spec: forma 1 pw=1 y forma 5 pw=2,4 (§4.3.4). Por eso las funciones
//    de daño reciben `pw` con defecto 1 en vez de inventar la tabla intermedia.

// ---------------------------------------------------------------------------
// Constantes (fuente única de verdad: §4.3.3, §4.3.5, §7.2)
// ---------------------------------------------------------------------------

export const COMPAS_WINDOW_MS = 6000; // ventana entre tiempos (§4.1)
export const ECLIPSE_CROWNS = 3; // coronas para armar el Eclipse (§3.1)
export const ECLIPSE_COOLDOWN_MS = 45000; // sin ganar coronas tras el evento
export const ECLIPSE_COOLDOWN_F5_MS = 30000; // forma 5: «es su casa» (§3.1)
export const ECLIPSE_DURATION_MS = 4200; // evento completo (§3.2)

// Tramos del Eclipse en ms desde el lanzamiento (§3.2):
// anticipación 0,6 · contacto 0,5 · totalidad 2,0 · salida 0,6 · resaca 0,5.
export const ECLIPSE_PHASES = Object.freeze([
  Object.freeze({ id: "anticipation", fromMs: 0, toMs: 600 }),
  Object.freeze({ id: "contact", fromMs: 600, toMs: 1100 }),
  Object.freeze({ id: "totality", fromMs: 1100, toMs: 3100 }),
  Object.freeze({ id: "exit", fromMs: 3100, toMs: 3700 }),
  Object.freeze({ id: "afterglow", fromMs: 3700, toMs: 4200 }),
]);

// Slots del compás: 0=J, 1=K, 2=L (§7.1). U/P/I quedan fuera a propósito (§4.1).
export const SLOT_KEYS = Object.freeze(["J", "K", "L"]);
export const SLOT_IDS = Object.freeze(["gleam", "gallop", "rainbow"]);
// Nota del motivo de 3 notas por tiempo: J=Sol, K=Si, L=Re (§6.2).
export const SLOT_NOTES = Object.freeze([0, 1, 2]);
// Color de herradura en el HUD por tiempo (§4.2).
export const SLOT_HUD_COLORS = Object.freeze([
  Object.freeze({ name: "dorado", hex: "#f2c14e" }),
  Object.freeze({ name: "rosa", hex: "#f28bb4" }),
  Object.freeze({ name: "arcoíris", hex: "#8fd0ff" }),
]);

// Avisos y cooldowns ÚNICOS (§4.3.3 avisos J7/K10/L24 frames;
// §4.3.5 cooldowns J480/K1400/L5600/U18000 ms).
// El catálogo (systems/ability-catalog.js) y el kit interno
// (systems/cuerno-kit.js) deben derivar de aquí: se acabó la doble verdad
// de §1.4 (catálogo 480/1600/5600 ms vs kit 29/96/336 frames).
export const CUERNO_ABILITIES = Object.freeze({
  J: Object.freeze({
    key: "J", id: "gleam", name: "Onda arcoíris",
    telegraphFrames: 7, cooldownMs: 480,
  }),
  K: Object.freeze({
    key: "K", id: "gallop", name: "Prrrf arcoíris",
    telegraphFrames: 10, cooldownMs: 1400,
  }),
  L: Object.freeze({
    key: "L", id: "rainbow", name: "Estampida arcoíris",
    telegraphFrames: 24, cooldownMs: 5600,
  }),
  U: Object.freeze({
    key: "U", id: "aurora-chorus", name: "Coro de Aurora",
    telegraphFrames: null, cooldownMs: 18000,
  }),
});

// Espejo en frames del cooldown único, para el kit interno que cuenta frames.
// ceil: el frame en curso no regala disponibilidad antes de tiempo.
// J 480ms→29f · K 1400ms→84f · L 5600ms→336f · U 18000ms→1080f.
export function cooldownFrames(key, fps = 60) {
  const ability = CUERNO_ABILITIES[key];
  if (!ability) throw new RangeError(`habilidad desconocida: ${key}`);
  return Math.ceil((ability.cooldownMs * fps) / 1000);
}

// ---------------------------------------------------------------------------
// Balance (§4.3): TTK, H en galope, daños J/K/L, anillos de Eclipse
// ---------------------------------------------------------------------------

export const MELEE_MULTIPLIER = 0.85; // antes 0,65 (§4.3.1)
export const SIG_DAMAGE_BONUS = 2; // sig.dmg 0 → +2 (§4.3.1)
export const GALLOP_DAMAGE_MULTIPLIER = 1.35; // puya en galope (§4.3.2)
export const GALLOP_KNOCKBACK_MULTIPLIER = 1.4; // empuje +40% (§4.3.2)
export const GALLOP_SPEED_NORM_THRESHOLD = 0.6; // speedNorm > 0,6 (§4.3.2)

function clampForm(form) {
  const f = Math.trunc(Number(form));
  if (!Number.isFinite(f)) throw new TypeError(`forma no válida: ${form}`);
  return Math.min(5, Math.max(1, f));
}

export function evoOf(form) {
  return clampForm(form) - 1; // evo 0..4
}

// H base: round((20 + evo*4 + 2) * 0,85).
// Forma 1: round(22*0,85)=19 (antes 13). Forma 5: round(38*0,85)=32 (§4.3.1-2).
export function hDamage(form = 1) {
  const evo = evoOf(form);
  return Math.round((20 + evo * 4 + SIG_DAMAGE_BONUS) * MELEE_MULTIPLIER);
}

// ¿Cuenta este H como «en galope»? speedNorm>0,6, o durante K/estela,
// o siempre durante la totalidad del Eclipse (§3.3).
export function isGallopHit({ speedNorm = 0, inGallop = false, inTrail = false, inTotality = false } = {}) {
  return Boolean(inTotality || inGallop || inTrail || speedNorm > GALLOP_SPEED_NORM_THRESHOLD);
}

// H efectivo con puya en galope: forma 1, 19→26; forma 5, 32→43 (§4.3.2).
export function hDamageEffective(form = 1, hit = {}) {
  const base = hDamage(form);
  const gallop = isGallopHit(hit);
  return {
    base,
    damage: gallop ? Math.round(base * GALLOP_DAMAGE_MULTIPLIER) : base,
    gallop,
    knockbackMultiplier: gallop ? GALLOP_KNOCKBACK_MULTIPLIER : 1,
  };
}

// Daños J/K/L (§4.3.4): J y K comparten escala (22+evo*3)*pw;
// L (30+evo*6)*pw; tick de estela de K = daño L / 5 (antes /6),
// con el tope ya existente de 1 tick cada 20 frames por enemigo.
export function jDamage(form = 1, pw = 1) {
  return Math.round((22 + evoOf(form) * 3) * pw);
}
export function kDamage(form = 1, pw = 1) {
  return jDamage(form, pw);
}
export function lDamage(form = 1, pw = 1) {
  return Math.round((30 + evoOf(form) * 6) * pw);
}
export function trailTickDamage(form = 1, pw = 1, { empowered = false } = {}) {
  const tick = lDamage(form, pw) / 5;
  return empowered ? tick * 1.5 : tick; // K+ ticks ×1,5 (§4.1)
}
export function uDamage(form = 1, pw = 1) {
  return Math.round((28 + evoOf(form) * 12) * pw); // sin cambio (§4.1)
}

// Anillos de contacto y salida del Eclipse: (30+evo*8)*pw a todo enemigo
// en pantalla; el jefe recibe el 50% (§3.3).
export function eclipseRingDamage(form = 1, pw = 1, { boss = false } = {}) {
  const ring = Math.round((30 + evoOf(form) * 8) * pw);
  return boss ? Math.round(ring * 0.5) : ring;
}

// Golpes para matar (TTK en golpes) contra un blanco de `hp`.
export function ttkHits(hp, damagePerHit) {
  if (!(damagePerHit > 0)) throw new RangeError("daño por golpe debe ser > 0");
  return Math.ceil(hp / damagePerHit);
}

// Tabla de balance de una forma, para tests guardián y hoja de contacto.
// Referencia §1.4/§4.3: blanco de 156 HP.
export function balanceTable(form = 1, pw = 1, referenceHp = 156) {
  const h = hDamageEffective(form);
  const hGallop = hDamageEffective(form, { speedNorm: 1 });
  const j = jDamage(form, pw);
  const l = lDamage(form, pw);
  return Object.freeze({
    form: clampForm(form),
    pw,
    h: h.damage,
    hGallop: hGallop.damage,
    j,
    k: kDamage(form, pw),
    l,
    trailTick: trailTickDamage(form, pw),
    u: uDamage(form, pw),
    eclipseRing: eclipseRingDamage(form, pw),
    eclipseRingBoss: eclipseRingDamage(form, pw, { boss: true }),
    ttk: Object.freeze({
      referenceHp,
      h: ttkHits(referenceHp, h.damage),
      hGallop: ttkHits(referenceHp, hGallop.damage),
      j: ttkHits(referenceHp, j),
      l: ttkHits(referenceHp, l),
    }),
  });
}

// ---------------------------------------------------------------------------
// Parámetros de lanzamiento: normal, potenciado por compás y en totalidad
// ---------------------------------------------------------------------------

// Devuelve los parámetros con los que castCuerno debe ejecutar el slot.
// `empowered` = este lanzamiento cierra el Compás del Alba (§4.1).
// `inTotality` = totalidad del Eclipse (§3.3); tiene prioridad sobre empowered.
// `speed` = velocidad actual de Cuerno (para el vx de K+).
export function abilityParams(slot, { form = 1, pw = 1, speed = 0, empowered = false, inTotality = false } = {}) {
  const s = normalizeSlot(slot);
  const f = clampForm(form);
  const key = SLOT_KEYS[s];

  if (key === "J") {
    const base = jDamage(f, pw);
    if (inTotality) {
      // Lanza de corona: perfora todo, deja estrella clavada 2 s (§3.3).
      return Object.freeze({
        slot: s, key, empowered: false, eclipseModified: true,
        damage: base, pierce: Infinity, extraLances: 0,
        starSeconds: 2, starDamagesOnPass: true,
      });
    }
    return Object.freeze({
      slot: s, key, empowered, eclipseModified: false,
      // J+: +1 lanza en abanico y daño ×1,25 (§4.1).
      damage: empowered ? Math.round(base * 1.25) : base,
      damageMultiplier: empowered ? 1.25 : 1,
      pierce: 3, extraLances: empowered ? 1 : 0, starSeconds: 0,
    });
  }

  if (key === "K") {
    // K normal: cornada vx=9+form (10–14). K+: galope de verdad
    // vx=max(15, speed*2,55), estela +1 s (3→4 s), ticks ×1,5 (§4.1).
    // En totalidad: sin coste de estela e i-frames de 0,2 s al atravesar (§3.3).
    const trueGallop = empowered || inTotality;
    return Object.freeze({
      slot: s, key, empowered: empowered && !inTotality, eclipseModified: inTotality,
      damage: kDamage(f, pw),
      vx: trueGallop ? Math.max(15, speed * 2.55) : 9 + f,
      trailSeconds: empowered && !inTotality ? 4 : 3,
      trailTickDamage: trailTickDamage(f, pw, { empowered: empowered && !inTotality }),
      trailCostFree: inTotality,
      iFramesSeconds: inTotality ? 0.2 : 0,
      // §4.3.3: si ya venía galopando, el aviso no frena a 0.
      keepsMomentumThroughTelegraph: true,
    });
  }

  // L
  if (inTotality) {
    // L está bloqueada durante la totalidad: es el propio evento (§3.3).
    return Object.freeze({
      slot: s, key, empowered: false, eclipseModified: true, blocked: true,
      damage: 0, radiusMultiplier: 1, sleepStars: 0, sleepSeconds: 0,
    });
  }
  return Object.freeze({
    slot: s, key, empowered, eclipseModified: false, blocked: false,
    damage: lDamage(f, pw),
    // L+: radio ×1,3 y 3 estrellas que duermen 1 s a quien las pisa (§4.1).
    radiusMultiplier: empowered ? 1.3 : 1,
    sleepStars: empowered ? 3 : 0,
    sleepSeconds: empowered ? 1 : 0,
  });
}

// Modificadores de régimen durante la totalidad (§3.3), para enemigos/jefe/U.
// Fuera de totalidad devuelve el régimen neutro.
export function totalityModifiers(phase) {
  const active = phase === "totality";
  return Object.freeze({
    active,
    lightEnemySpeedMultiplier: active ? 0.7 : 1, // desorientados: -30%
    lightEnemyLoseTargetSeconds: active ? 1 : 0,
    shadowEnemySpeedMultiplier: active ? 1.2 : 1, // envalentonados: +20%
    bossDamageTakenMultiplier: active ? 1.25 : 1, // ventana de vulnerabilidad
    bossDisoriented: false, // el jefe nunca se desorienta (§3.3)
    hAlwaysGallopBonus: active,
    lBlocked: active,
    uBecomesEclipseChorus: active, // duerme + marca estrella que daña al despertar
  });
}

// ---------------------------------------------------------------------------
// Estado del Compás del Alba + coronas + Eclipse
// ---------------------------------------------------------------------------

export function createCompasState() {
  return Object.freeze({
    beats: Object.freeze([]), // slots marcados en el compás en curso (0..2)
    lastBeatAt: null, // ms del último tiempo marcado
    windowExpiresAt: null, // ms en que caduca la ventana de 6 s
    crowns: 0, // 0..3 coronas crecientes
    cooldownUntil: 0, // ms hasta el que no se ganan coronas (tras Eclipse)
    eclipseStartedAt: null, // ms de lanzamiento del Eclipse en curso
  });
}

export function normalizeSlot(slot) {
  if (typeof slot === "string") {
    const idx = SLOT_KEYS.indexOf(slot.toUpperCase());
    if (idx >= 0) return idx;
  }
  if (Number.isInteger(slot) && slot >= 0 && slot <= 2) return slot;
  throw new RangeError(`slot de compás no válido (0=J,1=K,2=L): ${slot}`);
}

function assertNow(now) {
  if (!Number.isFinite(now)) throw new TypeError(`now debe ser ms finito: ${now}`);
}

export function eclipseCooldownMs(form = 1) {
  return clampForm(form) === 5 ? ECLIPSE_COOLDOWN_F5_MS : ECLIPSE_COOLDOWN_MS;
}

// Fase del Eclipse a `tMs` del lanzamiento; null fuera del evento (§3.2, §7.1).
export function eclipsePhase(tMs) {
  if (!Number.isFinite(tMs) || tMs < 0 || tMs >= ECLIPSE_DURATION_MS) return null;
  for (const phase of ECLIPSE_PHASES) {
    if (tMs >= phase.fromMs && tMs < phase.toMs) return phase.id;
  }
  return null;
}

export function eclipsePhaseAt(state, now) {
  assertNow(now);
  if (state.eclipseStartedAt == null) return null;
  return eclipsePhase(now - state.eclipseStartedAt);
}

// Normaliza un estado respecto a `now`: si el Eclipse ya terminó, las coronas
// pasan a 0 (§3.2 resaca) y el evento se cierra. No toca beats/cooldown.
function settle(state, now) {
  if (state.eclipseStartedAt != null && now - state.eclipseStartedAt >= ECLIPSE_DURATION_MS) {
    return { ...state, crowns: 0, eclipseStartedAt: null };
  }
  return state;
}

function freezeState(state) {
  return Object.freeze({ ...state, beats: Object.freeze([...state.beats]) });
}

function result(state, extra) {
  return Object.freeze({
    state: freezeState(state),
    beats: Object.freeze([...state.beats]),
    crowns: state.crowns,
    eclipseReady:
      state.crowns >= ECLIPSE_CROWNS && state.eclipseStartedAt == null,
    ...extra,
  });
}

// Núcleo de la sinergia (§4.1, §7.1). Llamar SOLO cuando el lanzamiento
// J/K/L se ha confirmado (ver README: enganche en useAbility/castCuerno,
// nunca en los casters muertos gleam/gallop/rainbow).
//
// nextCompas(state, slot, now, { form }) -> {
//   state,            // estado nuevo (la entrada no se muta)
//   beats, crowns, eclipseReady,
//   marked,           // este lanzamiento marcó un tiempo nuevo
//   repeated,         // repitió un tiempo ya marcado: no marca ni borra
//   expired,          // la ventana anterior había caducado (compás reiniciado)
//   empowered,        // este lanzamiento cierra el compás: sale potenciado
//   gainedCrown,      // este cierre ganó una corona
//   crownBlockedByCooldown, // cerró en cooldown: potencia sí, corona no
//   eclipseTriggered, // era L con 3 coronas: no es Estampida, es ECLIPSE
//   blocked,          // L durante el Eclipse: no lanzar, no cobrar cooldown
//   eclipseModified,  // J/K lanzados dentro del evento (ver abilityParams)
//   note, notes,      // nota del motivo (0|1|2); al cerrar, [0,1,2]
// }
export function nextCompas(state, slot, now, { form = 1 } = {}) {
  assertNow(now);
  const s = normalizeSlot(slot);
  const key = SLOT_KEYS[s];
  const current = settle(state, now);
  const base = {
    marked: false, repeated: false, expired: false, empowered: false,
    gainedCrown: false, crownBlockedByCooldown: false,
    eclipseTriggered: false, blocked: false, eclipseModified: false,
    note: SLOT_NOTES[s], notes: Object.freeze([SLOT_NOTES[s]]),
  };

  // Dentro del Eclipse: L bloqueada; J/K salen con régimen del evento
  // y no marcan tiempos ni coronas (no se farmea el siguiente Eclipse).
  if (current.eclipseStartedAt != null) {
    if (key === "L") return result(current, { ...base, blocked: true });
    return result(current, { ...base, eclipseModified: true });
  }

  // L con 3 coronas = ECLIPSE, no Estampida (§3.1). No marca tiempo;
  // limpia el compás en curso y arma el cooldown tras el evento.
  if (key === "L" && current.crowns >= ECLIPSE_CROWNS) {
    const next = {
      ...current,
      beats: [],
      lastBeatAt: null,
      windowExpiresAt: null,
      eclipseStartedAt: now,
      cooldownUntil: now + ECLIPSE_DURATION_MS + eclipseCooldownMs(form),
    };
    return result(next, { ...base, eclipseTriggered: true, notes: Object.freeze([0, 1, 2]) });
  }

  // Ventana caducada: el compás anterior se apaga y este lanzamiento
  // abre uno nuevo como primer tiempo. Caducar no castiga más que eso.
  let beats = [...current.beats];
  let expired = false;
  if (beats.length > 0 && current.windowExpiresAt != null && now >= current.windowExpiresAt) {
    beats = [];
    expired = true;
  }

  // Repetir la misma habilidad no marca tiempo nuevo ni borra (§4.1):
  // Cuerno es amable, no punitivo. Tampoco refresca la ventana.
  if (beats.includes(s)) {
    return result({ ...current, beats }, { ...base, repeated: true, expired });
  }

  beats.push(s);

  // Tercer tiempo distinto: cierra el compás.
  if (beats.length >= 3) {
    const inCooldown = now < current.cooldownUntil;
    const capped = current.crowns >= ECLIPSE_CROWNS;
    const gainedCrown = !inCooldown && !capped;
    const next = {
      ...current,
      beats: [],
      lastBeatAt: null,
      windowExpiresAt: null,
      crowns: gainedCrown ? current.crowns + 1 : current.crowns,
    };
    return result(next, {
      ...base,
      marked: true, expired, empowered: true, gainedCrown,
      crownBlockedByCooldown: inCooldown && !capped,
      notes: Object.freeze([0, 1, 2]),
    });
  }

  const next = {
    ...current,
    beats,
    lastBeatAt: now,
    windowExpiresAt: now + COMPAS_WINDOW_MS,
  };
  return result(next, { ...base, marked: true, expired });
}

// H no marca tiempo, pero si acierta en galope refresca la ventana (§4.1).
// Llamar desde la resolución de impacto de H, no al pulsar la tecla.
// No revive un compás ya caducado ni crea uno de la nada.
export function refreshCompasWindow(state, now, hit = {}) {
  assertNow(now);
  const current = settle(state, now);
  const alive =
    current.beats.length > 0 &&
    current.windowExpiresAt != null &&
    now < current.windowExpiresAt &&
    current.eclipseStartedAt == null;
  if (!alive || !isGallopHit(hit)) {
    return result(current, { refreshed: false });
  }
  const next = { ...current, lastBeatAt: now, windowExpiresAt: now + COMPAS_WINDOW_MS };
  return result(next, { refreshed: true });
}

// Cancelación del Eclipse (§3.2): golpe fuerte (>15% HP) durante la
// anticipación cancela el evento sin gastar las coronas: se pierde 1.
// Fuera de anticipación, o con golpe leve, no cancela (en totalidad hay
// armadura pero no invulnerabilidad: el evento se defiende galopando).
export function cancelEclipse(state, now, damageFractionOfMaxHp) {
  assertNow(now);
  const current = settle(state, now);
  const phase = eclipsePhaseAt(current, now);
  if (phase !== "anticipation" || !(damageFractionOfMaxHp > 0.15)) {
    return result(current, { cancelled: false, phase });
  }
  const next = {
    ...current,
    crowns: Math.max(0, current.crowns - 1),
    eclipseStartedAt: null,
    cooldownUntil: 0, // no hubo evento: no hay cooldown que purgar
  };
  return result(next, { cancelled: true, phase });
}

// ---------------------------------------------------------------------------
// HUD permanente (§3.4, §4.2): estado listo para pintar, sin texto obligatorio
// ---------------------------------------------------------------------------

// hudState(state, now) -> {
//   beats: [{slot,key,lit,color:{name,hex}} x3], beatCount,
//   windowRemainingMs, windowFraction (1→0), beatAlpha (fade 0,5 s final),
//   crowns: [bool,bool,bool], crownCount, crownsDormant,
//   cooldownRemainingMs, eclipseReady, readyPulseAlpha (senoidal ≤0,35, 1,2 s),
//   eclipseActive, eclipsePhase, moonProgress (0..1 del evento; la luna del
//     HUD se tapa/destapa como cuenta atrás), totalityRemainingMs,
//   lIcon: 'moon'|'rainbow', lLabel: 'ECLIPSE — L'|'Estampida arcoíris',
//   synergyName: 'Compás del Alba'
// }
export function hudState(state, now) {
  assertNow(now);
  const current = settle(state, now);
  const phase = eclipsePhaseAt(current, now);
  const eclipseActive = phase != null;

  const windowAlive =
    current.beats.length > 0 &&
    current.windowExpiresAt != null &&
    now < current.windowExpiresAt;
  const windowRemainingMs = windowAlive ? current.windowExpiresAt - now : 0;

  const cooldownRemainingMs = Math.max(0, current.cooldownUntil - now);
  // Coronas dormidas: en cooldown y sin evento en curso (§3.1).
  const crownsDormant = !eclipseActive && cooldownRemainingMs > 0;
  const eclipseReady = !eclipseActive && current.crowns >= ECLIPSE_CROWNS;

  const eventElapsedMs = eclipseActive ? now - current.eclipseStartedAt : 0;

  return Object.freeze({
    beats: Object.freeze(SLOT_KEYS.map((key, slot) => Object.freeze({
      slot,
      key,
      lit: windowAlive && current.beats.includes(slot),
      color: SLOT_HUD_COLORS[slot],
    }))),
    beatCount: windowAlive ? current.beats.length : 0,
    windowRemainingMs,
    windowFraction: windowRemainingMs / COMPAS_WINDOW_MS,
    // Fade de apagado de 0,5 s sin parpadeo (§4.2): alfa plena hasta
    // que quedan 500 ms de ventana y de ahí a 0 al caducar.
    beatAlpha: windowAlive ? Math.min(1, windowRemainingMs / 500) : 0,
    crowns: Object.freeze([0, 1, 2].map((i) => current.crowns > i)),
    crownCount: current.crowns,
    crownsDormant,
    cooldownRemainingMs,
    eclipseReady,
    // Parpadeo suave de corona lista: alfa senoidal ≤0,35, periodo 1,2 s,
    // sin estrobo (§3.1). 0 si no está listo.
    readyPulseAlpha: eclipseReady
      ? 0.175 + 0.175 * Math.sin((now / 1200) * Math.PI * 2)
      : 0,
    eclipseActive,
    eclipsePhase: phase,
    moonProgress: eclipseActive ? eventElapsedMs / ECLIPSE_DURATION_MS : 0,
    totalityRemainingMs:
      phase === "totality" ? current.eclipseStartedAt + 3100 - now : 0,
    lIcon: eclipseReady || eclipseActive ? "moon" : "rainbow",
    lLabel: eclipseReady ? "ECLIPSE — L" : "Estampida arcoíris",
    synergyName: "Compás del Alba",
  });
}
