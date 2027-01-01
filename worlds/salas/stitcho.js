// Archipiélago del Caos — fondo continuo procedural de Stitcho.
// Autónomo y determinista, sin sombras difuminadas. Todo deriva de cam.x,
// progress y t (congelado si reduced): nunca hay switch por zona.
// Presupuesto: paths agrupados por capa => fondo+foreground ≤350 ops.
export const SALA = { hero: 'stitcho', nombre: 'Archipiélago del Caos', landmark: 'Astillero de la Puntada Madre' };

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const mod = (v, n) => ((v % n) + n) % n;
const hash = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const mix = (a, b, k) => `rgb(${a.map((c, i) => Math.round(c + (b[i] - c) * k)).join(',')})`;
const SKY0 = [16, 22, 58], SKY1 = [64, 38, 92], SKY2 = [255, 143, 179], SKY3 = [255, 209, 102];
const SEA0 = [10, 42, 74], SEA1 = [23, 92, 110], MAG = '#ff2e9a';

function ctx(v) {
  const W = v.W || 1280, H = v.H || 720, p = clamp(v.progress || 0, 0, 1);
  const cam = v.cam || { x: 0, y: 0 };
  const pl = v.player || { x: 0, y: 0, vx: 0, vy: 0 };
  const enemies = (v.enemies || []).slice(0, 3);
  const speed = Math.hypot(pl.vx || 0, pl.vy || 0);
  const tension = clamp(speed / 9 + enemies.length * 0.09 + (v.boss ? 0.45 : 0), 0, 1);
  return {
    W, H, p, cam, pl, enemies, boss: !!v.boss, tension,
    t: v.reduced ? 0 : (v.t || 0),
    seals: Array.isArray(v.seals) ? v.seals.length : (v.seals || 0),
    px: pl.x - cam.x, py: pl.y - (cam.y || 0),
  };
}

// Capa de islas en UN path (siluetas) + UN path (puntadas X). Devuelve cimas.
function islandLayer(c, s, par, spacing, baseY, w0, h0, fill, stitch, perIsland, seed) {
  const peaks = [], list = [];
  const n = Math.ceil(s.W / spacing) + 1;
  for (let i = 0; i < n; i++) {
    const idx = Math.floor((s.cam.x * par) / spacing) + i;
    const x = i * spacing - mod(s.cam.x * par, spacing) + hash(idx + seed) * 70 - 60;
    const w = w0 + hash(idx + seed + 9) * 60, h = h0 + hash(idx + seed + 3) * 44;
    list.push([x, baseY, w, h]); peaks.push({ x, y: baseY - h * 0.92 });
  }
  c.fillStyle = fill; c.beginPath();
  for (const [x, y, w, h] of list) {
    c.moveTo(x - w, y); c.quadraticCurveTo(x - w * 0.4, y - h, x, y - h * 0.92);
    c.quadraticCurveTo(x + w * 0.45, y - h * 0.8, x + w, y); // fill cierra solo
  }
  c.fill();
  if (stitch) {
    c.strokeStyle = stitch; c.lineWidth = 2; c.beginPath();
    for (const [x, y, w, h] of list) for (let i = 0; i < perIsland; i++) {
      const k = perIsland === 1 ? 0 : (i - (perIsland - 1) / 2) * 0.42;
      const sx = x + k * w, sy = y - h * (0.78 - Math.abs(k) * 0.5), r = 4 + w * 0.02;
      c.moveTo(sx - r, sy - r); c.lineTo(sx + r, sy + r);
      c.moveTo(sx + r, sy - r); c.lineTo(sx - r, sy + r);
    }
    c.stroke();
  }
  return peaks;
}

// Botones agrupados: discos en un path, ojales en otro. list=[x,y,r]
function buttons(c, list, fill, hole) {
  if (!list.length) return;
  c.fillStyle = fill; c.beginPath();
  for (const [x, y, r] of list) c.arc(x, y, r, 0, 6.2832);
  c.fill();
  c.fillStyle = hole; c.beginPath();
  for (const [x, y, r] of list) {
    const d = r * 0.38, hr = Math.max(1.2, r * 0.13);
    c.arc(x - d, y - d, hr, 0, 6.2832); c.arc(x + d, y + d, hr, 0, 6.2832);
    if (r >= 12) { c.arc(x + d, y - d, hr, 0, 6.2832); c.arc(x - d, y + d, hr, 0, 6.2832); }
  }
  c.fill();
}

// Hilos agrupados: list=[ax,ay,bx,by,sag]
function threads(c, list, color, width) {
  if (!list.length) return;
  c.strokeStyle = color; c.lineWidth = width; c.beginPath();
  for (const [ax, ay, bx, by, sag] of list) {
    c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + sag, bx, by);
  }
  c.stroke();
}

