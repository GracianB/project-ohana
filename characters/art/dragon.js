
const PI = Math.PI;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const seg = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
const ease = (k) => k * k * (3 - 2 * k);
const lerp = (a, b, k) => a + (b - a) * k;

// Dino & Dragón · Dragón is the sinuous, airborne sibling: crimson-to-garnet
// scales, dark plum/obsidian bat membranes lit by an ember glow, ivory horns.
// The final Celestial form turns pearl and gold. No greens, no orange plates:
// nothing here may read as Dino's earthy jade/teal/bone palette.
const PAL = [
{ body: "#d92c22", belly: "#fff0d6", plate: "#ffb896", gold: "#ffc93a", mem: "#6d1d44", glow: "#ff9a6a", bone: "#ffcaa6", horn: "#fff1dc", spine: "#ffd2b0", iris: "#ffb21a" },
{ body: "#e8452f", belly: "#ffd7a8", plate: "#ff9a7a", gold: "#ffc93a", mem: "#7a2450", glow: "#ff6a3a", bone: "#f08a76", horn: "#f7e7cf", spine: "#ffbfa0", iris: "#ffb01a" },
{ body: "#d92c2c", belly: "#ffd29a", plate: "#ff8a6a", gold: "#ffcd3a", mem: "#671f4a", glow: "#ff7038", bone: "#e07a6e", horn: "#f2e2c6", spine: "#ffb092", iris: "#ffc21a" },
{ body: "#c02642", belly: "#ffcf86", plate: "#ff9a5a", gold: "#ffcc34", mem: "#5c1e46", glow: "#ff5426", bone: "#c8505a", horn: "#ffd36a", spine: "#ffcf86", iris: "#ffe23a" },
{ body: "#fff0dc", belly: "#ffe08a", plate: "#ffd27a", gold: "#ffc93a", mem: "#ff7a2a", glow: "#ffd84a", bone: "#ffb84a", horn: "#ffc93a", spine: "#ffcf6a", iris: "#fff4a0" },
];

// Long neck, small wedge head, raised bat wings, whip tail: a vertical S that
// never shares Dino's horizontal, heavy, big-headed silhouette.
const F = [
{ r: 20.5, bw: 16.5, bh: 28, legL: 10, legW: 10, armL: 10.5, wing: 46, tail: 38, horn: 6, sn: 0.65, neck: 6, hover: 0 },
{ r: 18.5, bw: 12.5, bh: 30, legL: 15, legW: 9, armL: 12, wing: 50, tail: 48, horn: 10, sn: 0.95, neck: 11, hover: 0 },
{ r: 17, bw: 12.5, bh: 33, legL: 17, legW: 9, armL: 13, wing: 70, tail: 60, horn: 13, sn: 1.05, neck: 17, hover: 4 },
{ r: 17.5, bw: 14, bh: 36, legL: 18, legW: 10, armL: 14, wing: 82, tail: 68, horn: 17, sn: 1.1, neck: 21, hover: 7 },
{ r: 17.5, bw: 13.5, bh: 37, legL: 19, legW: 9.5, armL: 14, wing: 94, tail: 76, horn: 19, sn: 1.15, neck: 24, hover: 12 },
];
export const DRAGON_FORM_SPEC = Object.freeze(F.map(Object.freeze));
export const DRAGON_PALETTE = Object.freeze(PAL.map(Object.freeze));
// ohana-838 · Doble contorno: halo crema bajo el INK. Contra cualquier fondo,
// max(contraste crema, contraste INK) >= 3,77:1; ningún color único puede.
export const DRAGON_HALO = "#ffe9c4";
export const DRAGON_BABY_IDLE_F = 96;
export function dragonBabyIdle(t, reduced = false) {
  if (reduced) return Object.freeze({ wing: -0.18, belly: 1, tail: 0.3, headX: 0, blink: 0, smoke: 0 });
  const s = (p, ph = 0) => Math.sin((t / p) * PI * 2 + ph);
  const cyc = ((t % 96) + 96) % 96;
  return Object.freeze({
    wing: -0.18 + s(48, 1.1) * 0.14,
    belly: 1 + s(72) * 0.04,
    tail: 0.3 + s(64, 2) * 0.7,
    headX: Math.sin(t * 0.021) * 1.2,
    blink: cyc >= 45 && cyc < 53 ? Math.sin(((cyc - 45) / 8) * PI) : 0,
    smoke: cyc < 18 ? cyc / 18 : 0,
  });
}
export const DRAGON_POSE_F = Object.freeze({ restEnter: 36, taunt: 72 });
export function dragonPoseEnvelope(kind, k) {
  const kk = clamp(Number(k) || 0, 0, 1), e = ease(kk);
  if (kind === "taunt") { const q = Math.sin(kk * PI);
    return Object.freeze({ lean: -0.14 * q, headRot: -0.38 * q, jaw: 0.45 * q,
      wRot: 0.10 * q, wOpen: 0.35 * q, armF: 1.1 * q, tail: 0.8 * q, bob: -2.5 * q }); }
  return Object.freeze({ lean: 0.10 * e, headRot: 0.22 * e, jaw: 0, wRot: -0.42 * e,
    wOpen: -0.38 * e, armF: -0.2 * e, tail: -0.5 * e, bob: 3.2 * e });
}

function chain(x, y, len, a0, wave, n) {
const pts = [];
let a = a0, px = x, py = y;
for (let i = 0; i <= n; i++) {
  pts.push([px, py, a]);
  a += wave(i / n) / n;
  px += Math.cos(a) * (len / n);
  py += Math.sin(a) * (len / n);
}
return pts;
}

function strokeChain(ctx, R, pts, w0, w1, color) {
const n = pts.length - 1;
for (let pass = 0; pass < 3; pass++) {
  for (let i = 0; i < n; i++) {
    const w = w0 + (w1 - w0) * (i / n);
    ctx.beginPath();
    ctx.moveTo(pts[i][0], pts[i][1]);
    ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
    ctx.lineCap = "round";
    ctx.lineWidth = pass === 2 ? w : w + R.LINE * 2 + (pass === 0 ? 3.6 : 0);
    ctx.strokeStyle = pass === 2 ? color : pass === 1 ? R.INK : DRAGON_HALO;
    ctx.stroke();
  }
}
}

/** Llama en forma de gota; la punta apunta en la dirección ang. */
function flame(ctx, R, x, y, s, ang, t, seed, opt = {}) {
const L = s * (2.1 + Math.sin(t * 0.45 + seed * 1.7) * 0.45);
ctx.save();
ctx.translate(x, y);
ctx.rotate(ang + Math.sin(t * 0.3 + seed) * 0.12);
const shape = (k) => {
  ctx.beginPath();
  ctx.moveTo(L * k, 0);
  ctx.quadraticCurveTo(s * 0.7 * k, -s * 1.15 * k, 0, -s * k);
  ctx.arc(0, 0, s * k, -PI / 2, PI / 2, true);
  ctx.quadraticCurveTo(s * 0.7 * k, s * 1.15 * k, L * k, 0);
  ctx.closePath();
};
shape(1);
ctx.fillStyle = opt.outer || "#ff6a1a";
ctx.fill();
if (opt.line !== false) { ctx.lineWidth = R.LINE * 0.6; ctx.strokeStyle = opt.ink || "#8a1e12"; ctx.stroke(); }
ctx.translate(-s * 0.15, 0);
shape(0.66);
ctx.fillStyle = opt.mid || "#ffc234";
ctx.fill();
shape(0.33);
ctx.fillStyle = opt.core || "#fff6c8";
ctx.fill();
ctx.restore();
}

