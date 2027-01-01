// Nácar · medusa viva: campana + falda de tentáculos + núcleo-perla.
// «La luz que el Eco no pudo copiar»: el corazón visible es su firma; ningún
// otro héroe lo tiene. Doble contorno siempre (tinta abisal fuera, rim neón
// dentro) para leerse sobre arena, agua y gruta sin cambiar de paleta.
// Sea stars belong to her attacks, never her body.
// Destino en el repo: characters/art/nacar.js (sustitución completa).
import { NACAR_FORMS_ID, nacarPoseBoost } from "../nacar-revolution.js";
import { cachedGradient } from "../../systems/canvas-gradient-cache.js";

const TAU = Math.PI * 2;
export const NACAR_FORMS = Object.freeze([
 {name:'Gota de Luna',rx:19,ry:17,top:-54,tendrils:4,length:16,frills:0,hue:'#ffe18d'},
 {name:'Medusa de Nácar',rx:31,ry:16,top:-70,tendrils:8,length:39,frills:7,hue:'#9de3ef'},
 {name:'Medusa Brújula',rx:24,ry:32,top:-100,tendrils:6,length:49,frills:4,hue:'#a0edcc'},
 {name:'Medusa Aurora',rx:41,ry:25,top:-111,tendrils:14,length:55,frills:11,hue:'#d9bcf0'},
 {name:'Reina Abisal',rx:48,ry:30,top:-128,tendrils:18,length:66,frills:13,hue:'#b3eeea'}
].map(Object.freeze));
// Compatibilidad: pares [rim, acento] derivados de la paleta firma.
export const NACAR_NEON = Object.freeze(
  NACAR_FORMS_ID.map((f) => Object.freeze([f.palette.rim, f.palette.accent])));
const CORE_R = [8, 7.5, 8, 9.5, 11]; // forma 0: ≈40 % de la campana
const clamp = (n, a, b) => Math.max(a, Math.min(b, Number(n) || 0));
const hash = (i) => (((i + 1) * 2654435761) >>> 0) % 1000 / 1000; // fase por tentáculo
const oval = (c, x, y, rx, ry, col, rot = 0) => {
  c.fillStyle = col; c.beginPath();
  c.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), rot, 0, TAU); c.fill();
};

export function drawSeaStar(c, x, y, size = 10, t = 0, col = '#f6cfaa') {
  c.save(); c.translate(x, y); c.rotate(t); c.fillStyle = col;
  c.strokeStyle = '#593d65'; c.lineWidth = 1.2; c.lineJoin = 'round';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5, r = size * (i % 2 ? .48 : 1);
    c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  c.closePath(); c.fill(); c.stroke();
  oval(c, -size * .2, -size * .04, 1.2, 1.8, '#323b58');
  oval(c, size * .2, -size * .04, 1.2, 1.8, '#323b58');
  c.restore();
}

// Halo cacheado por (color, radio en múltiplos de 8): se estampa centrado
// en el origen tras trasladar, así un solo gradiente sirve a todas las
// posiciones. Presupuesto: ≤4 gradientes por forma, 0 nuevos en régimen.
function glow(c, x, y, r, color, alpha) {
  if (!c.createRadialGradient || alpha <= 0) return;
  const bucket = Math.max(8, Math.round(r / 8) * 8);
  c.save(); c.translate(x, y); c.globalAlpha = clamp(alpha, 0, 1);
  c.fillStyle = cachedGradient(c, `nacar-glow:${color}:${bucket}`, () => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, bucket);
    g.addColorStop(0, color + 'b8'); g.addColorStop(.38, color + '49');
    g.addColorStop(1, color + '00'); return g;
  });
  c.fillRect(-bucket, -bucket, bucket * 2, bucket * 2); c.restore();
}