export function drawSala(c, v) {
  const s = ctx(v), { W, H, p, t } = s, horizon = H * 0.72;
  c.save();
  // Cielo y mar: únicos 2 gradientes; paleta lerp continuo por progress.
  let g = c.createLinearGradient(0, 0, 0, horizon);
  g.addColorStop(0, mix(SKY0, SKY1, p)); g.addColorStop(1, mix(SKY1, p < 0.6 ? SKY2 : SKY3, p));
  c.fillStyle = g; c.fillRect(0, 0, W, horizon);
  g = c.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, mix(SEA0, SEA1, p)); g.addColorStop(1, mix([6, 24, 48], [16, 70, 92], p));
  c.fillStyle = g; c.fillRect(0, horizon, W, H - horizon);

  // Constelación (parallax 0.08): se cose segmento a segmento con progress.
  const stars = [];
  for (let i = 0; i < 8; i++) stars.push([
    mod(i * 210 + hash(i) * 60 - s.cam.x * 0.08, W + 80) - 40,
    H * (0.08 + hash(i + 40) * 0.3) + Math.sin(t * 0.001 + i) * 2]);
  const sewn = p * 7;
  c.strokeStyle = MAG; c.lineWidth = 1.6; c.beginPath();
  for (let i = 0; i < 7 && i < sewn; i++) {
    const f = clamp(sewn - i, 0, 1), [ax, ay] = stars[i], [bx, by] = stars[i + 1];
    if (Math.abs(bx - ax) > W / 2) continue;
    c.moveTo(ax, ay); c.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f);
  }
  c.stroke();
  c.fillStyle = mix([180, 200, 255], [255, 240, 190], p); c.beginPath();
  for (const [sx, sy] of stars) c.arc(sx, sy, 2.6, 0, 6.2832);
  c.fill();

  // Botones-luna (0.15) colgando de hilos magenta.
  const moons = [], moonThreads = [];
  for (let i = 0; i < 3; i++) {
    const mx = mod(i * W * 0.46 + 140 - s.cam.x * 0.15, W + 240) - 120;
    const my = H * (0.13 + i * 0.07) + Math.sin(t * 0.0006 + i * 2) * 4, r = 26 - i * 6;
    moons.push([mx, my, r]); moonThreads.push([mx, my - r, mx + 14, my - 90, 10]);
  }
  threads(c, moonThreads, 'rgba(255,46,154,0.35)', 1.2);
  buttons(c, moons, mix([240, 230, 200], [255, 214, 150], p), 'rgba(40,30,70,0.55)');

  // Islas lejanas (0.28, silueta) y medias (0.52, 1 puntada).
  islandLayer(c, s, 0.28, W * 0.5, horizon + 6, 160, 58, mix([38, 44, 92], [96, 62, 110], p), null, 0, 0);
  islandLayer(c, s, 0.52, W * 0.55, horizon + 26, 180, 84, mix([26, 58, 84], [70, 72, 96], p),
    'rgba(255,46,154,0.65)', 1, 20);

  // Landmark: Astillero de la Puntada Madre — se acerca con progress
  // (crece, desciende, la grúa iza su botón); con jefe tiembla y luce halo X.
  const sc = 0.55 + p * 0.75, lx = W * (0.8 - p * 0.2) - mod(s.cam.x * 0.35, 24);
  const ly = horizon + 30 - p * 10 + (s.boss ? Math.sin(t * 0.03) * 2.5 : Math.sin(t * 0.0012) * 2);
  const u = sc * Math.min(W, 1280) / 1280 * 100;
  c.fillStyle = mix([30, 36, 70], [74, 44, 84], p); c.beginPath();
  c.moveTo(lx - 1.5 * u, ly); c.lineTo(lx + 1.5 * u, ly);
  c.lineTo(lx + 1.05 * u, ly + 0.62 * u); c.lineTo(lx - 1.05 * u, ly + 0.62 * u);
  c.fill();
  c.strokeStyle = MAG; c.lineWidth = 2.4; c.beginPath();
  const stitches = 2 + Math.round(p * 2);
  for (let i = 0; i < stitches; i++) {
    const sx = lx - 1.05 * u + i * (2.1 * u / 4), sy = ly + 0.4 * u, r = 0.09 * u;
    c.moveTo(sx - r, sy - r); c.lineTo(sx + r, sy + r);
    c.moveTo(sx + r, sy - r); c.lineTo(sx - r, sy + r);
  }
  c.stroke();
  buttons(c, Array.from({ length: Math.min(s.seals, 3) },
    (_, i) => [lx - 0.68 * u + i * 0.45 * u, ly + 0.55 * u, 0.1 * u]), '#ffd166', '#7a4a12');
  c.strokeStyle = mix([200, 210, 235], [255, 226, 170], p); c.lineWidth = 3; c.beginPath();
  c.moveTo(lx - 0.2 * u, ly); c.lineTo(lx - 0.2 * u, ly - 1.9 * u);      // mástil-aguja
  c.moveTo(lx + 0.85 * u, ly); c.lineTo(lx + 0.85 * u, ly - 1.5 * u);    // grúa
  c.lineTo(lx - 0.55 * u, ly - 1.5 * u); c.stroke();
  c.beginPath(); c.ellipse(lx - 0.2 * u, ly - 1.72 * u, 0.07 * u, 0.17 * u, 0, 0, 6.2832); c.stroke();
  const sway = Math.sin(t * 0.0016) * 6, hookY = ly - 1.5 * u + (0.75 - p * 0.45) * u + Math.sin(t * 0.0016) * 0.05 * u;
  threads(c, [[lx - 0.55 * u, ly - 1.5 * u, lx - 0.55 * u + sway, hookY, 2]], MAG, 1.8);
  buttons(c, [[lx - 0.55 * u + sway, hookY + 0.16 * u, 0.16 * u]], '#ff8fb3', '#5c1030');
  c.fillStyle = MAG; c.beginPath();
  const fw = Math.sin(t * (s.boss ? 0.02 : 0.006)) * 0.12 * u;
  c.moveTo(lx - 0.2 * u, ly - 1.9 * u); c.lineTo(lx + 0.45 * u, ly - 1.78 * u + fw);
  c.lineTo(lx - 0.2 * u, ly - 1.62 * u); c.fill();
  if (s.boss) {
    c.strokeStyle = 'rgba(255,46,90,0.75)'; c.lineWidth = 4; c.beginPath();
    const r = (0.5 + Math.sin(t * 0.008) * 0.06) * u;
    c.moveTo(lx - r, ly - 2.5 * u - r); c.lineTo(lx + r, ly - 2.5 * u + r);
    c.moveTo(lx + r, ly - 2.5 * u - r); c.lineTo(lx - r, ly - 2.5 * u + r); c.stroke();
  }

  // Islas cercanas (0.78) cosidas entre sí: hilo magenta que se tensa.
  const peaks = islandLayer(c, s, 0.78, W * 0.5, H * 0.88, 200, 104,
    mix([18, 46, 66], [52, 58, 82], p), MAG, 2, 31);
  const sag = 52 - s.tension * 40;
  const links = [];
  for (let i = 0; i + 1 < peaks.length; i++)
    links.push([peaks[i].x, peaks[i].y, peaks[i + 1].x, peaks[i + 1].y,
      sag + Math.sin(t * 0.02 + i * 1.7) * s.tension * 5]);
  threads(c, links, s.tension > 0.65 ? '#ff5cb8' : MAG, 2 + s.tension * 1.6);
  // El hilo busca al jugador desde la cima más cercana; un botón le sigue.
  if (s.px > -80 && s.px < W + 80 && s.py > -80 && s.py < H + 80) {
    let near = peaks[0];
    for (const pk of peaks) if (Math.abs(pk.x - s.px) < Math.abs(near.x - s.px)) near = pk;
    threads(c, [[near.x, near.y, s.px, s.py,
      34 - s.tension * 28 + Math.sin(t * 0.025) * s.tension * 4]], 'rgba(255,92,184,0.9)', 2.2);
    buttons(c, [[s.px, s.py - 26, 7]], '#ffd166', '#7a4a12');
  }
  // Enemigos colgando de hilos violeta con nudo X que late.
  const eThreads = [], knots = [];
  for (const e of s.enemies) {
    const ex = e.x - s.cam.x, ey = e.y - (s.cam.y || 0);
    if (ex < -60 || ex > W + 60) continue;
    eThreads.push([ex, ey - 120, ex, ey - 14, 6 + Math.sin(t * 0.01 + ex * 0.05) * 4]);
    knots.push([ex, ey - 14, 6 + Math.sin(t * 0.012 + ex * 0.03) * 1.6]);
  }
  threads(c, eThreads, 'rgba(196,155,255,0.7)', 1.6);
  if (knots.length) {
    c.strokeStyle = '#c49bff'; c.lineWidth = 2.4; c.beginPath();
    for (const [x, y, r] of knots) {
      c.moveTo(x - r, y - r); c.lineTo(x + r, y + r);
      c.moveTo(x + r, y - r); c.lineTo(x - r, y + r);
    }
    c.stroke();
  }

  // Fauna: gaviotas-botón (0.6) con estela de hilo, alas agrupadas.
  const gulls = [];
  for (let i = 0; i < 3; i++) gulls.push([
    mod(i * 520 + t * (0.045 + i * 0.008) - s.cam.x * 0.6, W + 160) - 80,
    H * (0.2 + hash(i + 60) * 0.22) + Math.sin(t * 0.002 + i * 2.4) * 12,
    Math.sin(t * 0.02 + i * 1.9) * 9]);
  c.strokeStyle = mix([220, 232, 255], [255, 240, 214], p); c.lineWidth = 2.6; c.beginPath();
  for (const [gx, gy, flap] of gulls) {
    c.moveTo(gx - 20, gy - flap); c.quadraticCurveTo(gx - 8, gy + 4, gx, gy);
    c.quadraticCurveTo(gx + 8, gy + 4, gx + 20, gy - flap);
  }
  c.stroke();
  threads(c, gulls.map(([gx, gy, flap]) => [gx - 20, gy - flap, gx - 44, gy + 10, 8]),
    'rgba(255,46,154,0.5)', 1.2);
  buttons(c, gulls.map(([gx, gy]) => [gx, gy + 3, 6.5]), '#f4f0e4', '#8a7a5c');

  // Mar cosido: puntadas-ola (0.92).
  c.strokeStyle = 'rgba(125,233,246,0.55)'; c.lineWidth = 2; c.beginPath();
  for (let i = 0; i < 4; i++) {
    const wx = i * 340 - mod(s.cam.x * 0.92 + t * 0.02, 340);
    const wy = H * (0.79 + (i % 3) * 0.07) + Math.sin(t * 0.003 + i) * 2;
    c.moveTo(wx, wy); c.lineTo(wx + 40, wy);
  }
  c.stroke();
  c.restore();
}

