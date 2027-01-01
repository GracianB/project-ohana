const TAU = Math.PI * 2;
const ease = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const seg = (k, a, b) => ease((k - a) / Math.max(1e-6, b - a));
const frac = (x) => x - Math.floor(x);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

// Pizza & Frita · Pizza is the ITALIAN TRICOLORE: tomato red, mozzarella
// cream and BASIL GREEN (green belongs to Pizza alone; Frita is gold + ketchup
// + navy). Arms are baked-crust brown with white chef mitts so they read
// against the cheese; shoes are basil green. The final form is VOLCANIC:
// charred crust, molten cheese and lava cracks — never a second golden hero.
const PAL = [
{ cheese: "#ffdc78", crust: "#eaa64e", sauce: "#e0452c", dough: "#f0b868", arm: "#b8642e", mitt: "#fffaf0", basil: "#3f9a3a", shoe: "#3a8a36", rim: "#f8e8a8" },
{ cheese: "#ffd35e", crust: "#e0963e", sauce: "#d83a26", dough: "#eaae5e", arm: "#ad5a28", mitt: "#fffaf0", basil: "#379236", shoe: "#2f7e30", rim: "#ffe8a0" },
{ cheese: "#ffc94a", crust: "#d8843a", sauce: "#e0301e", dough: "#e8a456", arm: "#a44e24", mitt: "#fff4e8", basil: "#2f8a30", shoe: "#28702a", rim: "#ffd090" },
{ cheese: "#ffd65a", crust: "#e0983e", sauce: "#d83a26", dough: "#eab060", arm: "#a95828", mitt: "#ffffff", basil: "#3a9638", shoe: "#2e7a2e", rim: "#fff0b0" },
{ cheese: "#ffb447", crust: "#5e2a20", sauce: "#ff4a1a", dough: "#7a3424", arm: "#5a2620", mitt: "#ffd2a0", basil: "#2c6a2a", shoe: "#2a1614", rim: "#ff8a3a", lava: "#ff6a1a", lavaHot: "#ffd23a" },
];
export const PIZZA_PALETTE = Object.freeze(PAL.map(Object.freeze));
const PEP = "#c8322a";
const PEP_GOD = "#ff5a26"; // volcanic: magma pepperoni

const FORM = [
{ W: 64, legL: 12, top: -74, crH: 15, rT: 13, rB: 9, er: 10.8, arm: 12, fv: 0.31 },
{ W: 66, legL: 17, top: -84, crH: 14, rT: 8,  rB: 7,  er: 7.4, arm: 16, fv: 0.34 },
{ W: 68, legL: 18, top: -84, crH: 14, rT: 8,  rB: 7,  er: 7.4, arm: 17, fv: 0.34 },
{ W: 96, legL: 16, top: -72, crH: 13, rT: 9,  rB: 9,  er: 8.6, arm: 18, fv: 0.30 },
{ W: 74, legL: 18, top: -86, crH: 15, rT: 9,  rB: 8,  er: 7.8, arm: 18, fv: 0.34 },
];

const TOPS = [
[["pep", -0.15, 0.74, 5], ["olive", 0.35, 0.88, 2.2], ["pep", -0.85, 0.07, 3.4], ["basil", 0.85, 0.07, 3]],
[
  ["pep", -0.80, 0.14, 5.5], ["pep", 0.05, 0.72, 5.5], ["pep", 0.72, 0.52, 4.6],
  ["olive", 0.82, 0.10, 2.8], ["olive", -0.55, 0.50, 2.8],
],
[
  ["pep", -0.80, 0.14, 5.5], ["jal", 0.05, 0.72, 5], ["jal", 0.82, 0.10, 3.8],
  ["pep", 0.72, 0.52, 4.6], ["jal", -0.55, 0.50, 3.8], ["pep", -0.20, 0.38, 4.2],
],
[
  ["pep", -0.86, 0.14, 6.5], ["pep", 0.02, 0.74, 6], ["pep", 0.82, 0.46, 5.5],
  ["olive", 0.86, 0.10, 3.2], ["olive", -0.62, 0.52, 3.2],
  ["mush", -0.50, 0.10, 4.6], ["basil", 0.45, 0.10, 4.2],
  ["mush", 0.55, 0.62, 4], ["basil", -0.75, 0.35, 4.2], ["pep", -0.30, 0.42, 5],
],
[
  ["pep", -0.80, 0.14, 5.8], ["pep", 0.05, 0.72, 5.8], ["pep", 0.72, 0.52, 5],
  ["olive", -0.40, 0.40, 2.6], ["olive", 0.55, 0.22, 2.6],
],
];

function slicePath(ctx, F, tipY) {
const W = F.W, top = F.top;
ctx.beginPath();
ctx.moveTo(0, top - 1);
ctx.arcTo(W / 2, top, 0, tipY, F.rT);
ctx.arcTo(0, tipY, -W / 2, top, F.rB);
ctx.arcTo(-W / 2, top, 0, top - 1, F.rT);
ctx.closePath();
}

function uv(F, tipY, u, v) {
const y = F.top + v * (tipY - F.top);
return [u * (F.W / 2) * (1 - v), y];
}

function topping(ctx, R, kind, x, y, r, t, i) {
if (kind === "pep") {
  R.ellipse(ctx, x, y, r, r * 0.92, PEP, { lw: 2 });
  ctx.fillStyle = R.darken(PEP, 0.28);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.7 + i * 0.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(a) * r * 0.42, y + Math.sin(a) * r * 0.42, r * 0.13, 0, TAU);
    ctx.fill();
  }
  R.shine(ctx, x - r * 0.35, y - r * 0.4, r * 0.35, r * 0.18, 0.65);
  ctx.fillStyle = "rgba(255, 245, 157, 0.75)";
  ctx.beginPath();
  ctx.arc(x - r * 0.25, y - r * 0.3, Math.max(0.8, r * 0.18), 0, TAU);
  ctx.fill();
} else if (kind === "olive") {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.arc(x, y, r * 0.42, 0, TAU, true);
  ctx.fillStyle = "#2a2230";
  ctx.fill("evenodd");
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = R.INK;
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  ctx.beginPath();
  ctx.arc(x - r * 0.48, y - r * 0.48, r * 0.2, 0, TAU);
  ctx.fill();
} else if (kind === "jal") {
  R.ellipse(ctx, x, y, r, r, "#5ab84a", { lw: 1.8 });
  R.ellipse(ctx, x, y, r * 0.6, r * 0.6, "#c8ec8a", { line: false, shade: false });
  ctx.fillStyle = "#fff6d0";
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + 0.4;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, r * 0.13, r * 0.08, a, 0, TAU);
    ctx.fill();
  }
} else if (kind === "mush") {
  ctx.save();
  ctx.translate(x, y);
  R.blob(ctx, [
    [-r, 0], [-r * 0.8, -r * 0.7], [0, -r], [r * 0.8, -r * 0.7], [r, 0],
    [r * 0.3, 0.2], [r * 0.3, r * 0.8], [-r * 0.3, r * 0.8], [-r * 0.3, 0.2],
  ], "#f0dcc0", { lw: 1.6 });
  ctx.fillStyle = R.alpha("#c8a888", 0.35);
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.35, r * 0.55, r * 0.25, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
} else if (kind === "basil") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(i * 1.3 + Math.sin(t * 0.05 + i) * 0.08);
  R.blob(ctx, [[-r, 0], [0, -r * 0.5], [r, 0], [0, r * 0.5]], "#3f9a3a", { lw: 1.4 });
  ctx.beginPath();
  ctx.moveTo(-r * 0.8, 0);
  ctx.lineTo(r * 0.8, 0);
  ctx.strokeStyle = "rgba(255,255,255,0.45)";
  ctx.lineWidth = 0.8;
  ctx.stroke();
  ctx.restore();
}
}

function drip(ctx, R, x, y, len, w, lean, color, t, i, fillOnly) {
const ex = x + lean;
const ey = y + len;
const up = len < 0;
const br = Math.max(0.8, w * 0.62);
ctx.beginPath();
ctx.moveTo(x - w * 1.3, y - 5);
ctx.quadraticCurveTo(x - w * 0.35, y + len * 0.25, ex - br * 0.8, ey - (up ? -1 : 1) * br * 0.4);
ctx.arc(ex, ey, br, Math.PI + 0.2 * (up ? -1 : 1), -0.2 * (up ? -1 : 1), !up);
ctx.quadraticCurveTo(x + w * 0.35, y + len * 0.25, x + w * 1.3, y - 5);
ctx.closePath();
ctx.fillStyle = color;
ctx.fill();
if (fillOnly) return;
ctx.lineWidth = R.LINE * 0.8;
ctx.strokeStyle = R.INK;
ctx.lineJoin = "round";
ctx.stroke();
R.shine(ctx, ex - br * 0.35, ey - br * 0.3, br * 0.3, br * 0.18, 0.7);
const life = frac(t * 0.018 + i * 0.37);
if (life > 0.55 && len > 4) {
  const k = (life - 0.55) / 0.45;
  const dy = ey + 4 + k * k * 34;
  ctx.globalAlpha = 1 - k;
  R.ellipse(ctx, ex + lean * 0.2, dy, w * 0.48, w * 0.6, color, { lw: 1.3, shade: false });
  ctx.globalAlpha = 1;
}
}

