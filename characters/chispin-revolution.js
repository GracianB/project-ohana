// ============================================================================
// CHISPÍN REVOLUTION · Sobrecarga (sinergia J/K/L) + marca ⚡ con stacks.
// Espejo de la Costura de caos de Stitcho (stitcho-revolution.js): capa pura
// y determinista, sin DOM ni aleatorios. La integración vive en
// systems/abilities.js (registerOverload) y game.js (slot HUD permanente).
// Desbloqueos reales: bebé H+J+U, K en evo 1, L en evo 2, I evo 3, P evo 4
// (POWER_LEVELS en systems/evolution-attacks.js). Solo J/K/L cargan.
// ============================================================================

export const CHISPIN_FORM_NAMES = Object.freeze([
  "Chispín Bebé", "Chispín", "Voltín", "Trueno Gordo", "Chispín Tormenta",
]);

/** Evo mínimo por tecla. H melee y U supremo existen desde bebé. */
export const CHISPIN_KEY_UNLOCK_EVO = Object.freeze(
  { H: 0, J: 0, U: 0, K: 1, L: 2, I: 3, P: 4 });
/** Slots que cargan la Sobrecarga: 0=J cadena, 1=K chispazo, 2=L tormenta. */
export const OVERLOAD_SLOT_KEYS = Object.freeze(["J", "K", "L"]);
export const OVERLOAD_SLOT_UNLOCK_EVO = Object.freeze([0, 1, 2]);

export const OVERLOAD_WINDOW_MS = 5000;
export const MARK_MAX_STACKS = 3;
export const MARK_FRAMES = 180;            // 3 s a 60 Hz
export const MARK_EMPOWERED_FRAMES = 240;  // J potenciada

export const CHISPIN_OVERLOAD_LINES = Object.freeze([
  "¡SOBRECARGA! ¡TODO A LA VEZ!",
  "¡PIKA-BUM!",
  "¡Conté hasta tres y explotó!",
]);

const clampEvo = (evo) => Math.max(0, Math.min(4, Math.floor(Number(evo) || 0)));
const clampStacks = (n) => Math.max(0, Math.min(MARK_MAX_STACKS, Math.floor(Number(n) || 0)));

export function chispinKeyUnlocked(key, evo = 0) {
  const need = CHISPIN_KEY_UNLOCK_EVO[key];
  return need != null && clampEvo(evo) >= need;
}
export function overloadSlotUnlocked(slot, evo = 0) {
  return Number.isInteger(slot) && slot >= 0 && slot < 3 &&
    clampEvo(evo) >= OVERLOAD_SLOT_UNLOCK_EVO[slot];
}
export function chispinOverloadLine(seed = 0) {
  const i = Math.abs(Math.floor(Number(seed) || 0)) % CHISPIN_OVERLOAD_LINES.length;
  return CHISPIN_OVERLOAD_LINES[i];
}

/** Payoff de la tercera habilidad según qué tecla la cierra. */
export function overloadPayoff(slot) {
  if (slot === 0) return Object.freeze(
    { kind: "chain", extraTargets: 1, markStacks: 2, markFrames: MARK_EMPOWERED_FRAMES });
  if (slot === 1) return Object.freeze(
    { kind: "blink", distMul: 1.35, trailMul: 1.5, refundChainCd: 0.4 });
  if (slot === 2) return Object.freeze(
    { kind: "storm", extraBolts: 1, intervalMul: 0.75, firstHitKeepsMark: true });
  return null;
}

/**
 * Sobrecarga: alternar J/K/L sin repetir la anterior carga; repetir descarga
 * una; ventana de 5 s desde la última tecla del kit; a la tercera, la
 * habilidad sale potenciada, detonan los marcados previos y se reinicia.
 * J-K-J vale (no hacen falta tres teclas distintas): completa desde evo 1.
 * Puro: entra estado, sale estado nuevo. `now` en ms de simulación.
 */
export function nextOverload(state = {}, slot, now = 0, evo = 4) {
  const at = Number(state.at) || 0;
  const prev = Array.isArray(state.sequence)
    ? state.sequence.filter((s) => Number.isInteger(s) && s >= 0 && s < 3) : [];
  const fresh = prev.length > 0 && now >= at && now - at <= OVERLOAD_WINDOW_MS;
  const base = fresh ? prev : [];
  if (!Number.isInteger(slot) || slot < 0 || slot > 2 || !overloadSlotUnlocked(slot, evo)) {
    // Tecla bloqueada o inválida: no carga ni refresca la ventana.
    return Object.freeze({ sequence: base, count: base.length, empowered: false,
      discharged: false, rejected: overloadSlotUnlocked(slot, evo) ? "slot" : "locked",
      slot, at, expiresAt: base.length ? at + OVERLOAD_WINDOW_MS : 0,
      payoff: null, line: null });
  }
  let sequence = [...base];
  const discharged = sequence.length > 0 && sequence[sequence.length - 1] === slot;
  if (discharged) sequence = sequence.slice(0, -1);
  else sequence.push(slot);
  const empowered = sequence.length >= 3;
  return Object.freeze({
    sequence: empowered ? [] : sequence,
    count: empowered ? 3 : sequence.length,
    empowered, discharged, rejected: null, slot,
    at: now, expiresAt: empowered || !sequence.length ? 0 : now + OVERLOAD_WINDOW_MS,
    payoff: empowered ? overloadPayoff(slot) : null,
    line: empowered ? chispinOverloadLine(now) : null,
  });
}

