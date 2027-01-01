// SALA DINO — «Valle que Recuerda» (Project Ohana, salas-845)
// Fondo continuo sin zonas: el valle fósil se desplaza en parallax y el
// Cráter del Centinela se acerca de forma continua con `progress`.
// Contrato: sin imports. v = {cam, W, H, t, reduced, player, progress,
// seals, enemies, boss}. cam puede ser número (x) u objeto {x, y}.
// player/enemies/boss en coordenadas de mundo (x, y); si player ya viene
// en pantalla (fuera de rango al restar cam), se usa tal cual.
// progress: 0..1 (si viene >1 se interpreta como placas 0..4).
// seals: número de sellos o array. boss: null | true | {x, y, hp, maxHp}.
// Determinista (hash entero, sin azar), ≤2 gradientes, sin blur.

export const SALA = {
  hero: 'dino',
  nombre: 'Valle que Recuerda',
  landmark: 'Cráter del Centinela',
};

const TAU = Math.PI * 2;
const clamp01 = (n) => (n < 0 ? 0 : n > 1 ? 1 : n);
const lerp = (a, b, k) => a + (b - a) * k;

// Hash entero determinista -> [0,1). Mismo índice, mismo valor, siempre.
function hash(i) {
  let x = Math.imul(i | 0, 2654435761) >>> 0;
  x ^= x >>> 13;
  x = Math.imul(x, 1274126177) >>> 0;
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
}

// Paleta: amanecer fósil (progress 0) -> crepúsculo de geoda (progress 1).
// Todo color pasa por mix(): el cambio es un lerp continuo, nunca un corte.
const PAL0 = {
  skyTop: [42, 77, 90], skyBot: [232, 176, 106], sun: [255, 214, 140],
  mesa: [104, 78, 56], rib: [232, 220, 192], ground: [107, 74, 47],
  strata: [84, 56, 36], plate: [138, 104, 70], jade: [63, 217, 164],
  amber: [255, 179, 71], fern: [38, 74, 52], geode: [255, 150, 80],
};
const PAL1 = {
  skyTop: [36, 26, 58], skyBot: [198, 90, 58], sun: [255, 150, 90],
  mesa: [58, 36, 48], rib: [216, 200, 168], ground: [64, 40, 30],
  strata: [46, 28, 24], plate: [96, 64, 52], jade: [90, 240, 190],
  amber: [255, 140, 60], fern: [24, 44, 40], geode: [227, 90, 138],
};
function mix(key, p, alpha) {
  const a = PAL0[key], b = PAL1[key];
  const r = Math.round(lerp(a[0], b[0], p));
  const g = Math.round(lerp(a[1], b[1], p));
  const bl = Math.round(lerp(a[2], b[2], p));
  return alpha === undefined
    ? `rgb(${r},${g},${bl})`
    : `rgba(${r},${g},${bl},${alpha})`;
}

// Normaliza la vista una sola vez; reduced congela el tiempo (t -> 0)
// pero no las reacciones posicionales (player/progress siguen vivos).
function view(v) {
  v = v || {};
  const W = v.W > 0 ? v.W : 1280;
  const H = v.H > 0 ? v.H : 720;
  const camX = typeof v.cam === 'number' ? v.cam : (v.cam && v.cam.x) || 0;
  const camY = (v.cam && typeof v.cam === 'object' && v.cam.y) || 0;
  const rawP = typeof v.progress === 'number' ? v.progress : 0;
  const progress = clamp01(rawP > 1 ? rawP / 4 : rawP);
  const seals = Array.isArray(v.seals) ? v.seals.length : (v.seals | 0);
  const t = v.reduced ? 0 : (typeof v.t === 'number' ? v.t : 0);
  // Player a pantalla: mundo menos cam; si queda muy fuera y el valor
  // crudo cae dentro de pantalla, ya venía en coordenadas de pantalla.
  let player = null;
  if (v.player && typeof v.player.x === 'number') {
    let px = v.player.x - camX;
    let py = (typeof v.player.y === 'number' ? v.player.y : H * 0.8) - camY;
    if ((px < -240 || px > W + 240) && v.player.x >= -240 && v.player.x <= W + 240) {
      px = v.player.x;
      py = typeof v.player.y === 'number' ? v.player.y : H * 0.8;
    }
    player = { x: px, y: py };
  }
  const toScreen = (e) => ({
    x: e.x - camX,
    y: (typeof e.y === 'number' ? e.y : H * 0.8) - camY,
  });
  const enemies = (Array.isArray(v.enemies) ? v.enemies : [])
    .filter((e) => e && typeof e.x === 'number')
    .map(toScreen)
    .filter((e) => e.x > -160 && e.x < W + 160)
    .slice(0, 4); // cap de dibujo: el presupuesto manda
  let boss = null;
  if (v.boss) {
    const frac = typeof v.boss === 'object' && v.boss.maxHp > 0
      ? clamp01(v.boss.hp / v.boss.maxHp)
      : 0.5;
    const pos = typeof v.boss === 'object' && typeof v.boss.x === 'number'
      ? toScreen(v.boss)
      : { x: W * 0.72, y: H * 0.8 };
    boss = { x: pos.x, y: pos.y, frac };
  }
  return { W, H, camX, camY, progress, seals, t, player, enemies, boss,
           horizon: H * 0.78 };
}