function cheeseString(ctx, R, x1, y1, x2, y2, sag, color, opt = {}) {
const width = opt.width ?? 2.4;
const tension = clamp(opt.tension ?? 0, 0, 1);
const vibe = (opt.vibe ?? 0) * (1 - tension);
const mx = (x1 + x2) / 2 + Math.sin((opt.t ?? 0) * 0.9) * 3 * vibe;
const my = (y1 + y2) / 2 + sag * (1 - tension * 0.92);
const path = () => { ctx.beginPath(); ctx.moveTo(x1, y1);
                     ctx.quadraticCurveTo(mx, my, x2, y2); };
ctx.lineCap = "round";
path(); ctx.strokeStyle = R.INK;  ctx.lineWidth = width + 2.0; ctx.stroke();
path(); ctx.strokeStyle = color;  ctx.lineWidth = width;       ctx.stroke();
ctx.save(); ctx.globalAlpha = 0.55; // brillo húmedo: mozzarella, no cuerda
ctx.beginPath(); ctx.moveTo(x1, y1 - width * 0.22);
ctx.quadraticCurveTo(mx, my - width * 0.22, x2, y2 - width * 0.22);
ctx.strokeStyle = "#fff8dc"; ctx.lineWidth = Math.max(0.8, width * 0.34);
ctx.stroke(); ctx.restore();
}

function crust(ctx, R, F, c, y0, W, t, gold) {
const h = F.crH;
const pts = [
  [-W / 2, y0 + 4], [-W / 2 - 2.5, y0 - h * 0.45], [-W * 0.42, y0 - h * 0.92],
  [-W * 0.22, y0 - h * 1.05], [0, y0 - h * 0.94], [W * 0.22, y0 - h * 1.06],
  [W * 0.42, y0 - h * 0.92], [W / 2 + 2.5, y0 - h * 0.45], [W / 2, y0 + 4],
  [W * 0.25, y0 + 5.5], [-W * 0.25, y0 + 5.5],
];
R.blob(ctx, pts, c.crust, { lw: R.LINE });

ctx.beginPath();
ctx.moveTo(-W * 0.42, y0 + 1.5);
ctx.quadraticCurveTo(0, y0 + 4.2, W * 0.42, y0 + 1.5);
ctx.strokeStyle = R.alpha(R.darken(c.crust, 0.35), 0.6);
ctx.lineWidth = 1.6;
ctx.stroke();

ctx.save();
ctx.fillStyle = R.alpha(R.darken(c.crust, 0.32), 0.38);
for (let i = 0; i < 6; i++) {
  const x = -W * 0.42 + i * W * 0.17 + Math.sin(i * 3.1) * 2.5;
  ctx.beginPath();
  ctx.ellipse(x, y0 - h * 0.4 + Math.cos(i * 2.3) * 2, 2.5, 1.25, 0.25, 0, TAU);
  ctx.fill();
}
ctx.fillStyle = R.alpha("#fff8e8", gold ? 0.45 : 0.28);
for (let i = 0; i < 4; i++) {
  const x = -W * 0.35 + i * W * 0.22;
  ctx.beginPath();
  ctx.arc(x + Math.sin(i * 2) * 2, y0 - h * 0.65, 1.1, 0, TAU);
  ctx.fill();
}
ctx.restore();

R.shine(ctx, -W * 0.24, y0 - h * 0.72, W * 0.12, h * 0.16, gold ? 0.85 : 0.55);
if (gold) {
  ctx.save();
  ctx.shadowColor = "#fff6c0";
  ctx.shadowBlur = 8;
  R.sparkle(ctx, W * 0.3, y0 - h * 0.72, 2.6 + Math.sin(t * 0.25) * 1.4, "#ffffff");
  R.sparkle(ctx, -W * 0.18, y0 - h * 0.55, 1.8 + Math.cos(t * 0.2) * 1, "#fff8d0");
  ctx.restore();
}
}

function chili(ctx, R, x, y, side, t) {
ctx.save();
ctx.translate(x, y);
ctx.scale(side, 1);
ctx.rotate(Math.sin(t * 0.09) * 0.07);
R.blob(ctx, [[-4, 0], [4, 0], [9, -10], [11, -20], [8, -26], [5, -18], [-1, -8]], "#e8281c", { lw: 2.2 });
R.shine(ctx, 5, -14, 1.2, 4, 0.55);
R.blob(ctx, [[-5, 2], [5, 2], [3, -2], [-3, -2]], "#4aa83a", { lw: 1.8, shade: false });
ctx.restore();
}

function flame(ctx, R, x, y, h, t, i) {
const cu = Math.sin(t * 0.42 + i * 1.7) * 2.2;
for (const [k, col, a] of [[1, "#ff6a1a", 0.92], [0.6, "#ffd23a", 0.96], [0.28, "#fff6c8", 0.85]]) {
  ctx.beginPath();
  ctx.moveTo(x + cu * k, y - h * k);
  ctx.bezierCurveTo(x + 5.2 * k, y - h * 0.5 * k, x + 4.6 * k, y, x, y + 1.6);
  ctx.bezierCurveTo(x - 4.6 * k, y, x - 5.2 * k, y - h * 0.5 * k, x + cu * k, y - h * k);
  ctx.fillStyle = R.alpha(col, a);
  ctx.fill();
}
}

function chefHat(ctx, R, x, y, t, sway) {
ctx.save();
ctx.translate(x, y);
ctx.rotate(-0.08 + sway * 0.06 + Math.sin(t * 0.05) * 0.025);
R.blob(ctx, [
  [-13, 0], [-15, -12], [-20, -20], [-12, -30], [-3, -27],
  [4, -33], [14, -27], [19, -17], [14, -10], [13, 0],
], "#ffffff", { lw: R.LINE });
ctx.fillStyle = "rgba(160,170,200,0.32)";
ctx.beginPath();
ctx.ellipse(6, -18, 5, 8, 0.2, 0, TAU);
ctx.fill();
R.blob(ctx, [[-14, 2], [14, 2], [14, -6], [-14, -6]], "#f2f2f6", { lw: 2.4, shade: false });
ctx.strokeStyle = R.alpha(R.INK, 0.32);
ctx.lineWidth = 1;
for (const lx of [-6, 1, 8]) {
  ctx.beginPath();
  ctx.moveTo(lx, -10);
  ctx.lineTo(lx + 1, -3);
  ctx.stroke();
}
ctx.restore();
}

// Pizza & Frita · signature basil sprig on the crust (forms 1–4).
function basilSprig(ctx, R, x, y, s, t, col, sway) {
ctx.save();
ctx.translate(x, y);
ctx.scale(s, s);
ctx.rotate(-0.35 + Math.sin(t * 0.06) * 0.08 + (sway || 0) * 0.08);
for (const [a, l] of [[-0.55, 8.5], [0.35, 7.5], [-0.05, 9.5]]) {
  ctx.save();
  ctx.rotate(a);
  R.blob(ctx, [[0, 0], [-3.2, -l * 0.45], [0, -l], [3.2, -l * 0.45]], col, { lw: 1.7, shade: false });
  ctx.strokeStyle = R.alpha("#e8ffd8", 0.55); ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.moveTo(0, -1); ctx.lineTo(0, -l * 0.8); ctx.stroke();
  ctx.restore();
}
ctx.restore();
}

// Volcanic crust: glowing magma fissures across the charred rim.
function lavaCracks(ctx, R, W, h, t, c) {
ctx.save();
ctx.lineCap = "round";
const pulse = 0.65 + 0.35 * Math.sin(t * 0.1);
for (const [lw, col, a] of [[3.4, c.lava, 0.75 * pulse], [1.3, c.lavaHot, pulse]]) {
  ctx.strokeStyle = R.alpha(col, a); ctx.lineWidth = lw;
  ctx.beginPath();
  ctx.moveTo(-W * 0.4, -h * 0.5); ctx.lineTo(-W * 0.26, -h * 0.72); ctx.lineTo(-W * 0.12, -h * 0.42);
  ctx.moveTo(W * 0.02, -h * 0.82); ctx.lineTo(W * 0.12, -h * 0.5); ctx.lineTo(W * 0.3, -h * 0.68); ctx.lineTo(W * 0.4, -h * 0.4);
  ctx.stroke();
}
ctx.restore();
}

// Volcanic smoke: three soft puffs rising from the crust (deterministic).
function volcanicSmoke(ctx, R, F, t, reduced) {
ctx.save();
for (let i = 0; i < 3; i++) {
  const life = reduced ? 0.35 + i * 0.2 : frac(t * 0.008 + i / 3);
  const x = (i - 1) * F.W * 0.22 + Math.sin(life * 5 + i) * 4;
  const y = F.top - F.crH - 4 - life * 30;
  ctx.globalAlpha = (1 - life) * 0.42;
  ctx.fillStyle = i % 2 ? "#6a5a5a" : "#8a7a76";
  ctx.beginPath(); ctx.arc(x, y, 5 + life * 9, 0, TAU); ctx.fill();
}
ctx.restore();
}

/**
 * V319: elastic oven acting is purely visual and uses the existing
 * bounded cast phase. It cannot alter hits, camera, physics or U choice.
 */
export function pizzaOvenActing(pose={}) {
  if(pose.state!=="cast"||![2,3].includes(pose.castSlot))return null;
  const unit=n=>typeof n==="number"&&Number.isFinite(n)?clamp(n,0,1):0;
  const k=unit(pose.cast);
  const prep=seg(k,.04,.31),hit=seg(k,.31,.52),rest=seg(k,.76,1);
  const load=prep*(1-hit),burst=hit*(1-rest);
  return Object.freeze({
    slot:pose.castSlot,k,load,burst,recovery:rest,
    squash:1+.16*load-.11*burst,stretch:1-.14*load+.18*burst,
    tilt:-.2*load+.27*burst,
    cheese:pose.castSlot===2?.15*load+.8*burst:.2*load+.95*burst,
    offer:pose.castSlot===3?burst:0
  });
}

