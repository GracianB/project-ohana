// CUERNO · Bosque del Prisma — fondo continuo de sala (ohana-845).
// Sin imports, sin estado, determinista: todo sale de v={cam,W,H,t,reduced,
// player,progress,seals,enemies,boss}. No hay zonas ni switch: la paleta se
// interpola (lerp) entre los 4 sectores de la spec según progress, el Puente
// Vivo se acerca de forma continua y los rayos se refractan abriendo el
// espectro a medida que se avanza. Parallax: cielo/aurora 0,05 · torres
// prisma 0,14 · puente 0,22 · pinos de cristal 0,38 · potros 0,5 ·
// colina cercana 0,68 · helechos (foreground) 1,15.
// Presupuesto: 1 gradiente, sin sombras difuminadas, ≤350 ops entre ambas funciones.

export const SALA = { hero: 'cuerno', nombre: 'Bosque del Prisma', landmark: 'Puente Vivo del Prisma' };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fin = (v, d = 0) => (Number.isFinite(v) ? v : d);
const mod = (v, m) => ((v % m) + m) % m;
// Hash determinista por índice de mundo: la forma de cada torre/pino es
// estable al hacer wrap del parallax (nada morfa, nada salta).
const hash = (i, s) => { const x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c, a = 1) => `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${a})`;

// Paletas de sector (spec §5.2): cuarzo → raíz → hielo/aurora → arena arcoíris.
// Se recorren con lerp continuo por progress; nunca hay corte de zona.
const STOPS = [
  { skyT: [255, 233, 201], skyM: [255, 209, 220], skyB: [184, 230, 255], far: [214, 178, 196], mid: [146, 120, 158], near: [84, 66, 96], acc: [255, 184, 107], aur: [255, 180, 200] },
  { skyT: [205, 238, 211], skyM: [168, 230, 201], skyB: [232, 255, 217], far: [120, 186, 150], mid: [62, 128, 92], near: [34, 74, 54], acc: [138, 255, 193], aur: [120, 240, 200] },
  { skyT: [38, 62, 110], skyM: [30, 74, 107], skyB: [58, 138, 176], far: [52, 92, 128], mid: [34, 72, 96], near: [18, 42, 62], acc: [125, 249, 255], aur: [110, 255, 190] },
  { skyT: [255, 217, 168], skyM: [255, 184, 201], skyB: [201, 184, 255], far: [206, 150, 178], mid: [140, 104, 150], near: [78, 58, 96], acc: [255, 210, 58], aur: [255, 200, 150] },
];
const ECLIPSE = { skyT: [20, 18, 48], skyM: [42, 30, 77], skyB: [69, 48, 107], far: [44, 36, 72], mid: [34, 28, 58], near: [20, 16, 38], acc: [255, 217, 138], aur: [255, 233, 184] };
const SPECTRUM = [[255, 120, 130], [255, 184, 107], [255, 230, 130], [138, 255, 193], [125, 200, 255]];

