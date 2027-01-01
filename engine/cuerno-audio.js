// ============================================================================
// CUERNO · MÚSICA Y VOZ · ohana-825 §6 (spec: 02-cuerno.md)
// ----------------------------------------------------------------------------
// Módulo PURO e inyectable: sin WebAudio, sin DOM, sin aleatorios, sin reloj
// propio (el tiempo entra por parámetro o por la función `now` inyectada).
// Las recetas hablan el idioma del BANK de engine/audio.js — tone / noise /
// arp / chord / N — pero reciben esas primitivas por inyección, así que se
// pueden probar en Node con un grabador (createRecordingPrimitives) y en el
// juego se registran tal cual dentro de BANK (ver README.md).
//
// CORRECCIÓN MUSICAL respecto a la spec §6.3 (documentada, no silenciosa):
// las recetas de la spec escriben N(7), N(11), N(14)… como si N(0) fuese Do.
// En engine/audio.js N(semi) = 440·2^(semi/12), es decir N(0) = La4, y con
// esos números el kit sonaría en Mi mayor, no en el Sol del motivo (§6.2:
// raíz MIDI 67 = Sol4). Aquí cada N() de la spec va desplazado −9 semitonos,
// que es exactamente lo que convierte su intención (Sol–Si–Re) en sonido:
//   gleam    arp N(19,23,26)  -> N(10,14,17)   = Sol5–Si5–Re6 (motivo +8ª)
//   rainbow  arp N(7..31)     -> N(-2..22)     = Sol4..Sol6, 7 bandas
//   eclipseIn arp N(-5,-1,2)  -> N(-14,-10,-7) = Sol3–Si3–Re4 (motivo −8ª)
// El resto de parámetros (duraciones, volúmenes, ritmos) es el de la spec.
// ============================================================================

/** Semitonos desde La4 -> Hz. Idéntica a la N de engine/audio.js. */
export const noteHz = (semi) => 440 * Math.pow(2, semi / 12);
/** MIDI -> Hz (69 = La4 = 440). */
export const midiHz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const clamp01 = (v, fallback = 1) =>
  Number.isFinite(v) ? clamp(v, 0, 1) : fallback;

// ---------------------------------------------------------------------------
// §6.2 · Motivo de 3 notas: Sol–Si–Re, ritmo «ta-tá… ¡ta!»
// Cada tiempo del Compás del Alba toca una nota: J=Sol, K=Si, L=Re.
// ---------------------------------------------------------------------------
export const CUERNO_MOTIF = Object.freeze([
  Object.freeze({ beat: 0, slot: "J", ability: "gleam", name: "Sol", midi: 67, semi: -2, at: 0 }),
  Object.freeze({ beat: 1, slot: "K", ability: "gallop", name: "Si", midi: 71, semi: 2, at: 0.14 }),
  Object.freeze({ beat: 2, slot: "L", ability: "rainbow", name: "Re", midi: 74, semi: 5, at: 0.34 }),
].map((n) => Object.freeze({ ...n, hz: midiHz(n.midi) })));

/** Nota del motivo por tiempo del Compás: 0|1|2, "J"|"K"|"L" o id de habilidad. */
export function compasNote(slot) {
  if (typeof slot === "number") return CUERNO_MOTIF[slot] ?? null;
  if (typeof slot === "string") {
    const s = slot.trim().toLowerCase();
    return (
      CUERNO_MOTIF.find(
        (n) => n.slot.toLowerCase() === s || n.ability === s,
      ) ?? null
    );
  }
  return null;
}

function requirePrimitives(prim, needed) {
  const missing = needed.filter((k) => typeof prim?.[k] !== "function");
  if (missing.length) {
    throw new TypeError(
      `cuerno-audio: faltan primitivas inyectables: ${missing.join(", ")} ` +
        `(se esperan las de engine/audio.js: tone/noise/arp/chord)`,
    );
  }
}

