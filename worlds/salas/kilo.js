// SALA KILO — Claro Ohana (ohana-845)
// Sustituye los 4 paneles WebP por zona (kilo-living-grove.js: cambio en
// player.x 0/2400/4800/7200 con crossfade 360px) por un fondo procedural
// CONTINUO: cada capa es función continua de cam.x (parallax real) y la
// paleta interpola con `progress` sin ningún switch por zona/sector.
// Landmark: el anfiteatro-árbol del Tambor (capa muerta en chapter-vistas)
// se acerca y crece de forma continua con progress.
// Sin imports, determinista (hash), máx 2 gradientes, sin shadowBlur.

export const SALA = { hero: 'kilo', nombre: 'Claro Ohana', landmark: 'Anfiteatro-árbol del Tambor' };

const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, k) => a + (b - a) * k;
// Hash determinista 0..1 (sin Math.random).
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
// Posición envuelta continua: el elemento solo "salta" fuera de pantalla.
const wrap = (x, span) => ((x % span) + span) % span;

// Paleta por acto SOLO como paradas de interpolación continua con progress:
// arroyo (amanecer turquesa) -> corteza (verde) -> dosel (azul-verde)
// -> tambor (atardecer ámbar). Nunca se elige una parada: siempre se mezcla.
const STOPS = [
  { skyTop:[18,58,74],  skyMid:[64,140,138],  skyBot:[186,216,170], far:[36,84,84],   mid:[32,96,78],   near:[22,66,52],  leaf:[74,158,102],  trunk:[74,52,40],  river:[92,170,168],  accent:[255,150,110], ground:[38,78,54] },
  { skyTop:[16,52,56],  skyMid:[52,122,96],   skyBot:[168,198,138], far:[28,74,66],   mid:[30,92,66],   near:[18,60,44],  leaf:[96,168,92],   trunk:[92,62,42],  river:[80,158,150],  accent:[255,190,110], ground:[34,72,46] },
  { skyTop:[20,48,78],  skyMid:[66,128,140],  skyBot:[172,214,178], far:[34,80,92],   mid:[36,104,88],  near:[20,70,58],  leaf:[110,190,120], trunk:[70,54,44],  river:[96,180,190],  accent:[170,220,255], ground:[36,84,56] },
  { skyTop:[58,42,78],  skyMid:[168,96,96],   skyBot:[246,196,140], far:[92,66,84],   mid:[96,78,66],   near:[54,54,52],  leaf:[150,140,84],  trunk:[96,58,44],  river:[240,170,120], accent:[255,170,90],  ground:[70,66,48] },
];
const PLUM = [46, 30, 62]; // tinte de jefe, mezclado sobre el cielo

function palette(progress, boss) {
  const p = clamp(progress || 0, 0, 1) * (STOPS.length - 1);
  const i = Math.min(STOPS.length - 2, Math.floor(p));
  const k = p - i, a = STOPS[i], b = STOPS[i + 1], out = {};
  for (const key in a) {
    let r = lerp(a[key][0], b[key][0], k), g = lerp(a[key][1], b[key][1], k), bl = lerp(a[key][2], b[key][2], k);
    if (boss && (key === 'skyTop' || key === 'skyMid' || key === 'far')) {
      r = lerp(r, PLUM[0], 0.38); g = lerp(g, PLUM[1], 0.38); bl = lerp(bl, PLUM[2], 0.38);
    }
    out[key] = [r, g, bl];
  }
  return out;
}
const css = (col, alpha) => alpha === undefined
  ? `rgb(${col[0] | 0},${col[1] | 0},${col[2] | 0})`
  : `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${alpha})`;

// Pétalo/nota como path (sin ellipse): forma de gota rotada.
function petalPath(c, x, y, s, ang) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  c.moveTo(x + ca * s, y + sa * s);
  c.quadraticCurveTo(x - sa * s * 0.62, y + ca * s * 0.62, x - ca * s, y - sa * s);
  c.quadraticCurveTo(x + sa * s * 0.62, y - ca * s * 0.62, x + ca * s, y + sa * s);
}
// Hoja grande de primer plano.
function leafPath(c, x, y, s, ang) {
  const ca = Math.cos(ang), sa = Math.sin(ang);
  c.moveTo(x, y);
  c.quadraticCurveTo(x + ca * s * 0.55 - sa * s * 0.34, y + sa * s * 0.55 + ca * s * 0.34, x + ca * s, y + sa * s);
  c.quadraticCurveTo(x + ca * s * 0.55 + sa * s * 0.34, y + sa * s * 0.55 - ca * s * 0.34, x, y);
}

