// Roster redraw. Feet at y=0, facing right, original OHANA shapes.
// Each form changes silhouette, palette and accessories. Pose drives animation.
import { motion, oval, shade, gloss, eye, blush, smile, limb, shadowBlob, ink, fillStroke } from "./studio.js";

const TAU = Math.PI * 2;
const formOf = (pose) => Math.max(0, Math.min(4, (pose?.form | 0)));

function stage(ctx, pose) {
  const m = motion(pose);
  ctx.save();
  ctx.translate(m.run ? m.swing * 1.4 : 0, m.bob);
  if (m.atk) ctx.rotate(0.1 * Math.sin(m.atk * Math.PI));
  if (m.cast) ctx.rotate(-0.04 * Math.sin(m.cast * Math.PI));
  if (m.hurt) ctx.rotate(-0.12);
  if (pose.state === "jump") ctx.translate(0, -3);
  return m;
}
function done(ctx) { ctx.restore(); }

function petal(ctx, x, y, r, fill) {
  oval(ctx, x, y, r, r * 0.72, fill, 1.1);
}

export function drawKilo(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const skin = "#c68657", hair = "#241c2c", dress = ["#ffb7c8", "#e24b55", "#ea637b", "#c73d4a", "#f7f3ea"][f];
  const leaf = "#3f8f45";
  const headR = [22, 20, 19, 18, 18][f];
  const bodyH = [28, 46, 54, 62, 70][f];
  const headY = -bodyH - headR * 0.55;
  shadowBlob(ctx, 16 + f * 2);
  // legs
  limb(ctx, -6, -2, bodyH * 0.28, 0.15 + m.swing * 0.45, 4.2, skin);
  limb(ctx, 7, -2, bodyH * 0.28, -0.1 - m.swing * 0.45, 4.2, skin);
  oval(ctx, -7 + m.swing * 3, -1, 5, 2.4, skin, 1.4);
  oval(ctx, 8 - m.swing * 3, -1, 5, 2.4, skin, 1.4);
  // dress
  ctx.beginPath();
  ctx.moveTo(-8, -bodyH * 0.72);
  ctx.quadraticCurveTo(-18 - f * 2, -bodyH * 0.28, -16 - f, -8);
  ctx.quadraticCurveTo(0, -2, 16 + f, -8);
  ctx.quadraticCurveTo(18 + f * 2, -bodyH * 0.28, 9, -bodyH * 0.72);
  ctx.closePath();
  fillStroke(ctx, dress, 2.6);
  shade(ctx, -4, -bodyH * 0.4, 8, bodyH * 0.22, "#000000", 0.12);
  gloss(ctx, 4, -bodyH * 0.55, 5, 6, 0.18);
  if (f >= 1) {
    for (let i = -2; i <= 2; i++) petal(ctx, i * 6, -12, 4.5, leaf);
  }
  if (f >= 2) {
    petal(ctx, -6, -bodyH * 0.45, 2.4, "#fff6ea");
    petal(ctx, 5, -bodyH * 0.38, 2.4, "#fff6ea");
    petal(ctx, 0, -bodyH * 0.28, 2.2, "#fff6ea");
  }
  if (f >= 3) oval(ctx, 0, headY - headR - 2, 9, 3.2, "#ffe08a", 1.5);
  if (f === 4) {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05 + m.t * 0.02;
      oval(ctx, Math.cos(a) * 16, headY - 8 + Math.sin(a) * 5, 2.4, 2.4, "#fff4c4", 0);
    }
  }
  // arms
  limb(ctx, -12, -bodyH * 0.62, 14, 0.7 + m.swing * 0.25, 3.6, skin);
  limb(ctx, 13, -bodyH * 0.62, 14, -0.55 - m.swing * 0.25 - m.atk * 0.8, 3.6, skin);
  // hair back
  oval(ctx, -2, headY + 2, headR + 4, headR + 2, hair, 2.2);
  oval(ctx, 0, headY, headR, headR * 1.05, skin, 2.4);
  oval(ctx, -headR * 0.7, headY + 4, 6, 10 + f, hair, 1.6);
  oval(ctx, headR * 0.75, headY + 3, 6, 9 + f, hair, 1.6);
  shade(ctx, -4, headY - 6, 8, 5, hair, 0.95);
  if (f >= 1) {
    oval(ctx, headR * 0.7, headY - headR * 0.45, 4.2, 4.2, "#fff8e4", 1.2);
    petal(ctx, headR * 0.7, headY - headR * 0.45, 2, "#f2c14e");
  }
  eye(ctx, -6, headY + 1, 4.2, 1, m.blink, "#6a3a1c");
  eye(ctx, 6, headY + 1, 4.2, 1, m.blink, "#6a3a1c");
  blush(ctx, -11, headY + 7, 3.4);
  blush(ctx, 11, headY + 7, 3.4);
  smile(ctx, 0, headY + 9, 5, m.happy || m.atk > 0.45 || m.slot === 0);
  if (f >= 1) {
    ctx.save();
    ctx.translate(-16, -bodyH * 0.45);
    ctx.rotate(-0.7 + m.swing * 0.08);
    oval(ctx, 0, 2, 5, 12, "#8a4e2a", 1.6);
    oval(ctx, 0, -10, 3.2, 3.2, "#c9844a", 1.2);
    ctx.restore();
  }
  done(ctx);
}

