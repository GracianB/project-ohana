// ============================================================================
// IA · MÚSICA Y AUDIO PROPIOS · parche propuesto (sin aplicar al repo)
// ----------------------------------------------------------------------------
// Módulo puro y determinista: datos + fábricas. No crea AudioContext, no toca
// DOM, no usa aleatorios. En el repo se integra así:
//   1. engine/music.js  → añadir la tupla IA_SCORE a WORLD1_SCORES como `ia`.
//      Con eso themeForRoom('w1-ia') deja de caer a 'claro' y
//      musicPhrase('w1-ia') genera la frase de 256 pasos (16 compases × 16).
//   2. engine/audio.js  → Object.assign(BANK, makeIaAudioBank({tone,noise,arp,chord,N}))
//      y en useAbility: sfx(p.id==='ia' && index<3 ? id+'_ia' : id).
//      Las recetas genéricas ofuda/sleeve/maw de Yomi NO se tocan.
//   3. Sala w1-ia       → al pisar un nodo, makeNodeBell(primitivas)(id, encendidos).
//
// Identidad sonora: senos y triángulos limpios, preguntas que suben y dejan
// un silencio antes de resolverse. Nada de sawtooth/square áspero (eso es el
// escáner viejo compartido con Yomi).
// ============================================================================

/**
 * Tema de sala en el formato exacto de WORLD1_SCORES (engine/music.js):
 * [base, bpm, rootMidi, motivo en grados de escala].
 *
 * - base 'orbita': pad amplio, arpegio de campana y melodía de flauta en
 *   octava alta. Compartir base es el diseño del sistema (frita/pizza
 *   comparten 'costa'); la identidad la ponen bpm, raíz y motivo.
 * - bpm 76: el más lento del Mundo 1 (Michi/cat va a 82, Yomi a 88).
 *   IA no corre: escucha. Sin reloj, como su sala.
 * - root 62 (Re): raíz propia, distinta de Michi (57) y de Yomi (59).
 * - motivo [0,2,6,5,3,4,1,2]: sube de puntillas (0→2), salta a la pregunta
 *   alta (6), baja pensando (5→3), duda (4), casi toca suelo (1) y queda
 *   ABIERTO en 2: no resuelve en la tónica. La resolución llega con el
 *   primer paso del siguiente bucle — deja el silencio para la siguiente,
 *   también en la música. No coincide con ningún motivo existente
 *   (Yomi [0,3,5,2,6,4,1,0], Michi [0,4,3,1,5,3,2,0]) ni con sus rotaciones.
 */
export const IA_SCORE = Object.freeze(["orbita", 76, 62, Object.freeze([0, 2, 6, 5, 3, 4, 1, 2])]);

/** Entrada lista para pegar en WORLD1_SCORES. */
export const IA_WORLD1_SCORE_ENTRY = Object.freeze({ ia: IA_SCORE });

/**
 * Parámetros del tema base 'orbita' tal como están hoy en engine/music.js.
 * Solo se usan para poder construir/verificar la frase en puro (guardianes
 * sin navegador). En el repo, la fuente de verdad sigue siendo THEMES.orbita
 * y el test equivalente es musicPhrase('w1-ia').length === 256.
 */
export const IA_MINOR_SCALE = Object.freeze([0, 2, 3, 5, 7, 8, 10]); // SCALES.minor
export const IA_THEME_PARAMS = Object.freeze({
  scale: IA_MINOR_SCALE,
  chords: Object.freeze([[0, "min"], [5, "min"], [8, "maj"], [3, "maj"]].map((c) => Object.freeze(c))),
  melodyRhythm: "x.....x...x.....",
  motif: IA_SCORE[3],
});

const CHORD_TONES = { maj: [0, 4, 7], min: [0, 3, 7], sus: [0, 5, 7], dim: [0, 3, 6] };

/**
 * Espejo puro de buildMelody() de engine/music.js para el tema de IA:
 * frase de chords.length×4 compases × 16 pasos = 256 pasos, con silencios
 * (null) donde el ritmo no ataca y respiro al final de cada 4º compás.
 * Devuelve semitonos relativos a la raíz (o null = silencio).
 */
