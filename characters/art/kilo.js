import {drawKiloHairBack,drawKiloHairFront} from '../kilo-hair.js';
import {kiloVirtuosoRig,drawKiloVirtuoso} from '../kilo-virtuoso.js';
// KILO · niña hawaiana (diseño original) · characters/art/kilo.js
// pose.move === "float" (o state "glide"): falda en paracaídas, brazos abiertos.

// Connected hula choreography shared by combat, welcome and celebrations.
export function kiloHulaPose(seconds=0, form=0, reduced=false) {
 const t=Number.isFinite(seconds)?seconds:0, f=Math.max(0,Math.min(4,Number(form)||0));
 const phase=t*Math.PI*2/1.6, sway=reduced?0:Math.sin(phase), wave=reduced?0:Math.sin(phase*2);
 const weight=.65+f*.09;
 // ohana-844: amplitud, no velocidad — mismo periodo de 1,6 s, recorrido
 // legible en pantalla (|hip|<=8,5). La hula de combate hereda la frase.
 return {hip:sway*7.5*weight,lean:-sway*.13,head:sway*.10,
  front:[20+sway*12,8+wave*6],back:[-20+sway*12,8-wave*6],
  step:reduced?0:Math.max(0,Math.sin(phase))*4.5,
  heel:reduced?0:Math.max(0,-Math.sin(phase))*4.5,
  dip:reduced?0:(1-Math.cos(phase*2))*2.2,skirt:sway*.9};
}
// ohana-844 · coreografía idle que respira (pura, reloj inyectado): ciclo
// 7,2 s = descanso 3,0 -> provocación 1,2 -> frase hula 1,6 -> descanso 1,4.
// Con un enemigo en 'focus' la provocación se adelanta 1,8 s (empieza a 1,2 s:
// «ven aquí» dirigido). reduceMotion o reloj sucio: siempre descanso.
export function kiloIdleBeat(seconds=0, presenceKind='idle', reduced=false) {
 if(reduced||!Number.isFinite(seconds))return {kind:'rest',time:0};
 const cycle=7.2, shift=presenceKind==='focus'?1.8:0;
 let s=(seconds+shift)%cycle;if(s<0)s+=cycle;
 if(s<3)return {kind:'rest',time:s};
 if(s<4.2)return {kind:'taunt',time:s-3};
 if(s<5.8)return {kind:'dance',time:s-4.2};
 return {kind:'rest',time:s-5.8};
}
function applyHula(r,pose,d,f,seconds,blend=1) {
 const b=kiloHulaPose(seconds,f,pose.reduceMotion), sy=-d.ll-d.th;
 const mix=(a,v)=>a+(v-a)*blend;
 r.spin=1;r.hipX=mix(r.hipX,b.hip);r.lean=mix(r.lean,b.lean);
 r.oy+=b.dip*blend;r.headRot=mix(r.headRot,b.head);
 r.handF=L2(r.handF,[4+b.front[0],sy+b.front[1]],blend);
 r.handB=L2(r.handB,[-5+b.back[0],sy+b.back[1]],blend);
 if(!pose.air&&!(pose.speed>.55)){
  r.footF=L2(r.footF,[6+b.hip*.4,-b.step],blend);
  r.footB=L2(r.footB,[-6+b.hip*.4,-b.heel],blend);
 }
 r.skirt+=b.skirt*blend;r.hairLag-=b.skirt*.5*blend;
 r.flare+=.25*blend;r.armOver=true;r.backBend=true;if(blend>.5)r.backOver=false; // V462: far arm stays BEHIND the dress
 r.mood='happy';r.mouth='smile';r.paci=false;r.uke=f>0?'back':null;
 // ohana-844: la hula ya no anula el fx — notas e hibiscos alternan por
 // frase (1,6 s); la bebé solo flores; reduceMotion, sin fx animado.
 r.fx=pose.reduceMotion?null:(f===0||Math.floor(seconds/1.6)%2!==0?'flowers':'notes');r.fxK=.5;
}
const SKIN = "#c68657";
const HAIR = "#2b2233";
const HAIR_HI = "#b07a8c"; // ohana-844: rim cálido (antes violeta #6a5a8c)
const IRIS = "#7a4520";

const DIM = [
  { hr: 33, th: 16, ll: 12, al: 16, lw: 8.5, aw: 7 },
  { hr: 25, th: 25, ll: 20, al: 24, lw: 7.5, aw: 6 },
  { hr: 24, th: 27, ll: 24, al: 26, lw: 7.5, aw: 6 },
  { hr: 23, th: 29, ll: 26, al: 27, lw: 7.5, aw: 6 },
  { hr: 22, th: 30, ll: 28, al: 28, lw: 7.5, aw: 6 },
];
const DRESS = ["#ffacc2", "#eb554a", "#ea637b", "#c73d4a", "#f4fff9"];
const HIBIS = ["#ff5c8a", "#ff6f91", "#ffd23f", "#ff4d6d", "#ff6b9a"];

const lerp = (a, b, k) => a + (b - a) * k;
const L2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
const ease = (k) => k * k * (3 - 2 * k);

/** Extremidad por cinemática inversa: hombro/cadera (s) → objetivo (t). */
function ik(ctx, R, sx, sy, tx, ty, L, dir, w, col, opt) {
  let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy) || 0.01;
  if (d > L) { tx = sx + (dx / d) * L; ty = sy + (dy / d) * L; dx = tx - sx; dy = ty - sy; d = L; }
  const h = Math.sqrt(Math.max(0, (L * L) / 4 - (d * d) / 4));
  const mx = (sx + tx) / 2 + (-dy / d) * h * dir, my = (sy + ty) / 2 + (dx / d) * h * dir;
  return R.limb(ctx, sx, sy, 2 * mx - (sx + tx) / 2, 2 * my - (sy + ty) / 2, tx, ty, w, col, opt);
}

function hibiscus(ctx, R, x, y, s, col, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    R.ellipse(ctx, Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55, s * 0.62, s * 0.48, col, { rot: a, lw: R.LINE * 0.6 });
  }
  R.ellipse(ctx, 0, 0, s * 0.3, s * 0.3, R.darken(col, 0.35), { line: false, shade: false });
  ctx.strokeStyle = "#fff2a0";
  ctx.lineWidth = Math.max(1, s * 0.12);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.55, -s * 0.5); ctx.stroke();
  ctx.fillStyle = "#ffe04a";
  ctx.beginPath(); ctx.arc(s * 0.58, -s * 0.54, s * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function note(ctx, R, x, y, s, col, a) {
  ctx.save();
  ctx.globalAlpha *= a;
  ctx.translate(x, y);
  ctx.fillStyle = col;
  ctx.strokeStyle = R.INK;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.55, s * 0.4, -0.4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(s * 0.48, -s * 0.1); ctx.lineTo(s * 0.48, -s * 1.5);
  ctx.quadraticCurveTo(s * 1.1, -s * 1.2, s * 1.0, -s * 0.7);
  ctx.lineWidth = 2.2; ctx.stroke();
  ctx.lineWidth = 1.2; ctx.strokeStyle = col; ctx.stroke();
  ctx.restore();
}

/** Ukelele: (x,y) = centro de la caja; el mástil apunta en `ang`. */
function uke(ctx, R, x, y, ang, s, gold) {
  const body = gold ? "#f08a2c" : "#e3a15c", neck = gold ? "#8a4e22" : "#7a4726";
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  if (gold) { ctx.shadowColor = "#fff0a0"; ctx.shadowBlur = 8; }
  R.poly(ctx, [[s * 0.4, -s * 0.11], [s * 1.5, -s * 0.09], [s * 1.5, s * 0.09], [s * 0.4, s * 0.11]], neck, { lw: R.LINE * 0.7 });
  R.blob(ctx, [[s * 1.45, -s * 0.16], [s * 1.8, -s * 0.2], [s * 1.84, s * 0.16], [s * 1.45, s * 0.16]], R.darken(neck, 0.1), { lw: R.LINE * 0.7 });
  ctx.shadowBlur = 0;
  R.blob(ctx, [[s * 0.55, 0], [s * 0.45, -s * 0.33], [s * 0.2, -s * 0.38], [s * 0.04, -s * 0.3], [-s * 0.2, -s * 0.5], [-s * 0.55, -s * 0.42],
    [-s * 0.7, 0], [-s * 0.55, s * 0.42], [-s * 0.2, s * 0.5], [s * 0.04, s * 0.3], [s * 0.2, s * 0.38], [s * 0.45, s * 0.33]], body, { lw: R.LINE * 0.8 });
  R.ellipse(ctx, s * 0.12, 0, s * 0.14, s * 0.14, "#3a2014", { line: false, shade: false });
  ctx.strokeStyle=gold?'#f5d997':'#f2ce98';ctx.lineWidth=s*.035;ctx.beginPath();ctx.arc(s*.12,0,s*.20,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#9f6b4a';ctx.lineWidth=s*.018;for(let j=0;j<3;j++){ctx.beginPath();ctx.moveTo(-s*.48,-s*.25+j*s*.18);ctx.quadraticCurveTo(-s*.28,-s*.29+j*s*.18,-s*.1,-s*.19+j*s*.18);ctx.stroke();}
  for(let j=0;j<5;j++){ctx.strokeStyle='#bc9470';ctx.lineWidth=s*.022;ctx.beginPath();ctx.moveTo(s*(.66+j*.15),-s*.08);ctx.lineTo(s*(.66+j*.15),s*.08);ctx.stroke();}
  ctx.fillStyle = R.darken(body, 0.45);
  ctx.fillRect(-s * 0.46, -s * 0.2, s * 0.08, s * 0.4);
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = Math.max(0.6, s * 0.05);
  ctx.beginPath();
  for (let i = -1.5; i <= 1.5; i += 1) { ctx.moveTo(-s * 0.42, i * s * 0.045); ctx.lineTo(s * 1.5, i * s * 0.035); }
  ctx.stroke();
  R.shine(ctx, -s * 0.3, -s * 0.22, s * 0.16, s * 0.08, 0.5);
  ctx.restore();
}

function rattle(ctx, R, x, y, ang, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ang);
  ctx.lineCap = "round";
  ctx.strokeStyle = R.INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 5); ctx.lineTo(0, -9); ctx.stroke();
  ctx.strokeStyle = "#ffe07a"; ctx.lineWidth = 3; ctx.stroke();
  R.ellipse(ctx, 0, -14, 7, 7, "#7fd6ff");
  ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, -14, 4.5, 0.3, 2.2); ctx.stroke();
  R.ellipse(ctx, 0, 6, 3, 3, "#ff8ab0", { lw: 2 });
  ctx.restore();
}

function staff(ctx, R, x, y, ang, len, t, big) {
  const dx = Math.sin(ang), dy = -Math.cos(ang);
  const x0 = x - dx * len * 0.35, y0 = y - dy * len * 0.35, x1 = x + dx * len * 0.65, y1 = y + dy * len * 0.65;
  ctx.lineCap = "round";
  ctx.strokeStyle = R.INK; ctx.lineWidth = 7.5;
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  ctx.strokeStyle = "#8a4e22"; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = "#ffc53d"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x1 - dx * 6, y1 - dy * 6); ctx.lineTo(x1, y1); ctx.stroke();
  const r = (big ? 8 : 5.5) + Math.sin(t * 0.15) * 0.8;
  ctx.save();
  ctx.fillStyle = "rgba(255,210,110,0.22)";
  ctx.beginPath(); ctx.arc(x1 + dx * 5, y1 + dy * 5, r * 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,245,190,0.4)";
  ctx.beginPath(); ctx.arc(x1 + dx * 5, y1 + dy * 5, r * 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  R.star(ctx, x1 + dx * 5, y1 + dy * 5, r, "#fff0a0", { points: 4, inner: 0.5, rot: t * 0.03, lw: 2 });
  R.sparkle(ctx, x1 + dx * 5 + 6, y1 + dy * 5 - 6, 3 + Math.sin(t * 0.2) * 1.5, "#ffffff");
}

