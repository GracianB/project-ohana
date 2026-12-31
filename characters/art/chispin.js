
const TAU = Math.PI * 2;
const TQ = "#ff6a3d"; // V463: acento coral-mandarina cálido (Stitcho es azul/violeta frío)
const BOLT = "#fff6a0";

const PAL = [
  { body: "#fff06a", belly: "#fffdf2", gill: "#ff8a5c", glow: "#ffe0c8", inner: "#ff9470" },
  { body: "#ffd83a", belly: "#fffaf0", gill: "#ff6f4f", glow: "#ffd6c0", inner: "#f2603e" },
  { body: "#ffc13e", belly: "#fff1dc", gill: "#ff4f6a", glow: "#ffd0d8", inner: "#e8405a" },
  { body: "#ffd84a", belly: "#fffbef", gill: "#ff7a3a", glow: "#ffe2b8", inner: "#f06a2e" },
  { body: "#ffe17b", belly: "#fffbed", gill: "#ff5ad8", glow: "#ffd0f4", inner: "#ff5ad8" },
];

const P = [
  { hr: 29, hx: 2, hy: -40, brx: 16, bry: 13, bx: 0, by: -16, legW: 8, armL: 6, armW: 6, gillL: 7, gillW: 3, ear: 6, eye: 9.8, tail: 15, coil: 3.5, turns: 2 },
  { hr: 24, hx: 3, hy: -60, brx: 19, bry: 20, bx: -1, by: -27, legW: 9, armL: 11, armW: 6.5, gillL: 13, gillW: 3.4, ear: 8.5, eye: 8.6, tail: 25, coil: 6, turns: 2.5 },
  { hr: 21, hx: 4, hy: -74, brx: 14, bry: 24, bx: 0, by: -37, legW: 8, armL: 15, armW: 6, gillL: 15, gillW: 3.4, ear: 9.5, eye: 7.6, tail: 33, coil: 5, turns: 3, crest: true },
  { hr: 25, hx: 6, hy: -80, brx: 31, bry: 30, bx: 0, by: -36, legW: 13, armL: 10, armW: 9.5, gillL: 20, gillW: 4.8, ear: 9.5, eye: 8.6, tail: 30, coil: 7, turns: 2.5, clouds: true, chunky: true },
  { hr: 23, hx: 4, hy: -70, brx: 18, bry: 23, bx: -1, by: -33, legW: 9, armL: 13, armW: 6.5, gillL: 17, gillW: 3.8, ear: 10.5, eye: 8, tail: 38, coil: 5.5, turns: 3, final: true },
];

function pEll(x, y, rx, ry, rot = 0) {
  const p = new Path2D();
  p.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
  return p;
}
function skin(ctx, R, path, f, x, y, r, col, extra) {
  ctx.fillStyle = R.volume(ctx, x, y, r, col);
  ctx.fill(path);
  if (extra) { ctx.save(); ctx.clip(path); extra(); ctx.restore(); }
  ctx.lineWidth = R.LINE; ctx.strokeStyle = R.INK; ctx.lineJoin = "round"; ctx.stroke(path);
}
/** Rayo en zigzag entre dos puntos (determinista por semilla). */
function bolt(ctx, x1, y1, x2, y2, seed, col, w, glow) {
  const n = 5, dx = x2 - x1, dy = y2 - y1, d = Math.hypot(dx, dy) || 1;
  const px = -dy / d, py = dx / d;
  ctx.save();
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.beginPath(); ctx.moveTo(x1, y1);
  for (let i = 1; i < n; i++) {
    const k = i / n, o = Math.sin(seed * 12.9 + i * 78.2) * d * 0.14;
    ctx.lineTo(x1 + dx * k + px * o, y1 + dy * k + py * o);
  }
  ctx.lineTo(x2, y2);
  if (glow) { ctx.shadowColor = col; ctx.shadowBlur = 8; }
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = w * 0.4; ctx.stroke();
  ctx.restore();
}
function sparkBurst(ctx, x, y, r, t, n, col) {
  for (let i = 0; i < n; i++) {
    const a = i * (TAU / n) + t * 0.2 + Math.sin(t * 0.5 + i) * 0.3;
    const r0 = r * (0.7 + 0.3 * Math.sin(t * 0.7 + i * 2));
    bolt(ctx, x + Math.cos(a) * r0 * 0.55, y + Math.sin(a) * r0 * 0.55, x + Math.cos(a) * r0, y + Math.sin(a) * r0, i + Math.floor(t / 3), col, 1.6, false);
  }
}
function cloud(ctx, R, x, y, s, col, dark) {
  const p = new Path2D();
  p.arc(x - s * 0.8, y + s * 0.15, s * 0.6, 0, TAU);
  p.moveTo(x + s * 0.85 + s * 0.65, y + s * 0.1);
  p.arc(x + s * 0.85, y + s * 0.1, s * 0.65, 0, TAU);
  p.moveTo(x + s * 0.95, y - s * 0.25);
  p.arc(x, y - s * 0.25, s * 0.95, 0, TAU);
  ctx.lineWidth = 4; ctx.strokeStyle = R.INK; ctx.stroke(p);
  ctx.fillStyle = dark ? "#6c73ad" : "#eef4fb"; ctx.fill(p);
  ctx.fillStyle = dark ? "rgba(190,198,240,0.55)" : "#ffffff";
  ctx.beginPath(); ctx.arc(x - s * 0.25, y - s * 0.55, s * 0.35, 0, TAU); ctx.fill();
}

/** Branquia plumosa: tallo curvo + flecos. */
function gill(ctx, R, x, y, ang, len, w, col, glowCol, charge, t, i) {
  const bend = Math.sin(t * 0.12 + i * 0.9) * 0.25;
  const pts = [];
  const n = 5;
  let a = ang, px = x, py = y;
  for (let k = 0; k <= n; k++) {
    pts.push([px, py, a]);
    a += bend / n + 0.06;
    px += Math.cos(a) * len / n; py += Math.sin(a) * len / n;
  }
  const fr = new Path2D();
  for (let k = 1; k <= n; k++) {
    const [qx, qy, qa] = pts[k], L = w * (0.55 + (k / n) * 0.4) * (k === n ? 0.6 : 1);
    for (const sd of [-1, 1]) {
      fr.moveTo(qx, qy);
      fr.lineTo(qx + Math.cos(qa + sd * 0.9) * L, qy + Math.sin(qa + sd * 0.9) * L);
    }
  }
  const stem = new Path2D();
  stem.moveTo(pts[0][0], pts[0][1]);
  for (let k = 1; k <= n; k++) stem.lineTo(pts[k][0], pts[k][1]);
  ctx.lineCap = "round"; ctx.lineJoin = "round";
  ctx.strokeStyle = R.INK;
  ctx.lineWidth = w * 0.6 + 3; ctx.stroke(fr);
  ctx.lineWidth = w + 3.4; ctx.stroke(stem);
  const c = charge > 0.05 ? R.mix(col, glowCol, Math.min(1, charge)) : col;
  ctx.save();
  if (charge > 0.3) { ctx.shadowColor = glowCol; ctx.shadowBlur = 6 * charge; }
  ctx.strokeStyle = c;
  ctx.lineWidth = w * 0.6; ctx.stroke(fr);
  ctx.lineWidth = w; ctx.stroke(stem);
  ctx.restore();
  ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = w * 0.3; ctx.stroke(stem);
}

