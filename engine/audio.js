// ============================================================================
// AUDIO · efectos sintetizados con WebAudio (sin ficheros)
// sfx(nombre) toca un efecto. setMuted(bool) silencia todo (lo llama game.js).
// Cada efecto es una pequeña "receta" de osciladores, ruido y envolventes.
// ============================================================================
import { createCuernoBank, createHoofGate, playCompasNote, playCuernoMotif } from "./cuerno-audio.js"; // ohana-842
let ctx = null, master = null, noiseBuf = null, muted = false;
const lastPlay = new Map(); // anti-spam por efecto
let audioUnlocked = false;
// Only invoke from a trusted player gesture, never from startup or a timer.
export function unlockAudioFromGesture() {
  audioUnlocked = true;
  if (ctx?.state === "suspended") {
    try { ctx.resume()?.catch(() => {}); } catch (_) {}
  }
}
if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("pointerdown", unlockAudioFromGesture, { capture: true });
  window.addEventListener("keydown", unlockAudioFromGesture, { capture: true });
}


function ac() {
  if (!audioUnlocked) return null;
  if (!ctx) {
    const host = typeof window === "undefined" ? null : window;
    const AC = host && (host.AudioContext || host.webkitAudioContext);
    if (!AC) return null;
    try {
      const audioCtx = new AC();
      const comp = audioCtx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.knee.value = 18; comp.ratio.value = 4;
      const masterNode = audioCtx.createGain();
      masterNode.gain.value = 0.9;
      masterNode.connect(comp); comp.connect(audioCtx.destination);
      const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * 1.2, audioCtx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      ctx = audioCtx;
      master = masterNode;
      noiseBuf = buffer;
    } catch (_) {
      ctx = master = noiseBuf = null;
      return null;
    }
  }
  if (ctx.state === "suspended") {
    try { ctx.resume()?.catch(() => {}); } catch (_) {}
  }
  return ctx;
}

export function setMuted(on) {
  muted = !!on;
  if (master) master.gain.value = muted ? 0 : 0.9;
}
export function isMuted() { return muted; }
/** Contexto y bus maestro compartidos (lo usa engine/music.js). */
export function audioGraph() { const a = ac(); return a ? { ctx: a, master, noiseBuf } : null; }

// --- primitivas -------------------------------------------------------------
/** Tono con barrido de frecuencia. at = retardo (s). */
function tone(f0, f1, dur, vol, wave = "sine", at = 0, opt = {}) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + at;
  const o = a.createOscillator(), g = a.createGain();
  o.type = wave;
  o.frequency.setValueAtTime(f0, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  if (opt.detune) o.detune.value = opt.detune;
  const atk = opt.attack || 0.005;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (opt.vibrato) {
    const lfo = a.createOscillator(), lg = a.createGain();
    lfo.frequency.value = opt.vibrato; lg.gain.value = f0 * 0.03;
    lfo.connect(lg); lg.connect(o.frequency); lfo.start(t); lfo.stop(t + dur);
  }
  node.connect(g); g.connect(master);
  o.start(t); o.stop(t + dur + 0.02);
}

/** Ráfaga de ruido filtrado (golpes, viento, chisporroteo). */
function noise(dur, vol, at = 0, opt = {}) {
  const a = ac(); if (!a) return;
  const t = a.currentTime + at;
  const s = a.createBufferSource(); s.buffer = noiseBuf;
  const f = a.createBiquadFilter();
  f.type = opt.type || "bandpass";
  f.frequency.setValueAtTime(opt.f0 || 1200, t);
  if (opt.f1) f.frequency.exponentialRampToValueAtTime(opt.f1, t + dur);
  f.Q.value = opt.q || 1;
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + (opt.attack || 0.005));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master);
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
}

