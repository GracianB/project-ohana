// SALA NÁCAR · «Catedral de la Marea» — capa viva sobre el seabed funcional.
// Sin imports, sin estado, determinista (hash entero). Contrato:
//   drawSala(ctx, v) + drawSalaForeground(ctx, v)
//   v = { cam, W, H, t, reduced, player, progress, seals, enemies, boss }
//   cam: {x,y} o número. t: segundos (si el motor da frames: t/60).
//   player/enemies: {x,y} en mundo o en pantalla (se detecta por rango).
//   progress: 0..1 (si falta, cam.x/9500). seals: 0..5 o array.
//   boss: bool u objeto {intensity:0..1}.
// Reglas: NO pinta cielo opaco completo (el seabed se conserva), parallax
// continuo sin switch de zona, reacciona a player/enemies, fauna propia,
// reduced congela el tiempo, ≤2 gradientes y ≤300 ops entre ambas
// funciones (contando cada método ctx), sin sombras difuminadas.

export const SALA = Object.freeze({
  hero: 'nacar',
  nombre: 'Catedral de la Marea',
  landmark: 'catedral-perla',
});

const TAU = Math.PI * 2;
const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, u) => a + (b - a) * u;
const wrap = (x, m) => ((x % m) + m) % m;
const hash = (i, salt) => {
  let h = Math.imul(i + 1, 2654435761) ^ Math.imul(salt + 1, 40503);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function norm(v) {
  const o = v || {};
  const W = o.W > 0 ? o.W : 960;
  const H = o.H > 0 ? o.H : 540;
  const camX = typeof o.cam === 'number' ? o.cam : (o.cam && o.cam.x) || 0;
  const camY = (o.cam && typeof o.cam === 'object' && o.cam.y) || 0;
  const progress = clamp(
    typeof o.progress === 'number' ? o.progress : camX / 9500, 0, 1);
  const seals = Array.isArray(o.seals) ? o.seals.length
    : (typeof o.seals === 'number' ? o.seals : 0);
  const bossF = !o.boss ? 0
    : typeof o.boss === 'object' ? clamp(o.boss.intensity ?? 1, 0, 1) : 1;
  const toScreen = (p) => {
    if (!p || typeof p.x !== 'number') return null;
    const y = typeof p.y === 'number' ? p.y : H / 2;
    return {
      x: p.x >= camX - 200 && p.x <= camX + W + 200 ? p.x - camX : p.x,
      y: y >= camY - 200 && y <= camY + H + 200 ? y - camY : y,
    };
  };
  const enemies = (Array.isArray(o.enemies) ? o.enemies : [])
    .map(toScreen).filter(Boolean)
    .filter((e) => e.x > -220 && e.x < W + 220 && e.y > -220 && e.y < H + 220)
    .slice(0, 12);
  return {
    W, H, camX, camY, progress, seals, bossF, enemies,
    player: toScreen(o.player),
    tt: o.reduced ? 0 : (typeof o.t === 'number' ? o.t : 0),
    reduced: !!o.reduced,
  };
}

function flee(x, y, p, radius, strength) {
  if (!p) return [x, y, 0];
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy);
  if (d >= radius || d === 0) return [x, y, 0];
  const u = 1 - d / radius, push = u * u * strength;
  return [x + (dx / d) * push, y + (dy / d) * push, u];
}
function nearestFoe(s, x, y) {
  let foe = null, d = 1e9;
  for (const e of s.enemies) {
    const dd = Math.hypot(x - e.x, y - e.y);
    if (dd < d) { d = dd; foe = e; }
  }
  return [foe, d];
}

