// Distinct H combat for the twelve heroes. Hitboxes, combo strings and
// evolution projectiles live here so game.js stays the shared loop.
import { meleeKit } from "../characters/signature.js";
import { MAX_RUNTIME_PROJECTILES, pushRuntime } from "./runtime.js";

const SHOT = Object.freeze({
  note:  { w: 16, h: 14, speed: 9.2,  life: 36, shape: "note",  dmg: 0.42, vy: -1.1 },
  bolt:  { w: 18, h: 10, speed: 13.5, life: 28, shape: "bolt",  dmg: 0.34, vy: 0 },
  yarn:  { w: 14, h: 14, speed: 8.4,  life: 40, shape: "orb",   dmg: 0.38, vy: -0.4 },
  flame: { w: 22, h: 14, speed: 8.8,  life: 32, shape: "flame", dmg: 0.46, vy: 0 },
  bone:  { w: 18, h: 12, speed: 7.6,  life: 34, shape: "bone",  dmg: 0.50, vy: 0.2 },
  salt:  { w: 10, h: 8,  speed: 11.0, life: 26, shape: "salt",  dmg: 0.28, vy: 0 },
  wedge: { w: 16, h: 12, speed: 8.0,  life: 38, shape: "orb",   dmg: 0.40, vy: -0.6 },
  paper: { w: 14, h: 16, speed: 8.6,  life: 42, shape: "orb",   dmg: 0.36, vy: -0.2 },
  scan:  { w: 20, h: 8,  speed: 14.0, life: 24, shape: "bolt",  dmg: 0.32, vy: 0 },
  lance: { w: 26, h: 8,  speed: 15.0, life: 22, shape: "auroraLance", dmg: 0.30, vy: 0 },
  foam:  { w: 16, h: 16, speed: 7.4,  life: 44, shape: "foam",  dmg: 0.36, vy: -1.6 },
});

// ohana-838 · H de Dragón: chispa bebé dmg6 que crece a llamas. Daño FINAL
// (flatDmg salta el segundo escalado de game.js); pierce = impactos antes de
// morir, así que perforar uno extra es pierce:2 en f3/f4.
export const DRAGON_FIRE = Object.freeze([
  { count: 1, dmg: 6, speed: 7.5, life: 22, pierce: 1, cd: 18, w: 12, h: 10, smoke: true },
  { count: 1, dmg: 15, speed: 8.8, life: 32, pierce: 1, w: 22, h: 14 },
  { count: 1, dmg: 17, speed: 8.8, life: 34, pierce: 1, w: 22, h: 14, sideEmber: 6 },
  { count: 1, dmg: 19, speed: 8.8, life: 36, pierce: 2, w: 24, h: 15 },
  { count: 2, dmg: 21, speed: 8.8, life: 38, pierce: 2, w: 24, h: 15 },
].map(Object.freeze));
export const DRAGON_LINK_WINDOW = 180; // = FLOW_WINDOW de abilities.js
/** Puente J→H bebé «CHISPA ASCENDENTE» que hereda a J→K adulto (misma ventana). */
export function dragonLinkState({ chain = [], now = 0, evo = 0, kReady = true, usedAt = -1 } = {}) {
  const baby = !(Number(evo) > 0), to = baby ? "H" : "K";
  const name = baby ? "CHISPA ASCENDENTE" : "ALIENTO ASCENDENTE";
  const last = Array.isArray(chain) ? chain[chain.length - 1] : null;
  if (!last || last.key !== "J" || last.t === usedAt)
    return Object.freeze({ state: "idle", to, name, pct: 0, label: "Enlace: J y después " + to + " en 3 s" });
  const left = DRAGON_LINK_WINDOW - (now - last.t);
  if (left <= 0) return Object.freeze({ state: "expired", to, name, pct: 0, jAt: last.t, label: "Enlace expirado" });
  if (!baby && !kReady)
    return Object.freeze({ state: "waiting-cd", to, name, left, pct: left / DRAGON_LINK_WINDOW, jAt: last.t,
      label: "Enlace en espera: K recargando, quedan " + Math.ceil(left / 60) + " s" });
  return Object.freeze({ state: "link", to, name, left, pct: left / DRAGON_LINK_WINDOW, jAt: last.t,
    label: "Enlace listo: pulsa " + to + " en " + Math.ceil(left / 60) + " s para " + name });
}
/** Consumo del puente bebé: chispa ×1,5 (9), mini-salto solo suelo o 1×aire. */
export function consumeBabyLink(state, { evo = 0, grounded = true, hopUsedAir = false } = {}) {
  if (Number(evo) !== 0 || state?.state !== "link" || state.to !== "H") return null;
  return Object.freeze({ sparkDmg: Math.round(DRAGON_FIRE[0].dmg * 1.5),
    hopVy: grounded || !hopUsedAir ? -4 : 0, flowPower: 1.14, flowT: 110 });
}