function view(v) {
  v = v || {};
  const W = clamp(fin(v.W, 960), 64, 4096), H = clamp(fin(v.H, 540), 64, 4096);
  const camX = fin(typeof v.cam === 'number' ? v.cam : v.cam?.x, 0);
  const camY = fin(typeof v.cam === 'object' ? v.cam?.y : 0, 0);
  const progress = clamp(fin(v.progress, 0), 0, 1);
  const bossOn = !!v.boss && v.boss.active !== false;
  const bossAmt = bossOn ? clamp(fin(v.boss.hpFrac, fin(v.boss.hp, 1)), 0.25, 1) : 0;
  const enemies = Array.isArray(v.enemies) ? v.enemies : [];
  const enemyAmt = clamp(enemies.length / 5, 0, 1);
  const sealsFrac = clamp(Array.isArray(v.seals) ? v.seals.length / 6 : fin(v.seals, 0) > 1 ? fin(v.seals, 0) / 6 : fin(v.seals, 0), 0, 1);
  const p = v.player || null;
  const speed = clamp(Math.abs(fin(p?.vx, fin(p?.speed, 0))) / 320, 0, 1);
  const face = p?.face === -1 || fin(p?.vx, 0) < -4 ? -1 : 1;
  // Posición de pantalla tolerante: x ya en pantalla, o x de mundo menos cam.
  const screen = (o) => {
    if (!o || !Number.isFinite(o.x)) return null;
    const x = o.x >= -120 && o.x <= W + 120 ? o.x : o.x - camX;
    if (x < -160 || x > W + 160) return null;
    const y = Number.isFinite(o.y) ? (o.y >= -120 && o.y <= H + 120 ? o.y : o.y - camY) : H * 0.68;
    return { x, y: clamp(y, -80, H + 80) };
  };
  // Paleta continua + oscurecimiento suave de eclipse (boss) + tinte violeta
  // de amenaza (enemies), todo por lerp: ningún cambio es un corte.
  const seg = progress * (STOPS.length - 1), i0 = Math.min(STOPS.length - 2, Math.floor(seg)), f = seg - i0;
  const pal = {};
  for (const k in STOPS[0]) {
    let c = mix(STOPS[i0][k], STOPS[i0 + 1][k], f);
    c = mix(c, ECLIPSE[k], bossAmt * 0.62);
    if (k === 'mid' || k === 'near' || k === 'far') c = mix(c, [86, 64, 110], enemyAmt * 0.22);
    pal[k] = c;
  }
  return { W, H, camX, camY, progress, bossOn, bossAmt, enemies, enemyAmt, sealsFrac, player: p, speed, face, screen, pal, tt: v.reduced ? 0 : fin(v.t, 0) };
}

// Capa con wrap continuo: devuelve [xPantalla, índiceDeMundo] por elemento.
function layer(camX, factor, spacing, count) {
  const off = camX * factor, base = Math.floor(off / spacing), frac = off - base * spacing, out = [];
  for (let i = 0; i < count; i++) out.push([(i - 1) * spacing - frac, base + i - 1]);
  return out;
}