export function drawSalaForeground(c, v) {
  const s = ctx(v), { W, H, t } = s;
  c.save();
  // Cuerdas de borde a parallax 1.25; se mecen con vx del jugador / jefe.
  const sway = clamp((s.pl.vx || 0) * 1.6, -14, 14)
    + (s.boss ? Math.sin(t * 0.03) * 5 : Math.sin(t * 0.0014) * 3);
  const rope = 'rgba(8,20,38,0.78)', trim = 'rgba(255,46,154,0.8)';
  threads(c, [[-20, -6, W + 20, -6, 54 + sway]], rope, 7);
  threads(c, [[-20, 4, W + 20, 4, 54 + sway]], trim, 1.6);
  const hang = [], gold = [], rose = [];
  for (let i = 0; i < 3; i++) {
    const bx = i * 480 - mod(s.cam.x * 1.25, 480) + 60;
    const by = 16 + Math.sin(clamp(bx / W, 0, 1) * 3.1416) * 40 + sway * 0.4;
    hang.push([bx, by - 14, bx + sway * 0.5, by + 16, 2]);
    (i % 2 ? gold : rose).push([bx + sway * 0.5, by + 26, 10]);
  }
  threads(c, hang, rope, 2.4);
  buttons(c, gold, '#ffd166', 'rgba(30,16,40,0.7)');
  buttons(c, rose, '#ff8fb3', 'rgba(30,16,40,0.7)');
  // Cuerdas laterales asimétricas con nudos X.
  c.strokeStyle = rope; c.lineWidth = 6; c.beginPath();
  for (const side of [0, 1]) {
    const x = side ? W - 14 : 14;
    c.moveTo(x, -10);
    c.quadraticCurveTo(x + (side ? -1 : 1) * (16 + sway), H * 0.45, x, H + 10);
  }
  c.stroke();
  c.strokeStyle = trim; c.lineWidth = 2.4; c.beginPath();
  for (const side of [0, 1]) {
    const x = side ? W - 14 : 14;
    for (let i = 0; i < 2 - side; i++) {
      const ky = H * (0.26 + i * 0.42) + Math.sin(t * 0.002 + side * 2.1 + i) * 4, r = 7;
      c.moveTo(x - r, ky - r); c.lineTo(x + r, ky + r);
      c.moveTo(x + r, ky - r); c.lineTo(x - r, ky + r);
    }
  }
  c.stroke();
  // Ovillos en esquinas inferiores.
  c.strokeStyle = 'rgba(10,26,46,0.85)'; c.lineWidth = 5; c.beginPath();
  for (const side of [0, 1]) for (let i = 0; i < 2; i++)
    c.arc(side ? W + 26 : -26, H + 30, 46 + i * 22 + Math.sin(t * 0.0018 + i) * 2, 0, 6.2832);
  c.stroke();
  c.restore();
}