function glowOrb(ctx, R, x, y, r, t, col) {
  ctx.save();
  ctx.fillStyle = R.alpha(col, 0.2);
  ctx.beginPath(); ctx.arc(x, y, r * 2.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = R.alpha(col, 0.55);
  ctx.beginPath(); ctx.arc(x, y, r * 1.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  for (let i = 0; i < 4; i++) {
    const a = t * 0.08 + (i * Math.PI) / 2;
    R.sparkle(ctx, x + Math.cos(a) * r * 1.7, y + Math.sin(a) * r * 1.1, 2.5 + (i % 2) * 1.5, i % 2 ? "#ffffff" : "#fff3a0");
  }
}

// V350 · Pure directions for the ACTUAL five-form Kilo rig.
// Baby Kilo's pacifier/held ukulele stays intact. Later forms keep the
// original long hair, clothing, staff and the Flor Solar sun halo.
export function kiloWelcomeRig(pose={},form=0){
 const b=pose?.kiloWelcome,u=n=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):0;
 if(!b||b.reduced||pose?.reduceMotion||(pose?.state&&pose.state!=="idle"))
  return Object.freeze({active:false,listen:0,strum:0,bloom:0,surprise:0,finale:0,
   dragon:0,chase:0,yomi:0,dino:0,tilt:0,lift:0,head:0,hair:0,wing:0,
   ribX:1,ribY:1,hem:0,armFront:0,armBack:0,headLook:0});
 const listen=u(b.listen),strum=u(b.strum),bloom=u(b.bloom),
   surprise=u(b.surprise),finale=u(b.finale);
 const dragon=u(b.dragon),chase=u(b.chase),yomi=u(b.yomi),dino=u(b.dino);
 const breath=(u(b.breath)-.5)*2;
 const f=Number.isFinite(form)?Math.max(0,Math.min(4,Math.round(form))):0;
 const chest=[.052,.044,.040,.031,.033][f];
 const limit=(n,a,c)=>Math.max(a,Math.min(c,n));
 return Object.freeze({
  active:true,listen,strum,bloom,surprise,finale,dragon,chase,yomi,dino,
  // Baby swells in the belly. Flower guardian's chest and wing roots move
  // less, but the same IK shoulders and anchored dress remain connected.
  ribX:limit(1+breath*chest+.014*chase-.020*dragon+.016*yomi,.91,1.09),
  ribY:limit(1-breath*chest*.58-.012*chase+.017*dragon-.010*yomi,.93,1.07),
  tilt:limit(-listen*.09+strum*.11-bloom*.13+surprise*.21-finale*.14
    +breath*.018-dragon*.14+chase*.075+yomi*(-.085)+dino*.12,-.4,.4),
  lift:limit(-strum*1.4-bloom*3+surprise*2.0-finale*1.8
    -breath*.60+dragon*1.75-chase*1.45-yomi*.9+dino*1.55,-5,4),
  head:limit(-listen*.17+strum*.10-bloom*.16+surprise*.23-finale*.12
    +breath*.035+dragon*.22-chase*.13+yomi*.16+dino*.21,-.4,.4),
  hair:limit(strum*.24+bloom*.57+surprise*.19+finale*.43
    +Math.abs(breath)*.11+dragon*.20+chase*.24+yomi*.12+dino*.26,0,1),
  hem:breath*.34+dragon*.55+chase*1.6+yomi*.6+dino*1.2,
  armFront:breath*.55+dragon*3.0+chase*2.1+yomi*1.65+dino*3.3,
  armBack:-breath*.35-dragon*2.6-chase*1.4+yomi*.9-dino*2.4,
  headLook:chase*.08+dragon*(-.14)+yomi*.08+dino*.12,
  wing:f===4?Math.max(0,Math.min(1,(Number.isFinite(b.wing)?b.wing:0)
    +dragon*.11+dino*.13)):0
 });
}
function solve(pose, d, f) {
  const t = pose.t, st = pose.state, hipY = -d.ll, sy = hipY - d.th, al = d.al;
  const xF = 4, xB = -5;
  // V462: arms hang naturally from the shoulders (4/-5, sy+3) at ~95% reach, a little
  // out from the dress, so the elbow only softens instead of folding into a "C" hook.
  const restF = [4 + al * 0.4, sy + 3 + al * 0.86], restB = [-5 - al * 0.4, sy + 3 + al * 0.86];
  const hr = d.hr, hx = 1;
  const r = {
    ox: 0, oy: 0, lean: 0, spin: 1, hipX: 0, headRot: Math.sin(t * 0.03) * 0.04,
    mood: "normal", mouth: "smile", wink: false,
    footF: [4, 0], footB: [-5, 0], handF: restF.slice(), handB: restB.slice(),
    flare: 0, hemLift: 0, hairUp: 0, uke: f >= 1 ? "back" : null, armOver: false,
    fx: null, fxK: 0, smear: 0, smearA: 0, paci: f === 0, staffUp: false, backOver: false,
    // Secondary motion (follow-through): hair and skirt lag behind the body.
    hairLag: Math.sin(t * 0.05 - 0.9) * 0.08, skirt: Math.sin(t * 0.05 - 1.3) * 0.25,
  };
  const br = pose.breath;
  r.handF[1] += br * 0.8; r.handB[1] += br * 0.8; r.handF[0] += br * 0.4;
  r.hairUp = Math.sin(t * 0.05) * 0.12;
  if (f === 4) r.hairUp = 0.55 + Math.sin(t * 0.07) * 0.2;
  const float = pose.move === "float" || st === "glide";

  if (float && (st === "fall" || st === "jump" || st === "glide")) {
    r.handF = [xF + al * 0.95, sy + 3 + Math.sin(t * 0.12) * 2];
    r.handB = [xB - al * 0.95, sy + 5 - Math.sin(t * 0.12) * 2]; r.armOver = true;
    r.footF = [3, -1]; r.footB = [-2, -3];
    r.flare = 1.7; r.hemLift = 7; r.hairUp = 0.9;
    r.lean = Math.sin(t * 0.07) * 0.08; r.oy = Math.sin(t * 0.1) * 1.5;
    r.mouth = "open"; r.mood = "happy";
    return r;
  }
  switch (st) {
    case "run": {
      const p = pose.phase, s = Math.sin(p), c = Math.cos(p), A = d.ll * 0.5;
      r.footF = [3 + s * A, -Math.max(0, c) * d.ll * 0.5];
      r.footB = [-3 - s * A, -Math.max(0, -c) * d.ll * 0.5];
      r.oy = -Math.abs(c) * 3.5;
      r.handF = [xF - s * al * 0.55 + 2, sy + al * 0.72];
      r.handB = [xB + s * al * 0.55 - 2, sy + al * 0.72];
      r.lean = 0.12; r.flare = 0.25 + 0.2 * Math.abs(s); r.headRot = 0.05 + c * 0.03;
      r.hairUp = -0.1 + Math.abs(c) * 0.3;
      // Contact squash: the body dips as each foot plants, arms swing from the
      // shoulder with a slight elbow lag, hair/skirt trail half a beat behind.
      r.oy += Math.max(0, 1 - Math.abs(c) * 3) * 1.2;
      r.handF[1] -= Math.max(0, -s) * 3; r.handB[1] -= Math.max(0, s) * 3;
      r.hairLag = Math.sin(p - 1.4) * 0.35 + 0.15; r.skirt = Math.sin(p * 2 - 1.2) * 0.7 - 0.4;
      break;
    }
    case "jump":
    case "fall": {
      // Continuous rise -> apex -> fall blend driven by vertical speed, so the
      // apex reads as a hang instead of a one-frame snap between two poses.
      const k = ease(Math.max(0, Math.min(1, ((pose.vy || 0) + 0.45) / 0.9)));
      const J = { fF: [7, -d.ll * 0.5], fB: [-6, -d.ll * 0.18], hF: [hx + hr * 0.9, sy - 10], hB: [xB - al * 0.7, sy - 4] };
      const F = { fF: [5, 1], fB: [-4, -3], hF: [xF + al * 0.9, sy - 3], hB: [xB - al * 0.9, sy - 1] };
      r.footF = L2(J.fF, F.fF, k); r.footB = L2(J.fB, F.fB, k);
      r.handF = L2(J.hF, F.hF, k); r.handB = L2(J.hB, F.hB, k); r.armOver = true;
      const apex = 1 - Math.abs(k * 2 - 1);
      r.handF[1] -= apex * 3; r.handB[1] -= apex * 3;
      r.lean = lerp(-0.06, 0, k); r.hairUp = lerp(-0.6, 1, k) + apex * 0.25; r.flare = lerp(-0.1, 0.7, k) + apex * 0.3;
      r.hemLift = 3 * k; r.mouth = k < 0.5 ? "open" : "o"; r.headRot = lerp(-0.08, 0.06, k);
      r.hairLag = lerp(-0.35, 0.3, k); r.skirt = lerp(0.2, -0.6, k);
      break;
    }
    case "attack": {
      const a = pose.atk, sh = [xF, sy + 3];
      r.footF = [9, 0]; r.footB = [-8, 0]; r.mood = "angry"; r.mouth = "grin"; r.paci = false;
      if (a < 0.3) {
        const k = ease(a / 0.3);
        r.handF = L2(restF, [xB - 6, sy - 10], k); r.lean = -0.14 * k; r.headRot = -0.06 * k;
        // Anticipation: crouch and wind up, hair and skirt pulled forward.
        r.oy += 2 * k; r.footB = [-8 - 2 * k, 0]; r.hairLag = 0.4 * k; r.skirt = 0.5 * k;
        if (f >= 1 && k > 0.55) r.uke = "hand";
        r.armOver = false;
      } else {
        const k = a < 0.55 ? ease((a - 0.3) / 0.25) : 1;
        const back = a < 0.55 ? 0 : (a - 0.55) / 0.45;
        const ang = lerp(-2.7, 1.3, k) - back * 0.35;
        r.handF = [sh[0] + Math.sin(ang) * al, sh[1] + Math.cos(ang) * al];
        // Recovery: settle the swing back toward rest instead of freezing.
        const rec = a < 0.6 ? 0 : ease(Math.min(1, (a - 0.6) / 0.32));
        r.handF = L2(r.handF, [restF[0] + 3, restF[1] - 2], rec);
        r.lean = lerp(-0.14, 0.2, k) * (1 - back * 0.7) * (1 - rec * 0.6); r.headRot = 0.08 * k * (1 - rec);
        r.oy += a < 0.5 ? (1 - Math.abs(a - 0.4) / 0.1 > 0 ? 1.5 * (1 - Math.abs(a - 0.4) / 0.1) : 0) : 0;
        r.hairLag = lerp(0.4, -0.45, k) * (1 - rec) ; r.skirt = lerp(0.5, -0.9, k) * (1 - rec);
        r.footF = [9 + 2 * k * (1 - rec), 0];
        r.armOver = true;
        if (f >= 1) r.uke = "hand";
        if (a < 0.8) { r.smear = 1 - Math.max(0, (a - 0.45) / 0.35); r.smearA = ang; }
      }
      r.handB = [xB - al * 0.5, sy + al * 0.5];
      break;
    }
    case "cast": {
      const c = pose.cast, slot = pose.castSlot;
      r.paci = false; r.fxK = c;
      if (slot === 1) {
        r.spin = 1;
        // Hula keeps the face and silhouette visible throughout the phrase.
        const w = Math.sin(c * Math.PI * 2) * 3;
        r.handF = [xF + al * 0.9, sy - 2 + w]; r.handB = [xB - al * 0.9, sy - 6 - w];
        r.footF = [2, 0]; r.footB = [-3, -3];
        applyHula(r,pose,d,f,c*1.6);
      } else if (slot === 2) {
        r.handF = [hx + hr * 0.8, sy - 16]; r.handB = [hx - hr * 0.8, sy - 16]; r.armOver = true; r.backOver = true;
        r.headRot = -0.14; r.mood = "closed"; r.mouth = "o"; r.fx = "summon"; r.hairUp = 0.7; r.staffUp = true;
        r.footF = [6, 0]; r.footB = [-6, 0];
      } else {
        if (f === 0) {
          r.handF = [xF + 7 + Math.sin(t * 0.8) * 3, sy - al * 0.4];
        } else {
          r.uke = "play"; r.armOver = true;
          r.handB = [xF + al * 0.9, sy + 1];
          r.handF = [xF + 1, sy + al * 0.62 + Math.sin(t * 0.9) * 2.5];
        }
        r.mood = "happy"; r.mouth = "open"; r.fx = "notes"; r.headRot = 0.1 + Math.sin(t * 0.2) * 0.05;
      }
      break;
    }
    case "hurt":
      r.lean = -0.26*(pose.hurt||.5); r.headRot = -0.22*(pose.hurt||.5); r.mood = "hurt"; r.mouth = "o"; r.paci = false;
      r.handF = [xF + al * 0.85, sy - 8]; r.handB = [xB - al * 0.85, sy - 6]; r.armOver = true;
      r.footF = [8, -5]; r.footB = [-4, 0]; r.hairUp = 0.6;
      break;
    case "wall":
      r.lean = 0.1; r.headRot = -0.1;
      r.handF = [hx + hr * 0.95, sy - 12]; r.handB = [xB + 1, sy + al * 0.8]; r.armOver = true;
      r.footF = [14, -9]; r.footB = [8, -2]; r.hairUp = 0.8; r.mouth = "flat";
      break;
    case "victory": {
      const j = pose.reduceMotion ? 0 : Math.abs(Math.sin(t * 0.09));
      r.oy = -j * 12;
      r.handF = [hx + hr * 0.95, sy - 12]; r.handB = [hx - hr * 0.95, sy - 12]; r.armOver = true; r.backOver = true;
      r.footF = [6, -j * 9]; r.footB = [-6, -j * 5];
      r.mood = "happy"; r.mouth = "open"; r.fx = "flowers"; r.hairUp = 0.8 - j; r.flare = 0.4 + j * 0.4; r.paci = false;
      r.headRot = -0.05;
      break;
    }
    default: {
      if (pose.flourish > 0) {
        const fl = pose.flourish, k = Math.min(1, Math.sin(fl * Math.PI) * 1.6), n = pose.flourishN % 3;
        if (n === 0) {
          if (f === 0) {
            r.handF = L2(r.handF, [xF + 7 + Math.sin(t * 0.7) * 3, sy - al * 0.35], k);
          } else if (k > 0.3) {
            r.uke = "play"; r.armOver = true;
            r.handB = L2(restB, [xF + al * 0.9, sy + 1], k);
            r.handF = L2(restF, [xF + 1, sy + al * 0.62 + Math.sin(t * 0.6) * 2.5], k);
          }
          r.mood = "happy"; r.fx = "notes"; r.fxK = fl; r.headRot = Math.sin(t * 0.15) * 0.08;
        } else if (n === 1) {
          const ph = fl * Math.PI * 6;
          r.hipX = Math.sin(ph * 0.5) * 4 * k;
          r.lean = -r.hipX * 0.025;
          r.handF = L2(r.handF, [xF + al * 0.85, sy + 4 + Math.sin(ph) * 4], k); r.armOver = true;
          r.handB = L2(r.handB, [xB - al * 0.85, sy + 4 - Math.sin(ph) * 4], k);
          r.flare = 0.35 * Math.abs(Math.sin(ph * 0.5)); r.mood = "happy"; r.headRot = -r.hipX * 0.03;
          r.footF = [4 + r.hipX * 0.3, 0]; r.footB = [-5 + r.hipX * 0.3, 0];
        } else {
          r.handF = L2(r.handF, [hx + hr * 0.95 + Math.sin(t * 0.4) * 4, sy - 14], k); r.armOver = true;
          r.wink = true; r.mouth = "open"; r.headRot = 0.08; r.paci = false;
        }
      }
    }
  }
  // Landing follow-through: hair and skirt keep travelling down for a beat.
  if (!pose.air && pose.land > 0.02 && (st === "idle" || st === "run")) {
    r.hairUp -= pose.land * 0.7; r.hairLag += pose.land * 0.45; r.skirt -= pose.land * 0.8;
    r.flare += pose.land * 0.5; r.oy += pose.land * 1.5;
  }
  if(Number.isFinite(pose.kiloDuetAge)){
    const beat=pose.kiloDuetAge;
    r.paci=false;r.uke='play';r.armOver=true;
    r.handB=[xF+al*.9,sy+1];r.handF=[xF+1,sy+al*.62+Math.sin(beat*.65)*2.5];
    r.headRot=beat<18?.12:beat<30?-.18:Math.sin(beat*.18)*.06;
    r.mood=beat<30?'happy':'closed';r.mouth=beat<30?'open':'smile';
  }
  // Scene-only body acting, applied to connected IK bones, not stickers.
  // Never changes Kilo's J/K/L/U, duets or real state outside the welcome.
  const welcome=kiloWelcomeRig(pose,f);
  const {listen,strum,bloom,surprise,finale}=welcome;
  if(listen+strum+bloom+surprise+finale>.01){
    r.lean+=welcome.tilt;
    r.oy+=welcome.lift;
    r.headRot+=welcome.head;
    r.hairUp+=welcome.hair;
    r.flare+=bloom*.31+finale*.25;
    r.hemLift+=bloom*2.2+finale*1.4;
    r.handF[0]+=listen*3.2+strum*4.3+bloom*al*.48+surprise*al*.71+finale*al*.78;
    r.handF[1]-=listen*2.8+strum*3.5+bloom*al*.55+surprise*al*.58+finale*al*.76;
    r.handB[0]-=listen*2.3+strum*3.1+bloom*al*.52+surprise*al*.65+finale*al*.71;
    r.handB[1]-=strum*3.0+bloom*al*.56+surprise*al*.64+finale*al*.78;
    r.footF=[r.footF[0]+strum*2.1+bloom*1.8+surprise*2.4,r.footF[1]-strum*.5-bloom*1.6];
    r.footB=[r.footB[0]-strum*2.1-bloom*1.3-surprise*2.1,r.footB[1]-strum*.5-bloom*1.1];
    if(strum>.15){
      r.mood="happy";r.mouth="open";r.fx="notes";r.fxK=strum;
      // Ukelele remains held in the original hands. Form 3 keeps its
      // signature staff, rather than mysteriously acquiring a second prop.
      if(f>=1&&f!==3){
        r.uke="play";r.armOver=true;
        r.handB=[xF+al*.78,sy+.5];
        r.handF=[xF+1,sy+al*.60+strum*2.3];
      }
    }
    if(listen>.20){r.mood="normal";r.mouth="o";}
    if(bloom>.20){r.mood="happy";r.mouth="open";r.fx="flowers";r.fxK=bloom;r.armOver=true;}
    if(surprise>.20){r.mood="closed";r.mouth="o";r.wink=true;r.fx=null;}
    if(finale>.20){r.mood="happy";r.mouth="open";r.fx="flowers";r.fxK=finale*.70;r.armOver=true;}
    if(f===0&&(surprise>.20||bloom>.2))r.paci=false;
    if(f===3&&bloom>.2)r.staffUp=true;
  }
  // Secondary acting continues BETWEEN the five musical beats. All hands
  // are IK endpoints in the original hip-rooted space: no floating prop.
  if(welcome.active){
    const reaction=welcome.dragon+welcome.chase+welcome.yomi+welcome.dino;
    const bodyPulse=(welcome.ribX-1);
    r.lean+=bodyPulse*.65 + welcome.headLook;
    r.oy+=welcome.lift * .48;
    r.headRot+=welcome.head*.62;
    r.hairUp+=welcome.hair*.40;
    r.hemLift+=welcome.hem;
    r.flare+=Math.max(0,bodyPulse)*.9+welcome.chase*.22;
    r.handF=[r.handF[0]+welcome.armFront,r.handF[1]-welcome.armFront*.66];
    r.handB=[r.handB[0]+welcome.armBack,r.handB[1]-welcome.armBack*.56];
    r.footF=[r.footF[0]+welcome.chase*.7+welcome.dino*.45,r.footF[1]];
    r.footB=[r.footB[0]-welcome.chase*.5-welcome.dino*.40,r.footB[1]];
    if(welcome.dragon>.45){r.mood="closed";r.mouth="o";r.wink=true;}
    else if(welcome.chase>.45){r.mood="happy";r.mouth="open";}
    else if(welcome.yomi>.45){r.mood="happy";r.mouth="smile";}
    else if(welcome.dino>.45){r.mood="normal";r.mouth="o";}
    // Kilo's F3 wears and uses its OWN staff; it never sprouts an
    // extra ukulele. F0 already holds its miniature instrument.
    if(reaction>.35 && f!==3 && f>=1 && welcome.chase>.30){
      r.uke="play";r.armOver=true;
      r.handB=[xF+al*.78,sy+.5];
      r.handF=[xF+1,sy+al*.60+welcome.chase*1.8];
    }
  }
  // Aloha: dance, offer both hands, then hand to heart and a small bow.
  if(st==='victory'){
    const seconds=(t/60)%4.8;
    applyHula(r,pose,d,f,seconds);
    if(seconds>3.2){
      const bow=pose.reduceMotion?0:Math.sin((seconds-3.2)/1.6*Math.PI);
      r.handF=[4,sy+8];r.handB=[-5-al*.7,sy-2];
      r.lean=bow*.16;r.headRot=bow*.14;r.mood='closed';
    }
  }
  if(pose.kiloPerformance){
    const b=pose.kiloPerformance;
    const blend=b.kind==='entrance'?Math.min(1,b.time*4,Math.max(0,(1.6-b.time)*4)):1;
    // ohana-844: descanso y provocación de la coreografía idle no son hula.
    if(b.kind==='rest'){
      // Peso que cambia de pie (±2 lento), ukelele a la espalda y pétalos a
      // la deriva; la presencia (mirada) actúa en draw() en este tramo.
      if(!pose.reduceMotion){r.hipX=Math.sin(b.time*Math.PI*2/3)*2;r.fx='petal-drift';r.fxK=.5;}
      r.uke=f>0?'back':null;
    } else if(b.kind==='taunt'){
      // Provocación <=1,2 s con blend de 0,15 s en entrada/salida: guiño +
      // golpe de cadera + rasgueo corto (flourish n=0). F3 saluda con el
      // bastón (n=2, sin segundo instrumento); F0 palmas, chupete fuera
      // solo en el pico.
      const env=Math.max(0,Math.min(1,b.time/.15,(1.2-b.time)/.15)),k=ease(env);
      r.hipX=Math.sin(Math.PI*Math.min(1,b.time/1.2))*3.5*k;r.lean=-r.hipX*.02;
      r.mood='happy';r.wink=k>.35;r.headRot=.08*k;
      if(f===3){
        r.handF=L2(r.handF,[hx+hr*.95+Math.sin(b.time*9)*3,sy-14],k);r.armOver=true;
        r.mouth=k>.35?'open':'smile';r.fx=pose.reduceMotion?null:'flowers';r.fxK=.5*k;
      }else if(f===0){
        r.handF=L2(r.handF,[xF+7+Math.sin(b.time*10)*3,sy-al*.35],k);
        r.handB=L2(r.handB,[xB-7-Math.sin(b.time*10)*3,sy-al*.35],k);
        r.paci=k<=.6;r.fx=pose.reduceMotion?null:'flowers';r.fxK=.5*k;
      }else{
        if(k>.3){r.uke='play';r.armOver=true;
          r.handB=L2(restB,[xF+al*.9,sy+1],k);
          r.handF=L2(restF,[xF+1,sy+al*.62+Math.sin(b.time*10)*2.5],k);}
        r.mouth='open';r.fx=pose.reduceMotion?null:'notes';r.fxK=k;
      }
    } else if(b.kind!=='remate')applyHula(r,pose,d,f,b.time,blend);
    if(b.kind==='remate'){
      const frame=b.time*60,hit=frame>=7&&frame<=20,wind=frame<6;
      r.uke='back';r.fx=null;r.paci=false;r.armOver=true;r.backOver=false;r.mood=hit?'happy':'normal';r.mouth=hit?'open':'smile';
      r.lean=wind?-.12:hit?.26:.08;r.headRot=hit?-.09:.04;r.oy+=wind?4:hit?-2:0;
      r.handF=wind?[8,sy+10]:hit?[al*.9,sy-al*.65]:[16,sy+4];r.handB=[-al*.8,sy+al*.5];
      r.footF=wind?[8,-2]:[15,-8];r.footB=wind?[-8,0]:[-17,-2];r.hairLag=pose.reduceMotion?0:.8;r.skirt=hit?.7:.15;
    }
    if(b.kind==='finale'){
      const beat=(b.time*60)%30,clap=Math.max(0,1-Math.min(beat,30-beat)/8);
      r.handF=[18-12*clap,sy+5-8*clap];r.handB=[-18+17*clap,sy+5-8*clap];r.uke='back';r.mood='happy';r.mouth=clap>.5?'open':'smile';
    }
    if(b.kind==='relic'){r.uke="play";r.paci=false;r.handB=[15,sy+3];r.handF=[6,sy+al*.62+1+Math.sin(b.time*9)*2.5]; // V462: strum ON the sound hole (was floating at x=19, folding the arm)
    r.lean=.03;r.mood="closed";r.mouth="smile";
     if(b.time<2){r.uke='hand';r.handF=[8,sy+15];r.headRot=-.08;}
     if(b.time>8){r.uke='back';r.handF=[3,sy+5];r.handB=[-20,sy+6];r.headRot=.12;}
    }
    if(b.kind==='family'){r.handB=[-5-al,sy+3];r.handF=[4+al,sy+3];r.mood='happy';r.headRot=Math.sin(b.time*2)*.08;}
    if(b.kind==='guardian'){r.staffUp=true;r.handF=[hx+hr*.8,sy-16];r.handB=[0,sy+6];r.lean=-.04;r.mood='normal';}
    if(b.kind==='bloom'){r.handF=[5,sy+5];r.handB=[-3,sy+7];r.mood='closed';r.headRot=.08;r.hairUp=.6;}
    if(b.kind==='entrance'&&b.time<.45){r.handF=[hx+hr*.7,sy-10];r.headRot=-.08;r.wink=true;}
  } else if(pose.kiloWelcome&&!pose.kiloWelcome.reduced){
    const b=pose.kiloWelcome,blend=Math.min(1,b.strum*.5+b.bloom*.7+b.finale);
    if(blend>.01)applyHula(r,pose,d,f,t/60,blend);
  }
  return r;
}

function ponytail(ctx,R,pose,f,hr,r){drawKiloHairBack(ctx,R,pose,f,hr,r);}

function head(ctx, R, pose, f, hr, r) {
  const t = pose.t;
  R.ellipse(ctx, -hr * 0.1, -hr * 0.04, hr * 1.04, hr * 1.0, HAIR);
  if (f >= 1) R.blob(ctx, [[-hr * 0.95, -hr * 0.1], [-hr * 1.02, hr * 0.55], [-hr * 0.7, hr * 0.95], [-hr * 0.35, hr * 0.7], [-hr * 0.2, 0]], HAIR, { shade: false });
  R.ellipse(ctx, hr * 0.1, hr * 0.14, hr * 0.86, hr * 0.8, SKIN);
  R.celShade(ctx, hr * 0.1, hr * 0.14, hr * 0.86, hr * 0.8, SKIN, 0.16);
  R.ellipse(ctx, -hr * 0.32, hr * 0.22, hr * 0.15, hr * 0.2, SKIN, { lw: R.LINE * 0.8 });
  R.blob(ctx, [
    [-hr * 1.0, hr * 0.1], [-hr * 0.9, -hr * 0.6], [-hr * 0.25, -hr * 1.02], [hr * 0.5, -hr * 0.88], [hr * 0.92, -hr * 0.42],
    [hr * 1.0, hr * 0.0], [hr * 0.72, -hr * 0.2], [hr * 0.55, hr * 0.02], [hr * 0.36, -hr * 0.26], [hr * 0.12, -hr * 0.02],
    [-hr * 0.08, -hr * 0.3], [-hr * 0.28, hr * 0.02], [-hr * 0.52, -hr * 0.18], [-hr * 0.62, hr * 0.3],
  ], HAIR);
  ctx.save();
  ctx.strokeStyle = HAIR_HI;
  ctx.lineWidth = hr * 0.09;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(-hr * 0.1, -hr * 0.05, hr * 0.78, -2.5, -1.7); ctx.stroke();
  ctx.beginPath(); ctx.arc(-hr * 0.1, -hr * 0.05, hr * 0.78, -1.5, -1.25); ctx.stroke();
  // ohana-844: segundo arco fino de atardecer en el borde superior-izquierdo.
  ctx.strokeStyle = "rgba(255,217,160,0.8)"; ctx.lineWidth = hr * 0.045;
  ctx.beginPath(); ctx.arc(-hr * 0.1, -hr * 0.05, hr * 0.86, -2.45, -1.85); ctx.stroke();
  ctx.restore();

  drawKiloHairFront(ctx,R,pose,f,hr,r);
  const ex = hr * 0.12, ey = hr * 0.27;
  if (r.mood === "hurt" || r.mood === "dead") {
    ctx.strokeStyle = R.INK; ctx.lineWidth = hr * 0.08; ctx.lineCap = "round";
    ctx.beginPath();
    if (r.mood === "hurt") {
      ctx.moveTo(ex - hr * 0.16, ey - hr * 0.14); ctx.lineTo(ex + hr * 0.1, ey); ctx.lineTo(ex - hr * 0.16, ey + hr * 0.12);
      ctx.moveTo(hr * 0.72, ey - hr * 0.16); ctx.lineTo(hr * 0.5, ey - hr * 0.02); ctx.lineTo(hr * 0.72, ey + hr * 0.1);
    } else {
      for (const [x, s] of [[ex, 0.14], [hr * 0.62, 0.12]]) {
        ctx.moveTo(x - hr * s, ey - hr * s); ctx.lineTo(x + hr * s, ey + hr * s);
        ctx.moveTo(x + hr * s, ey - hr * s); ctx.lineTo(x - hr * s, ey + hr * s);
      }
    }
    ctx.stroke();
  } else {
    const mood = r.mood === "normal" ? undefined : r.mood;
    const eb = f === 0 ? 1.22 : 1;
    R.eye(ctx, ex, ey, hr * 0.29 * eb, pose, { iris: IRIS, mood: r.wink ? "happy" : mood, lash: true });
    R.eye(ctx, hr * 0.66, ey - hr * 0.02, hr * 0.24 * eb, pose, { iris: IRIS, mood });
  }
  if(r.mood!=='hurt'&&r.mood!=='dead'){
    ctx.save();ctx.strokeStyle='#654252';ctx.lineWidth=hr*.035;ctx.lineCap='round';
    for(const xx of[ex,hr*.66]){ctx.beginPath();ctx.moveTo(xx-hr*.16,ey-hr*.35);ctx.quadraticCurveTo(xx,ey-hr*.44,xx+hr*.16,ey-hr*.35);ctx.stroke();}
    ctx.fillStyle='#a46651';for(const side of[-1,1])for(let j=0;j<3;j++){ctx.beginPath();ctx.ellipse(hr*(side<0?-.02+j*.065:.72+j*.045),hr*(.48+(j%2)*.04),hr*.018,hr*.016,0,0,Math.PI*2);ctx.fill();}ctx.restore();
  }
  if(f>0){R.ellipse(ctx,-hr*.34,hr*.44,hr*.05,hr*.07,'#e6c494',{line:false,shade:false});}
  R.blush(ctx, -hr * 0.08, hr * 0.52, hr * 0.14);
  R.blush(ctx, hr * 0.84, hr * 0.5, hr * 0.09);
  ctx.strokeStyle = R.darken(SKIN, 0.35); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(hr * 0.5, hr * 0.44, hr * 0.05, -0.5, 1.4); ctx.stroke();
  const mx = hr * 0.44, my = hr * 0.62;
  if (r.paci) {
    R.ellipse(ctx, mx + 1, my, hr * 0.2, hr * 0.13, "#ff8ab0", { lw: 2.2 });
    ctx.strokeStyle = R.INK; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(mx + hr * 0.18, my + hr * 0.04, hr * 0.09, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#7fd6ff"; ctx.lineWidth = 1.6; ctx.stroke();
  } else {
    R.mouth(ctx, mx, my, hr * 0.3, r.mouth);
  }

  if (f >= 1 && f <= 3) hibiscus(ctx, R, -hr * 0.55, -hr * 0.72, hr * 0.3, HIBIS[f], 0.3 + Math.sin(t * 0.05) * 0.05);
  if (f === 0) hibiscus(ctx, R, -hr * 0.62, -hr * 0.5, hr * 0.2, HIBIS[0], 0.2);
  if (f === 2) {
    const cols = ["#ffffff", "#ffd23f", "#ff6f91", "#ffffff", "#ffb347", "#ff6f91"];
    for (let i = 0; i < 6; i++) {
      const a = -2.75 + i * 0.36;
      hibiscus(ctx, R, Math.cos(a) * hr * 0.9 - hr * 0.08, Math.sin(a) * hr * 0.86 - hr * 0.02, hr * 0.17, cols[i], a);
    }
  }
  if (f === 3) {
    ctx.strokeStyle = R.INK; ctx.lineWidth = hr * 0.2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(-hr * 0.08, hr * 0.02, hr * 0.92, -2.6, -0.45); ctx.stroke();
    ctx.strokeStyle = "#ffc53d"; ctx.lineWidth = hr * 0.1; ctx.stroke();
    R.star(ctx, hr * 0.28, -hr * 0.86, hr * 0.2, "#ffe27a", { points: 8, inner: 0.55, lw: 2 });
  }
  if (f === 4) {
    ctx.strokeStyle = R.INK; ctx.lineWidth = hr * 0.18; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(-hr * 0.08, hr * 0.02, hr * 0.92, -2.5, -0.55); ctx.stroke();
    ctx.strokeStyle = "#ffe27a"; ctx.lineWidth = hr * 0.09; ctx.stroke();
    const opening=pose.state==='cast'||pose.state==='attack'?1:.7;
    for(let i=0;i<7;i++){
      const a=-Math.PI+i*Math.PI/6;
      const x=Math.cos(a)*hr*.92,y=Math.sin(a)*hr*.92-hr*.2;
      ctx.save();ctx.translate(x,y);ctx.rotate(a-Math.PI/2);
      R.ellipse(ctx,0,-hr*.14,hr*.12,hr*.3*opening,i%2?'#ff8da7':'#fff2ba',{lw:1.8});ctx.restore();
    }
    hibiscus(ctx, R, -hr * 0.6, -hr * 0.7, hr * 0.22, "#ffffff", 0.3);
  }
}

function dressPath(ctx, x0, sy, hemY, wT, wH, shift, f, flare, wave = 0) {
  ctx.beginPath();
  ctx.moveTo(x0 - wT, sy);
  // V463: the hem is cloth, not a cut-out: a small wave travels along it.
  const hy = (i) => hemY + Math.sin(wave + i * 1.25) * (wave ? 1.1 : 0);
  ctx.quadraticCurveTo(x0 - wT - 2, sy + (hemY - sy) * 0.4, x0 - wH + shift, hy(0));
  const n = f === 0 ? 3 : 5;
  const w = (wH * 2) / n;
  for (let i = 0; i < n; i++) {
    const xa = x0 - wH + shift + w * i;
    ctx.quadraticCurveTo(xa + w / 2, hy(i + .5) + 3 + flare * 1.2, xa + w, hy(i + 1));
  }
  ctx.quadraticCurveTo(x0 + wT + 2, sy + (hemY - sy) * 0.4, x0 + wT, sy);
  ctx.quadraticCurveTo(x0, sy + 4, x0 - wT, sy);
  ctx.closePath();
}

// V463 · Hawaiian wardrobe: one coherent palette per form (print, leaf, trim,
// sash) and flat, cheap print motifs clipped inside the dress (no gradients).
const OUTFIT = [
  { print: "#ffffff", print2: "#ffd23f", leaf: "#ff8fab", trim: "#ffffff" },
  { print: "#ffffff", print2: "#ffd0c8", leaf: "#c8382f", trim: "#ffffff", sash: "#ffd23f" },
  { print: "#fff3f6", print2: "#ffd23f", leaf: "#c94a63", trim: "#ffd23f", tapa: "#7a2a3a" },
  { print: "#ffe7a0", print2: "#ffffff", leaf: "#9e2534", trim: "#ffc53d", pareo: "#b44457", pareoLight: "#df7783", pareoPrint: "#fff1db" },
  { print: "#c5e9d8", print2: "#ffffff", leaf: "#67b99d", trim: "#e1d4aa", sash: "#9edbc2", petals: ["#ffffff", "#d5f3e8", "#fff7d8"] },
];
function printFlower(ctx, x, y, s, rot) {
  for (let i = 0; i < 5; i++) {
    const a = rot + i * Math.PI * 0.4;
    ctx.moveTo(x + Math.cos(a) * s * 1.05 + s * 0.62, y + Math.sin(a) * s * 1.05);
    ctx.ellipse(x + Math.cos(a) * s * 1.05, y + Math.sin(a) * s * 1.05, s * 0.62, s * 0.62, 0, 0, Math.PI * 2);
  }
}
function printLeaf(ctx, x, y, s, rot) {
  ctx.moveTo(x + Math.cos(rot) * s * 1.6, y + Math.sin(rot) * s * 1.6);
  ctx.ellipse(x, y, s * 1.6, s * 0.7, rot, 0, Math.PI * 2);
}
function tapaBand(ctx, x0, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.beginPath();
  for (let x = x0 - w; x < x0 + w; x += h) { ctx.moveTo(x, y + h); ctx.lineTo(x + h / 2, y); ctx.lineTo(x + h, y + h); }
  ctx.fill();
}
function sashRibbon(ctx, R, x, y, len, wid, col, t, side, skirt) {
  // flowing ribbon tails with a delayed cloth wave (secondary animation)
  const pts = [];
  for (let i = 0; i <= 6; i++) {
    const k = i / 6, wv = Math.sin(t * 0.09 - k * 3.2 + side) * 4 * k - (skirt || 0) * 5 * k;
    pts.push([x + side * k * len * 0.35 + wv - k * len * 0.25, y + k * len]);
  }
  ctx.beginPath(); ctx.moveTo(pts[0][0] - wid / 2, pts[0][1]);
  for (const [px, py] of pts) ctx.lineTo(px - wid / 2, py);
  ctx.lineTo(pts[6][0] + wid * 0.2, pts[6][1] + wid * 0.8);
  for (let i = 6; i >= 0; i--) ctx.lineTo(pts[i][0] + wid / 2, pts[i][1]);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.lineWidth = 1.6; ctx.strokeStyle = R.INK; ctx.stroke();
}

// The costume carries a small visual echo of the instruments in the Claro.
function groveStitch(ctx,R,f,x,y){
 const tones=['#fff5cd','#ffdf8d','#ade9b6','#fbd384','#ff709d'];
 ctx.save();ctx.translate(x,y);
 ctx.strokeStyle=R.INK;ctx.lineWidth=1.35;ctx.lineJoin='round';
 ctx.fillStyle=tones[f];ctx.beginPath();
 if(f===0){
  ctx.moveTo(-2,3);ctx.quadraticCurveTo(-6,-1,2,-5);ctx.quadraticCurveTo(5,1,-2,3);
 }else if(f===1){
  ctx.moveTo(-2,3);ctx.quadraticCurveTo(-5,-1,0,-4);ctx.quadraticCurveTo(6,-1,2,3);
 }else if(f===2){
  ctx.moveTo(-4,-2);ctx.lineTo(3,-4);ctx.lineTo(4,-1);ctx.lineTo(-2,4);
 }else if(f===3){
  ctx.moveTo(-4,3);ctx.lineTo(1,-5);ctx.lineTo(5,2);ctx.lineTo(2,4);
 }else{
  ctx.moveTo(0,-5);ctx.lineTo(4,-1);ctx.lineTo(2,4);ctx.lineTo(-3,4);ctx.lineTo(-4,-1);
 }
 ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle='#fff9db';ctx.lineWidth=1;
 ctx.beginPath();
 if(f===0){ctx.moveTo(-2,2);ctx.lineTo(1,-2);}
 else if(f===1){ctx.arc(0,0,1.65,-.45,Math.PI*1.53);}
 else if(f===2){ctx.moveTo(-2,-2);ctx.lineTo(0,1);ctx.moveTo(.4,-3);ctx.lineTo(2.2,-.4);}
 else if(f===3){ctx.moveTo(-1,2);ctx.lineTo(1,-2);ctx.moveTo(1,2.4);ctx.lineTo(2,-.8);}
 else{ctx.moveTo(-2,1);ctx.lineTo(2,-2);ctx.moveTo(0,-2);ctx.lineTo(1.7,1.8);}
 ctx.stroke();
 ctx.restore();
}
function torso(ctx, R, pose, f, d, r) {
  const t = pose.t, hipY = -d.ll, sy = hipY - d.th;
  const col = DRESS[f];
  const x0 = -0.5 + r.hipX * 0.4;
  const wT = f === 0 ? 10 : 8;
  let wH = (f === 0 ? 14 : 13 + f * 0.8) + r.flare * 7;
  let hemY = hipY + d.ll * (f === 0 ? 0.35 : f >= 3 ? 0.45 : 0.32) - r.hemLift;
  if (f === 4) hemY = hipY + d.ll * 0.55 - r.hemLift;
  const shift = -pose.sway * 3 + r.hipX * 0.6 + (r.skirt || 0) * 3;
  if (f === 0) {
    R.blob(ctx, [[x0 - 9, sy + 1], [x0 + 9, sy + 1], [x0 + 13, sy + d.th * 0.7], [x0 + 9, hemY], [x0 - 9, hemY], [x0 - 13, sy + d.th * 0.7]], col);
    // V463: baby romper with a scalloped Peter-Pan collar, tiny plumeria print
    // and a ruffled hem that bounces with the crawl.
    ctx.save(); ctx.beginPath(); ctx.moveTo(x0 - 14, sy); ctx.lineTo(x0 + 14, sy); ctx.lineTo(x0 + 14, hemY + 1); ctx.lineTo(x0 - 14, hemY + 1); ctx.closePath(); ctx.clip();
    ctx.fillStyle = R.alpha("#ffffff", 0.8); ctx.beginPath();
    for (const [fx, fy] of [[-6, 0.45], [6, 0.35], [-3, 0.8], [8, 0.78]]) printFlower(ctx, x0 + fx, sy + (hemY - sy) * fy, 1.1, t * 0.01);
    ctx.fill(); ctx.restore();
    const bob = Math.sin(t * 0.12) * 0.8;
    ctx.fillStyle = "#ffffff"; ctx.beginPath();
    for (let i = 0; i < 5; i++) { const x = x0 - 9 + i * 4.5; ctx.moveTo(x + 2.6, hemY - 0.5 + bob * (i % 2 ? 1 : -1)); ctx.arc(x, hemY - 0.5 + bob * (i % 2 ? 1 : -1), 2.6, 0, Math.PI); }
    ctx.fill(); ctx.lineWidth = 1.4; ctx.strokeStyle = R.INK; ctx.stroke();
    for (const side of [-1, 1]) R.ellipse(ctx, x0 + side * 4.2, sy + 2.2, 4.6, 2.6, "#ffffff", { lw: 1.6, rot: side * 0.35 });
    R.ellipse(ctx, x0 + 3, sy + d.th * 0.55, 5, 5, "#ffffff", { lw: 2 });
    hibiscus(ctx, R, x0 + 3, sy + d.th * 0.55, 3.2, "#ff5c8a");
    groveStitch(ctx,R,0,x0-6,sy+d.th*.63);
    return;
  }
  const O = OUTFIT[f], wave = pose.reduceMotion ? 0 : t * 0.11 + (r.skirt || 0) * 1.5;
  if (f === 4) for (const side of [-1, 1]) sashRibbon(ctx, R, x0 - side * 4, hipY - 6, d.ll * 1.25, 4.2, O.sash, t, side, r.skirt);
  dressPath(ctx, x0, sy, hemY, wT, wH, shift, f, r.flare, wave);
  ctx.fillStyle = col;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = R.alpha(R.lighten(col, 0.3), 0.55);
  ctx.beginPath(); ctx.ellipse(x0 - wH * 0.55, sy + (hemY - sy) * 0.35, wH * 0.45, (hemY - sy) * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  // Aloha print: tonal monstera leaves under bold hibiscus/plumeria flowers.
  // Prints ride the skirt (shift) so the fabric visibly moves with the hips.
  const H = hemY - sy, ride = (fy) => shift * fy * 0.5;
  const leaves = [[-9, 0.35, 0.6], [7, 0.62, -0.5], [-4, 0.92, 0.3], [10, 1.02, 2.2], [-12, 0.78, -1.9]];
  ctx.fillStyle = R.alpha(O.leaf, f === 4 ? 0.5 : 0.42); ctx.beginPath();
  for (const [fx, fy, a] of leaves) printLeaf(ctx, x0 + fx + ride(fy), sy + H * fy, 2.6, a + Math.sin(t * 0.04 + fx) * 0.08);
  ctx.fill();
  groveStitch(ctx,R,f,x0-5+ride(.52),sy+H*.55);
  const flowers = [[-6, 0.25, 2], [4, 0.45, 2.4], [-2, 0.8, 2.1], [8, 0.95, 1.8], [-10, 1.05, 2.2], [2, 1.2, 1.9]];
  ctx.fillStyle = O.print; ctx.beginPath();
  for (const [fx, fy, sz] of flowers) printFlower(ctx, x0 + fx + ride(fy), sy + H * fy * 0.8, sz * (f >= 3 ? 0.85 : 1), fx * 0.3);
  ctx.fill();
  ctx.fillStyle = O.print2; ctx.beginPath();
  for (const [fx, fy] of flowers) { const cx = x0 + fx + ride(fy), cy = sy + H * fy * 0.8; ctx.moveTo(cx + 1.1, cy); ctx.arc(cx, cy, 1.1, 0, Math.PI * 2); }
  ctx.fill();
  if (O.tapa) { tapaBand(ctx, x0, sy + 2, 20, 3.2, O.tapa); ctx.fillStyle = O.trim; ctx.fillRect(x0 - 20, sy + 5.2, 40, 1.2); }
  if (f === 1) {
    // white eyelet trim along the hem + yellow sash at the waist
    ctx.fillStyle = O.trim; ctx.fillRect(x0 - 30, hemY - 3.2, 60, 1.6);
    ctx.beginPath(); for (let x = -wH; x <= wH; x += 4) { const hx = x0 + x + shift; ctx.moveTo(hx + 1.1, hemY - 1); ctx.arc(hx, hemY - 1, 1.1, 0, Math.PI * 2); } ctx.fill();
    ctx.fillStyle = O.sash; ctx.fillRect(x0 - 30, sy + d.th * 0.5, 60, 2.6);
  }
  if (f >= 3) {
    const gold = f === 3 ? "#ffc53d" : "#ffd35a";
    ctx.fillStyle = gold;
    ctx.fillRect(x0 - 30, hemY - 6, 60, 8);
    ctx.fillRect(x0 - 30, sy + d.th * 0.42, 60, 3.2);
    ctx.fillStyle = f === 3 ? "#8a1522" : "#ffb3d0";
    ctx.beginPath();
    for (let i = -5; i <= 5; i++) { const x = x0 + i * 5 + shift * 0.6; ctx.moveTo(x - 2.5, hemY - 1); ctx.lineTo(x, hemY - 5); ctx.lineTo(x + 2.5, hemY - 1); }
    ctx.fill();
    ctx.fillStyle = gold;
    ctx.beginPath(); ctx.moveTo(x0 - 2.5, sy); ctx.lineTo(x0 + 2.5, sy); ctx.lineTo(x0 + 4 + shift * 0.4, hemY); ctx.lineTo(x0 - 4 + shift * 0.4, hemY); ctx.fill();
    if (f === 4) {
      ctx.fillStyle = "rgba(255,210,120,0.35)";
      ctx.beginPath(); ctx.ellipse(x0 + 6, hemY - 4, 10, 16, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < 4; i++) { const k = (t * 0.01 + i * 0.25) % 1; ctx.globalAlpha = Math.sin(Math.PI * k); ctx.fillRect(x0 - 10 + i * 7, sy + H * (0.2 + k * 0.6), 1.4, 1.4); }
      ctx.globalAlpha = 1;
    }
  }
  ctx.fillStyle = R.alpha(R.darken(col, 0.5), 0.18);
  ctx.beginPath(); ctx.ellipse(x0 + wH * 0.8, hemY, wH * 0.6, (hemY - sy) * 0.9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  dressPath(ctx, x0, sy, hemY, wT, wH, shift, f, r.flare, wave);
  R.paint(ctx, null);
  R.shine(ctx, x0 - wT * 0.4, sy + 5, 2.2, 4, 0.6); // ohana-844: rim cálido del vestido
  if (f === 3) {
    // Super Kilo: teal pareo wrapped over the crimson dress, knotted at the hip;
    // its tie ends swing half a beat behind the skirt.
    const ky = hipY - 3, kx = x0 + wT + 1.5;
    const wrap = [[x0 - wT - 1.5, ky - 3], [kx, ky - 1], [x0 + wH * 0.85 + shift, hemY + 1.5], [x0 - wH * 0.15 + shift * 1.15, hemY + 3.5]];
    R.poly(ctx, wrap, O.pareo, { lw: 2 });
    ctx.save(); ctx.beginPath(); wrap.forEach(([px, py], i) => i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)); ctx.closePath(); ctx.clip();
    ctx.fillStyle = R.alpha(O.pareoLight, 0.7); ctx.beginPath();
    for (const [fx, fy, a] of [[-2, 0.3, 0.4], [6, 0.65, -0.7], [1, 0.95, 1.9]]) printLeaf(ctx, x0 + fx + shift * fy * 0.7, ky + (hemY - ky) * fy, 2.6, a);
    ctx.fill();
    ctx.fillStyle = O.pareoPrint; ctx.beginPath();
    for (const [fx, fy] of [[3, 0.25], [-1, 0.6], [8, 0.85]]) printFlower(ctx, x0 + fx + shift * fy * 0.7, ky + (hemY - ky) * fy, 1.9, fx);
    ctx.fill(); ctx.restore();
    const lag = r.skirt || 0;
    for (const [len, off] of [[d.ll * 0.55, -1.2], [d.ll * 0.42, 1.6]]) {
      const ex = kx + off + Math.sin(t * 0.1 + off) * 1.6 - lag * 4, ey = ky + len;
      R.poly(ctx, [[kx - 1.6, ky], [kx + 1.6, ky], [ex + 1.4, ey], [ex - 1.4, ey + 1.2]], O.pareo, { lw: 1.6 });
    }
    R.ellipse(ctx, kx, ky, 3.2, 2.6, O.pareoLight, { lw: 1.8 });
  }
  if (f === 4) {
    // Flor Solar: layered sunflower-petal hem that ripples with the cloth wave
    const n = 9;
    for (let layer = 0; layer < 2; layer++) for (let i = 0; i < n; i++) {
      const k = (i + layer * 0.5) / (n - 1), x = x0 - wH + shift + k * wH * 2, yy = hemY + 1 + Math.sin(wave + i * 1.25) * 1.1;
      R.ellipse(ctx, x, yy + 2.6 - layer * 1.4, 2.4, 3.6, O.petals[(i + layer) % 3], { lw: 1.4, rot: (k - 0.5) * 0.6 + (r.skirt || 0) * 0.2 });
    }
  }

  if (f === 2) {
    const wy = hipY - 3, n = 11, L = d.ll * 0.62;
    const fan = 0.22 + r.flare * 0.62;
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), x = x0 - 13 + k * 26;
      const ang = (k - 0.5) * 2 * fan - pose.sway * 0.28 + Math.sin(t * 0.13 + i * 0.8) * 0.06 + r.hipX * 0.03 + pose.bounce * (k - 0.5) * 0.3 + (r.skirt || 0) * (0.18 + 0.1 * Math.sin(i * 1.7));
      const ex = x + Math.sin(ang) * L, ey = wy + Math.cos(ang) * L * (1 - r.flare * 0.12);
      const px = Math.cos(ang) * 2, py = -Math.sin(ang) * 2;
      R.poly(ctx, [[x - 2.2, wy], [x + 2.2, wy], [ex + px * 0.3, ey + py * 0.3], [ex - px * 0.3, ey - py * 0.3]],
        i % 2 ? "#6cc04a" : "#8fd65a", { lw: 1.6 });
    }
    R.blob(ctx, [[x0 - 14, wy - 3], [x0 + 14, wy - 3], [x0 + 14.5, wy + 2], [x0 - 14.5, wy + 2]], "#c98a4a", { lw: 2 });
  }
  if (f >= 2) {
    const cols = f === 2 ? ["#ff6f91", "#ffd23f", "#ffffff"] : f === 3 ? ["#ffc53d", "#fff0a0", "#ff9a3d"] : ["#ffffff", "#ffe27a", "#ffd0e6"];
    for (let i = 0; i < 7; i++) {
      const a = 0.15 * Math.PI + (i / 6) * 0.7 * Math.PI;
      R.ellipse(ctx, x0 + 1.5 + Math.cos(a) * 9.5, sy + 1 + Math.sin(a) * 6, 2.8, 2.8, cols[i % 3], { lw: 1.6 });
    }
  }
}

// Kilo Flor Solar: corona-girasol plana detrás del cuerpo (sin gradientes,
// colores planos). Los pétalos laten con la música y se abren en la intro.
const SUN_PETAL = ["#ffd23f", "#ff9a3d"];
function wings(ctx,R,pose,sy){
 // A single halo above the head, separate from hair and shoulders.
 const cy=sy-59,breath=pose.reduceMotion?0:Math.sin(pose.t*.035)*1.2;
 ctx.save();ctx.lineCap='round';ctx.strokeStyle='#c69e55';ctx.lineWidth=4;
 ctx.beginPath();ctx.ellipse(0,cy+breath,19,5,-.06,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#fff9d9';ctx.lineWidth=2;
 ctx.beginPath();ctx.ellipse(0,cy+breath,19,5,-.06,0,Math.PI*2);ctx.stroke();
 ctx.restore();
}

function cape(ctx, R, pose, d, r) {
  const t = pose.t, hipY = -d.ll, sy = hipY - d.th;
  const fly = -pose.sway * 10 + (pose.state === "run" ? 8 : 0) + (pose.air ? 6 : 0) + r.hairUp * 4;
  const bot = -2 - fly * 0.9;
  const pts = [[5, sy + 1], [-4, sy - 1]];
  pts.push([-14 - fly * 0.3, sy + d.th * 0.55]);
  for (let i = 0; i <= 4; i++) {
    const k = i / 4;
    pts.push([-26 - fly * 0.9 + k * 26 + Math.sin(t * 0.11 + k * 4) * 2, lerp(bot, -1, k) + Math.sin(t * 0.15 + k * 5) * 3 * (1 - k * 0.5)]);
  }
  pts.push([4, hipY]);
  R.blob(ctx, pts, "#ffc53d", { shade: false });
  const inner = pts.map(([x, y]) => [x * 0.92 + 0.8, y * 0.94 + (y - sy) * -0.02]);
  inner[0] = [3, sy + 2]; inner[1] = [-3, sy];
  R.blob(ctx, inner, "#b31f30", { line: false });
}

function effects(ctx, R, pose, f, d, r, headTop) {
  const t = pose.t, sy = -d.ll - d.th;
  if (r.fx === "notes") {
    const cols = ["#ffe04a", "#ff9ab0", "#7fe0ff", "#ffd36a"];
    for (let i = 0; i < 4; i++) {
      const k = ((t * 0.022 + i / 4) % 1);
      const nx = 16 + k * 26 + Math.sin(k * 7 + i * 1.7) * 5;
      const ny = sy + 2 - k * 42;
      const alpha = Math.min(1, Math.sin(k * Math.PI) * 2.2);
      ctx.save();
      ctx.globalAlpha *= alpha;
      // Musical ripple wave ring
      ctx.strokeStyle = cols[i % 4];
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(nx, ny + 4, 4 + k * 8, 2 + k * 3, -0.2, 0, Math.PI * 2);
      ctx.stroke();
      // Note glyph with starlight sparkle
      note(ctx, R, nx, ny, 7.5 + (f >= 3 ? 1.5 : 0), cols[i % 4], 1);
      if (i % 2 === 0) {
        hibiscus(ctx, R, nx - 6, ny + 3, 2.5, "#ff6f91", t * 0.08 + i);
      }
      ctx.restore();
    }
  } else if (r.fx === "summon") {
    const oy = headTop - 14 + Math.sin(t * 0.18) * 2.5;
    const god = f >= 3;
    const crownCol = god ? "#ffd36a" : "#ff8ab0";
    glowOrb(ctx, R, 0, oy, 8 + r.fxK * 6, t, crownCol);
    // Floating Polynesian solar crown with petals
    ctx.save();
    ctx.translate(0, oy);
    ctx.rotate(t * 0.04);
    for (let i = 0; i < 6; i++) {
      const ang = i * Math.PI / 3;
      ctx.fillStyle = i % 2 ? "#fff2a0" : crownCol;
      ctx.beginPath();
      ctx.ellipse(Math.cos(ang) * 11, Math.sin(ang) * 6, 4.5, 2.2, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Cascading sunbeam blessing filaments to hands
    ctx.save();
    ctx.strokeStyle = god ? "rgba(255,230,140,0.75)" : "rgba(255,210,225,0.7)";
    ctx.lineWidth = 1.8; ctx.setLineDash([3, 4]); ctx.lineDashOffset = -t * 0.8;
    ctx.beginPath();
    ctx.moveTo(r.handF[0], r.handF[1]); ctx.quadraticCurveTo(12, oy + 7, 0, oy);
    ctx.moveTo(r.handB[0], r.handB[1]); ctx.quadraticCurveTo(-12, oy + 7, 0, oy);
    ctx.stroke();
    // Rising stardust particles
    for (let i = 0; i < 3; i++) {
      const pk = ((t * 0.03 + i / 3) % 1);
      const px = Math.sin(i * 2.3 + t * 0.05) * 14;
      const py = oy + 12 - pk * 24;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath(); ctx.arc(px, py, 1.2 * (1 - pk), 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  } else if (r.fx === "spin") {
    ctx.save();
    ctx.strokeStyle = "rgba(255,240,160,0.75)"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
    for (let i = 0; i < 3; i++) {
      const y = -d.ll * (0.4 + i * 0.5), a0 = t * 0.45 + i * 2.1;
      ctx.beginPath(); ctx.ellipse(0, y, 24 + i * 2.5, 6, 0, a0, a0 + 2.3); ctx.stroke();
    }
    ctx.restore();
    hibiscus(ctx, R, Math.cos(t * 0.3) * 26, -d.ll * 0.6 + Math.sin(t * 0.3) * 4, 4.5, "#ff6f91", t * 0.2);
    hibiscus(ctx, R, Math.cos(t * 0.3 + Math.PI) * 24, -d.ll * 0.7 - Math.sin(t * 0.3) * 3, 3.8, "#ffd23f", -t * 0.2);
  } else if (r.fx === "petal-drift") {
    // ohana-844: descanso con pétalos — 3 pétalos orbitando lento a la
    // altura de la cadera, alfa <=0,5, sin gradientes.
    const cols = ["#ff9ab0", "#ffd36a", "#ffffff"];
    for (let i = 0; i < 3; i++) {
      const a = t * 0.02 + i * (Math.PI * 2 / 3);
      ctx.save();
      ctx.globalAlpha *= 0.5;
      ctx.translate(Math.cos(a) * 20, -d.ll - 4 + Math.sin(a * 1.7) * 5);
      ctx.rotate(a * 1.3);
      ctx.fillStyle = cols[i];
      ctx.beginPath(); ctx.ellipse(0, 0, 3.4, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  } else if (r.fx === "flowers") {
    const cols = ["#ff6f91", "#ffd23f", "#ffffff", "#ff4d6d", "#7fe0ff"];
    for (let i = 0; i < 7; i++) {
      const k = ((t * 0.012 + i / 7) % 1);
      ctx.save();
      ctx.globalAlpha *= Math.min(1, (1 - k) * 2.5);
      hibiscus(ctx, R, Math.sin(i * 2.1 + t * 0.03) * 36 * (0.5 + k), sy - 6 - k * 46, 4 + (i % 3), cols[i % 5], t * 0.05 + i);
      ctx.restore();
    }
  }
}

function drawCrawl(ctx, pose, R) {
  const d = DIM[0], p = pose.phase, s = Math.sin(p), c = Math.cos(p);
  const pink = DRESS[0], dk = R.darken(pink, 0.15);
  const bob = -Math.abs(c) * 2;
  ctx.save();
  ctx.translate(0, bob);
  const r = { mood: "normal", mouth: "smile", paci: true, hairUp: 0.2, wink: false };
  ik(ctx, R, 6, -18, 12 - s * 5, -2 - Math.max(0, -c) * 4, 17, 1, d.aw, R.darken(SKIN, 0.15), { hand: 3.8 });
  const kneeB = [-12 + s * 4, -3 - Math.max(0, c) * 3];
  R.limb(ctx, -10, -14, -12, -9, kneeB[0], kneeB[1], d.lw, dk, { hand: false });
  R.limb(ctx, kneeB[0], kneeB[1], kneeB[0] - 5, kneeB[1] + 1, kneeB[0] - 10, kneeB[1] - 6, d.lw * 0.8, dk, { hand: false });
  R.ellipse(ctx, kneeB[0] - 11, kneeB[1] - 7, 3.2, 4, R.darken(SKIN, 0.15), { lw: 2.2 });
  R.ellipse(ctx, -4, -15, 16, 11, pink);
  R.ellipse(ctx, -3, -11, 9, 5, "#ffffff", { line: false, shade: false });
  const kneeF = [-8 - s * 4, -3 - Math.max(0, -c) * 3];
  R.limb(ctx, -8, -12, -8, -7, kneeF[0], kneeF[1], d.lw, pink, { hand: false });
  R.limb(ctx, kneeF[0], kneeF[1], kneeF[0] - 5, kneeF[1] + 1, kneeF[0] - 10, kneeF[1] - 6, d.lw * 0.8, pink, { hand: false });
  R.ellipse(ctx, kneeF[0] - 11, kneeF[1] - 7, 3.4, 4.2, SKIN, { lw: 2.2 });
  ctx.save();
  ctx.translate(16, -34 + c * 0.8);
  ctx.rotate(0.06 + s * 0.04);
  ctx.scale(0.92, 0.92);
  ponytail(ctx, R, pose, 0, d.hr, r);
  head(ctx, R, pose, 0, d.hr, r);
  ctx.restore();
  ik(ctx, R, 8, -16, 14 + s * 5, -2 - Math.max(0, c) * 4, 17, 1, d.aw, SKIN, { hand: 3.8 });
  ctx.restore();
}


// Cosmetic follow-through only: no player or combat state is written.
const KILO_MOTION_MEDIA=typeof window!=='undefined'&&typeof window.matchMedia==='function'?window.matchMedia('(prefers-reduced-motion: reduce)'):null;
export function kiloFootwork(pose={}){
 if(pose.reduceMotion||KILO_MOTION_MEDIA?.matches||pose.air||!['idle','run'].includes(pose.state||'idle'))return null;
 const unit=v=>Number.isFinite(Number(v))?Math.max(0,Math.min(1,Number(v))):0;
 const landing=unit(pose.land),turn=pose.state==='run'?unit(pose.turnPulse):0,brake=pose.state==='run'?unit(pose.brake):0,running=pose.state==='run'?unit(pose.speed):0;
 return landing>.02||turn>.02||brake>.02||running>.3?{landing,turn,brake,running}:null;
}
function drawKiloFootwork(ctx,pose,f,t){
 const m=kiloFootwork(pose);if(!m)return;ctx.save();ctx.lineCap='round';const petal=f>=3?'#ffe3a8':'#ffb4b7';
 if(m.running>.3)for(let i=0;i<3;i++){const k=((t*.055+i/3)%1+1)%1;ctx.globalAlpha=.42*(1-k)*m.running;ctx.fillStyle=i===1?'#fff3d4':petal;ctx.beginPath();ctx.ellipse(-15-k*22,-2-k*(5+f),2.4,1.2,.4,0,Math.PI*2);ctx.fill();}
 if(m.landing>.02){ctx.globalAlpha=m.landing*.6;ctx.strokeStyle=petal;ctx.lineWidth=1.8;ctx.beginPath();ctx.ellipse(0,-1,12+(1-m.landing)*20,3,0,0,Math.PI*2);ctx.stroke();for(let i=0;i<3;i++){ctx.fillStyle=petal;ctx.beginPath();ctx.ellipse(-9+i*9,-3-(1-m.landing)*12,2,1.2,-.5+i*.5,0,Math.PI*2);ctx.fill();}}
 if(m.turn>.02){ctx.globalAlpha=m.turn*.6;ctx.strokeStyle='#fff1cc';ctx.lineWidth=1.7;ctx.beginPath();ctx.arc(-7,-12,14+f,Math.PI*.55,Math.PI*1.3);ctx.stroke();}
 if(m.brake>.02){ctx.globalAlpha=m.brake*.55;ctx.strokeStyle=petal;ctx.lineWidth=1.4;for(let i=0;i<2;i++){ctx.beginPath();ctx.moveTo(-17-i*5,-3-i*4);ctx.quadraticCurveTo(-25-i*5,-9-i*4,-32-i*5,-5-i*4);ctx.stroke();}}
 ctx.restore();
}

function draw(ctx, pose, R) {
  const f = pose.form, d = DIM[f], t = pose.t, st = pose.state;
  if (f === 0 && st === "run") return drawCrawl(ctx, pose, R);
  const dead = st === "dead";
  drawKiloFootwork(ctx,pose,f,pose.t||0);
  const r = dead ? solve({ ...pose, state: "idle", flourish: 0 }, d, f) : solve(pose, d, f);
  // Land on alternating feet, and protect the face with real elbow movement.
  if(!pose.reduceMotion&&!dead){
   if(st==='run'){const beat=Math.sin(pose.phase);r.footF[1]-=Math.max(0,beat)*1.8;r.footB[1]-=Math.max(0,-beat)*1.8;r.headRot-=beat*.025;}
   if(st==='fall'){r.footF[0]+=2+Math.min(3,Math.abs(pose.vy||0)*.2);r.footB[0]-=2;r.handF[0]+=4;r.handB[0]-=4;}
   if(st==='hurt'){r.handF[0]=7;r.handF[1]=-d.ll-d.th-4;r.handB[0]=-8;r.handB[1]=-d.ll-d.th*.6;r.headRot=-.23*(pose.hurt||.5);r.footF[0]+=5*(pose.hurt||.5);r.footB[0]-=2*(pose.hurt||.5);}
  }
  // Cast-driven follow-through: independent of wall clock and continuous at rest.
  if (!dead && (st === 'cast' || st === 'attack')) {
    const progress = Math.max(0, Math.min(1, Number(st === 'attack' ? pose.atk : pose.cast) || 0));
    const beat = Math.sin(progress * Math.PI), strike = Math.sin(progress * Math.PI * 2);
    const strength = pose.reduceMotion ? .3 : 1;
    r.lean += strike * .12 * strength;
    r.oy += (progress < .35 ? beat * 2 : -beat * 2) * strength;
    r.headRot -= strike * .08 * strength;
    r.hairLag += strike * .3 * strength;
    r.skirt += beat * .35 * strength;
    r.footF[0] += beat * (st === 'attack' ? 4 : 2);
    r.footB[1] -= beat * 2 * strength;
    if (st === 'cast' && pose.castSlot === 0) {
      r.handF[1] += strike * 5 * strength;
      r.headRot = -.08 + beat * .16;
    }
    if (st === 'cast' && pose.castSlot === 2) {
      r.handF[1] += (1 - beat) * 10; r.handB[1] += (1 - beat) * 10;
      r.flare += beat * .5; r.hairUp += beat * .25;
    }
  }
  if(st==='idle'&&pose.kiloPerformance?.kind!=='dance'&&!pose.kiloWelcome&&pose.kiloPresence?.attention>.2){ // ohana-844: en descanso/provocación por fin mira
    const attention=pose.kiloPresence.attention;r.headRot+=(pose.kiloPresence.lookY||0)*.04*attention;r.lean+=(pose.kiloPresence.lookX||0)*.025*attention;
    if(pose.kiloPresence.kind==='friend'||pose.kiloPresence.kind==='memory'){r.mood='happy';r.mouth='smile';}
    else if(pose.kiloPresence.kind==='listen'){r.mood='normal';r.mouth='o';r.hairLag+=attention*.035;}
    if(pose.kiloPresence.a1){
      const {kind,lookX}=pose.kiloPresence;
      if(kind==='memory'){
        r.headRot+=.12*attention;r.handF[0]-=4*attention;r.handF[1]-=8*attention;
        r.handB[0]+=4*attention;r.handB[1]-=5*attention;
      }else if(kind==='listen'){
        (lookX<0?r.handB:r.handF)[1]-=11*attention;
        r.headRot-=.09*attention;
      }else if(kind==='focus'){
        r.lean+=.055*attention;r.handF[1]-=5*attention;r.footF[0]+=4*attention;r.mood='normal';
      }
    }
  }
  const virtuoso=kiloVirtuosoRig(pose,f);
  if(virtuoso.active&&!dead){r.lean+=virtuoso.lean;r.footF[0]+=virtuoso.plant;r.footB[0]-=virtuoso.plant*.4;if(virtuoso.focus)r.mood=st==='attack'?'angry':pose.castSlot===1?'happy':'normal';}
  const hipY = -d.ll, sy = hipY - d.th, al = d.al;
  const hx = 1 + r.hipX * 0.3, hy = sy - d.hr * 0.9;
  if (dead) {
    r.mood = "dead"; r.mouth = "o"; r.paci = false; r.hairUp = -0.3;
    r.handF = [4 + al * 0.8, sy - al * 0.2]; r.handB = [-5 - al * 0.8, sy - al * 0.1];
    r.footF = [6, 0]; r.footB = [-6, 0]; r.headRot = 0.1; r.flare = 0.3;
  }
  // V468: the played ukulele is mirrored — the neck/headstock points to Kilo's
  // LEFT (free space) instead of across the near arm. The fretting (back) hand
  // follows the neck; the strumming hand stays on the body at bx = 1.
  if (r.uke === "play" && !dead) r.handB = [1 - Math.abs(r.handB[0] - 1), r.handB[1]];

  ctx.save();
  if (dead) { ctx.translate(46 + f * 2, -d.hr * 1.12); ctx.rotate(-Math.PI / 2); }
  ctx.translate(r.ox, r.oy);
  if (r.spin !== 1) ctx.scale(r.spin, 1);
  // The chest breathes around the REAL hip joint. Both IK shoulders,
  // hair, dress and the ukulele share this transform; shoes do not scale.
  const life=kiloWelcomeRig(pose,f);
  const bodyT = () => {
    ctx.translate(r.hipX, hipY);ctx.rotate(r.lean);
    if(life.active)ctx.scale(life.ribX,life.ribY);
    ctx.translate(0,-hipY);
  };
  const headT = () => { ctx.translate(hx, sy); ctx.rotate(r.headRot); ctx.translate(0, hy - sy); };
  const skinB = R.darken(SKIN, 0.16);
  const legCol = f === 0 ? DRESS[0] : SKIN;
  const legL = (d.ll - 4) * 1.06;

  ctx.save();
  bodyT();
  if (f === 4 && !dead) wings(ctx, R, pose, sy);
  // Super Kilo keeps a clean silhouette: the wrap carries the motion, without a second cape.
  if (r.fx === "summon" && f >= 1) glowOrb(ctx, R, 0, sy - d.hr * 2 - 6, 12, t, "#fff0c0");
  ctx.save(); headT(); ponytail(ctx, R, pose, f, d.hr, r); ctx.restore();
  if (r.uke === "back") uke(ctx, R, -21, sy + d.th * 0.7, -Math.PI / 2 - 0.55 + pose.sway * 0.1, 13 + f, f === 4);
  if (f === 3) {
    const hb = r.staffUp ? [r.handB[0], r.handB[1]] : r.handB;
    staff(ctx, R, hb[0], hb[1], r.staffUp ? -0.15 : -0.12 - pose.sway * 0.1, 56, t, r.staffUp);
  }
  const backArm = () => {
    ik(ctx, R, -5, sy + 3, r.handB[0], r.handB[1], al, r.backOver || r.backBend ? -1 : 1, d.aw, skinB, { hand: d.aw * 0.72 });
    R.ellipse(ctx, -5, sy + 3, 5, 4.5, R.darken(DRESS[f], 0.15), { lw: 2.4 });
  };
  if (!r.backOver) backArm();
  ctx.restore();

  const leg = (hxp, foot, col, fcol) => {
    const fy = foot[1] - 3.6, fx = foot[0];
    const e = ik(ctx, R, hxp + r.hipX, hipY, fx, fy, legL, -1, d.lw, col, { hand: false });
    R.ellipse(ctx, e[0] + 2.4, e[1] + 0.6, d.lw * 0.7, d.lw * 0.46, fcol, { lw: 2.4 });
  };
  leg(-3, r.footB, f === 0 ? R.darken(DRESS[0], 0.12) : skinB, skinB);
  leg(3, r.footF, legCol, SKIN);

  ctx.save();
  bodyT();
  torso(ctx, R, pose, f, d, r);
  drawKiloVirtuoso(ctx,pose,f,d,r);
  // V462: the back-slung ukulele hangs from a visible strap across the chest,
  // so it no longer floats beside Kilo as a stray stick.
  if (r.uke === "back") kiloUkeStrap(ctx, sy, d, f);
  if(f>=1){
    const count=f===1?3:f===2?5:7;
    for(let i=0;i<count;i++){
      const x=(i-(count-1)/2)*3.5,y=sy+6+Math.abs(i-(count-1)/2)*.8;
      R.ellipse(ctx,x,y,2.2,3.2,f<3?'#76cbb4':'#ffe09a',{lw:1.2});
    }
  }
  const frontArm = () => {
    // V462: when strumming, the elbow points OUT in front of the ukulele instead of
    // looping back across the chest (the brown "C" seen in the companion panel).
    const strumming = r.uke === "play" && r.handF[1] > sy + 3 && r.handF[0] < 4 + al * 0.5;
    const e = ik(ctx, R, 4, sy + 3, r.handF[0], r.handF[1], al, strumming ? -1 : 1, strumming ? d.aw * 1.12 : d.aw, SKIN, { hand: d.aw * (strumming ? 0.95 : 0.75) });
    R.ellipse(ctx, 4, sy + 3.5, 5, 4.5, DRESS[f], { lw: 2.4 });
    if (f === 0) {
      const ang = Math.atan2(e[0] - 4, -(e[1] - sy - 3)) * 0.4 + (r.fx === "notes" ? Math.sin(t * 0.8) * 0.5 : 0) + (st === "attack" ? pose.atk * 1.5 - 0.5 : 0);
      uke(ctx, R, e[0], e[1], ang, 7, false);
    } else if (r.uke === "hand") {
      const a = Math.atan2(e[1] - sy - 3, e[0] - 4), us = 13 + f;
      uke(ctx, R, e[0] + Math.cos(a) * us * 1.55, e[1] + Math.sin(a) * us * 1.55, a + Math.PI, us, f === 4);
      R.ellipse(ctx, e[0], e[1], d.aw * 0.75, d.aw * 0.75, SKIN, { lw: 2.4 });
    }
  };
  // V462 depth: the far arm is NEVER painted over the torso/dress. Arms-up poses
  // (backOver) lift it above the dress but keep it behind the head and near arm.
  if (r.backOver) backArm();
  if (r.uke === "play") {
    const bx = 1, by = sy + al * 0.62;
    uke(ctx, R, bx, by, Math.atan2(r.handB[1] - by, r.handB[0] - bx), 14 + f, f === 4);
    R.ellipse(ctx, r.handB[0], r.handB[1], d.aw * 0.72, d.aw * 0.72, skinB, { lw: 2.4 });
  }
  if (!r.armOver) frontArm();
  if (r.smear > 0) {
    ctx.save();
    const a1 = Math.PI / 2 - r.smearA;
    const rad = al + 12;
    // Outer warm floral chord aura
    ctx.strokeStyle = "rgba(255,210,90," + (0.42 * r.smear).toFixed(3) + ")";
    ctx.lineWidth = 14; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(4, sy + 3, rad, a1 - 1.6, a1); ctx.stroke();
    // Inner vibrant hibiscus pink/coral ribbon
    ctx.strokeStyle = "rgba(255,115,150," + (0.8 * r.smear).toFixed(3) + ")";
    ctx.lineWidth = 6; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(4, sy + 3, rad + 1, a1 - 1.45, a1); ctx.stroke();
    // Intense starlight core
    ctx.strokeStyle = "rgba(255,255,255," + (0.95 * r.smear).toFixed(3) + ")";
    ctx.lineWidth = 2.4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(4, sy + 3, rad, a1 - 1.3, a1); ctx.stroke();
    // Flying musical stardust & hibiscus petals
    if (r.smear > 0.25) {
      for (let i = 0; i < 3; i++) {
        const ang = a1 - 0.25 - i * 0.45;
        const px = 4 + Math.cos(ang) * (rad + (i % 2 ? 4 : -3));
        const py = sy + 3 + Math.sin(ang) * (rad + (i % 2 ? 4 : -3));
        ctx.fillStyle = i === 1 ? "#ffd23f" : "#ff7092";
        ctx.beginPath(); ctx.arc(px, py, 2.2 * r.smear, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(px + 0.6, py - 0.6, 0.9 * r.smear, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.save();
  headT();
  head(ctx, R, pose, f, d.hr, r);
  ctx.restore();
  if (r.armOver) frontArm();
  effects(ctx, R, pose, f, d, r, hy - d.hr);
  ctx.restore();
  ctx.restore();

  if (dead) {
    for (let i = 0; i < 3; i++) {
      const a = t * 0.1 + (i * Math.PI * 2) / 3;
      R.star(ctx, -d.hr * 0.2 + Math.cos(a) * 14, -d.hr * 2.1 + Math.sin(a) * 4, 3.5, "#ffe04a", { lw: 1.5 });
    }
  }
}

export default { id: "kilo", draw };

export function kiloUkeStrap(ctx, sy, d, f) {
  ctx.save(); ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-9, sy + d.th * 0.62); ctx.quadraticCurveTo(-1, sy + d.th * 0.3, 6, sy + 1.5);
  ctx.strokeStyle = "#2a1a22"; ctx.lineWidth = 4.2; ctx.stroke();
  ctx.strokeStyle = f === 4 ? "#f0b040" : "#a5683a"; ctx.lineWidth = 2.2; ctx.stroke();
  ctx.restore();
}
// ohana-844: +18% óptico con un solo mando (F4 +27%: el paso F3->F4 era
// +4%). OPTICAL_SCALE medido y hitboxes intactos; sigue siendo la pequeña.
export const KILO_VISUAL_H=Object.freeze([71,85,97,109,132]);