// Índices de tile visibles para una capa parallax: anclados al mundo,
// así cada elemento entra y sale sin saltos al mover la cámara.
function tiles(camX, factor, period, W, cap) {
  const start = Math.floor((camX * factor) / period);
  const out = [];
  for (let k = 0; k < cap; k++) {
    const idx = start + k;
    const x = idx * period - camX * factor;
    if (x > W + period * 0.6) break;
    out.push({ idx, x });
  }
  return out;
}

export function drawSala(ctx, v) {
  const s = view(v);
  const { W, H, t, progress: p, horizon } = s;
  ctx.save();

  // — Cielo (gradiente 1/2) y sol bajo que desciende con progress —
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, mix('skyTop', p));
  sky.addColorStop(1, mix('skyBot', p));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, horizon + 2);
  const sunX = W * (0.78 - 0.1 * p) - (s.camX * 0.02 % (W * 0.2));
  const sunY = H * (0.3 + 0.22 * p);
  ctx.fillStyle = mix('sun', p, 0.9);
  ctx.beginPath();
  ctx.arc(sunX, sunY, H * (0.055 + 0.02 * p), 0, TAU);
  ctx.fill();
  // Bandas de sedimento en el cielo: estratos hasta en el aire.
  ctx.fillStyle = mix('skyTop', p, 0.16);
  ctx.fillRect(0, H * 0.16, W, H * 0.035);
  ctx.fillRect(0, H * 0.42, W, H * 0.028);

  // — Capa 0.08: mesas fósiles, silueta única anclada al mundo —
  const mesaP = Math.max(190, W / 7);
  ctx.fillStyle = mix('mesa', p, 0.75);
  ctx.beginPath();
  ctx.moveTo(-40, horizon);
  for (const { idx, x } of tiles(s.camX, 0.08, mesaP, W, 10)) {
    const top = horizon - H * (0.1 + hash(idx * 3 + 1) * 0.16);
    ctx.lineTo(x + mesaP * 0.18, top);
    ctx.lineTo(x + mesaP * 0.72, top + H * 0.012);
    ctx.lineTo(x + mesaP, horizon - H * 0.03);
  }
  ctx.lineTo(W + 40, horizon);
  ctx.fill();

  // — Pterosaurios lejanos (fauna capa 0.15): planeo lento, ala que bate —
  ctx.strokeStyle = mix('mesa', p, 0.85);
  ctx.lineWidth = Math.max(2, H * 0.004);
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const span = W + 240;
    const x = ((hash(i * 7 + 2) * span + t * (0.22 + i * 0.07)
      - s.camX * 0.15) % span + span) % span - 120;
    const y = H * (0.18 + i * 0.09) + Math.sin(t * 0.008 + i * 2.4) * H * 0.015;
    const flap = Math.sin(t * 0.03 + i * 1.7) * H * 0.02;
    const w = H * 0.055;
    ctx.beginPath();
    ctx.moveTo(x - w, y - flap);
    ctx.quadraticCurveTo(x - w * 0.4, y + H * 0.012, x, y);
    ctx.quadraticCurveTo(x + w * 0.4, y + H * 0.012, x + w, y - flap);
    ctx.stroke();
  }

  // — Capa 0.22: costillas gigantes semienterradas (arcos de hueso) —
  const ribP = Math.max(430, W / 3.1);
  ctx.strokeStyle = mix('rib', p, 0.8);
  ctx.lineWidth = Math.max(5, H * 0.014);
  ctx.beginPath();
  for (const { idx, x } of tiles(s.camX, 0.22, ribP, W, 5)) {
    const cx = x + ribP * (0.3 + hash(idx * 5) * 0.3);
    const r = H * (0.2 + hash(idx * 5 + 2) * 0.13);
    ctx.moveTo(cx + r, horizon + 4);
    ctx.arc(cx, horizon + 4, r, 0, Math.PI, true);
  }
  ctx.stroke();

  drawLandmark(ctx, s);

  // — Capa 0.45: ammonites que giran lentísimo; cada placa (progress)
  //   los gira media vuelta en total: el suelo recuerda y ellos cuentan. —
  const ammP = Math.max(700, W / 2.1);
  for (const { idx, x } of tiles(s.camX, 0.45, ammP, W, 4)) {
    const r = H * (0.085 + hash(idx * 11 + 3) * 0.045);
    const cx = x + ammP * (0.35 + hash(idx * 11) * 0.3);
    const cy = horizon + r * 0.35;
    const dir = ((idx % 2) + 2) % 2 === 0 ? 1 : -1;
    const rot = hash(idx * 11 + 5) * TAU + dir * (t * 0.0016 + p * Math.PI);
    ctx.fillStyle = mix('plate', p, 0.95);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, TAU);
    ctx.fill();
    // Espiral: radio decreciente, 9 segmentos bastan a esta escala.
    ctx.strokeStyle = mix('rib', p, 0.9);
    ctx.lineWidth = Math.max(2, H * 0.005);
    ctx.beginPath();
    for (let k = 0; k <= 9; k++) {
      const a = rot + (k / 9) * TAU * 2.2;
      const rr = r * (1 - (k / 9) * 0.82);
      const px = cx + Math.cos(a) * rr;
      const py = cy + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // — Suelo: estratos (capa ~0.85) sobre base sólida —
  ctx.fillStyle = mix('ground', p);
  ctx.fillRect(0, horizon, W, H - horizon);
  ctx.strokeStyle = mix('strata', p, 0.9);
  ctx.lineWidth = Math.max(3, H * 0.008);
  ctx.beginPath();
  for (let band = 0; band < 2; band++) {
    const by = horizon + (H - horizon) * (0.34 + band * 0.3);
    const seg = Math.max(180, W / 5.5);
    let first = true;
    for (const { idx, x } of tiles(s.camX, 0.85, seg, W, 8)) {
      const y = by + (hash(idx * 13 + band * 31) - 0.5) * H * 0.02;
      if (first) { ctx.moveTo(x - seg * 0.5, y); first = false; }
      ctx.lineTo(x + seg * 0.5, y);
    }
  }
  ctx.stroke();

  drawPlates(ctx, s);
  drawDragonflies(ctx, s);
  drawReactions(ctx, s);

  ctx.restore();
}