// Stage-only elastic acting modifies the ORIGINAL slice, toppings, connected
// arms, real shoes and cheese strings in one coherent local coordinate space.
export function pizzaWelcomeAnatomy(pose={},form=0){
 const neutral=Object.freeze({active:false,x:1,y:1,roll:0,hip:0,lift:0,
  armFront:0,armBack:0,legFront:0,legBack:0,look:0,cheese:0});
 const w=pose.pizzaWelcome;
 if(!w||w.reduced||pose.reduceMotion||(pose.state||"idle")!=="idle")return neutral;
 const unit=v=>Number.isFinite(v)?clamp(v,0,1):0;
 const f=Number.isFinite(form)?clamp(Math.round(form),0,4):0;
 const breath=(unit(w.breath)-.5)*2;
 const melody=unit(w.melody),spark=unit(w.spark),dino=unit(w.dino);
 // Dough flexes generously as a tiny slice and moves more deliberately
 // once heavy with toppings and magical final-form accessories.
 const elasticity=[.047,.040,.036,.030,.027][f];
 const pressure=melody*.018+spark*.047-dino*.052;
 return Object.freeze({
  active:true,
  x:1+breath*elasticity+pressure,
  y:1-breath*elasticity*.67-pressure*.62,
  roll:breath*.025+melody*.075-spark*.14+dino*.11,
  hip:melody*.55-spark*1.30+dino*.85,
  lift:breath*.35-melody*.60+spark*1.80+dino*1.50,
  armFront:melody*.35+spark*.76+dino*.94,
  armBack:-melody*.28-spark*.48+dino*.57,
  legFront:melody*.12+spark*.35+dino*.33,
  legBack:-melody*.09-spark*.31-dino*.29,
  look:-melody*.16+spark*.28+dino*.35,
  cheese:clamp(melody*.10+spark*.23+dino*.27,0,1)
 });
}

// ohana-841 · Queso visible: un solo número (pose.pizzaTemp) entra al arte;
// todo lo demás se deriva continuo (cruzar 70 no hace pop). Sin temp
// (selector, evo-cine) default tibio 35: el cuerpo nunca rompe sin kit.
export const PIZZA_CHEESE = Object.freeze({
  tempDefault: 35, coldMax: 29, hotMin: 70, burnAt: 100, steamFrom: 55,
  bubbleCount: 7, bubblePeriodCold: 144, bubblePeriodHot: 42,
  stringWidthCold: 2.4, stringWidthHot: 4.6, sagCold: 2, sagHot: 9,
  dripLenCold: 0.55, dripLenHot: 1.35,
  toastColor: "#a54b25", charColor: "#3a1c10", steamColor: "#fff6e8",
  miniPx: 40, midPx: 72,
});
export const BUBBLE_SITES = Object.freeze([[-0.62,0.18],[0.58,0.16],[-0.78,0.44],[0.80,0.46],[-0.42,0.68],[0.46,0.70],[0.02,0.86]]);
export function pizzaCheeseVisual(pose = {}) {
  const raw = Number(pose.pizzaTemp);
  const temp = clamp(Number.isFinite(raw) ? raw : PIZZA_CHEESE.tempDefault, 0, 100);
  const melt = seg(temp, 15, 75), toast = seg(temp, 35, 85);
  const char = seg(temp, 90, 100), steam = seg(temp, PIZZA_CHEESE.steamFrom, 90);
  const px = Number(pose.pizzaPx);
  const lod = Number.isFinite(px) && px < PIZZA_CHEESE.miniPx ? "mini"
            : Number.isFinite(px) && px < PIZZA_CHEESE.midPx ? "mid" : "full";
  return Object.freeze({
    temp, melt, toast, char, steam, lod,
    zone: temp >= 100 ? "burn" : temp >= 70 ? "hot" : temp >= 30 ? "warm" : "cold",
    bubblePeriod: lerp(PIZZA_CHEESE.bubblePeriodCold, PIZZA_CHEESE.bubblePeriodHot, melt),
    bubbleAlpha: 0.18 + 0.57 * melt,
    stringWidth: lerp(PIZZA_CHEESE.stringWidthCold, PIZZA_CHEESE.stringWidthHot, melt),
    stringSag: lerp(PIZZA_CHEESE.sagCold, PIZZA_CHEESE.sagHot, melt),
    dripLenK: lerp(PIZZA_CHEESE.dripLenCold, PIZZA_CHEESE.dripLenHot, melt),
    dripWidth: lerp(3.0, 4.6, melt),
    squashK: lerp(0.4, 1.15, seg(temp, 0, 70)),
    crustDroop: (1 - melt) * 0.5, basilDroop: 1 - melt,
    frozen: pose.reduceMotion === true,
  });
}
// Vapor firma en S: nace a 55, voluta continua (nunca sal de Frita).
function cheeseSteam(ctx, R, F, t, ch, boost = 0) {
  const amount = clamp(ch.steam + boost, 0, 1);
  if (amount <= 0.02) return;
  const n = ch.lod === "mini" ? 1 : ch.lod === "mid" ? 2 : 3;
  ctx.save(); ctx.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const life = ch.frozen ? 0.3 + i * 0.25 : frac(t / 90 + i / n);
    const x0 = (i - (n - 1) / 2) * F.W * 0.28;
    const y0 = F.top - F.crH - 2 - life * 30;
    const sway = Math.sin(life * Math.PI * 2 + i * 2.1) * 5;
    ctx.globalAlpha = amount * 0.5 * Math.sin(Math.PI * life);
    ctx.strokeStyle = R.mix(PIZZA_CHEESE.steamColor, "#6a5a5a", ch.char);
    ctx.lineWidth = (ch.lod === "mini" ? 5 : 3.4) + life * 2.4;
    ctx.beginPath(); ctx.moveTo(x0, y0 + 14);
    ctx.bezierCurveTo(x0 + sway, y0 + 8, x0 - sway, y0 + 2, x0 + sway * 0.6, y0 - 6);
    ctx.stroke();
  }
  ctx.restore();
}

