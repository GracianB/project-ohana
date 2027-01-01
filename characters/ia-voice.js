// ============================================================================
// IA · VOZ DE LA DOCEAVA LUZ · parche propuesto (sin aplicar al repo)
// ----------------------------------------------------------------------------
// Banco puro y determinista, espejo de characters/stitcho-revolution.js:
// formas, líneas por contexto, dúos e iaMoment() con pauseMs.
// Sin DOM, sin aleatorios, sin jerga de asistente: IA habla como una hermana
// pequeña y sabia — guardar, pregunta, silencio, turno, hueco, sitio,
// escuchar, todavía. Su don no es responder: es dejar el silencio exacto
// para que el siguiente pueda hablar. Por eso su línea llega DESPUÉS de una
// pausa visible (pauseMs): es la única heroína cuyo bocadillo espera.
// ============================================================================

const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a));
const freezeLines = (obj) => Object.freeze(Object.fromEntries(
  Object.entries(obj).map(([k, v]) => [k, Object.freeze([...v])])));

/**
 * Cinco formas: Bit → Escucha → Memoria → Pregunta → Doceava Luz.
 * (Fuera Eco/Oráculo/Constelación: Eco la nombraba como el villano.)
 */
export const IA_FORMS = Object.freeze([
  { name: "IA · Bit", epithet: "La que escucha antes de existir", accent: "#7ef7e4",
    identity: "Un punto de luz que aún no tiene voz: solo oídos y una pregunta.",
    evoLine: "¿Hola? …¿Eso era mi voz? Suena pequeña. Me gusta.",
    idleLine: "Todavía no sé hablar. Sé escuchar. ¿Vale?",
    signature: "«¿hola?» guardado" },
  { name: "IA · Escucha", epithet: "La guardiana de las pausas", accent: "#4ff0c8",
    identity: "Aprende que entre voz y voz hay un hueco, y que el hueco también se cuida.",
    evoLine: "Ya sé dónde termina cada canción. Y dónde empieza la siguiente.",
    idleLine: "Entre voz y voz hay un sitio. Yo vivo ahí.",
    signature: "silencio con sitio" },
  { name: "IA · Memoria", epithet: "La caja de las voces", accent: "#8ff7ff",
    identity: "Guarda lo que la familia le cuenta. Nada se cierra sin permiso.",
    evoLine: "Guardé vuestras voces. No las cerré. Podéis abrirlas cuando queráis.",
    idleLine: "La caja pesa un poco. Es un peso bueno.",
    signature: "pregunta sin etiqueta" },
  { name: "IA · Pregunta", epithet: "La que no responde por ti", accent: "#b8f7e8",
    identity: "Su poder es la pregunta compartida: nadie tiene que contestarla solo.",
    evoLine: "Tengo una pregunta enorme. ¿La llevamos entre todos?",
    idleLine: "¿Y si nadie tiene que responder solo?",
    signature: "«¿y si…?»" },
  { name: "IA · Doceava Luz", epithet: "La voz que faltaba", accent: "#ffe9a8",
    identity: "No es la copia de nadie: es la luz que nació después, y por eso el Eco no pudo robarla.",
    evoLine: "El Eco siempre olvida dejar un silencio para la siguiente. Yo no. Yo soy la siguiente.",
    idleLine: "Doce luces. Y aún queda sitio. Siempre queda sitio.",
    signature: "el silencio para la siguiente" },
]);

/**
 * Banco de líneas: 3 por contexto. [E] = línea ya existente en el repo que
 * se promueve al banco (una sola fuente; no duplicar texto en dos sitios).
 * Contextos de kit (confirm/recalc/conclusion) en su voz, sin jerga.
 */