// Catedral-perla: escala/alfa/posición continuas en progress (se acerca);
// las 5 ventanas se encienden con seals; la perla lleva 5 perlas en órbita.
function drawCathedral(ctx, s) {
  const { W, H, progress: p, tt } = s;
  const u = Math.min(W, H) / 540;
  const cx = W * lerp(0.88, 0.66, p) - clamp(s.camX * 0.02, 0, 56);
  const base = H * lerp(0.94, 0.98, p);
  const sc = lerp(0.52, 1.42, p) * u;
  const alpha = lerp(0.16, 0.62, p);
  const w = 150 * sc, h = 300 * sc, top = base - h;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#0a3550';
  ctx.beginPath();
  for (const [ox, ow, oh] of [[-0.78, 0.52, 0.62], [0.78, 0.52, 0.62], [0, 1, 1]]) {
    const ax = cx + ox * w, aw = ow * w, atop = base - oh * h;
    ctx.moveTo(ax - aw / 2, base);
    ctx.quadraticCurveTo(ax - aw / 2, atop + oh * h * 0.12, ax, atop - 26 * sc);
    ctx.quadraticCurveTo(ax + aw / 2, atop + oh * h * 0.12, ax + aw / 2, base);
    ctx.closePath();
  }
  ctx.fill();
  const roseY = top + h * 0.3, roseR = 26 * sc;
  ctx.globalAlpha = alpha * (0.35 + 0.65 * clamp(s.seals / 5, 0, 1));
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(cx, roseY, roseR, 0, TAU); ctx.fill();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#0a3550'; ctx.lineWidth = Math.max(1.5, 3 * sc);
  ctx.beginPath();
  ctx.moveTo(cx - roseR, roseY); ctx.lineTo(cx + roseR, roseY);
  ctx.moveTo(cx, roseY - roseR); ctx.lineTo(cx, roseY + roseR);
  ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const lit = clamp(s.seals - i, 0, 1);
    const wx = cx + (i - 2) * w * 0.34, wy = base - h * 0.34;
    const ww = 13 * sc, wh = 52 * sc;
    ctx.globalAlpha = alpha * (0.18 + 0.82 * lit);
    ctx.fillStyle = lit > 0.5 ? '#ffe08a' : '#9fd8d2';
    ctx.beginPath();
    ctx.moveTo(wx - ww / 2, wy + wh / 2);
    ctx.quadraticCurveTo(wx, wy - wh * 0.72, wx + ww / 2, wy + wh / 2);
    ctx.closePath(); ctx.fill();
  }
  const pearlY = top - 66 * sc + Math.sin(tt * 0.6) * 4 * sc;
  const pearlR = (17 + 15 * p) * u * (1 + Math.sin(tt * 0.9) * 0.05);
  const g = ctx.createRadialGradient(cx, pearlY, 1, cx, pearlY, pearlR * 2.6);
  g.addColorStop(0, 'rgba(255,244,214,0.95)');
  g.addColorStop(0.35, s.bossF > 0.5 ? 'rgba(255,158,198,0.55)' : 'rgba(159,240,220,0.5)');
  g.addColorStop(1, 'rgba(159,240,220,0)');
  ctx.globalAlpha = lerp(0.5, 1, p);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, pearlY, pearlR * 2.6, 0, TAU); ctx.fill();
  ctx.fillStyle = '#eefaf4';
  ctx.beginPath(); ctx.arc(cx, pearlY, pearlR, 0, TAU); ctx.fill();
  ctx.fillStyle = '#bdf6e8';
  for (let i = 0; i < 5; i++) {
    const a = tt * 0.45 + (i / 5) * TAU;
    const ox = cx + Math.cos(a) * pearlR * 2.1, oy = pearlY + Math.sin(a) * pearlR * 0.85;
    ctx.fillRect(ox - 3 * u, oy - 3 * u, 6 * u, 6 * u);
  }
  ctx.globalAlpha = 1;
}

// Rayos de superficie: 4 haces en 1 path con 1 gradiente, parallax 0,18,
// balanceo de marea; banda de superficie translúcida (nunca cielo opaco).
function drawRays(ctx, s) {
  const { W, H, tt, progress: p } = s;
  const n = 4, period = (W + 320) / n;
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.88);
  const strength = lerp(0.13, 0.24, p) + s.bossF * 0.05;
  g.addColorStop(0, `rgba(190,255,232,${strength.toFixed(3)})`);
  g.addColorStop(1, 'rgba(190,255,232,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const sway = Math.sin(tt * 0.22 + i * 1.93) * 26;
    const x = wrap(i * period - s.camX * 0.18 + sway, W + 320) - 160;
    const topW = 30 + hash(i, 3) * 48, botW = topW * 2.6;
    const lean = 60 + Math.sin(tt * 0.16 + i) * 18;
    ctx.moveTo(x - topW / 2, -4);
    ctx.lineTo(x + topW / 2, -4);
    ctx.lineTo(x + lean + botW / 2, H * 0.88);
    ctx.lineTo(x + lean - botW / 2, H * 0.88);
    ctx.closePath();
  }
  ctx.fill();
  ctx.fillStyle = 'rgba(150,240,220,0.16)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 0; i <= 4; i++) {
    ctx.lineTo((i / 4) * W,
      H * 0.045 + Math.sin(tt * 0.7 + i * 1.4 - s.camX * 0.004) * H * 0.012);
  }
  ctx.lineTo(W, 0); ctx.closePath(); ctx.fill();
}