// Timbre del motivo (§6.2): fundamental triangle + cola de armónico sine.
function motifTone(prim, hz, at, dur, vol) {
  prim.tone(hz, 0, dur, vol, "triangle", at);
  prim.tone(hz * 2, 0, dur * 0.6, vol * 0.3, "sine", at);
}

/**
 * Toca UNA nota del motivo (la del tiempo del Compás que se acaba de marcar).
 * Devuelve la nota tocada, o null si el slot no existe (no suena nada).
 */
export function playCompasNote(prim, slot, opts = {}) {
  requirePrimitives(prim, ["tone"]);
  const note = compasNote(slot);
  if (!note) return null;
  const vol = 0.05 * clamp01(opts.volume, 1);
  if (vol <= 0) return note;
  const octave = Number.isFinite(opts.octave) ? Math.trunc(opts.octave) : 0;
  motifTone(prim, note.hz * Math.pow(2, octave), opts.at ?? 0, opts.dur ?? 0.32, vol);
  return note;
}

/**
 * Motivo completo. Variantes (§6.2):
 *  - "normal":  Sol–Si–Re en 0 / 0,14 / 0,34 s (compás completado).
 *  - "eclipse": una octava abajo y estirado ×2 (totalidad).
 *  - "victory": al derecho y del revés (6 notas).
 * Devuelve las notas programadas [{name, midi, hz, at}] para HUD/tests.
 */
export function playCuernoMotif(prim, opts = {}) {
  requirePrimitives(prim, ["tone"]);
  const variant = opts.variant ?? "normal";
  const vol = 0.05 * clamp01(opts.volume, 1);
  const baseAt = opts.at ?? 0;
  let seq;
  if (variant === "eclipse") {
    seq = CUERNO_MOTIF.map((n) => ({ ...n, midi: n.midi - 12, at: n.at * 2, dur: 0.9 }));
  } else if (variant === "victory") {
    const back = [...CUERNO_MOTIF].reverse();
    seq = [
      ...CUERNO_MOTIF.map((n) => ({ ...n, dur: 0.4 })),
      ...back.map((n, i) => ({ ...n, at: 0.62 + i * 0.17, dur: 0.55 })),
    ];
  } else if (variant === "normal") {
    seq = CUERNO_MOTIF.map((n) => ({ ...n, dur: 0.42 }));
  } else {
    throw new RangeError(`cuerno-audio: variante de motivo desconocida: ${variant}`);
  }
  const played = seq.map((n) => ({
    name: n.name, midi: n.midi, hz: midiHz(n.midi), at: baseAt + n.at,
  }));
  if (vol > 0) {
    seq.forEach((n, i) => motifTone(prim, played[i].hz, played[i].at, n.dur, vol));
  }
  return played;
}

// ---------------------------------------------------------------------------
// §2.4 / §6.3 · Cascos: superficie, velocidad, forma y anti-spam
// ---------------------------------------------------------------------------
export const HOOF_SURFACES = Object.freeze({
  // §5.2: el suelo se lee también por los pies.
  cuarzo: Object.freeze({ type: "bandpass", f0: 1900, q: 3.0, vol: 0.04 }), // brillante
  raiz: Object.freeze({ type: "lowpass", f0: 700, q: 1.2, vol: 0.045 }), // mate
  hielo: Object.freeze({ type: "bandpass", f0: 2600, q: 4.0, vol: 0.038 }), // cristal
  arena: Object.freeze({ type: "bandpass", f0: 900, q: 0.8, vol: 0.025 }), // suave
  prisma: Object.freeze({ type: "bandpass", f0: 1300, q: 2.4, vol: 0.035 }), // §6.3
});

/**
 * Presupuesto de cascos (§6.3: máx. 4/s). Ventana deslizante pura: el tiempo
 * entra por parámetro, así que es determinista y testeable sin reloj.
 * A galope máximo (3 Hz, 2 apoyos/ciclo = 6/s) el presupuesto descarta el
 * exceso en vez de convertir los cascos en ametralladora: es lo pedido.
 */
