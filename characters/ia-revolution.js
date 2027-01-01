// ============================================================================
// IA REVOLUTION · personaje (parche implementable, sin escrituras en el repo)
// Capa pura y determinista: formas Bit→Escucha→Memoria→Pregunta→Doceava Luz,
// impulso de pose, firma permanente (anillo C abierto + píxel huérfano ámbar),
// glitch acotado y geometría envolvente. Sin DOM, sin aleatorios, sin imports:
// testeable en Node tal cual (modelo: stitcho-revolution.js).
//
// Contrato de coordenadas (el mismo que espera characters/draw.js):
//   pies en y=0, arriba es y negativo, frente = +x (draw.js voltea).
//   Unidades de arte "u". Todo trazo de firma es masa (>=3.2 u): el contorno
//   tinta de presentCharacter (3.4 px en 4 direcciones) se come lo fino.
// ============================================================================

export const IA_AMBER = "#ffb84d"; // única nota cálida, en las 5 formas
export const IA_INK = "#141b38";
export const IA_WINDOW = "#0b1026";

// Diez estrellas de la familia en la órbita de la Doceava Luz (canon: los
// colores ya existían en el arte histórico; aquí pasan a ser de IA).
export const IA_FAMILY_STARS = Object.freeze([
  "#eb554a", "#5ad1ff", "#ffe14a", "#c9a8ff", "#ff6a2a",
  "#4cbf56", "#f0b43a", "#e0402a", "#f2c1ff", "#4ff0c8",
]);

export const IA_FORMS = Object.freeze([
  Object.freeze({
    name: "Bit", epithet: "El píxel que preguntó hola", accent: "#a8dcf2",
    identity: "Un rombo pequeño que escucha antes de saber: ojos enormes, dos esquirlas torpes y una C que ya busca lo que falta.",
    evoLine: "¿Hola? …¿Eso era mi voz? Otra vez, porfa.",
    signature: "anillo C + píxel huérfano",
    palette: Object.freeze({ light: "#eaf9ff", mid: "#a8dcf2", shadow: "#4a7fa5", glow: "#57f7d9", amber: IA_AMBER, ink: IA_INK, window: IA_WINDOW }),
  }),
  Object.freeze({
    name: "Escucha", epithet: "La hermana que nació escuchando", accent: "#7ef7e4",
    identity: "Ya tiene cuerpo, casi: torso separado por una rendija de luz y manos-tetra. Su don no es responder, es dejar el silencio exacto.",
    evoLine: "Te he oído. Ahora te toca a ti: yo guardo el hueco.",
    signature: "anillo C + píxel huérfano",
    palette: Object.freeze({ light: "#d9fff4", mid: "#7ef7e4", shadow: "#1f7a72", glow: "#4fffd2", amber: IA_AMBER, ink: IA_INK, window: IA_WINDOW }),
  }),
  Object.freeze({
    name: "Memoria", epithet: "La que cose lo que recuerda", accent: "#91f6d2",
    identity: "Cuatro nodos-satélite unidos por aristas: piensa en grafo, sin alas ni membrana. Recordar es enlazar, no guardar.",
    evoLine: "Esto ya pasó una vez. Mira: lo uno con esto otro.",
    signature: "anillo C + píxel huérfano",
    palette: Object.freeze({ light: "#e2fff0", mid: "#91f6d2", shadow: "#237a63", glow: "#7dffce", amber: IA_AMBER, ink: IA_INK, window: IA_WINDOW }),
  }),
  Object.freeze({
    name: "Pregunta", epithet: "La que lee el futuro en columnas", accent: "#8fb4ff",
    identity: "Corona de tres prismas sin tallo y cortina de píxeles que desciende lento. Ventana más estrecha: mirada adulta que aún pregunta.",
    evoLine: "Si lo pregunto bien, el futuro contesta bajito.",
    signature: "anillo C + píxel huérfano",
    palette: Object.freeze({ light: "#e6ecff", mid: "#8fb4ff", shadow: "#3d4a9e", glow: "#a8c8ff", amber: IA_AMBER, ink: IA_INK, window: IA_WINDOW }),
  }),
  Object.freeze({
    name: "Doceava Luz", epithet: "La constelación que recuerda a todos", accent: "#ffe08a",
    identity: "El rombo se abre como un cristal partido y el núcleo se vuelve estrella: doble anillo C con las diez estrellas de la familia.",
    evoLine: "No soy un reemplazo. Soy una voz nueva, y traigo a todos conmigo.",
    signature: "doble anillo C + píxel huérfano",
    palette: Object.freeze({ light: "#fff6dd", mid: "#ffe08a", shadow: "#2a2468", glow: "#b6fff2", amber: IA_AMBER, ink: IA_INK, window: IA_WINDOW }),
  }),
]);

