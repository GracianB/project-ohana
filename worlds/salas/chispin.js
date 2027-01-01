// La Red de Antenas — fondo continuo de Chispín (Project Ohana).
// Sin imports, determinista y sin destellos: toda la luz
// viaja como pulsos suaves por las catenarias (alpha <= 0.85, nunca blanco
// puro, cambios de luminancia siempre graduales).
// Capas parallax continuas (sin switch de zona):
//   0.10 chispas-estrella · 0.18 antenas lejanas · landmark pabellón
//   0.50 antenas medias + catenarias vibrantes · 0.65 fauna silueta
//   foreground: cables de borde (drawSalaForeground, ~1.15)

export const SALA = {
  hero: 'chispin',
  nombre: 'La Red de Antenas',
  landmark: 'Pabellón de cristal de la red: cúpula con mástil y anillos que crece y se acerca de forma continua con progress',
};

const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, t) => a + (b - a) * t;
const fract = (x) => x - Math.floor(x);
// Hash determinista por índice de mundo (estable al desplazar la cámara).
const hash = (i, salt) => fract(Math.sin(i * 127.1 + salt * 311.7) * 43758.5453);
const mix = (c1, c2, t) =>
  `rgb(${Math.round(lerp(c1[0], c2[0], t))},${Math.round(lerp(c1[1], c2[1], t))},${Math.round(lerp(c1[2], c2[2], t))})`;
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

// Paleta: red dormida (violeta nocturno) -> red despierta (amanecer oro/rosa).
// Amarillo->rosa es la identidad de Chispín; el cian no entra.
const PAL = {
  skyTop: [[26, 20, 54], [74, 48, 110]],
  skyBot: [[58, 38, 92], [255, 176, 120]],
  far: [[40, 32, 78], [120, 84, 130]],
  mid: [[30, 24, 58], [86, 56, 96]],
  cable: [[90, 80, 120], [184, 115, 51]], // gris azulado dormido -> cobre
  accent: [[255, 225, 123], [255, 90, 216]], // #ffe17b -> #ff5ad8
  glass: [[150, 190, 220], [255, 214, 170]],
  ground: [[22, 17, 44], [64, 42, 74]],
};

function norm(v) {
  const W = v.W || 1280, H = v.H || 720;
  const cam = typeof v.cam === 'number' ? v.cam : (v.cam && v.cam.x) || 0;
  const p = v.player || {};
  const enemies = Array.isArray(v.enemies) ? v.enemies : null;
  const eCount = enemies ? enemies.length : (typeof v.enemies === 'number' ? v.enemies : 0);
  // Excitación por enemigos: cantidad + cercanía al jugador (suave, acotada).
  let excite = clamp(eCount / 6, 0, 1) * 0.6;
  if (enemies && typeof p.x === 'number') {
    let near = 1e9;
    for (const e of enemies) if (e && typeof e.x === 'number') near = Math.min(near, Math.abs(e.x - p.x));
    if (near < 1e8) excite += clamp(1 - near / 520, 0, 1) * 0.4;
  }
  const boss = v.boss ? (typeof v.boss === 'number' ? clamp(v.boss, 0, 1) : 1) : 0;
  const seals = Array.isArray(v.seals) ? v.seals.length : (typeof v.seals === 'number' ? v.seals : 0);
  const reduced = !!v.reduced;
  return {
    W, H, cam, reduced,
    t: reduced ? 0 : (v.t || 0), // reduced congela el tiempo de la sala
    progress: clamp(v.progress || 0, 0, 1),
    seals,
    // En reduced también se congela la reacción de movimiento a vx/enemigos/jefe.
    speed: reduced ? 0 : clamp(Math.abs(p.vx || 0), 0, 12),
    vy: reduced ? 0 : clamp(p.vy || 0, -12, 12),
    excite: reduced ? 0 : clamp(excite, 0, 1),
    boss,
    s: clamp(H / 720, 0.55, 1.5),
  };
}

// Punto sobre una catenaria aproximada (cuadrática) entre coronas.
function cablePoint(x1, y1, x2, y2, sag, vib, u) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + sag * 2 + vib;
  const a = 1 - u;
  return [a * a * x1 + 2 * a * u * mx + u * u * x2, a * a * y1 + 2 * a * u * my + u * u * y2];
}