export function drawStitcho(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const body = ["#9cc8ff", "#3d7fe0", "#2747a8", "#2f78b4", "#4b3fb8"][f];
  const belly = ["#e7f3ff", "#b7dcff", "#8ec0ff", "#b7f0ff", "#ddd0ff"][f];
  shadowBlob(ctx, 18 + f);
  if (f === 0) {
    oval(ctx, 0, -28, 24, 26, body, 2.8);
    shade(ctx, 4, -18, 12, 10, "#5a8ad0", 0.2);
    gloss(ctx, -8, -38, 8, 6);
    oval(ctx, -16, -40, 8, 12, body, 2, -0.6);
    oval(ctx, 16, -38, 8, 12, body, 2, 0.6);
    shade(ctx, -16, -40, 3.5, 6, "#ff9ad5", 0.85);
    shade(ctx, 16, -38, 3.5, 6, "#ff9ad5", 0.85);
    eye(ctx, -7, -30, 6, 1, m.blink, "#f0a020");
    eye(ctx, 8, -30, 6, 1, m.blink, "#f0a020");
    smile(ctx, 1, -18, 6, true);
    done(ctx); return;
  }
  const hip = -16 - f;
  limb(ctx, -10, hip, 14, 0.25 + m.swing * 0.5, 5, body);
  limb(ctx, 11, hip, 14, -0.2 - m.swing * 0.5, 5, body);
  oval(ctx, 0, -36 - f * 2, 20 + f, 22 + f, body, 2.8);
  oval(ctx, 1, -32 - f * 2, 11, 12, belly, 1.5);
  shade(ctx, -8, -28, 8, 10, "#163a88", 0.16);
  limb(ctx, -18, -40, 12, 1.1 + m.atk, 4.5, body);
  limb(ctx, 18, -40, 12, -0.8 - m.atk, 4.5, body);
  if (f >= 3) {
    limb(ctx, -16, -30, 10, 1.4, 4, body);
    limb(ctx, 16, -30, 10, -1.4, 4, body);
  }
  const hy = -62 - f * 3;
  oval(ctx, 1, hy, 20, 18, body, 2.8);
  gloss(ctx, -6, hy - 8, 7, 5);
  oval(ctx, -20, hy - 2, 9, 14, body, 2, -0.55);
  oval(ctx, 21, hy, 9, 14, body, 2, 0.5);
  shade(ctx, -20, hy - 2, 4, 7, "#ff9ad5", 0.85);
  shade(ctx, 21, hy, 4, 7, "#ff9ad5", 0.85);
  oval(ctx, -5, hy - 20, 2.4, 8 + f, "#62f3ff", 1.4);
  oval(ctx, 6, hy - 22, 2.4, 9 + f, "#62f3ff", 1.4);
  oval(ctx, -5, hy - 28 - f, 3.4, 3.4, "#d8ffff", 1.2);
  oval(ctx, 6, hy - 31 - f, 3.4, 3.4, "#d8ffff", 1.2);
  eye(ctx, -6, hy + 1, 5.4, 1, m.blink, "#f0a020");
  eye(ctx, 8, hy + 1, 5.4, 1, m.blink, "#f0a020");
  smile(ctx, 2, hy + 10, 6, true);
  if (f >= 2) {
    oval(ctx, -10, -40, 2.4, 2.4, "#12245e", 0);
    oval(ctx, 8, -36, 2.2, 2.2, "#12245e", 0);
  }
  if (f === 4) shade(ctx, 0, -48, 28, 22, "#c9b8ff", 0.22);
  done(ctx);
}