/** Ala de membrana. rot 0 = ala hacia arriba; + hacia delante, - hacia atrás. */
function wing(ctx, R, x, y, L, rot, open, c, final, t, far) {
ctx.save();
ctx.translate(x, y);
ctx.rotate(rot);
const W = [-0.1 * L, -0.48 * L];
const spread = 0.3 + 0.62 * open;
const lens = [0.62, 0.55, 0.42];
const a0 = -PI / 2 + 0.15;
const tips = [];
for (let i = 0; i < 3; i++) {
  const a = a0 - i * spread;
  tips.push([W[0] + Math.cos(a) * L * lens[i], W[1] + Math.sin(a) * L * lens[i], a]);
}
const P = [-0.1 * L - 0.12 * L * open, 0.08 * L];
const scal = (a, b) => {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  ctx.quadraticCurveTo(mx + (W[0] - mx) * 0.22, my + (W[1] - my) * 0.22, b[0], b[1]);
};
// The membrane path is traced twice: the glow lobes replace the current path,
// so the scalloped outline must be rebuilt before it is stroked.
const membrane = () => {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(W[0], W[1]);
  ctx.lineTo(tips[0][0], tips[0][1]);
  for (let i = 1; i < 3; i++) scal(tips[i - 1], tips[i]);
  scal(tips[2], P);
  ctx.closePath();
};
membrane();
// Flat membrane + inner glow lobe (no per-frame gradient)
const m0 = far ? R.darken(c.mem, 0.22) : c.mem;
ctx.fillStyle = m0;
ctx.fill();
ctx.save();
ctx.clip();
// Ember light seen through the membrane: two flat lobes, no gradient.
ctx.fillStyle = R.alpha(c.glow, final ? 0.55 : far ? 0.16 : 0.3);
ctx.beginPath(); ctx.ellipse(W[0] * 0.6, W[1] * 0.75, L * 0.42, L * 0.3, rot || 0, 0, PI * 2); ctx.fill();
ctx.fillStyle = R.alpha(c.glow, final ? 0.4 : far ? 0.1 : 0.2);
ctx.beginPath(); ctx.ellipse(tips[1][0] * 0.7, tips[1][1] * 0.7, L * 0.2, L * 0.13, rot || 0, 0, PI * 2); ctx.fill();
// Overlapping membrane panels give the wing a leather surface under the bones.
for(let i=1;i<3;i++){
  const [ax,ay]=tips[i-1],[bx,by]=tips[i];
  ctx.fillStyle=R.alpha(R.darken(m0,.36),far?.34:.24);
  ctx.beginPath();ctx.moveTo(W[0],W[1]);ctx.lineTo(ax,ay);
  ctx.quadraticCurveTo((ax+bx)*.48,(ay+by)*.47,bx,by);
  ctx.quadraticCurveTo((W[0]+bx)*.53,(W[1]+by)*.44,W[0],W[1]);ctx.fill();
  ctx.strokeStyle=R.alpha(c.glow,far?.26:.46);ctx.lineWidth=Math.max(.65,L*.009);
  ctx.beginPath();ctx.moveTo(ax*.95,ay*.95);
  ctx.quadraticCurveTo((ax+bx)*.41,(ay+by)*.43,bx*.93,by*.94);ctx.stroke();
}
// Internal glowing heat veins (venas ígneas alares)
if (L > 36) {
  ctx.strokeStyle = R.alpha(c.glow, final ? 0.5 : far ? 0.18 : 0.36);
  ctx.lineWidth = Math.max(1, L * 0.022);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const tp = tips[i];
    const mx = (W[0] + tp[0]) * 0.5, my = (W[1] + tp[1]) * 0.5;
    ctx.moveTo(W[0] * 0.88, W[1] * 0.88);
    ctx.quadraticCurveTo(mx - (W[1] - tp[1]) * 0.12, my + (W[0] - tp[0]) * 0.12, tp[0] * 0.88, tp[1] * 0.88);
    if (i > 0) {
      const prev = tips[i - 1];
      ctx.moveTo(mx, my);
      ctx.lineTo((prev[0] + W[0]) * 0.5, (prev[1] + W[1]) * 0.5);
    }
  }
  ctx.stroke();
}
ctx.restore();
membrane();
ctx.lineJoin = "round";
ctx.lineWidth = R.LINE + (far ? 2.4 : 3.6);
ctx.strokeStyle = final ? "#fff3d0" : DRAGON_HALO;
ctx.stroke();
membrane();
ctx.lineWidth = R.LINE;
ctx.strokeStyle = final ? "#8a3a10" : R.INK;
ctx.stroke();
const bone = far ? R.darken(c.bone, 0.22) : c.bone;
const bw = Math.max(2.2, L * (final ? 0.045 : 0.07));
ctx.lineCap = "round";
for (let pass = 0; pass < 3; pass++) {
  ctx.strokeStyle = pass === 2 ? bone : pass === 1 ? R.INK : DRAGON_HALO;
  ctx.lineWidth = pass === 2 ? bw : bw + R.LINE * 1.6 + (pass === 0 ? 3.6 : 0);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(W[0], W[1]); ctx.lineTo(tips[0][0], tips[0][1]);
  ctx.stroke();
}
ctx.strokeStyle = R.darken(far ? R.darken(c.mem, 0.22) : c.mem, 0.28);
ctx.lineWidth = bw * 0.45;
ctx.beginPath();
for (let i = 1; i < 3; i++) { ctx.moveTo(W[0], W[1]); ctx.lineTo(lerp(W[0], tips[i][0], 0.92), lerp(W[1], tips[i][1], 0.92)); }
ctx.stroke();
const cs = Math.max(3, L * 0.08);
// Knuckle talon (esperón de nudillo alar)
R.poly(ctx, [[W[0] - cs * 0.4, W[1]], [W[0] + cs * 0.7, W[1] - cs * 1.4], [W[0] + cs * 0.5, W[1] + cs * 0.3]], c.horn, { lw: 1.6, halo: DRAGON_HALO });
// Leading wing-tip talon (garra del ápice alar)
if (L > 42) {
  const tcs = cs * 0.7;
  const t0 = tips[0], ta = t0[2];
  R.poly(ctx, [
    [t0[0], t0[1]],
    [t0[0] + Math.cos(ta + 0.35) * tcs * 1.5, t0[1] + Math.sin(ta + 0.35) * tcs * 1.5],
    [t0[0] + Math.cos(ta - 0.45) * tcs * 0.75, t0[1] + Math.sin(ta - 0.45) * tcs * 0.75]
  ], c.horn, { lw: 1.4, halo: DRAGON_HALO });
}
if (final) {
  for (let i = 0; i < 3; i++) flame(ctx, R, tips[i][0], tips[i][1], 3.4 + (i === 0 ? 1.2 : 0), tips[i][2], t, i + (far ? 5 : 0));
  for (let i = 1; i < 3; i++) {
    const a = tips[i - 1], b = tips[i];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    flame(ctx, R, mx + (W[0] - mx) * 0.3, my + (W[1] - my) * 0.3, 2.6, (a[2] + b[2]) / 2, t, i * 3 + (far ? 2 : 0), { line: false });
  }
  ctx.save();
  ctx.shadowColor = "#ffb030";
  ctx.shadowBlur = 8;
  R.sparkle(ctx, tips[0][0], tips[0][1], 3, "#fffbe0");
  ctx.restore();
} else if (L > 44) {
  const fsp = Math.sin(t * 0.12) * 0.3 + 1.1;
  R.shine(ctx, W[0] + 1, W[1] - 2, cs * 0.55 * fsp, cs * 0.4 * fsp, 0.75);
}
ctx.restore();
}