/** Cola en muelle con punta de pila. Devuelve la punta. */
function springTail(ctx, R, x, y, axis, len, amp, turns, col, f, t, glow) {
  const N = Math.round(turns * 11);
  const ax = Math.cos(axis), ay = Math.sin(axis), nx = -ay, ny = ax;
  const pts = [];
  for (let j = 0; j <= N; j++) {
    const u = j / N, th = u * turns * TAU;
    const a = amp * (0.5 + 0.4 * u);
    const along = u * len + (1 - Math.cos(th)) * a * 0.35;
    const side = Math.sin(th) * a + Math.sin(t * 0.1 + u * 3) * u * 2;
    pts.push([x + ax * along + nx * side, y + ay * along + ny * side]);
  }
  ctx.lineCap = "round";
  const w = f === 3 ? 6 : 5.2;
  const base = R.darken(col, 0.05);
  const metal = [R.darken(base,.32),R.lighten(base,.27)];
  ctx.beginPath();ctx.moveTo(...pts[0]);
  for(let j=1;j<=N;j++)ctx.lineTo(...pts[j]);
  ctx.strokeStyle=R.INK;ctx.lineWidth=w+2.8;ctx.stroke();
  // The coil has a shaded side and a polished face, batched into two strokes.
  for(let side=0;side<2;side++){
    ctx.beginPath();
    for(let j=0;j<N;j++){
      const lit=Math.cos((j/N)*turns*TAU)>.03?1:0;
      if(lit!==side)continue;
      ctx.moveTo(...pts[j]);ctx.lineTo(...pts[j+1]);
    }
    ctx.strokeStyle=metal[side];ctx.lineWidth=w;ctx.stroke();
  }
  ctx.strokeStyle='#fff1b791';ctx.lineWidth=1.1;ctx.beginPath();
  for(let j=0;j<N;j++){
    if(Math.cos((j/N)*turns*TAU)<.65)continue;
    ctx.moveTo(pts[j][0]+nx*.8,pts[j][1]+ny*.8);
    ctx.lineTo(pts[j+1][0]+nx*.8,pts[j+1][1]+ny*.8);
  }
  ctx.stroke();
  const [ex, ey] = pts[N];
  ctx.save();
  ctx.translate(ex, ey); ctx.rotate(axis);
  if (glow > 0.05) {
    ctx.fillStyle = "rgba(160,255,245," + (0.35 * Math.min(1, glow)) + ")";
    ctx.beginPath(); ctx.arc(6, 0, 10 + glow * 5, 0, TAU); ctx.fill();
  }
  ctx.beginPath(); ctx.roundRect(0, -5, 12, 10, 3.5);
  const bc = f === 4 ? "#ff5ad8" : TQ;
  R.paint(ctx, bc, { lw: 2.4 });
  ctx.fillStyle = R.lighten(bc, 0.4); ctx.fillRect(1.5, -4, 9, 3);
  ctx.fillStyle = "#fff1d8"; ctx.fillRect(4, -4.2, 1.4, 8.4);
  ctx.strokeStyle="#344758";ctx.lineWidth=1;
  ctx.beginPath();ctx.moveTo(8,-1.4);ctx.lineTo(8,1.5);ctx.stroke();
  ctx.beginPath(); ctx.roundRect(12, -2.5, 3.5, 5, 1.2); R.paint(ctx, "#e8f4ff", { lw: 1.8 });
  ctx.restore();
  return [ex + Math.cos(axis) * 14, ey + Math.sin(axis) * 14];
}

function ear(ctx, R, x, y, s, ang, col, inner, back) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(ang);
  const p = new Path2D();
  p.moveTo(-s * 0.85, s * 0.4);
  p.bezierCurveTo(-s * 1.05, -s * 0.9, s * 1.05, -s * 0.9, s * 0.85, s * 0.4);
  p.closePath();
  ctx.fillStyle = back ? R.darken(col, 0.12) : col; ctx.fill(p);
  ctx.lineWidth = 2.6; ctx.strokeStyle = R.INK; ctx.stroke(p);
  ctx.beginPath(); ctx.ellipse(0, -s * 0.05, s * 0.45, s * 0.42, 0, 0, TAU);
  ctx.fillStyle = back ? R.darken(inner, 0.2) : inner; ctx.fill();
  ctx.restore();
}

function plusMark(ctx, R, x, y, s, col) {
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x - s, y); ctx.lineTo(x + s, y); ctx.moveTo(x, y - s); ctx.lineTo(x, y + s);
  ctx.strokeStyle = R.darken(col, 0.35); ctx.lineWidth = 3.4; ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
}

function paw(ctx, R, x1, y1, x2, y2, w, col, bend) {
  const mx = (x1 + x2) / 2 + (bend || 0), my = (y1 + y2) / 2;
  R.limb(ctx, x1, y1, mx, my, x2, y2, w, col, { hand: w * 0.7, lw: 2.6 });
}
function footOval(ctx, R, x, y, w, col, rot) {
  R.ellipse(ctx, x + w * 0.2, y, w * 0.85, w * 0.5, col, { lw: 2.6, rot: rot || 0 });
  ctx.strokeStyle = R.alpha(R.INK, 0.6); ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(x + w * 0.55, y - w * 0.15); ctx.lineTo(x + w * 0.55, y + w * 0.3);
  ctx.moveTo(x + w * 0.8, y - w * 0.12); ctx.lineTo(x + w * 0.8, y + w * 0.3); ctx.stroke();
}