export function drawChispin(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const body = ["#fff06a", "#ffd83a", "#ffc13e", "#ffd84a", "#ffe9a0"][f];
  const r = [22, 24, 22, 32, 26][f];
  const cy = f === 3 ? -36 : -34 - f * 4;
  shadowBlob(ctx, 16 + f);
  ctx.save();
  ctx.translate(-r * 0.85, cy + 6);
  ctx.rotate(-0.9 + m.swing * 0.25);
  for (let i = 0; i < 3; i++) oval(ctx, 0, 6 + i * 7, 4.2, 5, i % 2 ? "#ffb347" : "#ff8a3a", 1.4);
  ctx.restore();
  oval(ctx, 0, cy, r, r * (f === 2 ? 1.12 : 1), body, 2.8);
  shade(ctx, 4, cy + 8, r * 0.55, r * 0.4, "#d49220", 0.18);
  gloss(ctx, -r * 0.32, cy - r * 0.38, r * 0.3, r * 0.2);
  oval(ctx, -r * 0.78, cy, 4, 8, "#ff8a5c", 1.4);
  oval(ctx, r * 0.78, cy, 4, 8, "#ff8a5c", 1.4);
  if (f >= 2) {
    ctx.beginPath();
    ctx.moveTo(-6, cy - r + 2); ctx.lineTo(0, cy - r - 12); ctx.lineTo(6, cy - r + 2);
    ctx.closePath(); fillStroke(ctx, "#fff6a0", 1.6);
  }
  if (f === 3) {
    limb(ctx, -16, cy + 10, 10, 0.8, 5, body);
    limb(ctx, 16, cy + 10, 10, -0.8, 5, body);
  }
  if (f === 4) {
    shade(ctx, 0, cy, r + 8, r + 6, "#7ad7ff", 0.2);
    oval(ctx, 0, cy - r - 6, 8, 3, "#7ad7ff", 1.3);
  }
  eye(ctx, -7, cy - 2, 5, 1, m.blink, "#2f8f9a");
  eye(ctx, 8, cy - 2, 5, 1, m.blink, "#2f8f9a");
  blush(ctx, -13, cy + 6, 3.4);
  blush(ctx, 14, cy + 6, 3.4);
  smile(ctx, 1, cy + 8, 5, m.atk > 0.3 || m.happy);
  limb(ctx, -8, cy + r * 0.72, 8, 0.15 + m.swing * 0.3, 3.4, body);
  limb(ctx, 8, cy + r * 0.72, 8, -0.15 - m.swing * 0.3, 3.4, body);
  done(ctx);
}

export function drawCat(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const fur = ["#f6ddd0", "#f8d5e8", "#2c2634", "#f4e7d6", "#f3ecff"][f];
  const accent = ["#ffb6e4", "#c9a8ff", "#8d7cff", "#ffe08a", "#d7c6ff"][f];
  shadowBlob(ctx, f === 2 ? 10 : 16);
  if (f === 2) {
    oval(ctx, 0, -18, 16, 13, fur, 2.4);
    gloss(ctx, -4, -22, 5, 3);
    oval(ctx, -12, -24, 5, 7, fur, 1.5, -0.4);
    oval(ctx, 12, -24, 5, 7, fur, 1.5, 0.4);
    eye(ctx, -4, -18, 3.2, 1, m.blink, "#f2c14e");
    eye(ctx, 5, -18, 3.2, 1, m.blink, "#f2c14e");
    smile(ctx, 1, -12, 3, false);
    done(ctx); return;
  }
  const tall = f === 3;
  limb(ctx, -8, -2, tall ? 16 : 12, 0.2 + m.swing * 0.4, 4, fur);
  limb(ctx, 8, -2, tall ? 16 : 12, -0.2 - m.swing * 0.4, 4, fur);
  oval(ctx, 0, tall ? -32 : -28, 16, tall ? 18 : 16, fur, 2.5);
  shade(ctx, 0, -24, 8, 8, "#ffffff", 0.35);
  const hy = tall ? -56 : -48;
  oval(ctx, 0, hy, 16, 15, fur, 2.5);
  ctx.beginPath(); ctx.moveTo(-12, hy - 8); ctx.lineTo(-18, hy - 26 - f); ctx.lineTo(-4, hy - 12); ctx.closePath(); fillStroke(ctx, fur, 1.8);
  ctx.beginPath(); ctx.moveTo(10, hy - 8); ctx.lineTo(18, hy - 26 - f); ctx.lineTo(3, hy - 12); ctx.closePath(); fillStroke(ctx, fur, 1.8);
  shade(ctx, -15, hy - 18, 3, 6, accent, 0.9);
  shade(ctx, 15, hy - 18, 3, 6, accent, 0.9);
  ctx.save(); ctx.translate(-14, -26); ctx.rotate(-0.9 + m.swing * 0.35);
  oval(ctx, 0, 12, 4.5, 14 + f, fur, 1.6); ctx.restore();
  if (f === 1 || f === 4) {
    oval(ctx, -22, -34, 12, 6, accent, 1.5, -0.5);
    oval(ctx, 22, -34, 12, 6, accent, 1.5, 0.5);
  }
  if (f === 4) shade(ctx, 0, -40, 24, 22, "#ffffff", 0.16);
  eye(ctx, -5, hy + 1, 4, 1, m.blink, "#c9843a");
  eye(ctx, 6, hy + 1, 4, 1, m.blink, "#c9843a");
  smile(ctx, 1, hy + 8, 4, m.happy);
  oval(ctx, 0, hy + 5, 2, 1.4, "#e89aaa", 0);
  done(ctx);
}