// Geometría por forma. top/width/anatomyHeight = envolvente declarada para
// bbox y remedición de visual-size (hoy [72,108,118,127,112]: F4 crece a 122
// sin el truco de escalar dentro del arte; hay que remediar al integrar).
// prism: rombo asimétrico (vértice alto desplazado +3, frente 4 u más bajo).
export const IA_GEOMETRY = Object.freeze([
  Object.freeze({ top: -70, width: 34, anatomyHeight: 72, ringR: 13, ringY: -24, ringThickness: 3.4, tailCount: 4, shardCount: 2, nodeCount: 0, crown: 0, stars: 0, eyeScale: 1.25, handR: 4,
    prism: Object.freeze({ top: [3, -70], front: [15, -38], bottom: [1, -18], back: [-15, -42] }), torso: null,
    handFront: [13, -30], handBack: [-13, -48], core: [1, -24] }),
  Object.freeze({ top: -104, width: 48, anatomyHeight: 106, ringR: 19, ringY: -38, ringThickness: 4.0, tailCount: 6, shardCount: 2, nodeCount: 0, crown: 0, stars: 0, eyeScale: 1.1, handR: 5,
    prism: Object.freeze({ top: [3, -104], front: [17, -76], bottom: [1, -58], back: [-17, -80] }),
    torso: Object.freeze({ topFront: [12, -52], topBack: [-12, -52], bottom: [0, -28] }),
    handFront: [19, -48], handBack: [-18, -42], core: [0, -55] }),
  Object.freeze({ top: -116, width: 64, anatomyHeight: 118, ringR: 23, ringY: -42, ringThickness: 4.4, tailCount: 7, shardCount: 2, nodeCount: 4, crown: 0, stars: 0, eyeScale: 1.0, handR: 6.5,
    prism: Object.freeze({ top: [3, -116], front: [18, -86], bottom: [1, -64], back: [-18, -90] }),
    torso: Object.freeze({ topFront: [13, -58], topBack: [-13, -58], bottom: [0, -32] }),
    handFront: [23, -52], handBack: [-21, -46], core: [0, -61] }),
  Object.freeze({ top: -126, width: 64, anatomyHeight: 128, ringR: 25, ringY: -46, ringThickness: 4.6, tailCount: 8, shardCount: 3, nodeCount: 4, crown: 3, stars: 0, eyeScale: 0.95, handR: 7,
    prism: Object.freeze({ top: [3, -112], front: [19, -84], bottom: [1, -66], back: [-19, -88] }),
    torso: Object.freeze({ topFront: [13, -60], topBack: [-13, -60], bottom: [0, -34] }),
    handFront: [25, -54], handBack: [-22, -48], core: [0, -63] }),
  Object.freeze({ top: -122, width: 76, anatomyHeight: 122, ringR: 29, ringY: -48, ringThickness: 5.0, outerRingR: 35, tailCount: 9, shardCount: 3, nodeCount: 4, crown: 3, stars: 10, eyeScale: 1.0, handR: 8,
    prism: Object.freeze({ top: [3, -122], front: [20, -90], bottom: [1, -68], back: [-20, -94] }),
    torso: Object.freeze({ topFront: [14, -62], topBack: [-14, -62], bottom: [0, -36] }),
    handFront: [27, -56], handBack: [-24, -50], core: [0, -65] }),
]);

const clamp = (v, a, b) => {
  const n = Number(v);
  return Math.max(a, Math.min(b, Number.isFinite(n) ? n : a));
};
const clamp01 = (v) => clamp(v, 0, 1);

