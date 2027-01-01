// SALA PIZZA — «La Cena que el Eco Enfrió» (ohana-845)
// Fondo continuo puerto-horno: sin paneles ni switch de zona. Cada capa es
// función continua de cam (parallax) y la paleta interpola frío→tibio con
// `progress` (lerp, nunca se elige una parada). Las tres mesas de la familia
// (Kilo, Frita, Michi) se calientan en cascada solapada con progress: vapor,
// hilos de queso y cabezas que se levantan son funciones continuas de su
// calor, no estados. Landmark: el Gran Horno del Puerto se acerca, crece y
// respira con progress. Sin imports, determinista (hash), ≤2 gradientes.
// Solo métodos canvas básicos (quadratic, ellipse, arc).

export const SALA = { hero: 'pizza', nombre: 'La Cena que el Eco Enfrió', landmark: 'El Gran Horno del Puerto' };

const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k); };
// Hash determinista 0..1.
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// Paleta frío (Eco) -> tibio (cena despierta): paradas SOLO de interpolación.
const COLD = {
  skyTop: [34, 48, 82], skyMid: [78, 102, 132], skyBot: [150, 164, 172],
  sea: [44, 82, 104], far: [54, 66, 92], mid: [66, 62, 84], ground: [58, 58, 76],
  stone: [96, 100, 116], mouth: [26, 24, 34], cloth: [148, 158, 174],
  wood: [74, 62, 64], accent: [150, 170, 190],
};
const WARM = {
  skyTop: [86, 46, 78], skyMid: [196, 102, 82], skyBot: [250, 186, 112],
  sea: [66, 116, 120], far: [104, 64, 72], mid: [138, 78, 62], ground: [112, 70, 54],
  stone: [164, 102, 74], mouth: [70, 28, 16], cloth: [242, 226, 198],
  wood: [110, 70, 48], accent: [255, 176, 92],
};
const BOSS_TINT = [92, 30, 40];
const CHEESE = [255, 198, 66];
const CREAM = [255, 240, 214];

function palette(p, bossI) {
  const out = {};
  for (const key in COLD) {
    let r = lerp(COLD[key][0], WARM[key][0], p);
    let g = lerp(COLD[key][1], WARM[key][1], p);
    let b = lerp(COLD[key][2], WARM[key][2], p);
    if (bossI > 0 && (key === 'skyTop' || key === 'skyMid' || key === 'far')) {
      const k = 0.36 * bossI;
      r = lerp(r, BOSS_TINT[0], k); g = lerp(g, BOSS_TINT[1], k); b = lerp(b, BOSS_TINT[2], k);
    }
    out[key] = [r, g, b];
  }
  return out;
}
const css = (col, alpha) => alpha === undefined
  ? `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`
  : `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${clamp(alpha, 0, 1)})`;
const mix = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];

// Normaliza la vista v={cam,W,H,t,reduced,player,progress,seals,enemies,boss}.
function view(v) {
  v = v || {};
  const W = clamp(v.W || 960, 160, 4096), H = clamp(v.H || 540, 120, 4096);
  const cam = (v.cam && typeof v.cam === 'object') ? v.cam
    : { x: (typeof v.cam === 'number' ? v.cam : 0), y: 0 };
  const camX = cam.x || 0, camY = cam.y || 0;
  let prog = (typeof v.progress === 'number' && isFinite(v.progress)) ? v.progress : 0;
  if (prog > 1) prog /= 100;                       // admite 0..100
  prog = clamp(prog, 0, 1);
  const bossI = v.boss ? clamp(
    (typeof v.boss === 'object' && typeof v.boss.intensity === 'number') ? v.boss.intensity : 1, 0, 1) : 0;
  const sealsRaw = Array.isArray(v.seals) ? v.seals.length : (v.seals || 0);
  const seals = clamp(sealsRaw, 0, 3);
  const toScreen = (e) => {
    if (!e || typeof e.x !== 'number') return null;
    let x = e.x - camX, y = (typeof e.y === 'number' ? e.y : camY + H * 0.8) - camY;
    if ((x < -80 || x > W + 80) && e.x >= 0 && e.x <= W) x = e.x; // coords ya en pantalla
    return { x, y, vx: e.vx || 0, vy: e.vy || 0, grounded: e.grounded };
  };
  const player = toScreen(v.player);
  const enemies = (Array.isArray(v.enemies) ? v.enemies : []).slice(0, 6).map(toScreen).filter(Boolean);
  return {
    W, H, camX, camY, prog, bossI, seals, player, enemies,
    tt: v.reduced ? 0 : (v.t || 0),               // reduced: tiempo congelado
    u: Math.min(W / 960, H / 540) || 1,
    ground: H * 0.84 - clamp(camY, -400, 900) * 0.05,
  };
}