export function drawDragon(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const body = ["#ff6457", "#e2343a", "#c8243e", "#8f1a30", "#fff0dc"][f];
  const mem = f === 4 ? "#ff7a2a" : "#6a2448";
  const belly = f === 4 ? "#ffe08a" : "#ffe2c8";
  shadowBlob(ctx, 18 + f);
  ctx.save(); ctx.translate(-18, -28); ctx.rotate(0.7 + m.swing * 0.12);
  oval(ctx, 0, 14, 5, 18 + f * 3, body, 1.8); ctx.restore();
  if (f >= 1) {
    const flap = m.reduced ? 0 : Math.sin(m.t * 0.12) * 0.08;
    ctx.save(); ctx.rotate(-0.2 + flap);
    ctx.beginPath(); ctx.moveTo(-4, -36); ctx.quadraticCurveTo(-36 - f * 4, -62 - f * 3, -10, -24); ctx.closePath();
    fillStroke(ctx, mem, 2); ctx.restore();
    ctx.save(); ctx.rotate(0.15 - flap);
    ctx.beginPath(); ctx.moveTo(2, -38); ctx.quadraticCurveTo(34 + f * 4, -66 - f * 3, 12, -24); ctx.closePath();
    fillStroke(ctx, f === 4 ? "#ffb347" : "#4a1838", 2); ctx.restore();
  }
  oval(ctx, 0, -32, 16 + f, 20 + f, body, 2.6);
  oval(ctx, 2, -28, 8, 12, belly, 1.5);
  const hy = -58 - f * 3;
  oval(ctx, 8, hy, 14, 12, body, 2.4);
  oval(ctx, 18, hy + 3, 7, 5, body, 1.6);
  if (f >= 1) {
    oval(ctx, 4, hy - 12, 2.4, 7 + f, "#fff1dc", 1.3);
    oval(ctx, 12, hy - 13, 2.4, 8 + f, "#fff1dc", 1.3);
  }
  eye(ctx, 12, hy, 3.6, 1, m.blink, "#ffb21a");
  smile(ctx, 18, hy + 6, 3.5, m.atk > 0.35);
  if (m.atk || m.slot === 0 || m.slot === 1) shade(ctx, 28, hy + 2, 8, 4, "#ffb347", 0.75);
  limb(ctx, -6, -14, 12, 0.2 + m.swing * 0.3, 4, body);
  limb(ctx, 8, -14, 12, -0.2 - m.swing * 0.3, 4, body);
  done(ctx);
}

export function drawDino(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const body = ["#9fe27e", "#55c25a", "#2fae9c", "#3f8a3c", "#2e8a68"][f];
  const belly = "#f4efb4";
  shadowBlob(ctx, 18 + f * 2);
  ctx.save(); ctx.translate(-20, -24); ctx.rotate(0.45);
  oval(ctx, 0, 8, 6, 16 + f * 2, body, 1.8); ctx.restore();
  oval(ctx, -2, -30, 18 + f * 2, 16 + f, body, 2.6);
  oval(ctx, 0, -26, 10, 9, belly, 1.4);
  const hy = -52 - f * 2;
  oval(ctx, 12, hy, 16 + f, 14, body, 2.5);
  oval(ctx, 24, hy + 4, 8, 6, body, 1.6);
  for (let i = 0; i < 3 + f; i++) oval(ctx, -12 + i * 6, hy + 8 - (i % 2) * 3, 2.6, 4, f === 4 ? "#8fe2f8" : "#efe0b4", 1.1);
  eye(ctx, 18, hy - 2, 4.2, 1, m.blink, "#f7ffe8");
  smile(ctx, 24, hy + 6, 5, true);
  limb(ctx, -8, -14, 12, 0.15 + m.swing * 0.35, 4.5, body);
  limb(ctx, 8, -14, 12, -0.15 - m.swing * 0.35, 4.5, body);
  if (f >= 3) shade(ctx, -2, -34, 16, 10, "#163e30", 0.14);
  done(ctx);
}