function foot(ctx, R, x, y, w, col, claw) {
R.ellipse(ctx, x + w * 0.3, y + w * 0.05, w * 0.78, w * 0.5, col, { halo: DRAGON_HALO });
ctx.fillStyle = claw;
ctx.strokeStyle = R.INK;
ctx.lineWidth = 1.3;
for (let i = 0; i < 2; i++) {
  const cx = x + w * (0.72 + i * 0.3), cy = y + w * (0.3 - i * 0.12);
  ctx.beginPath();
  ctx.moveTo(cx - 2, cy - 2); ctx.lineTo(cx + 3.2, cy + 0.5); ctx.lineTo(cx - 1.5, cy + 2);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
}

function arm(ctx, R, x, y, len, ang, w, col, claw) {
const e = R.swingLimb(ctx, x, y, len, ang, 2, w, col, { hand: w * 0.72, halo: DRAGON_HALO });
const a = ang + 0.15;
ctx.fillStyle = claw; ctx.strokeStyle = R.INK; ctx.lineWidth = 1.1;
for (let i = -1; i <= 1; i += 2) {
  const aa = a + i * 0.45;
  const cx = e[0] + Math.sin(aa) * w * 0.7, cy = e[1] + Math.cos(aa) * w * 0.7;
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(aa) * 1.4, cy + Math.sin(aa) * 1.4);
  ctx.lineTo(cx + Math.sin(aa) * 3, cy + Math.cos(aa) * 3);
  ctx.lineTo(cx + Math.cos(aa) * 1.4, cy - Math.sin(aa) * 1.4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
}
}

function puff(ctx, R, x, y, r, a) {
if (a <= 0.02) return;
ctx.save();
ctx.globalAlpha *= a;
R.ellipse(ctx, x, y, r, r * 0.9, "#ece6f0", { lw: 1.4, ink: "#8a7f96" });
ctx.restore();
}

// Real connected chest/neck/shoulder movement for all five Dragon forms.
// Animated ONLY on the introduction dummy, never gameplay or combat.
// Scaling is anchored at the hip; feet remain planted outside upper().
export function dragonWelcomeAnatomy(pose={},form=0){
 const neutral=Object.freeze({active:false,bodyX:1,bodyY:1,bob:0,head:0,
  neck:0,lean:0,armFront:0,armBack:0,wingFront:0,wingBack:0,tail:0,jaw:0});
 const w=pose.dragonWelcome;
 if(!w||w.reduced||pose.reduceMotion||(pose.state||"idle")!=="idle")return neutral;
 const safe=v=>Number.isFinite(v)?clamp(v,0,1):0;
 const f=Number.isFinite(form)?clamp(Math.round(form),0,4):0;
 const breath=(safe(w.breath)-.5)*2;
 const chase=safe(w.chase),ghost=safe(w.ghost),dino=safe(w.dino);
 // A baby breathes from the round abdomen; the grown dragon expands from
 // its sternum. Wings counterbalance, rather than becoming detached props.
 const diaphragm=[.064,.055,.050,.042,.038][f];
 const shoulder=[.026,.032,.038,.046,.050][f];
 return Object.freeze({
  active:true,
  bodyX:1+breath*diaphragm,
  bodyY:1-breath*diaphragm*.64,
  bob:-breath*(f===0?1.15:1.55)-chase*.65+ghost*1.0+dino*2.2,
  head:breath*.035-chase*.15+ghost*.18+dino*.24,
  neck:breath*.65+chase*1.5-ghost*2.0+dino*1.0,
  lean:breath*.025+chase*.055-ghost*.11+dino*.09,
  armFront:breath*.07+chase*.14+ghost*.35+dino*.38,
  armBack:-breath*.055+chase*.11+ghost*.19-dino*.12,
  wingFront:breath*shoulder+chase*.08-ghost*.17+dino*.25,
  wingBack:-breath*shoulder+chase*.05+ghost*.20+dino*.18,
  tail:breath*.22+chase*.40-ghost*.27+dino*.44,
  jaw:chase*.25+ghost*.35+dino*.28
 });
}

function drawBase(ctx, pose, R) {
const f = pose.form, c = PAL[f], P = F[f], rm = !!pose.reduceMotion, t = rm ? 40 : pose.t, st = pose.state;
const r = P.r, bw = P.bw, bh = P.bh;
const final = f === 4;
const dark = R.darken(c.body, 0.2);
const fl = !rm && pose.flourish > 0 ? pose.flourish : 0;
const flN = (pose.flourishN || 0) % 4;
const flE = fl > 0 ? Math.sin(fl * PI) : 0;
const flying = st === "glide" || pose.move === "fly" || pose.move === "float";

// Dino & Dragón: proud, upright S-posture. The neck sways like a periscope
// and the wings breathe half-raised above the shoulders.
let bob = rm ? 0 : pose.breath * 1.1, lean = f === 0 ? 0.04 : -0.03, headRot = Math.sin(t * 0.025) * 0.05 - (f >= 1 ? 0.06 : 0), hdx = rm ? 0 : Math.sin(t * 0.021) * (f >= 1 ? 1.6 : 0), hdy = 0;
let legF = 0, legB = 0, lenF = 1, lenB = 1;
let armF = 0.35 + (rm ? 0 : pose.breath * 0.05), armB = -0.15;
let wRot = f === 0 ? -0.18 + Math.sin(t * (PI * 2 / 48) + 1.1) * 0.14
                    : -0.5 + Math.sin(t * 0.05) * 0.12, wOpen = f === 0 ? 0.85 : 0.66, wRotFar = null;
let babyBlink = 0, babySmoke = null, bellyK = 1;
let jaw = 0, eyeMood = "normal", brow = 0;
let tailWave = Math.sin(t * 0.06) * 0.5 + (rm ? 0 : pose.sway * 1.4);
let smoke = st === "idle" && fl === 0, breath = 0, breathUp = 0, slash = 0, gust = 0, roar = 0, rings = 0;
let hurtEyes = false;
if (f === 0 && st === "idle" && fl === 0) {
  const idle = dragonBabyIdle(t, !!pose.reduceMotion);
  wRot = idle.wing; hdx = idle.headX; tailWave += idle.tail * 0.35;
  babyBlink = idle.blink; babySmoke = pose.reduceMotion ? 0 : idle.smoke; bellyK = idle.belly;
}

if (st === "run") {
  const ph = pose.phase, s = Math.sin(ph), cph = Math.cos(ph);
  const a = 0.8 * s;
  legF = a; legB = -a;
  lenF = 1 - Math.max(0, cph) * 0.3;
  lenB = 1 - Math.max(0, -cph) * 0.3;
  bob = P.legL * (1 - Math.cos(a)) * 0.9 - 2.2 * Math.abs(cph);
  lean = 0.2 + (f >= 2 ? 0.12 : 0);
  armF = 0.5 - s * 0.7; armB = 0.2 + s * 0.7;
  // Juveniles trot; from Dragón Alado on the wings row the air in a skim.
  if (f >= 2) { bob *= 0.55; wRot = -0.75 + Math.sin(ph) * 0.42; wOpen = 0.78; }
  else { wRot = -0.55 + Math.sin(ph * 2) * 0.1; wOpen = 0.45; }
  headRot = 0.05 + Math.sin(ph * 2) * 0.03;
  tailWave = Math.sin(ph) * 0.5 + pose.sway * 1.6;
} else if (st === "jump") {
  legF = 0.9; lenF = 0.72; legB = 0.25; lenB = 0.85;
  armF = 1.8; armB = 1.5;
  wRot = Math.sin(t * (f>=2?.13:.22)) * 0.75 - 0.15; wOpen = 1;
  lean = -0.04; headRot = -0.12; jaw = 0.25;
  tailWave = 1.2 + pose.bounce;
} else if (st === "fall") {
  legF = 0.35; legB = -0.3;
  armF = 2.2; armB = -2.4;
  wRot = -0.25 + Math.sin(t * .10) * 0.3; wOpen = 1;
  headRot = 0.1; jaw = 0.3;
  tailWave = -0.6 + pose.bounce;
} else if (st === "attack") {
  const a = pose.atk, w = ease(seg(a, 0, 0.3)), h = ease(seg(a, 0.3, 0.5)), rc = ease(seg(a, 0.55, 1));
  armF = lerp(lerp(0.35, 2.9, w), 0.5, h); armF = lerp(armF, 0.35, rc);
  armB = lerp(-0.15, -1.1, w) * (1 - rc);
  lean = lerp(lerp(0.04, -0.14, w), 0.3, h); lean = lerp(lean, 0.04, rc);
  legF = 0.35 * h * (1 - rc); legB = -0.3 * h * (1 - rc);
  tailWave = lerp(-1.5 * w, 2.2, h) * (1 - rc);
  eyeMood = "angry"; jaw = 0.35 * h * (1 - rc) + 0.1;
  wRot = -0.4 * h; wOpen = 0.8;
  slash = h > 0 ? (1 - rc) * h : 0;
} else if (st === "cast") {
  const k = pose.cast, slot = pose.castSlot;
  if (slot === 0) {
    const inh = ease(seg(k, 0, 0.22)), out = ease(seg(k, 0.22, 0.34)), end = seg(k, 0.85, 1);
    lean = lerp(-0.12 * inh, 0.2, out);
    headRot = lerp(-0.3 * inh, 0.12, out); hdx = lerp(-3 * inh, 6, out);
    jaw = 0.8 * out * (1 - end);
    breath = out * (1 - end) + (k > 0.3 && k < 0.85 ? 0 : 0);
    armF = lerp(0.6, 0.2, out); armB = -0.4;
    eyeMood = out > 0.1 ? "angry" : "normal";
    wRot = -0.5; wOpen = 0.7;
    legF = 0.3 * out; legB = -0.35 * out;
  } else if (slot === 1) {
    const up = ease(seg(k, 0, 0.3)), fw = ease(seg(k, 0.3, 0.48)), rc = seg(k, 0.8, 1);
    wRot = lerp(lerp(-0.1, -1.0, up), 1.05, fw); wRot = lerp(wRot, -0.1, rc);
    wOpen = 1;
    lean = lerp(-0.1 * up, 0.18, fw) * (1 - rc);
    gust = fw * (1 - rc);
    armF = 1.2; armB = 0.8; eyeMood = "angry"; jaw = 0.3 * fw;
    legF = 0.3 * fw; legB = -0.4 * fw;
  } else {
    const up = ease(seg(k, 0, 0.35)), rc = seg(k, 0.85, 1);
    const e = up * (1 - rc);
    lean = -0.32 * e; headRot = -0.75 * e; hdx = -2 * e;
    jaw = 0.85 * e; roar = e;
    armF = lerp(0.35, 2.5, e); armB = lerp(-0.15, 2.1, e);
    wRot = lerp(-0.1, 0.1, e) + Math.sin(t * 0.4) * 0.12 * e; wOpen = lerp(0.6, 1, e);
    legF = 0.25 * e; legB = -0.2 * e;
    eyeMood = e > 0.3 ? "angry" : "normal";
    tailWave = 1.5 * e + Math.sin(t * 0.3) * 0.3;
  }
} else if (st === "hurt") {
  lean = -.28*(pose.hurt||.5); headRot = -.35*(pose.hurt||.5); hdx = -3*(pose.hurt||.5);
  armF = 2.3; armB = -2.2; legF = 0.5; legB = -0.1;
  wRot = -.7-.3*(pose.hurt||.5); wOpen = .75-.5*(pose.hurt||.5); jaw = 0.35; hurtEyes = true;
  tailWave = -1.2;
} else if (st === "wall") {
  lean = 0.12; headRot = -0.2;
  armF = 2.35; armB = 2.0; legF = 0.95; lenF = 0.8; legB = 0.5; lenB = 0.85;
  wRot = -0.45; wOpen = 0.3; tailWave = -1.4 + Math.sin(t * 0.08) * 0.2;
} else if (st === "dead") {
  armF = 1.9; armB = 1.5; legF = 2.3; legB = 2.0; lenF = 0.85; lenB = 0.85; wRot = -1.5; wOpen = 0; jaw = 0.25; tailWave = -2.2;
  eyeMood = "closed"; smoke = false;
} else if (st === "victory") {
  const hop = Math.abs(Math.sin(t * 0.13));
  bob = -hop * 4;
  lean = -0.12; headRot = -0.62; jaw = 0.9;
  armF = 2.7 + Math.sin(t * 0.25) * 0.15; armB = 2.4;
  wRot = 0.05 + Math.sin(t * 0.18) * 0.18; wOpen = 1; wRotFar = 0.35 + Math.sin(t * 0.18) * 0.18;
  legF = 0.25 * hop; legB = -0.25 * hop;
  breathUp = 1; eyeMood = "happy";
  tailWave = 1.4 + Math.sin(t * 0.2) * 0.5;
} else if (st === "rest" || st === "taunt") {
  const env = dragonPoseEnvelope(st, pose.poseK ?? 1);
  bob += env.bob; lean += env.lean; headRot += env.headRot; jaw = env.jaw;
  wRot += env.wRot; wOpen = clamp(wOpen + env.wOpen, 0.18, 1);
  armF += env.armF; tailWave += env.tail;
  eyeMood = st === "rest" ? "closed" : "angry"; smoke = st === "taunt";
} else if (flying) {
  const climb = clamp(-(Number(pose.vy) || 0), -1, 1);
  lean = 0.34 - climb * .09; headRot = -0.1 - climb * .06;
  legF = -0.55; legB = -0.85;
  armF = 0.9; armB = 0.6;
  if (st === "glide" && !final) { wRot = -0.7 + Math.sin(t * 0.05) * 0.03 - climb * .13; wRotFar = -0.35 - climb * .1; }
  else { wRot = Math.sin(t * 0.3) * 0.6 - 0.4 - climb * .12; }
  wOpen = 1; eyeMood = "happy";
  tailWave = -0.3 + Math.sin(t * 0.07) * 0.3;
}

// Dino & Dragón · hover. Mature dragons never stomp: the body floats a few
// units above its own shadow, lifted by slow wingbeats, the feet dangling.
// Drawing only; the hitbox and the grounded flag stay exactly as physics says.
const hoverStates = st === "idle" || st === "victory" || st === "cast" || st === "attack";
let hover = 0;
if (P.hover > 0 && hoverStates && !pose.reduceMotion) {
  const flap = Math.sin(t * 0.085);
  hover = P.hover * (0.8 + 0.2 * flap);
  bob -= hover;
  wRot += flap * 0.26; wOpen = clamp(wOpen + 0.12 + flap * 0.06, 0.18, 1);
  legF += 0.28 + flap * 0.05; legB -= 0.18 - flap * 0.04; lenB *= 0.92;
} else if (P.hover > 0 && hoverStates) {
  hover = P.hover * 0.8; bob -= hover; legF += 0.28; legB -= 0.18;
}

if (fl > 0) {
  if (flN === 0) { // anillos de humo
    headRot = -0.25 * flE; jaw = 0.3 * flE; rings = fl;
  } else if (flN === 1) { // estira las alas
    wRot = lerp(wRot, 0.02, flE); wRotFar = 0.3 * flE; wOpen = lerp(0.62, 1, flE);
    lean = -0.15 * flE; headRot = -0.35 * flE; jaw = 0.55 * flE;
    armF = lerp(armF, 2.6, flE); armB = lerp(armB, 2.3, flE);
    eyeMood = flE > 0.4 ? "closed" : "normal";
  } else if (flN === 2) { // se rasca con la pata trasera
    lean = -0.3 * flE; bob += 4 * flE;
    legF = lerp(0, -2.75 + Math.sin(t * 1.1) * 0.22 * flE, flE); lenF = 1 + 0.9 * flE; armF = 0.9; armB = 0.5;
    headRot = -0.3 * flE; eyeMood = flE > 0.3 ? "happy" : "normal";
    wRot = -0.2; tailWave = Math.sin(t * 0.4) * 0.6;
  } else { // cuarta microescena: estornuda, persigue una brasa y finge dominarla
    const start = ease(seg(fl, .12, .44)), recover = ease(seg(fl, .60, .9));
    bob -= 2.5 * flE;
    lean = -.12 * flE; headRot = -.25 * flE + .16 * start * (1 - recover);
    jaw = (.2 + .34 * start) * flE;
    armF = lerp(armF, 1.7, flE); armB = lerp(armB, 1.1, flE);
    wRot = lerp(wRot, -.18, flE); wOpen = lerp(wOpen, .92, flE);
    eyeMood = recover > .5 ? "happy" : start > .45 ? "closed" : "normal";
    tailWave = .3 + Math.sin(t * .22) * .42 * flE;
    smoke = false;
  }
}

// V316: secondary anatomy follows the existing rig, never the combat hitbox.
const acting = dragonBodyLanguage(pose);
if (acting) {
  bob += acting.bob;
  lean += acting.lean;
  headRot += acting.head;
  legF += acting.legF;
  legB += acting.legB;
  armF += acting.armF;
  armB += acting.armB;
  const farAngle = wRotFar === null ? wRot + 0.3 : wRotFar;
  wRot += acting.wing;
  wRotFar = farAngle + acting.wingFar;
  wOpen = clamp(wOpen + acting.spread, 0.18, 1);
  tailWave += acting.tail;
}

// Intro-only performance: the same connected head/arms/wings/tail are directed
// as a living character, rather than replacing the baby with a new drawing.
// Values are stage optics only: no combat state, hitboxes, U or timers change.
const welcome=pose.dragonWelcome;
if(welcome && st!=="dead" && st!=="hurt"){
  const unit=v=>Number.isFinite(v)?clamp(v,0,1):0;
  const signed=v=>Number.isFinite(v)?clamp(v,-1,1):0;
  const inhale=unit(welcome.inhale),sneeze=unit(welcome.sneeze);
  const recoil=unit(welcome.recoil),proud=unit(welcome.proud);
  const wingLife=unit(welcome.wing),tailLife=signed(welcome.tail);
  // Weight gathers in the belly first, then shoulders release into the sneeze.
  bob+=inhale*1.6-sneeze*3.1+recoil*2.0-proud*1.3;
  lean+=inhale*(-.10)+sneeze*.18-recoil*.13-proud*.09;
  headRot+=inhale*(-.27)+sneeze*.32-recoil*(-.18)-proud*.31;
  hdx+=inhale*(-2.8)+sneeze*5.0+proud*1.7;
  hdy+=inhale*1.3-sneeze*2.2;
  armF+=inhale*.38+sneeze*1.10+recoil*(-.22)+proud*1.02;
  armB+=inhale*.18+sneeze*.70+proud*.75;
  legF+=recoil*.17-proud*.15;
  legB-=recoil*.22;
  const far=wRotFar===null?wRot+.3:wRotFar;
  wRot+=wingLife*(-.38)+inhale*(-.35)+sneeze*.22+proud*.21;
  wRotFar=far-wingLife*.24-inhale*.24+sneeze*.19+proud*.29;
  wOpen=clamp(wOpen+.13+wingLife*.19+inhale*.13+proud*.09,.18,1);
  tailWave+=tailLife*.95+recoil*.55-proud*.27;
  jaw=clamp(jaw+inhale*.12+sneeze*.66+recoil*.18+proud*.40,0,1);
  if(sneeze>.35)eyeMood="closed";
  else if(proud>.24)eyeMood="happy";
  else if(inhale>.4)eyeMood="normal";
  smoke=smoke && sneeze<.08;
}

// Continuous acting between the named beats: diaphragm changes upper
// geometry every frame; reaction to siblings moves REAL head, rooted shoulder
// joints, membrane wings, arms and tail, with no combat animation state.
const life=dragonWelcomeAnatomy(pose,f);
if(life.active){
 bob+=life.bob; lean+=life.lean; headRot+=life.head;
 hdx+=life.neck; armF+=life.armFront;armB+=life.armBack;
 const far=wRotFar===null?wRot+.3:wRotFar;
 wRot+=life.wingFront;wRotFar=far+life.wingBack;
 tailWave+=life.tail;jaw=clamp(jaw+life.jaw,0,1);
 if((welcome?.ghost||0)>.54)eyeMood="closed";
 else if((welcome?.chase||0)>.6)eyeMood="happy";
 else if((welcome?.dino||0)>.55)eyeMood="normal";
}
const hipY = -(P.legL + P.legW * 0.55) + bob;

ctx.save();
if (st === "dead") { ctx.translate(40, -bw - 3); ctx.rotate(-PI / 2); }

const upper = () => { ctx.translate(0, hipY); ctx.rotate(lean); if(life.active)ctx.scale(life.bodyX,life.bodyY); };
const neckX = bw * 0.28 + P.neck * 0.62 + hdx, neckY = -bh - r * 0.5 - P.neck + hdy + (f >= 1 ? r * 0.25 : 0);
const shX = bw * 0.38, shY = -bh * 0.74;
const wingX = -bw * 0.55, wingY = -bh * 0.8;

if (st !== "dead") { ctx.save(); upper();
// V371: en Dragón Celestial el ala lejana se pliega hacia atrás para que sus varillas
// no asomen detrás de la cabeza (reposo y ataque); el vuelo conserva su envergadura.
const farTuck = final && !flying ? -0.42 : 0, farLen = final && !flying ? 0.8 : 0.9;
wing(ctx, R, wingX + 7 + (farTuck ? -3 : 0), wingY - 3, P.wing * farLen, (wRotFar !== null ? wRotFar : wRot + (f === 0 ? 0.42 : 0.3)) + farTuck, wOpen, c, final, t, true);
ctx.restore(); }

ctx.save(); upper();
// Dino & Dragón · whip tail: a travelling S-wave (serpentine), never Dino's
// heavy, ground-dragging counterweight. Reduced motion freezes the wave.
const serp = pose.reduceMotion ? 0 : f === 0 ? 0.55 : 1.25;
const tpts = chain(-bw * 0.7, -4, P.tail, PI * 0.86, (k) => tailWave * (0.3 + k) + k * 6.5 - 1.6 + Math.sin(t * 0.09 + k * 3) * 0.3 + Math.sin(k * 5.2 - t * 0.075) * serp * k, f === 0 ? 9 : 12);
strokeChain(ctx, R, tpts, P.legW * 0.95, 3.5, c.body);
if (f >= 3) {
  for (let i = 2; i < tpts.length - 1; i += 2) {
    const p = tpts[i], a = p[2] + PI / 2, len = 5 + (1 - i / tpts.length) * 6;
    R.poly(ctx, [[p[0] + Math.cos(a + 0.5) * 2, p[1] + Math.sin(a + 0.5) * 2], [p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len], [p[0] + Math.cos(a - 0.9) * 3, p[1] + Math.sin(a - 0.9) * 3]], c.spine, { lw: 1.6, halo: DRAGON_HALO });
  }
} else if (f >= 1) {
  for (let i = 3; i < tpts.length - 1; i += 3) {
    const p = tpts[i], a = p[2] + PI / 2;
    R.poly(ctx, [[p[0] + Math.cos(a + 0.6) * 1.5, p[1] + Math.sin(a + 0.6) * 1.5], [p[0] + Math.cos(a) * 4.5, p[1] + Math.sin(a) * 4.5], [p[0] + Math.cos(a - 0.8) * 2, p[1] + Math.sin(a - 0.8) * 2]], c.spine, { lw: 1.4, halo: DRAGON_HALO });
  }
}
const tip = tpts[tpts.length - 1];
flame(ctx, R, tip[0], tip[1], 3 + f * 0.7, tip[2], t, 3, final ? { outer: "#ff8a1a", mid: "#ffe45a" } : {});
if (f >= 2) {
  // Flamas laterales danzantes en la cola látigo
  const angT = tip[2];
  const sideWob = Math.sin(t * 0.2 + 2) * 1.5;
  flame(ctx, R, tip[0] - Math.cos(angT) * 4 + Math.sin(angT) * 5, tip[1] - Math.sin(angT) * 4 - Math.cos(angT) * 5, 2.2 + f * 0.4, angT - 0.35 + sideWob * 0.05, t, 5, { line: false, outer: final ? "#ffba34" : "#ff6a1a", mid: final ? "#fffbe0" : "#ffd450" });
  flame(ctx, R, tip[0] - Math.cos(angT) * 4 - Math.sin(angT) * 5, tip[1] - Math.sin(angT) * 4 + Math.cos(angT) * 5, 2.2 + f * 0.4, angT + 0.35 - sideWob * 0.05, t, 7, { line: false, outer: final ? "#ffba34" : "#ff6a1a", mid: final ? "#fffbe0" : "#ffd450" });
}
ctx.restore();

const legCol = dark;
const lb = R.swingLimb(ctx, -4, hipY, P.legL * lenB, legB, 3, P.legW, legCol, { hand: false, halo: DRAGON_HALO });
foot(ctx, R, lb[0], lb[1], P.legW * 0.95, legCol, c.belly);

ctx.save(); upper();
arm(ctx, R, shX - 5, shY - 1, P.armL, armB, P.legW * 0.52, legCol, c.belly);
ctx.restore();

if (st !== "dead") { ctx.save(); upper();
wing(ctx, R, wingX, wingY, P.wing, wRot, wOpen, c, final, t, false);
ctx.restore(); }

ctx.save(); upper();
const body = [[-bw * 0.95, -bh * 0.05], [-bw * 0.85, -bh * 0.6], [-bw * 0.3, -bh * 1.02], [bw * 0.5, -bh * 0.98], [bw * 1.0, -bh * 0.5], [bw * 0.92, -bh * 0.02], [0, bw * 0.28]];
R.blob(ctx, body, c.body, { halo: DRAGON_HALO });
const bel = [[bw * 0.02, -bh * 0.90], [bw * 0.72, -bh * 0.86], [bw * 1.02, -bh * 0.44], [bw * 0.80, -bh * 0.02], [bw * 0.06, bw * 0.14], [-bw * 0.24, -bh * 0.44]]
  .map(([x, y]) => [bw * 0.35 + (x - bw * 0.35) * bellyK, y]);
R.blob(ctx, bel, c.belly, { lw: 1.6 });
if (f === 0) { ctx.fillStyle = R.alpha(c.glow, 0.16); ctx.beginPath();
  ctx.ellipse(bw * 0.45, -bh * 0.45, bw * 0.42, bh * 0.26, 0, 0, PI * 2); ctx.fill(); }
ctx.save();
R.blob(ctx, bel, null, { line: false, shade: false });
ctx.clip();
ctx.strokeStyle = R.darken(c.belly, 0.22); ctx.lineWidth = 1.7;
for (let i = 1; i <= 4; i++) {
  const y = -bh * (0.02 + i * 0.19);
  ctx.beginPath(); ctx.moveTo(-bw * 0.3, y - 2); ctx.quadraticCurveTo(bw * 0.4, y + 3, bw * 1.1, y - 2); ctx.stroke();
}
ctx.restore();
if (f >= 2) {
  const n = 3;
  for (let i = 0; i < n; i++) {
    const k = i / n;
    const bx = lerp(-bw * 0.9, -bw * 0.45, k), by = lerp(-bh * 0.3, -bh * 0.92, k);
    R.poly(ctx, [[bx + 2, by + 2], [bx - 6 - f, by - 3], [bx + 1, by - 5]], c.spine, { lw: 1.6, halo: DRAGON_HALO });
  }
}
if (f === 3) {
  const plate = [[bw * 0.0, -bh * 0.94], [bw * 0.7, -bh * 0.9], [bw * 1.05, -bh * 0.55], [bw * 0.7, -bh * 0.38], [bw * 0.1, -bh * 0.42], [-bw * 0.15, -bh * 0.7]];
  R.blob(ctx, plate, c.gold);
  ctx.strokeStyle = R.darken(c.gold, 0.3); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(bw * 0.05, -bh * 0.52); ctx.quadraticCurveTo(bw * 0.55, -bh * 0.45, bw * 0.95, -bh * 0.6); ctx.stroke();
  R.ellipse(ctx, bw * 0.5, -bh * 0.68, 3.4, 3.8, "#e8263a", { lw: 1.6 });
  R.shine(ctx, bw * 0.45, -bh * 0.72, 1.2, 1.6, 0.9);
  R.shine(ctx, bw * 0.2, -bh * 0.82, 4, 1.6, 0.6);
}
if (final) {
  R.star(ctx, bw * 0.45, -bh * 0.66, 5, "#fff8d0", { lw: 1.6 });
}
R.shine(ctx, -bw * 0.4, -bh * 0.75, bw * 0.22, bh * 0.1, 0.35);
ctx.restore();

const scratch = fl > 0 && flN === 2;
const frontLeg = () => {
  const lf = R.swingLimb(ctx, 5, hipY, P.legL * lenF, legF, scratch ? -4 : 3, P.legW, c.body, { hand: false, halo: DRAGON_HALO });
  foot(ctx, R, lf[0], lf[1], P.legW, c.body, c.belly);
  if (scratch && flE > 0.5) {
    ctx.save();
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.8; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const a = -PI / 2 + (i - 1) * 0.6 + legF * 0.2;
      const d = 9 + ((t * 0.8 + i * 3) % 4);
      ctx.beginPath();
      ctx.moveTo(lf[0] + Math.cos(a) * d, lf[1] + Math.sin(a) * d);
      ctx.lineTo(lf[0] + Math.cos(a) * (d + 4), lf[1] + Math.sin(a) * (d + 4));
      ctx.stroke();
    }
    ctx.restore();
  }
};
if (!scratch) frontLeg();

if (P.neck > 0) { ctx.save(); upper(); drawDragonNeck(ctx, R, P, c, bw, bh, neckX, neckY + (rm ? 0 : pose.bounce * 1.5), r, t, f); ctx.restore(); }

ctx.save(); upper();
ctx.translate(neckX, neckY + (rm ? 0 : pose.bounce * 1.5));
ctx.rotate(headRot);
drawHead(ctx, R, rm ? { ...pose, sway: 0, blink: 0 } : pose, { f, c, P, r, t, final, jaw, eyeMood, brow, hurtEyes, smoke, smokeK: babySmoke, blink: babyBlink, breath, breathUp, roar, rings, fl, dark });
ctx.restore();

if (scratch) frontLeg();

ctx.save(); upper();
arm(ctx, R, shX, shY, P.armL, armF, P.legW * 0.56, c.body, c.belly);
if (f === 3) R.ellipse(ctx, shX - 1, shY - 1, 5.5, 4.6, c.gold, { lw: 2 });
if (slash > 0) {
  ctx.save();
  ctx.globalAlpha *= clamp(slash, 0, 1);
  ctx.strokeStyle = "#ffd36a"; ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = 3.2 - i * 0.7;
    ctx.beginPath();
    ctx.arc(shX, shY, P.armL + 7 + i * 5, -1.0, 0.9);
    ctx.stroke();
  }
  ctx.restore();
}
ctx.restore();