export function buildIaPhraseSteps(params = {}) {
  const scale = params.scale || IA_MINOR_SCALE;
  const chords = params.chords || IA_THEME_PARAMS.chords;
  const rhythm = params.melodyRhythm || IA_THEME_PARAMS.melodyRhythm;
  const motif = params.motif || IA_SCORE[3];
  const out = [];
  for (let bar = 0; bar < chords.length * 4; bar++) {
    const [root, quality] = chords[bar % chords.length];
    const tones = CHORD_TONES[quality].map((n) => n + root);
    let phraseNote = 0;
    for (let step = 0; step < 16; step++) {
      if (rhythm[step] !== "x" || (bar % 4 === 3 && step > 12)) { out.push(null); continue; }
      const degree = motif[(phraseNote++ + (bar % 4) * 2) % motif.length];
      const answer = bar % 8 >= 4;
      let note = scale[degree] + (answer && degree < 2 ? 12 : 0);
      if (step % 4 === 0) {
        const choices = tones.flatMap((n) => [n - 12, n, n + 12]).filter((n) => n >= 0 && n <= 16);
        note = choices.reduce((a, b) => (Math.abs(b - note) < Math.abs(a - note) ? b : a), choices[0]);
      }
      if (bar % 4 === 3 && step >= 12) note = 0;
      out.push(note);
    }
  }
  return out;
}

/** Resumen verificable de la frase: pasos, notas, silencios y respiros. */
export function iaPhraseSummary(steps = buildIaPhraseSteps()) {
  const notes = steps.filter((s) => s !== null).length;
  return Object.freeze({
    totalSteps: steps.length,
    bars: steps.length / 16,
    notes,
    silences: steps.length - notes,
    // Silencios largos (≥4 pasos seguidos): el hueco que IA deja a propósito.
    longSilences: (steps.map((s) => (s === null ? "." : "x")).join("").match(/\.{4,}/g) || []).length,
  });
}

// ---------------------------------------------------------------------------
// Campanas por nodo (sala «La Constelación que Pregunta», 7 estrellas-nodo)
// ---------------------------------------------------------------------------
// Cada nodo encendido añade su nota: pentatónica mayor sobre la raíz 62.
// La figura suena más completa cuanto más trazada está. Orden libre: la
// campana depende del id del nodo, no del orden en que se pise.
export const IA_NODE_COUNT = 7;
export const IA_NODE_BELL_OFFSETS = Object.freeze([0, 2, 4, 7, 9, 12, 14]); // pentatónica mayor
export const IA_NODE_BELL_MIDI = Object.freeze(IA_NODE_BELL_OFFSETS.map((o) => IA_SCORE[2] + o));

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

/** Parciales inarmónicos de campana: [ratio, ganancia relativa, duración s]. */
export const IA_BELL_PARTIALS = Object.freeze([
  Object.freeze([1, 1, 1.6]),
  Object.freeze([2.02, 0.45, 1.0]),
  Object.freeze([2.74, 0.22, 0.55]),
  Object.freeze([3.76, 0.1, 0.3]),
]);

/**
 * Plan puro de campanas según cuántos nodos hay encendidos (0–7):
 * notas que ya suenan en el pad, ganancia del drone y si la figura cerró.
 */
export function iaNodeBellPlan(litCount = 0) {
  const lit = Math.max(0, Math.min(IA_NODE_COUNT, Math.floor(Number(litCount) || 0)));
  return Object.freeze({
    lit,
    total: IA_NODE_COUNT,
    complete: lit === IA_NODE_COUNT,
    padMidi: Object.freeze(IA_NODE_BELL_MIDI.slice(0, lit)),
    // Drone suave que crece con la figura: de casi nada a presencia cálida.
    droneGain: Math.round((0.012 + 0.05 * (lit / IA_NODE_COUNT)) * 1000) / 1000,
    // Al cerrar la figura (7/7) la última campana se contesta a sí misma
    // una octava arriba tras un silencio: la siguiente voz.
    answerDelayMs: lit === IA_NODE_COUNT ? 420 : 0,
  });
}

