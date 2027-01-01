// ============================================================================
// IA · KIT «HILO DE PENSAMIENTO» — lógica pura y determinista.
// Destino en el repo: systems/ia-kit.js (este archivo vive en patch/ hasta
// que se aplique; ver ../02-kit-hilo.md para los diffs de integración).
//
// IA publica su predicción (fantasma con corchetes donde VA A ESTAR el
// enemigo), el golpe llega a ese punto y, si el enemigo está ahí, la
// hipótesis queda confirmada y cose un nodo del Hilo (◉─◉─◉). A los 3
// nodos, «Conclusión lista»: la siguiente L/I/P/U sale DEMOSTRADA y consume
// el hilo. Fallar no castiga: «recalculando…» + Dato suelto (◇) que ensancha
// la siguiente predicción.
//
// Reglas duras (diseño ia/parts/02-kit-sinergia.md):
//  - Ids internos intactos: ofuda / sleeve / maw / ia_ascend / ia_finale /
//    signal_guest. Solo cambia el nombre visible y la rama IA de los casters.
//  - Ningún número base cambia (daños, CD, radios de hoy): todo el poder
//    nuevo exige confirmar la predicción o gastar una Conclusión lista.
//  - Yomi intacta: este módulo no sabe nada de ella y nada aquí la toca.
//  - Sin DOM, sin Math.random, sin Date.now: el reloj entra en frames
//    (game.t) por parámetro. Ninguna función muta su entrada.
// ============================================================================

const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, num(v, a)));
const clampInt = (v, a, b) => Math.round(clamp(v, a, b));
const deepFreeze = (o) => {
  if (o && typeof o === "object") {
    for (const v of Object.values(o)) deepFreeze(v);
    Object.freeze(o);
  }
  return o;
};

// --- Constantes del Hilo ----------------------------------------------------
export const THREAD_MAX = 3;               // nodos para «Conclusión lista»
export const THREAD_WINDOW_F = 540;        // 9 s desde la última confirmada
export const THREAD_READY_WINDOW_F = 720;  // 12 s con la Conclusión lista
export const THREAD_DECAY_F = 270;         // tras caer un nodo, quedan 4,5 s
export const DATO_MAX = 2;                 // Datos sueltos acumulables
export const DATO_WINDOW_F = 360;          // un Dato vive 6 s
export const DATO_RADIUS_PX = 10;          // cada Dato: +10 px de confirmación
export const DATO_LEAD_F = 3;              // cada Dato: −3 f de anticipación
export const PREDICT_CAP_PX = 180;         // una predicción no cruza la sala
export const PREDICT_DAMP = 0.92;          // freno terrestre (la IA enemiga gira)
export const PREDICT_GRAVITY = 0.04;       // gravedad aérea suave (vy de vuelo)
export const MARK_FRAMES = 240;            // marca «analizado» (hoy: 4 s)

// Anticipación (lead, en frames) por tecla. J es dinámico: lo que tarda el
// ping en llegar. El resto, fijos de diseño.
export const IA_LEAD = deepFreeze({ J: null, K: 18, L: 12, I: 16, P: 30, U: 20 });

// Tope de nodos que cada lanzamiento puede coser (anti-granja). U no
// construye (gasta o espectáculo); H da Dato, no nodo.
export const IA_GAIN_CAP = deepFreeze({ J: 1, K: 1, L: 2, I: 1, P: 2, U: 0, H: 0 });

// Solo estas teclas pueden gastar una Conclusión lista. J y K son los
// constructores: con el hilo lleno, confirmar con ellas solo refresca.
export const IA_SPEND_SLOTS = deepFreeze(["L", "I", "P", "U"]);