// Índices de mundo visibles para una capa con parallax `f` y paso `step`:
// x = i*step - camX*f es continua en camX (sin saltos de zona).
function span(s, f, step) {
  const i0 = Math.floor((s.camX * f - step) / step);
  const n = Math.ceil(s.W / step) + 2;
  return { i0, n, x: (i) => i * step - s.camX * f };
}

export function drawSala(c, v) {
  if (!c) return;
  const s = view(v), { W, H, tt, prog: p, u } = s;
  const pal = palette(smooth(p), s.bossI);
  const horizon = H * 0.62 - clamp(s.camY, -400, 900) * 0.04;
  c.save();

  // ── Cielo (gradiente 1/2) + sol/luna que se calienta ──────────────────
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, css(pal.skyTop));
  sky.addColorStop(0.58, css(pal.skyMid));
  sky.addColorStop(1, css(pal.skyBot));
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  const sunX = W * (0.16 + 0.1 * p) - 26 * u * Math.tanh(s.camX / 3200);
  const sunY = H * (0.3 - 0.13 * p);
  c.fillStyle = css(mix([210, 220, 235], [255, 196, 110], p), 0.16 + 0.2 * p);
  c.beginPath(); c.arc(sunX, sunY, 58 * u + 14 * p * u, 0, TAU); c.fill();
  c.fillStyle = css(mix([225, 232, 242], [255, 214, 140], p), 0.9);
  c.beginPath(); c.arc(sunX, sunY, 30 * u, 0, TAU); c.fill();

  // ── Mar del puerto + barcas (parallax 0.12) ───────────────────────────
  c.fillStyle = css(pal.sea);
  c.fillRect(0, horizon, W, s.ground - horizon + 2);
  c.strokeStyle = css(mix(pal.sea, [255, 220, 170], 0.25 + 0.55 * p), 0.5);
  c.lineWidth = Math.max(1, 1.6 * u);
  c.beginPath();
  const sp = span(s, 0.3, 150 * u + 40);
  for (let k = 0; k < sp.n; k++) {
    const i = sp.i0 + k, x = sp.x(i) + hash(i * 3) * 60 * u;
    const y = horizon + 12 * u + hash(i * 7) * (s.ground - horizon - 24 * u);
    const wob = Math.sin(tt * 1.3 + i * 1.7) * 4 * u;
    c.moveTo(x + wob, y); c.lineTo(x + wob + (22 + hash(i) * 30) * u, y);
  }
  c.stroke();
  const boats = span(s, 0.12, 460 * u + 120);
  for (let k = 0; k < boats.n; k++) {
    const i = boats.i0 + k, x = boats.x(i) + hash(i * 11) * 140 * u;
    const y = horizon + 16 * u + hash(i * 5) * 26 * u + Math.sin(tt * 0.9 + i * 2.1) * 2.5 * u;
    c.fillStyle = css(pal.far);
    c.fillRect(x - 26 * u, y, 52 * u, 8 * u);                    // casco
    c.fillRect(x - 1.5 * u, y - 44 * u, 3 * u, 44 * u);          // mástil
    c.fillStyle = css(mix(pal.cloth, CHEESE, 0.35 * p), 0.92);  // vela-queso
    c.beginPath();
    c.moveTo(x + 3 * u, y - 42 * u);
    c.lineTo(x + 3 * u, y - 4 * u);
    c.lineTo(x + (24 + 6 * Math.sin(tt * 1.1 + i)) * u, y - 6 * u);
    c.fill();
  }

  // ── Tejados lejanos + chimeneas (parallax 0.2) ────────────────────────
  const roofs = span(s, 0.2, 170 * u + 40);
  c.fillStyle = css(pal.far);
  c.beginPath();
  c.moveTo(-20, horizon + 4);
  for (let k = 0; k < roofs.n; k++) {
    const i = roofs.i0 + k, x = roofs.x(i), w = 170 * u + 40;
    const top = horizon - (46 + hash(i * 13) * 54) * u;
    c.lineTo(x, top); c.lineTo(x + w * 0.55, top - 16 * u); c.lineTo(x + w, top + 8 * u);
  }
  c.lineTo(W + 20, horizon + 4);
  c.fill();
  // Ventanas lejanas: se encienden de forma continua con progress.
  const winF = span(s, 0.2, 86 * u + 26);
  for (let k = 0; k < winF.n; k++) {
    const i = winF.i0 + k;
    const lit = smooth(p * 1.3 - hash(i * 17) * 0.55);
    c.fillStyle = css(mix(pal.far, [255, 196, 110], lit), 0.35 + 0.65 * lit);
    c.fillRect(winF.x(i), horizon - (26 + hash(i * 19) * 44) * u, 9 * u, 12 * u);
  }
  // Humo de chimeneas: sube más y más denso según se calienta la cena.
  c.fillStyle = css(mix([200, 208, 220], CREAM, p), 0.1 + 0.22 * p);
  c.beginPath();
  const chim = span(s, 0.2, 340 * u + 80);
  for (let k = 0; k < chim.n; k++) {
    const i = chim.i0 + k;
    for (let j = 0; j < 2; j++) {
      const rise = ((tt * (0.05 + 0.06 * p) + hash(i * 23 + j)) % 1);
      c.arc(chim.x(i) + Math.sin(tt * 0.7 + i + j * 2) * 6 * u * rise,
        horizon - (86 + rise * 70) * u, (7 + rise * 15) * u, 0, TAU);
    }
  }
  c.fill();

  // ── GRAN HORNO landmark: se acerca, crece y respira con progress ──────
  const breathe = 1 + Math.sin(tt * 1.35) * 0.016 * (0.35 + 0.65 * p);
  const ovenS = (0.6 + 0.66 * p) * breathe;                       // escala continua
  const ovenX = W * (0.8 - 0.27 * p) - 30 * u * Math.tanh(s.camX / 3000);
  const ovenBase = s.ground + 6 * u;
  const ow = 300 * u * ovenS, oh = 300 * u * ovenS;
  // Resplandor de la boca (gradiente 2/2), intensidad continua.
  const glow = c.createLinearGradient(ovenX, ovenBase - oh * 0.62, ovenX, ovenBase);
  glow.addColorStop(0, css([255, 150, 60], 0));
  glow.addColorStop(1, css([255, 140, 50], 0.1 + 0.34 * p + 0.2 * s.bossI));
  c.fillStyle = glow;
  c.beginPath(); c.arc(ovenX, ovenBase - oh * 0.34, ow * 0.72, 0, TAU); c.fill();
  // Cuerpo: cúpula de piedra + base + chimenea.
  c.fillStyle = css(pal.stone);
  c.beginPath();
  c.moveTo(ovenX - ow / 2, ovenBase);
  c.quadraticCurveTo(ovenX - ow / 2, ovenBase - oh, ovenX, ovenBase - oh);
  c.quadraticCurveTo(ovenX + ow / 2, ovenBase - oh, ovenX + ow / 2, ovenBase);
  c.fill();
  c.fillStyle = css(mix(pal.stone, [60, 40, 34], 0.35));
  c.fillRect(ovenX - ow * 0.56, ovenBase - 14 * u * ovenS, ow * 1.12, 16 * u * ovenS);
  c.fillStyle = css(mix(pal.stone, [70, 46, 40], 0.25));
  c.fillRect(ovenX + ow * 0.24, ovenBase - oh * 1.12, ow * 0.13, oh * 0.3);
  // Ladrillos: arcos concéntricos que laten con la respiración.
  c.strokeStyle = css(mix(pal.stone, [52, 36, 34], 0.45), 0.55);
  c.lineWidth = Math.max(1, 2.4 * u * ovenS);
  c.beginPath();
  for (let j = 1; j <= 3; j++) c.arc(ovenX, ovenBase - oh * 0.06, ow * (0.3 + j * 0.11), Math.PI * 1.08, Math.PI * 1.92);
  c.stroke();
  // Boca del horno + fuego interior.
  const mw = ow * 0.44, mh = oh * 0.52, my = ovenBase - 12 * u * ovenS;
  c.fillStyle = css(pal.mouth);
  c.beginPath();
  c.moveTo(ovenX - mw / 2, my);
  c.quadraticCurveTo(ovenX - mw / 2, my - mh, ovenX, my - mh);
  c.quadraticCurveTo(ovenX + mw / 2, my - mh, ovenX + mw / 2, my);
  c.fill();
  c.fillStyle = css(mix([120, 60, 40], [255, 150, 56], p), 0.35 + 0.6 * p);
  c.beginPath(); c.ellipse(ovenX, my - mh * 0.3, mw * 0.36, mh * 0.3, 0, 0, TAU); c.fill();
  c.fillStyle = css(mix([255, 170, 80], [255, 220, 130], p), 0.35 + 0.6 * p);
  c.beginPath();
  for (let j = -1; j <= 1; j++) {
    const fx = ovenX + j * mw * 0.2;
    const fh = mh * (0.34 + 0.4 * p + 0.3 * s.bossI) * (1 + Math.sin(tt * 6.5 + j * 2.2) * 0.16) * (j === 0 ? 1.25 : 0.85);
    c.moveTo(fx - mw * 0.09, my - 2);
    c.quadraticCurveTo(fx, my - fh, fx + mw * 0.09, my - 2);
  }
  c.fill();
  // Ojos-brasa del Chef en la boca cuando hay jefe.
  if (s.bossI > 0) {
    c.fillStyle = css([255, 90, 50], 0.85 * s.bossI);
    c.beginPath();
    c.arc(ovenX - mw * 0.16, my - mh * 0.72, 4.5 * u * ovenS, 0, TAU);
    c.arc(ovenX + mw * 0.16, my - mh * 0.72, 4.5 * u * ovenS, 0, TAU);
    c.fill();
  }
  // Humo-vapor del horno: columna en S, más viva al calentarse.
  c.strokeStyle = css(CREAM, 0.14 + 0.4 * p);
  c.lineWidth = Math.max(1, 5 * u * ovenS);
  c.beginPath();
  const sway = Math.sin(tt * 0.8) * 10 * u;
  c.moveTo(ovenX + ow * 0.3, ovenBase - oh * 1.12);
  c.quadraticCurveTo(ovenX + ow * 0.3 + sway, ovenBase - oh * 1.34,
    ovenX + ow * 0.3 - sway, ovenBase - oh * (1.42 + 0.22 * p));
  c.stroke();
  // Pala de horno apoyada (guiño «¡A la pala!»), se inclina con el jefe.
  const peelTilt = s.bossI * 0.35 + Math.sin(tt * 1.35) * 0.02;
  c.strokeStyle = css(pal.wood);
  c.lineWidth = Math.max(1, 5 * u * ovenS);
  c.beginPath();
  c.moveTo(ovenX - ow * 0.62, ovenBase);
  c.lineTo(ovenX - ow * (0.62 - peelTilt * 0.4), ovenBase - oh * 0.62);
  c.stroke();
  c.fillStyle = css(mix(pal.wood, CHEESE, 0.3));
  c.beginPath();
  c.ellipse(ovenX - ow * (0.62 - peelTilt * 0.4), ovenBase - oh * 0.68,
    20 * u * ovenS, 14 * u * ovenS, peelTilt, 0, TAU);
  c.fill();

  // ── Fachadas trattoria (parallax 0.42): toldos y ventanas ─────────────
  const fac = span(s, 0.42, 250 * u + 60);
  c.fillStyle = css(pal.mid);
  c.beginPath();
  c.moveTo(-20, s.ground + 4);
  for (let k = 0; k < fac.n; k++) {
    const i = fac.i0 + k, x = fac.x(i), w = 250 * u + 60;
    const top = s.ground - (120 + hash(i * 29) * 70) * u;
    c.lineTo(x, top); c.lineTo(x + w, top);
  }
  c.lineTo(W + 20, s.ground + 4);
  c.fill();
  const winM = span(s, 0.42, 92 * u + 30);
  for (let k = 0; k < winM.n; k++) {
    const i = winM.i0 + k;
    const lit = smooth(p * 1.45 - hash(i * 31) * 0.6);
    c.fillStyle = css(mix(pal.mid, [255, 204, 120], lit), 0.4 + 0.6 * lit);
    c.fillRect(winM.x(i), s.ground - (58 + hash(i * 37) * 78) * u, 13 * u, 18 * u);
  }
  c.fillStyle = css(mix([122, 64, 66], [196, 74, 62], p), 0.95);   // toldos
  c.beginPath();
  const awn = span(s, 0.42, 250 * u + 60);
  for (let k = 0; k < awn.n; k++) {
    const x = awn.x(awn.i0 + k) + 26 * u, y = s.ground - 96 * u;
    c.moveTo(x, y); c.lineTo(x + 104 * u, y);
    c.lineTo(x + 92 * u, y + 20 * u); c.lineTo(x + 12 * u, y + 20 * u);
  }
  c.fill();

  // ── Suelo: empedrado del puerto (parallax 0.85) ───────────────────────
  c.fillStyle = css(pal.ground);
  c.fillRect(0, s.ground, W, H - s.ground);
  c.fillStyle = css(mix(pal.ground, [255, 190, 120], 0.12 + 0.3 * p), 0.8);
  c.beginPath();
  const cob = span(s, 0.85, 118 * u + 34);
  for (let k = 0; k < cob.n; k++) {
    const i = cob.i0 + k;
    c.ellipse(cob.x(i), s.ground + (18 + hash(i * 41) * (H - s.ground - 30)) ,
      30 * u, 6 * u, 0, 0, TAU);
  }
  c.fill();
  // Charco de salsa que brilla con el calor.
  c.fillStyle = css(mix([120, 60, 54], [206, 74, 52], p), 0.35 + 0.4 * p);
  c.beginPath();
  const pud = span(s, 0.85, 720 * u + 180);
  for (let k = 0; k < pud.n; k++)
    c.ellipse(pud.x(pud.i0 + k) + 200 * u, s.ground + 30 * u, 52 * u, 8 * u, 0, 0, TAU);
  c.fill();

  // ── Hilos de queso tendidos entre postes (parallax 0.55) ──────────────
  const poles = span(s, 0.55, 330 * u + 80);
  const threadY = H * 0.3;
  c.strokeStyle = css(CHEESE, 0.25 + 0.55 * p);
  c.lineWidth = Math.max(1, 2.2 * u);
  c.beginPath();
  const dripPts = [];
  for (let k = 0; k < poles.n - 1; k++) {
    const x0 = poles.x(poles.i0 + k), x1 = poles.x(poles.i0 + k + 1);
    const sag = (30 - 12 * p + Math.sin(tt * 1.6 + k * 1.9) * 3) * u; // se tensa al calentar
    c.moveTo(x0, threadY);
    c.quadraticCurveTo((x0 + x1) / 2, threadY + sag * 2, x1, threadY);
    dripPts.push([(x0 + x1) / 2, threadY + sag + 6 * u]);
  }
  c.stroke();
  c.fillStyle = css(CHEESE, 0.35 + 0.55 * p);
  c.beginPath();
  for (const [x, y] of dripPts) c.arc(x, y + Math.sin(tt * 2 + x * 0.02) * 2 * u, 3.4 * u, 0, TAU);
  c.fill();

  // ── Reacción enemigos: anillos de escarcha del Eco tras ellos ─────────
  if (s.enemies.length) {
    c.strokeStyle = css([170, 210, 240], 0.55);
    c.lineWidth = Math.max(1, 2 * u);
    c.beginPath();
    for (const e of s.enemies) c.ellipse(e.x, e.y + 26 * u, 30 * u, 9 * u, 0, 0, TAU);
    c.stroke();
    c.fillStyle = css([200, 228, 250], 0.5);
    c.beginPath();
    for (const e of s.enemies) c.arc(e.x, e.y - 34 * u + Math.sin(tt * 2.4 + e.x * 0.05) * 3 * u, 3 * u, 0, TAU);
    c.fill();
  }

  // ── Mesas de la familia: Kilo · Frita · Michi, calor en cascada ───────
  // Diorama acotado (parallax suave tanh): las tres mesas siempre en cuadro
  // para leer el frío→tibio; su calor warm_i es continuo y solapado.
  const tableShift = -44 * u * Math.tanh(s.camX / 2600);
  const heroes = [
    { fx: 0.15, body: [86, 168, 150], extra: 'shell' },   // Kilo
    { fx: 0.5, body: [232, 150, 72], extra: 'cape' },     // Frita
    { fx: 0.85, body: [150, 130, 200], extra: 'ears' },   // Michi
  ];
  heroes.forEach((hero, idx) => {
    const warm = smooth((p - idx * 0.28) / 0.44);          // cascada continua
    const tx = W * hero.fx + tableShift;
    const ty = s.ground + 8 * u;
    const tw = 168 * u;
    const bodyCol = mix(mix(hero.body, [120, 126, 140], 0.72), hero.body, warm);
    // Farol de sello sobre la mesa: se enciende con seals (fraccionario).
    const lit = clamp(s.seals - idx, 0, 1);
    const lampY = ty - 168 * u + Math.sin(tt * 1.2 + idx * 2) * 3 * u;
    c.fillStyle = css([255, 190, 100], 0.08 + 0.3 * Math.max(lit, warm * 0.7));
    c.beginPath(); c.arc(tx, lampY, 30 * u, 0, TAU); c.fill();
    c.fillStyle = css(mix([110, 116, 132], [255, 204, 116], Math.max(lit, warm * 0.55)));
    c.beginPath(); c.arc(tx, lampY, 10 * u, 0, TAU); c.fill();
    c.fillStyle = css(pal.wood);
    c.fillRect(tx - 7 * u, lampY - 16 * u, 14 * u, 5 * u);
    // Durmiente tras la mesa: cabeza que se levanta con el calor.
    const lift = warm * 17 * u;
    const bob = Math.sin(tt * (0.7 + warm * 1.1) + idx * 2.4) * (1.5 + 2.5 * warm) * u;
    const headX = tx - tw * 0.22, headY = ty - 74 * u - lift + bob;
    if (hero.extra === 'cape') {                            // capa-manta de Frita
      c.fillStyle = css(mix(bodyCol, [150, 60, 70], 0.45));
      c.beginPath();
      c.moveTo(headX - 6 * u, headY - 8 * u);
      c.quadraticCurveTo(headX - 52 * u, ty - 40 * u, headX - 44 * u, ty - 4 * u);
      c.lineTo(headX + 16 * u, ty - 4 * u);
      c.fill();
    }
    c.fillStyle = css(bodyCol);
    c.beginPath();
    c.ellipse(tx - tw * 0.2, ty - 40 * u - lift * 0.4, 34 * u, 26 * u - lift * 0.25, 0, 0, TAU);
    c.arc(headX, headY, 19 * u, 0, TAU);
    c.fill();
    if (hero.extra === 'shell') {                           // caracola de Kilo
      c.strokeStyle = css(mix(bodyCol, CREAM, 0.35 + 0.4 * warm));
      c.lineWidth = Math.max(1, 3 * u);
      c.beginPath(); c.arc(tx - tw * 0.2, ty - 46 * u - lift * 0.4, 15 * u, 0.4, TAU * 0.92); c.stroke();
    } else if (hero.extra === 'ears') {                     // orejas de Michi
      c.fillStyle = css(bodyCol);
      c.beginPath();
      c.moveTo(headX - 15 * u, headY - 12 * u); c.lineTo(headX - 17 * u, headY - 30 * u); c.lineTo(headX - 3 * u, headY - 17 * u);
      c.moveTo(headX + 15 * u, headY - 12 * u); c.lineTo(headX + 17 * u, headY - 30 * u); c.lineTo(headX + 3 * u, headY - 17 * u);
      c.fill();
    }
    // Ojo: cerrado en frío (línea), abierto al despertar (punto) — alfa continua.
    c.fillStyle = css([40, 32, 40], 0.25 + 0.75 * warm);
    c.beginPath(); c.arc(headX + 7 * u, headY - 2 * u, (1.6 + 2.2 * warm) * u, 0, TAU); c.fill();
    // Mantel a cuadros + pedestal.
    c.fillStyle = css(mix(pal.cloth, [255, 250, 238], warm * 0.5));
    c.beginPath();
    c.moveTo(tx - tw / 2, ty - 34 * u);
    c.lineTo(tx + tw / 2, ty - 34 * u);
    c.lineTo(tx + tw * 0.42, ty + 16 * u);
    c.lineTo(tx - tw * 0.42, ty + 16 * u);
    c.fill();
    c.fillStyle = css(mix([150, 70, 70], [206, 62, 54], warm), 0.35 + 0.5 * warm);
    for (let q = 0; q < 4; q++)
      c.fillRect(tx - tw * 0.4 + q * tw * 0.21, ty - 30 * u + (q % 2) * 20 * u, tw * 0.13, 12 * u);
    c.fillStyle = css(pal.wood);
    c.fillRect(tx - 8 * u, ty + 14 * u, 16 * u, 26 * u);
    // Plato humeante + hilo de queso plato→hocico (se estira con el calor
    // y se inclina hacia Pizza si está cerca: «huele a casa»).
    const plateX = tx + tw * 0.18, plateY = ty - 40 * u;
    c.fillStyle = css(mix([190, 196, 208], CREAM, warm));
    c.beginPath(); c.ellipse(plateX, plateY, 30 * u, 9 * u, 0, 0, TAU); c.fill();
    c.fillStyle = css(mix([196, 170, 140], [240, 176, 84], warm));
    c.beginPath(); c.ellipse(plateX, plateY - 5 * u, 21 * u, 8 * u, 0, 0, TAU); c.fill();
    let pullX = 0, pullY = 0;
    if (s.player) {
      const d = Math.hypot(s.player.x - tx, s.player.y - ty);
      const near = clamp(1 - d / (420 * u + 160), 0, 1);
      pullX = (s.player.x - plateX) * 0.16 * near;
      pullY = (s.player.y - plateY) * 0.1 * near;
    }
    c.strokeStyle = css(CHEESE, 0.2 + 0.75 * warm);
    c.lineWidth = Math.max(1, 2.4 * u);
    c.beginPath();
    c.moveTo(plateX, plateY - 8 * u);
    c.quadraticCurveTo((plateX + headX) / 2 + pullX, plateY - (16 + 20 * warm) * u + pullY,
      headX + 12 * u, headY + 8 * u);
    c.stroke();
    // Vapor en S: altura/alfa ∝ calor; se dobla hacia Pizza y tiembla con jefe.
    const bend = (s.player ? clamp((s.player.x - tx) / W, -1, 1) * 20 * u : 0)
      + Math.sin(tt * 9 + idx * 3) * 4 * u * s.bossI;
    c.strokeStyle = css(CREAM, 0.07 + 0.5 * warm);
    c.lineWidth = Math.max(1, 3.4 * u);
    c.beginPath();
    for (let j = -1; j <= 1; j += 2) {
      const vx = plateX + j * 13 * u, vh = (26 + 74 * warm) * u;
      const ph = Math.sin(tt * (1.1 + warm) + idx * 2 + j) * 6 * u;
      c.moveTo(vx, plateY - 12 * u);
      c.quadraticCurveTo(vx + ph + bend * 0.4, plateY - 12 * u - vh * 0.55,
        vx - ph + bend, plateY - 12 * u - vh);
    }
    c.stroke();
  });

  // ── Fauna: burbujas de mozzarella que saltan entre mesas ──────────────
  // Frías: aplastadas y dormidas. Tibias: saltan. Cerca de Pizza se inflan;
  // cerca de un enemigo o con jefe se encogen (leen la escena).
  const bub = span(s, 0.68, 270 * u + 70);
  const bodies = [], eyes = [];
  for (let k = 0; k < bub.n; k++) {
    const i = bub.i0 + k;
    const x = bub.x(i) + hash(i * 43) * 90 * u;
    let inflate = 0.55 + 0.45 * p, squash = 0;
    if (s.player) inflate += clamp(1 - Math.abs(s.player.x - x) / (300 * u + 120), 0, 1) * 0.45;
    for (const e of s.enemies) squash = Math.max(squash, clamp(1 - Math.abs(e.x - x) / (220 * u + 80), 0, 1));
    squash = Math.max(squash, s.bossI * 0.7);
    const hop = Math.abs(Math.sin(tt * (1.6 + p * 1.6) + hash(i * 47) * TAU)) * (4 + 20 * p) * u * (1 - squash * 0.8);
    const r = (13 + hash(i * 53) * 7) * u * inflate * (1 - squash * 0.25);
    const y = s.ground + 34 * u - hop;
    bodies.push([x, y, r, r * (0.72 + 0.28 * inflate - squash * 0.3)]);
    eyes.push([x - r * 0.34, y - r * 0.18], [x + r * 0.34, y - r * 0.18]);
  }
  c.fillStyle = css(mix([216, 208, 196], [255, 232, 186], p), 0.96);
  c.beginPath();
  for (const [x, y, rx, ry] of bodies) c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fill();
  c.fillStyle = css([58, 42, 36], 0.85);
  for (const [x, y] of eyes) c.fillRect(x - 1.8 * u, y - 1.8 * u, 3.6 * u, 3.6 * u);
  // Hilos que las unen al suelo al saltar (queso que se estira).
  c.strokeStyle = css(CHEESE, 0.3 + 0.45 * p);
  c.lineWidth = Math.max(1, 2 * u);
  c.beginPath();
  for (const [x, y, , ry] of bodies) { c.moveTo(x, y + ry * 0.8); c.lineTo(x, s.ground + 40 * u); }
  c.stroke();

  // ── Reacción jugador: charco de calor bajo Pizza ──────────────────────
  if (s.player) {
    const air = (s.player.grounded === false || s.player.vy < -40) ? 0.55 : 1;
    const pulse = 1 + Math.sin(tt * 3.2) * 0.08;
    c.fillStyle = css([255, 170, 80], (0.1 + 0.22 * p) * air);
    c.beginPath();
    c.ellipse(s.player.x, Math.min(s.player.y + 30 * u, s.ground + 44 * u),
      56 * u * pulse * air, 13 * u * air, 0, 0, TAU);
    c.fill();
    c.fillStyle = css(CHEESE, 0.05 + 0.1 * p);
    c.beginPath(); c.arc(s.player.x, s.player.y, 44 * u * pulse, 0, TAU); c.fill();
  }

  c.restore();
}

