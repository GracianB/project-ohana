// ============================================================================
// FRITA REVOLUTION · ohana-840 oleada S+M. Capa pura y determinista
// (plantilla Stitcho): sin DOM y determinista.
// Velocidad visible en 4 capas, Punto de sal (solo movimiento carga) y
// chispas de aceite propias: fuera el "salt" compartido con Pizza.
// La hitbox nunca se toca; la sal es estado transitorio de sesión (sin save).
// ============================================================================

export const FRITA_GOLD = "#ffcf3a";
export const FRITA_NAVY = "#2c4aa6";
export const FRITA_FLOURISH = Object.freeze({ need: 66, dur: 72 }); // gesto ≤1,2 s
export const FRITA_SPEED_POOLS = Object.freeze({ ghosts: 6, oil: 90 });

export const FRITA_FORMS = [
  { name: "Palito", epithet: "El palito que se escapó del cartón", accent: "#ffe8a0", silhouette: "palito-alto" },
  { name: "Frita", epithet: "La superheroína del diner", accent: "#f7c04a", silhouette: "capa-corta" },
  { name: "Capitán Kétchup", epithet: "Capitana de la salsa", accent: "#f6bd45", silhouette: "tenedor-alto" },
  { name: "Extra Crujiente", epithet: "Crujiente por fuera, familia por dentro", accent: "#ffd35e", silhouette: "cresta-tres-puntas" },
  { name: "Frita Centella", epithet: "La centella que volvió a casa a cenar", accent: "#ffd23a", silhouette: "zigzag-electrico" },
];
export const FRITA_LINES = {
  selector: ["¿Yo? ¡Marchando una heroína!", "Sal, velocidad y sitio para todos.", "Ven, que te frío."],
  idle: ["¿Alguien ha pedido una heroína?", "El puesto sigue abierto, familia.", "Crujo, luego existo."],
  rest: ["Cinco minutos en el cartón. La capa hace de manta.", "No duermo: reposo, como las buenas patatas."],
  provoke: ["Ven, que te frío.", "¿Eso es todo? Mi abuela la croqueta corría más."],
  run: ["¡Que no se enfríe!", "¡Marchando, marchando!"],
  slide: ["¡Derrape con estilo, que mira la familia!", "Frenar es de guarnición."],
  hurt: ["¡Ay! Eso no estaba en la comanda.", "Sigo caliente, no te confíes."],
  victory: ["¡CRUJ! El banquete vuelve a sonar.", "Servido y al punto."],
  sal: ["¡PUNTO DE SAL!", "¡Ahora sí que crujo!", "¡Todo al punto, familia!"],
  boss: ["Mi eco cruje. El tuyo solo repite.", "El Eco me robó el crujido. Vengo a cobrarlo."],
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a));
export function fritaFormIdentity(form = 0) {
  return FRITA_FORMS[clamp(Math.trunc(form) || 0, 0, 4)];
}
export function fritaLine(context, seed = 0) {
  const bank = FRITA_LINES[context] || FRITA_LINES.idle;
  return bank[Math.abs(Math.trunc(seed) || 0) % bank.length];
}

// Deformación de velocidad: inclinación y afilado ∝|vx| (capa 1 de 4).
export function fritaPoseBoost(pose = {}) {
  const neutral = { lean: 0, squashX: 1, squashY: 1, headTilt: 0, capeFlow: 0, ghost: false, celebrate: 0, rest: false, provoke: false };
  if (pose.reduceMotion || pose.dead) return { ...neutral };
  const k = clamp(pose.speedK ?? 0, 0, 1);
  const out = { ...neutral, capeFlow: k, ghost: k > 0.55 || !!pose.sal };
  if (pose.state === "slide" || pose.move === "slide") return { ...out, lean: -0.5, squashX: 1.35, squashY: 0.62, capeFlow: 1 };
  if (pose.state === "rest" || pose.flourishN % 6 === 4) return { ...neutral, rest: true, squashY: 0.92 };
  if (pose.state === "provoke" || pose.flourishN % 6 === 5) return { ...neutral, provoke: true, lean: 0.12 };
  if (pose.state === "victory") return { ...neutral, celebrate: 1, squashY: 1.08 };
  if (pose.state === "land") return { ...out, squashY: k > 0.5 ? 0.94 : 0.78, lean: 0.18 + 0.34 * k };
  out.lean = (0.18 + 0.34 * k) * (pose.vx < 0 ? -1 : 1);
  out.squashX = 1 + 0.16 * k;
  out.squashY = 1 - 0.10 * k;
  out.headTilt = -0.12 * k;
  if (pose.state === "attack") { out.lean *= 0.4; out.squashX = 0.96; }
  return out;
}