export function createHoofGate({ maxPerSecond = 4, windowMs = 1000 } = {}) {
  if (!(maxPerSecond > 0) || !(windowMs > 0)) {
    throw new RangeError("cuerno-audio: hoofGate necesita maxPerSecond y windowMs > 0");
  }
  let stamps = [];
  return Object.freeze({
    tryAcquire(nowMs) {
      if (!Number.isFinite(nowMs)) return false;
      stamps = stamps.filter((t) => nowMs - t < windowMs);
      if (stamps.length >= maxPerSecond) return false;
      stamps.push(nowMs);
      return true;
    },
    /** Cuántos cascos han sonado dentro de la ventana que termina en nowMs. */
    count(nowMs) {
      return stamps.filter((t) => nowMs - t < windowMs).length;
    },
    reset() { stamps = []; },
  });
}

// ---------------------------------------------------------------------------
// §6.3 · Recetas del kit (gleam / gallop / rainbow / hoof / eclipseIn/Out)
// ---------------------------------------------------------------------------
export const CUERNO_SFX_NAMES = Object.freeze([
  "gleam", "gallop", "rainbow", "hoof", "eclipseIn", "eclipseOut",
]);

/**
 * Construye las 6 recetas en estilo BANK a partir de primitivas inyectadas.
 * En el juego:  ...createCuernoBank({ tone, noise, arp, chord, N })
 * dentro del objeto BANK de engine/audio.js (ver README.md).
 * Sin argumentos, cada receta suena como en la spec §6.3 (sfx() las llama
 * sin args). Opciones extra por llamada, todas opcionales:
 *   volume 0..1 · form 1..5 (forma 5: cascos −6 dB, §2.6) ·
 *   empowered (J+/K+/L+ del Compás) · prrrf=false en gallop si el
 *   rainbowPuff de cuerno-kit sigue sonando aparte (evita duplicarlo) ·
 *   hoof: surface, speedNorm 0..1, foot "near"|"far", reduceMotion (×0,6).
 * Si se inyecta `hoofGate` (+ `now`), la receta hoof respeta el presupuesto
 * de 4/s y devuelve false cuando descarta; el resto devuelve true.
 * Los 4 cascos internos de gallop NO pasan por el gate: son un solo
 * lanzamiento de K (cd 1400 ms), no el galope de crucero.
 */