export function drawSala(c, v) {
  const W = v.W, H = v.H, cam = v.cam || { x: 0, y: 0 };
  const tt = v.reduced ? 0 : (v.t || 0);           // reduced: tiempo congelado
  const prog = clamp(v.progress || 0, 0, 1);
  const seals = clamp(v.seals | 0, 0, 4);          // voces/instrumentos 0..4
  const boss = !!v.boss;
  const player = v.player || { x: cam.x + W / 2, y: cam.y + H / 2, vx: 0, vy: 0 };
  const enemies = Array.isArray(v.enemies) ? v.enemies : [];
  const pal = palette(prog, boss);
  const horizon = H * 0.78 - clamp(cam.y, -400, 900) * 0.06;
  const sway = Math.sin(tt * 0.9) * (boss ? 5 : 2.2);

  c.save();

  // ── Cielo (gradiente 1/2) ──────────────────────────────────────────────
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, css(pal.skyTop));
  sky.addColorStop(0.55, css(pal.skyMid));
  sky.addColorStop(1, css(pal.skyBot));
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);

  // Sol que desciende y se calienta con progress; parallax casi nulo (0.03).
  const sunX = W * (0.78 - 0.30 * prog) - wrap(cam.x * 0.03, W * 0.2) + W * 0.1;
  const sunY = H * (0.16 + 0.34 * prog) + (boss ? Math.sin(tt * 2.2) * 3 : 0);
  const sunR = H * (0.055 + 0.035 * prog) * (boss ? 1.18 : 1);
  c.fillStyle = css(pal.accent, 0.20);
  c.beginPath(); c.ellipse(sunX, sunY, sunR * 2.5, sunR * 2.5, 0, 0, TAU); c.fill();
  c.fillStyle = css(pal.accent, 0.9);
  c.beginPath(); c.ellipse(sunX, sunY, sunR, sunR, 0, 0, TAU); c.fill();

  // Nubes lentas (parallax 0.08) y constelación Kilo que se enciende
  // de forma continua al acercarse el atardecer del Tambor.
  c.fillStyle = css([255, 248, 235], 0.16);
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const x = wrap(i * 430 + hash(i * 181) * 120 - cam.x * 0.08 + tt * 4, 430 * 5) - 220;
    const y = H * (0.08 + hash(i * 191) * 0.16);
    c.ellipse(x, y, 90 + hash(i * 193) * 60, 17 + hash(i) * 9, 0, 0, TAU);
  }
  c.fill();
  {
    const starA = clamp((prog - 0.6) / 0.4, 0, 1) * (boss ? 0.95 : 0.75);
    c.fillStyle = css([255, 240, 210], starA);   // alfa 0 al principio: ops constantes
    for (let i = 0; i < 16; i++) {
      const x = wrap(i * 197 + hash(i * 197) * 80 - cam.x * 0.04, W + 80) - 40;
      const y = hash(i * 199) * H * 0.34 + 8;
      const tw = 1.6 + Math.sin(tt * 2.4 + i * 2.7) * 0.7;
      c.fillRect(x, y, tw + 1, tw + 1);
    }
  }
  // Rayos de luz entre el dosel; ganan fuerza con cada voz recuperada.
  c.fillStyle = css([255, 236, 180], 0.05 + 0.022 * seals);
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const x = wrap(i * 520 + hash(i * 211) * 140 - cam.x * 0.3, 520 * 4) - 260;
    const lean = 90 + sway * 6;
    c.moveTo(x, -10); c.lineTo(x + 56, -10);
    c.lineTo(x + 56 + lean, horizon); c.lineTo(x + lean - 30, horizon);
    c.closePath();
  }
  c.fill();

  // ── Capa lejana: colinas de dosel, parallax 0.12 ───────────────────────
  // Nº fijo de elementos envueltos: el conteo de ops nunca salta con cam.x.
  for (let row = 0; row < 2; row++) {
    const par = row === 0 ? 0.12 : 0.20, spacing = row === 0 ? 340 : 260;
    const span = spacing * 7, base = horizon + row * H * 0.045;
    c.fillStyle = css(row === 0 ? pal.far : pal.mid, row === 0 ? 0.55 : 0.75);
    c.beginPath();
    for (let i = 0; i < 7; i++) {
      const x = wrap(i * spacing - cam.x * par, span) - spacing * 0.6;
      const r = spacing * (0.52 + hash(i * 3 + row * 17) * 0.22);
      c.ellipse(x, base, r, r * (0.42 + hash(i + row * 9) * 0.16), 0, Math.PI, TAU);
    }
    c.fill();
  }

  // ── LANDMARK: anfiteatro-árbol del Tambor ──────────────────────────────
  // Se acerca con progress: escala 0.5→1.45 y del borde derecho al centro.
  // Todo continuo: a progress 0 es una silueta lejana; en la arena preside.
  const ls = (0.5 + 0.95 * prog) * (H / 720);
  const lx = W * (0.94 - 0.40 * prog) + sway * 0.4;
  const ly = horizon + H * 0.06;
  const trunkH = 300 * ls, canopyR = 190 * ls;
  // Gradas del anfiteatro: arcos concéntricos a los pies del árbol.
  c.strokeStyle = css(pal.trunk, 0.55 + 0.3 * prog);
  c.lineWidth = Math.max(2, 7 * ls);
  c.beginPath();
  for (let i = 0; i < 3; i++) c.arc(lx, ly, (120 + i * 52) * ls, Math.PI * 1.08, Math.PI * 1.92);
  c.stroke();
  // Tronco con raíces.
  c.fillStyle = css(pal.trunk, 0.92);
  c.beginPath();
  c.moveTo(lx - 34 * ls, ly);
  c.quadraticCurveTo(lx - 20 * ls, ly - trunkH * 0.6, lx - 11 * ls, ly - trunkH);
  c.lineTo(lx + 13 * ls, ly - trunkH);
  c.quadraticCurveTo(lx + 24 * ls, ly - trunkH * 0.55, lx + 40 * ls, ly);
  c.quadraticCurveTo(lx, ly - 26 * ls, lx - 34 * ls, ly);
  c.fill();
  c.strokeStyle = css(pal.trunk, 0.85);
  c.lineWidth = Math.max(2, 9 * ls);
  c.beginPath();
  for (let i = -2; i <= 2; i++) {
    c.moveTo(lx + i * 8 * ls, ly - trunkH * 0.86);
    c.quadraticCurveTo(lx + i * 62 * ls, ly - trunkH * 1.02, lx + i * 104 * ls, ly - trunkH * (0.92 + Math.abs(i) * 0.05));
  }
  c.stroke();
  // Copa en dos tonos; florece (alfa/tamaño) con seals y progress.
  const bloom = 0.35 + 0.16 * seals + 0.25 * prog;
  c.fillStyle = css(pal.mid, 0.95);
  c.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.4;
    c.ellipse(lx + Math.cos(a) * canopyR * 0.55, ly - trunkH - canopyR * 0.28 + Math.sin(a) * canopyR * 0.30,
      canopyR * 0.62, canopyR * 0.44, 0, 0, TAU);
  }
  c.fill();
  c.fillStyle = css(pal.leaf, clamp(bloom, 0, 1));
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 1.1 + sway * 0.004;
    c.ellipse(lx + Math.cos(a) * canopyR * 0.42, ly - trunkH - canopyR * 0.36 + Math.sin(a) * canopyR * 0.24,
      canopyR * 0.44, canopyR * 0.30, 0, 0, TAU);
  }
  c.fill();
  // Tambor del Claro en el hueco del tronco + faroles colgantes por voz.
  const pulse = boss ? 0.75 + 0.25 * Math.sin(tt * 4.4) : 1;
  c.fillStyle = css(pal.accent, (0.35 + 0.55 * prog) * pulse);
  c.beginPath();
  c.ellipse(lx, ly - trunkH * 0.42, 30 * ls, 36 * ls, 0, 0, TAU);
  c.fill();
  c.fillStyle = css([255, 214, 140], clamp(0.18 + 0.2 * seals, 0, 1) * pulse);
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + tt * 0.05;
    c.ellipse(lx + Math.cos(a) * canopyR * 0.78, ly - trunkH * 0.72 + Math.sin(a) * canopyR * 0.34 + Math.sin(tt * 1.7 + i) * 3,
      4.5 * ls + 1.5, 6 * ls + 2, 0, 0, TAU);
  }
  c.fill();

  // ── Capa media: troncos con copa, parallax 0.38 ────────────────────────
  {
    const spacing = 300, span = spacing * 6;
    c.fillStyle = css(pal.trunk, 0.8);
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const x = wrap(i * spacing + hash(i * 7) * 90 - cam.x * 0.38, span) - spacing * 0.5;
      const hgt = H * (0.34 + hash(i * 13) * 0.16), wdt = 13 + hash(i * 5) * 12;
      c.moveTo(x - wdt, horizon + 6);
      c.quadraticCurveTo(x - wdt * 0.4 + sway, horizon - hgt * 0.6, x, horizon - hgt);
      c.quadraticCurveTo(x + wdt * 0.4 + sway, horizon - hgt * 0.6, x + wdt, horizon + 6);
      c.closePath();
    }
    c.fill();
    c.fillStyle = css(pal.mid, 0.88);
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const x = wrap(i * spacing + hash(i * 7) * 90 - cam.x * 0.38, span) - spacing * 0.5;
      const hgt = H * (0.34 + hash(i * 13) * 0.16);
      c.ellipse(x + sway, horizon - hgt - 14, 74 + hash(i * 11) * 36, 40 + hash(i * 3) * 18, 0, 0, TAU);
    }
    c.fill();
    // Lianas con flores colgantes.
    c.strokeStyle = css(pal.near, 0.7);
    c.lineWidth = 2;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const x = wrap(i * spacing + 60 + hash(i * 19) * 80 - cam.x * 0.38, span) - spacing * 0.5;
      c.moveTo(x, horizon - H * 0.30);
      c.quadraticCurveTo(x + sway * 2.2, horizon - H * 0.18, x + sway * 3, horizon - H * (0.10 + hash(i) * 0.08));
    }
    c.stroke();
    c.fillStyle = css(pal.accent, 0.55 + 0.1 * seals);
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const x = wrap(i * 230 + hash(i * 23) * 70 - cam.x * 0.38, 230 * 8) - 120;
      c.ellipse(x + sway * 2, horizon - H * (0.10 + hash(i * 29) * 0.16), 5, 7, 0, 0, TAU);
    }
    c.fill();
  }

  // ── Capa cercana: bambú/troncos, parallax 0.62 ─────────────────────────
  {
    const spacing = 380, span = spacing * 5;
    c.fillStyle = css(pal.near, 0.92);
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const x = wrap(i * spacing + hash(i * 31) * 120 - cam.x * 0.62, span) - spacing * 0.5;
      const wdt = 9 + hash(i * 37) * 8;
      c.moveTo(x - wdt, H);
      c.quadraticCurveTo(x - wdt * 0.5 + sway * 1.4, H * 0.45, x + sway * 2, -10);
      c.lineTo(x + wdt + sway * 2, -10);
      c.quadraticCurveTo(x + wdt * 0.5 + sway * 1.4, H * 0.45, x + wdt, H);
      c.closePath();
    }
    c.fill();
    c.fillStyle = css(pal.leaf, 0.5);
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const x = wrap(i * spacing + 90 + hash(i * 41) * 90 - cam.x * 0.62, span) - spacing * 0.5;
      c.ellipse(x + sway * 2, H * (0.10 + hash(i * 43) * 0.14), 62, 26, 0.4, 0, TAU);
    }
    c.fill();
  }

  // ── Río continuo en la base + orilla ───────────────────────────────────
  const riverY = horizon + H * 0.10;
  const river = c.createLinearGradient(0, riverY, 0, H);   // gradiente 2/2
  river.addColorStop(0, css(pal.river, 0.95));
  river.addColorStop(1, css(pal.skyTop, 0.95));
  c.fillStyle = river;
  c.fillRect(0, riverY, W, H - riverY);
  c.fillStyle = css(pal.ground, 0.95);
  c.fillRect(0, horizon + H * 0.045, W, riverY - horizon - H * 0.045 + 4);
  // Ondas: amplitud crece con boss y con la velocidad de Kilo.
  const amp = 2.5 + (boss ? 3.5 : 0) + clamp(Math.abs(player.vx || 0) * 0.02, 0, 3);
  c.strokeStyle = css([235, 250, 240], 0.4);
  c.lineWidth = 1.6;
  c.beginPath();
  for (let row = 0; row < 3; row++) {
    const y = riverY + 12 + row * (H - riverY) * 0.26;
    for (let x = 0; x <= W; x += 46) {
      const yy = y + Math.sin(x * 0.02 + tt * (1.6 + row * 0.5) + cam.x * 0.012 + row * 2) * amp;
      if (x === 0) c.moveTo(x, yy); else c.lineTo(x, yy);
    }
  }
  c.stroke();
  // Destellos y reflejo del sol/landmark sobre el agua.
  c.fillStyle = css(pal.accent, 0.5);
  for (let i = 0; i < 12; i++) {
    const x = wrap(i * 173 + hash(i * 47) * 60 - cam.x * 0.85 + tt * 14, W + 160) - 80;
    const y = riverY + 8 + hash(i * 53) * Math.max(10, H - riverY - 18);
    c.fillRect(x, y, 16 + hash(i) * 22, 2.4);
  }
  // Hierba de orilla (parallax 1.0, loteada en un solo stroke).
  c.strokeStyle = css(pal.leaf, 0.85);
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 36; i++) {
    const x = wrap(i * 47 + hash(i * 59) * 20 - cam.x, 47 * 36) - 40;
    const y = riverY + 2, hgt = 12 + hash(i * 61) * 16;
    c.moveTo(x, y);
    c.quadraticCurveTo(x + sway, y - hgt * 0.6, x + sway * 1.8 + (hash(i) - 0.5) * 8, y - hgt);
  }
  c.stroke();

  // Flores, setas y piedras de la orilla (parallax 0.9); florecen con seals.
  c.fillStyle = css([255, 140, 160], 0.4 + 0.14 * seals);
  c.beginPath();
  for (let i = 0; i < 14; i++) {
    const x = wrap(i * 131 + hash(i * 223) * 50 - cam.x * 0.9, 131 * 14) - 70;
    c.ellipse(x, riverY - 6 - hash(i * 227) * 10, 4.6, 3.6, 0, 0, TAU);
  }
  c.fill();
  c.fillStyle = css(pal.trunk, 0.75);
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const x = wrap(i * 311 + hash(i * 229) * 90 - cam.x * 0.9, 311 * 6) - 160;
    c.ellipse(x, riverY + 16 + hash(i) * 14, 17 + hash(i * 233) * 13, 7, 0, 0, TAU);
  }
  c.fill();
  // Libélulas sobre el río: alas que baten, deriva con el tiempo.
  c.strokeStyle = css([200, 245, 235], 0.75);
  c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const x = wrap(i * 389 + hash(i * 239) * 120 - cam.x * 0.8 + Math.sin(tt * 0.9 + i * 2.2) * 46, 389 * 4) - 200;
    const y = riverY - 22 - hash(i * 241) * 34 + Math.cos(tt * 1.7 + i * 3) * 8;
    const flap = Math.sin(tt * 26 + i * 4) * 4;
    c.arc(x - 7, y - 3 - flap * 0.3, 8, Math.PI * 1.05, Math.PI * 1.7);
    c.arc(x + 7, y - 3 - flap * 0.3, 8, Math.PI * 1.3, Math.PI * 1.95);
    c.moveTo(x - 9, y + 3); c.lineTo(x + 11, y - 1);
  }
  c.stroke();

  // ── Fauna: bandada de pájaros (huyen de enemigos y del jefe) ───────────
  {
    let flee = boss ? 46 : 0;
    const flockWorldX = cam.x + W * 0.5;
    for (const e of enemies) {
      const d = Math.abs((e.x || 0) - flockWorldX);
      flee = Math.max(flee, clamp(1 - d / 520, 0, 1) * 64);
    }
    const speed = boss ? 66 : 34;
    const fx = wrap(tt * speed - cam.x * 0.22, W + 420) - 210;
    const fy = H * 0.20 - flee + Math.sin(tt * 0.7) * 10;
    c.strokeStyle = css(pal.skyTop, 0.75);
    c.lineWidth = 2.2;
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      const bx = fx + (i - 2) * 44 + hash(i * 67) * 14;
      const by = fy + Math.abs(i - 2) * 15 + Math.sin(tt * 3 + i * 1.7) * 3;
      const flap = Math.sin(tt * (boss ? 13 : 8) + i * 2.1) * 6;
      c.arc(bx - 8, by + flap * 0.4, 9, Math.PI * 1.12, Math.PI * 1.86);
      c.arc(bx + 8, by + flap * 0.4, 9, Math.PI * 1.14, Math.PI * 1.88);
    }
    c.stroke();
  }

  // ── Luciérnagas según voces (seals): 8 + 4 por instrumento ────────────
  {
    const n = 8 + seals * 4;
    const dim = 1 - Math.min(0.45, enemies.length * 0.07);   // se apagan con peligro
    c.fillStyle = css([255, 232, 160], (0.35 + 0.13 * seals) * dim * pulse);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const x = wrap(i * 211 + hash(i * 71) * 90 - cam.x * 0.3 + Math.sin(tt * 0.6 + i * 2.4) * 22, W + 120) - 60;
      const y = horizon - 30 - hash(i * 73) * H * 0.42 + Math.cos(tt * 0.8 + i * 1.9) * 13;
      const r = 1.8 + hash(i * 79) * 1.8 + seals * 0.22;
      c.ellipse(x, y, r, r, 0, 0, TAU);
    }
    c.fill();
  }

  // ── Pétalos y notas Do-Mi-Sol a la deriva ──────────────────────────────
  // Tres colores = tres notas; el viento los empuja con la velocidad de Kilo
  // y en boss giran en remolino alrededor del landmark.
  const noteCols = [[255, 120, 110], [255, 196, 96], [110, 220, 200]]; // Do Mi Sol
  for (let note = 0; note < 3; note++) {
    c.fillStyle = css(noteCols[note], 0.78);
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const id = note * 6 + i;
      let x = wrap(id * 167 + hash(id * 83) * 80 - cam.x * 0.45 + tt * (16 + note * 7) - (player.vx || 0) * 0.35, W + 140) - 70;
      let y = H * 0.14 + wrap(hash(id * 89) * H * 0.6 + tt * (11 + hash(id) * 9), H * 0.62);
      if (boss) {
        const a = tt * 0.9 + id * 0.9, r = 90 + hash(id * 97) * 190;
        x = lerp(x, lx + Math.cos(a) * r, 0.55);
        y = lerp(y, ly - trunkH * 0.55 + Math.sin(a) * r * 0.5, 0.55);
      }
      petalPath(c, x, y, 6.5 + hash(id * 101) * 4, tt * (0.7 + hash(id) * 0.8) + id);
    }
    c.fill();
  }
  // Notas musicales flotantes (cabeza + plica), más presentes con seals.
  c.fillStyle = css([255, 240, 205], 0.30 + 0.15 * seals);
  c.beginPath();
  const notePos = [];
  for (let i = 0; i < 6; i++) {
    const x = wrap(i * 307 + hash(i * 103) * 90 - cam.x * 0.4 + Math.sin(tt * 0.9 + i * 2) * 16, W + 160) - 80;
    const y = H * (0.30 + hash(i * 107) * 0.3) - wrap(tt * 9 + i * 37, 70);
    notePos.push([x, y]);
    c.ellipse(x, y, 5.5, 4.2, -0.35, 0, TAU);
  }
  c.fill();
  c.strokeStyle = css([255, 240, 205], 0.30 + 0.15 * seals);
  c.lineWidth = 2;
  c.beginPath();
  for (const [x, y] of notePos) { c.moveTo(x + 5, y - 2); c.lineTo(x + 5, y - 20); }
  c.stroke();

  // ── Reacción a Kilo: halo cálido y onda en el río bajo sus pies ────────
  {
    const px = player.x - cam.x, py = player.y - cam.y;
    c.fillStyle = css(pal.accent, 0.13);
    c.beginPath(); c.ellipse(px, py - 26, 74, 54, 0, 0, TAU); c.fill();
    const nearRiver = clamp(1 - Math.abs(py - riverY) / 260, 0, 1);
    c.strokeStyle = css([235, 250, 240], 0.35 * nearRiver);
    c.lineWidth = 1.8;
    c.beginPath();
    c.ellipse(px, riverY + 10, 30 + Math.sin(tt * 2.6) * 6 + clamp(Math.abs(player.vx || 0) * 0.12, 0, 22), 6, 0, 0, TAU);
    c.stroke();
  }
  // Reacción a enemigos: anillos de perturbación en la hierba (máx 6).
  if (enemies.length) {
    c.strokeStyle = css(pal.accent, boss ? 0.5 : 0.32);
    c.lineWidth = 1.8;
    c.beginPath();
    for (let i = 0; i < Math.min(6, enemies.length); i++) {
      const e = enemies[i];
      c.ellipse(e.x - cam.x, e.y - cam.y + 16, 26 + Math.sin(tt * 3.4 + i * 2) * 4, 7, 0, 0, TAU);
    }
    c.stroke();
  }

  // ── MECÁNICA REAL: columnas de viento (cajas exactas mundo→pantalla) ───
  for (const a of v.windColumns || []) {
    const px = a.x - cam.x, py = a.y - cam.y;
    if (px + a.w < 0 || px > W || py + a.h < 0 || py > H) continue;
    c.fillStyle = 'rgba(183,229,215,0.14)';
    c.fillRect(px, py, a.w, a.h);
    c.strokeStyle = 'rgba(213,239,223,0.65)';
    c.lineWidth = 1.4;
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const dx = px + a.w * (i + 1) / 5;
      const start = py + a.h - wrap(tt * 190 + i * 97, a.h);
      c.moveTo(dx, Math.min(py + a.h, start + 30));
      c.quadraticCurveTo(dx - 7, start, dx + 3, Math.max(py, start - 30));
    }
    c.stroke();
  }
  // ── MECÁNICA REAL: puente de viento ganado (caja exacta) ───────────────
  if (v.bridgeOn && v.windBridge) {
    const b = v.windBridge, bx = b.x - cam.x, by = b.y - cam.y;
    c.fillStyle = css(pal.leaf, 0.95);
    c.fillRect(bx, by, b.w, b.h);
    c.strokeStyle = css(pal.trunk, 0.8);
    c.lineWidth = 2;
    c.beginPath();
    for (let x = 0; x <= b.w; x += 35) { c.moveTo(bx + x, by); c.lineTo(bx + x, by + b.h); }
    c.stroke();
    c.strokeStyle = css([220, 225, 183], 0.9);
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(bx, by - 18);
    c.quadraticCurveTo(bx + b.w * 0.5, by + 3 + Math.sin(tt * 1.8) * 2, bx + b.w, by - 18);
    c.stroke();
    c.fillStyle = css(noteCols[1], 0.85);
    c.beginPath();
    for (let i = 0; i < 5; i++) petalPath(c, bx + (i + 0.5) * b.w / 5, by - 8 + Math.sin(tt * 2 + i) * 2, 6, i * 1.3);
    c.fill();
  }

  c.restore();
}