function figure(ctx, R, pose, f, S, C, o) {
  const t = pose.t;
  const hr = S.hr;
  const hipY = S.by + S.bry * 0.72;

  const back = R.darken(C.body, 0.14);
  const footY = o.footY;
  const tailBase = [S.bx - S.brx * 0.85, S.by + S.bry * 0.35];
  const drawTail = () => springTail(ctx, R, tailBase[0], tailBase[1], o.tailAxis, S.tail * o.tailLen, S.coil * o.tailAmp, S.turns, C.body, f, t, o.tailGlow);
  let tip = o.whip > 0 ? null : drawTail();

  paw(ctx, R, S.bx - S.brx * 0.25, hipY, S.bx - S.brx * 0.25 + o.footX - 3, footY - 3, S.legW, back, o.legBend);
  footOval(ctx, R, S.bx - S.brx * 0.25 + o.footX - 4, footY - S.legW * 0.4, S.legW * 0.95, back);
  const shB = [S.bx - S.brx * 0.15, S.by - S.bry * 0.45];
  const ae = [shB[0] + Math.sin(o.armB) * S.armL, shB[1] + Math.cos(o.armB) * S.armL];
  paw(ctx, R, shB[0], shB[1], ae[0], ae[1], S.armW, back, 2);

  // V463 · Trueno Gordo is big, round and chunky again: the belly breathes,
  // wobbles on every step and jiggles when he celebrates (squash keeps volume).
  const jig = S.chunky && !pose.reduceMotion
    ? Math.sin(t * 0.11) * 0.035 + (pose.state === "run" ? Math.sin((pose.phase || 0) * 2) * 0.05 : 0)
      + (pose.state === "victory" ? Math.sin(t * 0.35) * 0.06 : 0) + Math.min(0.1, (pose.land || 0) * 0.1)
    : 0;
  const bp = pEll(S.bx, S.by + S.bry * jig * 0.5, S.brx * (1 + jig), S.bry * (1 - jig));
  skin(ctx, R, bp, f, S.bx, S.by, Math.max(S.brx, S.bry), C.body, () => {
    ctx.fillStyle = C.belly;
    ctx.beginPath(); ctx.ellipse(S.bx + S.brx * 0.35, S.by + S.bry * 0.15, S.brx * 0.62, S.bry * 0.72, 0, 0, TAU); ctx.fill();
    if (S.chunky) {
      // round tummy, a bolt-shaped belly button and two soft fat folds
      ctx.strokeStyle = "rgba(170,90,10,0.35)"; ctx.lineWidth = 2;
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.arc(S.bx + S.brx * 0.3, S.by + S.bry * (0.25 + k * 0.38), S.brx * 0.5, Math.PI * 0.2, Math.PI * 0.8); ctx.stroke(); }
      ctx.fillStyle = TQ; ctx.beginPath();
      const bxm = S.bx + S.brx * 0.36, bym = S.by + S.bry * 0.1;
      ctx.moveTo(bxm + 2, bym - 7); ctx.lineTo(bxm - 4, bym + 1); ctx.lineTo(bxm, bym + 1); ctx.lineTo(bxm - 2, bym + 8); ctx.lineTo(bxm + 5, bym - 1); ctx.lineTo(bxm + 1, bym - 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.beginPath(); ctx.ellipse(S.bx + S.brx * 0.15, S.by - S.bry * 0.15, S.brx * 0.28, S.bry * 0.2, -0.4, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = "rgba(120,60,0,0.14)";
    ctx.beginPath(); ctx.ellipse(S.bx + S.brx * 0.2, S.by + S.bry * 1.05, S.brx * 1.1, S.bry * 0.45, 0, 0, TAU); ctx.fill();
    if (f === 2) {
      ctx.strokeStyle = "rgba(160,70,0,0.55)"; ctx.lineWidth = 2.2;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(S.bx - S.brx * 1.1, S.by - 8 + i * 8); ctx.lineTo(S.bx - S.brx * 0.6, S.by - 5 + i * 8); ctx.lineTo(S.bx - S.brx * 0.75, S.by - 2 + i * 8); ctx.stroke(); }
    }
  });
  R.shine(ctx, S.bx - S.brx * 0.35, S.by - S.bry * 0.5, S.brx * 0.2, S.bry * 0.1, 0.4);

  paw(ctx, R, S.bx + S.brx * 0.3, hipY, S.bx + S.brx * 0.3 + o.footX, footY - 3, S.legW, C.body, o.legBend);
  footOval(ctx, R, S.bx + S.brx * 0.3 + o.footX, footY - S.legW * 0.4, S.legW, C.body);

  ctx.save();
  ctx.translate(S.hx + o.headDX, S.hy + o.headDY);
  ctx.rotate(o.headRot);
  const gc = C.gill, gg = C.glow, ch = o.charge, gL = S.gillL * o.gillK, gW = S.gillW;
  const flare = o.gillFlare;
  if (S.crest) {
    for (let i = 0; i < 3; i++) {
      const a = -1.75 - i * 0.42;
      gill(ctx, R, Math.cos(a) * hr * 0.8, Math.sin(a) * hr * 0.8, a - 0.55 - flare * 0.2 + pose.sway * 0.2, gL * (1.15 - i * 0.12), gW, R.darken(gc, 0.12), gg, ch, t, i + 3);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const a = -1.95 - i * (0.42 + flare * 0.15) + pose.sway * 0.25;
      gill(ctx, R, -hr * 0.2 - i * 3, -hr * 0.62 + i * 2.5, a, gL * (i === 1 ? 0.95 : 0.8), gW * 0.9, R.darken(gc, 0.16), gg, ch, t, i + 3);
    }
  }
  ear(ctx, R, -hr * 0.3, -hr * 0.86, S.ear, -0.35 + o.earA, C.body, C.inner, true);
  const hp = pEll(0, 0, hr * 1.05, hr * 0.94);
  skin(ctx, R, hp, f, 0, 0, hr, C.body, () => {
    ctx.fillStyle = R.alpha(C.belly, 0.8);
    ctx.beginPath(); ctx.ellipse(hr * 0.5, hr * 0.42, hr * 0.55, hr * 0.38, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(120,60,0,0.12)";
    ctx.beginPath(); ctx.ellipse(-hr * 0.3, hr * 0.9, hr * 1.1, hr * 0.35, 0, 0, TAU); ctx.fill();
  });
  R.shine(ctx, -hr * 0.3, -hr * 0.55, hr * 0.28, hr * 0.14, 0.5);
  if (S.chunky) {
    // chubby cheeks that puff with charge: the charismatic Trueno Gordo grin
    const puffK = 1 + (o.charge || 0) * 0.12 + jig * 0.8;
    for (const [cx0, r0] of [[hr * 0.86, hr * 0.27], [-hr * 0.22, hr * 0.22]]) {
      R.ellipse(ctx, cx0, hr * 0.42, r0 * puffK, r0 * 0.82 * puffK, R.lighten(C.body, 0.08), { lw: 2.2 });
      ctx.fillStyle = "rgba(255,110,90,0.42)"; ctx.beginPath(); ctx.ellipse(cx0, hr * 0.44, r0 * 0.62, r0 * 0.4, 0, 0, TAU); ctx.fill();
    }
  }
  ear(ctx, R, hr * 0.35, -hr * 0.82, S.ear * 1.05, 0.3 + o.earA * 0.8, C.body, C.inner, false);

  const ey = -hr * 0.08;
  if (o.eyes === "swirl") {
    for (const [ex, r] of [[hr * 0.1, hr * 0.2], [hr * 0.6, hr * 0.22]]) {
      ctx.beginPath();
      for (let k = 0; k <= 16; k++) { const a = k * 0.8, rr = (k / 16) * r; k ? ctx.lineTo(ex + Math.cos(a) * rr, ey + Math.sin(a) * rr) : ctx.moveTo(ex, ey); }
      ctx.strokeStyle = R.INK; ctx.lineWidth = 2; ctx.stroke();
    }
  } else if (o.eyes === "squeeze") {
    ctx.strokeStyle = R.INK; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    for (const ex of [hr * 0.1, hr * 0.6]) {
      ctx.beginPath(); ctx.moveTo(ex - 4, ey - 3); ctx.lineTo(ex + 2, ey); ctx.lineTo(ex - 4, ey + 3); ctx.stroke();
    }
  } else {
    const iris = f === 4 ? "#2a5fd0" : "#d27a12";
    R.eye(ctx, -hr * 0.02, ey + 1, S.eye * 0.82, pose, { iris, mood: o.eyes, lash: true });
    R.eye(ctx, hr * 0.7, ey + 1.5, S.eye * 0.9, pose, { iris, mood: o.eyes, lash: true });
  }
  if (o.puff > 0) {
    const pr = hr * 0.3 * o.puff;
    R.ellipse(ctx, hr * 0.78, hr * 0.38, pr, pr * 0.9, C.body, { lw: 2.4 });
    R.ellipse(ctx, -hr * 0.12, hr * 0.38, pr * 0.8, pr * 0.72, C.body, { lw: 2.2 });
  }
  const pc = ch > 0.3 ? C.glow : C.inner;
  plusMark(ctx, R, hr * 0.9, hr * 0.4, 2.6, pc);
  plusMark(ctx, R, -hr * 0.18, hr * 0.36, 2.2, pc);
  if (o.puff > 0.3) R.mouth(ctx, hr * 0.4, hr * 0.42, hr * 0.2, "flat");
  else R.mouth(ctx, hr * 0.38, hr * 0.34, hr * 0.36, o.mouth, { tongue: "#ff8fa6" });

  if (S.crest) {
    for (let i = 0; i < 2; i++) gill(ctx, R, -hr * 0.92, -hr * 0.05 + i * 5, 2.9 + i * 0.35 + pose.sway * 0.2, gL * 0.6, gW * 0.85, gc, gg, ch, t, i);
  } else {
    for (let i = 0; i < 3; i++) {
      const a = -2.25 - i * (0.55 + flare * 0.2) + pose.sway * 0.3;
      gill(ctx, R, -hr * 0.88, -hr * 0.3 + i * 5.5, a, gL * (i === 1 ? 1.1 : 0.95), gW, gc, gg, ch, t, i);
    }
  }
  if (S.final) {
    ctx.save();
    ctx.translate(0, -hr - 10 + Math.sin(t * 0.07) * 1.5);
    for (let i = 0; i < 3; i++) {
      const a = t * 0.03 + i * (TAU / 3), z = Math.sin(a);
      if (z < 0) cloud(ctx, R, Math.cos(a) * 16, z * 3, 5, "#fff", true);
    }
    bolt(ctx, -4, 2, -8, 14, Math.floor(t / 4), "#9fd8ff", 1.8, true);
    for (let i = 0; i < 3; i++) {
      const a = t * 0.03 + i * (TAU / 3), z = Math.sin(a);
      if (z >= 0) cloud(ctx, R, Math.cos(a) * 16, z * 3, 5.5, "#fff", true);
    }
    ctx.restore();
  }
  if (o.mouthSpark > 0) {
    const k = o.mouthSpark, mx = hr * 0.75 + 6 + Math.max(0, k - 0.5) * 60, my = hr * 0.35;
    ctx.fillStyle = "rgba(255,246,160,0.45)"; ctx.beginPath(); ctx.arc(mx, my, 8 + k * 6, 0, TAU); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(mx, my, 3 + k * 2, 0, TAU); ctx.fill();
    sparkBurst(ctx, mx, my, 12 + k * 6, t, 5, BOLT);
  }
  ctx.restore();

  const shF = [S.bx + S.brx * 0.4, S.by - S.bry * 0.4];
  const fe = o.armFTo || [shF[0] + Math.sin(o.armA) * S.armL, shF[1] + Math.cos(o.armA) * S.armL];
  paw(ctx, R, shF[0], shF[1], fe[0], fe[1], S.armW, C.body, -2);
  if (!tip) tip = drawTail();
  return tip;
}

// V352 · Stage-only Chispin acting is connected to the original spring-tail,
// gill, ear, mouth, two-arm and two-foot anatomy. Never borrowed by gameplay.
export function chispinWelcomeRig(pose={},form=0){
 const w=pose.chispinWelcome;
 const idle={active:false,head:0,headDX:0,ear:0,gill:0,charge:0,coil:0,
  tail:0,tailAmp:0,armA:0,armB:0,leg:0,lift:0,bodyRot:0,eyes:"normal",mouth:"smile",
  torsoX:1,torsoY:1,tailIdle:0};
 if(!w||w.reduced||pose.reduceMotion||(pose.state||"idle")!=="idle")return idle;
 const n=v=>Number.isFinite(v)?Math.max(0,Math.min(1,v)):0;
 const sniff=n(w.sniff),prank=n(w.prank),charge=n(w.charge),
  hiccup=n(w.hiccup),cloud=n(w.cloud);
 const dragon=n(w.dragon),chase=n(w.chase),yomi=n(w.yomi),dino=n(w.dino);
 const breath=(n(w.breath)-.5)*2;
 const f=Number.isFinite(form)?Math.max(0,Math.min(4,Math.round(form))):0;
 const rib=[.065,.052,.046,.037,.032][f];
 const child=f===0?.64:f===3?.83:1;
 return {
  active:true,
  // Body and original attached spring tail share a real foot-rooted canvas.
  // Small baby form inflates more than F4, without inventing F4 features in F0.
  torsoX:Math.max(.91,Math.min(1.09,1+breath*rib-dragon*.020+chase*.018+yomi*.014)),
  torsoY:Math.max(.93,Math.min(1.08,1-breath*rib*.62+dragon*.017-chase*.014)),
  head:-.18*sniff+.17*prank-.21*charge+.36*hiccup-.13*cloud
    +breath*.035+dragon*.19-chase*.16+yomi*.18-dino*.22,
  headDX:child*(-1.6*sniff+2.8*prank-2.4*charge+3.2*hiccup
    +dragon*1.1+chase*1.6+yomi*(-.8)+dino*1.4),
  ear:-.1*sniff+.22*prank-.32*charge+.48*hiccup-.1*cloud
    +breath*.04+dragon*.19+chase*.24+yomi*.13+dino*.27,
  gill:.14*sniff+.43*prank+.76*charge+.9*hiccup+.37*cloud
    +breath*.10+dragon*.31+chase*.17+yomi*.21+dino*.34,
  charge:.12*sniff+.18*prank+.43*charge+.28*hiccup+.31*cloud
    +dragon*.06+yomi*.04,
  coil:.17*sniff+.36*prank+.82*charge-.21*hiccup+.25*cloud
    +breath*.12+dragon*.24+chase*.30+yomi*.18+dino*.24,
  tail:.08*sniff+.31*prank+.73*charge-.34*hiccup+.33*cloud
    +breath*.14+dragon*.19+chase*.27+yomi*.16+dino*.28,
  tailAmp:.12*sniff+.25*prank-.26*charge+.40*hiccup+.16*cloud
    +dragon*.19-chase*.09+yomi*.15+dino*.20,
  armA:child*(.31*sniff-.6*prank+1.08*charge+.83*hiccup+.69*cloud
    +dragon*.75+chase*.58+yomi*.48+dino*.82),
  armB:child*(-.28*sniff+.62*prank-1.13*charge-.76*hiccup-.55*cloud
    -dragon*.65-chase*.51+yomi*.36-dino*.68),
  leg:child*(.1*sniff+.23*prank+.42*charge-.27*hiccup+.14*cloud
    +dragon*.12+chase*.20+dino*.16),
  lift:child*(-1.6*prank-2.2*hiccup-1.1*cloud
    -breath*.67+dragon*1.3-chase*.85-yomi*.74+dino*1.5),
  bodyRot:.04*sniff-.08*prank-.11*charge+.21*hiccup-.05*cloud
    +breath*.016+dragon*.1-chase*.095+yomi*.07-dino*.12,
  eyes:hiccup>.26?"squeeze":cloud>.26?"happy":charge>.26?"squeeze":prank>.26?"happy":
    dragon>.3?"squeeze":chase>.3?"happy":yomi>.3?"normal":dino>.3?"squeeze":"normal",
  mouth:hiccup>.25?"o":cloud>.25?"smile":charge>.25?"flat":prank>.25?"grin":
    dragon>.3?"o":chase>.3?"grin":yomi>.3?"smile":dino>.3?"o":"smile"
 };
}

function opts(pose, f, S) {
  const t = pose.t, st = pose.state;
  const o = {
    footY: 0, footX: 0, legBend: 2, armA: 0.5, armB: -0.3, armFTo: null,
    headRot: Math.sin(t * 0.035) * 0.05, headDX: 0, headDY: pose.breath * 0.8,
    tailAxis: -2.55 + pose.sway * 0.25 + Math.sin(t * 0.05) * 0.08, tailLen: 1 + Math.sin(t * 0.09) * 0.12, tailAmp: 1 - Math.sin(t * 0.09) * 0.1,
    tailGlow: 0.3 + 0.3 * Math.sin(t * 0.12),
    earA: Math.sin(t * 0.04) * 0.06 - pose.sway * 0.15, charge: 0.25 + 0.2 * Math.sin(t * 0.1), gillK: 1, gillFlare: 0,
    eyes: "normal", mouth: "smile", mouthSpark: 0, puff: 0,
    lift: 0, rot: 0, rotY: -40, spinX: 1, stretchY: 1, sparks: 0, whip: 0, skyBolt: 0,
  };
  if (S.final) o.charge = 0.8 + 0.2 * Math.sin(t * 0.15);
  const hopRun = (spark) => {
    const ph = pose.phase * 0.6;
    const h = Math.abs(Math.sin(ph));
    o.lift = -h * 18;
    const squash = h < 0.3 ? 1 - h / 0.3 : 0;
    o.footY = h > 0.3 ? -h * 4 : 0;
    o.footX = h > 0.3 ? -3 * h : 2;
    o.legBend = 4 + squash * 4;
    o.headDY += squash * 3;
    o.rot = Math.cos(ph) * (Math.sin(ph) > 0 ? 0.12 : -0.12);
    o.armA = -0.6 - h * 0.8; o.armB = -0.9 - h * 0.6;
    o.tailAxis = -2.3 - h * 0.6 + pose.sway * 0.2;
    o.tailLen = 0.75 + h * 0.55; o.tailAmp = 1.25 - h * 0.45;
    o.earA = -0.35 * h - 0.1; o.gillFlare = -0.4 * h;
    o.mouth = "open";
    if (spark) { o.sparks = 1; o.charge = 1; o.tailGlow = 1; o.eyes = "angry"; o.mouth = "grin"; }
  };
  if (st === "run") hopRun(pose.move === "spark");
  else if (pose.move === "spark" && !pose.air && st === "idle") hopRun(true);
  else if (st === "jump") {
    o.footY = -6; o.footX = -2; o.legBend = 6; o.armA = 1.9; o.armB = -2.5;
    o.tailAxis = -2.95; o.tailLen = 1.3; o.tailAmp = 0.7; o.earA = -0.4; o.gillFlare = -0.5; o.mouth = "open";
  } else if (st === "fall" || st === "glide") {
    o.footY = 2; o.footX = 4; o.legBend = -3; o.armA = 1.95; o.armB = -2.6;
    o.tailAxis = -2.7; o.tailLen = 0.95; o.tailAmp = 1.3; o.earA = 0.25; o.gillFlare = 0.6; o.mouth = "o";
  } else if (st === "attack") {
    const k = pose.atk;
    o.eyes = "angry"; o.mouth = "grin"; o.charge = 1.0; o.sparks = 0.8;
    if (k < 0.2) { const u = k / 0.2; o.rot = -0.12 * u; o.tailLen = 0.7; o.tailAmp = 1.3; o.headRot = -0.1; o.footX = -2; }
    else if (k < 0.55) {
      const u = (k - 0.2) / 0.35;
      o.spinX = Math.cos(u * TAU); o.lift = -Math.sin(u * Math.PI) * 8;
      o.tailAxis = -2.55 + u * 2.4; o.tailLen = 1.3; o.sparks = 1.0;
    } else {
      const u = Math.min(1, (k - 0.55) / 0.3);
      o.tailAxis = Math.PI * (1 + u * 1.05); // barre por encima hacia delante
      o.tailLen = 1.9; o.tailAmp = 0.35; o.whip = u; o.tailGlow = 1.4; o.rot = 0.14; o.armA = 1.4; o.sparks = 1.2;
    }
  } else if (st === "cast") {
    const k = pose.cast;
    if (pose.castSlot === 0) {
      o.charge = 1.4; o.gillFlare = 0.9; o.mouth = "open"; o.eyes = "angry"; o.mouthSpark = Math.max(0.5, k);
      o.headRot = 0.08; o.armA = 1.25; o.armB = 0.95; o.rot = 0.06; o.gillK = 1.2; o.sparks = 1.0;
    } else if (pose.castSlot === 1) {
      o.stretchY = 1 + Math.sin(k * Math.PI) * 0.45; o.spinX = 1 - Math.sin(k * Math.PI) * 0.35;
      o.eyes = "closed"; o.mouth = "o"; o.charge = 1.2; o.armA = 1.9; o.armB = -2.8; o.footY = -2; o.sparks = 1.2;
    } else {
      o.tailAxis = -Math.PI / 2 + 0.25; o.tailLen = 1.35; o.tailAmp = 0.55; o.tailGlow = 1.5; o.skyBolt = Math.max(0.6, k);
      o.armA = 2.0; o.armB = -2.7; o.eyes = "closed"; o.mouth = "open"; o.charge = 1.4; o.gillFlare = 0.85; o.headRot = -0.15; o.sparks = 1.3;
    }
  } else if (st === "hurt") {
    o.eyes = "closed"; o.mouth = "o"; o.headRot = -.3*(pose.hurt||.5); o.headDX = -4*(pose.hurt||.5); o.rot = -.15*(pose.hurt||.5); o.armA = 1.8; o.armB = -2.2;
    o.gillFlare = 1; o.charge = 1; o.sparks = 0.6; o.tailLen = 1.3; o.tailAmp = 0.5; o.tailAxis = -2.9; o.earA = -.5*(pose.hurt||.5);o.footX=-3*(pose.hurt||.5);o.legBend=4*(pose.hurt||.5);
  } else if (st === "wall") {
    const c = Math.sin(t * 0.18);
    o.armFTo = [S.bx + S.brx + 7, S.by - S.bry * 0.9 + c * 2];
    o.armA = 2.2; o.armB = 2.0; o.footX = 6; o.footY = -3; o.legBend = -5;
    o.tailAxis = 2.4; o.tailLen = 0.8; o.tailAmp = 1.2; o.earA = -0.35; o.eyes = "normal"; o.mouth = "open";
    o.rot = 0.1;
  } else if (st === "dead") {
    o.eyes = "swirl"; o.mouth = "o"; o.charge = 0; o.tailGlow = 0; o.tailLen = 1.1; o.tailAmp = 0.35; o.tailAxis = 1.3;
    o.armA = 1.4; o.armB = -1.2; o.gillFlare = -0.9; o.gillK = 0.8; o.earA = 0.4;
  } else if (st === "victory") {
    const cyc = (t % 70) / 70;
    if (cyc < 0.45) {
      const u = cyc / 0.45;
      o.lift = -Math.sin(u * Math.PI) * 30; o.rot = -u * TAU; o.footY = -6; o.legBend = 6;
      o.armA = 1.9; o.armB = -2.4; o.eyes = "happy"; o.mouth = "open";
    } else {
      const u = (cyc - 0.45) / 0.55;
      o.armA = 1.95 + Math.sin(u * 20) * 0.2; o.armB = -2.7; o.eyes = "happy"; o.mouth = "open"; o.lift = -Math.abs(Math.sin(u * 9)) * 3;
    }
    o.sparks = 1; o.charge = 1; o.tailGlow = 1; o.tailAxis = -2.0; o.gillFlare = 0.6;
  } else if (st === "idle" && pose.flourish > 0) {
    const n = pose.flourishN % 4, k = Math.sin(pose.flourish * Math.PI);
    if (n === 0) { // se sacude
      o.rot = Math.sin(t * 1.3) * 0.16 * k; o.headRot = Math.sin(t * 1.3 + 1) * 0.25 * k;
      o.eyes = "squeeze"; o.mouth = "flat"; o.sparks = k; o.charge = 0.4 + k * 0.6; o.gillFlare = Math.sin(t * 1.3) * k; o.earA = Math.sin(t * 1.3) * 0.4 * k;
    } else if (n === 1) { // persigue su cola
      // Tail chasing is a readable lean, never an edge-on paper silhouette.
      o.spinX = 1-k*.1; o.rot=Math.sin(t*.28)*k*.08;
      o.lift = -Math.abs(Math.sin(t * 0.28)) * 3*k;
      o.tailAxis = -1.2; o.tailLen = 0.8; o.headRot = -0.25; o.mouth = "open"; o.armA = 1.3;
    } else if (n === 2) { // infla los mofletes
      o.puff = Math.min(1, k * 1.8); o.eyes = k > 0.6 ? "squeeze" : "normal"; o.headDY -= k * 2;
      if (pose.flourish > 0.85) { o.sparks = 1; o.puff = 0; o.mouth = "open"; o.eyes = "happy"; }
    } else { // intenta capturar un relámpago, el muelle le da calambre y lo convierte en música
      o.eyes = pose.flourish < .42 ? "normal" : "squeeze";
      o.mouth = pose.flourish < .5 ? "o" : "happy";
      o.headRot = Math.sin(t * .48) * .24 * k;
      o.earA = Math.sin(t * .7) * .32 * k;
      o.tailAxis = -1.5 - k * 1.2;
      o.tailLen = 1 + k * .42;
      o.gillFlare = k;
      o.sparks = .3 + k * .85;
      o.charge = .45 + k;
      o.lift = -Math.abs(Math.sin(t * .32)) * 7 * k;
      o.armA = 1.4 + Math.sin(t * .42) * .3;
      o.armB = -2.0 - Math.sin(t * .42) * .3;
      o.rot = Math.sin(t * .42) * .12 * k;
    }
  }
  const welcome=chispinWelcomeRig(pose,f);
  if(welcome.active){
    o.headRot+=welcome.head;
    o.headDX+=welcome.headDX;
    o.earA+=welcome.ear;
    o.gillFlare+=welcome.gill;
    o.charge+=welcome.charge;
    o.tailAxis+=welcome.coil;
    o.tailLen=Math.min(1.6,Math.max(.65,o.tailLen+welcome.tail*.24));
    o.tailAmp=Math.min(1.55,Math.max(.5,o.tailAmp+welcome.tailAmp));
    o.armA+=welcome.armA;o.armB+=welcome.armB;
    o.legBend+=welcome.leg*2;
    o.footX+=welcome.leg*2;
    o.lift+=welcome.lift;
    o.rot+=welcome.bodyRot;
    o.eyes=welcome.eyes;o.mouth=welcome.mouth;
    // Charges are cheek/gill light on the body, not an attack or projectile.
    o.mouthSpark=0;o.skyBolt=0;o.whip=0;
  }
  return o;
}


/* V50 · Chispín Soul Pass. Bounded, deterministic canvas choreography.
   Four identities: spring spark, copper arc, cloud conductor, aurora crown.
   All visuals are local to the character. No global particles or timers. */
function stormSoul(ctx, pose, f, o, front) {
  const t = Number.isFinite(pose.t) ? pose.t : 0;
  const state = pose.state || "idle";
  const active = state === "cast" || state === "attack" || pose.move === "spark";
  const sky = state === "jump" || state === "fall" || state === "glide";
  const win = state === "victory";
  const wall = state === "wall";
  const charging = state === "cast" && pose.castSlot === 2;
  const landing = state === "idle" && pose.bounce > .25;
  const gag = state === "idle" && pose.flourish > 0 && pose.flourishN % 4 === 3;
  const charge = active ? 1 : win ? .85 : sky ? .55 : gag ? Math.sin(Math.PI * pose.flourish) : .24;
  const warm = ["#fff9a0", "#ffd45a", "#ffab55", "#e6faff", "#fff1d7"][f] || "#fff9a0";
  const cold = ["#ad68ff", "#a45aff", "#ec68d9", "#80dafa", "#ff60d6"][f] || "#ad68ff";
  const cy = f === 0 ? -42 : f === 1 ? -54 : f === 2 ? -68 : f === 3 ? -59 : -68;
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";

  if (!front) {
    if (active || sky || win) {
      ctx.globalAlpha = .13 + .17 * charge;
      ctx.fillStyle = cold;
      ctx.beginPath();
      ctx.ellipse(-3, -3, 24 + f * 4 + charge * 7, 3.5, 0, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = .24 + .25 * charge;
      ctx.strokeStyle = cold;
      ctx.lineWidth = 1.2 + charge;
      for (let i = 0; i < (f >= 3 ? 3 : 2); i++) {
        const y = cy + i * 13;
        const x = -29 - i * 9 - Math.sin(t * .19 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 7 - charge * 8, y + 5);
        ctx.lineTo(x - 14 - charge * 8, y + 2);
        ctx.stroke();
      }
    }
    if (f === 3 && (sky || active || win)) {
      ctx.globalAlpha = .3 + charge * .24;
      ctx.fillStyle = "#d6f6ff";
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 16 + Math.sin(t * .055 + i) * 3;
        const y = 0 + Math.cos(t * .055 + i) * 2;
        ctx.beginPath(); ctx.ellipse(x, y, 13, 5, 0, 0, TAU); ctx.fill();
      }
    }
    if (f === 4) {
      ctx.globalAlpha = .15 + .16 * Math.sin(t * .037) ** 2 + charge * .18;
      ctx.strokeStyle = cold;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(0, cy, 35 + Math.sin(t * .038) * 2, 47, -.08, 0, TAU);
      ctx.stroke();
    }
  } else {
    if (wall) {
      ctx.globalAlpha = .52;
      ctx.strokeStyle = cold;
      ctx.lineWidth = 1.65;
      for (let i = 0; i < 3; i++) {
        const yy = -16 - i * 21 + Math.sin(t * .13 + i) * 3;
        ctx.beginPath();
        ctx.moveTo(25, yy + 7);
        ctx.lineTo(32, yy);
        ctx.lineTo(28, yy - 5);
        ctx.lineTo(36, yy - 13);
        ctx.stroke();
      }
    }
    if (charging) {
      const k = Math.max(0, Math.min(1, pose.cast || 0));
      ctx.globalAlpha = .30 + k * .48;
      ctx.strokeStyle = f >= 4 ? "#ff70df" : "#fff5a8";
      ctx.lineWidth = 1.7 + k;
      ctx.beginPath();
      ctx.moveTo(-28, -34);
      ctx.lineTo(-39, -50 - k * 9);
      ctx.lineTo(-32, -61 - k * 9);
      ctx.lineTo(-43, -78 - k * 12);
      ctx.stroke();
    }
    if (landing) {
      const k = Math.min(1, pose.bounce);
      ctx.globalAlpha = .17 + k * .32;
      ctx.strokeStyle = warm;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(0, -2, 18 + k * 13, 4 + k * 2, 0, 0, TAU);
      ctx.stroke();
    }
    // portrait-friendly character envelope
    if (active || win || sky) {
      ctx.globalAlpha = (.24 + .35 * charge) * (0.84 + .16 * Math.sin(t * .07));
      ctx.strokeStyle = f % 2 ? cold : warm;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      if (f === 0) {
        ctx.arc(-2, cy, 25, -Math.PI * .85, -Math.PI * .2);
      } else if (f === 1) {
        ctx.moveTo(-26, cy + 15);
        ctx.lineTo(-36, cy + 5); ctx.lineTo(-29, cy - 7);
        ctx.lineTo(-37, cy - 17);
      } else if (f === 2) {
        ctx.moveTo(-23, cy - 8);
        ctx.lineTo(-12, cy - 20); ctx.lineTo(0, cy - 11);
        ctx.lineTo(12, cy - 22); ctx.lineTo(24, cy - 9);
      } else if (f === 3) {
        ctx.ellipse(0, -6, 32, 7, 0, Math.PI * 1.07, Math.PI * 1.91);
      } else {
        ctx.arc(0, cy, 34, -Math.PI * .78, -Math.PI * .22);
        ctx.moveTo(-19, cy - 25);
        ctx.lineTo(-12, cy - 35); ctx.lineTo(-4, cy - 27);
        ctx.lineTo(4, cy - 38); ctx.lineTo(12, cy - 27);
        ctx.lineTo(19, cy - 25);
      }
      ctx.stroke();
    }
    const n = active ? 7 : win ? 8 : sky ? 4 : f === 4 ? 3 : 0;
    for (let i = 0; i < n; i++) {
      const a = (i / Math.max(1,n)) * TAU + t * (f === 4 ? .014 : .025);
      const radius = 28 + f * 3 + Math.sin(t * .095 + i * 2.1) * 5;
      const x = Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius * 1.05;
      const size = 1.4 + (i % 3) * .7;
      ctx.globalAlpha = (.3 + charge * .42) * (.65 + .35 * Math.sin(t * .16 + i) ** 2);
      ctx.strokeStyle = i % 2 ? cold : warm;
      ctx.lineWidth = f === 4 ? 1.8 : 1.4;
      ctx.beginPath();
      ctx.moveTo(x - size, y - size);
      ctx.lineTo(x + size * .2, y);
      ctx.lineTo(x - size * .4, y + size);
      ctx.lineTo(x + size, y + size * .3);
      ctx.stroke();
    }
    if (gag) {
      const k = Math.sin(Math.PI * Math.max(0,Math.min(1,pose.flourish)));
      ctx.globalAlpha = .22 + k * .6;
      ctx.strokeStyle = warm;
      ctx.lineWidth = 2;
      const x = 32, y = -81 - k * 9;
      ctx.beginPath();
      ctx.moveTo(x-5,y-8); ctx.lineTo(x+3,y-1);
      ctx.lineTo(x-3,y+4); ctx.lineTo(x+5,y+10);
      ctx.stroke();
      ctx.fillStyle = cold;
      ctx.beginPath(); ctx.arc(x + Math.sin(t*.2)*3,y-13,2.3,0,TAU); ctx.fill();
    }
    if (win || (f === 4 && active)) {
      ctx.globalAlpha = .48 + .18 * Math.sin(t * .11);
      ctx.strokeStyle = warm;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0, cy, 32 + f * 2, -Math.PI * .81, -Math.PI * .19);
      ctx.stroke();
    }
  }
  ctx.restore();
}


const CHISPIN_MOTION_MEDIA=typeof window!=='undefined'&&typeof window.matchMedia==='function'?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
export function chispinFootwork(pose={}){
 if(pose.reduceMotion||CHISPIN_MOTION_MEDIA?.matches||pose.air||Number.isFinite(pose.chispinDuetAge)||!['idle','run'].includes(pose.state||'idle'))return null;
 const unit=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(1,Number(v))):0;
 const landing=unit(pose.land),turn=pose.state==='run'?unit(pose.turnPulse):0,brake=pose.state==='run'?unit(pose.brake):0,running=pose.state==='run'?unit(pose.speed):0;
 return landing>.02||turn>.02||brake>.02||running>.3?{landing,turn,brake,running}:null;
}
function drawChispinFootwork(ctx,pose,f,t){
 const m=chispinFootwork(pose);if(!m)return;ctx.save();ctx.lineCap='round';ctx.lineJoin='round';const col=f===4?'#ff9ce7':'#ffb07a';
 if(m.running>.3)for(let i=0;i<2;i++){const k=((t*.075+i*.5)%1+1)%1,x=-16-k*26;ctx.globalAlpha=.48*(1-k)*m.running;ctx.strokeStyle=i?col:'#fff3a0';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(x,-2-k*3);ctx.lineTo(x-4,-6-k*3);ctx.lineTo(x+1,-6-k*3);ctx.lineTo(x-3,-11-k*3);ctx.stroke();}
 if(m.landing>.02){ctx.globalAlpha=m.landing*.55;ctx.fillStyle=f>=3?'#beb0ed':'#d8d8ee';for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse((i-1)*(8+(1-m.landing)*15),-1-i%2,8,2.7,0,0,Math.PI*2);ctx.fill();}ctx.strokeStyle=col;ctx.lineWidth=1.5;for(const side of [-1,1]){ctx.beginPath();ctx.moveTo(side*11,-3);ctx.lineTo(side*16,-7-(1-m.landing)*9);ctx.stroke();}}
 if(m.turn>.02){ctx.globalAlpha=m.turn*.6;ctx.strokeStyle='#fff3a0';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(-7,-6);ctx.lineTo(-17,-10);ctx.lineTo(-13,-15);ctx.lineTo(-23,-19);ctx.stroke();}
 if(m.brake>.02){ctx.globalAlpha=m.brake*.4;ctx.strokeStyle=col;ctx.lineWidth=2;for(let i=0;i<2;i++){ctx.beginPath();ctx.ellipse(-17-i*9,-3-i*3,7,2,-.2,Math.PI*.2,Math.PI*1.7);ctx.stroke();}}
 ctx.restore();
}

