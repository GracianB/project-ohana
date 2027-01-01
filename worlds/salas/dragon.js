// Cordillera de las Brasas — sala de Dragón.
// Minimalismo de un solo material: basalto casi negro en silueta y lava
// que respira. Sin cian, sin pastel, sin imports.
// Contrato: v = {cam,W,H,t,reduced,player,progress,seals,enemies,boss}
//   cam: número (x de mundo) u {x,y};  t: ticks (frames);
//   player/enemies/boss: {x,y} en coords. de mundo (o {sx,sy} de pantalla);
//   progress: 0..1 (la caldera se acerca);  seals: nº o array de booleanos.

export const SALA = { hero: 'dragon', nombre: 'Cordillera de las Brasas', landmark: 'caldera' };

const BASALT = '#141010'; // el único color de roca: casi negro cálido
const LAVA = '#ff5a1e';
const LAVA_HOT = '#ffd166';
const LAVA_DEEP = '#c93a12';
const CRUST = '#2a0d0c';
const ASH = '#9a8a7c';

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mod = (v, m) => ((v % m) + m) % m;
// Hash entero determinista 0..1.
function hash(n) {
  let h = Math.imul(n | 0 ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// Ruido de valor suave: la cordillera es continua, no hay zonas ni saltos.
function noise(u) {
  const i = Math.floor(u), f = u - i, s = f * f * (3 - 2 * f);
  return hash(i) + (hash(i + 1) - hash(i)) * s;
}
const gauss = d => Math.exp(-d * d);

function view(v) {
  const W = v?.W > 0 ? v.W : 1280, H = v?.H > 0 ? v.H : 720;
  const camX = typeof v?.cam === 'number' ? v.cam : (v?.cam?.x || 0);
  const camY = typeof v?.cam === 'number' ? 0 : (v?.cam?.y || 0);
  const tt = v?.reduced ? 0 : (v?.t || 0); // reduced: todo congelado
  const seals = Array.isArray(v?.seals)
    ? v.seals.filter(Boolean).length
    : (v?.seals > 0 && v.seals < 1 ? Math.round(v.seals * 6) : clamp(v?.seals | 0, 0, 6));
  const boss = v?.boss || null;
  const hpFrac = boss && boss.maxHp > 0 ? clamp(boss.hp / boss.maxHp, 0, 1) : 1;
  // Intensidad del jefe: presente, herido o telegrafiando => la caldera arde más.
  const bossHeat = boss
    ? 0.55 + 0.45 * (1 - hpFrac) + (boss.phase === 'warn' || boss.phase === 'attack' ? 0.35 : 0)
    : 0;
  const ent = e => {
    if (!e) return null;
    let sx = e.sx ?? e.screenX ?? (e.x || 0) - camX;
    let sy = e.sy ?? e.screenY ?? (e.y || 0) - camY;
    // Si la x de mundo cae muy fuera pero la cruda cae en pantalla, era pantalla.
    if ((sx < -W * 0.5 || sx > W * 1.5) && e.x >= -100 && e.x <= W + 100) sx = e.x;
    if ((sy < -H * 0.5 || sy > H * 1.5) && e.y >= -100 && e.y <= H + 100) sy = e.y;
    return { sx, sy, vx: e.vx || 0 };
  };
  return {
    W, H, camX, tt, seals, boss, bossHeat,
    progress: clamp(v?.progress || 0, 0, 1),
    player: ent(v?.player),
    enemies: (Array.isArray(v?.enemies) ? v.enemies : []).slice(0, 5).map(ent).filter(Boolean),
    bossPos: ent(boss),
    breath: Math.sin(tt * 0.02), // respiración lenta de la lava (~5 s)
  };
}

// Cresta de basalto en silueta con parallax continuo f.
function ridge(ctx, s, f, baseY, amp, alpha, seed) {
  const n = 11;
  ctx.globalAlpha = alpha; ctx.fillStyle = BASALT;
  ctx.beginPath(); ctx.moveTo(-4, s.H + 4);
  for (let i = 0; i <= n; i++) {
    const x = i * s.W / n;
    ctx.lineTo(x, baseY - noise(seed + (x + s.camX * f) / 270) * amp);
  }
  ctx.lineTo(s.W + 4, s.H + 4); ctx.closePath(); ctx.fill();
}

export function drawSala(ctx, v) {
  const s = view(v), { W, H, tt } = s;
  ctx.save();
  // Cielo: basalto que se calienta hacia el horizonte (gradiente 1 de 2).
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0d0a0c'); sky.addColorStop(0.62, '#1c1214'); sky.addColorStop(1, '#33180f');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // Ceniza lejana / estrellas apagadas, fijas y escasas.
  ctx.fillStyle = ASH;
  for (let i = 0; i < 6; i++) {
    ctx.globalAlpha = 0.16 + hash(i * 7 + 1) * 0.2;
    ctx.fillRect(mod(hash(i * 13 + 2) * W - s.camX * 0.02, W), hash(i * 17 + 3) * H * 0.34, 2, 2);
  }
  ctx.globalAlpha = 1;

  // --- Landmark: la caldera se acerca con progress (escala y centro
  // continuos, deriva de cámara acotada: nunca salta ni cambia de zona).
  const p = s.progress, horizon = H * 0.78;
  const cx = W * (0.70 - 0.18 * p) + Math.sin(s.camX * 0.00035) * W * 0.03;
  const sc = 0.5 + 0.85 * p;
  const baseW = W * 0.62 * sc, peakY = horizon - H * 0.52 * sc;
  const crx = baseW * 0.16, cry = Math.max(3, crx * 0.2);
  // Penacho de ceniza sobre el cráter (más alto con jefe).
  ctx.fillStyle = ASH; ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const cyc = mod(hash(i * 31 + 5) + tt * 0.0011 * (1 + s.bossHeat * 0.7), 1);
    const px = cx + Math.sin(cyc * 5 + i) * crx * 0.5 + cyc * W * 0.03;
    const py = peakY - cyc * H * (0.2 + 0.13 * s.bossHeat) * sc;
    const r = crx * (0.24 + cyc * 0.55);
    ctx.moveTo(px + r, py); ctx.arc(px, py, r, 0, 6.2832);
  }
  ctx.globalAlpha = 0.10; ctx.fill(); ctx.globalAlpha = 1;
  // Cono en silueta con la boca hundida.
  ctx.fillStyle = BASALT; ctx.globalAlpha = 0.94;
  ctx.beginPath();
  ctx.moveTo(cx - baseW / 2, horizon + 4);
  ctx.quadraticCurveTo(cx - crx * 1.7, peakY + H * 0.05 * sc, cx - crx, peakY);
  ctx.quadraticCurveTo(cx, peakY + cry * 1.7, cx + crx, peakY);
  ctx.quadraticCurveTo(cx + crx * 1.7, peakY + H * 0.05 * sc, cx + baseW / 2, horizon + 4);
  ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  // Lago de lava del cráter: respira, arde más con sellos y con jefe.
  ctx.fillStyle = LAVA;
  ctx.globalAlpha = clamp(0.55 + 0.16 * s.breath + s.seals * 0.05 + s.bossHeat * 0.25, 0, 1);
  ctx.beginPath(); ctx.ellipse(cx, peakY + cry * 0.55, crx * 0.92, cry * 0.8, 0, 0, 6.2832); ctx.fill();
  ctx.globalAlpha = 1;
  // Borde del cráter: 6 segmentos, se encienden con los sellos.
  ctx.strokeStyle = LAVA_HOT; ctx.lineWidth = 2; ctx.beginPath();
  for (let i = 0; i < s.seals; i++)
    ctx.ellipse(cx, peakY + cry * 0.4, crx, cry, 0, i * 1.0472 + 0.12, (i + 1) * 1.0472 - 0.12);
  if (s.seals) ctx.stroke();
  // Riachuelo de lava por la falda, hasta el río.
  ctx.strokeStyle = LAVA; ctx.lineWidth = 2.5 + s.breath * 0.7 + s.bossHeat * 2.2;
  ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.moveTo(cx - crx * 0.5, peakY + cry);
  for (let i = 1; i <= 4; i++) {
    const f = i / 4;
    ctx.lineTo(cx - crx * 0.5 - f * baseW * 0.3 + Math.sin(f * 7 + tt * 0.01) * 6,
      peakY + cry + f * (H * 0.85 - peakY));
  }
  ctx.stroke(); ctx.globalAlpha = 1;

  ridge(ctx, s, 0.12, H * 0.80, H * 0.15, 0.5, 40);
  ridge(ctx, s, 0.30, H * 0.90, H * 0.13, 0.78, 90);

  // --- Térmicas: columnas tenues con ceniza subiendo. Si el jugador
  // está dentro, la columna se aviva y la ceniza acelera.
  const thermals = [];
  for (let i = 0; i < 3; i++) {
    const sx = mod(i * 950 + 420 - s.camX * 0.85, W + 360) - 180;
    const near = s.player ? gauss((sx - s.player.sx) / 150) : 0;
    thermals.push({ sx, near });
  }
  ctx.fillStyle = LAVA; ctx.beginPath();
  for (const th of thermals) {
    ctx.moveTo(th.sx - 46, H * 0.94); ctx.lineTo(th.sx, H * 0.30); ctx.lineTo(th.sx + 46, H * 0.94);
    ctx.closePath();
  }
  ctx.globalAlpha = 0.045 + Math.max(...thermals.map(t => t.near)) * 0.05;
  ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = ASH; ctx.beginPath();
  thermals.forEach((th, ci) => {
    for (let i = 0; i < 4; i++) {
      const h = hash(ci * 101 + i * 37 + 9);
      const cyc = mod(h + tt * 0.0016 * (1 + th.near * 1.6), 1);
      const x = th.sx + Math.sin(cyc * 9 + h * 6.28) * (12 + cyc * 38) + (h - 0.5) * 46 * (0.4 + cyc);
      const y = H * 0.94 - cyc * H * 0.62, r = 1.3 + h * 2.1;
      ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 6.2832);
    }
  });
  ctx.globalAlpha = 0.5; ctx.fill(); ctx.globalAlpha = 1;
  // Una ascua viva por térmica.
  ctx.fillStyle = LAVA_HOT;
  thermals.forEach((th, ci) => {
    const cyc = mod(hash(ci * 57 + 4) + tt * 0.0022 * (1 + th.near * 1.6), 1);
    ctx.globalAlpha = 0.85 * (1 - cyc * 0.6);
    ctx.fillRect(th.sx + Math.sin(cyc * 11 + ci) * 26 - 1.5, H * 0.94 - cyc * H * 0.62, 3, 3);
  });
  ctx.globalAlpha = 1;

  // --- Ríos de lava continuos. El principal respira, se abomba bajo el
  // jugador y pulsa con el jefe; el fino corre por detrás.
  const riverY = x => H * 0.865 + Math.sin((x + s.camX * 0.45) * 0.0035 + 1.7) * H * 0.018;
  const speed = s.player ? clamp(Math.abs(s.player.vx) / 8, 0, 1) : 0;
  const thick = x => H * 0.026 * (1 + 0.32 * s.breath + 0.3 * s.bossHeat)
    + (s.player ? gauss((x - s.player.sx) / 150) * H * 0.02 * (1 + speed) : 0);
  const n = 11;
  ctx.strokeStyle = LAVA; ctx.lineWidth = 3; ctx.globalAlpha = 0.5;
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const x = i * W / 10;
    const y = H * 0.805 + Math.sin((x + s.camX * 0.32) * 0.004 + 4) * H * 0.013;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.stroke(); ctx.globalAlpha = 1;
  const lavaGrad = ctx.createLinearGradient(0, H * 0.82, 0, H * 0.92); // gradiente 2 de 2
  lavaGrad.addColorStop(0, '#ff7a2a'); lavaGrad.addColorStop(0.5, LAVA_DEEP); lavaGrad.addColorStop(1, '#7a1e08');
  ctx.fillStyle = lavaGrad; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const x = i * W / n; i ? ctx.lineTo(x, riverY(x) - thick(x)) : ctx.moveTo(x, riverY(x) - thick(x)); }
  for (let i = n; i >= 0; i--) { const x = i * W / n; ctx.lineTo(x, riverY(x) + thick(x)); }
  ctx.closePath(); ctx.fill();
  // Núcleo caliente del río.
  ctx.strokeStyle = LAVA_HOT; ctx.lineWidth = 2 + Math.max(0, s.breath) * 1.6 + s.bossHeat * 2;
  ctx.globalAlpha = 0.8; ctx.beginPath();
  for (let i = 0; i <= n; i++) { const x = i * W / n; i ? ctx.lineTo(x, riverY(x)) : ctx.moveTo(x, riverY(x)); }
  ctx.stroke(); ctx.globalAlpha = 1;
  // Placas de costra ancladas al mundo, derivando con el parallax del río.
  ctx.fillStyle = CRUST; ctx.beginPath();
  const seg = 210, start = Math.floor(s.camX * 0.45 / seg);
  for (let k = 0; k < 5; k++) {
    const idx = start + k, h = hash(idx * 3 + 11);
    const x = idx * seg - s.camX * 0.45 + h * 70, y = riverY(x), w = 44 + h * 54, d = thick(x) * 0.62;
    ctx.moveTo(x - w / 2, y - d * 0.4); ctx.lineTo(x - w * 0.1, y - d);
    ctx.lineTo(x + w / 2, y - d * 0.2); ctx.lineTo(x + w * 0.16, y + d * 0.7); ctx.closePath();
  }
  ctx.globalAlpha = 0.92; ctx.fill(); ctx.globalAlpha = 1;

  // --- Reacción a enemigos y jefe: grietas de ascua bajo cada uno.
  const fissures = s.enemies.map(e => ({ ...e, r: 26 }));
  if (s.bossPos) fissures.push({ ...s.bossPos, r: 72 });
  if (fissures.length) {
    ctx.fillStyle = LAVA; ctx.beginPath();
    for (const f of fissures) {
      const y = clamp(f.sy + 30, H * 0.55, H * 0.95);
      ctx.moveTo(f.sx + f.r, y); ctx.ellipse(f.sx, y, f.r, f.r * 0.2, 0, 0, 6.2832);
    }
    ctx.globalAlpha = 0.16 + 0.08 * Math.max(0, Math.sin(tt * 0.06)) + s.bossHeat * 0.1;
    ctx.fill(); ctx.globalAlpha = 1;
    ctx.strokeStyle = LAVA_HOT; ctx.lineWidth = 1.6; ctx.beginPath();
    for (const f of fissures) {
      const y = clamp(f.sy + 30, H * 0.55, H * 0.95);
      ctx.moveTo(f.sx - f.r * 0.8, y); ctx.lineTo(f.sx, y - 4); ctx.lineTo(f.sx + f.r * 0.8, y + 2);
    }
    ctx.globalAlpha = 0.65; ctx.stroke(); ctx.globalAlpha = 1;
  }

  // --- Reacción al jugador: resplandor en el suelo y ceniza en órbita.
  if (s.player) {
    ctx.fillStyle = LAVA; ctx.globalAlpha = 0.13 + speed * 0.1;
    ctx.beginPath();
    ctx.ellipse(s.player.sx, clamp(s.player.sy + 34, H * 0.5, H * 0.97), 44 + speed * 22, 9, 0, 0, 6.2832);
    ctx.fill(); ctx.globalAlpha = 1;
    ctx.fillStyle = LAVA_HOT;
    for (let i = 0; i < 4; i++) {
      const a = tt * 0.045 * (1 + speed) + i * 1.5708;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(s.player.sx + Math.cos(a) * 30 - 1.5, s.player.sy - 8 + Math.sin(a) * 13, 3, 3);
    }
    ctx.globalAlpha = 1;
  }

  // --- Fauna: murciélagos ascua. Silueta basalto, panza de brasa;
  // se apartan del jugador y suben y baten más rápido con jefe.
  const bats = [];
  ctx.fillStyle = BASALT;
  for (let i = 0; i < 5; i++) {
    const h = hash(i * 71 + 21), dir = i % 2 ? -1 : 1;
    let x = mod(h * (W + 240) + dir * tt * (0.9 + h * 0.7), W + 240) - 120;
    let y = H * (0.16 + h * 0.26) + Math.sin(tt * 0.03 + h * 9) * 14 - s.bossHeat * H * 0.05;
    if (s.player) {
      const g = gauss((x - s.player.sx) / 190);
      x += Math.sign(x - s.player.sx || 1) * g * 46; y -= g * 38;
    }
    const span = 13 + h * 8, flap = Math.sin(tt * (0.34 + s.bossHeat * 0.16) + h * 20);
    bats.push({ x, y });
    ctx.globalAlpha = 0.92; ctx.beginPath();
    ctx.moveTo(x - span, y - 4 - flap * 8);
    ctx.quadraticCurveTo(x - span * 0.4, y + 3, x, y - 2);
    ctx.quadraticCurveTo(x + span * 0.4, y + 3, x + span, y - 4 - flap * 8);
    ctx.quadraticCurveTo(x, y + 7, x - span, y - 4 - flap * 8);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = LAVA_HOT;
  for (const b of bats) { ctx.globalAlpha = 0.9; ctx.fillRect(b.x - 1.5, b.y + 1, 3, 3); }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// Primer plano: bordes de roca basalto que enmarcan sin tapar el centro,
// con grietas de ascua y ceniza cercana. Parallax más rápido que el fondo.
export function drawSalaForeground(ctx, v) {
  const s = view(v), { W, H, tt } = s;
  ctx.save();
  const rock = (side) => { // side: -1 izquierda, 1 derecha
    const baseX = side < 0 ? -6 : W + 6, n = 6;
    ctx.moveTo(baseX, H + 4);
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const x = baseX - side * (W * 0.30 * (1 - f) * (1 - f) + 8);
      const y = H + 4 - f * H * 0.34 - noise(300 + side * 17 + (f * 320 + s.camX * 1.15) / 130) * H * 0.05 * (1 - f);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(baseX, H * 0.58); ctx.closePath();
  };
  ctx.fillStyle = BASALT; ctx.beginPath(); rock(-1); rock(1); ctx.fill();
  // Dientes de roca en las esquinas superiores.
  ctx.beginPath();
  for (const side of [-1, 1]) {
    const bx = side < 0 ? -4 : W + 4;
    ctx.moveTo(bx, -4);
    ctx.lineTo(bx - side * W * 0.16, -4);
    ctx.lineTo(bx - side * W * 0.07, H * (0.10 + noise(500 + side * 9 + s.camX * 0.001) * 0.05));
    ctx.lineTo(bx - side * W * 0.025, H * 0.05);
    ctx.closePath();
  }
  ctx.fill();
  // Grietas de ascua en la roca cercana (respiran con el río).
  ctx.strokeStyle = LAVA; ctx.lineWidth = 2;
  ctx.globalAlpha = 0.5 + 0.25 * Math.max(0, s.breath) + s.bossHeat * 0.2;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1, h = hash(i * 43 + 8);
    const x = side < 0 ? W * (0.03 + h * 0.1) : W * (0.97 - h * 0.1);
    const y = H * (0.86 + h * 0.1);
    ctx.moveTo(x, y); ctx.lineTo(x - side * (16 + h * 22), y + 12 + h * 16);
  }
  ctx.stroke(); ctx.globalAlpha = 1;
  // Ceniza cercana, grande y tenue, a la deriva.
  ctx.fillStyle = ASH;
  for (let i = 0; i < 4; i++) {
    const h = hash(i * 61 + 14);
    const x = mod(h * (W + 160) - tt * (0.5 + h * 0.5) - s.camX * 0.2, W + 160) - 80;
    ctx.globalAlpha = 0.14 + h * 0.12;
    ctx.fillRect(x, H * (0.55 + h * 0.4) + Math.sin(tt * 0.02 + h * 8) * 10, 4, 4);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}