// Cuerpo saturado y oscuro en la base; la luz casi blanca ya no vive aquí,
// vive en el núcleo. Gradiente cacheado por forma (coords en espacio de la
// campana: el squash de cada frame lo deforma, que es lo que queremos).
function glass(c, d, pal, f, hurt) {
  if (!c.createLinearGradient) return hurt ? '#8d8d96' : pal.body;
  return cachedGradient(c, `nacar-bell:${f}:${hurt ? 1 : 0}`, () => {
    const g = c.createLinearGradient(-d.rx * .35, -d.ry, d.rx * .4, d.ry * .67);
    g.addColorStop(0, hurt ? '#a9a9b2' : pal.bodyLight);
    g.addColorStop(.48, hurt ? '#7d7d88' : pal.body);
    g.addColorStop(1, hurt ? '#55555f' : pal.ink);
    return g;
  });
}

// Perfiles de campana por forma (se conservan los 5 de ohana-825):
// gota, paraguas, brújula puntiaguda, aletas aurora, corona festoneada.
function bellPath(c, f, w, h) {
  c.beginPath(); c.moveTo(-w, h * .48);
  if (f === 0) {
    c.bezierCurveTo(-w * 1.12, -h * .35, -w * .2, -h * .66, -w * .13, -h);
    c.bezierCurveTo(w * .22, -h * .82, w * 1.18, -h * .3, w, h * .48);
  } else if (f === 1) {
    c.bezierCurveTo(-w * .92, -h * .8, -w * .47, -h * 1.12, 0, -h);
    c.bezierCurveTo(w * .51, -h * .98, w * .96, -h * .63, w, h * .48);
  } else if (f === 2) {
    c.quadraticCurveTo(-w * .78, -h * .51, 0, -h);
    c.quadraticCurveTo(w * .74, -h * .64, w, h * .48);
  } else if (f === 3) {
    c.quadraticCurveTo(-w * 1.02, -h * .17, -w * 1.07, -h * .54);
    c.bezierCurveTo(-w * .82, -h * .4, -w * .58, -h * .94, 0, -h);
    c.bezierCurveTo(w * .58, -h * .94, w * .82, -h * .4, w * 1.07, -h * .54);
    c.quadraticCurveTo(w * 1.02, -h * .17, w, h * .48);
  } else {
    c.bezierCurveTo(-w * 1.03, -h * .45, -w * .76, -h * .89, -w * .44, -h * .82);
    c.quadraticCurveTo(-w * .18, -h * .74, 0, -h);
    c.quadraticCurveTo(w * .18, -h * .74, w * .44, -h * .82);
    c.bezierCurveTo(w * .76, -h * .89, w * 1.03, -h * .45, w, h * .48);
  }
  const scallops = [3, 8, 4, 9, 11][f];
  for (let i = scallops; i > 0; i--) {
    const a = -w + 2 * w * i / scallops, b = a - 2 * w / scallops;
    c.quadraticCurveTo((a + b) / 2, h * (f === 2 ? .73 : .85), b, h * .48);
  }
  c.closePath();
}

// Tres familias de tentáculos, no 18 líneas iguales:
//  farolillo (corto, esfera luminosa: «luz de posición», cuenta perlas)
//  cinta     (ancha, translúcida, ondulación lenta: volumen y silueta)
//  látigo    (largo, fino, cnidocitos que brillan al pasar la onda)
// Fase y rigidez por hash de índice: nada de seno global sincronizado.
function tentacleKind(f, i, total) {
  const lanterns = NACAR_FORMS_ID[f].lanterns;
  for (let j = 0; j < lanterns; j++)
    if (i === Math.round((j + .5) * total / lanterns - .5)) return 'lantern';
  return i % 2 ? 'ribbon' : 'whip';
}