function draw(ctx, pose, R) {
  const f = pose.form, S = P[f], C = PAL[f], t = pose.t, st = pose.state;
  const o = opts(pose, f, S);
  if(Number.isFinite(pose.chispinDuetAge)){o.skyBolt=pose.chispinDuetAge>=36&&pose.chispinDuetAge<104?1:0;o.sparks=pose.chispinDuetAge>=18?.65:.2;}
  const cy = S.by - 4;
  drawChispinFootwork(ctx,pose,f,t);
  stormSoul(ctx, pose, f, o, false);

  if (S.clouds) for (let i = 0; i < 3; i++) {
    const a = t * 0.025 + i * (TAU / 3);
    if (Math.sin(a) < 0) cloud(ctx, R, Math.cos(a) * 50, -50 + Math.sin(a) * 22, 5, "#fff", false);
  }
  if (S.final) {
    ctx.save();
    ctx.translate(0, cy - 14);
    for (let i = 0; i < 5; i++) {
      const a0 = i * (TAU / 5) + t * 0.012, a1 = a0 + TAU / 9;
      bolt(ctx, Math.cos(a0) * 50, Math.sin(a0) * 50, Math.cos(a1) * 50, Math.sin(a1) * 50, i + Math.floor(t / 5), "#8fd4ff", 1.6, i % 2 === 0);
    }
    ctx.restore();
  }

  const drawFig = (alphaK, dx) => {
    ctx.save();
    if (alphaK < 1) ctx.globalAlpha *= alphaK;
    ctx.translate(dx, o.lift);
    if (st === "dead") { ctx.translate(-S.hy * 0.6, -Math.max(S.hr - S.hx, S.brx - S.bx) - 3); ctx.rotate(-Math.PI / 2 + 0.06); }
    if (o.rot) { ctx.translate(0, cy); ctx.rotate(o.rot); ctx.translate(0, -cy); }
    if (o.spinX !== 1) ctx.scale(chispinSilhouetteScale(o.spinX), 1);
    if (o.stretchY !== 1) ctx.scale(1, o.stretchY);
    // One connected native silhouette including ears, gills, spring tail,
    // shoulder roots, paws and planted feet, not a floating outer effect.
    const life=chispinWelcomeRig(pose,f);
    if(life.active)ctx.scale(life.torsoX,life.torsoY);
    const tip = figure(ctx, R, pose, f, S, C, o);
    ctx.restore();
    return tip;
  };

  let tip;
  if (st === "cast" && pose.castSlot === 1) {
    const k = pose.cast;
    drawFig(0.18, -26 * Math.sin(k * Math.PI));
    tip = drawFig(0.5 + 0.3 * Math.cos(k * Math.PI * 2), 0);
    for (let i = 0; i < 5; i++) R.sparkle(ctx, Math.sin(i * 2.3 + t * 0.2) * 26, -20 - i * 16 * o.stretchY, 3 + (i % 2) * 2, i % 2 ? "#ffffff" : C.glow);
  } else tip = drawFig(1, 0);

  if (o.whip > 0) {
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = (0.7 - i * 0.2) * (1 - o.whip * 0.5);
      ctx.strokeStyle = i === 1 ? "#ffffff" : BOLT; ctx.lineWidth = 4 - i;
      ctx.beginPath(); ctx.arc(S.bx - S.brx * 0.85, S.by + S.bry * 0.35, S.tail * 1.8 + 12 + i * 4, Math.PI, Math.PI * (1 + o.whip * 1.05) - 0.05, false); ctx.stroke();
    }
    ctx.restore();
  }
  if (o.skyBolt > 0 && tip) {
    bolt(ctx, tip[0], tip[1], tip[0] + Math.sin(t) * 4, tip[1] - 60, Math.floor(t / 2), BOLT, 3.2, true);
    bolt(ctx, tip[0], tip[1], tip[0] - 14, tip[1] - 40, Math.floor(t / 2) + 7, C.glow, 1.8, false);
    sparkBurst(ctx, tip[0], tip[1], 12, t, 5, "#ffffff");
  }
  if (st === "cast" && pose.castSlot === 2 && o.skyBolt > 0) {
    const stormX = S.hx * 0.15 + 4;
    const stormY = S.hy - S.hr * 1.2 - 15;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, o.skyBolt * 1.5);
    cloud(ctx, R, stormX, stormY, 18, "#ffffff", true);
    bolt(ctx, stormX, stormY + 12, stormX - 3, stormY + 29, Math.floor(t / 2), BOLT, 2.4, true);
    ctx.restore();
  }
  if (o.sparks > 0) {
    ctx.save();
    ctx.globalAlpha *= Math.min(1, o.sparks);
    const n = 6;
    for (let i = 0; i < n; i++) {
      const a = i * (TAU / n) + t * 0.15;
      const r = 36 + Math.sin(t * 0.4 + i) * 6;
      const x = Math.cos(a) * r, y = cy - 8 + o.lift + Math.sin(a) * r * 0.9;
      bolt(ctx, x, y, x + Math.cos(a + 1.6) * 9, y + Math.sin(a + 1.6) * 9, i + Math.floor(t / 3), i % 2 ? BOLT : C.glow, 1.8, false);
    }
    ctx.restore();
  }
  stormSoul(ctx, pose, f, o, true);
  if (S.clouds) for (let i = 0; i < 3; i++) {
    const a = t * 0.025 + i * (TAU / 3);
    if (Math.sin(a) >= 0) cloud(ctx, R, Math.cos(a) * 50, -50 + Math.sin(a) * 22, 5.5, "#fff", false);
  }
}

export default { id: "chispin", draw };

export function chispinSilhouetteScale(value=1){
  if(!Number.isFinite(value))return 1;
  return Math.sign(value||1)*Math.max(.68,Math.min(1.15,Math.abs(value)));
}
export const CHISPIN_VISUAL_H=[62,72,82,104,114];
