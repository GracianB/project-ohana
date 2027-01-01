// Santuario Lunar (Michicornio, hero 'cat') — capa viva SOBRE la base
// funcional michi sanctuary, que se conserva intacta debajo.
// Sin imports. No pinta cielo opaco: velo nocturno con alpha parcial,
// parallax continuo (sin switch de zona), reacciona a player/enemies/boss.
// Presupuesto: <=2 gradientes, <=300 ops (drawSala+drawSalaForeground),
// determinista (hash entero, sin Math.random), save/restore.

export const SALA = {
  hero: 'cat',
  nombre: 'Santuario Lunar',
  landmark: 'Árbol de la Memoria',
};

const TAU = Math.PI * 2;
const clamp01 = (n) => (n < 0 ? 0 : n > 1 ? 1 : n);
// Hash entero determinista 0..1 (misma semilla => mismo frame).
const hash = (i, s = 0) => {
  let x = (i * 2654435761 + s * 40503) >>> 0;
  x ^= x >> 13; x = (x * 1274126177) >>> 0; x ^= x >> 16;
  return (x >>> 0) / 4294967296;
};
const mod = (a, n) => ((a % n) + n) % n;

// Entidades en coords de mundo; si el resultado cae muy fuera de pantalla
// pero el valor crudo ya era de pantalla, se acepta tal cual (robustez).
function toScreen(e, cam, W, H) {
  if (!e || !Number.isFinite(e.x)) return null;
  let x = e.x - cam.x, y = (Number.isFinite(e.y) ? e.y : H * 0.7) - cam.y;
  if ((x < -220 || x > W + 220) && e.x >= -60 && e.x <= W + 60) x = e.x;
  if ((y < -220 || y > H + 220) && e.y >= -60 && e.y <= H + 60) y = e.y;
  return { x, y };
}

function view(v) {
  const W = v?.W || 960, H = v?.H || 540;
  const cam = { x: v?.cam?.x || 0, y: v?.cam?.y || 0 };
  const reduced = !!v?.reduced;
  return {
    W, H, cam, reduced,
    t: reduced ? 0 : (Number.isFinite(v?.t) ? v.t : 0), // reduced congela
    progress: clamp01(Number.isFinite(v?.progress) ? v.progress : 0),
    seals: Math.max(0, Math.min(5,
      Array.isArray(v?.seals) ? v.seals.length : (v?.seals | 0))),
    player: toScreen(v?.player, cam, W, H),
    boss: v?.boss ? toScreen(v.boss, cam, W, H) : null,
    enemies: (Array.isArray(v?.enemies) ? v.enemies : [])
      .slice(0, 6).map((e) => toScreen(e, cam, W, H)).filter(Boolean),
  };
}

// Huida: empuje suave alejándose de una amenaza cercana (jugador/enemigo/jefe).
function flee(x, y, threats, radius, strength) {
  let dx = 0, dy = 0;
  for (const th of threats) {
    const ox = x - th.x, oy = y - th.y, d2 = ox * ox + oy * oy;
    if (d2 < radius * radius && d2 > 0.01) {
      const d = Math.sqrt(d2), f = (1 - d / radius) * strength;
      dx += (ox / d) * f; dy += (oy / d) * f - f * 0.35; // y sube: se espanta
    }
  }
  return [x + dx, y + dy];
}