// Kelp lejano (parallax 0,3): cintas de trazo grueso, 1 stroke.
function drawFarKelp(ctx, s) {
  const { W, H, tt } = s;
  ctx.strokeStyle = 'rgba(8,52,74,0.34)';
  ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath();
  const n = 4, period = (W + 240) / n;
  for (let i = 0; i < n; i++) {
    const x = wrap(i * period - s.camX * 0.3, W + 240) - 120;
    const h = H * (0.3 + hash(i, 21) * 0.34);
    ctx.moveTo(x, H + 8);
    ctx.quadraticCurveTo(x - 12, H - h * 0.55, x + Math.sin(tt * 0.5 + i * 2.1) * 14, H - h);
  }
  ctx.stroke();
}

// Medusas (parallax 0,38): pulsan, se apartan del jugador y se contraen
// si un enemigo se acerca — la sala avisa del peligro sin UI.
function drawJellies(ctx, s) {
  const { W, H, tt } = s;
  const n = 3, period = (W + 420) / n;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    let x = wrap(i * period + hash(i, 31) * 140 - s.camX * 0.38, W + 420) - 210;
    let y = H * (0.24 + hash(i, 32) * 0.4) + Math.sin(tt * 0.55 + i * 2.4) * 16;
    const [fx, fy, near] = flee(x, y, s.player, 190, 52);
    x = fx; y = fy;
    const danger = clamp(1 - nearestFoe(s, x, y)[1] / 230, 0, 1);
    const pulse = 1 + Math.sin(tt * 1.7 + i * 1.8) * 0.13;
    const r = (28 + hash(i, 33) * 18) * pulse * (1 - danger * 0.3) * (1 + near * 0.12);
    const col = i % 2 ? '255,183,216' : '159,240,220';
    ctx.fillStyle = `rgba(${col},${(0.34 - danger * 0.14).toFixed(3)})`;
    ctx.beginPath(); ctx.arc(x, y, r, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,244,214,0.8)';
    ctx.fillRect(x - r * 0.18, y - r * 0.52, r * 0.36, r * 0.36);
    ctx.strokeStyle = `rgba(${col},0.5)`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    const curl = 1 - danger * 0.55;
    for (let k = -1; k <= 1; k += 2) {
      const tx = x + k * r * 0.5;
      const wave = Math.sin(tt * 2.1 + i * 2 + k * 1.7) * 7 * curl;
      ctx.moveTo(tx, y + r * 0.1);
      ctx.quadraticCurveTo(tx + wave, y + r * 0.95 * curl, tx - wave, y + r * 1.7 * curl);
    }
    ctx.stroke();
  }
}

