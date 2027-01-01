// ohana-843 · Costura de caos v2 (Stitcho oleada S): módulo puro copiado del
// prototipo verificado de la revolución por héroe. Sin DOM, sin RNG, sin reloj
// real: el juego aporta `now` en ms de simulación (game.t * 16.7).

export const STITCH_TUNING = Object.freeze({
  windowMs: 5000,          // hoy 6000: coser exige intención, no memoria
  lockoutMs: 3000,         // "aguja caliente" tras potenciar: no se cose
  slots: [0, 1, 2],        // J plasma, K rollo, L caos
  letters: ["J", "K", "L"],
  shapes: ["●", "▲", "■"], // daltonismo: forma + letra, no solo color
  colors: ["#62f3ff", "#7d9bff", "#ff8ce8"],
  tetherRest: 190,         // px: el hilo solo tira si se estira más
  tetherCap: 2.2,          // impulso máximo por tick y enemigo
  echoRate: 0.20, echoCap: 10, echoCdTicks: 30,
  sharedKnockback: 0.35, sharedKxCap: 4,
  tripwireArmTicks: 24, tripwireDmg: 6, snareTicks: 45, snareSlow: 0.55,
  yankCap: 9, collideDist: 70, collideDmg: 14, collideStun: 24,
  bounceVy: -9, bounceCdTicks: 60,
  anchorMigrateTicks: 90,  // ventana para que el golpe mueva el botón al enemigo
  plasmaBolts: (evo, empowered) => (evo >= 3 ? 4 : 3) + (empowered ? 2 : 0), // hoy +3
  plasmaDmg: (empowered) => (empowered ? 16 : 9),                            // magenta 16 se queda
});

/**
 * Máquina de puntadas v2. Cambios sobre nextStitch (ohana-824):
 *  - potenciar exige los 3 slots DISTINTOS (hoy J-K-J potencia: spam de plasma);
 *  - repetir el último deshace (se queda); repetir el primero hace "nudo":
 *    no suma, no deshace y NO refresca la ventana (anti-estancamiento);
 *  - tras potenciar, lockout de 3 s sin coser (la habilidad sale normal);
 *  - ventana 5 s. `unlocked` = slots disponibles por forma (evo0:[0], evo1:[0,1]…).
 */
export function nextStitchV2(state = {}, slot, now = 0, unlocked = [0, 1, 2]) {
  const T = STITCH_TUNING;
  const prev = Array.isArray(state.sequence) ? state.sequence.filter((s) => T.slots.includes(s)) : [];
  const lockoutUntil = Number(state.lockoutUntil) || 0;
  const base = { sequence: prev, count: prev.length, empowered: false, at: Number(state.at) || 0, lockoutUntil };
  if (!T.slots.includes(slot) || !unlocked.includes(slot)) return { ...base, event: "locked", missing: missingOf(prev, unlocked) };
  if (now < lockoutUntil) return { ...base, event: "lockout", missing: missingOf(prev, unlocked) };
  const fresh = now - base.at <= T.windowMs;
  let sequence = fresh ? [...prev] : [];
  const expired = !fresh && prev.length > 0;
  let event;
  if (sequence.length && sequence[sequence.length - 1] === slot) {
    sequence = sequence.slice(0, -1); event = "undo";
  } else if (sequence.includes(slot)) {
    return { ...base, sequence, count: sequence.length, event: "knot", missing: missingOf(sequence, unlocked) };
  } else {
    sequence.push(slot); event = expired ? "expired-sew" : "sew";
  }
  const empowered = sequence.length >= 3;
  return {
    sequence: empowered ? [] : sequence,
    count: empowered ? 3 : sequence.length,
    empowered,
    event: empowered ? "empower" : event,
    at: now,
    lockoutUntil: empowered ? now + T.lockoutMs : lockoutUntil,
    missing: missingOf(empowered ? [] : sequence, unlocked),
  };
}
function missingOf(sequence, unlocked) {
  return STITCH_TUNING.slots.filter((s) => unlocked.includes(s) && !sequence.includes(s));
}

/** Botón/puntada en el mundo. enemy!=null => cosido a ese enemigo (le sigue). */
export function makeAnchor(slot, x, y, enemy = null, tick = 0) {
  return { slot, x, y, enemy, bornTick: tick, migrated: !!enemy };
}
export function anchorPos(a) {
  if (a?.enemy && a.enemy.hp > 0 && !a.enemy.dying) {
    return { x: a.enemy.x + a.enemy.w / 2, y: a.enemy.y + a.enemy.h / 2, alive: true };
  }
  return { x: a.x, y: a.y, alive: !a.enemy }; // enemigo muerto: botón cae donde estaba
}
/** Segmentos del hilo: consecutivos; con 3 anclas se cierra el triángulo ("parche"). */
export function threadSegments(anchors) {
  const pts = anchors.map((a) => ({ ...anchorPos(a), slot: a.slot }));
  const segs = [];
  for (let i = 0; i + 1 < pts.length; i++) segs.push({ a: pts[i], b: pts[i + 1], closing: false });
  if (pts.length === 3) segs.push({ a: pts[2], b: pts[0], closing: true });
  return segs;
}

/**
 * Muelle del hilo entre enemigos cosidos: solo tira si la distancia supera
 * tetherRest. Boss = masa infinita (no se mueve; tira del otro). Devuelve
 * impulsos, no muta: el juego los suma a e.vx/e.vy con sus topes.
 */