export function drawSala(c, v) {
  const s = view(v), { W, H, pal } = s, tt = s.tt, horizon = H * 0.78;
  c.save();
  // Cielo: único gradiente de la sala.
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, css(pal.skyT)); g.addColorStop(0.55, css(pal.skyM)); g.addColorStop(1, css(pal.skyB));
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  // Sol-prisma: fuente de los rayos. Con boss, eclipse ambiental suave:
  // disco tapado, corona dorada y velo oscuro (sin estrobo, alpha fijo).
  const sunX = W * (0.78 - s.progress * 0.18) - Math.tanh(s.camX * 0.0006) * W * 0.03, sunY = H * 0.2;
  const sunR = H * 0.055 + s.progress * H * 0.012;
  c.beginPath(); c.arc(sunX, sunY, sunR * 2.1, 0, 6.2832); c.fillStyle = css(pal.acc, 0.16 + s.sealsFrac * 0.1); c.fill();
  c.beginPath(); c.arc(sunX, sunY, sunR, 0, 6.2832); c.fillStyle = css(mix(pal.acc, [255, 250, 230], 0.65), 0.95); c.fill();
  if (s.bossOn) {
    c.beginPath(); c.arc(sunX + sunR * 0.45, sunY - sunR * 0.2, sunR * 0.92, 0, 6.2832);
    c.fillStyle = css(ECLIPSE.skyT, 0.88); c.fill();
    c.lineWidth = 2.5; c.strokeStyle = css(ECLIPSE.acc, 0.75 * s.bossAmt + 0.2);
    c.beginPath(); c.arc(sunX, sunY, sunR * 1.22, 0, 6.2832); c.stroke();
    c.lineWidth = 1.2; c.strokeStyle = css(ECLIPSE.acc, 0.35 * s.bossAmt);
    c.beginPath(); c.arc(sunX, sunY, sunR * 1.55, 0, 6.2832); c.stroke();
    c.fillStyle = css(ECLIPSE.skyT, 0.3 * s.bossAmt); c.fillRect(0, 0, W, H);
  }

  // Aurora: cintas que ondulan con t (congeladas en reduced), más vivas al avanzar.
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const y0 = H * (0.1 + i * 0.09), sway = Math.sin(tt * 0.35 + i * 2.1) * H * 0.03;
    c.beginPath(); c.moveTo(-W * 0.05 - Math.tanh(s.camX * 0.001) * 24, y0 + sway);
    c.quadraticCurveTo(W * 0.5, y0 - H * 0.1 - sway, W * 1.05, y0 + H * 0.04 + sway * 0.5);
    c.lineWidth = H * (0.045 - i * 0.01);
    c.strokeStyle = css(i === 1 ? pal.acc : pal.aur, (0.1 + s.progress * 0.14) * (1 - s.bossAmt * 0.45));
    c.stroke();
  }

  // Rayos refractados: el abanico espectral se abre y gira con progress, y se
  // inclina hacia el jugador. En eclipse se apagan; con sellos, brillan más.
  const pp = s.screen(s.player);
  const bend = pp ? clamp((pp.x - sunX) / W, -0.5, 0.5) * 0.35 : 0;
  const spread = 0.16 + s.progress * 0.5, baseAng = 2.25 - s.progress * 0.35 + bend;
  for (let i = 0; i < SPECTRUM.length; i++) {
    const ang = baseAng + (i - 2) * spread * 0.42 + Math.sin(tt * 0.5 + i) * 0.012;
    const len = H * (0.85 + s.progress * 0.35);
    c.beginPath(); c.moveTo(sunX, sunY);
    c.lineTo(sunX + Math.cos(ang) * len, sunY + Math.sin(ang) * len);
    c.lineWidth = 3 + s.progress * 9 + i * 1.5;
    c.strokeStyle = css(mix(SPECTRUM[i], pal.acc, s.bossAmt * 0.4), (0.1 + s.progress * 0.16 + s.sealsFrac * 0.08) * (1 - s.bossAmt * 0.55));
    c.stroke();
  }

  // Torres prisma lejanas (0,14): triángulos de cristal con faceta de luz.
  const farN = 8, farSp = W / 5.5;
  c.beginPath();
  for (const [x, idx] of layer(s.camX, 0.14, farSp, farN)) {
    const h = H * (0.3 + hash(idx, 1) * 0.34), w = farSp * (0.34 + hash(idx, 2) * 0.2);
    const lean = (hash(idx, 3) - 0.5) * w * 0.5, yb = horizon + H * 0.02 - s.camY * 0.05;
    c.moveTo(x, yb); c.lineTo(x + w * 0.5 + lean, yb - h); c.lineTo(x + w, yb);
  }
  c.fillStyle = css(pal.far, 0.75); c.fill();
  c.beginPath();
  for (const [x, idx] of layer(s.camX, 0.14, farSp, farN)) {
    if (idx % 2) continue; // faceta de luz solo en torres alternas
    const h = H * (0.3 + hash(idx, 1) * 0.34), w = farSp * (0.34 + hash(idx, 2) * 0.2);
    const lean = (hash(idx, 3) - 0.5) * w * 0.5, yb = horizon + H * 0.02 - s.camY * 0.05;
    c.moveTo(x + w * 0.5 + lean, yb - h); c.lineTo(x + w, yb); c.lineTo(x + w * 0.52, yb);
  }
  c.fillStyle = css(mix(pal.far, pal.acc, 0.35), 0.5); c.fill();

  // LANDMARK · Puente Vivo del Prisma: arco de raíces y cristal sobre el
  // barranco. Se acerca con progress (posición, escala y luz continuas) y
  // sus 5 orbes se encienden con seals. Parallax leve 0,22 sobre el avance.
  const brP = s.progress, brCx = W * (0.84 - brP * 0.34) - mod(s.camX * 0.22, 60) * (1 - brP) * 0.4;
  const brSpan = W * (0.2 + brP * 0.52), brY = horizon - H * (0.04 + brP * 0.1), brRise = H * (0.05 + brP * 0.13);
  const archY = (u) => brY - Math.sin(u * Math.PI) * brRise;
  c.lineWidth = 3 + brP * 7; c.strokeStyle = css(mix(pal.mid, pal.acc, 0.25 + s.sealsFrac * 0.3), 0.55 + brP * 0.4);
  c.beginPath(); c.moveTo(brCx - brSpan / 2, brY);
  c.quadraticCurveTo(brCx, brY - brRise * 2, brCx + brSpan / 2, brY); c.stroke();
  c.lineWidth = 1.5 + brP * 3; c.strokeStyle = css(pal.near, 0.5 + brP * 0.35);
  c.beginPath(); c.moveTo(brCx - brSpan / 2, brY + H * 0.05 + brP * H * 0.04);
  c.quadraticCurveTo(brCx, brY - brRise * 1.1, brCx + brSpan / 2, brY + H * 0.05 + brP * H * 0.04); c.stroke();
  // Tablones vivos + colgantes de raíz (batch).
  c.beginPath();
  for (let i = 0; i < 6; i++) { const u = (i + 0.5) / 6; c.rect(brCx - brSpan / 2 + u * brSpan - brSpan * 0.035, archY(u) - 2 - brP * 3, brSpan * 0.07, 3 + brP * 4); }
  c.fillStyle = css(mix(pal.mid, [255, 240, 200], s.sealsFrac * 0.35), 0.6 + brP * 0.4); c.fill();
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    const u = (i + 1) / 4, x = brCx - brSpan / 2 + u * brSpan;
    c.moveTo(x, archY(u)); c.lineTo(x + Math.sin(tt * 0.8 + i * 1.9) * 3 * (1 - brP * 0.5), archY(u) + H * (0.05 + hash(i, 7) * 0.05) * (0.5 + brP));
  }
  c.lineWidth = 1.5 + brP * 2; c.strokeStyle = css(pal.mid, 0.55 + brP * 0.3); c.stroke();
  // Orbes-sello sobre el arco: alpha continua con sealsFrac.
  c.beginPath();
  for (let i = 0; i < 5; i++) { const u = (i + 0.5) / 5, x = brCx - brSpan / 2 + u * brSpan, y = archY(u) - H * 0.045 - brP * H * 0.03; c.moveTo(x + 3 + brP * 4, y); c.arc(x, y, 3 + brP * 4, 0, 6.2832); }
  c.fillStyle = css(pal.acc, 0.14 + s.sealsFrac * 0.75); c.fill();

  // Pinos de cristal medios (0,38): copa prismática que "florece" con progress.
  const midN = 7, midSp = W / 4.6, bloom = 0.8 + s.progress * 0.45;
  c.beginPath();
  for (const [x, idx] of layer(s.camX, 0.38, midSp, midN)) {
    const h = H * (0.3 + hash(idx, 4) * 0.22) * bloom, w = midSp * 0.3, yb = horizon + H * 0.06 - s.camY * 0.12;
    const sway = Math.sin(tt * 0.7 + idx * 1.3) * 2.5;
    c.moveTo(x, yb); c.lineTo(x + w * 0.2, yb - h * 0.42);
    c.lineTo(x + w * 0.5 + sway, yb - h); c.lineTo(x + w * 0.8, yb - h * 0.42); c.lineTo(x + w, yb);
  }
  c.fillStyle = css(pal.mid, 0.88); c.fill();
  c.beginPath();
  for (const [x, idx] of layer(s.camX, 0.38, midSp, midN)) {
    if (idx % 2) continue;
    const h = H * (0.3 + hash(idx, 4) * 0.22) * bloom, w = midSp * 0.3, yb = horizon + H * 0.06 - s.camY * 0.12;
    const sway = Math.sin(tt * 0.7 + idx * 1.3) * 2.5, cxp = x + w * 0.5 + sway;
    c.moveTo(cxp, yb - h); c.lineTo(cxp + w * 0.16, yb - h * 0.62); c.lineTo(cxp - w * 0.05, yb - h * 0.62);
  }
  c.fillStyle = css(mix(pal.mid, pal.acc, 0.55), 0.65); c.fill();

  // FAUNA · Potros de Aurora (0,5): galopan imitando al jugador (frecuencia y
  // amplitud con su velocidad, lag por potro); si para, pastan luz; con
  // enemigos alzan la cabeza; en eclipse se arrodillan. Silueta translúcida.
  const gallop = clamp(0.15 + s.speed, 0, 1) * (1 - s.bossAmt * 0.85);
  const headDown = clamp((1 - gallop) * 0.85 - s.enemyAmt * 0.5 + s.bossAmt * 0.45, 0, 1);
  const herdY = horizon + H * 0.045 - s.camY * 0.18, drift = tt * (6 + s.speed * 46) * s.face;
  const bodies = [], legs = [];
  for (let i = 0; i < 5; i++) {
    const span = W + 260;
    const x = mod(W * (0.14 + i * 0.17) + drift - s.camX * 0.5 + i * 37, span) - 130;
    const sc = (0.75 + (i % 3) * 0.16) * (H / 540), ph = tt * (1.1 + s.speed * 2.4) - i * 0.42;
    const bob = -Math.abs(Math.sin(ph * 3.1416)) * 7 * gallop * sc + s.bossAmt * 6 * sc;
    const y = herdY + (i % 3) * H * 0.014 + bob, f = s.face, L = 46 * sc, Hb = 26 * sc;
    const hx = x + f * L * 0.62, hy = y - Hb * (1.05 - headDown * 0.72);
    bodies.push([x - f * L * 0.72, y - Hb * 0.72, x - f * L * 0.42, y - Hb * 1.04, x + f * L * 0.3, y - Hb * 1.05,
      hx - f * 3 * sc, hy - 9 * sc, hx + f * 13 * sc, hy - 1 * sc, hx + f * 8 * sc, hy + 7 * sc,
      x + f * L * 0.34, y - Hb * 0.2, x - f * L * 0.42, y - Hb * 0.16]);
    const swing = Math.sin(ph * 6.2832) * 13 * gallop * sc, fold = s.bossAmt * 10 * sc;
    legs.push([x + f * L * 0.3, y - Hb * 0.2, x + f * L * 0.3 + swing, y + fold * 0.4 - Math.max(0, Math.cos(ph * 6.2832)) * 5 * gallop * sc]);
    legs.push([x - f * L * 0.36, y - Hb * 0.2, x - f * L * 0.36 - swing, y + fold * 0.4 - Math.max(0, -Math.cos(ph * 6.2832)) * 5 * gallop * sc]);
  }
  c.beginPath();
  for (const b of bodies) { c.moveTo(b[0], b[1]); for (let k = 2; k < b.length; k += 2) c.lineTo(b[k], b[k + 1]); c.closePath(); }
  c.fillStyle = css(mix(pal.aur, [255, 255, 255], 0.35), 0.5 - s.bossAmt * 0.12); c.fill();
  c.beginPath();
  for (const l of legs) { c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); }
  c.lineWidth = Math.max(2, H * 0.006); c.strokeStyle = css(mix(pal.aur, pal.near, 0.35), 0.55); c.stroke();

  // Colina cercana (0,68) + motas de luz / brasas de amenaza.
  c.beginPath(); c.moveTo(0, H);
  c.quadraticCurveTo(W * 0.3, horizon + H * 0.1 + Math.sin(s.camX * 0.004) * H * 0.015 - s.camY * 0.25, W * 0.62, horizon + H * 0.13);
  c.quadraticCurveTo(W * 0.85, horizon + H * 0.16, W, horizon + H * 0.11);
  c.lineTo(W, H); c.closePath(); c.fillStyle = css(pal.near, 0.92); c.fill();
  for (let i = 0; i < 6; i++) {
    const x = mod(hash(i, 11) * W + tt * (4 + i) - s.camX * 0.55, W);
    const y = H * (0.3 + hash(i, 12) * 0.5) + Math.sin(tt * 0.9 + i * 2.4) * 6;
    c.fillStyle = css(mix(pal.acc, [255, 140, 120], s.enemyAmt * 0.8), 0.25 + hash(i, 13) * 0.4);
    c.fillRect(x, y, 2.5, 2.5);
  }

  // Reacción a enemigos: aura violeta tenue donde están (máx. 3).
  for (const e of s.enemies.slice(0, 3)) {
    const ep = s.screen(e); if (!ep) continue;
    c.beginPath(); c.arc(ep.x, ep.y, H * 0.07, 0, 6.2832);
    c.fillStyle = css([150, 90, 200], 0.1 + s.enemyAmt * 0.08); c.fill();
  }
  // Reacción al jugador: halo cálido que respira con su velocidad.
  if (pp) {
    const r = H * (0.09 + s.speed * 0.05) + Math.sin(tt * 2.2) * 3;
    c.beginPath(); c.arc(pp.x, pp.y, r, 0, 6.2832);
    c.fillStyle = css(pal.acc, 0.1 + s.speed * 0.08 + s.sealsFrac * 0.05); c.fill();
    c.beginPath(); c.arc(pp.x, pp.y, r * 0.62, 0, 6.2832);
    c.lineWidth = 1.5; c.strokeStyle = css(pal.acc, 0.22); c.stroke();
  }
  c.restore();
}