// Caballitos de coral (parallax 0,68): agarrados a su rama, se inclinan
// alejándose del jugador y se agachan si un enemigo ronda.
function drawSeahorses(ctx, s) {
  const { W, H, tt } = s;
  const n = 3, period = (W + 460) / n;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = wrap(i * period + 150 + hash(i, 41) * 130 - s.camX * 0.68, W + 460) - 230;
    const baseY = H * (0.87 + hash(i, 42) * 0.07);
    const danger = clamp(1 - nearestFoe(s, x, baseY - 70)[1] / 210, 0, 1);
    const [px, , near] = flee(x, baseY - 70, s.player, 180, 1);
    const lean = clamp((px - x) * 0.35, -16, 16) + Math.sin(tt * 0.8 + i * 2.7) * 3;
    const y = baseY - 62 + danger * 20;
    const flip = hash(i, 43) > 0.5 ? 1 : -1;
    ctx.strokeStyle = '#b97e35';                    // rama + cola enroscada
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(x, H + 6);
    ctx.quadraticCurveTo(x - 8, baseY - 28, x + lean * 0.4, y + 18);
    ctx.moveTo(x + lean, y + 16);
    ctx.quadraticCurveTo(x + lean - flip * 20, y + 36, x + lean + flip * 2, y + 34);
    ctx.stroke();
    ctx.fillStyle = '#f2b04a';                      // panza + cabeza + aleta
    ctx.beginPath();
    ctx.ellipse(x + lean, y, 13, 21, flip * 0.16, 0, TAU);
    ctx.moveTo(x + lean - flip * 2, y - 14);
    ctx.lineTo(x + lean + flip * 9, y - 30);
    ctx.lineTo(x + lean + flip * 31, y - 21);
    ctx.closePath();
    const vib = Math.sin(tt * 9 + i * 3) * (2 + near * 4);
    ctx.moveTo(x + lean - flip * 10, y - 10);
    ctx.lineTo(x + lean - flip * (27 + vib), y - 17);
    ctx.lineTo(x + lean - flip * 21, y + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff8a5c';                      // coroneta
    ctx.fillRect(x + lean + flip * 2 - 4, y - 38, 8, 7);
    ctx.fillStyle = '#162944';                      // ojo
    ctx.fillRect(x + lean + flip * 8 - 2, y - 25, 4, 4);
  }
}

// Plancton que reacciona: dos capas (0,55/0,85); remolino y encendido
// alrededor del jugador, apagado y huida cerca de enemigos. Puntos =
// fillRect (1 op), agrupados por brillo solo en el color.
function drawPlankton(ctx, s) {
  const { W, H, tt } = s;
  const layers = [
    { n: 16, par: 0.55, salt: 51, r: 3 },
    { n: 12, par: 0.85, salt: 61, r: 4.4 },
  ];
  const styles = ['rgba(170,230,220,0.32)', 'rgba(205,255,240,0.62)', 'rgba(255,240,190,0.95)'];
  const dots = [[], [], []];
  for (const L of layers) {
    for (let i = 0; i < L.n; i++) {
      let x = wrap(hash(i, L.salt) * (W + 160) - s.camX * L.par
        + Math.sin(tt * 0.4 + i * 1.71) * 12, W + 160) - 80;
      let y = wrap(hash(i, L.salt + 1) * (H + 120) - s.camY * L.par * 0.6
        + Math.cos(tt * 0.33 + i * 2.13) * 9, H + 120) - 60;
      let glow = 0;
      if (s.player) {
        const dx = x - s.player.x, dy = y - s.player.y;
        const d = Math.hypot(dx, dy);
        if (d < 210 && d > 0.01) {
          const u = 1 - d / 210, push = u * u * 58, swirl = u * 34;
          x += (dx / d) * push + (-dy / d) * swirl;
          y += (dy / d) * push + (dx / d) * swirl;
          glow = u;
        }
      }
      const [foe, foeD] = nearestFoe(s, x, y);
      const danger = clamp(1 - foeD / 170, 0, 1);
      if (danger > 0 && foe) {
        const [ex, ey] = flee(x, y, foe, 170, 30);
        x = ex; y = ey; glow *= 1 - danger;
      }
      const twinkle = 0.5 + 0.5 * Math.sin(tt * 1.9 + i * 2.399);
      const b = glow > 0.42 ? 2 : (glow > 0.12 || twinkle > 0.72 ? 1 : 0);
      dots[b].push([x, y, L.r * (1 + glow * 0.9)]);
    }
  }
  for (let b = 0; b < 3; b++) {
    ctx.fillStyle = styles[b];
    for (const [x, y, r] of dots[b]) ctx.fillRect(x - r / 2, y - r / 2, r, r);
  }
  if (s.player) {                                   // estela-perla del jugador
    ctx.fillStyle = 'rgba(189,246,232,0.85)';
    for (let i = 0; i < 5; i++) {
      const a = tt * 1.15 + (i / 5) * TAU;
      const rr = 40 + Math.sin(tt * 2 + i * 1.9) * 7;
      ctx.fillRect(s.player.x + Math.cos(a) * rr - 2,
        s.player.y + Math.sin(a) * rr * 0.72 - 2, 4, 4);
    }
  }
}