export function kitFor(p) {
  return meleeKit(p?.id, p?.evo);
}

export function meleeHitbox(p, kit = kitFor(p)) {
  const face = p.facing || 1;
  const reach = Math.max(42, kit.reach || 64);
  const air = !p.grounded ? (kit.air || 1) : 1;
  const w = reach * (kit.width || 1) * air;
  const h = Math.max(18, (p.h || 28) * (kit.height || 1));
  if (kit.low || kit.shape === "low") {
    return { x: p.x - w * 0.12, y: p.y + p.h * 0.38, w: p.w + w, h: Math.max(16, p.h * 0.72) };
  }
  if (kit.shape === "thrust" || kit.shape === "scan") {
    return {
      x: face > 0 ? p.x + p.w - 4 : p.x - w,
      y: p.y + p.h * 0.18,
      w,
      h: Math.max(16, p.h * 0.48),
    };
  }
  if (kit.shape === "bite") {
    return {
      x: face > 0 ? p.x + p.w - 10 : p.x - w,
      y: p.y + p.h * 0.12,
      w,
      h: Math.max(20, p.h * 0.78),
    };
  }
  if (kit.shape === "pounce") {
    return {
      x: face > 0 ? p.x + p.w - 6 : p.x - w * 0.92,
      y: p.y - (p.grounded ? 4 : 12),
      w: w * 0.92,
      h: h + (p.grounded ? 10 : 18),
    };
  }
  if (kit.shape === "tide" || kit.shape === "fan") {
    return {
      x: face > 0 ? p.x + p.w - 8 : p.x - w,
      y: p.y - 14,
      w,
      h: h + 24,
    };
  }
  return {
    x: face > 0 ? p.x + p.w - 8 : p.x - w,
    y: p.y - 10,
    w,
    h: h + 18,
  };
}

export function meleeSlash(p, kit, reach) {
  const face = p.facing || 1;
  const low = !!(kit.low || kit.shape === "low");
  const mouth = kit.shape === "bite" || kit.shape === "lantern";
  return {
    x: p.x + p.w / 2 + face * (low ? 8 : 18),
    y: low ? p.y + p.h * 0.72 : (mouth ? p.y + p.h * 0.4 : p.y + p.h * 0.32),
    facing: face,
    life: kit.heavy ? 24 : 18 + Math.min(8, kit.evo * 1.4),
    max: kit.heavy ? 24 : 18 + Math.min(8, kit.evo * 1.4),
    color: kit.color || p.color,
    kind: kit.slash || "slice",
    w: reach,
    combo: kit.hits || 1,
    evo: kit.evo || 0,
  };
}

export function applyMeleeMotion(p, kit) {
  const face = p.facing || 1;
  if (kit.shape === "pounce" && !p.grounded) p.vy = Math.min(p.vy || 0, -2.4);
  else if (kit.shape === "spin") p.vy = Math.min(p.vy || 0, -1.6);
  else if (kit.shape === "thrust") { p._thrust = 7; p._thrustFace = face; }
  else if (kit.heavy) p.vx = face * Math.max(Math.abs(p.vx || 0), 2.2);
  else if (kit.shape === "claws") p.vx = face * Math.max(Math.abs(p.vx || 0), 3.4);
}