if (gust > 0) {
  ctx.save();
  ctx.globalAlpha *= gust;
  ctx.strokeStyle = "#e8fbff"; ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const gx = bw + 30 + i * 9 + pose.cast * 18;
    ctx.lineWidth = 3.2 - i * 0.6;
    ctx.beginPath(); ctx.arc(gx - 16, -bh - 10, 18 + i * 4, -0.8, 0.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(gx - 10, -bh - 34 + i * 18); ctx.lineTo(gx + 8, -bh - 34 + i * 18); ctx.stroke();
  }
  ctx.restore();
}

ctx.restore();
}

// Dino & Dragón · the long S-neck is the single strongest silhouette cue that
// separates Dragón from Dino's neckless, head-first T-rex body.
function drawDragonNeck(ctx, R, P, c, bw, bh, hx, hy, r, t, f) {
const x0 = bw * 0.32, y0 = -bh * 0.8;
const x1 = hx - r * 0.35, y1 = hy + r * 0.42;
const sway = Math.sin(t * 0.03) * 1.2;
const c1x = x0 + (x1 - x0) * 0.1 - 3 + sway, c1y = y0 + (y1 - y0) * 0.45;
const c2x = x0 + (x1 - x0) * 0.35 + 4, c2y = y1 + (y0 - y1) * 0.18;
const pts = [];
for (let i = 0; i <= 8; i++) {
  const k = i / 8, u = 1 - k;
  pts.push([u * u * u * x0 + 3 * u * u * k * c1x + 3 * u * k * k * c2x + k * k * k * x1,
    u * u * u * y0 + 3 * u * u * k * c1y + 3 * u * k * k * c2y + k * k * k * y1, 0]);
}
for (let i = 0; i < pts.length - 1; i++) pts[i][2] = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]);
pts[pts.length - 1][2] = pts[pts.length - 2][2];
const w0 = bw * 0.95, w1 = r * 0.78;
strokeChain(ctx, R, pts, w0, w1, c.body);
// Throat scales on the front of the neck.
ctx.save();
ctx.lineCap = "round"; ctx.strokeStyle = c.belly; ctx.lineWidth = Math.max(2.4, w1 * 0.36);
ctx.beginPath();
for (let i = 1; i < pts.length - 1; i++) {
  const p = pts[i], a = p[2] + PI / 2, off = lerp(w0, w1, i / 8) * 0.28;
  const x = p[0] + Math.cos(a) * off, y = p[1] + Math.sin(a) * off;
  i === 1 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
}
ctx.stroke();
ctx.strokeStyle = R.alpha(R.darken(c.belly, 0.3), 0.7); ctx.lineWidth = 1;
for (let i = 2; i < pts.length - 1; i++) {
  const p = pts[i], a = p[2] + PI / 2, off = lerp(w0, w1, i / 8) * 0.28;
  const x = p[0] + Math.cos(a) * off, y = p[1] + Math.sin(a) * off;
  ctx.beginPath(); ctx.moveTo(x - Math.cos(p[2]) * 0.2 + Math.cos(a) * 2, y + Math.sin(a) * 2);
  ctx.lineTo(x - Math.cos(a) * 2, y - Math.sin(a) * 2); ctx.stroke();
}
if (f >= 2) {
  ctx.strokeStyle = R.alpha(c.glow, f === 4 ? 0.6 : 0.4); ctx.lineWidth = 1.3;
  ctx.beginPath();
  for (let i = 1; i < pts.length - 1; i++) {
    const p = pts[i], a = p[2] + PI / 2, off = lerp(w0, w1, i / 8) * 0.16;
    const x = p[0] + Math.cos(a) * off, y = p[1] + Math.sin(a) * off;
    i === 1 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
}
ctx.restore();
// Dorsal ridge spines along the back of the neck.
for (let i = 2; i < pts.length - 1; i += 2) {
  const p = pts[i], a = p[2] - PI / 2, off = lerp(w0, w1, i / 8) * 0.5;
  const bx = p[0] + Math.cos(a) * off, by = p[1] + Math.sin(a) * off;
  const len = 3.5 + f * 0.8;
  R.poly(ctx, [[bx + Math.cos(p[2]) * 2.4, by + Math.sin(p[2]) * 2.4], [bx + Math.cos(a - 0.5) * len, by + Math.sin(a - 0.5) * len], [bx - Math.cos(p[2]) * 2.4, by - Math.sin(p[2]) * 2.4]], c.spine, { lw: 1.4, halo: DRAGON_HALO });
  if (f >= 3) {
    const tipSx = bx + Math.cos(a - 0.5) * len, tipSy = by + Math.sin(a - 0.5) * len;
    R.shine(ctx, tipSx, tipSy, 1.2, 1.2, 0.6);
  }
}
}