function tentacles(c, d, pal, f, t, hem, boost, drag, current, reduced) {
  const spread = [.62, .90, 1.28, 1.13, .94][f] * (1 + boost.tentacleLag * -.25);
  c.lineCap = 'round';
  for (let i = 0; i < d.tendrils; i++) {
    const kind = tentacleKind(f, i, d.tendrils);
    const k = d.tendrils > 1 ? 2 * i / (d.tendrils - 1) - 1 : 0;
    const phase = hash(i + f * 31) * TAU;
    const stiff = kind === 'whip' ? .32 : kind === 'ribbon' ? .14 : .22;
    const start = k * d.rx * .8;
    const taper = f === 2 ? .72 + Math.abs(k) * .28 : .69 + .29 * Math.cos(k * 1.6);
    let length = d.length * taper * (kind === 'lantern' ? .62 : kind === 'ribbon' ? .92 : 1.08);
    if (f === 3 && kind === 'ribbon') length *= 1.6; // cortinas aurora
    length *= 1 + boost.tentacleLag * .16 + current * .06 - boost.rest * .18;
    const sway = reduced ? 0
      : Math.sin(t * (.045 + stiff * .09) + phase) * (3 + stiff * 14) + drag;
    const curl = boost.rest * (i % 2 ? 1 : -1) * 9; // espirales sueltas en descanso
    const tip = start * spread + sway + curl;
    const cA = start + sway * .12, cB = tip - sway * .44 + current * k * 9 - curl * .6;
    const y0 = hem - 3, y1 = hem + length * .37, y2 = hem + length * .78, y3 = hem + length;
    if (kind === 'ribbon') {
      const wdt = 3.2 + f * .7;
      c.fillStyle = pal.bodyLight + '66'; c.beginPath();
      c.moveTo(start - wdt, y0);
      c.bezierCurveTo(cA - wdt, y1, cB - wdt * .6, y2, tip, y3);
      c.bezierCurveTo(cB + wdt * .6, y2, cA + wdt, y1, start + wdt, y0);
      c.closePath(); c.fill();
      c.strokeStyle = pal.rim + '88'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(start, y0);
      c.bezierCurveTo(cA, y1, cB, y2, tip, y3); c.stroke();
    } else {
      c.strokeStyle = kind === 'lantern' ? pal.bodyLight : pal.body;
      c.lineWidth = kind === 'lantern' ? 2.4 : 1.5;
      c.beginPath(); c.moveTo(start, y0);
      c.bezierCurveTo(cA, y1, cB, y2, tip, y3); c.stroke();
      if (kind === 'whip') { // cnidocitos: la onda viajera los enciende
        for (let j = 1; j <= 3; j++) {
          const u = j / 4, v = 1 - u;
          const px = v ** 3 * start + 3 * v * v * u * cA + 3 * v * u * u * cB + u ** 3 * tip;
          const py = v ** 3 * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u ** 3 * y3;
          const lit = reduced ? .5 : .5 + .5 * Math.sin(t * .11 - u * 5 + phase);
          c.globalAlpha = .25 + lit * .75 * clamp(boost.glow, 0, 1);
          oval(c, px, py, 1.1, 1.4, pal.accent); c.globalAlpha = 1;
        }
      } else { // farolillo: ola de luz viajera, sincronizada con el HUD de perlas
        const wave = reduced ? .7 : .53 + .47 * Math.sin(t * .093 - i * .63);
        glow(c, tip, y3, 8 + f, pal.rim, (.35 + .45 * wave) * clamp(boost.glow, 0, 1));
        oval(c, tip, y3, 2.4 + f * .25, 2.7 + f * .25, pal.ink);
        oval(c, tip, y3, 1.8 + f * .25, 2.1 + f * .25, wave > .55 ? pal.core : pal.rim);
      }
    }
  }
}