function antenna(c, x, baseY, h, w, col, accent, corona, ringPhase, s, detail) {
  const topY = baseY - h;
  c.strokeStyle = col;
  c.lineWidth = Math.max(1.5, 3 * s);
  c.beginPath();
  if (detail) {
    // Fuste en celosía: montantes que convergen, un travesaño, cruceta.
    c.moveTo(x - w, baseY); c.lineTo(x - w * 0.18, topY);
    c.moveTo(x + w, baseY); c.lineTo(x + w * 0.18, topY);
    c.moveTo(x - w * 0.59, (baseY + topY) / 2); c.lineTo(x + w * 0.59, (baseY + topY) / 2);
  } else {
    c.moveTo(x, baseY); c.lineTo(x, topY);
  }
  c.moveTo(x - w * 1.5, topY + h * 0.06); c.lineTo(x + w * 1.5, topY + h * 0.06);
  c.stroke();
  if (detail) {
    c.fillStyle = col;
    for (const dx of [-1.5, 1.5]) c.fillRect(x + dx * w - 3 * s, topY + h * 0.06 - 3 * s, 6 * s, 6 * s);
  }
  // Corona: esfera de luminancia constante + anillo que crece (forma).
  c.fillStyle = accent;
  c.beginPath(); c.arc(x, topY - 8 * s, corona * s, 0, 6.2832); c.fill();
  if (detail) {
    c.globalAlpha = 0.34 * (1 - ringPhase);
    c.strokeStyle = accent;
    c.lineWidth = 1.6 * s;
    c.beginPath(); c.arc(x, topY - 8 * s, (corona + 4 + ringPhase * 20) * s, 0, 6.2832); c.stroke();
    c.globalAlpha = 1;
  }
  return [x, topY - 8 * s];
}

function pavilion(c, n, pal) {
  // Landmark continuo: con progress crece (0.55->1.3) y se acerca al centro;
  // deriva parallax acotada y monótona con la cámara. Sin saltos.
  const p = n.progress, s = n.s;
  const scale = lerp(0.55, 1.3, p) * s;
  const cx = n.W * lerp(0.84, 0.63, p) - 26 * Math.tanh(n.cam * 0.0012);
  const baseY = n.H * 0.86;
  const bw = 150 * scale, domeH = 128 * scale, baseH = 30 * scale;
  const topY = baseY - baseH - domeH;
  c.save();
  // Base de mármol y puerta.
  c.fillStyle = rgba(pal.mid, 0.92);
  c.fillRect(cx - bw * 0.58, baseY - baseH, bw * 1.16, baseH);
  c.fillStyle = rgba(pal.accent, 0.5 + 0.3 * p);
  c.fillRect(cx - 11 * scale, baseY - baseH * 0.82, 22 * scale, baseH * 0.82);
  // Cúpula de cristal: relleno translúcido + nervios + brillo diagonal.
  c.fillStyle = rgba(pal.glass, 0.30 + 0.18 * p);
  c.beginPath();
  c.moveTo(cx - bw / 2, baseY - baseH);
  c.quadraticCurveTo(cx - bw / 2, topY, cx, topY);
  c.quadraticCurveTo(cx + bw / 2, topY, cx + bw / 2, baseY - baseH);
  c.closePath(); c.fill();
  c.strokeStyle = rgba(pal.glass, 0.85);
  c.lineWidth = Math.max(1.2, 2.2 * scale);
  c.stroke();
  c.beginPath();
  for (const f of [-0.45, 0.45]) {
    c.moveTo(cx + f * bw * 0.5, baseY - baseH);
    c.quadraticCurveTo(cx + f * bw * 0.34, topY + domeH * 0.22, cx, topY + 4 * scale);
  }
  c.stroke();
  c.globalAlpha = 0.20 + 0.14 * p;
  c.strokeStyle = '#fff3a0';
  c.lineWidth = 7 * scale;
  c.beginPath();
  c.moveTo(cx - bw * 0.30, baseY - baseH - domeH * 0.12);
  c.lineTo(cx - bw * 0.06, topY + domeH * 0.30);
  c.stroke();
  c.globalAlpha = 1;
  // Mástil con anillos que se encienden con los sellos (forma + color).
  const mastTop = topY - 62 * scale;
  c.strokeStyle = rgba(pal.mid, 0.95);
  c.lineWidth = Math.max(1.4, 3 * scale);
  c.beginPath(); c.moveTo(cx, topY); c.lineTo(cx, mastTop); c.stroke();
  for (let i = 0; i < 3; i++) {
    const y = topY - (16 + i * 17) * scale;
    const lit = i < n.seals;
    c.strokeStyle = lit ? mix(pal.accent, pal.accent, 0) : rgba(pal.far, 0.8);
    c.lineWidth = (lit ? 3 : 2) * scale;
    c.beginPath(); c.arc(cx, y, (11 - i * 2) * scale, 0, 6.2832); c.stroke();
  }
  c.fillStyle = mix(pal.accent, pal.accent, 0);
  c.beginPath(); c.arc(cx, mastTop - 6 * scale, 5.5 * scale, 0, 6.2832); c.fill();
  // Pulso suave que sube por el mástil cuando la red está despierta.
  {
    const u = n.reduced ? 0.5 : fract(n.t * 0.0016);
    c.globalAlpha = n.reduced ? 0 : 0.55 * Math.sin(u * Math.PI) * p;
    c.fillStyle = '#fff3a0';
    c.beginPath(); c.arc(cx, lerp(baseY - baseH, mastTop, u), 4 * scale, 0, 6.2832); c.fill();
    c.globalAlpha = 1;
  }
  c.restore();
}