export function drawSala(c, v) {
  const s = view(v), { W, H, cam, t, progress } = s;
  const threats = [s.player, s.boss, ...s.enemies].filter(Boolean);
  c.save();

  // 1) Velo de noche reactiva: alpha parcial, la base se sigue viendo.
  //    Se aclara al llenarse la luna; se espesa si hay jefe.
  const dark = 0.40 - 0.20 * progress + (s.boss ? 0.10 : 0);
  const veil = c.createLinearGradient(0, 0, 0, H);
  veil.addColorStop(0, `rgba(16,14,52,${dark.toFixed(3)})`);
  veil.addColorStop(0.65, `rgba(24,20,64,${(dark * 0.45).toFixed(3)})`);
  veil.addColorStop(1, 'rgba(20,26,58,0.04)');
  c.fillStyle = veil;
  c.fillRect(0, 0, W, H);

  // 2) Estrellas-ovillo lejanas, parallax 0.12 continuo con wrap.
  const span = W + 80;
  c.fillStyle = 'rgba(255,244,214,0.75)';
  c.beginPath();
  for (let i = 0; i < 18; i++) {
    const x = mod(hash(i, 1) * span - cam.x * 0.12, span) - 40;
    const y = hash(i, 2) * H * 0.55;
    const tw = s.reduced ? 1 : 0.7 + 0.6 * Math.abs(Math.sin(t * 1.3 + i * 1.7));
    const r = (0.8 + hash(i, 3) * 1.5) * tw;
    c.rect(x, y, r, r);
  }
  c.fill();

  // 3) Luna que se llena con progress (0=nueva, 1=llena). Parallax 0.05
  //    acotado y continuo: deriva con la cámara sin saltos ni zonas.
  const mr = Math.min(W, H) * (0.085 + 0.03 * progress);
  const mx = W * 0.76 + Math.sin(cam.x * 0.00045) * W * 0.07;
  const my = H * 0.20 - cam.y * 0.03 + Math.cos(cam.x * 0.0003) * H * 0.02;
  const halo = c.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.1);
  halo.addColorStop(0, `rgba(255,238,190,${(0.10 + 0.22 * progress).toFixed(3)})`);
  halo.addColorStop(1, 'rgba(255,238,190,0)');
  c.fillStyle = halo;
  c.beginPath(); c.arc(mx, my, mr * 3.1, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,246,219,0.92)';
  c.beginPath(); c.arc(mx, my, mr, 0, TAU); c.fill();
  c.fillStyle = 'rgba(214,196,158,0.55)'; // cráteres
  c.beginPath();
  for (let i = 0; i < 3; i++) {
    c.arc(mx + (hash(i, 7) - 0.5) * mr * 1.2, my + (hash(i, 8) - 0.5) * mr * 1.2,
      mr * (0.10 + hash(i, 9) * 0.10), 0, TAU);
  }
  c.fill();
  // Sombra de fase: centrada en progress=0, sale del disco al llenarse.
  c.fillStyle = 'rgba(22,19,58,0.84)';
  c.beginPath(); c.arc(mx + progress * mr * 2.05, my - mr * 0.12, mr * 0.96, 0, TAU); c.fill();
  c.strokeStyle = s.boss ? 'rgba(255,150,140,0.65)' : 'rgba(255,240,200,0.55)';
  c.lineWidth = 1.6;
  c.beginPath(); c.arc(mx, my, mr, Math.PI * 0.65, Math.PI * 1.55); c.stroke();
  // Sellos: hasta 5 estrellitas en arco sobre la luna, encendidas por seals.
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? 'rgba(255,214,120,0.95)' : 'rgba(200,205,235,0.35)';
    c.beginPath();
    for (let i = 0; i < 5; i++) {
      if ((i < s.seals) !== !!pass) continue;
      const a = Math.PI * (1.15 + i * 0.175);
      c.arc(mx + Math.cos(a) * mr * 1.45, my + Math.sin(a) * mr * 1.45,
        pass ? 3.2 : 2.2, 0, TAU);
    }
    c.fill();
  }

  // 4) Colinas y arcos del santuario, silueta translúcida, parallax 0.25.
  const baseY = H * 0.88;
  c.fillStyle = 'rgba(28,26,72,0.38)';
  c.beginPath(); c.moveTo(-4, baseY);
  for (let i = 0; i <= 10; i++) {
    const wx = (i / 10) * W + cam.x * 0.25;
    c.lineTo((i / 10) * W, baseY - H * 0.10
      - Math.sin(wx * 0.004) * H * 0.045 - Math.sin(wx * 0.011 + 2) * H * 0.02);
  }
  c.lineTo(W + 4, baseY); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(120,128,210,0.35)';
  c.lineWidth = 5;
  c.beginPath();
  const archSpan = 560, k0 = Math.floor((cam.x * 0.25 - 200) / archSpan);
  for (let k = k0; k < k0 + Math.ceil(W / archSpan) + 1; k++) {
    const ax = k * archSpan - cam.x * 0.25 + hash(k, 11) * 90;
    const ah = H * (0.20 + hash(k, 12) * 0.10);
    c.moveTo(ax - 46, baseY); c.lineTo(ax - 46, baseY - ah);
    c.arc(ax, baseY - ah, 46, Math.PI, 0);
    c.lineTo(ax + 46, baseY);
  }
  c.stroke();

  // 5) Landmark: Árbol de la Memoria, parallax 0.45, se repite cada 2600
  //    de mundo (continuo al cruzar). Orbes-memoria se encienden con progress.
  const treeSpan = 2600;
  // Solo el árbol más cercano: el relevo ocurre fuera de pantalla.
  const tk = Math.round((cam.x * 0.45 - 420 + W * 0.35) / treeSpan);
  for (let k = tk; k < tk + 1; k++) {
    const tx = k * treeSpan - cam.x * 0.45 + 420;
    if (tx < -340 || tx > W + 340) continue;
    const topY = H * 0.34, sway = s.reduced ? 0 : Math.sin(t * 0.7 + k) * 4;
    c.strokeStyle = 'rgba(46,34,72,0.85)';
    c.lineWidth = 13; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(tx, baseY + 6);
    c.quadraticCurveTo(tx - 14, H * 0.62, tx + sway, topY + H * 0.10);
    c.stroke();
    c.lineWidth = 6;
    c.beginPath();
    for (let b = 0; b < 4; b++) {
      const dir = b % 2 ? 1 : -1, len = 70 + hash(b, 21) * 80;
      c.moveTo(tx + sway * 0.7, topY + H * 0.10 + b * 9);
      c.quadraticCurveTo(tx + dir * len * 0.6, topY + b * 6,
        tx + dir * len + sway, topY - 18 - hash(b, 22) * 42);
    }
    c.stroke();
    c.fillStyle = 'rgba(52,64,128,0.42)'; // copa lunar translúcida
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      c.arc(tx + sway + (hash(i, 23) - 0.5) * 230,
        topY - 30 + (hash(i, 24) - 0.5) * 84, 42 + hash(i, 25) * 36, 0, TAU);
    }
    c.fill();
    const lit = Math.round(progress * 7);
    for (let pass = 0; pass < 2; pass++) { // hilos + orbes apagados/encendidos
      c.strokeStyle = 'rgba(210,200,240,0.40)'; c.lineWidth = 1;
      c.fillStyle = pass ? 'rgba(255,214,140,0.95)' : 'rgba(170,178,225,0.45)';
      c.beginPath();
      for (let i = 0; i < 7; i++) {
        if ((i < lit) !== !!pass) continue;
        const ox = tx + sway + (hash(i, 26) - 0.5) * 250;
        const oy = topY + 26 + hash(i, 27) * 66
          + (s.reduced ? 0 : Math.sin(t * 1.1 + i * 2.1) * 3);
        c.moveTo(ox, oy - 26); c.lineTo(ox, oy);
        c.arc(ox, oy + 4, pass ? 5 : 3.6, 0, TAU);
      }
      c.stroke(); c.fill();
    }
  }

  // 6) Ovillos flotantes (lana estelar) con hebra, parallax 0.6.
  const yarnSpan = W + 160, yarns = [];
  for (let i = 0; i < 6; i++) {
    yarns.push([
      mod(hash(i, 31) * yarnSpan - cam.x * 0.6, yarnSpan) - 80,
      H * (0.30 + hash(i, 32) * 0.38)
        + (s.reduced ? 0 : Math.sin(t * 0.9 + i * 2.4) * 7),
      7 + hash(i, 33) * 6,
    ]);
  }
  for (let pass = 0; pass < 2; pass++) {
    c.fillStyle = pass ? 'rgba(168,230,224,0.80)' : 'rgba(255,183,213,0.80)';
    c.beginPath();
    yarns.forEach(([x, y, r], i) => { if (i % 2 === pass) c.arc(x, y, r, 0, TAU); });
    c.fill();
  }
  c.strokeStyle = 'rgba(255,183,213,0.55)'; c.lineWidth = 1.4;
  c.beginPath();
  yarns.forEach(([x, y, r], i) => {
    c.arc(x, y, r * 0.62, t * 0.3 + i, t * 0.3 + i + Math.PI * 1.4);
    c.moveTo(x + r * 0.7, y + r * 0.7);
    c.quadraticCurveTo(x + r * 1.7, y + r * 1.6, x + r * 0.9, y + r * 2.6);
  });
  c.stroke();

  // 7) Agua con reflejo continuo al pie: lámina translúcida, reflejo de
  //    luna que crece con progress, destellos y ondas del jugador/enemigos.
  const wy = H * 0.865;
  c.fillStyle = 'rgba(24,38,92,0.34)';
  c.fillRect(0, wy, W, H - wy);
  c.strokeStyle = `rgba(255,238,190,${(0.25 + 0.5 * progress).toFixed(3)})`;
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const ry = wy + 8 + i * ((H - wy - 12) / 7);
    const rw = mr * (0.35 + progress * 0.75) * (1 - i * 0.09);
    const off = s.reduced ? 0 : Math.sin(t * 1.6 + i * 1.9) * (3 + i * 1.6);
    c.moveTo(mx - rw + off, ry); c.lineTo(mx + rw + off, ry);
  }
  c.stroke();
  c.strokeStyle = 'rgba(190,220,255,0.40)'; c.lineWidth = 1.4;
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const x = mod(hash(i, 41) * span - cam.x * 0.8
      + (s.reduced ? 0 : t * 14 * (0.5 + hash(i, 42))), span) - 40;
    const y = wy + 5 + hash(i, 43) * (H - wy - 10);
    c.moveTo(x, y); c.lineTo(x + 12 + hash(i, 44) * 22, y);
  }
  c.stroke();
  // Ondas: el jugador riza el agua; los enemigos la enturbian en oscuro.
  const ripple = (p, col) => {
    if (!p || p.x < -40 || p.x > W + 40) return;
    c.strokeStyle = col; c.lineWidth = 1.5;
    c.beginPath();
    for (let i = 0; i < 2; i++) {
      const ph = s.reduced ? 0.4 + i * 0.3 : mod(t * 0.55 + i / 2, 1);
      c.ellipse(p.x, wy + 7, 12 + ph * 52, 3 + ph * 9, 0, 0, TAU);
    }
    c.stroke();
  };
  ripple(s.player, 'rgba(200,240,255,0.55)');
  for (const e of s.enemies.slice(0, 2)) ripple(e, 'rgba(70,60,130,0.55)');

  // 8) Luciérnagas (fauna): derivan, huyen del jugador/enemigos/jefe y
  //    se apagan un poco si hay enemigos cerca. Parallax 0.7.
  const flySpan = W + 120, flies = [];
  for (let i = 0; i < 11; i++) {
    let x = mod(hash(i, 51) * flySpan - cam.x * 0.7, flySpan) - 60;
    let y = H * (0.36 + hash(i, 52) * 0.46)
      + (s.reduced ? 0 : Math.sin(t * (0.8 + hash(i, 53)) + i * 2.7) * 12);
    if (!s.reduced) x += Math.cos(t * 0.6 + i * 1.9) * 9;
    [x, y] = flee(x, y, threats, 135, 74);
    flies.push([x, y, 1.6 + hash(i, 54) * 1.6]);
  }
  c.globalAlpha = s.enemies.length ? 0.6 : 1;
  c.fillStyle = 'rgba(255,238,165,0.92)';
  c.beginPath();
  for (const [x, y, r] of flies) c.arc(x, y, r * 1.7, 0, TAU);
  c.fill();
  c.globalAlpha = 1;

  c.restore();
}