// --- Tabla del kit ------------------------------------------------------------
// cdMs / dmg / radios son EXACTAMENTE los de hoy (ability-catalog.js,
// abilities.js, hero-combos.js, evolution-attacks.js a HEAD 14389bc).
// dmg: [base, porEvo] antes de pw(p). «dem» = versión demostrada (gasta hilo).
export const IA_KIT = deepFreeze({
  J: {
    slot: "J", id: "ofuda", name: "Hipótesis", unlockEvo: 0, cdMs: 560,
    color: "#4ff0c8", hypothesisColor: "#ff7f6e", // coral = sin confirmar
    thinkF: 12,           // línea de cálculo + fantasma antes de disparar
    speed: [15, 1],       // px/f del ping hacia el punto predicho (hoy 13+evo
                          // teledirigido; +2 compensa no perseguir)
    dmg: [16, 3], stun: 12, markF: MARK_FRAMES,
    range: 420, bounceRange: 260, hops: [1, 1, 2, 2, 3], // YOMI_PING_HOPS hoy
    radiusBase: 34, radiusPerEvo: 4,  // explosión: 34+4·evo+incertidumbre+10·datos
    nearMissMul: 1.4,     // dentro de r·1.4 marca sin coser («casi lo tengo»)
    maxLive: 3,           // hipótesis vivas a la vez
    builds: 1, spends: false,
    desc: "J publica dónde va a estar el enemigo (corchetes coral) y el ping vuela a ese punto. Si acierta, cose un nodo ◉ del Hilo; si falla, ganas un Dato ◇.",
  },
  K: {
    slot: "K", id: "sleeve", name: "Modelo del entorno", unlockEvo: 1, cdMs: 2900,
    color: "#7ef7e4",
    modelF: 10,           // grafo de fantasmas antes de que barra el anillo
    ringF: 30, radiusByEvo: [300, 345, 390, 435, 480], // YOMI_SCAN_RADIUS hoy
    dmg: [16, 4], bossMul: 0.75, markF: MARK_FRAMES,
    confirmBase: 46,      // confirmado si está a ≤46+10·datos px de su fantasma
    stunConfirm: 24, stunMiss: 12, // hoy stun 24 siempre: el completo se gana
    maxGhosts: 12,
    builds: 1, spends: false,
    desc: "K dibuja el modelo: un fantasma por enemigo y el anillo barre encima. Quien esté donde el modelo decía queda aturdido del todo y cose un nodo ◉.",
  },
  L: {
    slot: "L", id: "maw", name: "Conclusión", unlockEvo: 2, cdMs: 5800,
    color: "#ff7f6e",
    chargeF: 14, life: 28, strikeLife: 14, // hoy: life 22, golpe a ceil(22·.55)
    len: [300, 35], half: [20, 3], dmg: [30, 6],
    markedMul: 1.7, heal: [2, 1],          // por analizado consumido
    dem: { lenBonus: 60, halfBonus: 10, markedMul: 2.0, healBonus: 1 },
    builds: 2, spends: true,
    desc: "L carga el árbol de decisión sobre los analizados y dispara el haz: crítico ×1.7 y cura por aprendido. Con Conclusión lista sale DEMOSTRADA (más larga, ancha y ×2.0).",
  },
  I: {
    slot: "I", id: "ia_ascend", name: "Atajo calculado", unlockEvo: 3, cdMs: 3600,
    color: "#91f6d2",
    dashF: 24, dashVx: 10, pulseDmg: 32, pulseR: 48, bandDmg: 52,
    bandRange: 220, routePx: [200, 10],    // fantasma propio a x+face·(200+10·evo)
    dem: { pulseDmg: 38, invulnF: 18, decoy: { delayF: 20, r: 70, dmg: 24, stun: 14 } },
    builds: 1, spends: true,
    desc: "I dibuja su ruta y cruza por ella: pulso al pasar y golpe a los analizados en la banda. Demostrada: invulnerable y deja un nodo señuelo que explota detrás.",
  },
  P: {
    slot: "P", id: "ia_finale", name: "Demostración", unlockEvo: 4,
    cdMs: null, charge: 100,               // sin CD: cuesta la barra finisher
    color: "#91f6d2",
    zoneR: 112, localR: 88, pulses: [12, 40, 68],
    dmgMarked: 58, dmgLocal: 34, missRefund: 15, // si escapa de todo, devuelve 15
    dem: { radiusBonus: 24, dmgMarked: 66, extraPulse: 92 },
    builds: 2, spends: true,
    desc: "P fija la zona y sus salidas previstas: tres pulsos sobre el analizado. Demostrada (Q.E.D.): zona mayor, daño 66 y un cuarto pulso.",
  },
  U: {
    slot: "U", id: "signal_guest", name: "Red de la familia", unlockEvo: 0, cdMs: 18000,
    color: "#4ff0c8",
    weaveF: 24, nodes: 6, dmg: [26, 6], markF: MARK_FRAMES,
    companionF: 480, fieldF: 150,          // contrato actual, sin tocar
    dem: { nodes: 10, dmg: [34, 6], companionBonusF: 120 },
    builds: 0, spends: true,
    desc: "U teje la red: IA, su compañero y los analizados enlazados reciben el golpe donde van a estar. Demostrada: hasta 10 nodos y el compañero se queda más.",
  },
});