// Burbujas de respiradero + cáusticas a media agua (1 stroke cada una).
function drawBubbles(ctx, s) {
  const { W, H, tt } = s;
  ctx.strokeStyle = 'rgba(220,255,248,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const x = wrap(W * (0.2 + (i % 3) * 0.27) + hash(i, 71) * 90 - s.camX * 0.5, W + 160) - 80
      + Math.sin(tt * 1.3 + i * 2.2) * 5;
    const rise = s.reduced ? hash(i, 72)
      : wrap(hash(i, 72) + tt * (0.03 + hash(i, 73) * 0.035), 1);
    const y = H * (1.02 - rise * 1.05), r = 2.5 + hash(i, 74) * 4.5;
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(170,240,225,0.16)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 2; i++) {
    const x = wrap(hash(i, 81) * (W + 240) - s.camX * 0.45 + tt * 6, W + 240) - 120;
    ctx.ellipse(x, H * (0.58 + hash(i, 82) * 0.32), 36 + hash(i, 83) * 30, 7, 0, 0, TAU);
  }
  ctx.stroke();
}

export function drawSala(ctx, v) {
  const s = norm(v);
  ctx.save();
  drawCathedral(ctx, s);
  drawRays(ctx, s);
  drawFarKelp(ctx, s);
  drawJellies(ctx, s);
  drawSeahorses(ctx, s);
  drawPlankton(ctx, s);
  drawBubbles(ctx, s);
  ctx.restore();
}

// Foreground: algas en los bordes con alfa (cintas de trazo grueso) +
// hojas que cruzan (parallax 1,3) + bokeh. El borde tras el jugador se
// atenúa: nunca lo tapa.
export function drawSalaForeground(ctx, v) {
  const s = norm(v);
  const { W, H, tt } = s;
  ctx.save();
  ctx.lineCap = 'round';
  const edgeFade = (edgeX) => (!s.player ? 1
    : lerp(0.3, 1, clamp(Math.abs(s.player.x - edgeX) / 190, 0, 1)));
  for (const side of [0, 1]) {
    const baseX = side ? W : 0, dir = side ? -1 : 1;
    ctx.globalAlpha = 0.26 * edgeFade(baseX);
    ctx.strokeStyle = '#06283c';
    ctx.lineWidth = 15;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {                   // kelp de esquina inferior
      const bx = baseX + dir * (8 + i * 18);
      const h = H * (0.34 + hash(i + side * 9, 91) * 0.4);
      const sway = Math.sin(tt * 0.65 + i * 1.8 + side * 2.4) * 20
        + Math.sin(s.camX * 0.004 + i) * 8;
      ctx.moveTo(bx, H + 8);
      ctx.quadraticCurveTo(bx + dir * 14, H - h * 0.55, bx + dir * (26 + sway), H - h);
    }
    for (let i = 0; i < 2; i++) {                   // hojas de esquina superior
      const bx = baseX + dir * (12 + i * 24);
      const h = H * (0.16 + hash(i + side * 7, 93) * 0.14);
      const sway = Math.sin(tt * 0.55 + i * 2.2 + side) * 14;
      ctx.moveTo(bx, -8);
      ctx.quadraticCurveTo(bx + dir * 12, h * 0.55, bx + dir * (18 + sway), h);
    }
    ctx.stroke();
  }
  ctx.globalAlpha = 0.13;                           // hojas que cruzan delante
  ctx.strokeStyle = '#052233';
  ctx.lineWidth = 30;
  ctx.beginPath();
  const n = 3, period = (W + 560) / n;
  for (let i = 0; i < n; i++) {
    const x = wrap(i * period + hash(i, 95) * 170 - s.camX * 1.3, W + 560) - 280;
    const h = H * (0.55 + hash(i, 96) * 0.4);
    ctx.moveTo(x, H + 10);
    ctx.quadraticCurveTo(x - 26, H - h * 0.5, x + Math.sin(tt * 0.5 + i * 2.6) * 26, H - h);
  }
  ctx.stroke();
  ctx.globalAlpha = 0.1;                            // bokeh de plancton
  ctx.fillStyle = '#c8fff0';
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const x = wrap(hash(i, 97) * (W + 200) - s.camX * 1.15, W + 200) - 100;
    const y = H * (0.14 + hash(i, 98) * 0.72) + Math.sin(tt * 0.4 + i * 2) * 8;
    const r = 9 + hash(i, 99) * 15;
    ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, TAU);
  }
  ctx.fill();
  ctx.restore();
}