/** Arpegio de notas (Hz). */
function arp(notes, step, dur, vol, wave = "triangle", at = 0) {
  notes.forEach((n, i) => tone(n, 0, dur, vol, wave, at + i * step));
}
/** Acorde (varias notas a la vez, con brillo). */
function chord(notes, dur, vol, wave = "triangle", at = 0) {
  notes.forEach((n) => { tone(n, 0, dur, vol, wave, at, { attack: 0.02 }); tone(n * 2, 0, dur * 0.7, vol * 0.25, "sine", at, { attack: 0.02 }); });
}
const N = (semi) => 440 * Math.pow(2, semi / 12); // semitonos desde La4
/** Llamada suprema (U): firma corta por héroe; la cinemática añade `supreme`. */
function heroCall(root, wave = "triangle", steps = [0, 4, 7]) {
  return () => {
    arp(steps.map((s) => N(root + s)), 0.06, 0.3, 0.055, wave);
    tone(N(root + 12), 0, 0.55, 0.045, "sine", 0.2);
    noise(0.45, 0.028, 0, { f0: 600, f1: 3200, q: 1 });
  };
}
/** Poderes I/P (`<héroe>_ascend` / `<héroe>_finale`): subida y remate. */
function heroPower(root, finale = false, wave = "triangle") {
  return () => {
    arp([0, 4, 7, ...(finale ? [12] : [])].map((s) => N(root + s)), 0.055, 0.26, 0.05, wave);
    noise(finale ? 0.7 : 0.4, 0.035, 0.05, { f0: 500, f1: finale ? 4200 : 2600, q: 0.9 });
    if (finale) chord([N(root + 12), N(root + 16), N(root + 19)], 1.1, 0.05, "triangle", 0.24);
    else tone(N(root + 12), N(root + 19), 0.22, 0.035, "sine", 0.17);
  };
}

// --- banco de efectos ---------------------------------------------------------
// ohana-842 · Kit de Cuerno desmudo en Sol (motivo Sol–Si–Re, corrección
// N() −9 semitonos del módulo puro). gallop va con prrrf:false: el resoplido
// ya suena como rainbowPuff al activarse la cornada (cuerno-kit), no duplicar.
const CUERNO_BANK_RAW = createCuernoBank({ tone, noise, arp, chord, N },
  { hoofGate: createHoofGate(), now: () => performance.now() });
const CUERNO_BANK = { ...CUERNO_BANK_RAW,
  gallop: (opts = {}) => CUERNO_BANK_RAW.gallop({ ...opts, prrrf: false }) };