// Las 4 capas de velocidad visible, intensidad ∝|vx|; al parar se apagan
// en <0,25 s (fade lineal sobre la edad desde que cayó la velocidad).
export function fritaSpeedLayers(speedK = 0, { sal = false, reduceMotion = false, fadeAgeMs = 0 } = {}) {
  const fade = clamp(1 - Math.max(0, fadeAgeMs) / 250, 0, 1);
  const k = reduceMotion ? 0 : clamp(speedK, 0, 1) * fade;
  const boost = sal && !reduceMotion ? Math.max(k, 0.7 * fade) : k;
  return [
    { kind: "lean", intensity: k },
    { kind: "ghosts", intensity: boost > 0.55 ? boost : 0, pool: FRITA_SPEED_POOLS.ghosts },
    { kind: "streaks", intensity: k > 0.3 ? k : 0 },
    { kind: "oil", intensity: k > 0.15 ? k : 0, pool: FRITA_SPEED_POOLS.oil },
  ];
}

// Punto de sal: medidor de movimiento. Puro: estado + evento + ahora → nuevo.
export const SAL_MAX = 100, SAL_WINDOW_MS = 5000, SAL_DECAY_AFTER_MS = 4000;
export const SAL_SPEED_MUL = 1.18;
// Solo movimiento carga el salero (02-kit): impacto J y charco K NO cargan.
export const SAL_GAINS = Object.freeze({ slideHit: 12, geyser: 15, airCorrect: 8, pizca: 10 });
export function nextSal(state = {}, event = { kind: "tick" }, now = 0) {
  let s = { charge: 0, active: false, until: 0, lastGain: -Infinity, graceUntil: 0, empowered: {}, ...state };
  let justActivated = false, line = null;
  if (s.active && now >= s.until) s = { ...s, active: false, charge: 0, graceUntil: now + 2000, empowered: {} };
  const gain = (n) => { if (!s.active && n > 0 && now >= s.graceUntil) { s.charge = clamp(s.charge + n, 0, SAL_MAX); s.lastGain = now; } };
  switch (event.kind) {
    case "run": if ((event.speedK ?? 1) > 0.5) gain((event.px || 0) / 90); break;
    case "slideHit": gain(SAL_GAINS.slideHit * Math.min(3, event.enemies || 1)); break;
    case "hurt":
      if (s.active) { s.until -= 1000; if (now >= s.until) s = { ...s, active: false, charge: 0, graceUntil: now + 2000, empowered: {} }; }
      else s.charge = clamp(s.charge - 25, 0, SAL_MAX);
      break;
    case "tick":
      if (!s.active && Number.isFinite(s.lastGain) && now >= s.graceUntil && now - s.lastGain > SAL_DECAY_AFTER_MS)
        s.charge = clamp(s.charge - (event.still ? 6 : 3) * ((event.dtMs || 1000) / 1000), 0, SAL_MAX);
      break;
    default: if (SAL_GAINS[event.kind]) gain(SAL_GAINS[event.kind]);
  }
  if (!s.active && s.charge >= SAL_MAX) {
    s = { ...s, active: true, until: now + SAL_WINDOW_MS, charge: SAL_MAX, empowered: {} };
    justActivated = true; line = fritaLine("sal", event.seed || 0);
  }
  return { ...s, justActivated, line, pizcas: salPizcas(s) };
}
export function salPizcas(s = {}) {
  const c = s.active ? SAL_MAX : clamp(s.charge || 0, 0, SAL_MAX);
  return c >= 100 ? 3 : c >= 67 ? 2 : c >= 34 ? 1 : 0;
}
export function salEmpowers(state, slot) {
  if (!state?.active || !["J", "K", "L"].includes(slot) || state.empowered?.[slot]) return { state, empowered: false };
  return { state: { ...state, empowered: { ...state.empowered, [slot]: true } }, empowered: true };
}
// HUD salero: pizcas 34/67/100, barra y «CASI AL PUNTO…» a 80 con histéresis
// (entra a ≥80, sale a <72) para que no parpadee en el umbral.
export function salHud(state = {}, now = 0, prevNear = false) {
  const active = !!state.active && now < (state.until || 0);
  const charge = active ? SAL_MAX : clamp(state.charge || 0, 0, SAL_MAX);
  const near = !active && (charge >= 80 || (prevNear && charge >= 72));
  const leftMs = active ? Math.max(0, state.until - now) : 0;
  return {
    active, charge, pizcas: salPizcas({ ...state, active }), near,
    pct: active ? Math.round(100 * leftMs / SAL_WINDOW_MS) : Math.round(charge),
    seconds: Math.round(leftMs / 100) / 10,
    label: active ? "¡PUNTO DE SAL!" : near ? "CASI AL PUNTO…" : "PUNTO DE SAL",
    pips: "✦".repeat(salPizcas({ ...state, active })) + "✧".repeat(3 - salPizcas({ ...state, active })),
  };
}
// Corrosión de escudos: grano potenciado que impacta en el escudo suma pila
// (tope 2 por lanzamiento y enemigo); a las 2 rompe 4 s y al reformarse hay
// 2 s de inmunidad. Pilas sueltas caducan a los 8 s. Muta solo campos _sal*.
export function corrodeShield(e, now = 0, castId = 0) {
  if (!e || e.campaignRole !== "shield" || e._guardBreak) return { stacks: 0, broken: false };
  if (now < (e._salCorrodeImmuneUntil || 0)) return { stacks: 0, broken: false };
  if (now - (e._salCorrodeAt ?? -Infinity) > 8000) e._salCorrodeStacks = 0;
  if (e._salCorrodeCast === castId && (e._salCorrodeCastN || 0) >= 2) return { stacks: e._salCorrodeStacks || 0, broken: false };
  e._salCorrodeCastN = (e._salCorrodeCast === castId ? e._salCorrodeCastN || 0 : 0) + 1;
  e._salCorrodeCast = castId;
  e._salCorrodeStacks = (e._salCorrodeStacks || 0) + 1;
  e._salCorrodeAt = now;
  if (e._salCorrodeStacks >= 2) {
    e._guardBreak = Math.max(e._guardBreak || 0, 240); // 4 s, contador de campaña
    e._salCorrodeStacks = 0;
    e._salCorrodeImmuneUntil = now + 6000; // 4 s roto + 2 s inmunidad al reformarse
    return { stacks: 2, broken: true };
  }
  return { stacks: e._salCorrodeStacks, broken: false };
}
// Chispas de aceite: deterministas por índice, flotabilidad y pop. Sin cuadrados.
export const OIL_COLORS = Object.freeze({ core: "#fff6d8", body: "#ffd23a", edge: "#ff9a1a", centella: "#7fe8ff" });
export function oilSpark(i, t, origin = { x: 0, y: 0 }, speedK = 0) {
  const life = 26 + (i % 15); // 26..40 frames
  const age = ((t % life) + life) % life, k = age / life;
  const sway = Math.sin(i * 12.9898 + age * 0.35) * 3;
  return {
    x: origin.x + sway - speedK * age * 0.8,
    y: origin.y - age * 0.6, // flotabilidad: sube como burbuja en aceite
    r: (1.5 + (i % 5) * 0.5) * (1 - k * 0.6),
    alpha: 1 - k, pop: k > 0.85, kind: "oil",
  };
}
export function fritaMoment(event, form = 0, seed = 0) {
  const ctx = { enter: "boss", seal: "victory", sal: "sal" }[event] || event;
  return { event, form: clamp(Math.trunc(form) || 0, 0, 4),
    identity: fritaFormIdentity(form), line: fritaLine(ctx, seed),
    pose: fritaPoseBoost({ state: event === "rest" ? "rest" : event === "provoke" ? "provoke" : "run", speedK: 0.8 }) };
}