/** Frecuencias (Hz) de la campana de un nodo, con sus parciales. */
export function iaNodeBellFreqs(nodeId = 0) {
  const id = Math.max(0, Math.min(IA_NODE_COUNT - 1, Math.floor(Number(nodeId) || 0)));
  const fundamental = hz(IA_NODE_BELL_MIDI[id]);
  return Object.freeze({
    nodeId: id,
    midi: IA_NODE_BELL_MIDI[id],
    fundamental: Math.round(fundamental * 100) / 100,
    partials: Object.freeze(IA_BELL_PARTIALS.map(([ratio, gain, dur]) =>
      Object.freeze({ freq: Math.round(fundamental * ratio * 100) / 100, gain, dur }))),
  });
}

/**
 * Fábrica: con las primitivas de engine/audio.js devuelve la función que
 * suena al pisar un nodo. `litCount` = nodos encendidos TRAS pisar este.
 */
export function makeNodeBell({ tone } = {}) {
  if (typeof tone !== "function") throw new TypeError("makeNodeBell necesita { tone }");
  return function iaNodeBell(nodeId = 0, litCount = 1) {
    const bell = iaNodeBellFreqs(nodeId);
    const plan = iaNodeBellPlan(litCount);
    for (const p of bell.partials) tone(p.freq, 0, p.dur, 0.05 * p.gain, "sine", 0, { attack: 0.004 });
    if (plan.complete) {
      // Silencio de 420 ms y respuesta una octava arriba, más bajita.
      tone(bell.fundamental * 2, 0, 1.2, 0.028, "sine", plan.answerDelayMs / 1000, { attack: 0.01 });
    }
    return plan;
  };
}

// ---------------------------------------------------------------------------
// Las 7 recetas de audio propias (datos puros + fábrica)
// ---------------------------------------------------------------------------
// Eventos: tone {f0,f1 | semi} · noise {f0,f1,q,type} · arp/chord {semis}
// (semi = semitonos desde La4, como la N() de engine/audio.js).
// J/K/L usan el id interno compartido + sufijo _ia; Yomi conserva los suyos.
export const IA_AUDIO_RECIPES = Object.freeze({
  // J · Hipótesis: pregunta que sube… y se queda esperando respuesta.
  ofuda_ia: Object.freeze({
    slot: "J", ability: "Hipótesis",
    events: Object.freeze([
      Object.freeze({ kind: "tone", f0: 660, f1: 990, dur: 0.09, vol: 0.045, wave: "sine", at: 0 }),
      Object.freeze({ kind: "tone", f0: 990, f1: 0, dur: 0.07, vol: 0.03, wave: "triangle", at: 0.1 }),
    ]),
  }),
  // K · Modelo del entorno: nodos que se encienden en orden + barrido que sube.
  sleeve_ia: Object.freeze({
    slot: "K", ability: "Modelo del entorno",
    events: Object.freeze([
      Object.freeze({ kind: "arp", semis: Object.freeze([7, 12, 16, 19]), step: 0.06, dur: 0.22, vol: 0.04, wave: "sine", at: 0 }),
      Object.freeze({ kind: "noise", dur: 0.35, vol: 0.03, at: 0, f0: 900, f1: 2400, q: 1.4 }),
    ]),
  }),
  // L · Conclusión: premisa, premisa… y acorde que cierra (con silencio antes).
  maw_ia: Object.freeze({
    slot: "L", ability: "Conclusión",
    events: Object.freeze([
      Object.freeze({ kind: "tone", f0: 392, f1: 0, dur: 0.16, vol: 0.04, wave: "triangle", at: 0 }),
      Object.freeze({ kind: "tone", f0: 523, f1: 0, dur: 0.16, vol: 0.04, wave: "triangle", at: 0.14 }),
      Object.freeze({ kind: "chord", semis: Object.freeze([0, 7, 12]), dur: 0.5, vol: 0.045, wave: "sine", at: 0.34 }),
    ]),
  }),
  // Confirmación: un nodo se cose al Hilo (◉). Brillo corto, sin sacudida.
  ia_node: Object.freeze({
    slot: "confirm", ability: "Nodo confirmado",
    events: Object.freeze([
      Object.freeze({ kind: "tone", semi: 16, f1: 0, dur: 0.12, vol: 0.05, wave: "sine", at: 0 }),
      Object.freeze({ kind: "tone", semi: 28, f1: 0, dur: 0.1, vol: 0.02, wave: "sine", at: 0.02 }),
    ]),
  }),
  // Conclusión lista (3 nodos): arpegio que por fin resuelve arriba.
  ia_conclusion: Object.freeze({
    slot: "conclusion", ability: "Conclusión lista",
    events: Object.freeze([
      Object.freeze({ kind: "arp", semis: Object.freeze([12, 16, 19, 24]), step: 0.07, dur: 0.3, vol: 0.055, wave: "triangle", at: 0 }),
    ]),
  }),
  // Fallo sin castigo: la pregunta baja… y vuelve a subir. Recalculando.
  ia_recalc: Object.freeze({
    slot: "miss", ability: "Recalculando",
    events: Object.freeze([
      Object.freeze({ kind: "tone", f0: 880, f1: 660, dur: 0.1, vol: 0.035, wave: "sine", at: 0 }),
      Object.freeze({ kind: "tone", f0: 660, f1: 880, dur: 0.1, vol: 0.03, wave: "sine", at: 0.12 }),
    ]),
  }),
  // U · Red de la familia: se teje nodo a nodo y la familia responde en acorde.
  ia_network: Object.freeze({
    slot: "U", ability: "Red de la familia",
    events: Object.freeze([
      Object.freeze({ kind: "arp", semis: Object.freeze([0, 7, 12, 16, 19]), step: 0.09, dur: 0.35, vol: 0.04, wave: "sine", at: 0 }),
      Object.freeze({ kind: "chord", semis: Object.freeze([0, 4, 7, 12]), dur: 0.8, vol: 0.04, wave: "triangle", at: 0.5 }),
    ]),
  }),
});