const BANK = {
  // movimiento
  jump: () => { tone(300, 520, 0.12, 0.07, "square"); tone(600, 900, 0.08, 0.02, "sine"); },
  land: () => noise(0.08, 0.08, 0, { type: "lowpass", f0: 600 }),
  dash: () => { noise(0.18, 0.1, 0, { f0: 800, f1: 3000, q: 0.7 }); tone(220, 520, 0.1, 0.03, "sawtooth"); },
  rainbowPuff: () => {tone(180,68,.18,.035,"triangle",0,{vibrato:22});tone(100,45,.09,.022,"sawtooth",.035);tone(820,1200,.09,.018,"sine",.14);},
  // combate
  slash: () => noise(0.12, 0.12, 0, { f0: 3000, f1: 900, q: 1.2 }),
  hit: () => { tone(200, 70, 0.14, 0.1, "square"); noise(0.08, 0.1, 0, { type: "lowpass", f0: 1500 }); },
  crit: () => { tone(520, 140, 0.2, 0.1, "square"); noise(0.12, 0.12, 0, { f0: 2500 }); tone(1200, 0, 0.1, 0.04, "sine", 0.02); },
  hurt: () => { tone(160, 60, 0.25, 0.1, "square"); tone(120, 50, 0.25, 0.06, "sawtooth", 0.02); },
  kill: () => { tone(500, 1200, 0.1, 0.05, "square"); noise(0.2, 0.08, 0, { f0: 1800, f1: 400 }); },
  // recogidas
  orb: () => { tone(N(7) * 2, 0, 0.09, 0.06, "sine"); tone(N(12) * 2, 0, 0.14, 0.06, "sine", 0.06); },
  windChime1: () => { arp([N(12),N(16)],.07,.3,.055,"sine"); },
  windChime2: () => { arp([N(16),N(19)],.07,.3,.055,"sine"); },
  windChime3: () => { arp([N(19),N(24),N(28)],.07,.4,.055,"sine"); },
  pickup: () => { arp([N(12), N(16), N(19), N(24)], 0.07, 0.22, 0.07, "triangle"); },
  heal: () => arp([N(3), N(7), N(10), N(15)], 0.06, 0.18, 0.05, "sine"),
  magic: () => { arp([N(12), N(16), N(19), N(24), N(28)], 0.05, 0.3, 0.05, "triangle"); noise(0.5, 0.03, 0.05, { type: "highpass", f0: 5000 }); },
  block: () => { tone(900, 600, 0.18, 0.06, "sine", 0, { vibrato: 18 }); noise(0.1, 0.05, 0, { type: "highpass", f0: 4000 }); },
  // mundo / UI
  door: () => { tone(240, 360, 0.14, 0.05, "triangle"); noise(0.2, 0.03, 0, { f0: 500, f1: 1500 }); },
  locked: () => { tone(110, 90, 0.12, 0.08, "square"); tone(110, 80, 0.14, 0.08, "square", 0.14); },
  pause: () => tone(400, 300, 0.1, 0.04, "sine"),
  ui: () => tone(N(19), 0, 0.05, 0.04, "sine"),
  tick: () => tone(N(24), 0, 0.05, 0.03, "square"), // cuenta atrás (estrella de magic.js)
  select: () => { tone(N(12), 0, 0.07, 0.05, "triangle"); tone(N(19), 0, 0.1, 0.05, "triangle", 0.05); },
  start: () => { arp([N(0), N(4), N(7), N(12)], 0.07, 0.25, 0.06, "triangle"); noise(0.6, 0.03, 0.1, { f0: 800, f1: 5000 }); },
  // objetivo cumplido / sala nueva / aviso
  objective: () => { arp([N(7), N(11), N(14)], 0.08, 0.2, 0.06, "square"); chord([N(19), N(23), N(26)], 0.6, 0.035, "triangle", 0.26); },
  room: () => { tone(N(0), 0, 0.3, 0.035, "sine"); tone(N(7), 0, 0.4, 0.035, "sine", 0.1); },
  alert: () => { tone(N(-5), 0, 0.14, 0.07, "square"); tone(N(-5), 0, 0.14, 0.07, "square", 0.2); tone(N(-8), 0, 0.3, 0.07, "square", 0.4); },
  boss: () => { tone(90, 45, 1.2, 0.12, "sawtooth"); noise(1.2, 0.08, 0, { type: "lowpass", f0: 400, f1: 120 }); tone(135, 60, 1.0, 0.06, "square", 0.1); },
  win: () => { arp([N(0), N(4), N(7), N(12), N(16)], 0.1, 0.35, 0.07, "triangle"); chord([N(12), N(16), N(19), N(24)], 1.4, 0.05, "triangle", 0.55); },
  // cinemática suprema (U): oleaje que resuelve en acorde, bajo la música atenuada
  supreme: () => { tone(110, 220, 1.1, 0.07, "sawtooth", 0, { attack: 0.35 }); tone(165, 330, 1.1, 0.04, "triangle", 0, { attack: 0.35 }); noise(1.2, 0.04, 0, { f0: 300, f1: 4000, q: 1.5, attack: 0.4 }); chord([N(0), N(4), N(7), N(12)], 1.4, 0.055, "triangle", 0.95); arp([N(24), N(28), N(31)], 0.06, 0.3, 0.03, "sine", 1.0); },
  // final de campaña: fanfarria larga, distinta del `win` de sala/sello
  victory: () => { arp([N(0), N(4), N(7), N(12)], 0.11, 0.4, 0.07, "square"); arp([N(12), N(16), N(19), N(24)], 0.11, 0.45, 0.06, "triangle", 0.5); chord([N(12), N(16), N(19), N(24)], 2.2, 0.06, "triangle", 1.0); tone(N(-12), 0, 2.2, 0.06, "triangle", 1.0, { attack: 0.02 }); chord([N(24), N(28), N(31)], 1.8, 0.03, "sine", 1.15); noise(1.8, 0.025, 1.0, { type: "highpass", f0: 6000 }); },
  // evolución (la cinemática llama a cada fase en su momento)
  evo: () => BANK.evoCharge(),
  evoCharge: () => { tone(120, 900, 1.3, 0.05, "sawtooth", 0, { attack: 0.3 }); tone(180, 1350, 1.3, 0.03, "square", 0, { attack: 0.3 }); noise(1.3, 0.05, 0, { f0: 300, f1: 6000, q: 2, attack: 0.4 }); },
  evoFlash: () => { noise(0.9, 0.2, 0, { type: "lowpass", f0: 3000, f1: 200 }); tone(80, 40, 0.8, 0.16, "sine"); tone(1600, 400, 0.4, 0.05, "square"); },
  evoFanfare: () => { arp([N(0), N(4), N(7), N(12)], 0.09, 0.3, 0.07, "square"); chord([N(12), N(16), N(19)], 1.6, 0.06, "triangle", 0.38); arp([N(24), N(28), N(31)], 0.06, 0.25, 0.03, "sine", 0.4); },
  evoFinalFanfare: () => { arp([N(0), N(4), N(7), N(11), N(14)], 0.1, 0.4, 0.07, "square"); chord([N(12), N(16), N(19), N(23)], 2.4, 0.07, "triangle", 0.5); chord([N(24), N(28), N(31)], 2.0, 0.03, "sine", 0.6); noise(2, 0.03, 0.5, { type: "highpass", f0: 6000 }); },
  // portada
  title: () => { chord([N(-12), N(-5), N(0)], 2.2, 0.05, "triangle"); arp([N(12), N(16), N(19), N(24), N(19), N(16)], 0.16, 0.5, 0.035, "sine", 0.3); },
  whoosh: () => noise(0.5, 0.08, 0, { f0: 300, f1: 3000, q: 0.8, attack: 0.15 }),

  // --- habilidades (id de ABILITY_DEFS) ---
  plasma: () => { for (let i = 0; i < 3; i++) tone(1400, 300, 0.09, 0.05, "square", i * 0.07); },
  rollo: () => { noise(0.4, 0.08, 0, { type: "lowpass", f0: 700, f1: 300 }); tone(160, 120, 0.4, 0.04, "sawtooth"); },
  caos: () => { tone(200, 900, 0.3, 0.06, "square", 0, { vibrato: 12 }); tone(900, 200, 0.3, 0.05, "square", 0.3); noise(0.6, 0.05, 0, { f0: 1500 }); },
  chain: () => { noise(0.25, 0.12, 0, { type: "highpass", f0: 2500 }); tone(2000, 300, 0.2, 0.05, "sawtooth", 0, { vibrato: 40 }); },
  blink: () => { tone(300, 2400, 0.12, 0.06, "sine"); tone(2400, 600, 0.12, 0.04, "sine", 0.12); },
  storm: () => { tone(660, 880, .34, .035, "sine"); tone(990, 1320, .4, .022, "sine", .08); noise(.16, .07, .24, {type:"highpass",f0:2800}); noise(.85, .09, .32, {type:"lowpass",f0:650,f1:100}); tone(64, 38, .7, .055, "sine", .32); },
  bite: () => { noise(0.07, 0.14, 0, { type: "lowpass", f0: 1200 }); tone(260, 90, 0.12, 0.09, "square", 0.02); },
  charge: () => { tone(80, 160, 0.5, 0.09, "sawtooth"); noise(0.5, 0.08, 0, { type: "lowpass", f0: 500 }); },
  quake: () => { tone(60, 30, 1.0, 0.16, "sine"); noise(1.0, 0.14, 0, { type: "lowpass", f0: 400, f1: 80 }); },
  salt: () => { for (let i = 0; i < 5; i++) noise(0.05, 0.07, i * 0.035, { type: "highpass", f0: 5000 }); },
  ketchup: () => { noise(0.25, 0.12, 0, { type: "lowpass", f0: 800, f1: 200 }); tone(200, 90, 0.2, 0.05, "sine"); },
  fryer: () => { noise(1.1, 0.07, 0, { type: "highpass", f0: 3000, attack: 0.1 }); tone(150, 300, 0.4, 0.04, "sawtooth"); },
  ukulele: () => arp([N(7), N(11), N(14)], 0.05, 0.3, 0.06, "triangle"),
  hula: () => noise(0.5, 0.07, 0, { f0: 600, f1: 2000, q: 1.5 }),
  ohana: () => chord([N(0), N(4), N(7), N(12)], 1.2, 0.05, "sine"),
  yarn: () => { tone(500, 800, 0.15, 0.05, "triangle"); tone(800, 500, 0.15, 0.04, "triangle", 0.15); },
  purr: () => { tone(55, 60, 0.9, 0.12, "sawtooth", 0, { vibrato: 22 }); tone(N(12), 0, 0.3, 0.03, "sine", 0.3); },
  ninetails: () => arp([N(12), N(15), N(19), N(22), N(24), N(27), N(31), N(34), N(36)], 0.04, 0.2, 0.03, "sine"),
  breath: () => noise(0.6, 0.12, 0, { f0: 700, f1: 300, q: 0.6, attack: 0.05 }),
  gust: () => noise(0.5, 0.1, 0, { f0: 500, f1: 2500, q: 0.8, attack: 0.08 }),
  meteor: () => { tone(1200, 100, 0.8, 0.06, "sawtooth"); noise(0.9, 0.1, 0.4, { type: "lowpass", f0: 600, f1: 100 }); },
  pepperoni: () => { tone(400, 700, 0.1, 0.05, "square"); noise(0.2, 0.04, 0, { f0: 2000 }); },
  cheese: () => { tone(200, 700, 0.35, 0.06, "sine", 0, { vibrato: 8 }); },
  oven: () => { noise(1.0, 0.08, 0, { type: "lowpass", f0: 1200, f1: 400, attack: 0.2 }); tone(90, 70, 1.0, 0.05, "sawtooth"); },
  // ohana-841 · Horno de Pizza: motivo La–Do#–Mi (N(-12)/N(-8)/N(-5),
  // raíz MIDI 57) + SFX de queso/ventilación. sfx() no pasa opciones:
  // recetas fijas; el silbido de estado se re-dispara desde tickOven.
  pizzaMotif: () => arp([N(-12), N(-8), N(-5)], 0.09, 0.32, 0.05, "triangle"),
  ovenBell: () => { tone(1568, 1568, 0.6, 0.028, "sine"); tone(2093, 2093, 0.4, 0.014, "sine", 0.02); },
  cheeseStretch: () => { tone(200, 700, 0.35, 0.05, "sine", 0, { vibrato: 8 }); tone(700, 240, 0.14, 0.045, "sine", 0.33); },
  cheeseBubble: () => { tone(334, 160, 0.09, 0.04, "sine"); noise(0.04, 0.02, 0, { type: "lowpass", f0: 900 }); },
  ventWhistle: () => noise(0.5, 0.05, 0, { type: "bandpass", f0: 3200, f1: 1800, q: 6, attack: 0.08 }),
  overheatWarn: () => tone(2200, 2400, 0.3, 0.018, "sine"),
  steamBurst: () => { noise(0.7, 0.09, 0, { type: "bandpass", f0: 2400, f1: 700, q: 0.8, attack: 0.03 }); arp([N(-5), N(-8), N(-12)], 0.09, 0.3, 0.04, "triangle", 0.05); },
  doughSlump: () => { noise(0.4, 0.05, 0, { type: "lowpass", f0: 600, f1: 180, attack: 0.06 }); tone(160, 90, 0.35, 0.04, "sine"); },
  // pasivos
  pound: () => { tone(70, 35, 0.6, 0.15, "sine"); noise(0.5, 0.12, 0, { type: "lowpass", f0: 500, f1: 100 }); },
  slide: () => noise(0.35, 0.06, 0, { f0: 1500, f1: 700, q: 0.8 }),
  bounce: () => tone(200, 600, 0.15, 0.07, "sine"),
  climb: () => tone(700, 900, 0.04, 0.02, "square"),
  spark: () => noise(0.08, 0.04, 0, { type: "highpass", f0: 6000 }),
  lives: () => { arp([N(12), N(7), N(12), N(19)], 0.08, 0.3, 0.06, "triangle"); },
  ofuda: () => tone(880, 440, 0.08, 0.05, "square"),
  sleeve: () => tone(220, 90, 0.16, 0.06, "sawtooth"),
  maw: () => noise(0.18, 0.08, 0, { type: "lowpass", f0: 400 }),
  // Yomi Vigilia (ohana-835): campana con parciales ×2,76/×5,4, vol ≤0,09.
  // Motivo Do5–Mi5–Sol5 = N(16)/N(19)/N(24); escalera audible por mecha.
  lanternMecha1: () => { tone(N(16), 0, .35, .05, "sine"); tone(N(16) * 2.76, 0, .18, .015, "sine"); tone(N(16) * 5.4, 0, .08, .006, "sine"); },
  lanternMecha2: () => { tone(N(19), 0, .35, .05, "sine"); tone(N(19) * 2.76, 0, .18, .015, "sine"); tone(N(19) * 5.4, 0, .08, .006, "sine"); },
  vigiliaReady: () => { arp([N(16), N(19), N(24)], .07, .5, .06, "sine"); tone(N(24) * 2.76, 0, .3, .02, "sine", .14); tone(N(24) * 5.4, 0, .12, .008, "sine", .14); noise(.4, .02, .1, { type: "highpass", f0: 6000 }); },
  vigiliaSpend: () => { tone(180, 60, .25, .09, "triangle"); tone(N(24), 0, .6, .055, "sine"); tone(N(24) * 2.76, 0, .3, .018, "sine"); tone(N(12), 0, .7, .04, "sine", .03); noise(.15, .04, 0, { f0: 3000, f1: 1200 }); },
  lanternOut: () => { noise(.25, .04, 0, { f0: 2400, f1: 500, q: 1.4 }); tone(N(19), N(12), .3, .04, "sine"); },
  lanternLight: () => { noise(.18, .05, 0, { f0: 900, f1: 2600, q: .8 }); tone(N(12), N(19), .22, .05, "triangle"); tone(N(24), 0, .5, .03, "sine", .12); tone(N(24) * 2.76, 0, .2, .01, "sine", .12); },
  // Nácar (ohana-834): motivo Mi–Sol–Si en todo el kit (Mi4=N(-5), Sol4=N(-2),
  // Si4=N(2)); el mismo del tema w1-nacar. tide_guest/nacar_ascend/nacar_finale
  // ya existen abajo (831): no duplicar claves.
  bubble: () => { tone(N(-5), N(7), 0.14, 0.045, "sine", 0, { vibrato: 10 }); tone(N(2), N(14), 0.09, 0.016, "sine", 0.04); noise(0.06, 0.014, 0, { type: "highpass", f0: 4200 }); },
  tideguard: () => { noise(0.9, 0.03, 0, { f0: 500, f1: 1400, q: 0.6, attack: 0.25 }); chord([N(-17), N(-10), N(-5)], 0.9, 0.026, "sine"); arp([N(-2), N(2)], 0.18, 0.35, 0.024, "sine", 0.35); },
  tidestars: () => { chord([N(-17), N(-5), N(2)], 1.1, 0.024, "sine", 0.08); arp([N(-5), N(-2), N(2), N(7), N(14)], 0.07, 0.42, 0.034, "sine"); noise(0.7, 0.018, 0.05, { type: "highpass", f0: 6000, attack: 0.15 }); },
  bubbleAnchor: () => { tone(N(7), N(2), 0.18, 0.03, "sine", 0, { vibrato: 6 }); noise(0.07, 0.01, 0, { type: "highpass", f0: 5200 }); },
  pearlCollect: () => arp([N(2), N(7)], 0.06, 0.22, 0.03, "sine"),
  pearlFade: () => tone(N(2), N(-5), 0.3, 0.018, "sine", 0, { vibrato: 4 }),
  synergyReady: () => arp([N(-2), N(2)], 0.09, 0.3, 0.026, "sine"),
  pearlBoom1: () => { tone(N(-5), N(7), 0.12, 0.05, "sine"); noise(0.16, 0.055, 0, { type: "bandpass", f0: 1600, q: 2 }); },
  pearlBoom2: () => { tone(N(-2), N(10), 0.12, 0.052, "sine"); noise(0.16, 0.057, 0, { type: "bandpass", f0: 1800, q: 2 }); },
  pearlBoom3: () => { tone(N(2), N(14), 0.12, 0.054, "sine"); noise(0.16, 0.059, 0, { type: "bandpass", f0: 2000, q: 2 }); },
  pearlBoom4: () => { tone(N(7), N(19), 0.12, 0.056, "sine"); noise(0.16, 0.061, 0, { type: "bandpass", f0: 2200, q: 2 }); },
  pearlBoom5: () => { tone(N(10), N(22), 0.14, 0.058, "sine"); noise(0.18, 0.063, 0, { type: "bandpass", f0: 2400, q: 2 }); },
  pearlBoom: () => BANK.pearlBoom1(),
  mareaAlta: () => { arp([N(-5), N(-2), N(2), N(7), N(10)], 0.07, 0.5, 0.045, "sine"); tone(99, 49, 0.8, 0.08, "sine", 0.1); noise(0.7, 0.04, 0.05, { type: "lowpass", f0: 1600, f1: 350, attack: 0.12 }); },
  nacarRest: () => tone(N(-2), N(-5), 0.4, 0.026, "sine", 0, { vibrato: 4 }),
  nacarTaunt: () => { tone(N(2), N(7), 0.12, 0.036, "sine"); tone(N(7), N(10), 0.14, 0.036, "sine", 0.13); },
  nacarVictory: () => arp([N(-5), N(-2), N(2), N(-2), N(-5)], 0.12, 0.45, 0.034, "sine"),
  // Cuerno (ohana-842): gleam/gallop/rainbow/hoof/eclipseIn/eclipseOut del
  // módulo puro en Sol; sustituyen las recetas 831 (sonaban fuera de raíz).
  ...CUERNO_BANK,
  // ids supremos que useAbility toca con sfx(id) al pulsar U (raíz = relicMemoryPhrase)
  tide_guest: heroCall(-5, "sine", [0, 5, 7]),
  solar: heroCall(-9),
  bang: heroCall(-7, "square", [0, 6, 12]),
  boltgod: heroCall(2, "square", [0, 7, 12]),
  eclipse: heroCall(0, "sine", [0, 3, 7]),
  nova: heroCall(-17, "sawtooth", [0, 7, 12]),
  impact: heroCall(-21, "sawtooth"),
  frygod: heroCall(-4, "square"),
  ovenking: heroCall(-12, "triangle", [0, 4, 9]),
  devour: heroCall(5, "sine", [0, 3, 6]),
  signal_guest: heroCall(7, "square", [0, 7, 14]),
  aurora: heroCall(-2, "sine", [0, 4, 7, 11]),
  // poderes I/P que useAbility toca con sfx(id): `<héroe>_ascend` / `<héroe>_finale`
  nacar_ascend: heroPower(-5, false, "sine"), nacar_finale: heroPower(-5, true, "sine"),
  kilo_ascend: heroPower(-9), kilo_finale: heroPower(-9, true),
  stitcho_ascend: heroPower(-7), stitcho_finale: heroPower(-7, true),
  chispin_ascend: heroPower(2, false, "square"), chispin_finale: heroPower(2, true, "square"),
  cat_ascend: heroPower(0, false, "sine"), cat_finale: heroPower(0, true, "sine"),
  dragon_ascend: heroPower(-17, false, "sawtooth"), dragon_finale: heroPower(-17, true, "sawtooth"),
  dino_ascend: heroPower(-21, false, "sawtooth"), dino_finale: heroPower(-21, true, "sawtooth"),
  frita_ascend: heroPower(-4), frita_finale: heroPower(-4, true),
  pizza_ascend: heroPower(-12), pizza_finale: heroPower(-12, true),
  yomi_ascend: heroPower(5, false, "sine"), yomi_finale: heroPower(5, true, "sine"),
  ia_ascend: heroPower(7, false, "square"), ia_finale: heroPower(7, true, "square"),
  cuerno_ascend: heroPower(-2, false, "sine"), cuerno_finale: heroPower(-2, true, "sine"),
};