function params(pose, f) {
const st = pose.state;
const t = pose.t;
const P = {
  roll: Math.sin(t * 0.04) * 0.025,
  bx: 0,
  lift: 0,
  sx: 1,
  sy: 1,
  legF: [0.1, 2],
  legB: [-0.1, -2],
  armF: { ang: 0.95 + pose.breath * 0.1, bend: 3 },
  armB: { ang: -0.95 - pose.breath * 0.1, bend: -3 },
  mood: "normal",
  mouth: "smile",
  dripK: 1 - pose.bounce * 1.1,
  strings: 0,
  fx: null,
  look: 0,
  glow: 0,
};
const heavy = f >= 3;

if (st === "run") {
  const ph = pose.phase;
  const s = Math.sin(ph);
  // Un triángulo de pizza se balancea suave: lean leve, sin giro completo de eje.
  // roll máximo ±3.4° (0.06 rad) para que la punta señale siempre hacia arriba.
  P.roll = s * 0.06;
  P.bx = s * 2.2;
  P.lift = -Math.abs(Math.cos(ph)) * 3.6;
  P.legF = [Math.max(0, s) * 0.85 - 0.1, 3];
  P.legB = [Math.max(0, -s) * 0.85 - 0.1, 3];
  P.armF = { ang: 1.25 + s * 0.55, bend: 4 };
  P.armB = { ang: -1.25 + s * 0.55, bend: -4 };
  P.mouth = "open";
  P.strings = Math.min(1, Math.abs(pose.sway) + pose.speed * 0.65);
  // elastic dough: stretch on the push, squash on contact
  const c2 = Math.abs(Math.cos(ph));
  P.sy = 1 + 0.07 * c2 - 0.05 * (1 - c2);
  P.sx = 1 - 0.05 * c2 + 0.05 * (1 - c2);
} else if (st === "jump") {
  P.legF = [0.95, 4];
  P.legB = [0.55, 4];
  P.armF = { ang: 2.65, bend: 4 };
  P.armB = { ang: -2.65, bend: -4 };
  P.mouth = "open";
  P.strings = 0.85;
  P.lift = -2;
} else if (st === "fall" || st === "glide") {
  P.legF = [0.16 + Math.sin(t * 0.18) * 0.12, -3];
  P.legB = [-0.38 - Math.sin(t * 0.18) * 0.12, 3];
  P.armF = { ang: 2.05 + Math.sin(t * 0.4) * 0.32, bend: 3 };
  P.armB = { ang: -2.05 - Math.sin(t * 0.4 + 1) * 0.32, bend: -3 };
  if (st === "glide") {
    P.armF.ang = 1.65;
    P.armB.ang = -1.65;
  }
  P.mouth = "o";
  P.strings = 0.65;
} else if (st === "attack") {
  const k = pose.atk;
  const ant = seg(k, 0, 0.28);
  const hit = seg(k, 0.28, 0.52);
  const rec = seg(k, 0.62, 1);
  P.mood = "angry";
  P.mouth = hit > 0.45 && rec < 0.55 ? "grin" : "open";
  if (!heavy) {
    P.roll = -0.14 * ant + 0.32 * hit - 0.18 * rec;
    P.bx = 6 * hit - 5 * rec;
    P.armF = { ang: 0.4 - 2.4 * ant + 4.2 * hit - 1.7 * rec, bend: 5 - 8 * hit, len: 1 + 0.28 * hit };
    P.armB = { ang: -0.85, bend: -3 };
    P.legF = [0.45 * hit, 2];
    P.legB = [-0.45 * hit, -2];
    if (hit > 0.25 && rec < 0.85) P.fx = { kind: "slap", k: hit * (1 - rec) };
  } else {
    P.roll = -0.24 * ant + 0.78 * hit - 0.55 * rec;
    P.bx = 5 * hit - 4 * rec;
    P.armF = { ang: -0.85 * hit, bend: 3 };
    P.armB = { ang: -1.5 * hit - 0.4, bend: -3 };
    P.legF = [0.55 * hit, 3];
    P.legB = [-0.65 * hit, -3];
    if (hit > 0.35 && rec < 0.85) P.fx = { kind: "bonk", k: hit * (1 - rec) };
  }
} else if (st === "cast") {
  const k = pose.cast;
  const slot = pose.castSlot;
  if (slot === 0) {
    const wind = seg(k, 0, 0.32);
    const thr = seg(k, 0.32, 0.55);
    P.roll = -0.18 * wind + 0.28 * thr;
    P.armF = { ang: -2.0 * wind + 3.4 * thr + 0.35, bend: 3 - 6.5 * thr };
    P.armB = { ang: 0.9 * wind - 0.85, bend: -3 };
    P.fx = { kind: "disc", k: thr, t: k };
    P.mood = "angry";
    P.mouth = thr > 0.45 ? "grin" : "flat";
    P.legF = [0.4 * thr, 2];
    P.legB = [-0.4 * thr, -2];
  } else if (slot === 1) {
    P.roll = 0.1;
    P.armF = null;
    P.armB = { ang: -1.05, bend: -3 };
    P.fx = { kind: "lasso", k };
    P.mood = "normal";
    P.mouth = "open";
    P.legF = [0.4, 2];
    P.legB = [-0.4, -2];
    P.strings = 0.4 + k * 0.5;
  } else if (slot === 2) {
    // L · oven bracing: squash the dough, open the crust, rebound.
    const a=pizzaOvenActing({...pose,state:"cast"});
    P.sx=a.squash;P.sy=a.stretch;P.roll=a.tilt;
    P.bx=-3*a.load+5*a.burst;P.lift=2.4*a.load-3.5*a.burst;
    P.armF={ang:.25+.85*a.load+1.5*a.burst,bend:5};
    P.armB={ang:-.25-.85*a.load-1.5*a.burst,bend:-5};
    P.legF=[-.44*a.load+.45*a.burst,2+2*a.load];
    P.legB=[.37*a.load-.42*a.burst,-2-2*a.load];
    P.glow=.17*a.load+.88*a.burst;
    P.fx=a.burst>.025?{kind:"oven",k:a.burst}:null;
    P.mood=a.burst>.2?"angry":"normal";
    P.mouth=a.burst>.2?"roar":"o";
    P.dripK=1+.7*a.burst;P.strings=a.cheese;
  } else {
    // U · offer a warm slice to the chosen ally, normally Yomi.
    // This cannot introduce a second oven hit.
    const a=pizzaOvenActing({...pose,state:"cast"});
    P.sx=a.squash;P.sy=a.stretch;P.roll=a.tilt;
    P.bx=1.6*a.offer;P.lift=1.2*a.load-2*a.offer;
    P.armF={ang:.5+2.2*a.offer,bend:3,len:1+.19*a.offer};
    P.armB={ang:-.5-1.5*a.offer,bend:-4};
    P.legF=[-.25*a.load+.35*a.offer,3];
    P.legB=[.23*a.load-.3*a.offer,-3];
    P.glow=.12+.25*a.offer;P.strings=a.cheese;
    P.mood="happy";P.mouth=a.offer>.2?"grin":"smile";
    P.dripK=1+.45*a.offer;P.fx=null;
  }
} else if (st === "hurt") {
  P.roll = -.34*(pose.hurt||.5);
  P.bx = -5*(pose.hurt||.5);
  P.armF = { ang: 2.35, bend: 4 };
  P.armB = { ang: -2.45, bend: -4 };
  P.legF = [.65*(pose.hurt||.5), 3];
  P.legB = [-.3*(pose.hurt||.5), -2];
  P.mood = "hurt";
  P.mouth = "o";
  P.dripK = -0.85;
  P.fx = { kind: "splash" };
} else if (st === "wall") {
  P.roll = 0.12;
  P.wall = true;
  P.mouth = "flat";
} else if (st === "dead") {
  P.dead = true;
  P.mood = "dead";
  P.mouth = "o";
} else if (st === "victory") {
  const j = Math.abs(Math.sin(t * 0.09));
  P.lift = -j * 17;
  P.roll = Math.sin(t * 0.09) * 0.07;
  // every second hop is a pizzaiolo spin that throws basil confetti
  if (Math.floor(t * 0.09 / Math.PI) % 2 === 1) P.spin = Math.cos(frac(t * 0.09 / Math.PI) * TAU);
  P.sprinkle = 0.75 * j;
  P.armF = { ang: 2.85, bend: 3 };
  P.armB = { ang: -2.85, bend: -3 };
  P.legF = [0.75 * j, 4];
  P.legB = [0.35 * j, 4];
  P.mood = "happy";
  P.mouth = "grin";
  P.dripK = 1 - Math.cos(t * 0.18) * 1.7;
  P.fx = { kind: "victory", j };
}

if (pose.move === "bounce") {
  const q = clamp(-pose.vy * 0.3 + Math.sin(t * 0.35) * 0.1, -0.3, 0.3);
  P.sx = 1 - q;
  P.sy = 1 + q;
  if (st !== "cast" && st !== "attack") {
    P.armF = { ang: 1.95, bend: 3 };
    P.armB = { ang: -1.95, bend: -3 };
    P.legF = [0.28, 2];
    P.legB = [-0.28, -2];
    P.mood = "happy";
    P.mouth = "open";
  }
  P.bounceFx = { q };
}

if (st === "idle" && pose.flourish > 0) {
  const k = pose.flourish;
  const n = (pose.flourishN || 0) % 4;
  const b = Math.sin(k * Math.PI);
  if (n === 0) {
    P.drool = k < 0.55 ? seg(k, 0.05, 0.5) : 1 - seg(k, 0.6, 0.85);
    P.mood = k < 0.55 ? "normal" : "closed";
    P.mouth = k < 0.55 ? "open" : k < 0.85 ? "o" : "smile";
    P.armF = { ang: 0.95, bend: 4 };
    P.dripK = 1.35 + b * 0.85;
  } else if (n === 1) {
    P.spin = Math.cos(k * TAU * 2);
    P.lift = -b * 11;
    P.armF = { ang: 2.85, bend: 2 };
    P.armB = { ang: -2.85, bend: -2 };
    P.mood = "happy";
    P.mouth = "open";
    P.dripK = -0.65 * b + 1 - b;
  } else if (n === 2) {
    P.armF = { ang: 2.95, bend: -3, len: 1.12 };
    P.sprinkle = b;
    P.look = -0.65;
    P.mood = "happy";
    P.mouth = "smile";
    P.roll = -0.06 * b;
  } else {
    // V55: a pepperoni escapes; Pizza catches it with a stretchy cheese thread.
    const toss = seg(k, 0.08, 0.34), catchK = seg(k, 0.55, 0.88);
    P.armF = { ang: 1.05 + toss * 1.70 - catchK * 1.45, bend: 3 };
    P.armB = { ang: -0.65 - b * 1.1, bend: -3 };
    P.roll = -0.12 * b + catchK * 0.11;
    P.lift = -b * 3;
    P.mood = catchK > .72 ? "happy" : toss > .52 ? "angry" : "normal";
    P.mouth = catchK > .72 ? "grin" : "o";
    P.look = -.45 * b;
    P.gag = k;
    P.dripK = 1 + .4 * b;
  }
}

if (st === "idle" && !(pose.flourish > 0) && P.sx === 1 && P.sy === 1) {
  // elastic idle: the dough breathes (squash & stretch), unlike Frita's crisp stance
  P.sy = 1 + pose.breath * 0.045;
  P.sx = 1 - pose.breath * 0.035;
}

if (pose.land > 0.05) {
  const L = pose.land;
  P.sx = lerp(P.sx, 1.12, L);
  P.sy = lerp(P.sy, 0.88, L);
}

// ohana-841: el queso manda en squash/drips/tensión (antes de welcome).
const cheese = pizzaCheeseVisual(pose);
P.cheese = cheese;
P.sx = 1 + (P.sx - 1) * cheese.squashK;
P.sy = 1 + (P.sy - 1) * cheese.squashK;
P.dripK *= cheese.dripLenK;
P.cheeseTension = st === "attack" ? seg(pose.atk, 0.28, 0.52) * (1 - seg(pose.atk, 0.62, 1))
  : st === "cast" && pose.castSlot === 1 ? 0.85
  : st === "cast" && pose.castSlot === 2 ? 0.7
  : st === "run" ? 0.25 + 0.45 * Math.min(1, pose.speed || 0)
  : st === "jump" ? 0.3 : st === "fall" ? 0.15 : 0;
P.cheeseVibe = st === "attack" ? seg(pose.atk, 0.62, 1) * (1 - seg(pose.atk, 0.62, 1)) * 4 : 0;
P.steamBoost = st === "cast" && pose.castSlot === 2 ? 0.6 : 0;

// V347: only an intro dummy directs Pizza's original elastic crust,
// cheese, connected arms and planted shoes. Outside the intro the original
// attack/oven/pepperoni form logic remains untouched.
const welcome=pose.pizzaWelcome;
if(welcome && st!=="dead" && st!=="hurt"){
 const unit=v=>Number.isFinite(v)?clamp(v,0,1):0;
 const sniff=unit(welcome.sniff),spring=unit(welcome.spring),
   stretch=unit(welcome.stretch),caught=unit(welcome.catch),
   flourish=unit(welcome.flourish);
 const baseArmF=P.armF||{ang:.5,bend:3},baseArmB=P.armB||{ang:-.5,bend:-3};
 // Soft dough contracts under weight, then recovers; mozzarella follows.
 P.sx=clamp(P.sx+sniff*.06+spring*.17-stretch*.11+caught*.11+flourish*.04,.64,1.45);
 P.sy=clamp(P.sy-sniff*.05-spring*.15+stretch*.19-caught*.08+flourish*.04,.66,1.48);
 P.roll+=sniff*(-.09)+spring*.16-stretch*(-.23)+caught*.20+flourish*.13;
 P.bx+=spring*2.6-stretch*1.7+caught*3.4;
 P.lift+=sniff*.4+spring*2.1+stretch*(-1.7)+caught*1.0-flourish*2.2;
 P.legF=[P.legF[0]-spring*.27+caught*.33+flourish*.28,
   P.legF[1]+spring*1.2+caught*.7];
 P.legB=[P.legB[0]+spring*.24-caught*.31-flourish*.26,
   P.legB[1]-spring*1.0+caught*.5];
 P.armF={...baseArmF,ang:baseArmF.ang+sniff*.35+spring*.43+
   stretch*1.46-caught*.88+flourish*1.21,bend:(baseArmF.bend||0)+stretch*1.5};
 P.armB={...baseArmB,ang:baseArmB.ang-sniff*.23-spring*.39-
   stretch*.83+caught*.58+flourish*.91};
 P.dripK+=spring*.33+stretch*.74+caught*.48;
 P.strings=Math.max(P.strings,unit(welcome.cheese),stretch*.94);
 P.glow=Math.max(P.glow,.07+stretch*.18+flourish*.25);
 P.look+=sniff*(-.23)+stretch*.17-caught*.4;
 if(sniff>.20){P.mood="normal";P.mouth="o";}
 if(spring>.20){P.mood="happy";P.mouth="open";}
 if(stretch>.20){P.mood="angry";P.mouth="open";}
 if(caught>.20){P.mood="happy";P.mouth="o";}
 if(flourish>.20){P.mood="happy";P.mouth="grin";}
}
const life=pizzaWelcomeAnatomy(pose,f);
if(life.active){
 // Whole-slice geometry stays continuous: cheese/drips and real limb roots
 // are composed through the SAME transform, never separate screen sprites.
 P.sx=clamp(P.sx*life.x,.72,1.35);
 P.sy=clamp(P.sy*life.y,.72,1.35);
 P.roll+=life.roll;P.bx+=life.hip;P.lift+=life.lift;
 P.legF=[P.legF[0]+life.legFront,P.legF[1]];
 P.legB=[P.legB[0]+life.legBack,P.legB[1]];
 P.armF={...P.armF,ang:P.armF.ang+life.armFront};
 P.armB={...P.armB,ang:P.armB.ang+life.armBack};
 P.look+=life.look;
 P.strings=Math.max(P.strings,life.cheese);
 P.dripK+=life.cheese*.24;
 const w=pose.pizzaWelcome;
 if((w.spark||0)>.44){P.mood="hurt";P.mouth="o";}
 else if((w.dino||0)>.44){P.mood="happy";P.mouth="open";}
 else if((w.melody||0)>.44){P.mood="happy";P.mouth="smile";}
}
return P;
}