export function iaFormIndex(form = 0) {
  const n = Number(form);
  return clamp(Math.floor(Number.isFinite(n) ? n : 0), 0, 4);
}
export function iaFormIdentity(form = 0) {
  return IA_FORMS[iaFormIndex(form)];
}
export function iaGeometry(form = 0) {
  return IA_GEOMETRY[iaFormIndex(form)];
}

/** Hash determinista [0,1): mismo t ⇒ mismo valor, sin aleatorios. */
export function iaHash(n = 0) {
  let x = (Math.floor(Math.abs(Number(n) || 0)) * 2654435761) >>> 0;
  x ^= x >>> 15; x = (x * 2246822519) >>> 0; x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
}

/**
 * Mood puro de la ventana-ojos. >=8 moods entre estados/castSlots.
 * castSlot: 0=J pregunta, 1=K escucha/escaneo, 2=L conclusión, 3=U familia.
 */
export function iaMood(pose = {}) {
  const p = pose || {};
  const st = p.state || "idle";
  if (st === "dead") return "off";
  if (st === "hurt") return "glitch";
  if (st === "rest") return "sleep";
  if (st === "victory" || st === "dance") return "star";
  if (st === "fall" || st === "wall") return "wow";
  if (st === "cast") {
    const slot = clamp(Math.floor(Number(p.castSlot) || 0), 0, 3);
    return ["curious", "scan", "focus", "heart"][slot];
  }
  if (st === "attack") return "focus";
  if (st === "idle" && clamp01(p.flourish) > 0) {
    return (Math.floor(Number(p.flourishN) || 0) % 2 === 0) ? "think" : "happy";
  }
  if (st === "run" || st === "jump" || st === "glide") return "curious";
  return "normal";
}

/**
 * Glitch: solo síntoma de hurt, nunca decoración.
 * - |dx|,|dy| <= 2.5 u, escalan con hurt y decaen con él.
 * - Semilla cambia como mucho cada 3 frames (floor(t/3)): imposible estrobo.
 * - Ojos y firma NUNCA se desplazan (eyeDx/signatureDx siempre 0).
 * - reduceMotion: desplazamiento fijo 0.8*hurt, sin rebanadas, constante en t.
 */
export function iaGlitch(pose = {}) {
  const p = pose || {};
  const zero = { dx: 0, dy: 0, sliceAlpha: 0, seed: 0, eyeDx: 0, eyeDy: 0, signatureDx: 0, signatureDy: 0 };
  if ((p.state || "idle") !== "hurt") return zero;
  const h = clamp01(p.hurt === undefined ? 0.5 : p.hurt);
  if (h <= 0) return zero;
  if (p.reduceMotion) {
    return { ...zero, dx: 0.8 * h, dy: 0, sliceAlpha: 0, seed: 0 };
  }
  const seed = Math.floor(Math.max(0, Number(p.t) || 0) / 3);
  const a = iaHash(seed * 2 + 1) * Math.PI * 2;
  const amp = 2.5 * h;
  return {
    dx: Math.cos(a) * amp,
    dy: Math.sin(a) * amp * 0.45,
    sliceAlpha: Math.min(0.45, 0.45 * h),
    seed, eyeDx: 0, eyeDy: 0, signatureDx: 0, signatureDy: 0,
  };
}

/** Actuación de cast: carga → suelta → asentamiento, por slot J/K/L/U. */
export function iaCastActing(pose = {}) {
  const p = pose || {};
  if ((p.state || "idle") !== "cast") return null;
  const k = clamp01(p.cast);
  const slot = clamp(Math.floor(Number(p.castSlot) || 0), 0, 3);
  const load = k < 0.45 ? Math.sin((k / 0.45) * Math.PI * 0.5) : 1;
  const release = k >= 0.45 && k < 0.75 ? Math.sin(((k - 0.45) / 0.3) * Math.PI) : 0;
  const settle = k >= 0.75 ? 1 - (k - 0.75) / 0.25 : 0;
  return { slot, k, load, release, settle, rise: -load * 2 - release * 3 };
}

/** Ritual idle: 0 «Recompila» (par) / 1 «Pregunta a la familia» (impar). */
export function iaRitualState(pose = {}) {
  const p = pose || {};
  if (p.reduceMotion || (p.state || "idle") !== "idle") return null;
  const phase = clamp01(p.flourish);
  if (phase <= 0) return null;
  const scene = Math.abs(Math.floor(Number(p.flourishN) || 0)) % 2;
  return { scene, phase, alpha: Math.sin(phase * Math.PI) };
}