export function drawFrita(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const fry = ["#ffe08a", "#f7c04a", "#f6bd45", "#ffd35e", "#ffd23a"][f];
  shadowBlob(ctx, 16);
  if (f >= 1) {
    ctx.beginPath();
    ctx.moveTo(-10, -40); ctx.quadraticCurveTo(-28, -24 + m.swing * 2, -12, -8); ctx.lineTo(-4, -22); ctx.closePath();
    fillStroke(ctx, "#e8322a", 1.8);
    shade(ctx, -16, -22, 4, 8, "#1f3a8a", 0.45);
  }
  const top = -58 - f * 4;
  for (let i = -3; i <= 3; i++) oval(ctx, i * 5, top + 18 + Math.abs(i), 3.6, 22 + f * 2, fry, 1.5);
  oval(ctx, 0, -32, 16, 18, fry, 2.5);
  shade(ctx, 4, -26, 8, 8, "#d49220", 0.16);
  if (f >= 2) oval(ctx, 0, -42, 14, 4, "#2c4aa6", 1.4);
  eye(ctx, -5, -34, 3.6, 1, m.blink);
  eye(ctx, 6, -34, 3.6, 1, m.blink);
  blush(ctx, -10, -28, 2.8); blush(ctx, 11, -28, 2.8);
  smile(ctx, 1, -26, 4, m.happy);
  limb(ctx, -14, -28, 12, 0.8 + (m.slot === 0 ? -0.8 : 0), 3, "#5a3322");
  limb(ctx, 14, -28, 12, -0.5, 3, "#5a3322");
  if (m.slot === 0) oval(ctx, -22, -40, 2, 6, "#d8dde6", 1.1);
  limb(ctx, -6, -12, 12, 0.1, 3, fry);
  limb(ctx, 6, -12, 12, -0.1, 3, fry);
  oval(ctx, -7, -2, 7, 3, "#2c4aa6", 1.3);
  oval(ctx, 7, -2, 7, 3, "#2c4aa6", 1.3);
  if (f === 4) shade(ctx, 0, -36, 22, 24, "#7fe8ff", 0.2);
  done(ctx);
}

export function drawPizza(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const cheese = f === 4 ? "#ffb447" : "#ffd35e";
  const crust = f === 4 ? "#5e2a20" : "#e0963e";
  shadowBlob(ctx, 18);
  limb(ctx, -8, -2, 12, 0.2 + m.swing * 0.35, 3.4, crust);
  limb(ctx, 8, -2, 12, -0.2 - m.swing * 0.35, 3.4, crust);
  const w = 22 + f * 2, top = -62 - f * 3;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-w, top + 16);
  ctx.quadraticCurveTo(0, top - 4, w, top + 16);
  ctx.closePath();
  fillStroke(ctx, cheese, 2.6);
  shade(ctx, 4, top + 28, 8, 10, "#e0a040", 0.16);
  ctx.beginPath();
  ctx.moveTo(-w, top + 16); ctx.quadraticCurveTo(0, top - 6, w, top + 16);
  ink(ctx, 5); ctx.strokeStyle = crust; ctx.stroke();
  oval(ctx, -6, top + 30, 4, 4, "#e0402a", 1.2);
  oval(ctx, 8, top + 36, 3.4, 3.4, "#e0402a", 1.2);
  if (f >= 1) oval(ctx, 2, top + 24, 3, 1.6, "#3f9a3a", 0);
  if (f >= 2) oval(ctx, -10, top + 40, 2.4, 4, "#d83a26", 1.1);
  if (f >= 3) oval(ctx, 0, top - 2, 10, 4, "#fffaf0", 1.4);
  if (f >= 1) {
    ctx.beginPath(); ctx.moveTo(-8, top + 20); ctx.quadraticCurveTo(-24, top + 28, -10, top + 40); ctx.closePath();
    fillStroke(ctx, crust, 1.5);
  }
  eye(ctx, -5, top + 32, 3.6, 1, m.blink);
  eye(ctx, 6, top + 32, 3.6, 1, m.blink);
  smile(ctx, 1, top + 40, 4.5, true);
  limb(ctx, -16, top + 36, 10, 0.9, 3, cheese);
  limb(ctx, 16, top + 36, 10, -0.4 - m.atk, 3, cheese);
  if (f === 4) shade(ctx, 0, top + 30, 24, 20, "#ff6a1a", 0.16);
  done(ctx);
}

