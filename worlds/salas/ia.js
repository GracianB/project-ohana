// Sala IA · «Constelación · junto a Yomi» (capa sobre la senda de w1-yomi).
// IA juega en la sala de Yomi: esto NO es una sala nueva ni tapa la suya.
// Es una capa translúcida de constelación sobre su senda: doce nodos que se
// enlazan con `progress` formando el anillo C abierto de su firma, el píxel
// huérfano ámbar flotando junto a la jugadora, estrellas que parpadean al
// ritmo de su tema (76 bpm, el más lento del Mundo 1) y fauna de datos.
// Minimalismo estricto: un solo color, índigo, y una nota cálida, ámbar.
//
// Contrato: sin imports. v = {cam, W, H, t, reduced, player, progress,
// seals, enemies, boss}. cam/player/enemies/boss en coordenadas de mundo
// (pantalla = mundo - cam); t en frames; progress 0..1.
// Sin estado: el «seguimiento suave» del píxel es lag por velocidad del
// jugador + órbita lenta, función pura de v ⇒ determinista y testeable.

export const SALA = {
  hero: 'ia',
  nombre: 'Constelación · junto a Yomi',
  landmark: 'Anillo C de doce nodos sobre la senda, con el píxel huérfano ámbar en la abertura',
};

const INDIGO = '122,134,255'; // único color (tintes por alfa)
const INDIGO_PALE = '190,198,255';
const INDIGO_DEEP = '34,40,104';
const AMBER = '255,184,77'; // #ffb84d, la única nota cálida de IA
const NODES = 12; // las doce luces
const GAP_CENTER = 0.72; // abertura hacia el frente-abajo, como su firma
const GAP_HALF = 0.58;
const BPM = 76;

const fin = (n, d = 0) => (Number.isFinite(n) ? n : d);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
// Hash entero determinista 0..1 (sin aleatorios).
const hash = (n) => {
  let x = (n * 2654435761) >>> 0;
  x ^= x >> 15; x = (x * 2246822519) >>> 0; x ^= x >> 13;
  return (x >>> 0) / 4294967296;
};

function norm(v) {
  const W = Math.max(1, fin(v?.W, 960));
  const H = Math.max(1, fin(v?.H, 540));
  const camX = fin(typeof v?.cam === 'number' ? v.cam : v?.cam?.x);
  const camY = fin(v?.cam?.y);
  const reduced = !!v?.reduced;
  const t = reduced ? 0 : Math.max(0, fin(v?.t)); // reduced congela el reloj
  let progress = fin(v?.progress);
  if (progress > 1) progress = progress <= 100 ? progress / 100 : 1;
  progress = clamp(progress, 0, 1);
  const seals = clamp(Math.round(fin(v?.seals)), 0, 12);
  const toScreen = (p) => (p && Number.isFinite(p.x) && Number.isFinite(p.y)
    ? { x: p.x - camX, y: p.y - camY, vx: fin(p.vx), vy: fin(p.vy) } : null);
  const player = toScreen(v?.player);
  const enemies = (Array.isArray(v?.enemies) ? v.enemies : [])
    .map(toScreen).filter(Boolean)
    .filter((e) => e.x > -80 && e.x < W + 80 && e.y > -80 && e.y < H + 80)
    .slice(0, 4);
  const boss = v?.boss && typeof v.boss === 'object' ? toScreen(v.boss) : null;
  const bossOn = !!v?.boss;
  // Amenaza: enemigos cerca de la jugadora (o jefe presente) ⇒ la fauna huye.
  let threat = bossOn ? 0.7 : 0;
  if (player) for (const e of enemies) {
    const d = Math.hypot(e.x - player.x, e.y - player.y);
    threat = Math.max(threat, clamp(1 - d / 340, 0, 1));
  }
  return { W, H, camX, camY, t, reduced, progress, seals, player, enemies, boss, bossOn, threat };
}