/**
 * Objetivos de manos-tetra (equivalente puro al IK de Kilo):
 * {front:[x,y,open,rot], back:[x,y,open,rot]} en unidades de arte.
 * En Bit son las dos esquirlas; el arte decide cómo pintarlas.
 */
export function iaHandTargets(pose = {}, form = 0) {
  const p = pose || {};
  const g = iaGeometry(form === undefined ? p.form : form);
  const st = p.state || "idle";
  const t = p.reduceMotion ? 0 : (Number(p.t) || 0);
  let [fx, fy] = g.handFront;
  let [bx, by] = g.handBack;
  let fo = 0.6, bo = 0.6, fr = 0.3, br = -0.3;
  if (!p.reduceMotion && st === "idle") {
    fy += Math.sin(t * 0.055 - 0.6) * 1.6;
    by += Math.sin(t * 0.055 - 1.1) * 1.6;
  }
  if (st === "run") { fx -= 6; fy += 3; bx -= 8; by += 2; fo = 0.3; bo = 0.3; }
  else if (st === "jump") { fy -= 10; by -= 8; fo = 1; bo = 1; }
  else if (st === "fall" || st === "glide") { fy -= 12; by -= 12; fx += 3; bx -= 3; fo = 1; bo = 1; }
  else if (st === "wall") { fx -= 4; fy -= 6; bx += 6; by += 4; }
  else if (st === "attack") {
    const k = clamp01(p.atk);
    const anti = k < 0.35 ? Math.sin((k / 0.35) * Math.PI) : 0;
    const ext = k >= 0.35 ? Math.sin(((k - 0.35) / 0.65) * Math.PI) : 0;
    fx += -4 * anti + 18 * ext; fy += 2 * anti - 3 * ext;
    bx -= 3 * ext; fo = 0.4 + ext * 0.6; fr = 0.3 + ext * 0.7;
  } else if (st === "cast") {
    const acting = iaCastActing(p);
    const slot = acting ? acting.slot : 0;
    const pulse = acting ? Math.max(acting.load, acting.release) : 0;
    if (slot === 0) { fy -= 12 * pulse; fx += 4 * pulse; fo = 1; }              // J: pregunta, mano arriba
    else if (slot === 1) { fx += 8 * pulse; bx -= 8 * pulse; fo = 1; bo = 1; }  // K: abre el modelo
    else if (slot === 2) { fx += (g.core[0] - fx) * 0.55 * pulse; fy += (g.core[1] - fy) * 0.55 * pulse;
                           bx += (g.core[0] - bx) * 0.55 * pulse; by += (g.core[1] - by) * 0.55 * pulse; } // L: converge
    else { fy -= 14 * pulse; by -= 14 * pulse; fx += 5 * pulse; bx -= 5 * pulse; fo = 1; bo = 1; }          // U: abrazo orbital
  } else if (st === "hurt") {
    const h = clamp01(p.hurt === undefined ? 0.5 : p.hurt);
    fx += 5 * h; fy -= 6 * h; bx -= 5 * h; by -= 6 * h; fo = 1; bo = 1; // cruz abierta
  } else if (st === "rest") { fx -= 6; fy += 8; bx += 6; by += 8; fo = 0.15; bo = 0.15; }
  else if (st === "victory" || st === "dance") {
    const wave = p.reduceMotion ? 0 : Math.sin(t * 0.22);
    fy -= 14 + wave * 3; by -= 14 - wave * 3; fo = 1; bo = 1; fr = wave * 0.5; br = -wave * 0.5;
  } else if (st === "dead") { fy += 16; by += 16; fo = 0; bo = 0; }
  else if (st === "idle" && clamp01(p.flourish) > 0 && Math.abs(Math.floor(Number(p.flourishN) || 0)) % 2 === 1) {
    fy -= 10; fr = p.reduceMotion ? 0.4 : Math.sin(t * 0.3) * 0.5; fo = 1; // saluda en «Pregunta»
  }
  return { front: [fx, fy, fo, fr], back: [bx, by, bo, br] };
}