// H no se rediseña; solo se engancha: tocar a un analizado recoge un Dato.
export const IA_MELEE = deepFreeze({
  slot: "H", name: "Pulso de bits", datoOnMarked: true,
  desc: "H sobre un enemigo analizado recoge un Dato suelto ◇.",
});

const evoOf = (evo) => clampInt(evo, 0, 4);
const scaled = (pair, evo) => pair[0] + pair[1] * evoOf(evo);

/**
 * Números efectivos de una tecla a una evolución, en modo normal o
 * demostrado. Puro: el caster solo lee esto y crea su FX.
 * Devuelve null para teclas desconocidas; «dem» solo aplica a L/I/P/U
 * (en J/K se ignora: nunca gastan).
 */
export function kitNumbers(slot, evo = 0, dem = false) {
  const k = IA_KIT[slot];
  if (!k) return null;
  const e = evoOf(evo);
  const d = dem && k.spends ? k.dem : null;
  switch (slot) {
    case "J": return { ...k, evo: e, dem: false, dmg: scaled(k.dmg, e),
      speed: scaled(k.speed, e), hops: k.hops[e], radius: k.radiusBase + k.radiusPerEvo * e };
    case "K": return { ...k, evo: e, dem: false, dmg: scaled(k.dmg, e), radius: k.radiusByEvo[e] };
    case "L": return { ...k, evo: e, dem: !!d, dmg: scaled(k.dmg, e),
      len: scaled(k.len, e) + (d ? d.lenBonus : 0),
      half: scaled(k.half, e) + (d ? d.halfBonus : 0),
      markedMul: d ? d.markedMul : k.markedMul,
      healPerLearned: scaled(k.heal, e) + (d ? d.healBonus : 0) };
    case "I": return { ...k, evo: e, dem: !!d, routePx: scaled(k.routePx, e),
      pulseDmg: d ? d.pulseDmg : k.pulseDmg,
      invulnF: d ? d.invulnF : 0, decoy: d ? { ...d.decoy } : null };
    case "P": return { ...k, evo: e, dem: !!d,
      zoneR: k.zoneR + (d ? d.radiusBonus : 0), localR: k.localR + (d ? d.radiusBonus : 0),
      dmgMarked: d ? d.dmgMarked : k.dmgMarked,
      pulses: d ? [...k.pulses, d.extraPulse] : [...k.pulses] };
    case "U": return { ...k, evo: e, dem: !!d,
      nodes: d ? d.nodes : k.nodes, dmg: scaled(d ? d.dmg : k.dmg, e),
      companionF: k.companionF + (d ? d.companionBonusF : 0) };
    default: return null;
  }
}

// --- Predicción ---------------------------------------------------------------

/** Centro de una caja {x,y,w,h}; si no hay w/h, x/y ya es el centro. */
export function centerOf(e) {
  if (!e || typeof e !== "object") return { x: 0, y: 0 };
  return { x: num(e.x) + num(e.w) / 2, y: num(e.y) + num(e.h) / 2 };
}

/**
 * Anticipación en frames para una tecla. J: lo que tarda el ping en llegar
 * (dist/13, entre 10 y 26). Cada Dato suelto resta 3 f (mínimo 8): con más
 * datos, IA se atreve a predecir más cerca del presente.
 */
export function leadFor(slot, dist = 0, datos = 0) {
  const base = slot === "J"
    ? clamp(num(dist) / 13, 10, 26)
    : (IA_LEAD[slot] ?? 12);
  return Math.max(8, base - DATO_LEAD_F * clampInt(datos, 0, DATO_MAX));
}

