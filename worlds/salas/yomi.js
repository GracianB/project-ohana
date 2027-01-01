// Senda de los Faroles — fondo continuo de Yomi (Project Ohana).
// Sin imports, sin estado global mutable, sin azar: todo deriva de v.
// Contrato: drawSala(ctx, v) + drawSalaForeground(ctx, v),
// v = { cam, W, H, t, reduced, player, progress, seals, enemies, boss }.
// cam/player/enemies admiten coords de mundo (x - cam) o de pantalla.
// La sala es UN solo recorrido continuo: nada de zonas ni cortes; el
// observatorio-farol se acerca con progress y la cadena de faroles se
// enciende con progress y al pasar el jugador.

export const SALA = Object.freeze({
  hero: 'yomi',
  nombre: 'Senda de los Faroles',
  landmark: 'Observatorio-Farol',
});

const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
// Hash determinista 0..1 por índice entero (misma entrada, misma salida).
const hash = (n) => {
  let x = (n | 0) * 2654435761;
  x = (x ^ (x >>> 13)) * 1274126177;
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
};
const num = (x, d = 0) => (Number.isFinite(x) ? x : d);

function view(v) {
  const W = Math.max(1, num(v && v.W, 1280));
  const H = Math.max(1, num(v && v.H, 720));
  const cam = num(v && v.cam && typeof v.cam === 'object' ? v.cam.x : v && v.cam, 0);
  const reduced = !!(v && v.reduced);
  const t = reduced ? 0 : num(v && v.t, 0); // reduced congela el tiempo
  let seals = 0;
  if (Array.isArray(v && v.seals)) seals = v.seals.filter(Boolean).length;
  else seals = num(v && v.seals, 0);
  const progress = clamp(
    v && Number.isFinite(v.progress) ? v.progress : seals / 4,
  );
  // Posición en pantalla: mundo si cae en vista, si no pantalla tal cual.
  const toScreen = (p, dy) => {
    if (!p || !Number.isFinite(p.x)) return null;
    const wx = p.x - cam;
    const x = wx > -160 && wx < W + 160 ? wx : p.x;
    const y = Number.isFinite(p.y) && p.y > -80 && p.y < H + 80 ? p.y : dy;
    return { x, y, worldX: cam + x, vx: num(p.vx, 0) };
  };
  const groundY = H * 0.86;
  const player = toScreen(v && v.player, groundY) || { x: W * 0.3, y: groundY, worldX: cam + W * 0.3, vx: 0 };
  const enemies = (Array.isArray(v && v.enemies) ? v.enemies : [])
    .map((e) => toScreen(e, groundY - H * 0.1))
    .filter((e) => e && e.x > -80 && e.x < W + 80)
    .slice(0, 3);
  const bossRaw = v && v.boss;
  const boss = bossRaw
    ? {
        hpFrac: clamp(
          Number.isFinite(bossRaw.hpFrac) ? bossRaw.hpFrac
            : Number.isFinite(bossRaw.hp) && Number.isFinite(bossRaw.maxHp) && bossRaw.maxHp > 0
              ? bossRaw.hp / bossRaw.maxHp
              : 1,
        ),
      }
    : null;
  return { W, H, cam, t, reduced, progress, seals: clamp(seals, 0, 4), player, enemies, boss, groundY };
}

// Deriva saturante: desplazamiento continuo con cam, sin saltos ni wrap.
const drift = (cam, amount) => -amount * (cam / (Math.abs(cam) + 4000)) * Math.sign(cam || 1);