// Short contact layers tuned to each material. They signal confirmed hits.
const HERO_CONTACT = {
  stitcho:{tone:[880,215,'triangle'],noise:[1900,540],tail:470},
  chispin:{tone:[1460,460,'triangle'],noise:[4800,940],tail:1970},
  cat:{tone:[580,350,'sine'],noise:[2500,870],tail:810},
  cuerno:{tone:[1040,680,'sine'],noise:[3200,1650],tail:1560},
  dragon:{tone:[175,61,'triangle'],noise:[830,220]},
  dino:{tone:[120,45,'sine'],noise:[410,150]},
  frita:{tone:[580,185,'triangle'],noise:[5700,1700]},
  pizza:{tone:[255,125,'triangle'],noise:[920,450],tail:360},
  yomi:{tone:[660,288,'sine'],noise:[1300,510],tail:990},
  ia:{tone:[760,310,'triangle'],noise:[2200,920],tail:1140},
  nacar:{tone:[396,735,'sine'],noise:[960,2100],tail:880}
};
export function heroContactSound(hero,tier=0,kind='mark') {
  const voice=HERO_CONTACT[hero];
  if(muted||!audioUnlocked||!voice)return false;
  // A blast catching a whole pack shares one sound. Voice budget is global.
  const now=performance.now();
  if(now-(lastPlay.get('heroContact')??-Infinity)<86)return true;
  lastPlay.set('heroContact',now);
  const power=kind==='power',accent=Math.min(4,Math.max(0,tier))*.006;
  const [start,end,osc]=voice.tone,[bright,decay]=voice.noise;
  try {
    tone(start,end,power?.105:.077,.037+accent,osc);
    noise(.05,.042+accent,0,{f0:bright,f1:decay,q:.9});
    if(voice.tail)tone(voice.tail,voice.tail*.88,.11,.018+(power?.01:0),'sine',.027);
  }catch(_){return false;}
  return true;
}
const GUARDIAN_TONES={
 kilo:[215,'triangle'],stitcho:[430,'triangle'],chispin:[677,'sine'],cat:[360,'sine'],
 cuerno:[524,'sine'],dragon:[145,'triangle'],dino:[118,'sine'],frita:[268,'triangle'],
 pizza:[198,'triangle'],yomi:[467,'sine']
};
export function guardianCombatSound(hero,beat,signature=false){
 const voice=GUARDIAN_TONES[hero];
 if(muted||!audioUnlocked||!voice)return;
 const [hz,wave]=voice;
 const now=performance.now(),key='guardian:'+beat;
 if(now-(lastPlay.get(key)??-Infinity)<130)return;
 lastPlay.set(key,now);
 try{
  if(beat==='warn'){
   tone(hz*.56,hz,.16,.04,wave);
   if(signature)tone(hz*1.50,hz*1.27,.20,.034,'sine',.085);
  }else if(beat==='followup'){
   tone(hz*1.26,hz*1.53,.08,.037,'sine');
  }else if(beat==='strike'){
   tone(hz*.53,hz*.31,.1,.036,wave);
   noise(.055,.042,0,{f0:hz*3.1,f1:hz*1.5,q:.75});
  }else if(beat==='footstep'){
   const heel=hero==='kilo'?88:Math.round(54+hz*.26);
   tone(heel,heel*.61,.075,.025,wave);
  }else if(beat==='wingbeat'){
   noise(.068,.025,0,{f0:920,f1:440,q:.62});
  }else if(beat==='block'){
   tone(435,230,.08,.048,'triangle');
   noise(.034,.031,0,{f0:1870,f1:899,q:1.2});
  }else if(beat==='landing'){
   const titan=hero==='chispin';
   tone(titan?280:126,titan?90:46,.18,.062,'triangle');
   noise(.055,.046,0,{f0:titan?2150:820,f1:titan?470:186,q:.7});
  }else if(beat==='opening'){
   tone(hz*1.25,hz*1.06,.12,.038,'sine');
   tone(hz*1.68,hz*1.56,.16,.026,'sine',.055);
  }
 }catch(_){}
}
/** Toca un efecto por nombre (ignora nombres desconocidos). */
export function sfx(type) {
  if (muted) return;
  const fn = BANK[type];
  if (!fn) return;
  const now = performance.now();
  if (now - (lastPlay.get(type) || 0) < 45) return; // evita apilar el mismo sonido
  lastPlay.set(type, now);
  try { fn(); } catch (_) { /* audio no disponible */ }
}