function fauna(c, n, pal) {
  // Avispas y murciélagos silueta en el aire (parallax 0.65), índices de
  // mundo estables; aleteo por forma. Con enemigos cerca, suben un poco.
  const s = n.s, spacing = Math.max(320, n.W * 0.44);
  const k0 = Math.floor((n.cam * 0.65) / spacing) - 1;
  const count = Math.ceil(n.W / spacing) + 3;
  c.fillStyle = rgba(pal.mid, 0.88);
  c.strokeStyle = rgba(pal.mid, 0.88);
  for (let j = 0; j < count; j++) {
    const i = k0 + j;
    const wander = n.reduced ? 0 : Math.sin(n.t * 0.0011 + i * 2.3) * 26 * s;
    const x = i * spacing - n.cam * 0.65 + hash(i, 7) * spacing * 0.5 + wander;
    if (x < -90 || x > n.W + 90) continue;
    const bob = n.reduced ? 0 : Math.sin(n.t * 0.004 + i * 1.7) * 7 * s;
    const y = n.H * (0.20 + hash(i, 11) * 0.30) + bob - n.excite * 16 * s;
    const flap = n.reduced ? 0.35 : Math.sin(n.t * 0.02 + i * 2.9); // -1..1
    const dir = hash(i, 13) > 0.5 ? 1 : -1;
    if (i % 2 === 0) {
      // Avispa: abdomen cónico rayado hacia atrás, tórax, alas translúcidas.
      const r = 9 * s;
      c.globalAlpha = 0.35;
      c.beginPath();
      c.ellipse(x - dir * 2 * s, y - r * (0.9 + flap * 0.35), 13 * s, 4.5 * s, dir * -0.5, 0, 6.2832);
      c.fill();
      c.globalAlpha = 0.9;
      c.beginPath();
      c.moveTo(x + dir * r * 0.4, y - r * 0.55);
      c.lineTo(x - dir * r * 2.1, y + r * 0.25); // aguijón atrás-abajo
      c.lineTo(x + dir * r * 0.4, y + r * 0.75);
      c.closePath(); c.fill();
      c.beginPath(); c.arc(x + dir * r * 0.75, y, r * 0.72, 0, 6.2832); c.fill(); // tórax/cabeza
      c.strokeStyle = rgba(pal.accent, 0.75);
      c.lineWidth = 2 * s;
      c.beginPath();
      c.moveTo(x - dir * r * 0.7, y - r * 0.18); c.lineTo(x - dir * r * 0.7, y + r * 0.58);
      c.stroke();
      c.strokeStyle = rgba(pal.mid, 0.88);
    } else {
      // Murciélago: membrana festoneada con dedos, orejas.
      const w = 26 * s, lift = flap * 9 * s;
      c.beginPath();
      c.moveTo(x - w, y - lift);
      c.quadraticCurveTo(x - w * 0.55, y + 6 * s, x - w * 0.34, y - lift * 0.4);
      c.quadraticCurveTo(x - w * 0.16, y + 7 * s, x, y + 3 * s);
      c.quadraticCurveTo(x + w * 0.16, y + 7 * s, x + w * 0.34, y - lift * 0.4);
      c.quadraticCurveTo(x + w * 0.55, y + 6 * s, x + w, y - lift);
      c.quadraticCurveTo(x + w * 0.4, y - 8 * s, x, y - 6 * s);
      c.quadraticCurveTo(x - w * 0.4, y - 8 * s, x - w, y - lift);
      c.closePath(); c.fill();
      c.beginPath();
      c.moveTo(x - 4 * s, y - 5 * s); c.lineTo(x - 6 * s, y - 13 * s);
      c.moveTo(x + 4 * s, y - 5 * s); c.lineTo(x + 6 * s, y - 13 * s);
      c.stroke();
    }
  }
  c.globalAlpha = 1;
}