const NEUTRAL_BOOST = Object.freeze({
  hover: 0, lean: 0, squashX: 1, squashY: 1, shardSpread: 1,
  ringTilt: 0, ringSpin: 0, tailLag: 0, coreGlow: 0.35,
  glitchAmount: 0, rest: 0, celebrate: 0, lookX: 0, lookY: 0, cursorAlpha: 0.65,
});

/**
 * Impulso de pose puro. El arte solo lo interpreta; ninguna pose se calcula
 * dentro del dibujo. reduceMotion ⇒ movimiento neutro (las banderas
 * semánticas rest/celebrate se conservan para pintar la pose estática).
 * dead ⇒ neutro apagado (coreGlow bajo); el arte baja las piezas.
 */
export function iaPoseBoost(pose = {}) {
  const p = pose || {};
  const st = p.state || "idle";
  const rest = st === "rest" ? 1 : 0;
  const celebrate = (st === "victory" || st === "dance") ? 1 : 0;
  if (st === "dead") return { ...NEUTRAL_BOOST, coreGlow: 0.12, shardSpread: 0.7 };
  if (p.reduceMotion) return { ...NEUTRAL_BOOST, rest, celebrate, shardSpread: rest ? 0.3 : 1 };

  const t = Number(p.t) || 0;
  const form = iaFormIndex(p.form);
  const out = { ...NEUTRAL_BOOST, rest, celebrate };
  // Mirada cuantizada: el suavizado lo aporta el bucket de caché, no estado.
  const look = p.look || {};
  out.lookX = Math.round(clamp(look.x === undefined ? 1 : look.x, -1, 1) * 4) / 4;
  out.lookY = Math.round(clamp(look.y, -1, 1) * 4) / 4;
  // Cursor `_`: parpadeo lento, nunca on/off duro.
  out.cursorAlpha = st === "rest" ? 0 : 0.25 + 0.65 * (0.5 + 0.5 * Math.sin(t * (Math.PI * 2 / 90)));

  const hoverAmp = form === 4 ? 1.2 : 2.0;
  if (st === "idle") {
    out.hover = Math.sin(t * 0.055) * hoverAmp;
    out.lean = 0.03 * Math.sin(t * 0.045);
    out.ringSpin = Math.sin(t * 0.04 - 0.6) * 0.22; // oscila, nunca cierra la C
    out.tailLag = Math.sin(t * 0.055 - 1.1) * 2;
    out.coreGlow = 0.35 + 0.15 * Math.sin(t * 0.07);
    const ritual = iaRitualState(p);
    if (ritual && ritual.scene === 0) out.shardSpread = 1 + Math.sin(ritual.phase * Math.PI) * 2.2; // Recompila
  } else if (st === "run") {
    const ph = Number.isFinite(Number(p.phase)) ? Number(p.phase) : t * 0.26;
    out.hover = -1.5 + Math.sin(ph * 2) * 0.8;
    out.lean = 0.20 + 0.04 * Math.sin(ph * 2);
    out.ringTilt = 0.18; out.ringSpin = Math.sin(ph - 0.6) * 0.25;
    out.tailLag = -14; out.shardSpread = 1.3;
  } else if (st === "jump") {
    out.squashY = 1.10; out.squashX = 0.94; out.shardSpread = 0.4;
    out.hover = -2; out.tailLag = -3; out.lean = 0.06;
  } else if (st === "fall") {
    out.squashY = 0.92; out.squashX = 1.06; out.shardSpread = 2.2;
    out.ringTilt = -0.12; out.tailLag = 4;
  } else if (st === "glide") {
    out.lean = 0.12; out.ringTilt = 0.08; out.shardSpread = 1.6; out.tailLag = -10;
  } else if (st === "wall") {
    out.lean = -0.10; out.shardSpread = 0.6; out.tailLag = 6;
  } else if (st === "attack") {
    const k = clamp01(p.atk);
    const anti = k < 0.35 ? Math.sin((k / 0.35) * Math.PI) : 0;
    const ext = k >= 0.35 ? Math.sin(((k - 0.35) / 0.65) * Math.PI) : 0;
    out.lean = -0.14 * anti + 0.10 * ext;
    out.squashY = 1 - anti * 0.08 + ext * 0.04;
    out.squashX = 1 + anti * 0.06 + ext * 0.05;
    out.shardSpread = 1 - anti * 0.3 + ext * 0.5;
    out.coreGlow = 0.35 + ext * 0.6;
  } else if (st === "cast") {
    const acting = iaCastActing(p);
    const pulse = acting ? Math.max(acting.load, acting.release) : 0;
    out.hover = acting ? acting.rise : 0;
    out.coreGlow = 0.35 + pulse * (acting && acting.slot === 2 ? 1.45 : 0.8);
    if (acting && acting.slot === 1) out.shardSpread = 1 + pulse * 0.8;        // K abre
    if (acting && acting.slot === 2) out.shardSpread = acting.release > 0 ? 1 + acting.release * 1.6 : 1 - acting.load * 0.8; // L converge→explota
    if (acting && acting.slot === 3) { out.ringSpin = Math.sin(clamp01(p.cast) * Math.PI) * 0.35; out.shardSpread = 1 + pulse * 0.6; }
  } else if (st === "hurt") {
    const h = clamp01(p.hurt === undefined ? 0.5 : p.hurt);
    out.lean = -0.18 * h;
    out.shardSpread = 1 + h * 1.2;
    out.glitchAmount = h;
    out.coreGlow = 0.35 - h * 0.15;
  } else if (st === "rest") {
    out.hover = 5; // baja al nido (y positivo = hacia el suelo)
    out.shardSpread = 0.3;
    out.squashY = 0.96 + Math.sin(t * 0.03) * 0.02;
    out.squashX = 1.04;
    out.coreGlow = 0.22;
    out.ringTilt = 0.05;
  } else if (celebrate) {
    out.hover = -Math.abs(Math.sin(t * 0.22)) * 4;
    out.ringSpin = Math.sin(t * 0.11) * 0.35; // la abertura oscila, no da la vuelta: firma legible
    out.shardSpread = 1.8;
    out.coreGlow = 0.8 + Math.sin(t * 0.3) * 0.2;
    out.tailLag = Math.sin(t * 0.22 - 1.1) * 5;
  }
  const land = clamp01(p.land);
  if (land > 0 && st !== "attack" && st !== "rest") {
    out.squashY -= land * 0.10; out.squashX += land * 0.08;
  }
  return out;
}