function faceDraw(ctx, R, pose, P, F, tipY, f) {
const [cx, cy] = uv(F, tipY, 0.12, F.fv);
const er = F.er;
const e1 = [cx - er * 1.05, cy];
const e2 = [cx + er * 1.25, cy - 0.5];
const iris = f === 4 ? "#d08a10" : f === 2 ? "#7a2a10" : "#5a3418";
const look = { x: 1, y: P.look || (pose.look && pose.look.y) || 0 };
const pz = { ...pose, look };

if (P.mood === "dead") {
  for (const [ex, ey] of [e1, e2]) {
    ctx.beginPath();
    ctx.moveTo(ex - er * 0.6, ey - er * 0.6);
    ctx.lineTo(ex + er * 0.6, ey + er * 0.6);
    ctx.moveTo(ex + er * 0.6, ey - er * 0.6);
    ctx.lineTo(ex - er * 0.6, ey + er * 0.6);
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = R.INK;
    ctx.lineCap = "round";
    ctx.stroke();
  }
} else {
  const m = P.mood === "hurt" ? "closed" : P.mood;
  R.eye(ctx, e1[0], e1[1], er, pz, { iris, mood: m, lash: f === 0 });
  R.eye(ctx, e2[0], e2[1], er * 0.88, pz, { iris, mood: m });
  if (P.mood === "hurt") {
    ctx.beginPath();
    ctx.moveTo(e1[0] - er, e1[1] - er * 1.3);
    ctx.lineTo(e1[0] + er * 0.6, e1[1] - er * 0.9);
    ctx.moveTo(e2[0] + er, e2[1] - er * 1.3);
    ctx.lineTo(e2[0] - er * 0.5, e2[1] - er * 0.9);
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = R.INK;
    ctx.stroke();
  }
  if (f === 2 && P.mood === "normal") {
    ctx.beginPath();
    ctx.moveTo(e1[0] - er * 0.8, e1[1] - er * 1.4);
    ctx.lineTo(e1[0] + er * 0.6, e1[1] - er * 1.15);
    ctx.moveTo(e2[0] + er * 0.8, e2[1] - er * 1.35);
    ctx.lineTo(e2[0] - er * 0.5, e2[1] - er * 1.15);
    ctx.lineWidth = 2;
    ctx.strokeStyle = R.INK;
    ctx.lineCap = "round";
    ctx.stroke();
  }
}

R.blush(ctx, e1[0] - er * 0.4, cy + er * 1.3, er * 0.55, f === 2 ? "#ff3a2a" : "#ff7aa0");
R.blush(ctx, e2[0] + er * 0.5, cy + er * 1.25, er * 0.45, f === 2 ? "#ff3a2a" : "#ff7aa0");
const mm = P.mouth === "smile" && f === 2 ? "fang" : P.mouth;
R.mouth(ctx, cx + er * 0.15, cy + er * 1.55, f === 0 ? 8 : 7.5, mm);
}

function orbit(ctx, R, F, t, front) {
for (let i = 0; i < 4; i++) {
  const a = t * 0.065 + (i * TAU) / 4;
  const z = Math.sin(a);
  if ((z > 0) !== front) continue;
  const x = Math.cos(a) * F.W * 0.74;
  const y = -52 + z * 12 + Math.sin(a * 2) * 4;
  const s = 0.72 + z * 0.22;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.shadowColor = "#ff6a1a";
  ctx.shadowBlur = 8;
  R.ellipse(ctx, 0, 0, 6.2, 5.7, PEP_GOD, { lw: 2 });
  ctx.restore();
  ctx.fillStyle = R.darken(PEP, 0.28);
  ctx.beginPath();
  ctx.arc(x + 1.4 * s, y - 1 * s, 1.05 * s, 0, TAU);
  ctx.fill();
  R.shine(ctx, x - 2 * s, y - 2 * s, 1.7 * s, 0.95 * s, 0.75);
}
}