/** Stacks vivos de una marca {stacks, until} en el frame `t` (0 si caducó). */
export function markStacksAt(mark, t = 0) {
  if (!mark || !(Number(mark.until) > t)) return 0;
  return clampStacks(mark.stacks);
}

/**
 * Sube la marca según la fuente. "chain" +1, "chain-empowered" +2 (240f),
 * "blink-cross" +1 solo si ya estaba marcado (K no crea marca). Cap 3,
 * refresco sin acortar nunca la duración restante.
 */
export function applyChispaMark(mark, source, t = 0) {
  const stacks = markStacksAt(mark, t);
  const until = stacks > 0 ? Number(mark.until) : 0;
  if (source === "blink-cross" && stacks === 0)
    return Object.freeze({ stacks: 0, until: 0 });
  const gain = source === "chain-empowered" ? 2
    : (source === "chain" || source === "blink-cross") ? 1 : 0;
  if (!gain) return Object.freeze({ stacks, until });
  const frames = source === "chain-empowered" ? MARK_EMPOWERED_FRAMES : MARK_FRAMES;
  return Object.freeze({
    stacks: clampStacks(stacks + gain),
    until: Math.max(until, t + frames),
  });
}

/** Multiplicador de L según stacks: 1 → ×1,15 · 2 → ×1,30 · 3 → ×1,45. */
export function stormMarkMultiplier(stacks) {
  const s = clampStacks(stacks);
  return s === 0 ? 1 : 1 + 0.15 * s;
}

/**
 * Impacto de L sobre una marca: devuelve multiplicador y marca resultante.
 * Consume salvo `keep` (primer impacto de la tormenta potenciada).
 */
export function consumeChispaMark(mark, t = 0, { keep = false } = {}) {
  const stacks = markStacksAt(mark, t);
  return Object.freeze({
    stacks,
    multiplier: stormMarkMultiplier(stacks),
    consumed: stacks > 0 && !keep,
    mark: stacks > 0 && keep
      ? Object.freeze({ stacks, until: Number(mark.until) })
      : Object.freeze({ stacks: 0, until: 0 }),
  });
}

/** Daño de detonación al completar la Sobrecarga: 12 + 4·evo. */
export function overloadDetonationDamage(evo = 0) {
  return 12 + 4 * clampEvo(evo);
}

/**
 * Plan de detonación sobre enemigos planos {_chispaMarkUntil,
 * _chispaMarkStacks?, hp, dying?, fell?}: marcados vivos, daño y stacks
 * resultantes (conservan 1). Marca legacy sin stacks cuenta como 1.
 */
export function overloadDetonationPlan(enemies, t = 0, evo = 0) {
  const damage = overloadDetonationDamage(evo);
  const plan = [];
  for (const enemy of enemies || []) {
    if (!enemy || !(enemy.hp > 0) || enemy.dying || enemy.fell) continue;
    if (!(Number(enemy._chispaMarkUntil) > t)) continue;
    const stacks = enemy._chispaMarkStacks == null
      ? 1 : clampStacks(enemy._chispaMarkStacks);
    if (stacks === 0) continue;
    plan.push(Object.freeze({ enemy, damage, stacksBefore: stacks, stacksAfter: 1 }));
  }
  return Object.freeze(plan);
}

/**
 * Modelo del slot HUD permanente (espejo Costura): visible siempre con
 * Chispín, también de bebé y a 0 cargas. `markedCount` = enemigos marcados.
 */
export function overloadHud(state = {}, now = 0, evo = 0, markedCount = 0) {
  const form = clampEvo(evo);
  const at = Number(state.at) || 0;
  const seq = Array.isArray(state.sequence) ? state.sequence : [];
  const alive = seq.length > 0 && now >= at && now - at <= OVERLOAD_WINDOW_MS;
  const count = alive ? Math.min(3, seq.length) : 0;
  const windowMsLeft = count ? Math.max(0, at + OVERLOAD_WINDOW_MS - now) : 0;
  const marked = Math.max(0, Math.floor(Number(markedCount) || 0));
  const slots = OVERLOAD_SLOT_KEYS.map((key, i) => Object.freeze({
    key, unlocked: overloadSlotUnlocked(i, form),
    needEvo: OVERLOAD_SLOT_UNLOCK_EVO[i],
    needForm: CHISPIN_FORM_NAMES[OVERLOAD_SLOT_UNLOCK_EVO[i]],
  }));
  const hint = count >= 2 ? "¡ALTERNÁ! La siguiente sale potenciada"
    : form === 0 ? "J marca ⚡ · K llega con " + CHISPIN_FORM_NAMES[1]
    : "Alterna J·K·L sin repetir";
  return Object.freeze({
    visible: true, count, ready: count >= 2,
    pips: "⚡".repeat(count) + "○".repeat(3 - count),
    windowMsLeft, windowPct: count ? windowMsLeft / OVERLOAD_WINDOW_MS : 0,
    markedCount: marked, slots, hint,
    ariaLabel: "Sobrecarga: " + count + " de 3 cargas" +
      (count >= 2 ? ". La siguiente habilidad sale potenciada y detona los marcados" : "") +
      (marked ? ". " + marked + (marked === 1 ? " enemigo marcado" : " enemigos marcados") : "") +
      (form === 0 ? ". K se desbloquea con " + CHISPIN_FORM_NAMES[1] : ""),
  });
}