export function drawSala(ctx, v) {
  const s = view(v);
  const { W, H, cam, t, progress, player, enemies, boss, groundY } = s;
  const u = H / 720; // unidad de escala vertical
  const bossK = boss ? 1 : 0;
  ctx.save();

  // --- Cielo: único gradiente (índigo -> ciruela -> horizonte ámbar).
  // Amanece con progress; el Custodio Apagado lo enfría.
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, boss ? '#070512' : '#0b0820');
  sky.addColorStop(0.55, progress > 0.5 ? '#3a2350' : '#241539');
  sky.addColorStop(1, boss ? '#2a1630' : progress > 0.5 ? '#7a3d3a' : '#4a2440');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // --- Estrellas (parallax 0,05): se apagan al amanecer.
  ctx.fillStyle = '#e9e2ff';
  for (let i = 0; i < 10; i++) {
    const sx = ((hash(i * 3 + 1) * (W + 240) - cam * 0.05) % (W + 240) + W + 240) % (W + 240) - 120;
    const sy = hash(i * 7 + 2) * H * 0.42;
    ctx.globalAlpha = (0.25 + 0.55 * hash(i + 40)) * (1 - 0.65 * progress)
      * (0.75 + 0.25 * Math.sin(t * 1.7 + i * 2.3));
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;

  // --- Luna-farol: creciente pálido que desciende un poco con progress.
  const moonX = W * 0.16 + drift(cam, 18);
  const moonY = H * (0.15 + 0.05 * progress);
  ctx.fillStyle = '#f4e3bb';
  ctx.globalAlpha = 0.9 - 0.35 * progress;
  ctx.beginPath(); ctx.arc(moonX, moonY, 17 * u, 0, TAU); ctx.fill();
  ctx.fillStyle = '#17102e';
  ctx.beginPath(); ctx.arc(moonX + 9 * u, moonY - 4 * u, 14 * u, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;

  // --- Lejos (parallax 0,18): cúpulas y torii en silueta, teselado continuo.
  ctx.fillStyle = '#1b1233';
  const farSp = Math.max(190, W / 5.5);
  const farOff = -(((cam * 0.18) % farSp) + farSp) % farSp;
  const farK0 = Math.floor((cam * 0.18) / farSp);
  ctx.beginPath();
  ctx.moveTo(-4, groundY);
  for (let i = 0; i < 7; i++) {
    const x = farOff + i * farSp;
    const hh = H * (0.16 + 0.13 * hash(farK0 + i * 11));
    ctx.lineTo(x, groundY - hh * 0.55);
    ctx.quadraticCurveTo(x + farSp * 0.5, groundY - hh, x + farSp, groundY - hh * 0.55);
  }
  ctx.lineTo(W + 4, groundY);
  ctx.closePath(); ctx.fill();
  // Cúpulas-observatorio lejanas con ventanita según la cadena avance.
  for (let i = 0; i < 4; i++) {
    const k = farK0 + i;
    const x = farOff + i * farSp + farSp * 0.5;
    const hh = H * (0.2 + 0.1 * hash(k * 13 + 5));
    const r = farSp * 0.16;
    ctx.fillStyle = '#221744';
    ctx.beginPath(); ctx.arc(x, groundY - hh, r, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - r, groundY - hh, r * 2, hh * 0.75);
    const litWin = clamp(progress * 6 - ((k % 6) + 6) % 6);
    if (litWin > 0.05) {
      ctx.fillStyle = '#ffb35c';
      ctx.globalAlpha = 0.25 + 0.65 * litWin;
      ctx.fillRect(x - 2, groundY - hh - r * 0.45, 4, 6 * u);
      ctx.globalAlpha = 1;
    }
  }

  // --- LANDMARK: Observatorio-Farol. Siempre visible; se acerca de forma
  // continua: crece y camina del horizonte derecho hacia el centro según
  // progress (y un pelín con cam, sin wrap). Su gran llama respira, se
  // aviva con los sellos y se apaga/flickera con el jefe.
  const lmS = (0.34 + 0.82 * progress) * u;
  const lmX = W * lerp(0.82, 0.64, progress) + drift(cam, 26);
  const lmBase = groundY + 4;
  const towerW = 120 * lmS;
  const towerH = 330 * lmS;
  const chamberY = lmBase - towerH;
  // Colina y torre.
  ctx.fillStyle = '#241640';
  ctx.beginPath(); ctx.ellipse(lmX, lmBase, towerW * 1.7, 34 * lmS, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#2e1c4e';
  ctx.beginPath();
  ctx.moveTo(lmX - towerW * 0.62, lmBase);
  ctx.lineTo(lmX - towerW * 0.4, chamberY + 46 * lmS);
  ctx.lineTo(lmX + towerW * 0.4, chamberY + 46 * lmS);
  ctx.lineTo(lmX + towerW * 0.62, lmBase);
  ctx.closePath(); ctx.fill();
  // Cúpulas laterales.
  for (const side of [-1, 1]) {
    const cx = lmX + side * towerW * 0.78;
    const cy = lmBase - towerH * 0.34;
    ctx.fillStyle = '#2a1a48';
    ctx.fillRect(cx - 26 * lmS, cy, 52 * lmS, towerH * 0.34);
    ctx.beginPath(); ctx.arc(cx, cy, 30 * lmS, Math.PI, 0); ctx.fill();
  }
  // Ventanas de la torre: se encienden en cadena con progress.
  for (let i = 0; i < 4; i++) {
    const wy = lmBase - towerH * (0.16 + i * 0.15);
    const litWin = clamp(progress * 5.5 - i);
    ctx.fillStyle = litWin > 0.05 ? '#ffcf91' : '#150d2b';
    ctx.globalAlpha = litWin > 0.05 ? 0.35 + 0.6 * litWin : 1;
    ctx.fillRect(lmX - 5 * lmS, wy, 10 * lmS, 15 * lmS);
  }
  ctx.globalAlpha = 1;
  // Cámara del gran farol + cúpula + aguja.
  const flameBase = 0.25 + 0.75 * progress;
  const flick = boss
    ? 0.55 + 0.3 * Math.sin(t * 11) * Math.sin(t * 4.7)
    : 0.92 + 0.08 * Math.sin(t * 3.1);
  const flameK = clamp(flameBase * flick * (boss ? 0.45 + 0.55 * boss.hpFrac : 1), 0.06, 1.15);
  ctx.fillStyle = '#3a2560';
  ctx.fillRect(lmX - towerW * 0.46, chamberY, towerW * 0.92, 52 * lmS);
  ctx.beginPath(); ctx.arc(lmX, chamberY, towerW * 0.52, Math.PI, 0); ctx.fill();
  ctx.fillRect(lmX - 2 * lmS, chamberY - towerW * 0.52 - 34 * lmS, 4 * lmS, 36 * lmS);
  // Halo y llama mayor (círculos planos translúcidos).
  ctx.fillStyle = '#ffb35c';
  ctx.globalAlpha = 0.15 * flameK;
  ctx.beginPath(); ctx.arc(lmX, chamberY + 26 * lmS, 72 * lmS * flameK, 0, TAU); ctx.fill();
  ctx.globalAlpha = 0.95;
  ctx.beginPath();
  ctx.ellipse(lmX, chamberY + 28 * lmS, 15 * lmS * flameK, 21 * lmS * flameK, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath();
  ctx.ellipse(lmX, chamberY + 32 * lmS, 7 * lmS * flameK, 11 * lmS * flameK, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Haz de luz hacia la senda: nace con progress, se estrecha con el jefe.
  const beamK = smooth((progress - 0.35) / 0.65) * (boss ? 0.4 : 1);
  if (beamK > 0.02) {
    ctx.fillStyle = '#ffcf91';
    ctx.globalAlpha = 0.07 * beamK * flameK;
    ctx.beginPath();
    ctx.moveTo(lmX, chamberY + 26 * lmS);
    ctx.lineTo(player.x - 90 * u, groundY);
    ctx.lineTo(player.x + 130 * u, groundY);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // Cuatro llamitas-sello en arco sobre la cúpula.
  for (const on of [false, true]) {
    ctx.fillStyle = on ? '#ffd279' : '#1c1236';
    ctx.globalAlpha = on ? 0.85 + 0.15 * Math.sin(t * 4) : 0.9;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      if ((s.seals > i) !== on) continue;
      const a = Math.PI * (0.18 + i * 0.21);
      ctx.arc(lmX + Math.cos(a) * towerW * 0.78,
        chamberY - Math.sin(a) * towerW * 0.72, (on ? 6 : 4.5) * lmS + 1.5, 0, TAU);
    }
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // --- Medio (parallax 0,45): pinos y torii menores en silueta.
  ctx.fillStyle = '#170f2e';
  const midSp = Math.max(150, W / 7);
  const midOff = -(((cam * 0.45) % midSp) + midSp) % midSp;
  const midK0 = Math.floor((cam * 0.45) / midSp);
  ctx.beginPath();
  for (let i = 0; i < 7; i++) {
    const k = midK0 + i;
    const x = midOff + i * midSp + midSp * (0.25 + 0.5 * hash(k * 17));
    const hh = H * (0.13 + 0.1 * hash(k * 19 + 3));
    ctx.moveTo(x - 16 * u, groundY);
    ctx.lineTo(x, groundY - hh);
    ctx.lineTo(x + 16 * u, groundY);
  }
  ctx.fill();

  // --- Niebla en capas (parallax 0,3 / 0,55 / 0,8 + deriva temporal).
  // Adelgaza al amanecer (progress) y espesa con el jefe.
  const fogLayers = [
    { f: 0.3, y: 0.62, a: 0.1, r: 0.34 },
    { f: 0.55, y: 0.74, a: 0.13, r: 0.42 },
    { f: 0.8, y: 0.85, a: 0.16, r: 0.5 },
  ];
  ctx.fillStyle = boss ? '#4a2c50' : '#8d7bb8';
  fogLayers.forEach((L, li) => {
    const sp = W / 3;
    const off = -((((cam * L.f + t * (6 + li * 5)) % sp) + sp) % sp);
    ctx.globalAlpha = L.a * (1 - 0.45 * progress) * (1 + 0.7 * bossK);
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      ctx.ellipse(off + i * sp, H * L.y + Math.sin(t * 0.4 + i + li * 2) * 4 * u,
        sp * L.r, H * 0.045, 0, 0, TAU);
    }
    ctx.fill();
  });
  ctx.globalAlpha = 1;

  // --- Suelo y senda de grava clara (parallax 0,9).
  ctx.fillStyle = '#1e1236';
  ctx.fillRect(0, groundY, W, H - groundY);
  ctx.fillStyle = '#3d2a55';
  ctx.fillRect(0, groundY + H * 0.045, W, H);
  ctx.fillStyle = '#5a4378';
  const stoneSp = Math.max(90, W / 10);
  const stoneOff = -(((cam * 0.9) % stoneSp) + stoneSp) % stoneSp;
  ctx.beginPath();
  for (let i = 0; i < 9; i++) {
    ctx.ellipse(stoneOff + i * stoneSp, groundY + H * (0.075 + 0.03 * hash(i * 23)),
      stoneSp * 0.3, 5 * u, 0, 0, TAU);
  }
  ctx.fill();

  // --- CADENA DE FAROLES de la senda (parallax 0,9).
  // Encendido = max(cadena de progress, paso del jugador): el frente de
  // luz avanza continuo con progress y cada farol prende al pasar Yomi
  // junto a él, quedando encendido detrás. Enemigos cercanos lo ahogan;
  // el jefe los hace temblar con el viento.
  const sp = Math.max(170, W / 7);
  const scroll = cam * 0.9;
  const k0 = Math.floor(scroll / sp);
  const off = -(scroll - k0 * sp);
  const chainFront = progress * 80; // recorrido ~80 faroles
  const anchors = [];
  for (let i = -1; i < 11; i++) {
    const k = k0 + i;
    const x = off + i * sp + sp * 0.5;
    if (x < -70 || x > W + 70) continue;
    const baseY = groundY + H * 0.02 + Math.sin(k * 1.3) * 3 * u;
    const postH = H * (0.15 + 0.035 * hash(k * 29 + 7));
    const topY = baseY - postH;
    const chain = smooth(chainFront - k + 1);
    const passed = smooth((player.worldX - k * 180) / 200 + 0.45);
    let lit = Math.max(chain, passed * 0.97);
    let nearEnemy = 0;
    for (const e of enemies) nearEnemy = Math.max(nearEnemy, clamp(1 - Math.abs(e.x - x) / 190));
    lit *= 1 - 0.55 * nearEnemy;
    const sway = boss ? Math.sin(t * 2.2 + k * 1.9) * 5 * u : Math.sin(t * 1.3 + k) * 1.2 * u;
    const flameX = x + sway * lit;
    const breathe = 0.9 + 0.14 * Math.sin(t * 6.5 + k * 2.1);
    // Poste de piedra y jaula.
    ctx.fillStyle = '#120b26';
    ctx.fillRect(x - 3 * u, topY + 12 * u, 6 * u, postH);
    ctx.fillRect(x - 13 * u, topY - 4 * u, 26 * u, 5 * u);
    if (lit > 0.03) {
      const r = (30 + 26 * lit) * u * breathe;
      ctx.fillStyle = '#ffb35c';
      ctx.globalAlpha = 0.14 * lit;
      ctx.beginPath(); ctx.arc(flameX, topY + 12 * u, r, 0, TAU); ctx.fill();
      ctx.globalAlpha = 0.35 + 0.6 * lit;
      ctx.beginPath();
      ctx.ellipse(flameX, topY + 13 * u, 6.5 * u * lit * breathe + 1,
        9 * u * lit * breathe + 1.5, sway * 0.02, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
      if (lit > 0.45) anchors.push({ x: flameX, y: topY + 12 * u });
    } else {
      ctx.fillStyle = '#241843';
      ctx.beginPath(); ctx.arc(x, topY + 13 * u, 5 * u, 0, TAU); ctx.fill();
    }
    // Ofuda colgante bajo la jaula (ondea más con el jefe).
    ctx.fillStyle = '#f2e4c4';
    ctx.globalAlpha = 0.75;
    ctx.fillRect(x + sway * 0.7 - 2.5 * u, topY + 24 * u, 5 * u, 13 * u);
    ctx.globalAlpha = 1;
  }

  // --- Charco de luz del jugador: la senda responde a dónde pisa Yomi.
  ctx.fillStyle = '#ffcf91';
  ctx.globalAlpha = 0.12 + 0.05 * Math.sin(t * 3.4);
  ctx.beginPath(); ctx.ellipse(player.x, groundY + H * 0.05, 74 * u, 13 * u, 0, 0, TAU); ctx.fill();
  ctx.globalAlpha = 1;

  // --- Enemigos: vaho frío ciruela que ahoga la luz (máx. 5 marcas).
  for (const e of enemies) {
    ctx.fillStyle = '#5b3a6e';
    ctx.globalAlpha = 0.28 + 0.1 * Math.sin(t * 5 + e.x * 0.05);
    ctx.beginPath(); ctx.ellipse(e.x, e.y - 18 * u, 30 * u, 20 * u, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#d9c8ff';
    ctx.fillRect(e.x - 9 * u, e.y - 24 * u, 4 * u, 4 * u);
    ctx.fillRect(e.x + 5 * u, e.y - 24 * u, 4 * u, 4 * u);
  }
  ctx.globalAlpha = 1;

  // --- POLILLAS fauna: orbitan la luz encendida más cercana (o al jugador
  // si la senda aún está apagada; con jefe, parte acude al gran farol).
  // Los enemigos las dispersan. Deterministas por índice y t.
  const scatter = clamp(enemies.length / 3);
  const mothAnchors = anchors.length ? anchors : [{ x: player.x, y: player.y - 34 * u }];
  for (let i = 0; i < 7; i++) {
    const toLandmark = boss && i % 2 === 0;
    const a = toLandmark
      ? { x: lmX, y: chamberY + 26 * lmS }
      : mothAnchors[i % mothAnchors.length];
    const dir = hash(i * 31) > 0.5 ? 1 : -1;
    const ang = hash(i * 37 + 4) * TAU + dir * t * (0.55 + 0.5 * hash(i * 41));
    const rad = (16 + 30 * hash(i * 43 + 9)) * u * (1 + 1.5 * scatter) * (toLandmark ? 1.7 : 1);
    const mx = a.x + Math.cos(ang) * rad;
    const my = a.y + Math.sin(ang) * rad * 0.55 - scatter * 22 * u;
    const flap = 0.45 + 0.55 * Math.abs(Math.cos(t * 16 + i * 2.7));
    ctx.fillStyle = '#e8dcc0';
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.ellipse(mx - 5 * u * flap, my, 6 * u * flap, 3.4 * u, -0.5, 0, TAU);
    ctx.ellipse(mx + 5 * u * flap, my, 6 * u * flap, 3.4 * u, 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#2a1c40';
    ctx.fillRect(mx - 1.4 * u, my - 3 * u, 2.8 * u, 7 * u);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

// Foreground: ramas en los bordes (parallax 1,15 en las hojas colgantes),
// nunca sobre el carril central. Farolillos de esquina que se balancean;
// con jefe el balanceo crece, con reduced todo queda congelado.
export function drawSalaForeground(ctx, v) {
  const s = view(v);
  const { W, H, cam, t, boss, progress } = s;
  const u = H / 720;
  ctx.save();
  const swayAmp = (boss ? 7 : 3) * u;
  for (const side of [-1, 1]) {
    const edgeX = side < 0 ? 0 : W;
    const inward = -side; // hacia el centro
    const shift = drift(cam, 22) * (side < 0 ? 1 : -0.6);
    const sway = Math.sin(t * 1.6 + (side < 0 ? 0 : 2.2)) * swayAmp;
    // Rama principal + ramitas (un solo trazo por lado).
    ctx.strokeStyle = '#0d0a1e';
    ctx.lineWidth = 9 * u;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(edgeX - side * 8, H * 0.02);
    ctx.quadraticCurveTo(edgeX + inward * W * 0.1 + shift, H * 0.05,
      edgeX + inward * W * 0.2 + shift + sway * 0.4, H * 0.11);
    ctx.moveTo(edgeX - side * 6, H * 0.98);
    ctx.quadraticCurveTo(edgeX + inward * W * 0.08, H * 0.94,
      edgeX + inward * W * 0.16 + sway * 0.3, H * 0.9);
    ctx.stroke();
    // Hojas en racimo solo en el borde (parallax 1,15 teselado corto).
    ctx.fillStyle = '#120d28';
    const leafOff = ((cam * 1.15) % 46 + 46) % 46;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const lx = edgeX + inward * (14 + i * 26 + (side < 0 ? leafOff * 0.4 : -leafOff * 0.4)) * u + shift;
      const ly = H * (0.05 + 0.035 * hash(i * 13 + (side < 0 ? 1 : 50))) + sway * 0.3;
      ctx.ellipse(lx, ly, 17 * u, 8 * u, side * 0.6, 0, TAU);
    }
    for (let i = 0; i < 2; i++) {
      const lx = edgeX + inward * (16 + i * 34) * u;
      ctx.ellipse(lx, H * 0.95 - i * 8 * u, 20 * u, 9 * u, -side * 0.5, 0, TAU);
    }
    ctx.fill();
    // Farolillo colgante de esquina: prende con la cadena (progress).
    const fx = edgeX + inward * W * 0.085 + shift + sway;
    const fy = H * 0.16;
    ctx.strokeStyle = '#0d0a1e';
    ctx.lineWidth = 2 * u;
    ctx.beginPath();
    ctx.moveTo(edgeX + inward * W * 0.085 + shift, H * 0.055);
    ctx.lineTo(fx, fy);
    ctx.stroke();
    const lit = 0.3 + 0.7 * progress;
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = '#f7e3ba';
    ctx.beginPath(); ctx.ellipse(fx, fy + 14 * u, 10 * u, 13 * u, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffb35c';
    ctx.globalAlpha = 0.55 + 0.4 * lit;
    ctx.beginPath(); ctx.ellipse(fx, fy + 16 * u, 4.5 * u, 7 * u, 0, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0d0a1e';
    ctx.fillRect(fx - 8 * u, fy - 2 * u, 16 * u, 4 * u);
  }
  ctx.restore();
}