export function spawnMeleeShots(game, p, kit) {
  if (!kit?.firesShot || !game?.projectiles) return 0;
  if (kit.id === "dragon") {
    const spec = DRAGON_FIRE[Math.max(0, Math.min(4, kit.evo || 0))], face = p.facing || 1;
    const now = Number(game.t) || 0;
    if (spec.cd && p._sparkAt != null && now - p._sparkAt < spec.cd) return 0;
    if (spec.cd) p._sparkAt = now;
    const boost = Number(p._sparkBoost) || 1; p._sparkBoost = 0;
    let spawned = 0;
    const shots = [];
    for (let i = 0; i < spec.count; i++) {
      const spread = spec.count === 1 ? 0 : (i - (spec.count - 1) / 2) * 1.15;
      shots.push({ dmg: Math.round(spec.dmg * boost), vy: spread * 0.35, spread });
    }
    if (spec.sideEmber) shots.push({ dmg: spec.sideEmber, vy: ((Number(p._meleeCombo) || 1) % 2 ? 1 : -1) * 1.4, spread: 0, w: 12, h: 10 });
    for (const s of shots) {
      const shot = {
        x: p.x + p.w / 2 + face * 12, y: p.y + p.h * 0.38 + s.spread * 3,
        vx: face * (boost > 1 ? 8.4 : spec.speed), vy: s.vy,
        w: s.w || spec.w, h: s.h || spec.h, life: boost > 1 ? 26 : spec.life,
        dmg: s.dmg, flatDmg: true, smoke: !!spec.smoke, pierce: spec.pierce,
        color: spec.smoke ? "#ffb347" : kit.color || p.color, shape: "flame",
        owner: "player", trail: true, meleeShot: true,
      };
      if (pushRuntime(game.projectiles, shot, MAX_RUNTIME_PROJECTILES)) spawned++;
    }
    return spawned;
  }
  const spec = SHOT[kit.projectile] || SHOT.note;
  const face = p.facing || 1;
  const extra = kit.evo >= 4 ? 2 : kit.evo >= 2 ? 1 : 0;
  const count = kit.projectile === "salt" ? 3 + extra : 1 + (kit.evo >= 4 ? 1 : 0);
  let spawned = 0;
  for (let i = 0; i < count; i++) {
    const spread = count === 1 ? 0 : (i - (count - 1) / 2) * 1.15;
    const shot = {
      x: p.x + p.w / 2 + face * 12,
      y: p.y + p.h * 0.38 + spread * 3,
      vx: face * spec.speed,
      vy: spec.vy + spread * 0.35,
      w: spec.w,
      h: spec.h,
      life: spec.life + kit.evo * 2,
      dmg: Math.max(4, Math.round((kit.dmg || 14) * spec.dmg)),
      color: kit.color || p.color,
      shape: spec.shape,
      owner: "player",
      trail: true,
      pierce: kit.evo >= 3 ? 1 : 0,
      meleeShot: true,
    };
    if (pushRuntime(game.projectiles, shot, MAX_RUNTIME_PROJECTILES)) spawned++;
  }
  return spawned;
}

export function chainMeleeTarget(game, p, kit, already) {
  if (!kit?.chain || !game?.enemies) return null;
  const originX = p.x + p.w / 2;
  const originY = p.y + p.h / 2;
  const range = 90 + kit.evo * 18;
  let best = null, bestD = range;
  for (const e of game.enemies) {
    if (!e || e.dying || e.hp <= 0 || e.invuln > 0 || already?.has(e)) continue;
    const d = Math.hypot((e.x + e.w / 2) - originX, (e.y + e.h / 2) - originY);
    if (d < bestD) { best = e; bestD = d; }
  }
  return best;
}

export function comboWindow(p, kit) {
  const nowCombo = (Number(p._meleeCombo) || 0);
  const last = Number(p._meleeComboAt) || 0;
  const t = Number(p._meleeClock) || 0;
  if (nowCombo > 0 && t - last <= 22) return Math.min(kit.hits, nowCombo + 1);
  return 1;
}