export function createCuernoBank(prim, { hoofGate = null, now = () => Date.now() } = {}) {
  requirePrimitives(prim, ["tone", "noise", "arp", "chord"]);
  const { tone, noise, arp, chord } = prim;
  const N = typeof prim.N === "function" ? prim.N : noteHz;
  const volOf = (opts) => clamp01(opts?.volume, 1);
  const hoofGain = (opts) =>
    volOf(opts) *
    (opts?.form === 5 ? 0.5 : 1) * // §2.6: galope silencioso forma 5 (−6 dB)
    (opts?.reduceMotion ? 0.6 : 1); // §2.4: el sonido es información

  const bank = {
    // J · Onda arcoíris: lanza que nace del cuerno y se abre en colores.
    // Cd 480 ms (el más rápido del kit): breve y floja para no fatigar.
    gleam: (opts = {}) => {
      const v = volOf(opts);
      if (v <= 0) return false;
      tone(1180, 1760, 0.16, 0.045 * v, "sine"); // filo de luz
      arp([N(10), N(14), N(17)], 0.035, 0.18, 0.03 * v, "triangle", 0.03); // motivo +8ª
      noise(0.12, 0.02 * v, 0, { type: "highpass", f0: 5200 });
      if (opts.empowered) tone(N(22), 0, 0.22, 0.028 * v, "triangle", 0.07); // J+: lanza extra
      return true;
    },

    // K · Prrrf arcoíris: resoplido + arranque de galope 2+2 («ta-tá… ta-tá»).
    gallop: (opts = {}) => {
      const v = volOf(opts);
      if (v <= 0) return false;
      const hv = hoofGain(opts);
      if (opts.prrrf !== false) {
        noise(0.22, 0.07 * v, 0, { f0: 900, f1: 300, q: 0.8 }); // prrrf
        tone(180, 70, 0.18, 0.04 * v, "triangle", 0, { vibrato: 24 });
      }
      [0, 0.11, 0.24, 0.35].forEach((at, i) =>
        noise(0.045, 0.05 * hv, at + 0.05, {
          type: "bandpass", f0: i % 2 ? 1500 : 1100, q: 2.2,
        }),
      );
      if (opts.empowered) {
        // K+: galope de verdad — viento de estela y el Re que cierra el motivo.
        noise(0.5, 0.03 * v, 0.1, { f0: 700, f1: 2400, q: 0.7, attack: 0.06 });
        tone(CUERNO_MOTIF[2].hz * 2, 0, 0.3, 0.03 * v, "triangle", 0.42);
      }
      return true;
    },

    // L · Estampida / Corona: siete bandas que se abren (Sol4→Sol6).
    rainbow: (opts = {}) => {
      const v = volOf(opts);
      if (v <= 0) return false;
      arp([N(-2), N(2), N(5), N(10), N(14), N(17), N(22)], 0.045, 0.5, 0.04 * v, "triangle");
      chord([N(-2), N(5), N(10)], 0.8, 0.03 * v, "sine", 0.32); // Sol–Re–Sol
      noise(0.6, 0.025 * v, 0.1, { f0: 600, f1: 3200, q: 0.7 });
      if (opts.empowered) {
        // L+: las 3 estrellas de sueño que quedan en el suelo, tintineando.
        arp([N(17), N(14), N(10)], 0.12, 0.35, 0.025 * v, "sine", 0.55);
      }
      return true;
    },

    // Casco suelto del galope de crucero (§2.4): solo en eventos de apoyo
    // (fases 0,12 y 0,62 del ciclo), volumen ∝ speedNorm, tono por superficie.
    hoof: (opts = {}) => {
      const v = hoofGain(opts);
      if (v <= 0) return false;
      if (hoofGate && !hoofGate.tryAcquire(now())) return false; // anti-spam 4/s
      const surf = HOOF_SURFACES[opts.surface] ?? HOOF_SURFACES.prisma;
      const speed = clamp01(opts.speedNorm, 1);
      const foot = opts.foot === "far" ? 0.92 : opts.foot === "near" ? 1.15 : 1;
      noise(0.04, surf.vol * v * (0.35 + 0.65 * speed), opts.at ?? 0, {
        type: surf.type, f0: Math.round(surf.f0 * foot), q: surf.q,
      });
      return true;
    },

    // Eclipse, entrada: motivo grave estirado + el mundo que se apaga.
    // (El −8 dB del mundo es duckMusic en el motor, no esta receta.)
    eclipseIn: (opts = {}) => {
      const v = volOf(opts);
      if (v <= 0) return false;
      arp([N(-14), N(-10), N(-7)], 0.28, 1.1, 0.05 * v, "sine"); // Sol3–Si3–Re4
      tone(98, 49, 1.4, 0.06 * v, "triangle", 0, { attack: 0.4 }); // Sol2→Sol1
      return true;
    },

    // Eclipse, salida / anillo de diamante: el motivo vuelve a casa (Sol4).
    eclipseOut: (opts = {}) => {
      const v = volOf(opts);
      if (v <= 0) return false;
      arp([N(-7), N(-10), N(-14), N(-2)], 0.12, 0.7, 0.045 * v, "triangle");
      noise(0.5, 0.03 * v, 0.2, { type: "highpass", f0: 4000 });
      return true;
    },
  };
  return Object.freeze(bank);
}