// Geometría del anillo C: deriva con parallax continuo y acotado (sin saltos
// de wrap ni switch de zona) según avanza la cámara por la senda.
function ringGeom(s) {
  const R = Math.min(s.W, s.H) * 0.36;
  const cx = s.W * 0.66 - 46 * Math.tanh(s.camX / 2600);
  const cy = s.H * 0.40 - 22 * Math.tanh(s.camY / 900);
  const start = GAP_CENTER + GAP_HALF;
  const span = Math.PI * 2 - GAP_HALF * 2;
  const nodes = [];
  for (let i = 0; i < NODES; i++) {
    const a = start + (span * i) / (NODES - 1);
    nodes.push({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R * 0.92, a });
  }
  const gap = { x: cx + Math.cos(GAP_CENTER) * R, y: cy + Math.sin(GAP_CENTER) * R * 0.92 };
  return { cx, cy, R, nodes, gap };
}

export function drawSala(ctx, v) {
  const s = norm(v);
  const { W, H, t } = s;
  const beat = (t / 60) * (BPM / 60); // pulsos del tema de IA
  ctx.save();

  // 1 · Velo índigo translúcido (único gradiente; nunca opaco: la senda de
  // Yomi se sigue viendo debajo).
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, `rgba(${INDIGO_DEEP},${0.20 + s.threat * 0.06})`);
  g.addColorStop(0.55, `rgba(${INDIGO_DEEP},0.07)`);
  g.addColorStop(1, `rgba(${INDIGO_DEEP},0.02)`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // 2 · Estrellas en 3 capas de parallax continuo, parpadeo al ritmo:
  // cada una pulsa una vez por compás (4 pulsos) con fase propia.
  const layers = [
    { par: 0.16, n: 18, size: 2, base: 0.30 },
    { par: 0.34, n: 13, size: 3, base: 0.42 },
    { par: 0.55, n: 8, size: 3, base: 0.55 },
  ];
  layers.forEach((L, li) => {
    for (let i = 0; i < L.n; i++) {
      const seed = li * 131 + i * 17 + 7;
      const wx = hash(seed) * (W + 240) - 120;
      const wy = hash(seed + 500) * H * 0.82;
      // Parallax continuo: la estrella deriva con la cámara y reaparece por
      // el borde contrario solo tras salir de pantalla (módulo sobre ancho
      // con margen, sin salto visible).
      const span = W + 240;
      let x = (wx - s.camX * L.par) % span; if (x < -120) x += span;
      const y = wy - (s.camY * L.par * 0.4) % (H * 0.2);
      const phase = hash(seed + 900);
      const pulse = Math.pow(Math.max(0, Math.sin(Math.PI * 2 * (beat / 4 - phase))), 6);
      const a = (L.base + 0.5 * pulse) * (1 - s.threat * 0.35);
      ctx.fillStyle = `rgba(${INDIGO_PALE},${a.toFixed(3)})`;
      const sz = L.size + (pulse > 0.72 ? 1 : 0);
      ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
    }
  });

  // 3 · La senda: hilo punteado bajo la constelación, parallax 0.62. Los
  // puntos ya recorridos (progress) se encienden en índigo claro.
  const pathY = H * 0.80 - 14 * Math.tanh(s.camY / 900);
  ctx.lineWidth = 2;
  if (ctx.setLineDash) ctx.setLineDash([12, 14]);
  ctx.lineDashOffset = (s.camX * 0.62) % 26;
  const senda = (hasta, estilo) => {
    ctx.strokeStyle = estilo;
    ctx.beginPath();
    for (let x = 0; x <= hasta; x += 96) {
      const y = pathY + Math.sin((x + s.camX * 0.62) * 0.008) * 7;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.lineTo(hasta, pathY + Math.sin((hasta + s.camX * 0.62) * 0.008) * 7);
    ctx.stroke();
  };
  senda(W, `rgba(${INDIGO},0.20)`);
  if (s.progress > 0) senda(W * s.progress, `rgba(${INDIGO_PALE},0.55)`);
  if (ctx.setLineDash) ctx.setLineDash([]);

  // 4 · Anillo C: aristas tenues siempre (la figura que será), aristas
  // encendidas según progress con el último tramo creciendo en parcial.
  const ring = ringGeom(s);
  const lit = s.progress * (NODES - 1); // tramos completos + fracción
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = `rgba(${INDIGO},0.16)`;
  ctx.beginPath();
  ring.nodes.forEach((n, i) => (i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y)));
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.strokeStyle = `rgba(${INDIGO_PALE},0.80)`;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < NODES - 1; i++) {
    const f = clamp(lit - i, 0, 1);
    if (f <= 0) break;
    const a = ring.nodes[i], b = ring.nodes[i + 1];
    if (!started) { ctx.moveTo(a.x, a.y); started = true; }
    ctx.lineTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
    if (f < 1) break;
  }
  if (started) ctx.stroke();

  // Nodos: cuadrados-píxel. Encendido = núcleo ámbar pequeño; el más cercano
  // a la jugadora respira más grande (la constelación la nota). Los sellos
  // (seals) encienden un halo tenue en los primeros nodos.
  if (s.seals > 0) {
    ctx.strokeStyle = `rgba(${INDIGO},0.32)`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ring.nodes.slice(0, s.seals).forEach((n) => ctx.arc(n.x, n.y, 12, 0, Math.PI * 2));
    ctx.stroke();
  }
  ring.nodes.forEach((n, i) => {
    const on = s.progress > 0 && i <= Math.floor(lit);
    const near = s.player ? clamp(1 - Math.hypot(n.x - s.player.x, n.y - s.player.y) / 320, 0, 1) : 0;
    const pulse = 0.5 + 0.5 * Math.sin(Math.PI * 2 * (beat - i / NODES));
    const sz = (on ? 7 : 5) + near * 4 + (on ? pulse * 1.5 : 0);
    ctx.fillStyle = on
      ? `rgba(${AMBER},${(0.75 + 0.25 * pulse).toFixed(3)})`
      : `rgba(${INDIGO},${(0.35 + 0.3 * near).toFixed(3)})`;
    ctx.fillRect(Math.round(n.x - sz / 2), Math.round(n.y - sz / 2), Math.round(sz), Math.round(sz));
  });

  // 5 · Fauna: pájaros de luz / datos a la deriva. Cruzan despacio, aletean
  // al ritmo; con amenaza cerca suben y aletean deprisa (huyen de la pelea).
  for (let i = 0; i < 5; i++) {
    const seed = 4000 + i * 97;
    const speed = 0.35 + hash(seed) * 0.4 + s.threat * 1.6;
    const span = W + 200;
    let x = (hash(seed + 1) * span + t * speed - s.camX * 0.45) % span;
    if (x < -100) x += span;
    x -= 100;
    const y = H * (0.16 + hash(seed + 2) * 0.34)
      + Math.sin(t * 0.02 + i * 1.7) * 9
      - s.threat * (34 + i * 7);
    const flap = Math.sin(Math.PI * 2 * beat * (1 + s.threat) + i * 2.1) * (4 + s.threat * 3);
    ctx.strokeStyle = `rgba(${i % 2 ? INDIGO_PALE : AMBER},${(0.55 - s.threat * 0.1).toFixed(3)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - flap);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 9, y - flap);
    ctx.stroke();
    // Dato que suelta tras de sí: dos píxeles que se disuelven.
    ctx.fillStyle = `rgba(${INDIGO},0.45)`;
    ctx.fillRect(Math.round(x - 14 - (t % 24) * 0.3), Math.round(y + 5), 3, 3);
  }

  // 6 · Reacción a enemigos: corchetes de predicción (su kit) sobre cada
  // enemigo visible; ámbar si está cerca de la jugadora. Jefe: corchetes
  // grandes + anillo C roto a su alrededor.
  if (s.enemies.length) {
    for (const e of s.enemies) {
      const near = s.player ? clamp(1 - Math.hypot(e.x - s.player.x, e.y - s.player.y) / 300, 0, 1) : 0;
      const r = 26 + near * 8, c = 9;
      ctx.strokeStyle = near > 0.45
        ? `rgba(${AMBER},${(0.35 + 0.45 * near).toFixed(3)})`
        : `rgba(${INDIGO},0.40)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        ctx.moveTo(e.x + sx * r, e.y + sy * r - sy * c);
        ctx.lineTo(e.x + sx * r, e.y + sy * r);
        ctx.lineTo(e.x + sx * r - sx * c, e.y + sy * r);
      }
      ctx.stroke();
    }
  }
  if (s.boss) {
    const b = s.boss, r = 74, c = 20;
    ctx.strokeStyle = `rgba(${AMBER},0.75)`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      ctx.moveTo(b.x + sx * r, b.y + sy * r - sy * c);
      ctx.lineTo(b.x + sx * r, b.y + sy * r);
      ctx.lineTo(b.x + sx * r - sx * c, b.y + sy * r);
    }
    ctx.stroke();
    ctx.strokeStyle = `rgba(${INDIGO_PALE},0.55)`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(b.x, b.y, 58, GAP_CENTER + GAP_HALF, GAP_CENTER - GAP_HALF + Math.PI * 2);
    ctx.stroke();
  }

  // 7 · El píxel huérfano ámbar: sigue suave a la jugadora (lag por su
  // velocidad + órbita lenta al ritmo), con hilo tenue hasta ella. Sin
  // jugadora, espera en la abertura del anillo C: su casa.
  const orbitA = t * 0.021;
  const px = s.player
    ? s.player.x - clamp(s.player.vx, -9, 9) * 7 + Math.cos(orbitA) * 30
    : ring.gap.x + Math.cos(orbitA) * 6;
  const py = s.player
    ? s.player.y - 46 - clamp(s.player.vy, -9, 9) * 4 + Math.sin(orbitA * 1.3) * 10
    : ring.gap.y + Math.sin(orbitA * 1.3) * 6;
  if (s.player) {
    ctx.strokeStyle = `rgba(${AMBER},0.30)`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(s.player.x, s.player.y - 18);
    ctx.lineTo(px, py);
    ctx.stroke();
  }
  const breathe = 0.5 + 0.5 * Math.sin(Math.PI * 2 * beat);
  ctx.fillStyle = `rgba(${AMBER},${(0.16 + 0.10 * breathe).toFixed(3)})`;
  ctx.fillRect(Math.round(px - 11), Math.round(py - 11), 22, 22); // halo cuadrado
  ctx.fillStyle = `rgba(${AMBER},0.98)`;
  const psz = 9 + Math.round(breathe * 2);
  ctx.fillRect(Math.round(px - psz / 2), Math.round(py - psz / 2), psz, psz);

  ctx.restore();
}

