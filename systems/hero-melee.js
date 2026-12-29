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