// ---------------------------------------------------------------------------
// §6.1 · Banco de voz determinista (patrón stitchoMoment)
// Sin aleatorios: contexto + semilla -> siempre la misma línea.
// ---------------------------------------------------------------------------
export const CUERNO_FORMS = Object.freeze([
  { form: 1, name: "Cuernín · Semilla", epithet: "El brote que galopa",
    evoLine: "¡Tengo patas! ¡Cuatro! ¡A estrenarlas!" },
  { form: 2, name: "Destello · Naciente", epithet: "La primera luz que corre",
    evoLine: "El alba llega antes si la persigues." },
  { form: 3, name: "Kirín Aurora", epithet: "El puente entre dos cielos",
    evoLine: "Cruzo el cielo sin pedir permiso." },
  { form: 4, name: "Serafín Aurora", epithet: "La vela que no se apaga",
    evoLine: "Que nadie se pierda: yo alumbro el camino." },
  { form: 5, name: "Cuerno Eclipse", epithet: "La noche que eligió galopar",
    evoLine: "No tapo el sol. Le doy un respiro." },
].map(Object.freeze));

export const CUERNO_LINES = Object.freeze({
  selector: Object.freeze([
    "¿Yo? ¡Yo! ¡A galopar!",
    "Prometo no dormirme en la salida. Otra vez.",
    "El alba y yo tenemos un trato.",
  ]),
  idle: Object.freeze([
    "¿Eso era una mariposa o un plan?",
    "Estoy quieto. Mis patas negocian.",
    "Prrrf. Perdón, era el viento. Era yo.",
  ]),
  rest: Object.freeze([
    "Cinco minutos. El prado me guarda el sitio.",
    "No duermo: pastoreo sueños.",
  ]),
  run: Object.freeze([
    "¡Más rápido que la sombra!",
    "¡El suelo es un tambor!",
    "¡Atrápame, mañana!",
  ]),
  hurt: Object.freeze([
    "¡Ay! ¡Eso era mi crin favorita!",
    "Vale. Ahora galopo enfadado.",
  ]),
  victory: Object.freeze([
    "¿Lo habéis visto? ¡Ha sido el galope!",
    "Reverencia… y a merendar.",
  ]),
  collect: Object.freeze([
    "Brilla. Por tanto, viene conmigo.",
    "Para la familia. Bueno, lo llevo yo.",
  ]),
  boss: Object.freeze([
    "Grande, ¿eh? Yo traigo el amanecer.",
    "Puedes tapar el sol. Yo sé volver.",
  ]),
  eclipse: Object.freeze([
    "Respira, sol. Yo vigilo.",
    "La noche también es un prado.",
  ]),
  eclipseExit: Object.freeze(["¿Ves? Siempre vuelve."]),
  "duo:kilo": Object.freeze(["Kilo, toca: yo galopo a compás."]),
  "duo:michi": Object.freeze(["Michi, tu sombra y mi luz: trato."]),
  "duo:nacar": Object.freeze(["Nácar, tu ola y mi galope llegan a la vez."]),
  "duo:stitcho": Object.freeze(["Stitcho, no muerdas la estela. Otra vez."]),
});

// Pose sugerida por evento (§2.5): el arte decide cómo dibujarla.
const MOMENT_POSES = Object.freeze({
  selector: Object.freeze(["bow", "prance"]),
  idle: Object.freeze(["pawing", "headToss", "sneeze"]),
  rest: Object.freeze(["rest"]),
  run: Object.freeze(["gallop"]),
  hurt: Object.freeze(["flinch"]),
  victory: Object.freeze(["prance", "bow"]),
  collect: Object.freeze(["prance"]),
  boss: Object.freeze(["rear"]),
  eclipse: Object.freeze(["rear", "stargaze"]),
  eclipseExit: Object.freeze(["headToss"]),
  camp: Object.freeze(["bow", "rest"]),
  duo: Object.freeze(["prance"]),
});

