// ============================================================================
// IA · prisma-partícula (esqueleto de arte implementable, parche sin repo)
// Una idea ensamblándose: rombo vertical facetado y asimétrico, ventana
// hexagonal con ojos-píldora asimétricos y boca-cursor `_`, núcleo-diamante,
// manos-tetra flotantes, rendija de levitación y cola de píxeles que se
// disuelve. Firma permanente: anillo C abierto + píxel huérfano ámbar en la
// abertura (geometría pura en ../ia-revolution.js: iaSignature).
//
// Reglas duras heredadas del diseño:
// - Sin imports del arte histórico de otra heroína: módulo propio.
// - Sin gradientes, sin aleatorios, sin sombra difuminada, sin texto canvas
//   (el `?` y la `z` son píxeles). Todo plano y determinista.
// - Glitch solo en hurt, acotado (iaGlitch); ojos y firma no se desplazan.
// - reduceMotion: t congelado, clave de caché constante en el tiempo.
// - Tolera poses parciales/basura (intro, evo-cine): defaults en todo.
// Firma del registro: draw(ctx, pose, R), pies en y=0, frente = +x.
// R se acepta por compatibilidad; si trae INK se usa, si no, el propio.
// ============================================================================

import {
  IA_AMBER, IA_FAMILY_STARS, iaCastActing, iaFormIdentity, iaGeometry,
  iaGlitch, iaHandTargets, iaHash, iaMood, iaPoseBoost, iaRitualState,
  iaSignature,
} from "../ia-revolution.js";

const TAU = Math.PI * 2;
const clamp = (v, a, b) => {
  const n = Number(v);
  return Math.max(a, Math.min(b, Number.isFinite(n) ? n : a));
};
const clamp01 = (v) => clamp(v, 0, 1);

export function iaCacheKey(pose = {}) {
  const p = pose || {};
  const bucket = p.reduceMotion ? 0 : Math.floor(Math.max(0, Number(p.t) || 0) / 2);
  const knowledge = clamp(Math.floor(Number(p.iaKnowledge) || 0), 0, 10);
  const ritual = iaRitualState(p);
  return "ia2:" + bucket + ":" + knowledge + ":" + (ritual ? ritual.scene : -1);
}

// --- helpers locales deterministas (duplicados a propósito: cero acoplo) ---
function poly(ctx, pts, fill, ink, lw = 1.6) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (ink) { ctx.lineWidth = lw; ctx.strokeStyle = ink; ctx.lineJoin = "round"; ctx.stroke(); }
}
function pixel(ctx, x, y, size, color, alpha = 1, rot = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = color;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.restore();
}
function ellipseFill(ctx, x, y, rx, ry, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / Math.max(0.1, rx));
  ctx.globalAlpha = clamp01(alpha);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.1, rx), 0, TAU);
  ctx.fill();
  ctx.restore();
}
function star4(ctx, x, y, r, color, alpha = 1) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.38;
    pts.push([x + Math.cos(a) * rad, y + Math.sin(a) * rad]);
  }
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  poly(ctx, pts, color, null);
  ctx.restore();
}
function line(ctx, pts, color, lw, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = clamp01(alpha);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
  ctx.stroke();
  ctx.restore();
}

/** Anillo C: polilínea elíptica que salta la abertura (gapStart..gapEnd). */
function drawRingC(ctx, sig, ring, color, alpha, ink) {
  const steps = 56;
  const from = sig.gapEnd;
  const span = TAU - sig.gapHalf * 2;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + (i / steps) * span;
    pts.push([sig.cx + Math.cos(a) * ring.r, sig.cy + Math.sin(a) * ring.ry]);
  }
  line(ctx, pts, ink, ring.thickness + 2.2, alpha * 0.9); // masa tinta bajo el trazo
  line(ctx, pts, color, ring.thickness, alpha);
  // Extremos redondeados de la C: dos píxeles-pieza, no puntas finas.
  for (const [x, y] of [pts[0], pts[steps]]) pixel(ctx, x, y, ring.thickness * 1.15, color, alpha, Math.PI / 4);
}