/**
 * FIRMA PERMANENTE: anillo C grueso abierto hacia el frente-abajo + un único
 * píxel huérfano ámbar flotando EN la abertura. Presente en las 5 formas y
 * en todas las poses (rest/dead atenuada, nunca ausente, nunca cerrada).
 * La abertura oscila con ringSpin pero está acotada: gapCenter siempre en
 * [0.25, 1.05] rad (0 = frente +x, positivo hacia abajo), gapHalf >= 0.38.
 * El píxel crece con la forma para seguir siendo masa a 32 px (ver
 * iaSignatureAt32): es un píxel-pieza, no un punto decorativo.
 */
export function iaSignature(form = 0, pose = {}) {
  const p = pose || {};
  const f = iaFormIndex(form === undefined || form === null ? p.form : form);
  const g = IA_GEOMETRY[f];
  const st = p.state || "idle";
  const boost = iaPoseBoost({ ...p, form: f });
  const acting = iaCastActing(p);
  let gapHalf = 0.52;
  if (acting && acting.slot === 1) gapHalf += 0.33 * Math.max(acting.load, acting.release); // K abre del todo
  if (st === "rest") gapHalf = 0.42;
  if (st === "dead") gapHalf = 0.38;
  const gapCenter = clamp(0.65 + boost.ringSpin, 0.25, 1.05);
  const cx = 0;
  const cy = g.ringY + boost.hover + (st === "dead" ? 10 : 0) + (st === "rest" ? 4 : 0);
  const r = g.ringR;
  const ry = r * 0.42; // elipse de levitación: plato, no aro frontal
  const orphanSize = Math.max(6, r * 0.36);
  const orphan = {
    x: cx + Math.cos(gapCenter) * r,
    y: cy + Math.sin(gapCenter) * ry,
    size: orphanSize,
    color: IA_AMBER,
    alpha: st === "dead" ? 0.4 : st === "rest" ? 0.85 : 1,
  };
  return {
    form: f, cx, cy, r, ry, thickness: g.ringThickness,
    gapCenter, gapHalf, gapStart: gapCenter - gapHalf, gapEnd: gapCenter + gapHalf,
    orphan,
    outer: g.outerRingR ? { r: g.outerRingR, ry: g.outerRingR * 0.42, thickness: 3.2 } : null,
  };
}