function fx(ctx, R, P, F, tipY, hand, t, c, shX, shY) {
if (P.sprinkle > 0 && hand) {
  for (let i = 0; i < 14; i++) {
    const life = frac(t * 0.03 + i * 0.071);
    const x = hand[0] - 4 - life * 16 + (frac(i * 0.37) - 0.5) * 22;
    const y = hand[1] + 4 + life * 42;
    ctx.save();
    ctx.globalAlpha = P.sprinkle * (1 - life * 0.72);
    ctx.translate(x, y);
    ctx.rotate(i + t * 0.15);
    ctx.beginPath();
    ctx.ellipse(0, 0, 2.7, 1.55, 0, 0, TAU);
    ctx.fillStyle = i % 3 ? "#5ab84a" : "#2f8a2a";
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = R.INK;
    ctx.stroke();
    ctx.restore();
  }
}

if (P.bounceFx) {
  // Elastic landing: the cheese stretches down to the actual impact footprint.
  const k = clamp(Math.abs(P.bounceFx.q) * 3.2, 0, 1);
  ctx.save();ctx.lineCap = "round";
  for(let i=-1;i<=1;i++){
    const x=i*(11+k*4);
    ctx.globalAlpha=.38+.34*k;
    ctx.strokeStyle=i===0?"#fff3bc":"#ffb54d";
    ctx.lineWidth=2.2-k*.4;
    ctx.beginPath();ctx.moveTo(x,-3);ctx.quadraticCurveTo(x+i*7,7+k*5,x+i*(7+k*4),11+k*6);ctx.stroke();
  }
  ctx.globalAlpha=.32*k;ctx.strokeStyle="#ffdf87";ctx.lineWidth=1.5;
  ctx.beginPath();ctx.ellipse(0,4,19+k*14,3.5+k*1.5,0,0,TAU);ctx.stroke();
  ctx.restore();
}

const e = P.fx;

if (!e) return;

if (e.kind === "slap" && hand) {
  ctx.save();
  ctx.globalAlpha = e.k;
  R.star(ctx, hand[0] + 8, hand[1] - 2, 7 + e.k * 5.5, "#fff6a8", { points: 6, inner: 0.5, lw: 2 });
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const a = -0.65 + i * 0.65;
    ctx.beginPath();
    ctx.moveTo(hand[0] + 12 + Math.cos(a) * 8, hand[1] + Math.sin(a) * 8);
    ctx.lineTo(hand[0] + 12 + Math.cos(a) * 16, hand[1] + Math.sin(a) * 16);
    ctx.stroke();
  }
  ctx.restore();
} else if (e.kind === "bonk") {
  ctx.save();
  ctx.globalAlpha = e.k;
  const x = F.W * 0.52 + 6;
  const y = F.top - 4;
  R.star(ctx, x, y, 10 + e.k * 6, "#fff6a8", { points: 7, inner: 0.48, lw: 2 });
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(-F.W * 0.52 - 4, F.top + i * 8);
    ctx.lineTo(-F.W * 0.52 - 15, F.top + 6 + i * 9);
    ctx.stroke();
  }
  ctx.restore();
} else if (e.kind === "disc" && hand) {
  if (e.k < 0.48) {
    R.ellipse(ctx, hand[0], hand[1] - 3, 6.2, 5.6, PEP, { lw: 2 });
    R.shine(ctx, hand[0] - 2, hand[1] - 5, 2, 1.2, 0.7);
  } else {
    const d = (e.t - 0.42) * 140;
    const x = hand[0] + 6 + d;
    const y = hand[1] - 6 - d * 0.12;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.52);
    ctx.rotate(t * 0.9);
    R.ellipse(ctx, 0, 0, 8.5, 8.5, PEP, { lw: 2.4 });
    ctx.fillStyle = R.darken(PEP, 0.28);
    for (let k = 0; k < 3; k++) {
      ctx.beginPath();
      ctx.arc(Math.cos(k * 2.1) * 4.2, Math.sin(k * 2.1) * 4.2, 1.3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 1.7;
    ctx.lineCap = "round";
    for (const dy of [-5, 0, 5]) {
      ctx.beginPath();
      ctx.moveTo(x - 14, y + dy);
      ctx.lineTo(x - 24 - Math.abs(dy), y + dy);
      ctx.stroke();
    }
    ctx.restore();
  }
} else if (e.kind === "lasso") {
  const reach = 22 + seg(e.k, 0, 0.55) * 54;
  const ex = shX + reach;
  const ey = shY - 12 - reach * 0.28;
  ctx.save();
  ctx.lineCap = "round";
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(shX, shY);
    ctx.bezierCurveTo(
      shX + reach * 0.28, shY + 12 + Math.sin(t * 0.5) * 6,
      shX + reach * 0.62, ey - 14 + Math.cos(t * 0.5) * 6,
      ex, ey
    );
  };
  path();
  ctx.strokeStyle = R.INK;
  ctx.lineWidth = 5.2 + R.LINE * 1.4;
  ctx.stroke();
  path();
  ctx.strokeStyle = c.cheese;
  ctx.lineWidth = 5;
  ctx.stroke();
  const lr = 9 + Math.sin(t * 0.42) * 1.8;
  ctx.translate(ex + lr * 0.85, ey - 2);
  ctx.rotate(Math.sin(t * 0.32) * 0.45 - 0.28);
  ctx.beginPath();
  ctx.ellipse(0, 0, lr, lr * 0.58, 0, 0, TAU);
  ctx.strokeStyle = R.INK;
  ctx.lineWidth = 4.2 + R.LINE * 1.2;
  ctx.stroke();
  ctx.strokeStyle = c.cheese;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    const life = frac(t * 0.04 + i * 0.33);
    R.ellipse(
      ctx,
      shX + reach * (0.35 + i * 0.22),
      shY + 8 + life * 20,
      2.1, 2.5, c.cheese, { lw: 1.2, shade: false }
    );
  }
} else if (e.kind === "oven") {
  ctx.save();
  for (let i = 0; i < 6; i++) {
    const life = frac(t * 0.028 + i * 0.17);
    const x = (i - 2.5) * 11 + Math.sin(t * 0.12 + i) * 5;
    const y = F.top - 12 - life * 38;
    ctx.globalAlpha = (1 - life) * 0.75;
    ctx.fillStyle = i % 2 ? "#ffffff" : "#ffe8c0";
    ctx.beginPath();
    ctx.arc(x, y, 3.2 + life * 7, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 0.75;
  ctx.strokeStyle = "#ff8a3a";
  ctx.lineWidth = 1.9;
  ctx.lineCap = "round";
  for (const side of [-1, 1]) {
    const x0 = side * (F.W * 0.52 + 10);
    ctx.beginPath();
    for (let k = 0; k <= 7; k++) {
      const y = F.top + 8 + k * 7;
      const x = x0 + Math.sin(k * 1.5 + t * 0.45) * 3.5;
      k ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  ctx.shadowColor = "#ff5a1a";
  ctx.shadowBlur = 12;
  R.sparkle(ctx, F.W * 0.42, F.top + 6, 3.2 + Math.sin(t * 0.5) * 1.6, "#ffd23a");
  R.sparkle(ctx, -F.W * 0.35, F.top + 18, 2.4 + Math.cos(t * 0.4) * 1.2, "#ff9a40");
  ctx.restore();
} else if (e.kind === "splash") {
  for (let i = 0; i < 5; i++) {
    const a = 2.15 + i * 0.42;
    R.ellipse(ctx, -F.W * 0.55 + Math.cos(a) * 11, F.top + 28 - i * 8, 2.5, 3.1, c.cheese, { lw: 1.4, shade: false });
  }
} else if (e.kind === "victory") {
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8 + t * 0.045;
    const r = 38 + e.j * 12;
    const x = Math.cos(a) * r;
    const y = -52 + Math.sin(a) * r * 0.78;
    if (i % 2) {
      if (Math.abs(Math.cos(a)) > 0.4) R.ellipse(ctx, x, y, 3.4, 2.7, c.cheese, { lw: 1.5, shade: false });
    } else {
      const tw = Math.sin(t * 0.22 + i);
      if (tw > 0) R.sparkle(ctx, x, y, 2.2 + tw * 3.6, "#fff6c0");
    }
  }
}
}


/**
 * El impulso de Pizza se comunica en masa de queso, no en partículas genéricas.
 * Solo devuelve datos visuales: jamás cambia velocidades, rebotes ni colisiones.
 */
const PIZZA_MOTION_MEDIA = typeof window !== "undefined" && typeof window.matchMedia === "function"
  ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

export function pizzaMomentum(pose) {
  const p = pose || {};
  if (p.reduceMotion || PIZZA_MOTION_MEDIA?.matches) return null;
  const state = p.state || "idle";
  if (state === "dead" || state === "hurt" || p.move === "bounce") return null;
  const norm = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? clamp(n, 0, 1) : 0;
  };
  const land = norm(p.land);
  const run = state === "run" ? norm(p.speed) : 0;
  const turn = state === "run" ? norm(p.turnPulse) : 0;
  const brake = state === "run" ? norm(p.brake) : 0;
  return (land > .03 || run > .35 || turn > .03 || brake > .03)
    ? { land, run, turn, brake } : null;
}

function drawPizzaMomentum(ctx, pose, form, F, t, c) {
  const m = pizzaMomentum(pose);
  if (!m) return;
  const cheese = form === 4 ? "#fff5b8" : c.cheese;
  ctx.save();
  ctx.lineCap = "round";
  if (m.run > .35) {
    // Una carrera deja trocitos de ingrediente y estira un hilo de queso.
    for (let i = 0; i < 3; i++) {
      const life = frac(t * .065 * m.run + i / 3);
      const x = -F.W * .25 - 17 - life * 24;
      const y = -8 - i * 5 - life * 9;
      ctx.globalAlpha = .36 * (1 - life) * m.run;
      ctx.fillStyle = i === 1 ? "#4c9d56" : "#d33c2b";
      ctx.beginPath();
      ctx.ellipse(x, y, 2.2 * (1 - life * .4), 1.8, .4, 0, TAU);
      ctx.fill();
    }
  }
  if (m.land > .03) {
    ctx.globalAlpha = .45 * m.land;
    ctx.strokeStyle = cheese;
    ctx.lineWidth = 2.3;
    ctx.beginPath();
    ctx.ellipse(0, 1.5, 16 + (1 - m.land) * 24, 3 + (1 - m.land) * 2, 0, 0, TAU);
    ctx.stroke();
    // Dos tiras de mozzarella vuelven a la corteza tras aterrizar.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * 12, -2);
      ctx.quadraticCurveTo(side * (18 + 6 * (1 - m.land)), 8, side * (19 + 12 * (1 - m.land)), 3);
      ctx.stroke();
    }
  }
  if (m.turn > .03) {
    // El queso llega tarde a la curva: una estela elástica corta y legible.
    ctx.globalAlpha = .58 * m.turn;
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = cheese;
    ctx.beginPath(); ctx.moveTo(-F.W * .29, -30);
    ctx.bezierCurveTo(-F.W * .48, -25, -F.W * .66 - 11 * m.turn, -4, -F.W * .6 - 20 * m.turn, -10);
    ctx.stroke();
    ctx.lineWidth = 1.2; ctx.strokeStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(-F.W * .35, -28); ctx.lineTo(-F.W * .5, -18); ctx.stroke();
  }
  if (m.brake > .03) {
    // Frenada estilo acordeón con pequeños pliegues de queso fundido.
    ctx.globalAlpha = .48 * m.brake;
    ctx.strokeStyle = cheese;
    ctx.lineWidth = 1.7;
    for (let i = 0; i < 3; i++) {
      const x = -F.W * .2 - 10 - i * 8;
      ctx.beginPath(); ctx.moveTo(x, -2);
      ctx.quadraticCurveTo(x - 4 * m.brake, -10 - 3 * m.brake, x - 7 * m.brake, -2 - i * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function draw(ctx, pose, R) {
const f = clamp(pose.form | 0, 0, 4);
const c = PAL[f];
const F = FORM[f];
const t = pose.t;
const P = params(pose, f);
const tipY = -F.legL;
const W = F.W;

ctx.save();
if (P.dead) {
  ctx.translate(-F.top * 0.5, -W * 0.5 - 4);
  ctx.rotate(-Math.PI / 2);
  ctx.translate(0, F.legL * 0.3);
}
ctx.translate(P.bx, P.lift);
ctx.rotate(P.roll);
if (P.sx !== 1 || P.sy !== 1) ctx.scale(P.sx, P.sy);
// La inercia se dibuja detrás de la masa, sin tocar su física.
drawPizzaMomentum(ctx, pose, f, F, t, c);
if (!P.dead) cheeseSteam(ctx, R, F, t, P.cheese, P.steamBoost); // ohana-841

if (f === 4 && !P.dead) {
  // Volcanic heat: a low magma ring at the feet and smoke rising from the
  // charred crust (the old golden halo made her read like Frita Centella).
  volcanicSmoke(ctx, R, F, t, pose.reduceMotion);
  ctx.save();
  ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 0.09);
  ctx.lineWidth = 3;
  ctx.strokeStyle = c.lava;
  ctx.beginPath();
  ctx.ellipse(0, -1, W * 0.5, 5.5, 0, 0, TAU);
  ctx.stroke();
  ctx.restore();
  orbit(ctx, R, F, t, false);
}

ctx.save();
if (P.spin != null) {
  ctx.translate(0, (F.top + tipY) / 2);
  ctx.scale(Math.max(0.12, Math.abs(P.spin)) * Math.sign(P.spin || 1), 1);
  ctx.translate(0, -(F.top + tipY) / 2);
}

const shV = 0.46;
const shY = F.top + shV * (tipY - F.top);
// Arms fix: the shoulder sits ON the slice edge (not 2 px inside), the idle
// angle opens away from the slanted edge, the arm is baked-crust brown
// (not the cheese-like dough) and ends in a white chef mitt, so the arms
// never melt into the triangle or get swallowed by a portrait outline.
const shX = (W / 2) * (1 - shV) + 1;
const armC = c.arm;
const armW = f === 0 ? 5.2 : 5.8;
const mitt = (f === 0 ? 4.4 : 5) * (f === 3 ? 1.1 : 1);

const drawArm = (sx, sy, A, back) => {
  if (!A) return null;
  const len = F.arm * 1.12 * (A.len || 1);
  return R.swingLimb(ctx, sx, sy, len, A.ang, A.bend, armW, back ? R.darken(armC, 0.15) : armC, { lw: 2.2, hand: mitt, handColor: back ? R.darken(c.mitt, 0.12) : c.mitt });
};
const legC = R.darken(c.dough, 0.08);
let handB = null;
const drawLeg = (x, L, back) => {
  const ex = x + Math.sin(L[0]) * F.legL;
  const ey = tipY + Math.cos(L[0]) * F.legL;
  const mx = x + Math.sin(L[0]) * F.legL * 0.5 + Math.cos(L[0]) * L[1];
  const my = tipY + Math.cos(L[0]) * F.legL * 0.5;
  R.limb(ctx, x, tipY - 4, mx, my, ex, ey, 5, back ? R.darken(legC, 0.15) : legC, { lw: 2.2, hand: false });
  R.ellipse(ctx, ex + 2.2, ey - 1.8, 5, 3.3, back ? R.darken(c.shoe, 0.2) : c.shoe, { lw: 2 });
};

if (P.wall) {
  drawLeg(-4, [-0.2, -2], true);
  R.limb(ctx, -shX, shY, -shX + 10, shY - 18, W / 2 + 6, F.top + 6, armW, R.darken(armC, 0.15), { lw: 2.2, hand: mitt, handColor: R.darken(c.mitt, 0.12) });
} else {
  drawLeg(-4, P.legB, true);
  handB = drawArm(-shX, shY, P.armB, true);
}

if (P.strings > 0.05) {
  for (let i = 0; i < 3; i++) {
    const [x, y] = uv(F, tipY, -1, 0.22 + i * 0.28);
    const L = (12 + i * 7) * P.strings;
    cheeseString(
      ctx, R,
      x + 2, y,
      x - L + pose.sway * 5, y + 5 + pose.bounce * 9 + i * 3,
      5 + Math.sin(t * 0.32 + i) * 2.5,
      c.cheese, { width: P.cheese.stringWidth * 0.8, t }
    );
  }
}

slicePath(ctx, F, tipY);
const baked=ctx.createLinearGradient(-W*.36,F.top,W*.38,tipY);
baked.addColorStop(0,f===4?'#ffd384':'#fff2b9');
baked.addColorStop(.32,c.cheese);
baked.addColorStop(.72,c.cheese);
baked.addColorStop(1,f===4?'#ba431e':'#cc842f');
ctx.fillStyle = baked;
ctx.fill();

ctx.save();
ctx.clip();

ctx.fillStyle = c.sauce;
ctx.beginPath();
ctx.moveTo(-W, F.top - 2);
ctx.lineTo(W, F.top - 2);
for (let i = 0; i <= 10; i++) {
  const x = W / 2 - (i / 10) * W;
  ctx.lineTo(x, F.top + 6 + (i % 2 ? 3.6 : 0) + Math.sin(i * 1.6) * 1.3);
}
ctx.closePath();
ctx.fill();

ctx.lineWidth = 3.5;
ctx.strokeStyle = R.alpha(c.sauce, 0.58 - 0.25 * P.cheese.toast);
slicePath(ctx, F, tipY);
ctx.stroke();
// ohana-841: bordes tostados progresivos + banda negra de quemado ≥90.
ctx.lineWidth = P.cheese.lod === "mini" ? 7 : lerp(2, 7, P.cheese.toast);
ctx.strokeStyle = R.alpha(PIZZA_CHEESE.toastColor, 0.22 + 0.53 * P.cheese.toast);
slicePath(ctx, F, tipY); ctx.stroke();
if (P.cheese.char > 0) {
  ctx.lineWidth = 3.2;
  ctx.strokeStyle = R.alpha(PIZZA_CHEESE.charColor, 0.6 * P.cheese.char);
  slicePath(ctx, F, tipY); ctx.stroke();
}

for (let i = 0; i < 6; i++) {
  const [x, y] = uv(F, tipY, (frac(i * 0.43 + 0.2) - 0.5) * 1.65, 0.16 + frac(i * 0.61) * 0.68);
  ctx.fillStyle = R.alpha(R.darken(c.cheese, 0.28), 0.28);
  ctx.beginPath();
  ctx.ellipse(x, y, 2.5, 1.7, 0, 0, TAU);
  ctx.fill();
}

ctx.fillStyle = R.alpha(R.lighten(c.cheese, f === 4 ? 0.62 : 0.35), 0.55);
ctx.beginPath(); ctx.ellipse(-W * 0.14, F.top + 16, W * 0.16, -F.top * 0.28, -0.25, 0, TAU); ctx.fill();
// ohana-841: 7 burbujas deterministas; ritmo/tamaño/alfa según melt.
{
  const ch = P.cheese;
  const sites = ch.lod === "mini" ? BUBBLE_SITES.filter((_, i) => i % 3 === 0) : BUBBLE_SITES;
  sites.forEach(([u, v], i) => {
    const [bx, by] = uv(F, tipY, u, v);
    const life = ch.frozen ? 0.35 + i * 0.07 : frac(t / ch.bubblePeriod + i * 0.37);
    const swell = Math.sin(Math.PI * Math.min(life / 0.92, 1));
    const r = Math.max(ch.lod === "mini" ? 4.5 : 0,
                       (2.2 + (i % 3) * 0.9) * (0.55 + 0.65 * swell) * (0.7 + 0.5 * ch.melt));
    ctx.save();
    ctx.globalAlpha = ch.bubbleAlpha * (0.35 + 0.65 * swell);
    ctx.fillStyle = f === 4 ? "#7f2c1e" : PIZZA_CHEESE.toastColor;
    ctx.beginPath(); ctx.ellipse(bx, by, r, r * 0.62, -0.4, 0, TAU); ctx.fill();
    ctx.globalAlpha *= 0.8; ctx.fillStyle = "#fff2c0";
    ctx.beginPath(); ctx.ellipse(bx - r * 0.3, by - r * 0.28, r * 0.38, r * 0.2, -0.4, 0, TAU); ctx.fill();
    ctx.restore();
    if (!ch.frozen && ch.melt > 0.65 && i % 3 === 0 && life > 0.92 && ch.lod === "full") {
      const k = (life - 0.92) / 0.08;
      for (let d = -1; d <= 1; d++) {
        ctx.save(); ctx.globalAlpha = (1 - k) * 0.85; ctx.fillStyle = c.cheese;
        ctx.beginPath();
        ctx.arc(bx + d * (3 + k * 5), by - 2 - k * 6 + k * k * 9, 1.6 - k * 0.7, 0, TAU);
        ctx.fill(); ctx.restore();
      }
    }
  });
}

R.shine(ctx, -W * 0.28, F.top + 14, 5.5, 2.5, 0.62);
if (f === 4) {
  // molten cheese: glowing lava veins pulse through the slice
  ctx.strokeStyle = R.alpha(c.lavaHot, 0.55 + 0.3 * Math.sin(t * 0.12));
  ctx.lineWidth = 2.2;
  ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    const [x0, y0] = uv(F, tipY, -0.7 + i * 0.7, 0.18);
    const [x1, y1] = uv(F, tipY, -0.3 + i * 0.3, 0.62);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + (i - 1) * 5, (y0 + y1) / 2, x1, y1); ctx.stroke();
  }
}

TOPS[f].forEach(([kind, u, v, r], i) => {
  const [x, y] = uv(F, tipY, u, v);
  topping(ctx, R, kind, x, y, r, t, i);
});

if (P.glow > 0) {
  ctx.fillStyle = R.alpha("#ff2a10", 0.48 * P.glow + 0.1 * Math.sin(t * 0.6));
  ctx.fillRect(-W, F.top - 10, W * 2, -F.top + 10);
}

ctx.restore(); // clip

slicePath(ctx, F, tipY);
R.paint(ctx, null, { lw: R.LINE });

const dK = P.dripK;
const drips =
  f === 3 ? [[-1, 0.1], [-1, 0.48], [1, 0.2], [1, 0.6], [-1, 0.78], [1, 0.78]] :
  f === 0 ? [[-1, 0.25], [1, 0.5]] :
  [[-1, 0.12], [1, 0.24], [-1, 0.58], [1, 0.7]];
const dripCol = f === 4 ? c.lava : c.cheese;
const dripArgs = drips.map(([side, v], i) => {
  const [x, y] = uv(F, tipY, side, v);
  const base = (5.5 + frac(i * 0.61) * 7.5) * (f === 0 ? 0.78 : 1);
  const len = base * dK + Math.sin(t * 0.07 + i * 1.9) * 1.4;
  const lean = -pose.sway * 5.5 + side * 1.6;
  return [x + side * 0.5, y + 1, len, P.cheese.lod === "mini" ? 5.5 : f === 0 ? 3.3 : P.cheese.dripWidth, lean, dripCol, t, i]; // ohana-841
});
for (const a of dripArgs) drip(ctx, R, ...a, false);
ctx.save();
slicePath(ctx, F, tipY);
ctx.clip();
for (const a of dripArgs) drip(ctx, R, ...a, true);
ctx.restore();

const crY = F.top - 1 + pose.bounce * 1.3 + P.cheese.crustDroop * 3; // ohana-841 gorro caído en frío
ctx.save();
ctx.translate(0, crY);
ctx.rotate(pose.sway * 0.045);
if (f === 3) {
  crust(ctx, R, F, c, -F.crH * 0.92, W * 0.94, t, false);
  crust(ctx, R, F, c, 0, W, t, false);
} else {
  crust(ctx, R, F, c, 0, W, t, false);
}
if (f === 4) lavaCracks(ctx, R, W, F.crH, t, c);
else basilSprig(ctx, R, -W * 0.3, -F.crH * 0.95, f === 3 ? 1.15 : 1, t, c.basil, pose.sway + P.cheese.basilDroop * 0.55); // ohana-841
if (P.glow > 0) {
  ctx.globalAlpha = P.glow * 0.42;
  ctx.fillStyle = "#ff3a10";
  ctx.beginPath();
  ctx.ellipse(0, -F.crH * 0.4, W * 0.56, F.crH * 0.85, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
}
if (f === 2) {
  chili(ctx, R, -W * 0.3, -F.crH * 0.82, -1, t);
  chili(ctx, R, W * 0.3, -F.crH * 0.82, 1, t);
  for (let i = 0; i < 3; i++) {
    flame(ctx, R, (i - 1) * 9.5, -F.crH * 0.92, 9 + Math.sin(t * 0.32 + i * 2) * 3.2, t, i);
  }
}
if (f === 3) chefHat(ctx, R, 2, -F.crH * 1.72, t, pose.sway);
ctx.restore();


let hand = null;
if (P.wall) {
  drawLeg(4, [1.5, 4], false);
  hand = R.limb(ctx, shX, shY, shX + 6, shY - 6, W / 2 + 7, shY - 4, armW, armC, { lw: 2.2, hand: mitt, handColor: c.mitt });
} else {
  drawLeg(4, P.legF, false);
  hand = drawArm(shX, shY, P.armF, false);
}

// ohana-841: tres hilos frontales (cruzan el cuerpo, jamás la cara). En
// frío no hay hilo en reposo: la masa está rígida y el queso no hila.
if (!P.dead && hand) {
  const ch = P.cheese, ten = P.cheeseTension || 0;
  const wdt = ch.lod === "mini" ? Math.max(ch.stringWidth, 5.5) : ch.stringWidth;
  if (ch.melt > 0.25 || ten > 0.6)
    cheeseString(ctx, R, ...uv(F, tipY, 0.92, 0.18), hand[0], hand[1],
      ch.stringSag, c.cheese, { width: wdt, tension: ten * 0.6, vibe: P.cheeseVibe, t });
  if (ten > 0.15 && ch.lod !== "mini")
    cheeseString(ctx, R, ...uv(F, tipY, 0.35, 0.82), hand[0], hand[1],
      ch.stringSag * 0.7, c.cheese, { width: wdt * 1.1, tension: ten, vibe: P.cheeseVibe, t });
  if (handB && ch.lod !== "mini" && (ch.melt > 0.6 || pose.state === "run"))
    cheeseString(ctx, R, ...uv(F, tipY, -0.92, 0.30), handB[0], handB[1],
      ch.stringSag * 1.15, c.cheese, { width: wdt * 0.85, tension: ten * 0.4, t });
}

// V468: face LAST inside the body layer — the near arm stays in front of the
// slice but can never cover the eyes or the mouth (Porcioncita bug).
faceDraw(ctx, R, pose, P, F, tipY, f);
if (f >= 1 && !P.dead) {
  ctx.save();
  ctx.fillStyle = c.basil;
  ctx.beginPath(); ctx.ellipse(-W * 0.18, F.top + 10, 5 + f, 2.4, -0.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = "#1f5a22"; ctx.lineWidth = 1; ctx.stroke();
  if (f >= 2) {
    ctx.fillStyle = f === 4 ? "#ff6a1a" : "#d83a26";
    ctx.beginPath(); ctx.moveTo(W * 0.16, F.top + 8); ctx.quadraticCurveTo(W * 0.22, F.top - 4, W * 0.28, F.top + 10); ctx.quadraticCurveTo(W * 0.2, F.top + 12, W * 0.16, F.top + 8); ctx.fill();
  }
  ctx.restore();
}

if (P.drool > 0) {
  const [mx, my] = uv(F, tipY, 0.12, F.fv);
  const myy = my + F.er * 1.9;
  drip(ctx, R, mx + F.er * 0.2, myy, P.drool * (-myy - 10), 3.5, 1, c.cheese, 0, 0, false);
}

ctx.restore(); // spin

if (f === 4 && !P.dead) orbit(ctx, R, F, t, true);

if (f === 4 && pose.state === "cast" && pose.castSlot === 2) {
  const heat = Math.sin(Math.PI * clamp(Number(pose.cast) || 0, 0, 1));
  ctx.save();ctx.globalAlpha = .26 * heat;
  ctx.strokeStyle="#fff5a4";ctx.lineWidth=1.6;
  ctx.beginPath();ctx.ellipse(0,F.top*.62,F.W*.45,F.W*.24,0,0,TAU);ctx.stroke();
  ctx.restore();
}

if (P.gag > 0) drawPepperoniCatch(ctx, R, F, tipY, P.gag, f);
fx(ctx, R, P, F, tipY, hand, t, c, shX, shY);

ctx.restore();
}

function drawPepperoniCatch(ctx, R, F, tipY, progress, form) {
const k = clamp(Number(progress) || 0, 0, 1);
const throwK = seg(k, .08, .34), catchK = seg(k, .55, .88);
const arc = Math.sin(Math.PI * seg(k, .08, .90));
const x = F.W * .23 + throwK * 19 - catchK * 23;
const y = F.top - 14 - arc * (16 + form * 2) + catchK * 13;
const visibility = Math.sin(Math.PI * k);
if (visibility < .02) return;
ctx.save();
ctx.globalAlpha = .94 * visibility;
ctx.translate(x, y);
ctx.rotate(k * TAU * 1.3);
ctx.fillStyle = form === 4 ? "#f45a30" : PEP;
ctx.strokeStyle = "#71271d";
ctx.lineWidth = 1.5;
ctx.beginPath(); ctx.ellipse(0, 0, 5.8, 5.1, 0, 0, TAU);ctx.fill();ctx.stroke();
ctx.fillStyle = "#ffa28a";
ctx.beginPath();ctx.arc(-1.6, -1.3, 1.25, 0, TAU);ctx.fill();
ctx.restore();
if (catchK > .02 && catchK < 1) {
  const tip = uv(F, tipY, .57, .58);
  ctx.save();ctx.globalAlpha = .60 * visibility;
  ctx.strokeStyle = form === 4 ? "#fff5b8" : "#ffda70";
  ctx.lineWidth = 2.4;ctx.lineCap = "round";
  ctx.beginPath();ctx.moveTo(tip[0], tip[1]);
  ctx.quadraticCurveTo(x - 11, y + 9, x, y);ctx.stroke();
  ctx.restore();
}
}

export default { id: "pizza", draw };