export function tetherImpulses(anchors) {
  const T = STITCH_TUNING, out = [];
  const sewn = anchors.filter((a) => a.enemy && a.enemy.hp > 0 && !a.enemy.dying);
  for (let i = 0; i < sewn.length; i++) for (let j = i + 1; j < sewn.length; j++) {
    const A = sewn[i].enemy, B = sewn[j].enemy, pa = anchorPos(sewn[i]), pb = anchorPos(sewn[j]);
    const dx = pb.x - pa.x, dy = pb.y - pa.y, d = Math.hypot(dx, dy) || 1;
    if (d <= T.tetherRest) continue;
    const pull = Math.min(T.tetherCap, (d - T.tetherRest) * 0.02);
    const ux = dx / d, uy = dy / d;
    if (!A.boss) out.push({ enemy: A, vx: ux * pull, vy: uy * pull * 0.6 });
    if (!B.boss) out.push({ enemy: B, vx: -ux * pull, vy: -uy * pull * 0.6 });
  }
  return out;
}

/** Eco de daño entre cosidos: acotado y nunca recursivo (el llamador marca o.echo). */
export function echoDamage(dmg, alreadyEcho = false) {
  if (alreadyEcho || !(dmg > 0)) return 0;
  return Math.min(STITCH_TUNING.echoCap, Math.round(dmg * STITCH_TUNING.echoRate));
}
export function sharedKnockback(kx) {
  const v = (Number(kx) || 0) * STITCH_TUNING.sharedKnockback;
  return Math.max(-STITCH_TUNING.sharedKxCap, Math.min(STITCH_TUNING.sharedKxCap, v));
}

/** ¿El paso prev->pos cruza el segmento? (trampa de hilo / trampolín). */
export function segmentCrossed(prev, pos, seg) {
  const d = (p, q, r) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  const d1 = d(seg.a, seg.b, prev), d2 = d(seg.a, seg.b, pos);
  const d3 = d(prev, pos, seg.a), d4 = d(prev, pos, seg.b);
  return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
}
export function pointInTriangle(p, [a, b, c]) {
  const s = (u, v, w) => (u.x - w.x) * (v.y - w.y) - (v.x - w.x) * (u.y - w.y);
  const d1 = s(p, a, b), d2 = s(p, b, c), d3 = s(p, c, a);
  return !(((d1 < 0) || (d2 < 0) || (d3 < 0)) && ((d1 > 0) || (d2 > 0) || (d3 > 0)));
}

/** Tirón al potenciar: cada cosido (no boss) hacia el centroide, con tope. */
export function yankImpulses(anchors) {
  const sewn = anchors.filter((a) => a.enemy && a.enemy.hp > 0 && !a.enemy.dying);
  if (sewn.length < 2) return { impulses: [], centroid: null, collisions: [] };
  const pts = sewn.map(anchorPos);
  const centroid = { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, y: pts.reduce((s, p) => s + p.y, 0) / pts.length };
  const impulses = sewn.filter((a) => !a.enemy.boss).map((a) => {
    const p = anchorPos(a), dx = centroid.x - p.x, dy = centroid.y - p.y, d = Math.hypot(dx, dy) || 1;
    const k = Math.min(STITCH_TUNING.yankCap, d * 0.09);
    return { enemy: a.enemy, vx: (dx / d) * k, vy: (dy / d) * k - 2 };
  });
  const collisions = [];
  for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
    if (Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y) <= STITCH_TUNING.collideDist + 160) {
      collisions.push([sewn[i].enemy, sewn[j].enemy]); // quedarán a <=collideDist tras el tirón
    }
  }
  return { impulses, centroid, collisions };
}

/** Modelo HUD: pips por slot en orden cosido + qué falta + candado por forma. */
export function stitchHudModel(state = {}, evo = 0, now = 0) {
  const T = STITCH_TUNING;
  const unlocked = [0, 1, 2].filter((s) => evo >= s); // POWER_LEVELS: J evo0, K evo1, L evo2
  const sequence = Array.isArray(state.sequence) ? state.sequence : [];
  const remaining = sequence.length ? Math.max(0, 1 - (now - (Number(state.at) || 0)) / T.windowMs) : 0;
  const pips = T.slots.map((slot) => ({
    slot, letter: T.letters[slot], shape: T.shapes[slot], color: T.colors[slot],
    state: sequence.includes(slot) ? "sewn" : unlocked.includes(slot) ? "missing" : "locked",
    order: sequence.indexOf(slot),
  }));
  const missing = pips.filter((p) => p.state === "missing").map((p) => p.letter);
  const ready = sequence.length === 2 && missing.length === 1;
  const lockout = Math.max(0, (Number(state.lockoutUntil) || 0) - now);
  return {
    pips, remaining, ready, missing, lockout,
    label: ready ? `Costura: falta ${missing[0]} para potenciar`
      : sequence.length ? `Costura: ${sequence.length} de 3 puntadas. Falta ${missing.join(" o ") || "—"}`
      : unlocked.length < 3 ? `Costura de caos: alterna ${unlocked.map((s) => T.letters[s]).join(" y ")}. La tercera puntada llega con la forma 3`
      : "Costura de caos: alterna J, K y L sin repetir",
  };
}

/** Tutorial en juego por etapas: una consigna cada vez, nunca dos. */
export function stitchTutorial(flags = {}) {
  if (!flags.anchored) return { stage: 1, text: "J cose un botón ✂ donde estás" };
  if (!flags.tethered) return { stage: 2, text: "Golpea a un enemigo al coser: el botón se le pega. Cose dos y el hilo los une" };
  if (!flags.empowered) return { stage: 3, text: "J + K + L distintos: la tercera sale POTENCIADA y tira del hilo" };
  if (!flags.tripwire) return { stage: 4, text: "El hilo entre botones es una trampa: que lo crucen ellos" };
  return null;
}