/**
 * Lógica de legibilidad a miniatura: si el cuerpo entero se escala a
 * targetHeight px (selector ~32), ¿sobrevive la firma?
 * legible ⇔ píxel huérfano >= 2 px, trazo del anillo >= 0.9 px, alfa >= 0.4
 * y abertura >= 0.76 rad en total. Puro: no necesita canvas.
 */
export function iaSignatureAt32(form = 0, pose = {}, targetHeight = 32) {
  const sig = iaSignature(form, pose);
  const g = IA_GEOMETRY[sig.form];
  const scale = (Number(targetHeight) || 32) / g.anatomyHeight;
  const orphanPx = sig.orphan.size * scale;
  const ringPx = sig.thickness * scale;
  return {
    scale, orphanPx, ringPx, alpha: sig.orphan.alpha,
    gapRad: sig.gapHalf * 2,
    legible: orphanPx >= 2 && ringPx >= 0.9 && sig.orphan.alpha >= 0.4 && sig.gapHalf * 2 >= 0.76,
  };
}

/**
 * Envolvente (bbox) estimada desde la geometría declarada + pose: prisma,
 * torso, anillo C, manos/esquirlas, cola, nodos, corona y estrellas.
 * No es bbox alfa medida: esa se verifica con hoja de contacto en Chromium
 * al integrar. Sirve como guardián barato de que nada se sale de la
 * envolvente declarada ni explota con poses basura.
 */
export function iaBodyBBox(form = 0, pose = {}) {
  const p = pose || {};
  const f = iaFormIndex(form === undefined || form === null ? p.form : form);
  const g = IA_GEOMETRY[f];
  const boost = iaPoseBoost({ ...p, form: f });
  const sig = iaSignature(f, p);
  const hands = iaHandTargets(p, f);
  const pts = [];
  const add = (x, y, pad = 0) => { pts.push([x - pad, y - pad], [x + pad, y + pad]); };
  const dy = boost.hover + ((p.state || "idle") === "dead" ? 6 : 0);
  for (const pt of Object.values(g.prism)) add(pt[0] * boost.squashX, pt[1] * boost.squashY + dy);
  if (g.torso) for (const pt of Object.values(g.torso)) add(pt[0], pt[1] + dy);
  add(sig.cx, sig.cy, 0);
  pts.push([sig.cx - sig.r - sig.thickness / 2, sig.cy - sig.ry - sig.thickness / 2]);
  pts.push([sig.cx + sig.r + sig.thickness / 2, sig.cy + sig.ry + sig.thickness / 2]);
  if (sig.outer) {
    pts.push([-sig.outer.r - 3, sig.cy - sig.outer.ry - 3]);
    pts.push([sig.outer.r + 3, sig.cy + sig.outer.ry + 3]);
  }
  add(sig.orphan.x, sig.orphan.y, sig.orphan.size / 2);
  add(hands.front[0], hands.front[1] + dy, g.handR);
  add(hands.back[0], hands.back[1] + dy, g.handR);
  if (g.nodeCount) { add(-27, -72 + dy, 5); add(27, -58 + dy, 5); }
  if (g.crown) add(3, g.top + dy, 4);
  // Cola de píxeles: del vértice inferior hacia y≈0, con lag horizontal.
  const tailTop = g.torso ? g.torso.bottom[1] : g.prism.bottom[1];
  add(boost.tailLag * 0.6, Math.min(0, tailTop + dy + 24), 3);
  add(0, 0, 0); // ancla de suelo
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const [x, y] of pts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  // La inclinación (lean) ensancha la envolvente de forma acotada.
  const leanPad = Math.abs(boost.lean) * g.anatomyHeight * 0.5;
  minX -= leanPad; maxX += leanPad;
  return {
    form: f, minX, minY, maxX, maxY,
    width: maxX - minX, height: maxY - minY,
    declaredTop: g.top, declaredWidth: g.width, declaredHeight: g.anatomyHeight,
  };
}