export function drawYomi(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const paper = ["#f8e5b9", "#f1d5a5", "#f3cba5", "#edd0bf", "#fff0d4"][f];
  const trim = ["#d78b69", "#c67d69", "#ad6481", "#a74668", "#8d3d67"][f];
  const h = [58, 78, 88, 98, 112][f];
  const w = [20, 22, 24, 24, 26][f];
  shadowBlob(ctx, 16 + f);
  if (f >= 2) {
    const flap = m.reduced ? 0 : Math.sin(m.t * 0.1) * 2;
    ctx.beginPath(); ctx.moveTo(-w + 2, -h * 0.62); ctx.quadraticCurveTo(-w - 22, -h * 0.4 + flap, -w - 8, -h * 0.18); ctx.quadraticCurveTo(-w, -h * 0.3, -w + 2, -h * 0.5); ctx.closePath();
    fillStroke(ctx, "#fff8ee", 1.6);
    ctx.beginPath(); ctx.moveTo(w - 2, -h * 0.62); ctx.quadraticCurveTo(w + 22, -h * 0.4 - flap, w + 8, -h * 0.18); ctx.quadraticCurveTo(w, -h * 0.3, w - 2, -h * 0.5); ctx.closePath();
    fillStroke(ctx, "#fff8ee", 1.6);
  }
  ctx.beginPath();
  ctx.moveTo(-w * 0.75, -h + 8);
  ctx.quadraticCurveTo(-w - 3, -h * 0.5, -w * 0.78, -14);
  ctx.quadraticCurveTo(0, -6, w * 0.78, -14);
  ctx.quadraticCurveTo(w + 3, -h * 0.5, w * 0.75, -h + 8);
  ctx.quadraticCurveTo(0, -h - 6, -w * 0.75, -h + 8);
  ctx.closePath();
  fillStroke(ctx, paper, 2.7);
  shade(ctx, 0, -h * 0.42, w * 0.55, h * 0.22, "#ffd279", 0.32);
  gloss(ctx, -6, -h * 0.7, 6, 8, 0.2);
  ink(ctx, 1.4); ctx.strokeStyle = trim;
  for (const s of [-0.42, 0.42]) {
    ctx.beginPath(); ctx.moveTo(s * w, -h + 12); ctx.quadraticCurveTo(s * w * 1.3, -h * 0.5, s * w, -18); ctx.stroke();
  }
  oval(ctx, 0, -8, 7, 3, trim, 1.4);
  if (f >= 1) {
    ink(ctx, 1.6); ctx.beginPath(); ctx.moveTo(0, -h - 2); ctx.lineTo(0, -h - 10); ctx.stroke();
    oval(ctx, 0, -h - 12, 3.4, 3.4, "#ffd279", 1.3);
  }
  if (f === 3) {
    ctx.beginPath(); ctx.moveTo(-w, -h + 10); ctx.quadraticCurveTo(0, -h - 16, w, -h + 10); ctx.closePath();
    fillStroke(ctx, "#552f53", 2);
  }
  if (f === 4) {
    oval(ctx, -12, -h - 4, 6, 12, "#ffd19a", 1.5);
    oval(ctx, 12, -h - 4, 6, 12, "#ffd19a", 1.5);
  }
  eye(ctx, -6, -h * 0.62, 4.2, 1, m.blink, "#60334b");
  eye(ctx, 7, -h * 0.62, 4.2, 1, m.blink, "#60334b");
  blush(ctx, -12, -h * 0.54, 3);
  blush(ctx, 13, -h * 0.54, 3);
  smile(ctx, 1, -h * 0.5, 4, m.slot === 2 || m.happy);
  // hand lantern
  oval(ctx, 0, -24, 6, 8, "#ffd279", 1.4);
  shade(ctx, 0, -24, 3, 4, "#fff6d0", 0.7);
  if (m.slot === 0) oval(ctx, 20, -h * 0.42, 6, 8, "#fff5d8", 1.4);
  if (m.slot === 1) oval(ctx, -18, -h * 0.4, 5, 6, "#ffe08a", 1.3);
  done(ctx);
}

