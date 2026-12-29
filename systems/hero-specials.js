// Live J/K/L upgrades and juice. Casters stay in abilities.js; this module
// adds evolution mechanics and per-hero special flashes without rewriting saves.
import { specialKit, specialSlot } from "../characters/specials.js";
import { MAX_RUNTIME_PROJECTILES, pushRuntime } from "./runtime.js";

const cx = (p) => p.x + p.w / 2;
const cy = (p) => p.y + p.h / 2;

export function juiceSpecial(game, p, index) {
  if (!game || !p || index < 0 || index > 2) return;
  const kit = specialKit(p.id, p.evo);
  const slot = specialSlot(p.id, index, p.evo);
  const reduced = !!game.reduceMotion;
  const shake = Math.round((slot.shake || 3) * (reduced ? 0.4 : 1) + kit.evo * 0.4);
  game.shake = Math.min(18, (game.shake || 0) + shake);
  if (!reduced) {
    game.flash = Math.max(game.flash || 0, index === 2 ? 8 : 4);
    game.flashColor = slot.flash || p.color || "#fff6c8";
  } else {
    game.flash = Math.max(game.flash || 0, 2);
    game.flashColor = slot.flash || "#fff6c8";
  }
  game.fx?.emit(cx(p) + (p.facing || 1) * 14, cy(p), {
    color: slot.flash || p.color,
    count: reduced ? 4 : 8 + kit.evo * 2,
    size: 3.2,
    star: true,
    speed: 3.1,
    life: 14,
  });
}

export function applySpecialEvolution(game, p, index, evo) {
  if (!game || !p || index < 0 || index > 2) return;
  const kit = specialKit(p.id, evo);
  const face = p.facing || 1;
  const handX = cx(p) + face * 16;
  const handY = p.y + p.h * 0.38;

  // Form 3+: J gains a second signature shot for heroes whose caster is single-shot.
  if (index === 0 && evo >= 2 && ["pizza", "ia"].includes(p.id)) {
    const shape = p.id === "cuerno" ? "auroraLance" : p.id === "ia" ? "bolt" : p.id === "yomi" ? "orb" : "orb";
    pushRuntime(game.projectiles, {
      x: handX, y: handY - 8, vx: face * (9 + evo), vy: p.id === "pizza" ? -2.2 : -0.4,
      w: 14, h: 12, life: 36 + evo * 3, dmg: 8 + evo * 2, color: specialSlot(p.id, 0, evo).flash,
      shape, owner: "player", trail: true, pierce: evo >= 4 ? 1 : 0, specialShot: true,
    }, MAX_RUNTIME_PROJECTILES);
  }

  // Form 4 J: Pizza throws a second disc; Frita adds a salt burst already scaled in caster.
  if (index === 0 && evo >= 4 && p.id === "pizza") {
    pushRuntime(game.projectiles, {
      x: handX, y: handY + 6, vx: face * 8.4, vy: 1.4,
      w: 14, h: 14, life: 90, dmg: 12, color: "#e0402a", shape: "orb", owner: "player", trail: true, specialShot: true,
    }, MAX_RUNTIME_PROJECTILES);
  }

  // Form 4 K: a short defensive pulse so mobility specials also protect.
  if (index === 1 && evo >= 3) {
    p.invuln = Math.max(p.invuln || 0, p.id === "kilo" ? p.invuln || 0 : 8);
  }

  // Form 5 L: extra area tick marker used by drawing; damage stays in the caster.
  if (index === 2 && evo >= 4) {
    game._specialFinale = { id: p.id, t: 28, color: specialSlot(p.id, 2, evo).flash };
  }

  void kit;
}

