// Mercado Centella — sala de Frita (Project Ohana). Sin imports, determinista.
// Contrato: drawSala(ctx, v) + drawSalaForeground(ctx, v)
// v = { cam, W, H, t, reduced, player, progress, seals, enemies, boss }
// cam: número (x mundo) u {x,y}. player/enemies/boss: coords de pantalla o de
// mundo (si caen fuera del viewport se les resta cam). progress: 0..1 (o 0..100).
// Todo continuo: sin switch de zona; el mercado despierta con progress.
// Presupuesto: ≤350 llamadas a métodos ctx (fondo+foreground, peor caso), ≤2 gradientes.

export const SALA = {
  hero: 'frita',
  nombre: 'Mercado Centella',
  landmark: 'Globo salero del Mercado Centella',
};

const TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
const hash = (i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mix = (c1, c2, k, a = 1) =>
  `rgba(${Math.round(lerp(c1[0], c2[0], k))},${Math.round(lerp(c1[1], c2[1], k))},${Math.round(lerp(c1[2], c2[2], k))},${a})`;

const NAVY_D = [16, 28, 63], NAVY = [31, 58, 138], NAVY_L = [44, 74, 166];
const GOLD = [255, 210, 58], GOLD_D = [247, 192, 74], KETCHUP = [216, 35, 28];
const CREAM = [255, 240, 205], DULL = [52, 58, 92], SALT = [245, 248, 255];
const SPARK = [127, 232, 255]; // chispa: solo acentos de sal/velocidad

function norm(v) {
  const W = v.W || 960, H = v.H || 540;
  const camX = typeof v.cam === 'number' ? v.cam : (v.cam?.x || 0);
  let p = v.progress;
  if (p == null && v.seals != null) p = (Array.isArray(v.seals) ? v.seals.length : v.seals) / 12;
  if (p == null) p = 0;
  if (p > 1) p /= 100;
  return {
    W, H, camX,
    t: v.reduced ? 0 : (v.t || 0),          // reduced congela el reloj de la sala
    reduced: !!v.reduced,
    p: clamp(p, 0, 1),
    player: v.player || null,
    enemies: Array.isArray(v.enemies) ? v.enemies : [],
    boss: v.boss && v.boss !== false ? v.boss : null,
  };
}
// a pantalla: acepta coords de pantalla o de mundo
function sx(o, s) {
  if (!o) return null;
  let x = o.sx ?? o.screenX ?? o.x ?? 0;
  if (x > s.W + 60 || x < -60) x -= s.camX;
  return x;
}
const sy = (o, s) => (o ? (o.sy ?? o.screenY ?? o.y ?? s.H * 0.72) : s.H * 0.72);
const rect = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
const wrap = (cam, f, spacing) => -(((cam * f) % spacing) + spacing) % spacing;
// dibuja polígonos agrupados por color: [[color, [x,y,x,y,...]], ...]
function polys(ctx, list) {
  const groups = new Map();
  for (const [col, pts] of list) {
    if (!groups.has(col)) groups.set(col, []);
    groups.get(col).push(pts);
  }
  for (const [col, ps] of groups) {
    ctx.fillStyle = col; ctx.beginPath();
    for (const pts of ps) {
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
    }
    ctx.fill();
  }
}

export function drawSala(ctx, v = {}) {
  const s = norm(v), { W, H, t, p } = s;
  const horizon = H * 0.78;
  const vx = s.player?.vx || 0;
  const speed = Math.abs(vx) <= 2 ? Math.abs(vx) * 320 : Math.abs(vx); // vx normalizada o px/s
  const bossK = s.boss ? 1 : 0;
  ctx.save();

  // ── cielo: gradiente 1/2, amanece continuo con progress ──
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mix([10, 18, 48], NAVY, p * 0.8));
  sky.addColorStop(0.62, mix(NAVY_D, [122, 74, 110], p));
  sky.addColorStop(1, mix([38, 34, 74], [255, 166, 88], p));
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // estrellas que se apagan al despertar + resplandor del amanecer
  ctx.fillStyle = mix(SALT, SALT, 0, (1 - p) * 0.65);
  for (let i = 0; i < 4; i++) {
    const x = ((hash(i + 3) * W * 1.2 + wrap(s.camX, 0.04, W)) % W + W) % W;
    ctx.fillRect(x, hash(i + 40) * H * 0.34, 2, 2);
  }
  ctx.fillStyle = mix(GOLD, GOLD, 0, 0.12 + 0.5 * p); ctx.beginPath();
  ctx.arc(W * (0.16 + 0.1 * p), horizon - H * (0.05 + 0.16 * p), H * (0.05 + 0.035 * p), 0, TAU);
  ctx.fill();

  // ── skyline lejano (parallax 0.12): tejados y ventanas que se encienden ──
  const bw = W / 5.5, boff = wrap(s.camX, 0.12, bw), bFirst = Math.floor(s.camX * 0.12 / bw);
  ctx.fillStyle = mix(NAVY_D, NAVY, p * 0.5, 0.92);
  const wins = [];
  for (let i = -1; i < 6; i++) {
    const idx = bFirst + i, bh = H * (0.16 + 0.17 * hash(idx + 90));
    ctx.fillRect(boff + i * bw, horizon - bh, bw - 6, bh);
    const lit = smooth((p - hash(idx + 5) * 0.85) / 0.2);
    if (lit > 0.05) wins.push([boff + i * bw + bw * (0.25 + 0.35 * hash(idx + 8)),
      horizon - bh + 14 + 26 * hash(idx + 11), lit]);
  }
  for (const [x, y, lit] of wins) rect(ctx, x, y, 8, 10, mix(GOLD, GOLD, 0, 0.2 + 0.7 * lit));

  // ── LANDMARK: globo salero que se acerca continuo con progress ──
  {
    const near = smooth(p);                                   // 0 lejos → 1 encima
    const gx = lerp(W * 0.82, W * 0.66, near) + wrap(s.camX, 0.07, W * 0.5) * 0.3;
    const gy = lerp(H * 0.30, H * 0.20, near) + Math.sin(t * 0.7) * 5;
    const r = lerp(H * 0.045, H * 0.115, near);               // crece: se acerca
    const a = 0.55 + 0.45 * near;
    ctx.fillStyle = mix(KETCHUP, KETCHUP, 0, a); ctx.beginPath();
    ctx.arc(gx, gy, r, 0, TAU); ctx.fill();
    polys(ctx, [
      [mix(GOLD, GOLD, 0, a), [gx - r * 0.38, gy - r * 0.93, gx + r * 0.38, gy - r * 0.93,
        gx + r * 0.3, gy + r * 0.95, gx - r * 0.3, gy + r * 0.95]],          // franja
      [mix(GOLD, GOLD, 0, 0.95), [gx, gy - r, gx + r * 0.62,
        gy - r * 1.14 + Math.sin(t * 6 + speed * 0.01) * r * 0.12, gx, gy - r * 1.28]], // banderín
    ]);
    ctx.strokeStyle = mix(CREAM, CREAM, 0, 0.8); ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(gx - r * 0.55, gy + r * 0.85); ctx.lineTo(gx - r * 0.28, gy + r * 1.45);
    ctx.moveTo(gx + r * 0.55, gy + r * 0.85); ctx.lineTo(gx + r * 0.28, gy + r * 1.45);
    ctx.stroke();
    rect(ctx, gx - r * 0.34, gy + r * 1.45, r * 0.68, r * 0.5, mix([120, 74, 40], [150, 96, 52], near));
    rect(ctx, gx - r * 0.2, gy + r * 1.34, r * 0.4, r * 0.14, mix(SALT, SALT, 0, 0.95)); // sal en la cesta
  }

  // ── puestos lejanos (0.35) y medios (0.6): toldos despiertan con progress ──
  const stalls = (f, spacing, base, wdt, hgt, vivid, seed, detail) => {
    const off = wrap(s.camX, f, spacing), first = Math.floor(s.camX * f / spacing);
    const cols = [KETCHUP, GOLD_D, NAVY_L];
    const awnings = [];
    for (let i = -1, x = off - spacing; x < W; i++, x = off + i * spacing) {
      const idx = first + i, h = hash(idx + seed);
      const wake = smooth(p * 1.25 - h * 0.25);               // cada puesto, su ritmo
      rect(ctx, x + 6, base - hgt, wdt - 12, hgt, mix(DULL, [86, 58, 66], wake * vivid));
      const drop = lerp(2, hgt * 0.3, wake), spread = lerp(0, 10, wake); // toldo se despliega
      awnings.push([mix(DULL, cols[Math.abs(idx) % 3], smooth(p) * vivid),
        [x - spread, base - hgt + drop, x + wdt * 0.14, base - hgt - hgt * 0.22,
         x + wdt * 0.86, base - hgt - hgt * 0.22, x + wdt + spread, base - hgt + drop]]);
      // género en el mostrador: sal, dorado, kétchup
      for (let j = 0; j < (detail ? 2 : 1); j++)
        rect(ctx, x + wdt * (0.24 + 0.3 * j), base - hgt * 0.3 - 8, 10, 8,
          mix(DULL, [SALT, GOLD][j], wake * vivid, 0.35 + 0.65 * wake));
      if (detail) {
        rect(ctx, x + 2, base - hgt * 0.3, wdt - 4, 5, mix(DULL, CREAM, wake)); // mostrador
        const sign = 0.25 + 0.75 * wake * (bossK ? 0.75 + 0.25 * Math.sin(t * 9) : 1);
        rect(ctx, x + wdt * 0.34, base - hgt - hgt * 0.2, wdt * 0.32, 7,
          mix(DULL, bossK ? KETCHUP : GOLD, wake, sign));    // neón: dorado → kétchup con jefe
      }
    }
    polys(ctx, awnings);
  };
  stalls(0.35, W * 0.27, horizon, W * 0.19, H * 0.17, 0.65, 200, false);
  stalls(0.6, W * 0.38, horizon + H * 0.045, W * 0.27, H * 0.24, 1, 400, true);

  // ── farolillos: se encienden uno a uno, continuo (umbral por hash) ──
  {
    const bulbs = [[], [], []];                               // 3 niveles de encendido
    for (let row = 0; row < 2; row++) {
      const y0 = H * (0.16 + row * 0.13), sag = H * 0.055, n = 4;
      ctx.strokeStyle = mix(NAVY_D, NAVY_D, 0, 0.75); ctx.lineWidth = 1.5; ctx.beginPath();
      ctx.moveTo(-10, y0); ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W + 10, y0); ctx.stroke();
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n;
        const x = k * W + wrap(s.camX, 0.45 + row * 0.2, W / n) * 0.35;
        const y = y0 + sag * 4 * k * (1 - k) + 7 +
          Math.sin(t * 1.6 + i * 1.7 + row) * (1 + speed * 0.004); // se mecen con tu velocidad
        const lit = smooth((p - hash(i * 13 + row * 71 + 9) * 0.82) / 0.18);
        bulbs[lit < 0.33 ? 0 : lit < 0.75 ? 1 : 2].push([x, y, 3.6 + 4.6 * lit]);
      }
    }
    [0.4, 0.75, 1].forEach((a, lvl) => {
      if (!bulbs[lvl].length) return;
      ctx.fillStyle = mix(DULL, GOLD, lvl / 2, a); ctx.beginPath();
      for (const [x, y, r] of bulbs[lvl]) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU); }
      ctx.fill();
    });
  }

  // ── guirnalda de familia: 12 bombillas SIEMPRE encendidas (canon, no progreso) ──
  {
    const y0 = H * 0.055, sag = H * 0.045;
    ctx.strokeStyle = mix(CREAM, CREAM, 0, 0.5); ctx.lineWidth = 1.2; ctx.beginPath();
    ctx.moveTo(W * 0.2, y0); ctx.quadraticCurveTo(W / 2, y0 + sag * 2, W * 0.8, y0); ctx.stroke();
    ctx.fillStyle = mix(GOLD, GOLD, 0, 0.95);
    for (let i = 0; i < 12; i++) {
      const k = (i + 0.5) / 12;
      ctx.fillRect(lerp(W * 0.2, W * 0.8, k) - 3, y0 + sag * 4 * k * (1 - k) + 2, 6, 7);
    }
  }

  // ── suelo del mercado (0.85): adoquín y sal derramada ──
  rect(ctx, 0, horizon + H * 0.045, W, H - horizon, mix([26, 24, 58], [74, 48, 62], p));
  {
    const spacing = W / 7, off = wrap(s.camX, 0.85, spacing), first = Math.floor(s.camX * 0.85 / spacing);
    ctx.fillStyle = mix(NAVY_L, GOLD_D, p * 0.5, 0.3);
    for (let i = -1, x = off - spacing; x < W; i++, x = off + i * spacing) {
      const idx = first + i;
      ctx.fillRect(x + 10, horizon + H * (0.09 + 0.1 * hash(idx + 7)), spacing * 0.55, 4);
      if (hash(idx + 31) > 0.66)
        rect(ctx, x + spacing * 0.4, horizon + H * 0.062, 18, 6, mix(SALT, SALT, 0, 0.5));
      ctx.fillStyle = mix(NAVY_L, GOLD_D, p * 0.5, 0.3);
    }
  }

  // ── géiseres de vapor de freidora (0.85): pulsan; jefe y cercanía los avivan ──
  const px = sx(s.player, s);
  for (let g = 0; g < 2; g++) {
    const spacing = W * 0.72;
    const gx = wrap(s.camX, 0.85, spacing) + g * spacing + spacing * 0.42;
    if (gx < -90 || gx > W + 90) continue;
    const nearP = px == null ? 0 : clamp(1 - Math.abs(px - gx) / 260, 0, 1);
    const power = clamp(0.55 + 0.3 * Math.sin(t * 2.1 + g * 2.4) + 0.45 * bossK + 0.35 * nearP, 0.25, 1.35);
    const gy = horizon + H * 0.06, top = gy - H * 0.34 * power;
    rect(ctx, gx - 30, gy - 12, 60, 16, mix(NAVY, NAVY_L, p));       // cuba freidora
    rect(ctx, gx - 30, gy - 16, 60, 5, mix(GOLD_D, GOLD, clamp(power, 0, 1))); // aceite al punto
    ctx.fillStyle = mix(SALT, SALT, 0, 0.15 + 0.11 * clamp(power, 0, 1)); ctx.beginPath();
    for (let i = 0; i < 4; i++) {                                     // vapor en batch
      const k = i / 3, yy = lerp(gy - 18, top, k);
      const xx = gx + Math.sin(t * 2.6 + i * 1.9 + g * 3) * (4 + 13 * k) + vx * 0.008 * k;
      const r = lerp(9, 26, k) * (0.7 + 0.3 * power);
      ctx.moveTo(xx + r, yy); ctx.arc(xx, yy, r, 0, TAU);
    }
    ctx.fill();
    ctx.strokeStyle = mix(SPARK, GOLD, p, 0.8); ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 2; i++) {                                     // cristales de sal
      const yy = lerp(gy - 24, top + 16, hash(g * 17 + i + (Math.floor(t * 2) % 3)));
      const xx = gx + (hash(i + g * 9) - 0.5) * 44;
      ctx.moveTo(xx - 4, yy); ctx.lineTo(xx + 4, yy - 3);
    }
    ctx.stroke();
  }

  // ── fauna: gaviota ladrona de sal (ciclo 14 s, picado a media travesía) ──
  {
    const cyc = (((t % 14) + 14) % 14) / 14;
    const gx = lerp(-70, W + 70, cyc);
    const gy = H * 0.24 + Math.sin(cyc * Math.PI) * H * 0.3 + Math.sin(t * 3.1) * 4;
    const flap = Math.sin(t * 11) * 11, carry = smooth((cyc - 0.42) / 0.12);
    ctx.strokeStyle = mix(SALT, SALT, 0, 0.95); ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();                                          // alas
    ctx.moveTo(gx - 24, gy - 4 - flap); ctx.quadraticCurveTo(gx - 8, gy - 9, gx, gy);
    ctx.quadraticCurveTo(gx + 10, gy - 9, gx + 26, gy - 6 + flap);
    ctx.stroke();
    ctx.fillStyle = mix(SALT, SALT, 0, 0.97); ctx.beginPath(); // cuerpo + cabeza
    ctx.moveTo(gx + 10.5, gy + 2); ctx.arc(gx + 3, gy + 2, 7.5, 0, TAU);
    ctx.moveTo(gx + 16.6, gy - 2); ctx.arc(gx + 12, gy - 2, 4.6, 0, TAU);
    ctx.fill();
    polys(ctx, [[mix(GOLD_D, GOLD_D, 0, 1),
      [gx + 16, gy - 3, gx + 26, gy - 1, gx + 16, gy + 1]]]); // pico
    if (carry > 0.02) {                                       // salero robado + sal cayendo
      rect(ctx, gx + 8, gy + 7, 9, 13 * carry, mix(SPARK, SALT, 0.4, 0.95));
      rect(ctx, gx + 8, gy + 5, 9, 4, mix(KETCHUP, KETCHUP, 0, 0.95));
      ctx.fillStyle = mix(SALT, SALT, 0, 0.8 * carry);
      for (let i = 0; i < 1; i++)
        ctx.fillRect(gx + 10 + i * 4, gy + 24 + ((t * 46 + i * 17) % 30), 2, 2);
    }
  }

  // ── reacción a enemigos: telegrafía de sal (forma, no solo color), máx 4 ──
  {
    const marks = [];
    for (const e of s.enemies) {
      if (marks.length >= 4 || (e && e.hp != null && e.hp <= 0)) continue;
      const ex = sx(e, s), ey = sy(e, s);
      if (ex < -40 || ex > W + 40) continue;
      const bob = Math.sin(t * 5 + marks.length * 2.1) * 3;
      marks.push([mix(KETCHUP, GOLD, 0.25, 0.9),
        [ex, ey - 52 + bob, ex + 8, ey - 38 + bob, ex - 8, ey - 38 + bob]]);
    }
    if (marks.length) polys(ctx, marks);
  }

  // ── jefe: corona-comanda del Rey Crujiente sobre el mercado ──
  if (s.boss) {
    const bx = clamp(sx(s.boss, s) ?? W / 2, 60, W - 60);
    const by = Math.min(sy(s.boss, s), H * 0.6) - 96 + Math.sin(t * 2.2) * 4;
    const hpK = s.boss.hp != null && s.boss.maxHp ? clamp(s.boss.hp / s.boss.maxHp, 0, 1) : 1;
    polys(ctx, [[mix(GOLD, KETCHUP, 1 - hpK, 0.92),           // corona
      [bx - 26, by + 14, bx - 26, by - 8, bx - 12, by + 4, bx, by - 16,
       bx + 12, by + 4, bx + 26, by - 8, bx + 26, by + 14]]]);
    rect(ctx, bx - 30, by + 20, 60, 5, mix(CREAM, CREAM, 0, 0.85));      // comanda
    rect(ctx, bx - 30, by + 20, 60 * hpK, 5, mix(KETCHUP, KETCHUP, 0, 0.95));
  }

  // ── velocidad de Frita: estelas de sal según player.vx ──
  if (s.player && speed > 55 && px != null) {
    const dir = vx >= 0 ? 1 : -1, py = sy(s.player, s);
    const n = Math.round(clamp(speed / 130, 1, 5));
    const len = clamp(speed * 0.2, 18, 118);
    ctx.strokeStyle = mix(GOLD, SPARK, clamp(speed / 700, 0, 1),
      0.28 + 0.5 * clamp(speed / 650, 0, 1));
    ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const yy = py - 26 + i * 9 + hash(i + 77) * 5;
      const ll = len * (0.55 + 0.45 * hash(i + 5));
      ctx.moveTo(px - dir * 14, yy);
      ctx.lineTo(px - dir * (14 + ll), yy + (s.player.vy || 0) * 0.012);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSalaForeground(ctx, v = {}) {
  const s = norm(v), { W, H, t, p } = s;
  const vx = s.player?.vx || 0;
  const speed = Math.abs(vx) <= 2 ? Math.abs(vx) * 320 : Math.abs(vx);
  const lean = clamp(vx * (Math.abs(vx) <= 2 ? 14 : 0.045), -26, 26); // banderines sienten la velocidad
  const f = s.reduced ? 1 : 1.35;                                     // parallax cercano
  ctx.save();

  // gradiente 2/2: viñeta de bordes (centro libre para jugar)
  const vg = ctx.createLinearGradient(0, 0, W, 0);
  vg.addColorStop(0, mix(NAVY_D, NAVY_D, 0, 0.5));
  vg.addColorStop(0.16, mix(NAVY_D, NAVY_D, 0, 0));
  vg.addColorStop(0.84, mix(NAVY_D, NAVY_D, 0, 0));
  vg.addColorStop(1, mix(NAVY_D, NAVY_D, 0, 0.5));
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  // banderines en ambos bordes (nunca sobre el centro), ondean con t + vx
  const cols = [KETCHUP, GOLD, NAVY_L, CREAM];
  const pennants = [], lanterns = [];
  for (const side of [0, 1]) {
    const x0 = side ? W - 6 : 6, dir = side ? -1 : 1;
    const sway = wrap(s.camX, f, 150) * 0.12;
    ctx.strokeStyle = mix(NAVY_D, NAVY_D, 0, 0.9); ctx.lineWidth = 2.4; ctx.beginPath();
    ctx.moveTo(x0, -6);
    ctx.quadraticCurveTo(x0 + dir * (34 + sway), H * 0.3, x0 + dir * 12, H * 0.58);
    ctx.stroke();
    for (let i = 0; i < 4; i++) {
      const k = i / 3, y = lerp(H * 0.03, H * 0.5, k);
      const x = x0 + dir * (30 * Math.sin(k * Math.PI * 0.72) + sway * k);
      const wave = Math.sin(t * 5.2 + i * 1.35 + side * 2) * (3 + speed * 0.012);
      const wdt = 30 - k * 7, hgt = 20 - k * 4;
      pennants.push([mix(DULL, cols[(i + side) % 4], 0.3 + 0.7 * p, 0.94),
        [x, y, x + dir * wdt + lean * 0.5, y + hgt * 0.45 + wave, x + lean * 0.18, y + hgt]]);
    }
    lanterns.push([x0 + dir * 26, H * 0.13 + Math.sin(t * 1.8 + side * 3) * 3]);
    rect(ctx, side ? W - 54 : 0, H - 44, 54, 44, mix(NAVY_D, NAVY_D, 0, 0.88)); // cajas silueta
    rect(ctx, side ? W - 40 : 8, H - 66, 34, 24, mix(NAVY_D, [40, 34, 80], p * 0.5, 0.88));
  }
  polys(ctx, pennants);
  ctx.fillStyle = mix(DULL, GOLD, p, 0.95); ctx.beginPath();   // faroles de esquina
  for (const [x, y] of lanterns) { ctx.moveTo(x + 7, y); ctx.arc(x, y, 7, 0, TAU); }
  ctx.fill();
  ctx.restore();
}