// Brazos orales: sus manos expresivas. Acaban en «manitas» de 3 lóbulos.
// oralArms: -1 cruzados (descanso) · 0 neutros · 1 «ven» (provocación) · 2 en alto.
function oralArms(c, d, pal, hem, t, boost, reduced) {
  c.lineCap = 'round';
  for (const side of [-1, 1]) {
    const mode = boost.oralArms;
    const beckon = mode > 0 && mode < 2 && !reduced
      ? Math.sin(t * .28) * 4 * mode : 0; // se enrosca dos veces: «ven, ven»
    const x0 = side * d.rx * .16, y0 = hem - 4;
    const reach = d.length * .42;
    let hx, hy;
    if (mode >= 2) { hx = side * d.rx * .95; hy = hem - d.ry * 1.15; }
    else if (mode > 0) { hx = side * d.rx * .72 + beckon; hy = hem + reach * .55; }
    else if (mode < 0) { hx = -side * d.rx * .34; hy = hem + reach * .62; } // cruzados
    else { hx = side * d.rx * .38; hy = hem + reach; }
    c.strokeStyle = pal.body; c.lineWidth = 4.6;
    c.beginPath(); c.moveTo(x0, y0);
    c.quadraticCurveTo(side * d.rx * .5, hem + reach * .4, hx, hy); c.stroke();
    c.strokeStyle = pal.rim + '99'; c.lineWidth = 1.2; c.stroke();
    for (let j = -1; j <= 1; j++) // manita de 3 lóbulos
      oval(c, hx + j * 3.4, hy + Math.abs(j) * 1.6, 2.3, 2.9, pal.bodyLight);
    oval(c, hx, hy - 1, 1.4, 1.7, pal.core);
  }
}

// Rasgo de silueta único por forma, legible en negro.
function crest(c, d, pal, f, t, cy, boost, reduced) {
  if (f === 2) { // aguja-faro que gira buscando el norte
    const a = reduced ? -.3 : Math.sin(t * .021) * .55;
    const tipX = Math.sin(a) * 15, tipY = d.top - 9 + Math.abs(Math.sin(a)) * 3;
    c.strokeStyle = pal.ink; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, d.top + 8); c.lineTo(tipX, tipY); c.stroke();
    glow(c, tipX, tipY, 9, pal.accent, .7 * clamp(boost.glow, 0, 1));
    oval(c, tipX, tipY, 3, 3.6, pal.core);
  } else if (f === 4) { // corona de 11 puntas: la undécima luz, en silueta
    for (let i = 0; i < 11; i++) {
      const u = 2 * i / 10 - 1;
      const bx = u * d.rx * .86, by = cy - d.ry * (.62 + .3 * (1 - Math.abs(u)));
      const tipY = by - 7 - (1 - Math.abs(u)) * 8;
      c.strokeStyle = pal.ink; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(bx, by + 5); c.lineTo(bx, tipY); c.stroke();
      c.strokeStyle = pal.rim; c.lineWidth = 1.4; c.stroke();
      oval(c, bx, tipY, 2.2, 2.8, i % 2 ? pal.core : pal.accent);
    }
    // 5 perlas orbitando la campana: su sello, en miniatura.
    for (let i = 0; i < 5; i++) {
      const a = (reduced ? 0 : t * .03) + i * TAU / 5;
      const px = Math.cos(a) * d.rx * 1.22, py = cy - d.ry * .25 + Math.sin(a) * d.ry * .62;
      glow(c, px, py, 8, pal.rim, .55 * clamp(boost.glow, 0, 1));
      oval(c, px, py, 3, 3.4, pal.core);
      oval(c, px - 1, py - 1.2, 1, 1.2, '#ffffff');
    }
  } else if (f === 3) { // velo aurora tras las aletas
    for (const side of [-1, 1]) {
      c.strokeStyle = pal.accent + 'aa'; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(side * d.rx * .8, cy - d.ry * .5);
      c.bezierCurveTo(side * d.rx * 1.25, cy, side * d.rx * .9, cy + d.ry * 1.2,
        side * d.rx * 1.1, cy + d.ry * 1.9 + (reduced ? 0 : Math.sin(t * .05 + side) * 4));
      c.stroke();
    }
  }
}