/**
 * Dónde va a estar el enemigo dentro de `lead` frames.
 * e: caja {x,y,w,h,vx,vy} (como el juego) u opts.airborne para voladores.
 * Terrestre: avanza amortiguado (×0.92: la IA enemiga frena y gira, la
 * extrapolación lineal pura sobrepasa) y la y no se mueve.
 * Aéreo: lineal + gravedad suave 0.04 (½·g·lead² = 0.02·lead²).
 * El desplazamiento total se capa a 180 px.
 * → { x, y, dx, dy, lead, uncertainty, airborne }  (x,y = centro predicho)
 * uncertainty crece con la velocidad: es el anillo que «duda» en pantalla.
 */
export function predictPoint(e, lead, opts = {}) {
  const c = centerOf(e);
  const vx = num(e?.vx), vy = num(e?.vy);
  const L = clamp(lead, 0, 60);
  const airborne = !!(opts.airborne ?? e?.airborne);
  let dx, dy;
  if (airborne) {
    dx = vx * L;
    dy = vy * L + 0.5 * PREDICT_GRAVITY * L * L;
  } else {
    dx = vx * L * PREDICT_DAMP;
    dy = 0;
  }
  const mag = Math.hypot(dx, dy);
  if (mag > PREDICT_CAP_PX) {
    dx = dx / mag * PREDICT_CAP_PX;
    dy = dy / mag * PREDICT_CAP_PX;
  }
  return {
    x: c.x + dx, y: c.y + dy, dx, dy, lead: L, airborne,
    uncertainty: clamp(Math.abs(vx) * 2.2 + Math.abs(vy) * 1.2, 0, 26),
  };
}

/**
 * Radio de confirmación: base de la tecla + incertidumbre + 10 px por Dato
 * + un cuarto del lado menor del objetivo (un jefe enorme no exige precisión
 * de píxel sobre su centro).
 */
export function confirmRadius(base, uncertainty = 0, datos = 0, target = null) {
  const sizeBonus = target ? Math.min(num(target.w), num(target.h)) / 4 : 0;
  return Math.max(0, num(base)) + clamp(uncertainty, 0, 26)
    + DATO_RADIUS_PX * clampInt(datos, 0, DATO_MAX) + Math.max(0, sizeBonus);
}

/** ¿Estaba el enemigo donde la predicción decía? (borde incluido: ≤ confirma) */
export function isConfirmed(pred, e, radius) {
  if (!pred || !e) return false;
  const c = centerOf(e);
  return Math.hypot(c.x - num(pred.x), c.y - num(pred.y)) <= Math.max(0, num(radius));
}

/** «Casi lo tengo»: fuera del radio pero dentro de r·1.4 → marca, sin nodo. */
export function isNearMiss(pred, e, radius, mul = IA_KIT.J.nearMissMul) {
  if (!pred || !e) return false;
  const c = centerOf(e);
  const d = Math.hypot(c.x - num(pred.x), c.y - num(pred.y));
  return d > Math.max(0, num(radius)) && d <= Math.max(0, num(radius)) * num(mul, 1.4);
}

/**
 * Geometría pura del fantasma: los 4 corchetes de esquina (como
 * drawYomiMarks, pero sobre el punto predicho) + anillo de incertidumbre.
 * El DRW solo traza segmentos; aquí no hay canvas.
 * pred: salida de predictPoint. target: enemigo (para w/h) o null.
 * → { box:{x,y,w,h}, corner, segments:[[x1,y1,x2,y2]×8], ring:{x,y,r} }
 */
export function ghostBrackets(pred, target = null, opts = {}) {
  const pad = num(opts.pad, 4);
  const w = Math.max(12, num(target?.w, 36)) + pad * 2;
  const h = Math.max(12, num(target?.h, 36)) + pad * 2;
  const x = num(pred?.x) - w / 2, y = num(pred?.y) - h / 2;
  const corner = Math.min(9, w * 0.3);
  const segments = [];
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    segments.push([px + sx * corner, py, px, py], [px, py, px, py + sy * corner]);
  }
  return {
    box: { x, y, w, h }, corner, segments,
    ring: { x: num(pred?.x), y: num(pred?.y),
      r: confirmRadius(opts.base ?? 0, pred?.uncertainty ?? 0, opts.datos ?? 0, target) },
  };
}