// Primer plano: hojas enormes en bordes (techo y suelo), parallax 1.3.
// Nunca invade el carril central de juego.
export function drawSalaForeground(c, v) {
  const W = v.W, H = v.H, cam = v.cam || { x: 0, y: 0 };
  const tt = v.reduced ? 0 : (v.t || 0);
  const prog = clamp(v.progress || 0, 0, 1);
  const pal = palette(prog, !!v.boss);
  const sway = Math.sin(tt * 1.1) * (v.boss ? 7 : 3.5);

  c.save();
  // Dosel superior: hojas colgantes que cruzan más rápido que la cámara.
  c.fillStyle = css(pal.near, 0.88);
  c.beginPath();
  {
    const spacing = 240, span = spacing * 7;
    for (let i = 0; i < 7; i++) {
      const x = wrap(i * spacing + hash(i * 109) * 70 - cam.x * 1.3, span) - spacing * 0.5;
      leafPath(c, x, -14, 120 + hash(i * 113) * 70, Math.PI / 2 + (hash(i * 127) - 0.5) * 0.9 + sway * 0.004);
    }
  }
  c.fill();
  // Lianas colgantes de los bordes superiores.
  c.strokeStyle = css(pal.near, 0.8);
  c.lineWidth = 3;
  c.beginPath();
  {
    const spacing = 330, span = spacing * 5;
    for (let i = 0; i < 5; i++) {
      const x = wrap(i * spacing + hash(i * 131) * 90 - cam.x * 1.22, span) - spacing * 0.5;
      const len = H * (0.13 + hash(i * 137) * 0.12);
      c.moveTo(x, -6);
      c.quadraticCurveTo(x + sway * 1.6, len * 0.55, x + sway * 2.6, len);
    }
  }
  c.stroke();
  // Hojas gigantes inferiores (esquinas y base), parallax 1.35.
  c.fillStyle = css(pal.near, 0.92);
  c.beginPath();
  {
    const spacing = 300, span = spacing * 6;
    for (let i = 0; i < 6; i++) {
      const x = wrap(i * spacing + hash(i * 139) * 80 - cam.x * 1.35, span) - spacing * 0.5;
      leafPath(c, x, H + 16, 130 + hash(i * 149) * 80, -Math.PI / 2 + (hash(i * 151) - 0.5) * 0.95 + sway * 0.005);
    }
  }
  c.fill();
  // Rim cálido sobre las hojas bajas + hibiscos de esquina.
  c.fillStyle = css(pal.accent, 0.20);
  c.beginPath();
  {
    const spacing = 300, span = spacing * 6;
    for (let i = 0; i < 6; i++) {
      const x = wrap(i * spacing + hash(i * 139) * 80 - cam.x * 1.35, span) - spacing * 0.5;
      leafPath(c, x, H + 10, 96 + hash(i * 149) * 58, -Math.PI / 2 + (hash(i * 151) - 0.5) * 0.95 + sway * 0.005);
    }
  }
  c.fill();
  c.fillStyle = css([255, 120, 140], 0.9);
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const x = wrap(i * 560 + hash(i * 157) * 120 - cam.x * 1.3, 560 * 3) - 200;
    const y = H - 26 - hash(i * 163) * 30;
    for (let p = 0; p < 5; p++) petalPath(c, x + Math.cos(p * TAU / 5) * 11, y + Math.sin(p * TAU / 5) * 11, 13, p * TAU / 5);
  }
  c.fill();
  c.fillStyle = css([255, 220, 140], 0.95);
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const x = wrap(i * 560 + hash(i * 157) * 120 - cam.x * 1.3, 560 * 3) - 200;
    c.ellipse(x, H - 26 - hash(i * 163) * 30, 5, 5, 0, 0, TAU);
  }
  c.fill();
  // Pétalos cercanos desenfocados (grandes, translúcidos, solo bordes).
  c.fillStyle = css([255, 170, 150], 0.30);
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const x = wrap(i * 263 + hash(i * 167) * 90 - cam.x * 1.45 + tt * 26, W + 220) - 110;
    const top = i % 2 === 0;
    const y = top ? 24 + hash(i * 173) * H * 0.12 : H - 24 - hash(i * 173) * H * 0.12;
    petalPath(c, x, y + Math.sin(tt * 1.3 + i * 2) * 7, 15 + hash(i) * 9, tt * 0.6 + i * 1.7);
  }
  c.fill();
  c.restore();
}