function drawHead(ctx, R, pose, o) {
const { f, c, P, r, t, final, jaw, eyeMood, hurtEyes } = o;
const sn = P.sn;
const snX = r * (0.45 + sn * 0.45), snY = r * 0.3, snRx = r * (0.3 + sn * 0.4), snRy = r * 0.4;
const tipX = snX + snRx;
const swayK = pose.sway;

if (f >= 1) horn(ctx, R, r * 0.28, -r * 0.05, r, P.horn * 0.85, R.darken(c.horn, 0.2), f);
if (f >= 2 && !final) {
  for (let i = 0; i < 4; i++) {
    const a = -PI * 0.62 - i * 0.26;
    const ex = Math.cos(a) * r * 0.95, ey = Math.sin(a) * r * 0.88;
    const sp = r * (0.42 - i * 0.07) * (f >= 3 ? 1.15 : 1);
    const px = Math.cos(a + 0.35), py = Math.sin(a + 0.35);
    R.poly(ctx, [[ex + px * 4, ey + py * 4], [ex + Math.cos(a - 0.25) * sp, ey + Math.sin(a - 0.25) * sp], [ex - px * 4, ey - py * 4]], c.spine, { lw: 1.8, halo: DRAGON_HALO });
  }
}
const fin = r * (f === 0 ? 0.3 : 0.45);
const fs = swayK * 3 + Math.sin(t * 0.07) * 1.5;
R.poly(ctx, [[-r * 0.55, -r * 0.2], [-r * 0.6 - fin * 1.5, -r * 0.5 - fin * 0.4 + fs], [-r * 0.65 - fin * 0.8, -r * 0.1], [-r * 0.65 - fin * 1.4, r * 0.25 + fs], [-r * 0.5, r * 0.2]], c.mem, { lw: 2.2, halo: DRAGON_HALO });

const hx = r * 0.12, hy = r * 0.52;
const ja = jaw * 0.7;
const jt = [hx + Math.cos(ja) * (tipX - hx - r * 0.08), hy + Math.sin(ja) * (tipX - hx - r * 0.08)];
if (jaw > 0.02) {
  ctx.beginPath();
  ctx.moveTo(hx, hy - r * 0.05);
  ctx.lineTo(tipX - r * 0.05, snY + snRy * 0.8);
  ctx.lineTo(jt[0], jt[1]);
  ctx.closePath();
  ctx.fillStyle = "#6b1420"; ctx.fill();
  ctx.lineWidth = R.LINE; ctx.strokeStyle = R.INK; ctx.stroke();
  R.ellipse(ctx, lerp(hx, jt[0], 0.55), lerp(hy, jt[1], 0.55) - r * 0.04, r * 0.22, r * 0.08, "#ff6f86", { line: false, shade: false, rot: ja });
}
ctx.save();
ctx.translate(hx, hy);
ctx.rotate(ja);
const jl = tipX - hx - r * 0.06;
R.blob(ctx, [[-r * 0.12, -r * 0.14], [jl * 0.9, -r * 0.08], [jl, r * 0.02], [jl * 0.8, r * 0.16], [r * 0.1, r * 0.24], [-r * 0.2, r * 0.08]], R.lighten(c.belly, 0.05), { halo: DRAGON_HALO });
if (jaw > 0.15) {
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < 2; i++) {
    const tx = jl * (0.55 + i * 0.28);
    ctx.beginPath(); ctx.moveTo(tx - 2, -r * 0.06); ctx.lineTo(tx, -r * 0.2); ctx.lineTo(tx + 2, -r * 0.06); ctx.fill();
  }
}
ctx.restore();

const shapes = [
  () => { ctx.beginPath(); ctx.ellipse(0, 0, r, r * (f === 0 ? 0.92 : 0.8), f === 0 ? 0 : 0.12, 0, PI * 2); },
  () => { ctx.beginPath(); ctx.ellipse(snX, snY, snRx, snRy, -0.08, 0, PI * 2); },
];
ctx.lineWidth = R.LINE * 2 + 3.6; ctx.strokeStyle = DRAGON_HALO;
for (const s of shapes) { s(); ctx.stroke(); }
ctx.lineWidth = R.LINE * 2; ctx.strokeStyle = R.INK;
for (const s of shapes) { s(); ctx.stroke(); }
const vol = R.volume(ctx, r * 0.1, -r * 0.05, r * 1.15, c.body);
for (const s of shapes) { s(); ctx.fillStyle = vol; ctx.fill(); }
ctx.save();
shapes[1](); ctx.clip();
ctx.fillStyle = R.alpha(c.belly, 0.55);
ctx.beginPath(); ctx.ellipse(snX + r * 0.05, snY + snRy * 0.75, snRx * 1.1, snRy * 0.5, 0, 0, PI * 2); ctx.fill();
ctx.restore();
R.shine(ctx, -r * 0.35, -r * 0.5, r * 0.28, r * 0.14, 0.45);

if (f >= 1 && jaw < 0.15) {
  ctx.fillStyle = "#ffffff"; ctx.strokeStyle = R.INK; ctx.lineWidth = 1.2;
  const fx = tipX - r * 0.3, fy = snY + snRy * 0.92;
  ctx.beginPath(); ctx.moveTo(fx - 2.2, fy - 1); ctx.lineTo(fx, fy + 4); ctx.lineTo(fx + 2.2, fy - 1); ctx.closePath(); ctx.fill(); ctx.stroke();
}
if (jaw < 0.1) {
  ctx.strokeStyle = R.INK; ctx.lineWidth = 2; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(r * 0.24, hy - r * 0.08, r * 0.1, 0.2, 1.8); ctx.stroke();
}