/**
 * Los 3 nodos de la línea de cálculo mano→fantasma, que se encienden en
 * orden durante la telegrafía («estoy calculando»). Con reduceMotion el DRW
 * los pinta ya encendidos: la información no depende del movimiento.
 * → [{x, y, lit}×3] en ¼, ½ y ¾ del segmento.
 */
export function calculationNodes(from, pred, age = 0, thinkF = IA_KIT.J.thinkF) {
  const fx = num(from?.x), fy = num(from?.y);
  const px = num(pred?.x), py = num(pred?.y);
  const step = Math.max(1, num(thinkF, 12) / 3);
  return [0.25, 0.5, 0.75].map((k, i) => ({
    x: fx + (px - fx) * k, y: fy + (py - fy) * k, lit: num(age) >= i * step,
  }));
}

// --- Hilo de pensamiento --------------------------------------------------------
// Estado (vive en el jugador como p._iaThread, espejo de p._stitch):
// { nodes:0-3, datos:0-2, at, datoAt, confirmed, missed, spent }
// at/datoAt en frames (game.t). Todo puro: entrada intacta, salida nueva.

export function emptyThread() {
  return { nodes: 0, datos: 0, at: 0, datoAt: 0, confirmed: 0, missed: 0, spent: 0 };
}

function normalize(state) {
  const s = state && typeof state === "object" ? state : {};
  return {
    nodes: clampInt(s.nodes, 0, THREAD_MAX),
    datos: clampInt(s.datos, 0, DATO_MAX),
    at: num(s.at), datoAt: num(s.datoAt),
    confirmed: Math.max(0, Math.floor(num(s.confirmed))),
    missed: Math.max(0, Math.floor(num(s.missed))),
    spent: Math.max(0, Math.floor(num(s.spent))),
  };
}

const windowFor = (nodes) => (nodes >= THREAD_MAX ? THREAD_READY_WINDOW_F : THREAD_WINDOW_F);

/**
 * Decaimiento perezoso. Si la ventana caducó, cae UN nodo (nunca todos de
 * golpe) y la ventana se rearma a 4,5 s desde ahora; el HUD/update lo llama
 * cada frame, así que el siguiente nodo cae 4,5 s después si no confirmas.
 * Los Datos caducan a los 6 s. Idempotente a igual `now`.
 * → { ...state, decayed, datosExpired }
 */
export function tickThread(state, now) {
  const s = normalize(state);
  const t = num(now);
  let decayed = false, datosExpired = false;
  if (s.datos > 0 && t - s.datoAt > DATO_WINDOW_F) {
    s.datos = 0; datosExpired = true;
  }
  if (s.nodes > 0 && t - s.at > windowFor(s.nodes)) {
    s.nodes -= 1;
    // Rearme: que queden THREAD_DECAY_F en la ventana del NUEVO conteo
    // (3→2 también deja 4,5 s, no 1,5 s).
    s.at = t - (windowFor(s.nodes) - THREAD_DECAY_F);
    decayed = true;
  }
  return { ...s, decayed, datosExpired };
}

/**
 * Una predicción confirmada cose `gain` nodos (tope por tecla en
 * IA_GAIN_CAP; aquí se capa a 3), reinicia la ventana y consume los Datos
 * (ya cumplieron). Con el hilo lleno, confirmar solo refresca la ventana.
 * → { ...state, gained, ready, justReady, line }
 */
export function confirmThread(state, now, gain = 1) {
  const t = num(now);
  const s = tickThread(state, t);
  const before = s.nodes;
  const g = clampInt(gain, 0, THREAD_MAX);
  s.nodes = Math.min(THREAD_MAX, s.nodes + g);
  s.datos = 0;
  s.at = t;
  s.confirmed += 1;
  const ready = s.nodes >= THREAD_MAX;
  const justReady = before < THREAD_MAX && ready;
  return {
    nodes: s.nodes, datos: s.datos, at: s.at, datoAt: s.datoAt,
    confirmed: s.confirmed, missed: s.missed, spent: s.spent,
    gained: s.nodes - before, ready, justReady,
    line: justReady ? "◉─◉─◉ ¡CONCLUSIÓN LISTA!" : "◉ CONFIRMADA",
  };
}