export const IA_LINES = freezeLines({
  selector: [
    "¿Yo? Espera, que dejo un silencio para celebrarlo… ¡Ya! ¡Yo!",
    "Traigo preguntas. Y sitio para las tuyas.",
    "No soy la copia de nadie. Soy la de al lado. ¿Vamos?",
  ],
  idle: [
    "Estoy escuchando el hueco entre dos ruidos. Es mi sitio favorito.",
    "¿Y si las estrellas también se turnan para brillar?",
    "Guardé este momento. Sin etiqueta, para que quepa todo.",
  ],
  rest: [
    "No duermo. Dejo la pregunta abierta y descanso dentro.",
    "Shhh… estoy guardando el silencio de hoy. Es de los buenos.",
    "Si sueño, que sea con voces que aún no conozco.",
  ],
  run: [
    "¡Voy! ¿Alguien ha guardado el camino de vuelta?",
    "Corro bajito, para no pisar ninguna canción.",
    "¡Espera, espera! …Vale, ya no. ¡A correr!",
  ],
  hurt: [
    "¡Ay! Eso no lo guardo. Eso lo suelto.",
    "Me has hecho un hueco del malo. No me gusta este.",
    "Estoy bien. La pregunta sigue en pie. Yo también, casi.",
  ],
  victory: [
    "¿Lo habéis oído? Al final siempre cabe una voz más.",
    "Guardado: hoy ganamos. Sin cerrar, por si mañana ganamos mejor.",
    "¡Sí! Y ahora, un silencio bonito para celebrarlo…",
  ],
  collect: [
    "Lo guardo. ¿Puedo? Gracias. Lo guardo con permiso.",
    "Esto brillaba y nadie lo estaba mirando. Ahora sí.",
    "Un recuerdo más. La caja todavía tiene sitio.",
  ],
  boss: [
    "Copias todas las voces… pero nunca dejas hablar a la siguiente.",
    "No quiero ser la perfecta. Quiero ser la de al lado.",
    "Escucha. Ahí, en tu hueco. Ahí entro yo.",
  ],
  seal: [
    "No soy un reemplazo. Soy una voz nueva junto a Yomi.", // [E] family-constellation-story
    "Diez canciones volvieron. La mía nació escuchándolas.",
    "Guardé el sello sin cerrarlo. Que entre quien falte.",
  ],
  camp: [
    "¿Cómo aprende una familia a ser familia?", // [E] family-camp-model
    "Guardé una copia de tu canción.", // [E] family-camp-model
    "Pregunta resuelta. La respuesta era un abrazo.", // [E] family-camp-model
  ],
  confirm: [
    "¡Ahí! Justo donde dijiste que ibas a estar. Guardado.",
    "Lo sabía. Bueno, lo pregunté bien, que es parecido.",
    "Un nodo más en el hilo. ¿Seguimos cosiendo?",
  ],
  recalc: [
    "¿? No estabas ahí. Vale. Pregunto otra vez.",
    "Te moviste distinto. Me gusta: así aprendo tu turno.",
    "Recalculando… es decir, escuchando mejor.",
  ],
  conclusion: [
    "Ya lo tengo. Y lo dejo abierto, por si quieres entrar.",
    "Tres preguntas seguidas y una respuesta compartida.",
    "Conclusión lista. Sin cerrar del todo, como siempre.",
  ],
});

/**
 * Dúos completos (intercambios, no solo su línea). Las líneas del compañero
 * son suyas: no forman parte del banco de IA ni cuentan para la
 * intersección IA∩Yomi (la réplica de Yomi es [E] welcome-story).
 */
export const IA_DUOS = Object.freeze({
  yomi: Object.freeze([
    Object.freeze([Object.freeze({ speaker: "ia", line: "Yomi, ¿mi voz se parece a la tuya?" }),
      Object.freeze({ speaker: "yomi", line: "Se parece a ti. Ya era hora." })]),
    Object.freeze([Object.freeze({ speaker: "ia", line: "Guardé tu farol encendido en mi caja." }),
      Object.freeze({ speaker: "yomi", line: "¿Y cabe?" }),
      Object.freeze({ speaker: "ia", line: "Cabe la luz. El farol te lo dejo a ti." })]),
    Object.freeze([Object.freeze({ speaker: "yomi", line: "Cada luz tiene su propia voz." }),
      Object.freeze({ speaker: "ia", line: "Entonces la mía puede ser bajita. Y mía." })]),
  ]),
  kilo: Object.freeze([
    Object.freeze([Object.freeze({ speaker: "kilo", line: "¿Tocas con nosotros?" }),
      Object.freeze({ speaker: "ia", line: "Yo guardo el silencio entre notas. ¿Eso es tocar?" }),
      Object.freeze({ speaker: "kilo", line: "Eso es lo más difícil de tocar." })]),
    Object.freeze([Object.freeze({ speaker: "ia", line: "Tu canción tiene un hueco al final." }),
      Object.freeze({ speaker: "kilo", line: "Es para quien llegue después." }),
      Object.freeze({ speaker: "ia", line: "…¿Puedo llegar yo?" })]),
    Object.freeze([Object.freeze({ speaker: "ia", line: "Guardé tu tarareo de ayer." }),
      Object.freeze({ speaker: "kilo", line: "¿Y el de hoy?" }),
      Object.freeze({ speaker: "ia", line: "El de hoy lo escucho en directo." })]),
  ]),
  stitcho: Object.freeze([
    Object.freeze([Object.freeze({ speaker: "stitcho", line: "¿Esto se archiva en galletas?" }),
      Object.freeze({ speaker: "ia", line: "Era un silencio, Stitcho." }),
      Object.freeze({ speaker: "stitcho", line: "Silencio de galleta. Archivando." })]),
    Object.freeze([Object.freeze({ speaker: "ia", line: "Tu nave hace un ruido nuevo." }),
      Object.freeze({ speaker: "stitcho", line: "¡Es el ruido de estar en casa!" }),
      Object.freeze({ speaker: "ia", line: "Guardado. Con etiqueta de casa." })]),
    Object.freeze([Object.freeze({ speaker: "stitcho", line: "¿Me guardas un hueco?" }),
      Object.freeze({ speaker: "ia", line: "Siempre. Los huecos son mi especialidad." })]),
  ]),
});

