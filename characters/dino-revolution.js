// ============================================================================
// DINO REVOLUTION · kit bebé honesto (↓+J+H+U), Eco de Huella y Modo coloso.
// Capa pura y determinista, plantilla Stitcho: sin DOM, sin aleatorios.
// La hitbox nunca se toca: titanScale solo multiplica la altura VISUAL y el
// dibujo ya ancla en los pies (characters/draw.js translate(footX, footY)).
// ============================================================================

export const DINO_TITAN = Object.freeze({
  span: 260,        // ticks de U (dino-combat castUltimate, sin cambios)
  maxScale: 1.45,   // bebé 64->93px · forma 4 140->203px
  growTicks: 12,    // 0,2 s de crecimiento con ease-out
  decayTicks: 30,   // últimos 0,5 s: encoge legible, sin pop al expirar
});

const clamp01 = v => Math.max(0, Math.min(1, Number.isFinite(+v) ? +v : 0));
const easeOutCubic = k => 1 - Math.pow(1 - k, 3);
const easeInOut = k => k * k * (3 - 2 * k);

/** Escala visual del Modo coloso según ticks restantes de U. 1 fuera de U. */
export function titanScale(remaining, span = DINO_TITAN.span) {
  const total = Math.max(1, Number(span) || DINO_TITAN.span);
  const left = Math.max(0, Math.min(total, Number(remaining) || 0));
  if (left <= 0) return 1;
  const elapsed = total - left;
  let k;
  if (elapsed < DINO_TITAN.growTicks) k = easeOutCubic(clamp01(elapsed / DINO_TITAN.growTicks));
  else if (left < DINO_TITAN.decayTicks) k = easeInOut(clamp01(left / DINO_TITAN.decayTicks));
  else k = 1;
  return 1 + (DINO_TITAN.maxScale - 1) * k;
}

/** Estado HUD de la U: escala actual, % restante y segundos legibles. */
export function titanHud(remaining, span = DINO_TITAN.span) {
  const total = Math.max(1, Number(span) || DINO_TITAN.span);
  const left = Math.max(0, Math.min(total, Number(remaining) || 0));
  return {
    active: left > 0,
    scale: titanScale(left, total),
    pct: Math.round(100 * left / total),
    seconds: Math.round(left / 6) / 10, // 60 ticks = 1 s
  };
}

/**
 * Eco de Huella: sinergia propia de Dino con las tres acciones del bebé
 * (↓ pisotón = 'fall', J mordisco, H garra). Alternar las tres distintas en
 * 6 s deja el siguiente pisotón resonante; repetir la misma deshace una
 * huella. Puro: entra estado, sale estado nuevo (como nextStitch).
 */
export const DINO_ECHO_WINDOW_MS = 6000;
export const DINO_ECHO_ACTIONS = Object.freeze(['fall', 'J', 'H']);
export function nextDinoEcho(state = {}, action, now = 0) {
  const prev = Array.isArray(state.sequence) ? state.sequence : [];
  if (!DINO_ECHO_ACTIONS.includes(action)) {
    return { sequence: prev, count: prev.length, empowered: false, at: Number(state.at) || 0 };
  }
  const fresh = now - (Number(state.at) || 0) <= DINO_ECHO_WINDOW_MS;
  let sequence = fresh ? [...prev] : [];
  if (sequence.length && sequence[sequence.length - 1] === action) sequence = sequence.slice(0, -1);
  else if (!sequence.includes(action)) sequence.push(action);
  const empowered = sequence.length >= 3;
  return {
    sequence: empowered ? [] : sequence,
    count: empowered ? 3 : sequence.length,
    empowered,
    at: now,
  };
}