export function drawSalaForeground(c, v) {
  if (!c) return;
  const s = view(v), { W, H, tt, prog: p, u } = s;
  const pal = palette(smooth(p), s.bossI);
  c.save();

  // ── Banderines de fiesta (parallax 1.15): se mecen, tiemblan con jefe ─
  const shake = Math.sin(tt * 11) * 5 * u * s.bossI;
  c.strokeStyle = css(mix(pal.wood, [40, 26, 30], 0.4), 0.9);
  c.lineWidth = Math.max(1, 2 * u);
  c.beginPath();
  for (let swag = 0; swag < 2; swag++) {
    const y0 = H * (0.015 + swag * 0.055);
    c.moveTo(-30, y0);
    c.quadraticCurveTo(W / 2, y0 + H * 0.16 + shake, W + 30, y0 - H * 0.01);
  }
  c.stroke();
  const flags = span(s, 1.15, 118 * u + 34);
  const flagCols = [mix([150, 76, 80], [214, 70, 60], p), mix([196, 190, 178], CREAM, p)];
  for (let parity = 0; parity < 2; parity++) {
    c.fillStyle = css(flagCols[parity], 0.94);
    c.beginPath();
    for (let k = 0; k < flags.n; k++) {
      const i = flags.i0 + k;
      if (((i % 2) + 2) % 2 !== parity) continue;
      const x = flags.x(i);
      const fr = clamp(x / W, 0, 1);
      const y = H * 0.015 + Math.sin(fr * Math.PI) * H * 0.08
        + Math.sin(tt * 2.1 + i * 1.3) * (2.5 + 6 * s.bossI) * u + shake * fr;
      const fw = 34 * u, fh = (44 + hash(i * 59) * 14) * u;
      const skew = Math.sin(tt * 2.6 + i) * 5 * u * (0.4 + s.bossI);
      c.moveTo(x - fw / 2, y); c.lineTo(x + fw / 2, y);
      c.lineTo(x + skew, y + fh);
    }
    c.fill();
  }

  // ── Manteles foreground (parallax 1.15): Pizza pasa ENTRE mesas ───────
  // Siluetas cálidas oscuras en franja inferior con huecos; plato y vapor
  // encima. Se calientan (color/vapor) con progress como las mesas del fondo.
  const cloths = span(s, 1.15, 660 * u + 160);
  const dark = mix([42, 34, 48], [58, 32, 28], p);
  const clothPts = [];
  c.fillStyle = css(dark, 0.92);
  c.beginPath();
  for (let k = 0; k < cloths.n; k++) {
    const i = cloths.i0 + k;
    const x = cloths.x(i), w = 330 * u, top = H - 74 * u;
    clothPts.push([x, top, w]);
    c.moveTo(x, top);
    c.lineTo(x + w, top);
    c.lineTo(x + w * 0.94, H + 6);
    // borde inferior ondulado (flecos del mantel)
    c.quadraticCurveTo(x + w * 0.7, H - 16 * u, x + w * 0.5, H + 6);
    c.quadraticCurveTo(x + w * 0.3, H - 16 * u, x + w * 0.06, H + 6);
  }
  c.fill();
  // Cuadros del mantel, más vivos con el calor.
  c.fillStyle = css(mix([150, 96, 96], [226, 92, 76], p), 0.28 + 0.5 * p);
  for (const [x, top, w] of clothPts)
    for (let q = 0; q < 4; q++)
      c.fillRect(x + w * (0.1 + q * 0.22), top + 12 * u + (q % 2) * 26 * u, w * 0.14, 16 * u);
  // Platos foreground + vapor que se dobla hacia Pizza.
  c.fillStyle = css(mix(dark, CREAM, 0.25 + 0.45 * p), 0.95);
  c.beginPath();
  for (const [x, top, w] of clothPts) c.ellipse(x + w * 0.5, top + 4 * u, 44 * u, 11 * u, 0, 0, TAU);
  c.fill();
  c.strokeStyle = css(CREAM, 0.1 + 0.42 * p);
  c.lineWidth = Math.max(1, 3.6 * u);
  c.beginPath();
  for (const [x, top, w] of clothPts) {
    const px = x + w * 0.5;
    const bend = s.player ? clamp((s.player.x - px) / W, -1, 1) * 16 * u : 0;
    const ph = Math.sin(tt * 1.4 + x * 0.01) * 7 * u;
    c.moveTo(px, top - 6 * u);
    c.quadraticCurveTo(px + ph + bend * 0.4, top - 44 * u, px - ph + bend, top - (64 + 36 * p) * u);
  }
  c.stroke();
  // Hilo de queso foreground colgando de un mantel (firma en primer plano).
  if (clothPts.length) {
    const [x, top, w] = clothPts[0];
    c.strokeStyle = css(CHEESE, 0.35 + 0.5 * p);
    c.lineWidth = Math.max(1, 2.6 * u);
    c.beginPath();
    c.moveTo(x + w * 0.78, top + 2 * u);
    c.quadraticCurveTo(x + w * 0.8 + Math.sin(tt * 1.8) * 4 * u, top + 40 * u,
      x + w * 0.78, top + (52 + 14 * Math.sin(tt * 1.8)) * u);
    c.stroke();
  }

  c.restore();
}