export function drawSalaForeground(c, v) {
  const s = view(v), { W, H, pal } = s, tt = s.tt, pp = s.screen(s.player);
  c.save();
  c.lineCap = 'round';
  // Helechos de primer plano (1,15): frondas que se mecen y se apartan del
  // jugador al pasar; en eclipse se cierran hacia el suelo.
  const clusters = 6, sp = W / 4.4;
  c.beginPath();
  for (const [x, idx] of layer(s.camX, 1.15, sp, clusters)) {
    const baseY = H + 6 - s.camY * 0.35, hgt = H * (0.16 + hash(idx, 21) * 0.13);
    const nearPlayer = pp ? clamp(1 - Math.abs(pp.x - x) / (W * 0.22), 0, 1) : 0;
    const bendAway = pp ? Math.sign(x - pp.x || 1) * nearPlayer * W * 0.03 : 0;
    for (let fr = 0; fr < 4; fr++) {
      const a = (fr - 1.5) / 1.5, sway = Math.sin(tt * 1.1 + idx * 1.7 + fr) * 5;
      const tipX = x + a * sp * 0.34 + sway + bendAway;
      const tipY = baseY - hgt * (1 - Math.abs(a) * 0.35) * (1 - s.bossAmt * 0.3) + nearPlayer * H * 0.03;
      c.moveTo(x, baseY);
      c.quadraticCurveTo(x + a * sp * 0.16, baseY - hgt * 0.72, tipX, tipY);
    }
  }
  c.lineWidth = Math.max(2.5, H * 0.009);
  c.strokeStyle = css(mix(pal.near, pal.acc, 0.12 + s.progress * 0.1), 0.88); c.stroke();
  // Hojas colgantes del dosel en las esquinas superiores (1,3).
  c.beginPath();
  for (const [x, idx] of layer(s.camX, 1.3, W / 3.8, 5)) {
    const len = H * (0.07 + hash(idx, 23) * 0.09), w = W * 0.035, sway = Math.sin(tt * 0.9 + idx * 2.2) * 4;
    c.moveTo(x, -4); c.lineTo(x + w, -4); c.lineTo(x + w * 0.5 + sway, len);
  }
  c.fillStyle = css(pal.near, 0.8); c.fill();
  // Sombra de suelo que ancla el primer plano.
  c.fillStyle = css(pal.near, 0.35 + s.bossAmt * 0.25); c.fillRect(0, H * 0.965, W, H * 0.035);
  c.restore();
}