export function yomiLanternCast(kind, g, p, evo, helpers) {
  const { add, boom, hand, hitEnemy, canHit, nearestEnemy, healPlayer } = helpers;
  const face = p.facing || 1;
  if (kind === "ofuda") {
    const h = hand(p);
    const n = 1 + (evo >= 2 ? 1 : 0) + (evo >= 4 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const k = i - (n - 1) / 2;
      add({
        kind: "ofuda", lantern: true, x: h.x, y: h.y + k * 8,
        vx: (8.4 + evo * 0.5) * face, vy: k * 0.8,
        life: 64, max: 64, hops: evo >= 3 ? 2 : 1, hit: new Set(), trail: [],
        target: null, dmg: (17 + evo * 3) * (helpers.pw ? helpers.pw(p) : 1),
      });
    }
    boom(g, h.x, h.y, "#ffcb91", 8, { star: true });
    return;
  }
  if (kind === "sleeve") {
    const R = 280 + evo * 40;
    add({
      kind: "sleeve", lantern: true, life: 28, max: 28, evo, face,
      x: cx(p), y: cy(p), R, r: 0, hit: new Set(), erased: 0, targets: 0,
      dmg: (14 + evo * 3) * (helpers.pw ? helpers.pw(p) : 1),
    });
    healPlayer(p, 4 + evo * 2);
    boom(g, cx(p), cy(p), "#ffd279", 12, { star: true, up: 1.6 });
    g.nums?.add(cx(p), p.y - 46, "CAMPANADA", "#ffe6b5", true);
    return;
  }
  add({
    kind: "maw", lantern: true, life: 22, max: 22, evo, face,
    hit: new Set(), len: 280 + evo * 32, half: 22 + evo * 3,
    dmg: (28 + evo * 6) * (helpers.pw ? helpers.pw(p) : 1), learned: 0,
  });
  g.flash = Math.max(g.flash || 0, g.reduceMotion ? 3 : 7);
  g.flashColor = "#ffb35c";
  g.shake = Math.min(18, (g.shake || 0) + (g.reduceMotion ? 2 : 5));
}

export function nacarTideCast(g, p, evo, helpers) {
  const { add, boom, hitEnemy, canHit, healPlayer, pw } = helpers;
  const R = 170 + evo * 34;
  healPlayer(p, 8 + evo * 3);
  add({ kind: "tideguard", life: 54, max: 54, R, hit: new Set(), dmg: (8 + evo * 2) * pw(p), evo });
  for (const e of g.enemies || []) {
    if (!canHit(e)) continue;
    if (Math.hypot((e.x + e.w / 2) - cx(p), (e.y + e.h / 2) - cy(p)) > R) continue;
    hitEnemy(g, e, (8 + evo * 2) * pw(p), { kx: 0, ky: -2, stun: 28 + evo * 6, color: "#b8f0dc", shake: 0 });
    if (!e.boss) e.vx *= 0.25;
  }
  boom(g, cx(p), cy(p), "#9de8e2", 14, { star: true, up: 2 });
  g.nums?.add?.(cx(p), p.y - 36, "MAREA", "#b8f0dc", true);
}

export function nacarStarsCast(g, p, evo, helpers) {
  const { add, boom, canHit, pw } = helpers;
  const targets = (g.enemies || []).filter(canHit)
    .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
  const n = 3 + evo;
  for (let i = 0; i < n; i++) {
    const ang = -Math.PI / 2 + (i / n) * Math.PI * 2;
    add({
      kind: "tidestar",
      x: cx(p) + Math.cos(ang) * 18,
      y: cy(p) + Math.sin(ang) * 12,
      vx: Math.cos(ang) * (4.5 + evo * 0.3),
      vy: Math.sin(ang) * (4.5 + evo * 0.3),
      life: 150, dmg: (12 + evo * 2) * pw(p),
      target: targets.length ? targets[i % targets.length] : null,
      color: i % 2 ? "#d6c2ee" : "#f6cfaa",
      delay: i * 4,
    });
  }
  g.shake = Math.min(18, (g.shake || 0) + (g.reduceMotion ? 2 : 4));
  boom(g, cx(p), cy(p), "#d6c2ee", 10, { star: true, up: 2 });
}