// Landmark continuo: el Cráter del Centinela nunca «aparece» por zonas;
// está siempre en el horizonte y se acerca (escala + deriva al centro)
// con progress y con el jefe. Su ojo-geoda se abre en la misma proporción.
function drawLandmark(ctx, s) {
  const { W, H, t, progress: p, horizon } = s;
  const bossBoost = s.boss ? 0.35 + (1 - s.boss.frac) * 0.45 : 0;
  const near = clamp01(p * 0.85 + bossBoost * 0.5); // 0 lejos -> 1 encima
  const scale = lerp(0.5, 1.3, near);
  // Deriva parallax suave + acercamiento al centro-derecha al avanzar.
  const cx = W * lerp(0.86, 0.68, near) - ((s.camX * 0.3) % (W * 0.12));
  const baseY = horizon + H * 0.02;
  const rimRx = H * 0.34 * scale;
  const rimRy = H * 0.1 * scale;
  const open = clamp01(p * 0.7 + bossBoost); // apertura de la geoda

  // Resplandor (gradiente 2/2): crece con la apertura, sin blur.
  const glowR = rimRx * (1.1 + open * 0.7);
  const glow = ctx.createRadialGradient(cx, baseY - rimRy, 0, cx, baseY - rimRy, glowR);
  glow.addColorStop(0, mix('geode', p, 0.32 + open * 0.3));
  glow.addColorStop(1, mix('geode', p, 0));
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, baseY - rimRy, glowR, 0, TAU);
  ctx.fill();

  // Costillas-centinela abrazando el cráter: el guardián es el propio valle.
  ctx.strokeStyle = mix('rib', p, 0.85);
  ctx.lineWidth = Math.max(4, H * 0.012 * scale);
  ctx.beginPath();
  for (let i = -1; i <= 1; i++) {
    const rx = rimRx * (0.75 + Math.abs(i) * 0.45);
    const ry = rimRy * (2.6 - Math.abs(i) * 0.7);
    ctx.moveTo(cx + i * rimRx * 0.55 + rx * 0.55, baseY);
    ctx.ellipse(cx + i * rimRx * 0.55, baseY, rx * 0.55, ry, 0, 0, Math.PI, true);
  }
  ctx.stroke();

  // Borde del cráter e interior oscuro.
  ctx.fillStyle = mix('mesa', p);
  ctx.beginPath();
  ctx.ellipse(cx, baseY, rimRx, rimRy, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = mix('strata', p);
  ctx.beginPath();
  ctx.ellipse(cx, baseY - rimRy * 0.18, rimRx * 0.78, rimRy * 0.72, 0, 0, TAU);
  ctx.fill();

  // Esquirlas de geoda: se alzan y se abren como pétalos con `open`.
  ctx.fillStyle = mix('geode', p, 0.55 + open * 0.45);
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3 - 0.5) * (0.5 + open * 0.9);
    const bx = cx + Math.sin(a) * rimRx * 0.42;
    const tipY = baseY - rimRy * (0.7 + open * 1.5 + hash(i * 17) * 0.5) * scale;
    const half = rimRx * 0.09;
    ctx.moveTo(bx - half, baseY - rimRy * 0.3);
    ctx.lineTo(bx + Math.sin(a) * rimRx * 0.2, tipY);
    ctx.lineTo(bx + half, baseY - rimRy * 0.3);
  }
  ctx.fill();

  // Ojo del Centinela: iris ámbar que se abre; parpadea muy de vez en
  // cuando (determinista por t; con reduced queda abierto y quieto).
  const eyeY = baseY - rimRy * (1.15 + open * 0.8);
  const blink = (t % 420) > 404 ? 0.15 : 1;
  const eyeR = H * 0.028 * scale * (0.35 + open * 0.85);
  ctx.fillStyle = mix('amber', p, 0.95);
  ctx.beginPath();
  ctx.ellipse(cx, eyeY, eyeR, eyeR * blink, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = mix('strata', p);
  ctx.beginPath();
  ctx.ellipse(cx, eyeY, eyeR * 0.38, eyeR * 0.62 * blink, 0, 0, TAU);
  ctx.fill();

  // Brasas del cráter solo con jefe: suben y derivan, capadas a 6.
  if (s.boss) {
    ctx.fillStyle = mix('amber', p, 0.85);
    const sz = Math.max(2, H * 0.006);
    for (let i = 0; i < 6; i++) {
      const rise = ((t * (0.6 + hash(i * 19) * 0.7) + hash(i * 19 + 1) * 220) % 220) / 220;
      const ex = cx + (hash(i * 19 + 2) - 0.5) * rimRx * 1.2
        + Math.sin(t * 0.02 + i * 2.1) * H * 0.02;
      const ey = baseY - rimRy - rise * H * 0.34 * scale;
      ctx.fillRect(ex, ey, sz, sz);
    }
  }
}