export function drawIa(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const shell = ["#f4f7ff", "#f2f6ff", "#eef3ff", "#eef0ff", "#fff8ea"][f];
  const glow = f === 4 ? "#ffe08a" : "#7ef7e4";
  shadowBlob(ctx, 14 + f);
  if (f >= 2) {
    const flap = m.reduced ? 0 : Math.sin(m.t * 0.14) * 0.1;
    ctx.save(); ctx.rotate(-0.2 + flap);
    ctx.beginPath(); ctx.moveTo(-8, -36); ctx.quadraticCurveTo(-34, -52, -18, -22); ctx.closePath(); fillStroke(ctx, "#d5eee4", 1.6);
    ctx.restore();
    ctx.save(); ctx.rotate(0.2 - flap);
    ctx.beginPath(); ctx.moveTo(8, -36); ctx.quadraticCurveTo(34, -52, 18, -22); ctx.closePath(); fillStroke(ctx, "#d5eee4", 1.6);
    ctx.restore();
  }
  if (f >= 1) {
    oval(ctx, 0, -28, 12, 16, shell, 2.2);
    limb(ctx, -6, -14, 10, 0.15 + m.swing * 0.3, 3, shell);
    limb(ctx, 6, -14, 10, -0.15 - m.swing * 0.3, 3, shell);
  }
  const hy = -52 - f * 3;
  oval(ctx, 0, hy, 20 + f, 16 + f * 0.4, shell, 2.6);
  oval(ctx, 0, hy, 13, 9, "#0d1430", 1.6);
  gloss(ctx, -7, hy - 6, 6, 3, 0.28);
  eye(ctx, -5, hy, 3, 1, m.blink || m.slot === 1, glow);
  eye(ctx, 6, hy, 3, 1, m.blink, glow);
  if (f === 0) {
    ink(ctx, 2.2); ctx.beginPath(); ctx.moveTo(0, hy - 16); ctx.quadraticCurveTo(8, hy - 26, 1, hy - 32); ctx.stroke();
    oval(ctx, 2, hy - 33, 2.4, 2.4, glow, 1);
  } else {
    oval(ctx, 0, hy - 20, 2.4, 7, glow, 1.2);
    oval(ctx, 0, hy - 28, 3, 3, glow, 1.1);
  }
  if (f >= 3) {
    oval(ctx, -10, hy - 18, 2.2, 6, glow, 1.1);
    oval(ctx, 10, hy - 18, 2.2, 6, glow, 1.1);
  }
  if (f === 4) {
    ink(ctx, 1.8); ctx.strokeStyle = "#ffd56b";
    ctx.beginPath(); ctx.ellipse(0, hy - 22, 16, 5, 0, 0, TAU); ctx.stroke();
  }
  oval(ctx, -16, -34, 4.5, 4.5, shell, 1.4);
  oval(ctx, 16, -34, 4.5, 4.5, shell, 1.4);
  if (m.slot === 0) oval(ctx, 22, hy, 3, 3, glow, 1);
  done(ctx);
}

export function drawCuerno(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const coat = f === 4 ? "#1b3144" : ["#fff8ec", "#fff6e6", "#eafff7", "#fffaf0"][f];
  const mane = [["#8fd8a8", "#ffd59a", "#7cc8a0"], ["#ffb36b", "#ffe08a", "#ff8f7a"], ["#5fd3c4", "#ffd36a", "#ff9bb0", "#8fd0ff"], ["#ff8cab", "#ffe9a3", "#a5e5fa"], ["#ffcf6a", "#cdb8e0", "#f4f0d8"]][f];
  const inkCol = f === 4 ? "#08121e" : "#2f5a6b";
  shadowBlob(ctx, 16 + f * 2);
  const by = -22 - f * 3;
  // legs
  const leg = f === 0 ? 8 : 12 + f;
  limb(ctx, -10, -2, leg, 0.15 + m.swing * 0.4, 3.2, coat);
  limb(ctx, -2, -2, leg, -0.1 - m.swing * 0.3, 3.2, coat);
  limb(ctx, 8, -2, leg, 0.1 + m.swing * 0.35, 3.2, coat);
  limb(ctx, 16, -2, leg, -0.12 - m.swing * 0.35, 3.2, coat);
  oval(ctx, 2, by, 20 + f * 2, 12 + f, coat, 2.5);
  shade(ctx, 0, by + 4, 10, 5, "#e8c8a8", 0.22);
  // tail
  ctx.save(); ctx.translate(-16, by); ctx.rotate(0.6 + m.swing * 0.25);
  mane.forEach((c, i) => oval(ctx, -i * 1.5, 8 + i * 2, 3, 10 + f, c, 1.1));
  ctx.restore();
  if (f >= 3) {
    ctx.beginPath(); ctx.moveTo(-2, by - 6); ctx.quadraticCurveTo(-28, by - 34, -8, by + 4); ctx.closePath();
    fillStroke(ctx, f === 4 ? "#d7c6ff" : "#f7f1d8", 1.6);
  }
  const hx = 16, hy = by - 16 - f;
  oval(ctx, hx, hy, 12 + f * 0.4, 11, coat, 2.3);
  oval(ctx, hx + 10, hy + 4, 7, 5, f === 4 ? "#456479" : "#ffe6d2", 1.5);
  // horn
  ctx.beginPath();
  ctx.moveTo(hx - 1, hy - 8);
  ctx.lineTo(hx + 4, hy - 22 - f * 3);
  ctx.lineTo(hx + 8, hy - 7);
  ctx.closePath();
  fillStroke(ctx, f === 4 ? "#fff1ad" : "#ffe9a3", 1.6);
  mane.forEach((c, i) => oval(ctx, hx - 8 - i, hy - 6 + i * 2, 3, 8 + f, c, 1.1));
  if (f === 0) oval(ctx, hx + 2, hy - 16, 2.4, 3.4, "#9be39a", 1.1);
  eye(ctx, hx + 2, hy, 3.4, 1, m.blink, f === 4 ? "#f0b648" : "#2f8f9e");
  smile(ctx, hx + 10, hy + 6, 3, false);
  if (f >= 2) oval(ctx, hx - 2, hy - 4, 2, 2, inkCol, 0);
  done(ctx);
}