// Hash determinista (FNV-1a) para semillas numéricas o de texto.
function seedHash(seed) {
  const s = String(seed ?? 0);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
const pick = (arr, seed) => arr[seedHash(seed) % arr.length];

/** Línea determinista por contexto+semilla. Contexto desconocido -> null. */
export function cuernoLine(context, seed = 0) {
  const lines = CUERNO_LINES[context];
  return lines?.length ? pick(lines, seed) : null;
}

/**
 * Momento de voz cableable: evento -> línea + pose sugerida + identidad de
 * forma + variante de motivo a tocar (o null). Determinista en
 * (evento, forma, semilla, compañero). Evento desconocido -> null.
 * Eventos: selector idle rest run hurt victory collect boss eclipse
 * eclipseExit camp duo (con { partner: "kilo"|"michi"|"nacar"|"stitcho" }).
 * En camp la línea es la de evolución de la forma (§2.6); las 3 líneas
 * actuales de family-camp-model se conservan allí, no se duplican aquí.
 */
export function cuernoMoment(event, form = 1, seed = 0, { partner } = {}) {
  const f = CUERNO_FORMS[clamp(Math.trunc(form) || 1, 1, 5) - 1];
  let line = null;
  if (event === "camp") line = f.evoLine;
  else if (event === "duo") line = cuernoLine(`duo:${partner}`, seed);
  else line = cuernoLine(event, seed);
  if (line === null) return null;
  const motif =
    event === "eclipse" ? "eclipse"
    : event === "eclipseExit" || event === "victory" ? "victory"
    : event === "selector" || event === "camp" ? "normal"
    : null;
  return Object.freeze({
    event,
    form: f.form,
    formName: f.name,
    epithet: f.epithet,
    line,
    pose: pick(MOMENT_POSES[event] ?? ["idle"], `${event}:${seed}`),
    motif,
  });
}

// ---------------------------------------------------------------------------
// Tema de sala (Bosque del Prisma) — sí aplica: hoy la fila de Cuerno en
// WORLD1_SCORES hereda `cueva` (menor, 92 bpm, raíz Do), que contradice su
// paleta sunrise-prism y su motivo en Sol mayor. Formato exacto de
// engine/music.js THEMES (patrones de 16 pasos; escalas e instrumentos
// válidos del motor). Raíz Sol3 (MIDI 55): la melodía a octava 12 vive
// alrededor del Sol4 del motivo. Percusión = cascos 2+2 en el charles.
// ---------------------------------------------------------------------------
export const CUERNO_ROOM_THEME = Object.freeze({
  name: "prisma",
  bpm: 126, root: 55, scale: "major", swing: 0.06,
  chords: Object.freeze([[0, "maj"], [9, "min"], [5, "maj"], [7, "maj"]]
    .map((c) => Object.freeze(c))), // Sol · Mi m · Do · Re
  pad: 0.34,
  bass: "x.....x...x.....",
  arp: "x..x..x...x..x..", arpInst: "flute",
  melody: Object.freeze({ rhythm: "x..x..x....x....", inst: "bell", oct: 12, seed: 137 }),
  drums: Object.freeze({ k: "x.......x.......", s: null, h: "x.x...x.x......." }),
});

/** Fila WORLD1_SCORES propuesta: [base, bpm, root, motif de 8 grados 0..6].
 *  El motivo arranca 0-2-4 = Sol–Si–Re en grados de la escala mayor. */
export const CUERNO_WORLD1_ROW = Object.freeze([
  "prisma", 126, 55, Object.freeze([0, 2, 4, 6, 4, 2, 1, 0]),
]);

// ---------------------------------------------------------------------------
// Grabador para tests y para otros mini-agentes: primitivas que apuntan
// cada llamada en vez de sonar. arp/chord se apuntan como UNA llamada
// (en engine/audio.js se expanden a tones; aquí interesa la receta).
// ---------------------------------------------------------------------------
export function createRecordingPrimitives() {
  const calls = [];
  return {
    calls,
    N: noteHz,
    tone: (f0, f1, dur, vol, wave = "sine", at = 0, opt = {}) =>
      calls.push({ tipo: "tone", f0, f1, dur, vol, wave, at, opt }),
    noise: (dur, vol, at = 0, opt = {}) =>
      calls.push({ tipo: "noise", dur, vol, at, opt }),
    arp: (notes, step, dur, vol, wave = "triangle", at = 0) =>
      calls.push({ tipo: "arp", notes: [...notes], step, dur, vol, wave, at }),
    chord: (notes, dur, vol, wave = "triangle", at = 0) =>
      calls.push({ tipo: "chord", notes: [...notes], dur, vol, wave, at }),
  };
}