/**
 * Una predicción fallada: NINGÚN nodo se pierde. Gana un Dato suelto
 * (máx. 2; fallar con 2 solo refresca su duración). No toca nodes ni at:
 * fallar es información, no error.
 * → { ...state, line: "¿? recalculando" }
 */
export function missThread(state, now) {
  const t = num(now);
  const s = normalize(state);
  if (s.datos > 0 && t - s.datoAt > DATO_WINDOW_F) s.datos = 0;
  s.datos = Math.min(DATO_MAX, s.datos + 1);
  s.datoAt = t;
  s.missed += 1;
  return { ...s, line: "¿? recalculando" };
}

/** Recibir daño no rompe nodos (IA ya es frágil); sí se le cae el papel. */
export function loseDatos(state) {
  return { ...normalize(state), datos: 0 };
}

export function isReady(state, now) {
  return tickThread(state, num(now)).nodes >= THREAD_MAX;
}

export function canSpend(state, now, slot) {
  if (slot !== undefined && !IA_SPEND_SLOTS.includes(slot)) return false;
  return isReady(state, now);
}

const SPEND_LINES = deepFreeze({
  L: "∴ CONCLUSIÓN DEMOSTRADA",
  I: "∴ ATAJO DEMOSTRADO",
  P: "∴ Q.E.D.",
  U: "∴ RED DEMOSTRADA · NINGUNA VOZ SE BORRA",
});

/**
 * Gasta la Conclusión lista en L/I/P/U. Con menos de 3 nodos, o en J/K/H,
 * devuelve null y no hay nada que aplicar (el caster sigue en modo normal).
 * Gastar no construye: el hilo vuelve a 0 conservando contadores.
 * → null | { state, empowered:true, slot, line }
 */
export function spendThread(state, now, slot) {
  if (slot !== undefined && !IA_SPEND_SLOTS.includes(slot)) return null;
  const t = num(now);
  const s = tickThread(state, t);
  if (s.nodes < THREAD_MAX) return null;
  return {
    state: { nodes: 0, datos: s.datos, at: t, datoAt: s.datoAt,
      confirmed: s.confirmed, missed: s.missed, spent: s.spent + 1 },
    empowered: true, slot: slot ?? null,
    line: SPEND_LINES[slot] ?? "∴ DEMOSTRADA",
  };
}

/**
 * Lo que pinta el HUD, ya calculado: el DOM solo vuelca esto.
 * label «◉─◉─○», datoLabel «◇◇», ventana restante 0..1 para la barrita,
 * y aria-label con el conteo en palabras (nunca solo color).
 */
export function threadHud(state, now) {
  const t = num(now);
  const s = tickThread(state, t);
  const ready = s.nodes >= THREAD_MAX;
  const label = [0, 1, 2].map((i) => (i < s.nodes ? "◉" : "○")).join("─");
  const datoLabel = "◇".repeat(s.datos);
  const windowLeft01 = s.nodes === 0 ? 0
    : clamp(1 - (t - s.at) / windowFor(s.nodes), 0, 1);
  const datoLeft01 = s.datos === 0 ? 0
    : clamp(1 - (t - s.datoAt) / DATO_WINDOW_F, 0, 1);
  return {
    nodes: s.nodes, datos: s.datos, ready, label, datoLabel,
    windowLeft01, datoLeft01,
    ariaLabel: "Hilo de pensamiento: " + s.nodes + " de 3 nodos"
      + (ready ? ", conclusión lista: tu siguiente L, I, P o U sale demostrada" : "")
      + (s.datos ? ", " + s.datos + (s.datos === 1 ? " dato suelto" : " datos sueltos") : ""),
    title: "Hilo de pensamiento: confirma predicciones para coser nodos. "
      + "A los 3, tu siguiente L, I, P o U sale demostrada. "
      + "Fallar da un Dato ◇ que facilita la siguiente predicción.",
  };
}