export const IA_SFX_NAMES = Object.freeze(Object.keys(IA_AUDIO_RECIPES));

/**
 * Qué receta suena por tecla/evento. I y P reutilizan a propósito la voz de
 * J y L (atajo = hipótesis grave en movimiento; demostración = conclusión
 * extendida): 7 recetas cubren todo el kit sin inventar timbres nuevos.
 */
export const IA_SFX_FOR = Object.freeze({
  J: "ofuda_ia", K: "sleeve_ia", L: "maw_ia",
  I: "ofuda_ia", P: "maw_ia", U: "ia_network",
  confirm: "ia_node", conclusion: "ia_conclusion", miss: "ia_recalc",
});

/**
 * Fábrica pura: inyecta las primitivas de engine/audio.js
 * (tone, noise, arp, chord, N) y devuelve un banco {nombre: () => void}
 * listo para fusionar en BANK. Testeable con primitivas espía.
 */
export function makeIaAudioBank({ tone, noise, arp, chord, N } = {}) {
  for (const [name, fn] of Object.entries({ tone, noise, arp, chord, N })) {
    if (typeof fn !== "function") throw new TypeError(`makeIaAudioBank necesita { ${name} }`);
  }
  const play = (ev) => {
    if (ev.kind === "tone") {
      const f0 = ev.semi !== undefined ? N(ev.semi) : ev.f0;
      tone(f0, ev.f1 || 0, ev.dur, ev.vol, ev.wave, ev.at || 0);
    } else if (ev.kind === "noise") {
      noise(ev.dur, ev.vol, ev.at || 0, { f0: ev.f0, f1: ev.f1, q: ev.q, type: ev.type });
    } else if (ev.kind === "arp") {
      arp(ev.semis.map((s) => N(s)), ev.step, ev.dur, ev.vol, ev.wave, ev.at || 0);
    } else if (ev.kind === "chord") {
      chord(ev.semis.map((s) => N(s)), ev.dur, ev.vol, ev.wave, ev.at || 0);
    } else {
      throw new TypeError(`evento de receta desconocido: ${ev.kind}`);
    }
  };
  const bank = {};
  for (const [name, recipe] of Object.entries(IA_AUDIO_RECIPES)) {
    bank[name] = () => { for (const ev of recipe.events) play(ev); };
  }
  return Object.freeze(bank);
}