function face(c, p, d, pal, f, t, boost) {
  const x = d.rx * .29, y = d.ry * .16;
  const hurt = p.state === 'hurt' || p.hurt > .6;
  const glad = boost.celebrate > 0 || p.nacarWelcome?.greet > .3;
  const rest = boost.rest > .45;
  const blink = hurt || p.blink > .65 || (!p.reduceMotion && Math.sin(t * .027 + f) > .997);
  const gaze = clamp((p.look?.x || 0) * 2, -2.4, 2.4);
  for (const side of [-1, 1]) {
    const ex = side * x;
    const wink = side > 0 && boost.wink > .45; // guiño de la provocación
    if (blink || glad || rest || wink) {
      c.strokeStyle = pal.ink; c.lineWidth = 2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ex - 3.4, y);
      // descanso: ojos en «u»; victoria/guiño: arco feliz; daño: apretados
      c.quadraticCurveTo(ex, y + (rest ? 4.2 : hurt ? 1 : -4), ex + 3.4, y); c.stroke();
    } else {
      oval(c, ex, y, f === 0 ? 5 : 4 + f * .39, f === 0 ? 6.9 : 5.8 + f * .4, '#fff8e9');
      oval(c, ex + gaze, y + .35, f === 0 ? 3.5 : 2.7 + f * .23,
        f === 0 ? 5 : 4 + f * .3, pal.ink); // iris tinta, pupila que mira
      oval(c, ex + gaze, y + .35, 1.5, 2, pal.bodyLight);
      oval(c, ex + gaze - .9, y - 1.6, 1.1, 1.3, pal.core);
    }
    // Mejillas de bioluminiscencia, no rubor rosa genérico.
    c.globalAlpha = .35 + .4 * clamp(boost.glow, 0, 1);
    oval(c, side * d.rx * .52, y + 6, 3.2 + f * .28, 1.7, pal.accent);
    c.globalAlpha = 1;
  }
  c.strokeStyle = pal.ink; c.lineWidth = 1.5; c.lineCap = 'round';
  const swim = (p.state === 'run' || p.state === 'jump') && Math.abs(p.nacarStroke || 0) > .3;
  if (swim) { c.beginPath(); c.arc(0, y + 5, 2.6, 0, TAU); c.stroke(); } // «o»: sopla
  else {
    c.beginPath();
    c.arc(0, y + 4, boost.taunt > .45 ? 3.4 : 2.7,
      hurt ? 3.22 : .18, hurt ? 6.15 : Math.PI - .18);
    c.stroke();
  }
}

// Burbuja-perla del descanso: sube cada 2,4 s y estalla en una «z» de espuma.
function restBubble(c, d, pal, cy, t, boost, reduced) {
  if (boost.rest < .3) return;
  const k = reduced ? .45 : (t % 144) / 144;
  const bx = d.rx * .55 + Math.sin(k * 9) * 3, by = cy - d.ry - 4 - k * 26;
  c.globalAlpha = boost.rest * (k > .88 ? (1 - k) / .12 : 1);
  c.strokeStyle = pal.rim; c.lineWidth = 1.4;
  c.beginPath(); c.arc(bx, by, 2.5 + k * 4, 0, TAU); c.stroke();
  oval(c, bx - 1.6, by - 2, 1.1, 1.5, pal.core);
  if (k > .8 && c.fillText) {
    c.fillStyle = pal.core; c.font = 'bold 11px sans-serif';
    c.fillText('z', bx + 5, by - 4);
  }
  c.globalAlpha = 1;
}

function castLights(c, p, d, pal, cy, boost) {
  const strength = clamp(p.cast, 0, 1);
  if (strength < .12 || p.castSlot < 0 || p.castSlot > 2) return;
  c.save(); c.globalAlpha = .42 + strength * .48;
  if (p.castSlot === 0) { // perla que nace del núcleo
    glow(c, d.rx * .8, cy, 16, pal.rim, .8);
    oval(c, d.rx * .8, cy, 3.4, 3.8, pal.core);
  } else if (p.castSlot === 1) {
    for (let i = 0; i < 2; i++) {
      const k = (strength + i * .22) % 1;
      c.strokeStyle = i ? pal.core : pal.rim; c.lineWidth = 2 - i * .8;
      c.beginPath();
      c.ellipse(0, cy + 4, d.rx * (1.02 + k * .3), d.ry * (.66 + k * .35), 0, .1, Math.PI - .1);
      c.stroke();
    }
  } else {
    for (let i = 0; i < 3; i++)
      drawSeaStar(c, (i - 1) * d.rx * .56, cy + d.ry * .82 + (i % 2) * 4,
        2.6 + strength, 0, pal.accent);
  }
  c.restore();
}