// Placas-huella del suelo (capa 0.9): reaccionan al pisar — la cercana al
// jugador se hunde, se enciende en jade y emite un anillo; los sellos
// dejan placas encendidas de forma permanente (memoria en el suelo).
function drawPlates(ctx, s) {
  const { W, H, t, progress: p, horizon } = s;
  const period = Math.max(340, W / 3.9);
  const plates = [];
  for (const { idx, x } of tiles(s.camX, 0.9, period, W, 6)) {
    const cx = x + period * (0.3 + hash(idx * 23) * 0.35);
    const cy = horizon + (H - horizon) * (0.42 + hash(idx * 23 + 2) * 0.34);
    let press = 0;
    if (s.player) {
      const d = Math.abs(s.player.x - cx);
      press = clamp01(1 - d / (W * 0.16));
      press *= press;
    }
    const lit = ((idx % 4) + 4) % 4 < Math.min(s.seals, 4);
    plates.push({ cx, cy: cy + press * H * 0.012, press, lit,
                  rx: H * 0.085, ry: H * 0.026 });
  }
  for (const pl of plates) {
    const glowK = Math.max(pl.press, pl.lit ? 0.55 : 0);
    ctx.fillStyle = glowK > 0.04
      ? mix('jade', p, 0.25 + glowK * 0.55)
      : mix('plate', p);
    ctx.beginPath();
    ctx.ellipse(pl.cx, pl.cy, pl.rx, pl.ry, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = mix('strata', p, 0.8);
    ctx.lineWidth = Math.max(2, H * 0.004);
    ctx.stroke();
  }
  // Huella de tres dedos solo en placas encendidas o pisadas (cap de ops).
  ctx.fillStyle = mix('strata', p, 0.85);
  ctx.beginPath();
  let toes = 0;
  for (const pl of plates) {
    if (!(pl.lit || pl.press > 0.25) || toes >= 2) continue;
    toes++;
    for (let f = -1; f <= 1; f++) {
      const tx = pl.cx + f * pl.rx * 0.42;
      const ty = pl.cy - pl.ry * 0.25 - Math.abs(f) * -pl.ry * 0.3;
      ctx.moveTo(tx + pl.rx * 0.13, ty);
      ctx.ellipse(tx, ty, pl.rx * 0.13, pl.ry * 0.42, f * 0.4, 0, TAU);
    }
  }
  if (toes > 0) ctx.fill();
  // Anillo de eco en la placa más pisada: el valle responde al paso.
  let best = null;
  for (const pl of plates) if (!best || pl.press > best.press) best = pl;
  if (best && best.press > 0.3) {
    const phase = (t % 90) / 90;
    ctx.strokeStyle = mix('jade', p, (1 - phase) * 0.7 * best.press);
    ctx.lineWidth = Math.max(2, H * 0.005);
    ctx.beginPath();
    ctx.ellipse(best.cx, best.cy, best.rx * (1 + phase * 0.9),
                best.ry * (1 + phase * 0.9), 0, 0, TAU);
    ctx.stroke();
  }
}

// Libélulas prehistóricas (Meganeura, capa ~0.6): patrullan en Lissajous
// determinista, baten alas y se apartan del jugador si se acerca.
function drawDragonflies(ctx, s) {
  const { W, H, t, progress: p } = s;
  for (let i = 0; i < 4; i++) {
    const span = W + 200;
    let x = ((hash(i * 29 + 1) * span + t * (0.35 + hash(i * 29) * 0.4)
      - s.camX * 0.6) % span + span) % span - 100;
    let y = H * (0.34 + hash(i * 29 + 3) * 0.3)
      + Math.sin(t * 0.021 + i * 1.9) * H * 0.035;
    if (s.player) {
      const dx = x - s.player.x, dy = y - s.player.y;
      const d2 = dx * dx + dy * dy, R = W * 0.13;
      if (d2 < R * R && d2 > 1) {
        const push = (1 - Math.sqrt(d2) / R) * H * 0.09;
        x += (dx / Math.sqrt(d2)) * push;
        y += (dy / Math.sqrt(d2)) * push - push * 0.4;
      }
    }
    const flap = 0.35 + Math.abs(Math.sin(t * 0.32 + i * 1.3)) * 0.65;
    const wl = H * 0.045, wr = H * 0.012 * flap + 2;
    ctx.fillStyle = mix('jade', p, 0.4);
    ctx.beginPath();
    ctx.ellipse(x, y - wr, wl, wr, -0.5, 0, TAU);
    ctx.moveTo(x + wl, y + wr);
    ctx.ellipse(x, y + wr, wl, wr, 0.5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = mix('amber', p, 0.95);
    ctx.lineWidth = Math.max(2.5, H * 0.006);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - H * 0.035, y + H * 0.008);
    ctx.lineTo(x + H * 0.03, y - H * 0.006);
    ctx.stroke();
  }
}

// Reacciones a entidades: polvo ámbar bajo enemigos, anillos de temblor
// del jefe y eco suave bajo el jugador. Todo capado y sin gradientes.
function drawReactions(ctx, s) {
  const { H, t, progress: p } = s;
  s.enemies.forEach((e, i) => {
    const gy = Math.max(e.y, s.horizon + H * 0.04);
    ctx.fillStyle = mix('amber', p, 0.35);
    ctx.beginPath();
    for (let k = 0; k < 2; k++) {
      const a = t * 0.03 + i * 2.2 + k * Math.PI;
      const dx = Math.cos(a) * H * 0.035;
      const dy = -Math.abs(Math.sin(a)) * H * 0.02;
      ctx.moveTo(e.x + dx + H * 0.016, gy + dy);
      ctx.arc(e.x + dx, gy + dy, H * 0.016, 0, TAU);
    }
    ctx.fill();
    // Esquirla de aviso sobre los dos primeros: el suelo avisa del peligro.
    if (i < 2) {
      const bob = Math.sin(t * 0.05 + i * 2.6) * H * 0.008;
      const sy = e.y - H * 0.11 + bob, half = H * 0.014;
      ctx.fillStyle = mix('amber', p, 0.9);
      ctx.beginPath();
      ctx.moveTo(e.x, sy - half * 1.6);
      ctx.lineTo(e.x + half, sy);
      ctx.lineTo(e.x, sy + half * 1.6);
      ctx.lineTo(e.x - half, sy);
      ctx.fill();
    }
  });
  if (s.boss) {
    const gy = Math.max(s.boss.y, s.horizon + H * 0.04);
    ctx.strokeStyle = mix('geode', p, 0.55);
    ctx.lineWidth = Math.max(2, H * 0.005);
    for (let k = 0; k < 2; k++) {
      const phase = ((t + k * 45) % 90) / 90;
      ctx.beginPath();
      ctx.ellipse(s.boss.x, gy, H * (0.05 + phase * 0.16),
                  H * (0.014 + phase * 0.045), 0, 0, TAU);
      ctx.stroke();
    }
  }
  if (s.player) {
    const gy = Math.max(s.player.y, s.horizon + H * 0.03);
    ctx.fillStyle = mix('jade', p, 0.3);
    ctx.beginPath();
    ctx.ellipse(s.player.x, gy, H * 0.045, H * 0.013, 0, 0, TAU);
    ctx.fill();
  }
}

// Primer plano: helechos gigantes en las esquinas (parallax 1.25, más
// rápido que el mundo) y una punta de costilla fosilizada. Siluetas
// oscuras que enmarcan sin tapar el centro de juego.
export function drawSalaForeground(ctx, v) {
  const s = view(v);
  const { W, H, t, progress: p } = s;
  ctx.save();
  const sway = Math.sin(t * 0.012) * H * 0.008;
  const drift = -((s.camX * 1.25) % (W * 0.05));
  // Frondas: forma ahusada rellena + nervio central. 2 por esquina.
  const fronds = [
    { x: W * 0.015, h: 0.42, lean: 0.16 }, { x: W * 0.07, h: 0.3, lean: 0.24 },
    { x: W * 0.985, h: 0.4, lean: -0.17 },
    { x: W * 0.93, h: 0.27, lean: -0.26 },
  ];
  ctx.fillStyle = mix('fern', p, 0.92);
  const tips = [];
  for (const f of fronds) {
    const bx = f.x + drift * (f.x < W / 2 ? 1 : -1) * 0.4;
    const tipX = bx + f.lean * W * 0.35 + sway;
    const tipY = H - f.h * H;
    const wdt = H * 0.035;
    ctx.beginPath();
    ctx.moveTo(bx - wdt, H + 4);
    ctx.quadraticCurveTo(bx + f.lean * W * 0.12, H - f.h * H * 0.55, tipX, tipY);
    ctx.quadraticCurveTo(bx + f.lean * W * 0.12 + wdt * 1.6,
                         H - f.h * H * 0.5, bx + wdt, H + 4);
    ctx.fill();
    tips.push({ bx, tipX, tipY, lean: f.lean, h: f.h });
  }
  ctx.strokeStyle = mix('jade', p, 0.35);
  ctx.lineWidth = Math.max(1.5, H * 0.003);
  ctx.beginPath();
  for (const f of tips) {
    ctx.moveTo(f.bx, H);
    ctx.quadraticCurveTo(f.bx + f.lean * W * 0.12, H - f.h * H * 0.55,
                         f.tipX, f.tipY);
  }
  ctx.stroke();
  // Esporas ámbar a la deriva en primer plano (4, deterministas).
  ctx.fillStyle = mix('amber', p, 0.6);
  const sz = Math.max(2, H * 0.005);
  for (let i = 0; i < 4; i++) {
    const span = W + 120;
    const x = ((hash(i * 37 + 4) * span + t * 0.5 - s.camX * 1.25) % span
      + span) % span - 60;
    const y = H * (0.55 + hash(i * 37) * 0.4)
      + Math.sin(t * 0.017 + i * 2.3) * H * 0.02;
    ctx.fillRect(x, y, sz, sz);
  }
  // Punta de costilla en esquina inferior: fósil que casi te toca.
  ctx.strokeStyle = mix('rib', p, 0.55);
  ctx.lineWidth = Math.max(6, H * 0.02);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(W * 1.02 + drift, H * 1.06, H * 0.3, Math.PI * 1.05, Math.PI * 1.45);
  ctx.stroke();
  ctx.restore();
}