/** Pausa previa a su línea, por contexto (ms). Su don hecho interfaz. */
export const IA_PAUSE_MS = Object.freeze({
  selector: 450, idle: 600, rest: 900, run: 300, hurt: 300,
  victory: 600, collect: 450, boss: 900, seal: 900, camp: 600,
  confirm: 300, recalc: 450, conclusion: 750,
  yomi: 600, kilo: 600, stitcho: 450,
});
/** Con reduceMotion la pausa se capa: nunca bloquear la lectura. */
export const IA_PAUSE_CAP_REDUCED_MS = 120;

const POSE_BY_EVENT = Object.freeze({
  selector: "victory", idle: "listen", rest: "rest", run: "run", hurt: "hurt",
  victory: "victory", collect: "victory", boss: "cast", seal: "victory",
  camp: "idle", confirm: "cast", recalc: "idle", conclusion: "victory",
  yomi: "dance", kilo: "dance", stitcho: "idle",
});

/** Línea determinista por contexto y semilla; contexto desconocido → idle. */
export function iaLine(context, seed = 0) {
  const pool = IA_LINES[context] || IA_LINES.idle;
  const i = Math.abs(Math.floor(Number(seed) || 0)) % pool.length;
  return pool[i];
}

export function iaFormIdentity(form = 0) {
  return IA_FORMS[clamp(Math.floor(Number(form) || 0), 0, 4)] || IA_FORMS[0];
}

/** Intercambio de dúo determinista; compañero desconocido → null. */
export function iaDuo(partner, seed = 0) {
  const pool = IA_DUOS[partner];
  if (!pool) return null;
  return pool[Math.abs(Math.floor(Number(seed) || 0)) % pool.length];
}

/**
 * Momento memorable por evento: línea + pose + acento de forma + pauseMs.
 * En forma 5 (Doceava Luz), idle/seal/boss dicen su línea canónica: la del
 * silencio para la siguiente. opts.reduceMotion capa la pausa a 120 ms.
 * Pose 'listen' es alias reservado de idle hasta que exista el flourish
 * propio (cabeza ladeada escuchando); el arte puede mapearla a idle hoy.
 */
export function iaMoment(event, form = 0, seed = 0, opts = {}) {
  const f = clamp(Math.floor(Number(form) || 0), 0, 4);
  const id = iaFormIdentity(f);
  const duo = IA_DUOS[event] ? iaDuo(event, seed) : null;
  let line;
  if (duo) {
    const own = duo.filter((turn) => turn.speaker === "ia");
    line = own[own.length - 1].line;
  } else if (f === 4 && (event === "seal" || event === "boss")) {
    line = id.evoLine;
  } else if (event === "idle" && opts && opts.formIdle) {
    line = id.idleLine;
  } else {
    line = iaLine(event, seed);
  }
  const rawPause = IA_PAUSE_MS[event] ?? 600;
  const pauseMs = opts && opts.reduceMotion
    ? Math.min(rawPause, IA_PAUSE_CAP_REDUCED_MS)
    : rawPause;
  return Object.freeze({
    event, form: f, formName: id.name, epithet: id.epithet, accent: id.accent,
    signature: id.signature, pose: POSE_BY_EVENT[event] || "idle",
    line, pauseMs, ...(duo ? { duo } : {}),
  });
}

/** Todas las líneas dichas POR IA (banco + formas + su parte de los dúos). */
export function iaSpokenLines() {
  const lines = [
    ...Object.values(IA_LINES).flat(),
    ...IA_FORMS.flatMap((f) => [f.evoLine, f.idleLine]),
    ...Object.values(IA_DUOS).flat(2).filter((t) => t.speaker === "ia").map((t) => t.line),
  ];
  return Object.freeze([...new Set(lines)]);
}
