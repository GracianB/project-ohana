// Shared studio tools for the roster redraw. Original Canvas shapes only.
const TAU = Math.PI * 2;
export const INK = "#1a1224";

export function motion(pose = {}) {
  const reduced = !!pose.reduceMotion;
  const t = reduced ? 0 : Number(pose.t) || 0;
  const state = pose.state || "idle";
  const run = state === "run";
  const air = !!pose.air || state === "jump" || state === "fall" || state === "glide";
  const phase = Number.isFinite(pose.phase) ? pose.phase : t * 0.28;
  const atk = state === "attack" ? Math.max(0, Math.min(1, Number(pose.atk) || 0)) : 0;
  const cast = state === "cast" ? Math.max(0, Math.min(1, Number(pose.cast) || 0)) : 0;
  const breath = reduced ? 0 : Math.sin(t * 0.07);
  const bob = reduced ? 0 : run ? -Math.abs(Math.sin(phase)) * 3.2 : air ? -2 : breath * 1.1;
  const squash = state === "fall" ? 0.94 : state === "jump" ? 1.06 : 1 + breath * 0.015;
  const stretch = state === "jump" ? 0.94 : state === "fall" ? 1.05 : 1;
  return {
    t, state, run, air, phase, atk, cast, breath, bob, squash, stretch, reduced,
    blink: !reduced && Math.sin(t * 0.045) > 0.96,
    swing: run && !reduced ? Math.sin(phase) : 0,
    hurt: state === "hurt" || state === "dead",
    happy: state === "victory",
    slot: Number.isInteger(pose.castSlot) ? pose.castSlot : -1,
  };
}

export function ink(ctx, width = 2.4) {
  ctx.strokeStyle = INK;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
}

export function fillStroke(ctx, fill, width = 2.4) {
  ctx.fillStyle = fill;
  ctx.fill();
  ink(ctx, width);
  ctx.stroke();
}

export function oval(ctx, x, y, rx, ry, fill, width = 2.2, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), rot, 0, TAU);
  fillStroke(ctx, fill, width);
}

export function shade(ctx, x, y, rx, ry, color, alpha = 0.28) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function gloss(ctx, x, y, rx, ry, alpha = 0.45) {
  shade(ctx, x, y, rx, ry, "#ffffff", alpha);
}

export function eye(ctx, x, y, r, look, blink, iris = "#2a2030") {
  if (blink) {
    ink(ctx, 2);
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.quadraticCurveTo(x, y + r * 0.45, x + r, y);
    ctx.stroke();
    return;
  }
  oval(ctx, x, y, r, r * 1.12, "#fffaf4", 1.6);
  oval(ctx, x + look * r * 0.18, y + r * 0.08, r * 0.55, r * 0.68, iris, 0);
  gloss(ctx, x - r * 0.22, y - r * 0.28, r * 0.22, r * 0.26, 0.9);
}

export function blush(ctx, x, y, r = 3.2) {
  shade(ctx, x, y, r, r * 0.55, "#ff8aa0", 0.55);
}

export function smile(ctx, x, y, w = 5, open = false) {
  if (open) {
    oval(ctx, x, y, w * 0.7, w * 0.55, "#6a3040", 1.2);
    return;
  }
  ink(ctx, 1.6);
  ctx.beginPath();
  ctx.moveTo(x - w, y);
  ctx.quadraticCurveTo(x, y + w * 0.7, x + w, y);
  ctx.stroke();
}

export function limb(ctx, x, y, len, ang, w, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  oval(ctx, 0, len * 0.5, w, len * 0.55, fill, 1.8);
  ctx.restore();
}

export function shadowBlob(ctx, w = 16) {
  shade(ctx, 0, 2, w, 3.2, "#000000", 0.22);
}