/** Mano-tetra: tetraedro flotante sin dedos, una cara luminosa. */
function drawTetra(ctx, x, y, r, open, rot, pal, ink, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.globalAlpha = clamp01(alpha);
  const spread = 0.75 + open * 0.45;
  const top = [0, -r * spread], front = [r * spread, r * 0.72], back = [-r * spread, r * 0.72], mid = [r * 0.12, r * 0.05];
  poly(ctx, [top, front, mid], pal.light, ink, 1.4);
  poly(ctx, [top, mid, back], pal.mid, ink, 1.4);
  poly(ctx, [back, mid, front], pal.shadow, ink, 1.4);
  pixel(ctx, mid[0], mid[1], Math.max(2.2, r * 0.34), pal.glow, 0.9);
  ctx.restore();
}

/** Ventana hexagonal + ojos-píldora asimétricos + boca-cursor `_`. */
function drawWindow(ctx, cx, cy, w, h, mood, boost, pal, ink, t, reduced, blink) {
  const hw = w / 2, hh = h / 2;
  const hex = [
    [cx - hw * 0.55, cy - hh], [cx + hw * 0.55, cy - hh], [cx + hw, cy - hh * 0.25],
    [cx + hw * 0.55, cy + hh], [cx - hw * 0.55, cy + hh], [cx - hw, cy - hh * 0.25],
  ];
  poly(ctx, hex, pal.window, pal.glow, 1.6);
  const lookX = boost.lookX * 2.4, lookY = boost.lookY * 1.8;
  const eyeY = cy - hh * 0.18 + lookY;
  const front = { x: cx + hw * 0.38 + lookX, y: eyeY - 1, w: w * 0.20, h: h * 0.34 };
  const back = { x: cx - hw * 0.38 + lookX, y: eyeY, w: w * 0.17, h: h * 0.30 };
  const pill = (e, scaleY = 1) => {
    const eh = Math.max(1.2, e.h * scaleY * (1 - blink * 0.85));
    ctx.save();
    ctx.fillStyle = pal.glow;
    ctx.beginPath();
    ctx.arc(e.x, e.y - eh / 2 + e.w / 2, e.w / 2, Math.PI, 0);
    ctx.arc(e.x, e.y + eh / 2 - e.w / 2, e.w / 2, 0, Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  if (mood === "off") {
    pixel(ctx, front.x, front.y, 2.4, pal.glow, 0.45);
    pixel(ctx, back.x, back.y, 2.4, pal.glow, 0.45);
  } else if (mood === "sleep") {
    line(ctx, [[back.x - 3, back.y], [back.x + 3, back.y]], pal.glow, 2);
    line(ctx, [[front.x - 3.4, front.y], [front.x + 3.4, front.y]], pal.glow, 2);
  } else if (mood === "glitch") {
    for (const e of [back, front]) {
      line(ctx, [[e.x - 3, e.y - 3], [e.x + 3, e.y + 3]], pal.glow, 2.2);
      line(ctx, [[e.x + 3, e.y - 3], [e.x - 3, e.y + 3]], pal.glow, 2.2);
    }
  } else if (mood === "scan") {
    pill(back, 0.28); pill(front, 0.28);
    const sweepY = reduced ? cy : cy - hh * 0.6 + ((t * 0.9) % (h * 0.7));
    line(ctx, [[cx - hw * 0.8, sweepY], [cx + hw * 0.8, sweepY]], pal.glow, 1.6, 0.55);
  } else if (mood === "curious") {
    pill(front, 1.08);
    ctx.save();
    ctx.strokeStyle = pal.glow; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(back.x, back.y, 3.2, 0, TAU); ctx.stroke();
    ctx.restore();
  } else if (mood === "heart") {
    for (const e of [back, front]) pixel(ctx, e.x, e.y, 5, "#ff9ad5", 0.95, Math.PI / 4);
  } else if (mood === "star") {
    star4(ctx, back.x, back.y, 4.4, pal.glow);
    star4(ctx, front.x, front.y, 5.2, pal.glow);
  } else if (mood === "wow") {
    pill(back, 1.25); pill(front, 1.25);
  } else if (mood === "focus") {
    for (const e of [back, front]) {
      poly(ctx, [[e.x - 3, e.y - 4], [e.x + 3.4, e.y], [e.x - 3, e.y + 4]], pal.glow, null);
    }
  } else {
    pill(back); pill(front); // normal / think / happy
  }
  // Boca-cursor: `_` que respira; feliz = chevrón, focus = `>`, dormida = nada.
  const mouthY = cy + hh * 0.62;
  if (mood === "happy" || mood === "star" || mood === "heart") {
    line(ctx, [[cx - 3.4, mouthY - 1.6], [cx, mouthY + 1.6], [cx + 3.4, mouthY - 1.6]], pal.glow, 2, 0.9);
  } else if (mood === "focus") {
    line(ctx, [[cx - 2.4, mouthY - 3], [cx + 2.8, mouthY], [cx - 2.4, mouthY + 3]], pal.glow, 2, 0.9);
  } else if (mood !== "sleep" && mood !== "off") {
    ctx.save();
    ctx.globalAlpha = clamp01(boost.cursorAlpha);
    ctx.fillStyle = pal.glow;
    ctx.fillRect(cx - 2, mouthY, 4, 1.8);
    ctx.restore();
  }
  void ink;
}

export function drawIA(ctx, pose = {}, R = {}) {
  if (!ctx) return;
  const p = pose || {};
  const form = clamp(Math.floor(Number(p.form) || 0), 0, 4);
  const g = iaGeometry(form);
  const identity = iaFormIdentity(form);
  const pal = identity.palette;
  const ink = (R && typeof R.INK === "string" && R.INK) || pal.ink;
  const st = p.state || "idle";
  const reduced = !!p.reduceMotion;
  const t = reduced ? 0 : (Number(p.t) || 0);
  const boost = iaPoseBoost(p);
  const mood = iaMood(p);
  const glitch = iaGlitch(p);
  const sig = iaSignature(form, p);
  const hands = iaHandTargets(p, form);
  const acting = iaCastActing(p);
  const ritual = iaRitualState(p);
  const dead = st === "dead";
  const knowledge = clamp(Math.floor(Number(p.iaKnowledge) || 0), 0, 10);
  const dy = boost.hover + (dead ? 6 : 0);
  const bodyAlpha = dead ? 0.78 : 1;

  ctx.save();
  ctx.globalAlpha = bodyAlpha;

  // 1) Ancla de suelo: elipse de luz tenue (nunca polvo orgánico).
  const airLift = (st === "jump" || st === "fall" || st === "glide") ? 0.55 : 1;
  ellipseFill(ctx, 0, 0, g.ringR * 0.95 * airLift, 3.2 * airLift, pal.glow, dead ? 0.08 : 0.18);
  if (clamp01(p.land) > 0 && !reduced) {
    const land = clamp01(p.land);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      pixel(ctx, Math.cos(a) * (10 + land * 16), Math.sin(a) * 3, 3, pal.mid, 0.7 * (1 - land));
    }
  }

  // 2) Cortina de columnas de píxeles (Pregunta/Doceava Luz), tras el cuerpo.
  if (form >= 3) {
    for (let col = 0; col < 5; col++) {
      const x = -22 + col * 5.5;
      const len = 4 + Math.floor(iaHash(col * 7 + form) * 5);
      const drift = reduced ? 0 : Math.floor(t / 9 + col * 2) % 3;
      for (let i = 0; i < len; i++) {
        pixel(ctx, x, -78 + (i + drift) * 7, 3.2, pal.mid, 0.16 + 0.1 * (1 - i / len));
      }
    }
  }

  // 3) Grafo de Memoria+: nodos-satélite y aristas gruesas (sin alas).
  const nodes = g.nodeCount
    ? [[-27, -72], [-24, -52], [27, -70], [25, -50]].map(([x, y]) => [x * (0.85 + boost.shardSpread * 0.15), y + dy])
    : [];
  if (nodes.length) {
    const lit = acting ? Math.floor(clamp01(p.cast) * 4) : (ritual ? Math.floor(ritual.phase * 4) : -1);
    nodes.forEach(([x, y], i) => {
      line(ctx, [[g.core[0], g.core[1] + dy], [x, y]], pal.glow, 2.2, i === lit ? 0.95 : 0.35);
      poly(ctx, [[x, y - 5], [x + 4.4, y], [x, y + 5], [x - 4.4, y]], i === lit ? pal.light : pal.mid, ink, 1.4);
    });
  }

  // 4) Cola de píxeles que se disuelve (sustituye propulsor/chispas).
  const tailTop = (g.torso ? g.torso.bottom[1] : g.prism.bottom[1]) + dy;
  for (let i = 0; i < g.tailCount; i++) {
    const k = g.tailCount <= 1 ? 0 : i / (g.tailCount - 1);
    const sway = reduced ? 0 : Math.sin(t * 0.055 - 1.1 - i * 0.55) * (2 + i * 0.7);
    const x = boost.tailLag * k + sway * (st === "run" ? 0.3 : 1);
    const y = tailTop + 4 + k * Math.max(6, -tailTop - 8);
    if (y > 1) continue;
    pixel(ctx, x, y, 5.2 - k * 3.4, i % 3 === 2 ? pal.light : pal.mid, (dead ? 0.25 : 0.85) * (1 - k * 0.75), k * 0.6);
  }

  // 5) Mano/esquirla trasera (antes del rombo).
  drawTetra(ctx, hands.back[0], hands.back[1] + dy, g.handR, hands.back[2], hands.back[3], pal, ink, dead ? 0.7 : 0.95);

  // 6) Torso invertido + rendija de levitación (Escucha en adelante).
  ctx.save();
  ctx.translate(glitch.dx * 0.6, glitch.dy * 0.6); // las piezas sí; ojos/firma no
  if (g.torso) {
    const tf = [g.torso.topFront[0], g.torso.topFront[1] + dy];
    const tb = [g.torso.topBack[0], g.torso.topBack[1] + dy];
    const bot = [g.torso.bottom[0], g.torso.bottom[1] + dy];
    const mid = [(tf[0] + tb[0]) / 2 + 1.5, (tf[1] + tb[1]) / 2];
    poly(ctx, [tb, mid, bot], pal.shadow, ink, 1.6);
    poly(ctx, [mid, tf, bot], form === 4 ? pal.shadow : pal.mid, ink, 1.6);
  }

  // 7) Prisma facetado asimétrico. Doceava Luz: se abre en dos mitades.
  const P = g.prism;
  const squashPt = ([x, y]) => [x * boost.squashX, y * boost.squashY + dy];
  const top = squashPt(P.top), front = squashPt(P.front), bottom = squashPt(P.bottom), back = squashPt(P.back);
  const ridge = [(top[0] + bottom[0]) / 2 + 2, (top[1] + bottom[1]) / 2];
  const openGap = form === 4 ? 2.6 : 0;
  const shift = (pt, dx) => [pt[0] + dx, pt[1]];
  // Faceta trasera (media/sombra) y frontal (luz): nunca simetría de gema.
  poly(ctx, [shift(top, -openGap), shift(ridge, -openGap), shift(bottom, -openGap), back],
    form === 4 ? pal.shadow : pal.mid, ink, 1.8);
  poly(ctx, [shift(top, openGap), front, shift(bottom, openGap), shift(ridge, openGap)],
    form === 4 ? pal.mid : pal.light, ink, 1.8);
  poly(ctx, [shift(ridge, openGap), front, shift(bottom, openGap)],
    form === 4 ? pal.light : pal.mid, null); // plano bajo-frontal
  line(ctx, [shift(top, openGap), shift(ridge, openGap), shift(bottom, openGap)], pal.glow, 2, 0.75);
  ctx.restore();

  // Corona de prismas sin tallo (Pregunta/Doceava Luz).
  if (g.crown) {
    const crownY = form === 3 ? g.top + 8 + dy : P.top[1] + 16 + dy;
    [[-11, 4, 6], [2, -4, 8], [14, 5, 5.5]].forEach(([x, yo, r], i) => {
      const bob = reduced ? 0 : Math.sin(t * 0.05 - i * 0.9) * 1.4 * boost.shardSpread;
      poly(ctx, [[x, crownY + yo - r + bob], [x + r * 0.62, crownY + yo + bob], [x, crownY + yo + r + bob], [x - r * 0.62, crownY + yo + bob]],
        i === 1 ? pal.light : pal.mid, ink, 1.4);
    });
  }

  // Esquirlas orbitantes (Bit/Escucha; en formas altas, satélites menores).
  for (let i = 0; i < g.shardCount; i++) {
    const a = (reduced ? i * 2.4 : t * 0.02 + i * (TAU / Math.max(1, g.shardCount))) + i * 0.7;
    const rad = (g.ringR + 7) * (0.8 + boost.shardSpread * 0.25);
    const x = Math.cos(a) * rad * 0.82;
    const y = (P.top[1] + P.bottom[1]) / 2 + dy + Math.sin(a) * rad * 0.62;
    const r = 3.6 - i * 0.5;
    poly(ctx, [[x, y - r], [x + r * 0.7, y], [x, y + r], [x - r * 0.7, y]], pal.mid, ink, 1.2);
  }

  // 8) Núcleo-diamante en la rendija (estrella en Doceava Luz).
  const coreR = (form === 0 ? 4.2 : 5.2) * (0.8 + boost.coreGlow * 0.55) * (1 + knowledge * 0.03);
  if (form === 4) star4(ctx, g.core[0], g.core[1] + dy, coreR * 1.7, "#ffffff", dead ? 0.4 : 0.95);
  else poly(ctx, [[g.core[0], g.core[1] + dy - coreR], [g.core[0] + coreR * 0.66, g.core[1] + dy],
    [g.core[0], g.core[1] + dy + coreR], [g.core[0] - coreR * 0.66, g.core[1] + dy]], pal.glow, ink, 1.3);

  // 9) Ventana hexagonal: ojos y cursor NUNCA reciben el glitch.
  const winW = (P.front[0] - P.back[0]) * 0.46 * g.eyeScale;
  const winH = (P.bottom[1] - P.top[1]) * 0.42;
  const winCx = (P.front[0] + P.back[0]) / 2 + 2.5;
  const winCy = P.top[1] + (P.bottom[1] - P.top[1]) * 0.34 + dy;
  const autoBlink = reduced || st !== "idle" ? 0 : ((Math.floor(t) % 223) < 5 ? 1 : 0);
  const blink = clamp01(p.blink === undefined ? autoBlink : p.blink);
  drawWindow(ctx, winCx, winCy, winW, winH, mood, boost, pal, ink, t, reduced, blink);

  // 10) Mano-tetra frontal (la que «habla»).
  drawTetra(ctx, hands.front[0], hands.front[1] + dy, g.handR * 1.08, hands.front[2], hands.front[3], pal, ink, dead ? 0.7 : 1);

  // 11) FIRMA: anillo C abierto + píxel huérfano ámbar. Siempre, en todo.
  if (sig.outer) drawRingC(ctx, sig, sig.outer, pal.light, dead ? 0.45 : 0.8, ink);
  drawRingC(ctx, sig, sig, pal.glow, dead ? 0.55 : 0.95, ink);
  // Nodos del anillo encendidos por conocimiento (Escucha+: 0..6; resto, estrellas).
  if (form >= 1) {
    const litNodes = Math.min(6, knowledge);
    for (let i = 0; i < 6; i++) {
      const a = sig.gapEnd + ((i + 0.5) / 6) * (TAU - sig.gapHalf * 2);
      const x = sig.cx + Math.cos(a) * sig.r;
      const y = sig.cy + Math.sin(a) * sig.ry;
      pixel(ctx, x, y, 3.4, i < litNodes ? IA_AMBER : pal.mid, i < litNodes ? 0.95 : 0.4, Math.PI / 4);
    }
  }
  // El píxel huérfano: cuadrado ámbar con núcleo oscuro, en la abertura.
  pixel(ctx, sig.orphan.x, sig.orphan.y, sig.orphan.size, IA_AMBER, sig.orphan.alpha);
  pixel(ctx, sig.orphan.x, sig.orphan.y, sig.orphan.size * 0.42, "#8a4d00", sig.orphan.alpha * 0.85);

  // 12) Diez estrellas de la familia (Doceava Luz) / abrazo U en formas bajas.
  const starCount = form === 4 ? 10 : (acting && acting.slot === 3 ? 5 : 0);
  for (let i = 0; i < starCount; i++) {
    const base = sig.gapEnd + ((i + 0.5) / starCount) * (TAU - sig.gapHalf * 2);
    const a = base + (reduced ? 0 : Math.sin(t * 0.03 + i) * 0.05);
    const rr = sig.outer ? sig.outer.r : sig.r + 8;
    const ry = sig.outer ? sig.outer.ry : sig.ry + 4;
    star4(ctx, sig.cx + Math.cos(a) * rr, sig.cy + Math.sin(a) * ry, 3.6, IA_FAMILY_STARS[i % 10], dead ? 0.4 : 0.95);
  }

  // 13) Flourishes: «Recompila» (check-píxel) y «Pregunta» (? de píxeles).
  if (ritual && ritual.alpha > 0.02) {
    if (ritual.scene === 0) {
      const x = P.front[0] + 8, y = P.top[1] + 10 + dy;
      pixel(ctx, x, y + 3, 4, pal.glow, ritual.alpha);
      pixel(ctx, x + 4, y, 4, pal.glow, ritual.alpha);
      pixel(ctx, x + 8, y - 4, 4, pal.glow, ritual.alpha);
    } else {
      const q = [[0, -8], [5, -10], [8, -6], [5, -2], [2, 1], [2, 5], [2, 10]];
      const qx = P.front[0] + 12, qy = (P.top[1] + P.bottom[1]) / 2 + dy;
      q.forEach(([x, y], i) => pixel(ctx, qx + x, qy + y, 4.2, i === q.length - 1 ? IA_AMBER : pal.glow, ritual.alpha * (0.55 + 0.45 * Math.sin(ritual.phase * Math.PI))));
    }
  }
  // Rest: `z` de tres píxeles (sin texto). Celebración: lluvia de píxeles.
  if (st === "rest") {
    const rise = reduced ? 0 : (Math.floor(t / 6) % 8);
    [[0, 0], [4, 0], [1, 4], [0, 8], [4, 8]].forEach(([x, y]) =>
      pixel(ctx, P.front[0] + 6 + x, P.top[1] + 14 + dy + y - rise, 3.2, pal.mid, 0.75));
  }
  if (boost.celebrate && !reduced) {
    for (let i = 0; i < 12; i++) {
      const x = -30 + iaHash(i * 13 + 5) * 60;
      const y = -110 + ((Math.floor(t * 1.4) + i * 17) % 100);
      pixel(ctx, x, y, 3.4, i % 4 === 0 ? IA_AMBER : pal.glow, 0.75, i * 0.4);
    }
  }
  // Attack: estallido de píxeles cuadrados (no chispas).
  if (st === "attack" && clamp01(p.atk) >= 0.35) {
    const ext = Math.sin(((clamp01(p.atk) - 0.35) / 0.65) * Math.PI);
    for (let i = 0; i < 5; i++) {
      const a = -0.7 + i * 0.35;
      pixel(ctx, hands.front[0] + Math.cos(a) * (8 + ext * 10), hands.front[1] + dy + Math.sin(a) * (8 + ext * 10),
        3.6, i === 2 ? IA_AMBER : pal.glow, ext * 0.9, a);
    }
  }

  // 14) Rebanadas de glitch: alfa acotada, sin inversión ni blanco total.
  if (glitch.sliceAlpha > 0) {
    const w = g.width;
    ctx.save();
    ctx.globalAlpha = glitch.sliceAlpha;
    ctx.fillStyle = pal.glow;
    ctx.fillRect(-w / 2 + glitch.dx * 2, winCy + 14, w, 3);
    ctx.fillStyle = pal.shadow;
    ctx.fillRect(-w / 2 - glitch.dx * 2, sig.cy - 6, w, 2.6);
    ctx.restore();
  }

  ctx.restore();
}

export default { id: "ia", draw: drawIA, cacheKey: iaCacheKey };