if (f >= 1) horn(ctx, R, 0, 0, r, P.horn, c.horn, f);
else {
  R.ellipse(ctx, -r * 0.05, -r * 0.88, 3.2, 4.6, c.horn, { rot: -0.4, lw: 1.8, halo: DRAGON_HALO });
}

if (f === 0) {
  // Dino & Dragón · no shell cap: the hatchling wears an ember tuft and ivory horn buds.
  // Dragoncito wears a living ember tuft and two soft ivory horn buds.
  const flick = pose.reduceMotion ? 0 : Math.sin(t * 0.21) * 0.12;
  R.ellipse(ctx, r * 0.32, -r * 0.84, 3.2, 4.6, c.horn, { rot: 0.35, lw: 1.8, halo: DRAGON_HALO });
  flame(ctx, R, -r * 0.18, -r * 0.86, 4.4, -PI / 2 - 0.35 + flick, t, 2, { outer: "#ff5a2a", mid: "#ffc234" });
  flame(ctx, R, -r * 0.46, -r * 0.7, 3, -PI / 2 - 0.85 + flick, t, 4, { outer: "#ff5a2a", mid: "#ffc234" });
}

if (f === 3) {
  ctx.save();
  ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.8, 0.12, 0, PI * 2); ctx.clip();
  ctx.beginPath();
  ctx.moveTo(-r * 1.1, -r * 0.35);
  ctx.quadraticCurveTo(r * 0.1, -r * 0.62, r * 1.1, -r * 0.3);
  ctx.lineTo(r * 1.1, -r * 1.2); ctx.lineTo(-r * 1.1, -r * 1.2); ctx.closePath();
  ctx.fillStyle = R.volume(ctx, 0, -r * 0.8, r, c.gold); ctx.fill();
  ctx.lineWidth = R.LINE; ctx.strokeStyle = R.INK; ctx.stroke();
  ctx.restore();
  R.poly(ctx, [[r * 0.02, -r * 0.8], [r * 0.25, -r * 1.35], [r * 0.45, -r * 0.72]], c.gold, { lw: 2 });
  R.ellipse(ctx, r * 0.25, -r * 0.62, 3, 3.4, "#e8263a", { lw: 1.6 });
  R.shine(ctx, r * 0.2, -r * 0.68, 1, 1.4, 0.9);
}