export function drawSalaForeground(c, v) {
  const s = view(v), { W, H, cam, t } = s;
  c.save();
  // Hierba lunar en los bordes (marco, no tapa el centro jugable):
  // parallax suave continuo, se mece y se aparta del jugador al pasar.
  const shift = Math.sin(cam.x * 0.0011) * 7;
  const blades = [];
  for (let i = 0; i < 18; i++) {
    const side = i % 3 === 2 ? hash(i, 61) : (i % 2); // 1/3 dispersa, resto bordes
    const edge = side < 0.5 ? hash(i, 62) * W * 0.20 : W - hash(i, 62) * W * 0.20;
    const x = (i % 3 === 2 ? hash(i, 63) * W : edge) + shift;
    const hgt = (i % 3 === 2 ? 18 : 34) + hash(i, 64) * 44;
    let bend = (hash(i, 65) - 0.5) * 16
      + (s.reduced ? 0 : Math.sin(t * 1.4 + i * 1.3) * 5);
    if (s.player && Math.abs(x - s.player.x) < 110) {
      bend += Math.sign(x - s.player.x || 1) * (1 - Math.abs(x - s.player.x) / 110) * 20;
    }
    blades.push([x, hgt, bend]);
  }
  c.strokeStyle = 'rgba(44,58,110,0.88)';
  c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath();
  for (const [x, hgt, bend] of blades) {
    c.moveTo(x, H + 4);
    c.quadraticCurveTo(x + bend * 0.3, H - hgt * 0.6, x + bend, H - hgt);
  }
  c.stroke();
  // Puntas pálidas / flores luna en algunas briznas.
  c.fillStyle = 'rgba(205,225,255,0.85)';
  c.beginPath();
  blades.forEach(([x, hgt, bend], i) => {
    if (i % 3) return;
    c.arc(x + bend, H - hgt, 2.6, 0, TAU);
  });
  c.fill();
  // Hebras de ovillo colgando de las esquinas superiores.
  c.strokeStyle = 'rgba(255,183,213,0.50)'; c.lineWidth = 1.6;
  c.beginPath();
  for (let i = 0; i < 4; i++) {
    const x = (i < 2 ? 26 + i * 44 : W - 26 - (i - 2) * 44) + shift;
    const len = 44 + hash(i, 71) * 52;
    const sway = s.reduced ? 0 : Math.sin(t * 1.1 + i * 2.2) * 6;
    c.moveTo(x, -4);
    c.quadraticCurveTo(x + sway, len * 0.6, x + sway * 1.6, len);
    c.arc(x + sway * 1.6, len + 5, 5, 0, TAU);
  }
  c.stroke();
  c.restore();
}