export function drawSalaForeground(ctx, v) {
  const s = norm(v);
  const { W, H, t } = s;
  const beat = (t / 60) * (BPM / 60);
  ctx.save();

  // Corchetes en los bordes: el encuadre de quien observa y predice.
  // Respiran con el pulso y se cierran un poco con jefe/amenaza.
  const breathe = 0.5 + 0.5 * Math.sin(Math.PI * 2 * beat);
  const inset = 16 + breathe * 3 - s.threat * 7;
  const len = Math.min(W, H) * 0.11;
  ctx.strokeStyle = `rgba(${INDIGO_PALE},${(0.38 + 0.18 * breathe + s.threat * 0.2).toFixed(3)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (const [sx, sy] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
    const x = sx ? W - inset : inset;
    const y = sy ? H - inset : inset;
    const dx = sx ? -1 : 1, dy = sy ? -1 : 1;
    ctx.moveTo(x + dx * len, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + dy * len);
  }
  ctx.stroke();

  // Datos en primer plano: píxeles índigo que pasan cerca (parallax 1.25),
  // solo por los bordes inferior y superior, sin tapar el centro jugable.
  for (let i = 0; i < 12; i++) {
    const seed = 8000 + i * 61;
    const span = W + 160;
    let x = (hash(seed) * span - s.camX * 1.25 - t * 0.25) % span;
    if (x < -80) x += span;
    x -= 80;
    const top = i % 2 === 0;
    const y = top ? 26 + hash(seed + 3) * 40 : H - 30 - hash(seed + 3) * 44;
    const sz = 3 + Math.round(hash(seed + 5) * 3);
    ctx.fillStyle = `rgba(${i === 5 ? AMBER : INDIGO},${i === 5 ? 0.7 : 0.4})`;
    ctx.fillRect(Math.round(x), Math.round(y), sz, sz);
  }

  ctx.restore();
}