const ex = r * 0.3, ey = -r * 0.12, er = r * (f === 0 ? 0.38 : 0.3);
// Slit-pupil dragon eyes: pupila vertical que se estrecha en ataque/cast
const slitK = (eyeMood === "angry") ? 0.18 : (eyeMood === "closed") ? 0 : f >= 3 ? 0.32 : 0.52;
if (final) {
  ctx.save();
  ctx.shadowColor = "#fff080"; ctx.shadowBlur = 10;
  ctx.fillStyle = R.alpha("#fff6a0", 0.5);
  ctx.beginPath(); ctx.arc(ex, ey, er * 1.25, 0, PI * 2); ctx.fill();
  ctx.restore();
}
if (hurtEyes) {
  ctx.strokeStyle = R.INK; ctx.lineWidth = 2.6; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(ex - er * 0.6, ey - er * 0.6); ctx.lineTo(ex + er * 0.5, ey); ctx.lineTo(ex - er * 0.6, ey + er * 0.6);
  ctx.stroke();
} else if (f >= 2 && eyeMood !== "closed") {
  // Ojo con iris y pupila vertical (hendidura)
  const irisCol = final ? "#ffb400" : c.iris;
  const pupilCol = final ? "#8a3a00" : "#1a0a10";
  ctx.save();
  ctx.beginPath(); ctx.ellipse(ex, ey, er, er, 0, 0, PI * 2);
  ctx.fillStyle = "#1a0a10"; ctx.fill();
  ctx.beginPath(); ctx.ellipse(ex, ey, er * 0.88, er * 0.88, 0, 0, PI * 2);
  ctx.fillStyle = irisCol; ctx.fill();
  ctx.strokeStyle = R.INK; ctx.lineWidth = R.LINE; ctx.stroke();
  // Pupila vertical en hendidura
  ctx.beginPath(); ctx.ellipse(ex, ey, er * slitK, er * 0.74, 0, 0, PI * 2);
  ctx.fillStyle = pupilCol; ctx.fill();
  // Destello
  ctx.fillStyle = "rgba(255,252,230,0.82)";
  ctx.beginPath(); ctx.ellipse(ex - er * 0.24, ey - er * 0.28, er * 0.14, er * 0.1, -0.45, 0, PI * 2); ctx.fill();
  if (final) {
    ctx.save(); ctx.shadowColor = "#ffe060"; ctx.shadowBlur = 6;
    ctx.strokeStyle = R.alpha("#ffe88a", 0.7); ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.ellipse(ex, ey, er * 0.92, er * 0.92, 0, 0, PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
} else {
  R.eye(ctx, ex, ey, er, { ...pose, blink: Math.max(pose.blink || 0, o.blink || 0) }, { iris: final ? "#ffb400" : c.iris, pupil: final ? "#8a3a00" : "#1a0a10", mood: eyeMood });
}
if (f >= 2 && eyeMood !== "angry" && eyeMood !== "happy" && !hurtEyes) {
  ctx.strokeStyle = R.darken(c.body, 0.35); ctx.lineWidth = 3; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(ex - er * 0.9, ey - er * 1.25); ctx.quadraticCurveTo(ex, ey - er * 1.5, ex + er * 0.9, ey - er * 1.05); ctx.stroke();
}
R.ellipse(ctx, tipX - r * 0.14, snY - snRy * 0.35, 1.8, 1.2, R.INK, { line: false, shade: false, rot: -0.4 });
R.blush(ctx, r * 0.18, r * 0.36, r * 0.14, "#ff5a6a");

if (f >= 1) {
  // Barbels stream BACK from the upper lip like a sky dragon's, rippling in
  // the wind of its own wingbeats (they used to curl into a nose ring).
  const wl = [0, 1.0, 1.25, 1.4, 1.6][f] * r;
  const sx = tipX - r * 0.32, sy = snY - snRy * 0.1;
  const w1 = (pose.reduceMotion ? 0 : Math.sin(t * 0.08) * 2.5) + swayK * 6;
  ctx.lineCap = "round";
  for (let pass = 0; pass < 3; pass++) {
    ctx.strokeStyle = pass === 2 ? (final ? c.gold : c.horn) : pass === 1 ? R.INK : DRAGON_HALO;
    ctx.lineWidth = pass === 2 ? 1.6 : 1.6 + 2.2 + (pass === 0 ? 3.6 : 0);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.bezierCurveTo(sx - wl * 0.35, sy - wl * 0.25, sx - wl * 0.7, sy + wl * 0.2 + w1 * 0.4, sx - wl * 1.05 + w1 * 0.5, sy - wl * 0.05 + w1);
    ctx.quadraticCurveTo(sx - wl * 1.3, sy - wl * 0.25 + w1 * 1.2, sx - wl * 1.5 + w1, sy - wl * 0.05 + w1 * 1.4);
    ctx.stroke();
  }
}

if (final) {
  // Dragón Celestial: constelación de 3 estrellas planas en lugar del halo GOD.
  { const tw = Math.sin(t * 0.12) * 0.15, pts = [[-r * 0.55, -r * 1.22], [0, -r * 1.42], [r * 0.5, -r * 1.2]];
    ctx.save(); ctx.strokeStyle = "rgba(255,226,122,.55)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    pts.forEach(([x, y], i) => { const s = (i === 1 ? 4.2 : 3) * (1 + (i === 1 ? tw : -tw));
      ctx.fillStyle = i === 1 ? "#fff6c8" : "#ffe27a"; ctx.strokeStyle = "#8a3a10"; ctx.lineWidth = 1;
      ctx.beginPath(); for (let k = 0; k < 8; k++) { const a = k * PI / 4 - PI / 2, rr = k % 2 ? s * 0.42 : s;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill(); ctx.stroke(); });
    ctx.restore(); }
  for (let i = 0; i < 5; i++) {
    const a = -PI * 0.82 + i * PI * 0.16;
    const fx = Math.cos(a) * r * 0.78, fy = Math.sin(a) * r * 0.72 - 2;
    flame(ctx, R, fx, fy, 3 + (i === 2 ? 1.5 : 0.5), a * 0.25 - PI / 2 - 0.05 + (a + PI / 2) * 0.4, t, i * 2.1, { outer: "#ff7a1a", mid: "#ffe45a" });
  }
  R.sparkle(ctx, r * 0.9, -r * 0.95, 3.5 + Math.sin(t * 0.2) * 1.5);
}

if (o.smoke) {
  const k = o.smokeK != null ? o.smokeK : (t % 150) / 75;
  if (k > 0 && k < 1) {
    for (let i = 0; i < 2; i++) {
      const kk = clamp(k * 1.3 - i * 0.3, 0, 1);
      if (kk > 0) puff(ctx, R, tipX + kk * 8 + i * 2, snY - snRy * 0.4 - kk * 14 - i * 2, 1.8 + kk * 3.5, (1 - kk) * 0.85);
    }
  }
}
if (o.rings > 0) {
  for (let i = 0; i < 3; i++) {
    const kk = clamp(o.rings * 1.7 - i * 0.32, 0, 1);
    if (kk <= 0 || kk >= 1) continue;
    ctx.save();
    ctx.globalAlpha *= (1 - kk) * 0.9;
    ctx.strokeStyle = "#e4dde8"; ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(tipX + kk * 12, snY + r * 0.2 - kk * 34, 2.5 + kk * 5, 1.8 + kk * 3.5, -0.3, 0, PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

const mouthX = tipX - r * 0.05, mouthY = snY + snRy * 0.95;
if (o.breath > 0 || o.breathUp > 0) {
  const k = Math.max(o.breath, o.breathUp);
  const n = 8;
  // Cono exterior: incandescencia de garganta (heat shimmer de la garganta)
  if (k > 0.15) {
    ctx.save();
    ctx.globalAlpha *= k * 0.4;
    ctx.strokeStyle = final ? "#fff8c0" : "#ff9a3a";
    ctx.lineWidth = r * 0.9 * k;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(mouthX - r * 0.05, mouthY);
    ctx.lineTo(mouthX + (22 + f * 5) * k, mouthY + (3 + f * 1.5) * k * 0.5);
    ctx.stroke();
    ctx.restore();
  }
  // Lenguas de fuego en espiral
  for (let i = n - 1; i >= 0; i--) {
    const d = (i / (n - 1)) * (52 + f * 12) * k;
    const s = (2.2 + i * 1.8 + f * 0.5) * (0.55 + 0.45 * k);
    const wob = Math.sin(t * 0.55 + i * 1.7 + (i % 2 ? 1.1 : 0)) * 2.5 * (i / n);
    const ang = 0.08 + wob * 0.05 + (i % 3 === 0 ? Math.sin(t * 0.4 + i) * 0.08 : 0);
    flame(ctx, R, mouthX + d, mouthY + wob + d * 0.1, s, ang, t, i * 1.3,
      final ? { outer: "#ffc040", mid: "#fffae0", core: "#ffffff", ink: "#b0400a" } :
      i < 2 ? { outer: "#ff4010", mid: "#ffce30", core: "#fff8c0" } : {});
  }
  // Brasas volando desde la boca (embers)
  if (f >= 2 && k > 0.4) {
    for (let e = 0; e < 4; e++) {
      const life = ((t * 0.07 + e * 0.37 + k * 0.6) % 1 + 1) % 1;
      const ex2 = mouthX + life * (45 + f * 8);
      const ey2 = mouthY + Math.sin(t * 0.25 + e * 2.1) * (4 + e * 2) - life * 6;
      ctx.save();
      ctx.globalAlpha = k * (1 - life) * 0.8;
      ctx.fillStyle = e % 2 ? "#ffe080" : "#ff7030";
      ctx.beginPath(); ctx.ellipse(ex2, ey2, 1.1 + life, 1.7 + life, -0.3, 0, PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}
if (o.roar > 0.2) {
  ctx.save();
  ctx.globalAlpha *= o.roar;
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const a = -0.7 + i * 0.45;
    const d0 = r * 0.35 + ((t * 1.2 + i * 5) % 10);
    ctx.beginPath();
    ctx.moveTo(mouthX + Math.cos(a) * d0, mouthY + Math.sin(a) * d0);
    ctx.lineTo(mouthX + Math.cos(a) * (d0 + 7), mouthY + Math.sin(a) * (d0 + 7));
    ctx.stroke();
  }
  ctx.restore();
}
}

function horn(ctx, R, ox, oy, r, h, col, f) {
const bx = ox - r * 0.2, by = oy - r * 0.72;
const tx = bx - r * 0.35 - h * 0.9, ty = by - r * 0.25 - h * 0.85;
R.blob(ctx, [[bx + r * 0.18, by + 1], [bx - h * 0.25, by - r * 0.3 - h * 0.35], [tx, ty], [bx - r * 0.25 - h * 0.25, by - r * 0.05 - h * 0.12], [bx - r * 0.2, by + r * 0.14]], col, { lw: 2.4, halo: DRAGON_HALO });
if (h > 8) {
  ctx.strokeStyle = R.darken(col, 0.3); ctx.lineWidth = 1.3;
  for (let i = 1; i <= 2; i++) {
    const k = i / 3.2;
    const mx = lerp(bx, tx, k), my = lerp(by, ty, k);
    ctx.beginPath(); ctx.moveTo(mx - 1, my - 3.5 + k * 2); ctx.lineTo(mx + 3.5 - k * 2, my + 1); ctx.stroke();
  }
}
}



/**
 * V316 · Dragon's body language. This is deliberately pure: the same frame and
 * rig pose always have the same anatomy, including during peer replays.
 * Each value is an angle/offset within the existing vector drawing. No
 * collision, attack, timer, cached pose or network state is touched.
 */
export function dragonBodyLanguage(pose) {
  const p = pose || {};
  const state = p.state || "idle";
  if (state === "dead" || state === "hurt" || state === "wall" || state === "rest" || state === "taunt") return null;
  const unit = (v) => typeof v === "number" && Number.isFinite(v) ? clamp(v, 0, 1) : 0;
  const signed = (v) => typeof v === "number" && Number.isFinite(v) ? clamp(v, -1, 1) : 0;
  const form = typeof p.form === "number" && Number.isFinite(p.form) ? Math.round(clamp(p.form, 0, 4)) : 0;
  const baby = form === 0, ancient = form >= 3;
  const reduced = p.reduceMotion === true || !!DRAGON_MOTION_MEDIA?.matches;
  const calm = reduced ? 0.75 : 1;
  const out = { bob: 0, lean: 0, head: 0, legF: 0, legB: 0,
    armF: 0, armB: 0, wing: 0, wingFar: 0, spread: 0, tail: 0 };
  let active = false;
  // Landing compresses the abdomen and folds both wings against the ground;
  // babies stumble, while elders keep their balance.
  const land = (state === "idle" || state === "run") ? unit(p.land) : 0;
  if (land > .03) {
    active = true;
    const fold = land * calm;
    out.bob += (baby ? 4.4 : ancient ? 2.1 : 3.1) * fold;
    out.lean -= .17 * fold;
    out.head += .16 * fold;
    out.legF += .28 * fold;
    out.legB -= .22 * fold;
    out.wing -= .62 * fold;
    out.wingFar -= .39 * fold;
    out.spread -= .33 * fold;
    out.tail -= .57 * fold;
  }
  if (state === "run") {
    const speed = unit(p.speed);
    const brake = unit(p.brake), turn = unit(p.turnPulse);
    if (speed > .08 || brake > .03 || turn > .03) {
      active = true;
      const weight = baby ? 1.25 : ancient ? .8 : 1;
      out.bob += (baby ? 1.3 : .45) * speed;
      out.lean += (.08 * speed - .25 * brake + .31 * turn) * weight * calm;
      out.head += (-.11 * brake + .2 * turn) * calm;
      out.legF += (.4 * brake - .3 * turn) * calm;
      out.legB -= (.24 * brake + .21 * turn) * calm;
      out.armF += (.27 * turn - .22 * brake) * calm;
      out.wing -= (.24 * speed + .66 * brake) * calm;
      out.wingFar += (.35 * turn - .36 * brake) * calm;
      out.spread += .26 * turn - .22 * brake;
      out.tail -= (.44 * brake + .62 * turn) * calm;
    }
  } else if (state === "jump") {
    active = true;
    const climb = Math.max(0, -signed(p.vy));
    out.bob -= (baby ? 1.6 : 2.6) * climb;
    out.lean -= (.11 + .11 * climb) * calm;
    out.head -= .15 * calm;
    out.legF += .32; out.legB -= .17;
    out.armF += .28; out.armB += .16;
    out.wing += (baby ? .4 : .7) * calm;
    out.wingFar += (baby ? .12 : .43) * calm;
    out.spread += .20;
    out.tail += .4 + .35 * climb;
  } else if (state === "fall") {
    active = true;
    const drop = Math.max(0, signed(p.vy));
    out.lean += (.11 + .14 * drop) * calm;
    out.head += .2 * calm;
    out.legF -= .21; out.legB += .3;
    out.armF += .18;
    out.wing -= (baby ? .12 : .36) * calm;
    out.wingFar -= .3 * calm;
    out.spread += .18;
    out.tail -= .55 * drop;
  } else if (state === "glide" || p.move === "fly") {
    active = true;
    const climb = -signed(p.vy);
    out.lean += (.06 - .14 * climb) * calm;
    out.head -= (.12 + .08 * climb) * calm;
    out.legF -= .25; out.legB -= .18;
    out.armF -= .18; out.armB -= .12;
    // Baby wings beat steeply; the mature dragon glides on broad membranes.
    out.wing += (baby ? .21 : ancient ? -.18 : -.06) * calm;
    out.wingFar += (baby ? -.15 : ancient ? -.4 : -.26) * calm;
    out.spread += ancient ? .02 : .12;
    out.tail += .22 * climb;
  } else if (state === "attack") {
    active = true;
    const a = unit(p.atk), charge = ease(seg(a, 0, .32)),
      snap = ease(seg(a, .32, .54)), release = 1-ease(seg(a,.65,1));
    out.lean += (-.2 * charge + .25 * snap) * release * calm;
    out.head -= .14 * charge * release;
    out.armF += .22 * snap * release;
    out.legF += .27 * snap * release;
    out.wing -= .42 * charge * release;
    out.wingFar += .28 * snap * release;
    out.tail += (.58 * snap - .4 * charge) * release;
  } else if (state === "cast") {
    active = true;
    const k = unit(p.cast), charge = ease(seg(k,0,.28)),
      strike = ease(seg(k,.28,.52)), release = 1-ease(seg(k,.79,1));
    if (p.castSlot === 0) { // J: throat fills, then the body recoils on breath
      out.bob -= 1.5 * charge * release;
      out.lean += (-.21*charge+.25*strike)*release;
      out.head += (-.22*charge+.14*strike)*release;
      out.wing -= .34*charge*release;
      out.wingFar -= .22*charge*release;
      out.tail -= .38*charge*release;
    } else if (p.castSlot === 1) { // K: the two wings cut the air in sequence
      out.lean += (-.23*charge+.21*strike)*release;
      out.armF += .3*strike*release;
      out.wing += (.52*strike-.28*charge)*release;
      out.wingFar += (.33*strike-.16*charge)*release;
      out.spread += .16*strike;
      out.tail += .42*strike*release;
    } else { // L: brace legs and spread the wings for the meteor roar
      out.bob += 1.1*charge*release;
      out.lean -= .22*charge*release;
      out.head -= .28*strike*release;
      out.legF += .32*charge*release;
      out.legB -= .28*charge*release;
      out.wing += .25*strike*release;
      out.wingFar += .4*strike*release;
      out.spread += .15*strike;
      out.tail += .62*strike*release;
    }
  } else if (state === "victory") {
    active = true;
    out.lean -= ancient ? .10 : .05;
    out.head -= .12;
    out.armF += .18;out.armB += .11;
    out.wing += baby ? .12 : .35;
    out.wingFar += baby ? -.12 : .25;
    out.tail += ancient ? .38 : .2;
  }
  if (!active) return null;
  for (const key of Object.keys(out)) out[key] = clamp(out[key], -2, 2);
  return Object.freeze(out);
}

/**
 * El dragón desplaza el aire con el cuerpo: transición de ala al aterrizar,
 * contraviento al girar y un rastro tenue de brasas al correr.
 * Estado estrictamente visual; no modifica el vuelo ni el aliento.
 */
const DRAGON_MOTION_MEDIA = typeof window !== "undefined" && typeof window.matchMedia === "function"
  ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

export function dragonMomentum(pose) {
  const p = pose || {};
  if (p.reduceMotion || DRAGON_MOTION_MEDIA?.matches) return null;
  const state = p.state || "idle";
  if (state === "dead" || state === "hurt" || p.move === "fly") return null;
  const unit = (value) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(1, Number(value))) : 0;
  const landing = unit(p.land);
  const run = state === "run" ? unit(p.speed) : 0;
  const turn = state === "run" ? unit(p.turnPulse) : 0;
  const brake = state === "run" ? unit(p.brake) : 0;
  return landing > .03 || run > .35 || turn > .03 || brake > .03
    ? { landing, run, turn, brake }
    : null;
}

function dragonGroundAirflow(ctx, pose, f, t, color) {
  const m = dragonMomentum(pose);
  if (!m) return;
  ctx.save();
  ctx.lineCap = "round";
  if (m.run > .35) {
    for (let i = 0; i < 3; i++) {
      const life = ((t * .06 * m.run + i / 3) % 1 + 1) % 1;
      const x = -13 - 24 * life - i * 4;
      const y = -3 - 5 * i - 5 * life;
      ctx.globalAlpha = .24 * (1 - life);
      ctx.fillStyle = i === 1 ? "#ff893c" : color;
      ctx.beginPath();ctx.ellipse(x,y,1.5 + (1-life),2.3,.3,0,Math.PI*2);ctx.fill();
    }
  }
  if(m.landing > .03){
    // Dos ondas de aire comprimido al plegar las alas.
    ctx.globalAlpha = .38 * m.landing;
    ctx.strokeStyle = f === 4 ? "#fff7c4" : color;
    ctx.lineWidth = 1.7;
    for (const side of [-1,1]) {
      ctx.beginPath(); ctx.moveTo(side * 8, -2);
      ctx.quadraticCurveTo(side * (18 + 6 * (1-m.landing)), -12, side * (28 + 13 * (1-m.landing)), -2);
      ctx.stroke();
    }
  }
  if(m.turn > .03){
    ctx.globalAlpha = .44 * m.turn;
    ctx.strokeStyle = "#ff9862"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-12, -25);
    ctx.quadraticCurveTo(-30 - 5 * m.turn,-37,-42 - 12 * m.turn,-19);
    ctx.stroke();
  }
  if(m.brake > .03){
    ctx.globalAlpha = .43 * m.brake;
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      const y = -6 - i * 7;
      ctx.beginPath();ctx.moveTo(-16-i*4,y);
      ctx.lineTo(-26-i*6-m.brake*7,y+3+i);ctx.stroke();
    }
  }
  ctx.restore();
}

/** Solar soul is local to Dragon's canvas. No persistent particles or timers. */
function dragonSoul(ctx, pose, front) {
const p = pose || {};
const f = Math.max(0, Math.min(4, Number.isFinite(p.form) ? p.form|0 : 0));
const t = Number.isFinite(p.t) ? p.t : 0;
const state = p.state || "idle";
const flight = state === "glide" || state === "jump" || p.move === "fly";
const striking = state === "attack" || state === "cast";
const victorious = state === "victory";
const color = f === 4 ? "#fff4a3" : f >= 2 ? "#ffc368" : "#ffe4a2";
ctx.save();
ctx.lineCap = "round";
if (!front) {
  // Polvo de brasas y contraviento siempre quedan detrás del cuerpo.
  dragonGroundAirflow(ctx, p, f, t, color);
  if (flight) {
    // Estela de vuelo: lenguas de brasa detrás del cuerpo
    const n = f >= 3 ? 7 : 4;
    for (let i = 0; i < n; i++) {
      const k = (i + 1) / n;
      const x = -16 - 18 * k - 4 * Math.sin(t * .07 + i);
      const y = -22 + Math.sin(t * .10 + i * 1.4) * (5 + 8 * k);
      ctx.globalAlpha = (.18 + .2 * (1-k)) * (f === 4 ? 1 : .72);
      ctx.strokeStyle = i % 2 ? "#fa6b3c" : color;
      ctx.lineWidth = 1.2 + (1-k) * 1.8;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x-10, y+5, x-16, y+2); ctx.stroke();
      if (f >= 3 && i % 2 === 0) {
        ctx.globalAlpha = 0.55 * (1 - k);
        ctx.fillStyle = f === 4 ? "#fff8c0" : "#ffc260";
        ctx.beginPath(); ctx.ellipse(x - 2, y - 1, 1.2 + k, 2 + k * 1.2, -0.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Vórtice de aleteo (helix de brasas ascendentes) para formas 3-4
    if (f >= 3) {
      const count = f === 4 ? 9 : 6;
      for (let i = 0; i < count; i++) {
        const phase = t * .048 + i * 2.4;
        const helR = 16 + f * 4;
        const xe = Math.sin(phase) * helR;
        const ye = -40 - Math.cos(phase * .62 + i) * 15 - i * 3.8;
        ctx.globalAlpha = (.18 + .24 * Math.sin(phase) ** 2) * (1 - i / (count + 2));
        ctx.fillStyle = i % 3 === 0 ? (f === 4 ? "#fff8c4" : "#ffd97c") : (f >= 4 ? "#ffb040" : "#ff8a3a");
        ctx.beginPath(); ctx.ellipse(xe, ye, 1.5 + (i % 2) * 0.6, 2.6 + f * 0.3, phase * 0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  // Calor incandescente bajo las garras al correr (formas 2+)
  if (f >= 2 && (state === "run")) {
    const ph = Number(p.phase) || 0;
    const beatF = Math.max(0, Math.sin(ph));
    const beatB = Math.max(0, -Math.sin(ph));
    if (beatF > 0.3) {
      ctx.globalAlpha = beatF * 0.55;
      ctx.fillStyle = f === 4 ? "#fff4a0" : "#ff9a3a";
      ctx.beginPath(); ctx.ellipse(8, 1, beatF * 5, 1.5, 0, 0, Math.PI * 2); ctx.fill();
    }
    if (beatB > 0.3) {
      ctx.globalAlpha = beatB * 0.45;
      ctx.fillStyle = f === 4 ? "#ffe88a" : "#ff7020";
      ctx.beginPath(); ctx.ellipse(-6, 1, beatB * 4, 1.4, 0, 0, Math.PI * 2); ctx.fill();
    }
  }
} else {
  if (striking) {
    const power = state === "attack" ? Math.sin(Math.PI * Math.max(0,Math.min(1,Number(p.atk)||0))) : .8;
    for (let i=0;i<3;i++) {
      ctx.globalAlpha = (.25+i*.12)*power;
      ctx.strokeStyle = i===1 ? "#fff3aa" : "#ff9348";
      ctx.lineWidth = 1.5 + i*.55;
      ctx.beginPath();
      ctx.moveTo(30,-54+i*5);
      ctx.quadraticCurveTo(44 + i*6,-60+i*5+Math.sin(t*.12+i)*4,52+i*10,-54+i*8);
      ctx.stroke();
    }
  }
  if(state==="cast" && p.castSlot===1){
    const pulse=Math.sin(Math.PI*Math.max(0,Math.min(1,Number(p.cast)||0)));
    ctx.globalAlpha=.38*pulse;ctx.strokeStyle="#c9eaff";ctx.lineWidth=1.6;
    for(let i=0;i<2;i++){
      ctx.beginPath();ctx.arc(-20-i*9,-40,20+i*6,-1.4,.62);ctx.stroke();
    }
  }
  if(state==="cast" && p.castSlot===2){
    const pulse=Math.sin(Math.PI*Math.max(0,Math.min(1,Number(p.cast)||0)));
    ctx.globalAlpha=.35*pulse;ctx.strokeStyle=f>=3?"#fff0b5":"#ffbd76";ctx.lineWidth=1.8;
    for(let i=0;i<2;i++){
      ctx.beginPath();ctx.arc(29,-58,13+i*9,-.65,.65);ctx.stroke();
    }
  }
  if(f===1 && state==="run"){
    const beat=.5+.5*Math.sin(Number(p.phase)||t*.1);
    ctx.globalAlpha=.27*beat;ctx.fillStyle="#ffb568";
    ctx.beginPath();ctx.ellipse(-13,0,5,1.5,0,0,Math.PI*2);ctx.fill();
  }
  // Wingbeat vortex: ascending embers trace a restrained helix during flight.
  if (flight && f >= 2) {
    const n = f >= 3 ? 5 : 3;
    const count = f === 4 ? 7 : n + 1;
    for(let i=0;i<count;i++){
      const phase=t*.045+i*2.39996;
      const spread=13+f*3;
      const x=Math.sin(phase)*spread;
      const yy=-37-Math.cos(phase*.64+i)*13-i*3.2;
      ctx.globalAlpha=(.20+.22*Math.sin(phase)**2)*(1-i/(count+2));
      ctx.fillStyle=i%3===0?"#fff4ac":f>=4?"#ff9b36":"#ffd17b";
      ctx.beginPath();ctx.ellipse(x,yy,1.4+(i%2),2.4+(f*.28),phase,0,Math.PI*2);ctx.fill();
    }
  }
  if (f===4 && (flight || striking || victorious)){
    // Halo elíptico orbital del Dragón Celestial
    const beat=.5+.5*Math.sin(t*.035);
    ctx.globalAlpha=.28+.16*beat;
    ctx.strokeStyle="#ffe99a";ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(0,-51,50+beat*4,16+beat*3,-.11,0,Math.PI*2);ctx.stroke();
    // Arco secundario (halo interior)
    ctx.globalAlpha=(.18+.10*beat)*0.8;
    ctx.strokeStyle="#fff4c0";ctx.lineWidth=1.2;
    ctx.beginPath();ctx.ellipse(0,-51,35+beat*3,11+beat*2,-.11,0,Math.PI*2);ctx.stroke();
    // Destellos solares en el eje del halo
    if (!p.reduceMotion) {
      for (let si = 0; si < 4; si++) {
        const sa = (t * .018 + si * PI * 0.5) % (PI * 2);
        const sx2 = Math.cos(sa) * (50 + beat * 4);
        const sy2 = Math.sin(sa) * (16 + beat * 3) - 51;
        ctx.globalAlpha = (.55 + .35 * Math.sin(sa)) * (.28 + .16 * beat);
        ctx.fillStyle = si % 2 ? "#fff8d0" : "#ffd060";
        ctx.beginPath(); ctx.ellipse(sx2, sy2, 2 + beat, 1.3, sa, 0, PI * 2); ctx.fill();
      }
    }
  }
  if (victorious && f >= 2) {
    ctx.globalAlpha = .35+.2*Math.sin(t*.09)**2;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0,-68,23+f*5,Math.PI*1.10,Math.PI*1.88); ctx.stroke();
    for(let i=0;i<3;i++){
      const a=-Math.PI*.83 + i*.35;
      const x=Math.cos(a)*(27+f*5),y=-68+Math.sin(a)*(27+f*5);
      ctx.beginPath(); ctx.moveTo(x-2,y); ctx.lineTo(x+2,y);ctx.moveTo(x,y-2);ctx.lineTo(x,y+2);ctx.stroke();
    }
  }
  if (state==="idle" && (p.flourishN % 4)===3 && p.flourish>0) {
    const u=Math.max(0,Math.min(1,p.flourish));
    const k=Math.sin(Math.PI*u), catchUp=Math.max(0,Math.min(1,(u-.48)*3));
    const x=29+u*(f===0?18:25), y=-48-f*6-k*(13+f*2);
    ctx.globalAlpha=.72*k;
    ctx.fillStyle=f>=3?"#fff5ad":"#ffc542";
    ctx.beginPath();ctx.ellipse(x,y,2.5+3*k+f*.35,4+4*k+f*.4,-.2,0,Math.PI*2);ctx.fill();
    if(f>=1) {
      ctx.strokeStyle=f===4?"#fff5ce":"#ff9862";ctx.lineWidth=1.1;
      ctx.globalAlpha=.46*k*(1-catchUp*.7);
      ctx.beginPath();ctx.moveTo(x-8,y+3);ctx.quadraticCurveTo(x-13,y+9,x-17,y+6);ctx.stroke();
    }
    if(f>=3&&catchUp>.1) {
      ctx.strokeStyle="#ffe6a2";ctx.lineWidth=1.5;ctx.globalAlpha=.5*k;
      ctx.beginPath();ctx.arc(x,y,9+f,Math.PI*.05,Math.PI*1.28);ctx.stroke();
    }
  }
}
ctx.restore();
}
function draw(ctx, pose, R) {
const safe = pose || {};
dragonSoul(ctx, safe, false);
drawBase(ctx, safe, R);
dragonSoul(ctx, safe, true);
}

export default { id: "dragon", draw };