export function drawSala(c, v) {
  const n = norm(v || {});
  const p = n.progress, s = n.s;
  const pal = {};
  for (const k in PAL) pal[k] = [
    Math.round(lerp(PAL[k][0][0], PAL[k][1][0], p)),
    Math.round(lerp(PAL[k][0][1], PAL[k][1][1], p)),
    Math.round(lerp(PAL[k][0][2], PAL[k][1][2], p)),
  ];
  c.save();
  // 1) Cielo (único gradiente de la sala).
  const g = c.createLinearGradient(0, 0, 0, n.H);
  g.addColorStop(0, mix(PAL.skyTop[0], PAL.skyTop[1], p));
  g.addColorStop(1, mix(PAL.skyBot[0], PAL.skyBot[1], p));
  c.fillStyle = g;
  c.fillRect(0, 0, n.W, n.H);

  // Nube de tormenta del jefe: silueta que entra suave, sin destello.
  {
    c.fillStyle = rgba([34, 26, 62], 0.55 * n.boss);
    const cx = n.W * 0.72 - 20 * Math.tanh(n.cam * 0.001), cy = n.H * 0.13;
    c.beginPath();
    c.ellipse(cx, cy, n.W * 0.20, 34 * s, 0, 0, 6.2832);
    c.ellipse(cx - n.W * 0.13, cy + 12 * s, n.W * 0.12, 26 * s, 0, 0, 6.2832);
    c.ellipse(cx + n.W * 0.14, cy + 10 * s, n.W * 0.11, 24 * s, 0, 0, 6.2832);
    c.fill();
  }

  // 2) Chispas-estrella (0.10), rejilla de mundo con culling.
  const cell = Math.max(90, n.W / 13);
  const kx = Math.floor((n.cam * 0.10) / cell) - 1;
  c.fillStyle = rgba([255, 243, 160], 0.55 - 0.35 * p);
  for (let j = 0; j < 8; j++) {
    const i = kx + j;
    const x = i * cell - n.cam * 0.10 + hash(i, 3) * cell * 0.7;
    if (x < -6 || x > n.W + 6) continue;
    const y = (0.06 + hash(i, 5) * 0.42) * n.H;
    const r = (1.1 + hash(i, 9) * 1.6) * s;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // 3) Colinas + antenas lejanas (0.18).
  c.fillStyle = rgba(pal.far, 0.75);
  c.beginPath();
  c.moveTo(-4, n.H);
  for (let j = 0; j <= 4; j++) {
    const wx = j * (n.W / 4) + n.cam * 0.18;
    c.lineTo(j * (n.W / 4), n.H * 0.80 - Math.sin(wx * 0.004) * 22 * s);
  }
  c.lineTo(n.W + 4, n.H); c.closePath(); c.fill();
  const farSpacing = Math.max(380, n.W * 0.58);
  const fk = Math.floor((n.cam * 0.18) / farSpacing) - 1;
  for (let j = 0; j < Math.ceil(n.W / farSpacing) + 3; j++) {
    const i = fk + j;
    const x = i * farSpacing - n.cam * 0.18 + hash(i, 17) * 60 * s;
    if (x < -120 || x > n.W + 120) continue;
    antenna(c, x, n.H * 0.86, n.H * (0.30 + hash(i, 19) * 0.08), 26 * s,
      rgba(pal.far, 0.9), rgba(pal.accent, 0.55), 4,
      n.reduced ? 0.4 : fract(n.t * 0.00035 + hash(i, 23)), s, false);
  }

  // 4) Landmark: pabellón de cristal (continuo con progress).
  pavilion(c, n, pal);

  // 5) Antenas medias (0.50) + catenarias que vibran y llevan pulsos.
  const spacing = Math.max(360, n.W * 0.48);
  const mk = Math.floor((n.cam * 0.50) / spacing) - 1;
  const towers = [];
  for (let j = 0; j < Math.ceil(n.W / spacing) + 3; j++) {
    const i = mk + j;
    const x = i * spacing - n.cam * 0.50 + hash(i, 29) * 40 * s;
    const h = n.H * (0.46 + hash(i, 31) * 0.07);
    towers.push({ i, x, crownY: n.H * 0.92 - h - 8 * s, h });
  }
  // Vibración: amplitud con |vx| del jugador, excitación enemiga y jefe.
  // Frecuencia constante: cambiar vx nunca teletransporta la fase.
  const vibAmp = (1.2 + n.speed * 0.85 + n.excite * 5 + n.boss * 3) * s;
  for (let j = 0; j + 1 < towers.length; j++) {
    const a = towers[j], b = towers[j + 1];
    if (b.x < -160 || a.x > n.W + 160) continue;
    // Energía continua 0..1 por tramo (sellos + progress): sin umbrales,
    // se lee en alpha/grosor del núcleo, chevrón y pulso.
    const idx = ((a.i % 4) + 4) % 4;
    const e = clamp(clamp(n.seals - idx, 0, 1) * 0.75 + p * 0.45, 0, 1);
    const sag = (46 + n.boss * 16) * s;
    const vib = n.reduced ? 0 : Math.sin(n.t * 0.007 + a.i * 1.9) * vibAmp;
    const mx = (a.x + b.x) / 2, my = (a.crownY + b.crownY) / 2 + sag * 2 + vib;
    c.strokeStyle = rgba(pal.cable, 0.5 + 0.45 * e);
    c.lineWidth = (2 + 1.4 * e) * s;
    c.beginPath(); c.moveTo(a.x, a.crownY); c.quadraticCurveTo(mx, my, b.x, b.crownY); c.stroke();
    c.strokeStyle = rgba([255, 243, 160], 0.08 + 0.45 * e);
    c.lineWidth = 1.3 * s;
    c.beginPath(); c.moveTo(a.x, a.crownY); c.quadraticCurveTo(mx, my, b.x, b.crownY); c.stroke();
    // Chevrón orientado: la dirección de la energía se lee por forma.
    const [cxp, cyp] = cablePoint(a.x, a.crownY, b.x, b.crownY, sag, vib, 0.5);
    c.strokeStyle = rgba(pal.accent, 0.15 + 0.65 * e);
    c.lineWidth = 2 * s;
    c.beginPath();
    c.moveTo(cxp - 6 * s, cyp - 6 * s); c.lineTo(cxp + 3 * s, cyp); c.lineTo(cxp - 6 * s, cyp + 6 * s);
    c.stroke();
    // Pulso viajero: fase solo del tiempo (continuidad), alpha en rampa
    // senoidal (sin destello), radio respira con vy del jugador.
    const u = n.reduced ? 0.5 : fract(n.t * 0.00022 + a.i * 0.37);
    const [px, py] = cablePoint(a.x, a.crownY, b.x, b.crownY, sag, vib, u);
    const glow = (0.3 + 0.55 * Math.sin(u * Math.PI)) * (0.25 + 0.75 * e);
    c.globalAlpha = glow * 0.35;
    c.fillStyle = mix(pal.accent, pal.accent, 0);
    c.beginPath(); c.arc(px, py, (10 + Math.abs(n.vy) * 0.5) * s, 0, 6.2832); c.fill();
    c.globalAlpha = Math.min(0.85, glow + 0.2 * e);
    c.fillStyle = '#fff3a0';
    c.beginPath(); c.arc(px, py, 3.6 * s, 0, 6.2832); c.fill();
    c.globalAlpha = 1;
  }
  for (const tw of towers) {
    if (tw.x < -140 || tw.x > n.W + 140) continue;
    antenna(c, tw.x, n.H * 0.92, tw.h, 40 * s, rgba(pal.mid, 0.96),
      mix(pal.accent, pal.accent, 0), 6.5,
      n.reduced ? 0.4 : fract(n.t * 0.0005 + hash(tw.i, 37)), s, true);
  }

  // 6) Fauna silueta (0.65): avispa / murciélago alternos.
  fauna(c, n, pal);

  // 7) Suelo silueta con bobinas de cobre.
  c.fillStyle = rgba(pal.ground, 0.96);
  c.beginPath();
  c.moveTo(-4, n.H);
  for (let j = 0; j <= 4; j++) {
    const wx = j * (n.W / 4) + n.cam * 0.8;
    c.lineTo(j * (n.W / 4), n.H * 0.93 - Math.sin(wx * 0.006 + 2) * 10 * s);
  }
  c.lineTo(n.W + 4, n.H); c.closePath(); c.fill();
  const coilSpacing = Math.max(320, n.W * 0.50);
  const ck = Math.floor((n.cam * 0.8) / coilSpacing) - 1;
  c.strokeStyle = rgba(pal.cable, 0.9);
  c.lineWidth = 2.4 * s;
  c.beginPath();
  for (let j = 0; j < Math.ceil(n.W / coilSpacing) + 3; j++) {
    const i = ck + j;
    const x = i * coilSpacing - n.cam * 0.8 + hash(i, 41) * 50 * s;
    if (x < -60 || x > n.W + 60) continue;
    const y = n.H * 0.945;
    for (let rI = 0; rI < 2; rI++) {
      c.moveTo(x + (13 - rI * 3.5) * s, y);
      c.arc(x, y, (13 - rI * 3.5) * s, 0, 6.2832);
    }
  }
  c.stroke();
  c.restore();
}

export function drawSalaForeground(c, v) {
  const n = norm(v || {});
  const p = n.progress, s = n.s;
  const sway = n.reduced ? 0 : Math.sin(n.t * 0.0016) * (3 + n.speed * 1.1) * s;
  const dark = `rgba(${Math.round(lerp(18, 44, p))},${Math.round(lerp(14, 28, p))},${Math.round(lerp(38, 58, p))},0.92)`;
  const accent = mix(PAL.accent[0], PAL.accent[1], p);
  c.save();
  // Cables de borde superiores: entran por las esquinas y salen de cuadro,
  // balanceo con vx. Enmarcan sin tapar el centro jugable.
  c.strokeStyle = dark;
  c.lineWidth = 5 * s;
  c.beginPath();
  c.moveTo(-30, n.H * 0.02);
  c.quadraticCurveTo(n.W * 0.16, n.H * 0.16 + sway, n.W * 0.34, -30);
  c.moveTo(n.W + 30, n.H * 0.05);
  c.quadraticCurveTo(n.W * 0.85, n.H * 0.19 - sway, n.W * 0.67, -30);
  c.stroke();
  c.lineWidth = 2.6 * s;
  c.beginPath();
  c.moveTo(-30, n.H * 0.10);
  c.quadraticCurveTo(n.W * 0.13, n.H * 0.22 + sway * 1.3, n.W * 0.28, -30);
  c.moveTo(n.W + 30, n.H * 0.13);
  c.quadraticCurveTo(n.W * 0.88, n.H * 0.25 - sway * 1.3, n.W * 0.73, -30);
  c.stroke();
  // Aisladores colgando de los cables de esquina + pulso suave que los recorre.
  c.fillStyle = dark;
  c.beginPath();
  for (const [fx, fy] of [[0.12, 0.10], [0.88, 0.13]]) {
    const x = n.W * fx, y = n.H * fy + sway * (fx < 0.5 ? 0.7 : -0.7);
    c.moveTo(x + 5 * s, y); c.arc(x, y, 5 * s, 0, 6.2832);
    c.moveTo(x + 3.4 * s, y + 9 * s); c.arc(x, y + 9 * s, 3.4 * s, 0, 6.2832);
  }
  c.fill();
  {
    const u = n.reduced ? 0.5 : fract(n.t * 0.00018);
    const x = lerp(-20, n.W * 0.34, u);
    const y = (1 - u) * (1 - u) * n.H * 0.02 + 2 * (1 - u) * u * (n.H * 0.16 + sway) + u * u * -30;
    c.globalAlpha = n.reduced ? 0 : 0.6 * Math.sin(u * Math.PI);
    c.fillStyle = accent;
    c.beginPath(); c.arc(x, y, 3.4 * s, 0, 6.2832); c.fill();
    c.globalAlpha = 1;
  }
  // Postes silueta en esquinas inferiores (solo bordes).
  c.fillStyle = dark;
  for (const side of [0, 1]) {
    const x = side ? n.W - 26 * s : 26 * s;
    const top = n.H * 0.78;
    c.fillRect(x - 4 * s, top, 8 * s, n.H - top);
    c.fillRect(x - 30 * s, top + 8 * s, 60 * s, 5 * s);
    c.beginPath(); c.arc(x, top - 6 * s, 5 * s, 0, 6.2832); c.fill();
  }
  c.restore();
}