export function drawNacar(ctx, pose) {
  const f = formOf(pose), m = stage(ctx, pose);
  const hue = ["#bdeee8", "#9de3ef", "#a0edcc", "#d9bcf0", "#b3eeea"][f];
  const rx = [16, 26, 20, 32, 36][f];
  const ry = [16, 18, 28, 20, 24][f];
  const top = [-48, -64, -84, -92, -108][f];
  shadowBlob(ctx, 12 + f * 2);
  const n = [4, 8, 6, 11, 13][f];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (rx / Math.max(1, n - 1)) * 1.5;
    const sway = m.reduced ? 0 : Math.sin(m.t * 0.06 + i) * 4;
    ink(ctx, i % 2 ? 1.6 : 2.4);
    ctx.strokeStyle = i % 2 ? "#b9a4db" : "#75d2c9";
    ctx.beginPath();
    ctx.moveTo(x, top + ry * 1.4);
    ctx.quadraticCurveTo(x + sway, top + ry + 16 + f * 3, x + sway * 0.4, top + ry + 22 + f * 4);
    ctx.stroke();
    if (i % 3 === 0) oval(ctx, x + sway * 0.4, top + ry + 22 + f * 4, 2.2, 2.2, "#ffe0a6", 0);
  }
  oval(ctx, 0, top + ry, rx, ry, hue, 2.6);
  shade(ctx, 2, top + ry + 5, rx * 0.7, ry * 0.4, "#476b8e", 0.16);
  gloss(ctx, -rx * 0.28, top + ry * 0.55, rx * 0.3, ry * 0.2);
  // inner glow
  shade(ctx, 0, top + ry + 2, rx * 0.35, ry * 0.3, "#fff6d8", 0.35);
  if (f >= 3) oval(ctx, 0, top + 2, 10, 5, "#aa9ed6", 1.3);
  if (f === 4) for (let i = -2; i <= 2; i++) oval(ctx, i * 9, top - 2, 2.4, 5, "#ffe0a6", 1.1);
  eye(ctx, -rx * 0.28, top + ry, 3.4, 1, m.blink, "#33475f");
  eye(ctx, rx * 0.28, top + ry, 3.4, 1, m.blink, "#33475f");
  blush(ctx, -rx * 0.45, top + ry + 6, 2.6);
  blush(ctx, rx * 0.45, top + ry + 6, 2.6);
  smile(ctx, 0, top + ry + 8, 4, m.happy);
  done(ctx);
}

const DRAW = {
  kilo: drawKilo, stitcho: drawStitcho, chispin: drawChispin, cat: drawCat,
  dragon: drawDragon, dino: drawDino, frita: drawFrita, pizza: drawPizza,
  yomi: drawYomi, ia: drawIa, cuerno: drawCuerno, nacar: drawNacar,
};

// Measured production heights were short of the optical curve. These scales
// bring each form into the size contract without changing hitboxes.
export const REDRAW_SCALE = Object.freeze({
  kilo: Object.freeze([1.45, 1.24, 1.16, 1.08, 1.12]),
  stitcho: Object.freeze([1.62, 1.18, 1.06, 1.18, 1.26]),
  chispin: Object.freeze([1.30, 1.46, 1.48, 1.32, 1.21]),
  cat: Object.freeze([0.80, 1.04, 0.96, 1.29, 0.74]),
  dragon: Object.freeze([1.22, 1.27, 1.47, 1.58, 1.64]),
  dino: Object.freeze([1.70, 1.38, 1.32, 1.42, 1.48]),
  frita: Object.freeze([1.42, 1.43, 1.22, 1.09, 1.37]),
  pizza: Object.freeze([1.58, 1.59, 1.46, 1.51, 1.41]),
  yomi: Object.freeze([1.04, 1.00, 1.00, 1.00, 1.00]),
  ia: Object.freeze([0.78, 1.06, 1.08, 1.12, 1.23]),
  cuerno: Object.freeze([0.68, 0.84, 0.96, 1.18, 1.36]),
  nacar: Object.freeze([1.06, 1.00, 1.26, 1.30, 1.31]),
});

export function redrawScale(id, form) {
  const row = REDRAW_SCALE[id];
  if (!row) return 1;
  return row[Math.max(0, Math.min(4, form | 0))] || 1;
}

export function drawHero(id, ctx, pose) {
  (DRAW[id] || DRAW.kilo)(ctx, pose || {});
}

export function redrawCacheKey(pose = {}) {
  if (pose.reduceMotion) return "rd0";
  return "rd" + Math.floor((Number(pose.t) || 0) / 3);
}