export const SFX_NAMES = Object.keys(BANK);
// ohana-842 · Envoltorios con opciones (sfx() no pasa opts): casco de crucero
// con gate 4/s, nota del tiempo del Compás y motivo completo.
export function cuernoHoof(opts = {}) { return muted ? false : CUERNO_BANK.hoof(opts); }
export function cuernoCompasNote(slot, opts = {}) { return muted ? null : playCompasNote({ tone }, slot, opts); }
export function cuernoMotif(variant = "normal", opts = {}) { return muted ? [] : playCuernoMotif({ tone }, { ...opts, variant }); }
// Each completed collection has its own short original musical signature.
export function relicMemoryPhrase(hero,beat=0){
 if(muted)return;const roots={kilo:60,stitcho:62,chispin:71,cat:69,cuerno:67,dragon:52,dino:48,frita:65,pizza:57,yomi:74};
 const root=roots[hero]||60,steps=[[0,4,7],[5,9,12],[7,11,14],[0,7,16]][Math.floor(beat/2)%4],wave=['stitcho','dragon'].includes(hero)?'triangle':hero==='yomi'||hero==='cat'?'sine':'triangle';
 try{arp(steps.map(n=>440*Math.pow(2,(root+n-69)/12)),hero==='chispin'?.035:.07,.45,.035,wave);}catch{}
}
export function relicUkulele(beat=0){
 if(muted)return;
 const chords=[[261.63,329.63,392],[220,261.63,329.63],[174.61,261.63,349.23],[196,293.66,392]];
 try{arp(chords[Math.floor(beat/2)%4],.055,.5,.035,'triangle');}catch{}
}