function draw(c, p = {}) {
  const f = Math.round(clamp(p.form, 0, 4)), d = NACAR_FORMS[f];
  const pal = NACAR_FORMS_ID[f].palette;
  const reduced = !!p.reduceMotion, t = reduced ? 0 : clamp(p.t, 0, 1e8);
  const boost = nacarPoseBoost({ ...p, t });
  const hurt = p.state === 'hurt' || p.hurt > .6;
  const vertical = clamp(p.vy, -1, 1), speed = clamp(p.speed, 0, 1.4);
  const current = reduced ? 0 : clamp(p.nacarCurrent, -1.5, 1.5);
  const welcome = reduced ? 0 : clamp(p.nacarWelcome?.float, 0, 1);
  const cy = d.top + d.ry + 2, hem = cy + d.ry * .55;
  c.save();
  // Deriva vertical asimétrica: sube rápido, baja flotando (propulsión real).
  const bob = reduced ? 0 : Math.sin(t * .0654) * 2.4 + Math.sin(t * .0654 * 2) * .8;
  c.translate(0, bob - welcome * 4 + boost.rest * 3);
  c.rotate(reduced ? 0 : boost.lean + vertical * .1 + Math.sin(t * .024) * .02);
  glow(c, 0, cy, d.rx * 1.6 + 10, pal.rim,
    (.34 + boost.corePulse * .3) * clamp(boost.glow, 0, 1.3));
  tentacles(c, d, pal, f, t, hem, boost,
    reduced ? 0 : vertical * (4 + f * 1.6) - speed * 5, current, reduced);
  oralArms(c, d, pal, hem, t, boost, reduced);
  crest(c, d, pal, f, t, cy, boost, reduced);
  castLights(c, p, d, pal, cy, boost);
  // ---- Campana de cristal con volumen ----
  c.save();
  c.translate(0, cy); c.scale(boost.squashX, boost.squashY);
  bellPath(c, f, d.rx, d.ry);
  c.fillStyle = glass(c, d, pal, f, hurt); c.fill();
  c.save(); bellPath(c, f, d.rx, d.ry); c.clip();
  // Pared interior desplazada: grosor de vidrio.
  c.save(); c.translate(0, 3); c.scale(.9, .9);
  bellPath(c, f, d.rx, d.ry);
  c.fillStyle = pal.bodyLight + '2e'; c.fill(); c.restore();
  // Gónadas en trébol (Aurelia real) alrededor del núcleo.
  const coreY = -d.ry * .18;
  for (let i = 0; i < 4; i++) {
    const a = i * TAU / 4 + Math.PI / 4;
    c.globalAlpha = .5 * clamp(boost.glow, 0, 1) + .12;
    oval(c, Math.cos(a) * d.rx * .34, coreY + Math.sin(a) * d.ry * .34,
      d.rx * .24, d.ry * .3, hurt ? '#9a9aa4' : pal.accent, a);
  }
  c.globalAlpha = 1;
  // Canales radiales: nervios de luz núcleo→falda. Al lanzar, la onda viaja.
  const channels = 4 + f;
  for (let i = 0; i < channels; i++) {
    const a = Math.PI * (.12 + .76 * i / (channels - 1));
    const ex = Math.cos(a) * d.rx * .92, ey = Math.sin(a) * d.ry * .52;
    const lit = boost.channelWave > 0
      ? Math.max(0, 1 - Math.abs(boost.channelWave - .55) * 2.4) : 0;
    c.strokeStyle = pal.rim; c.lineWidth = 1.1 + lit * 1.4;
    c.globalAlpha = (.22 + lit * .78) * clamp(boost.glow, 0, 1);
    c.beginPath(); c.moveTo(0, coreY);
    c.quadraticCurveTo(ex * .45, coreY + (ey - coreY) * .4, ex, ey); c.stroke();
  }
  c.globalAlpha = 1;
  // Núcleo-perla: siempre opaco, siempre lo más brillante del sprite.
  const coreR = CORE_R[f] * (1 + boost.corePulse * .18);
  glow(c, 0, coreY, coreR * 3.2, pal.core,
    (.45 + boost.corePulse * .45) * clamp(boost.glow, 0, 1.2));
  oval(c, 0, coreY, coreR, coreR * 1.08, pal.ink);
  c.globalAlpha = hurt ? .45 + boost.corePulse * .55 : 1;
  oval(c, 0, coreY, coreR - 1.4, (coreR - 1.4) * 1.08, pal.core);
  c.globalAlpha = 1;
  oval(c, -coreR * .34, coreY - coreR * .42, coreR * .3, coreR * .42, '#ffffff');
  // Media luna especular fija arriba-izquierda: no parpadea.
  c.strokeStyle = '#ffffff'; c.globalAlpha = .8; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.arc(-d.rx * .18, -d.ry * .3, d.rx * .52, Math.PI * 1.05, Math.PI * 1.55);
  c.stroke(); c.globalAlpha = 1;
  if (hurt) { c.fillStyle = '#6d6d78'; c.globalAlpha = .34; // se apaga, no sangra rojo
    c.fillRect(-d.rx * 1.2, -d.ry * 1.2, d.rx * 2.4, d.ry * 2.4); c.globalAlpha = 1; }
  face(c, p, d, pal, f, t, boost);
  c.restore(); // fin clip
  // Doble contorno: tinta fuera (fondos claros), rim dentro (fondos oscuros).
  bellPath(c, f, d.rx, d.ry);
  c.strokeStyle = pal.ink; c.lineWidth = 2.8; c.lineJoin = 'round'; c.stroke();
  c.save(); c.scale(.94, .94); bellPath(c, f, d.rx, d.ry);
  c.strokeStyle = pal.rim; c.lineWidth = 1.5;
  c.globalAlpha = .55 + .45 * clamp(boost.glow, 0, 1); c.stroke(); c.restore();
  // Falda muscular: onda viajera, fase por festón (no todos a la vez).
  const scallops = [3, 8, 4, 9, 11][f];
  c.strokeStyle = pal.rim; c.lineWidth = 1.6; c.lineCap = 'round';
  for (let i = 0; i < scallops; i++) {
    const x0 = -d.rx + 2 * d.rx * i / scallops, x1 = -d.rx + 2 * d.rx * (i + 1) / scallops;
    const lift = reduced ? 0 : Math.sin(t * .09 - i * .9) * 2.2 * boost.bellOpen;
    c.globalAlpha = .5 + .5 * clamp(boost.glow, 0, 1);
    c.beginPath(); c.moveTo(x0, d.ry * .48);
    c.quadraticCurveTo((x0 + x1) / 2, d.ry * .85 + lift, x1, d.ry * .48); c.stroke();
  }
  c.globalAlpha = 1;
  c.restore(); // fin campana
  restBubble(c, d, pal, cy, t, boost, reduced);
  if (boost.celebrate > 0 && !reduced) // estela de perlas que quedan flotando
    for (let i = 0; i < 5; i++) {
      const k = (t * .012 + i / 5) % 1;
      c.globalAlpha = (1 - k) * .8;
      oval(c, Math.sin(k * TAU + i) * d.rx * .7, hem + 8 + k * 34, 2.2, 2.6, pal.core);
    }
  c.globalAlpha = 1;
  c.restore();
}

export default { id: 'nacar', draw, cacheKey: p => p.reduceMotion ? 'jelly:still' :
  'jelly:' + Math.floor((p.t || 0) / 2) + ':' + (p.state || 'idle') + ':' +
  Math.round((p.flourish || 0) * 8) + ':' + (p.flourishN || 0) + ':' +
  (p.nacarStroke || 0) + ':' + Math.round((p.nacarCurrent || 0) * 8) };
