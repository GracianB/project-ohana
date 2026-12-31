// ============================================================================
// STITCHO REVOLUTION · ohana-824 · piloto de revolución por personaje.
// Capa pura y determinista: identidad por forma, líneas/momentos contextuales,
// impulso de pose (anticipación, squash/stretch, follow-through) y la
// "Costura de caos" (sinergia J→K→L). Sin DOM, sin aleatorios: testeable.
// Plantilla para el resto del roster: ver docs/STITCHO-REVOLUTION.md.
// ============================================================================

export const STITCHO_FORMS = Object.freeze([
  { name: "Mini Stitcho", epithet: "El huevo que muerde", accent: "#7fb4ff",
    identity: "Cáscara viva: curiosidad pura, orejas enormes, antenas que aprenden.",
    evoLine: "¡Ñam! ¿Eso era el mundo? ¡Quiero más mundo!",
    signature: "eclosión curiosa" },
  { name: "Stitcho", epithet: "El experimento travieso", accent: "#2f6bff",
    identity: "Acrobacia y plasma: galopa, trepa y cose el aire a zarpazos.",
    evoLine: "Familia localizada. Caos… también localizado. ¡A jugar!",
    signature: "galope de plasma" },
  { name: "Stitcho Bravo", epithet: "La tormenta con colmillos", accent: "#1c3fd1",
    identity: "Pintura de guerra cian y garras grandes: protege enseñando los dientes.",
    evoLine: "Que venga el problema. Traigo los colmillos de la familia.",
    signature: "rugido Bravo" },
  { name: "Experimento Ñam", epithet: "El laboratorio que ríe", accent: "#35d7ff",
    identity: "Cuatro brazos, LEDs y jetpack: cada invento acaba en abrazo o explosión pequeña.",
    evoLine: "¡ÑAM! Cuatro brazos: dos para el caos, dos para abrazar.",
    signature: "baile de laboratorio" },
  { name: "Stitcho Nébula", epithet: "La galaxia que eligió hogar", accent: "#8f7bff",
    identity: "Piel de nebulosa y pecas de estrellas: el cosmos entero, de vuelta en casa.",
    evoLine: "Vi todas las estrellas. Ninguna era casa. Esta sí.",
    signature: "aurora Nébula" },
]);

export const STITCHO_LINES = Object.freeze({
  selector: ["¿Yo? ¡YO! Buena elección, familia.", "Paredes, plasma y merienda. En ese orden… o no.", "Si hay un atajo imposible, ya lo estoy trepando."],
  idle: ["Ñam… ¿eso se come?", "Estoy quieto. Mi cola no opina igual.", "Escucho algo. Es mi estómago haciendo planes."],
  rest: ["Cinco minutos. Las antenas recargan…", "No duermo. Vigilo con los ojos cerrados.", "Zzz… ñam… zzz…"],
  run: ["¡Más rápido que el problema!", "¡El suelo es lava? ¡Pues a galopar!", "¡Atrápame, viento!"],
  hurt: ["¡Ay! Eso era mi oreja favorita.", "Vale. Ahora sí me he enfadado un poquito.", "¡Ñam! Eso se devuelve."],
  victory: ["¡Familia gana! ¡Caos también, pero de lejos!", "Aterrizaje perfecto. Esta vez sí.", "¿Lo habéis visto? ¡Decid que lo habéis visto!"],
  collect: ["¡Mío! Digo… ¡nuestro!", "Brilla. Por tanto, es importante.", "Lo guardo en el bolsillo de la familia."],
  boss: ["Grande, ¿eh? Yo tengo cuatro brazos de argumentos.", "Error 626: familia no encontrada… ¡ahora sí!", "Ruge tú primero. Yo cosecho el eco."],
  kilo: ["Kilo, toca algo bonito. Yo pongo el caos a compás.", "Tu canción me ordena las antenas. Casi."],
  chispin: ["Chispín, tu nube y mi caos: ¡costura perfecta!", "Si tú eres el rayo, yo soy el trueno que ríe."],
  cat: ["Michi, no me mires así. La cometa empezó ella.", "Tú ronroneas, yo coso el cielo. Trato hecho."],
  camp: ["He encontrado un atajo. Está arriba. Y hay merienda.", "¡Era una cometa! ¡ERA UNA COMETA! …y ahora es mi amiga.", "Aterrizaje perfecto. Casi. La familia aplaude igual."],
  stitch: ["¡COSTURA DE CAOS!", "¡Tres puntadas y a brillar!", "¡ÑAM COSMICO!"],
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a));

/** Línea determinista por contexto y semilla (sin aleatorios por frame). */
export function stitchoLine(context, seed = 0) {
  const pool = STITCHO_LINES[context] || STITCHO_LINES.idle;
  const i = Math.abs(Math.floor(seed)) % pool.length;
  return pool[i];
}

export function stitchoFormIdentity(form = 0) {
  return STITCHO_FORMS[clamp(Math.floor(form), 0, 4)] || STITCHO_FORMS[0];
}

/**
 * Impulso de pose: anticipación antes del golpe, estiramiento en el aire,
 * aplastamiento al aterrizar, balanceo de celebración y respiro en reposo.
 * Devuelve multiplicadores suaves; reduceMotion lo neutraliza todo.
 */
export function stitchoPoseBoost(pose = {}) {
  const zero = { squashX: 1, squashY: 1, lean: 0, headTilt: 0, earLag: 0, antennaLag: 0, glow: 0, rest: 0, celebrate: 0 };
  if (pose.reduceMotion || pose.state === "dead") return zero;
  const t = Number(pose.t) || 0, st = pose.state || "idle";
  const out = { ...zero };
  if (st === "attack") {
    const k = clamp(pose.atk, 0, 1);
    // anticipación (k<0.35: se encoge) → extensión (k>0.35: se estira al golpe)
    const anti = k < 0.35 ? Math.sin((k / 0.35) * Math.PI) : 0;
    const ext = k >= 0.35 ? Math.sin(((k - 0.35) / 0.65) * Math.PI) : 0;
    out.squashY = 1 - anti * 0.28 + ext * 0.16;
    out.squashX = 1 + anti * 0.24 + ext * 0.20;
    out.lean = -anti * 0.38 + ext * 0.48;
    out.earLag = -0.3 - ext * 0.25;
    out.antennaLag = anti * 0.4 - ext * 0.5;
    out.glow = ext * 0.9;
  } else if (st === "jump") {
    const rawVy = Number(pose.vy) || 0, vy = clamp(Math.abs(rawVy) > 1 ? rawVy / 12 : rawVy, -1, 1);
    out.squashY = 1 + clamp(-vy, 0, 1) * 0.24;
    out.squashX = 1 - clamp(-vy, 0, 1) * 0.14;
    out.earLag = 0.35; out.antennaLag = 0.45;
  } else if (st === "fall" || st === "glide") {
    out.squashY = 0.88; out.squashX = 1.12;
    out.earLag = -0.4 + Math.sin(t * 0.5) * 0.15;
    out.antennaLag = -0.55 + Math.sin(t * 0.7) * 0.12;
  } else if (st === "run") {
    const ph = Number(pose.phase) || 0;
    out.lean = 0.30 + Math.sin(ph * 2) * 0.08;
    out.squashY = 1 + Math.abs(Math.sin(ph)) * 0.12; out.squashX = 1 - Math.abs(Math.sin(ph)) * 0.07;
    out.earLag = -0.35 + Math.sin(ph * 2) * 0.18;
    out.antennaLag = -0.4 + Math.sin(ph * 2 - 0.8) * 0.22; // follow-through
    out.headTilt = Math.sin(ph * 2) * 0.04;
  } else if (st === "victory" || st === "dance") {
    out.celebrate = 1;
    out.squashY = 1 + Math.abs(Math.sin(t * 0.22)) * 0.18;
    out.squashX = 1 - Math.abs(Math.sin(t * 0.22)) * 0.03;
    out.headTilt = Math.sin(t * 0.22) * 0.16;
    out.earLag = Math.sin(t * 0.44) * 0.4;
    out.glow = 0.7 + Math.sin(t * 0.3) * 0.3;
  } else if (st === "rest" || (st === "idle" && pose.flourish > 0 && pose.flourishN % 6 === 1)) {
    out.rest = 1;
    out.squashY = 0.78 + Math.sin(t * 0.06) * 0.04; // acurrucado de verdad
    out.squashX = 1.18;
    out.headTilt = 0.28;
    out.earLag = -0.18; out.antennaLag = 0.3;
  } else if (st === "idle") {
    out.squashY = 1 + Math.sin(t * 0.07) * 0.05;
    out.squashX = 1 - Math.sin(t * 0.07) * 0.03;
    out.headTilt = Math.sin(t * 0.045) * 0.06;
    out.antennaLag = Math.sin(t * 0.09 - 0.6) * 0.14;
  } else if (st === "hurt") {
    const h = clamp(pose.hurt, 0, 1);
    out.squashY = 1 - h * 0.07; out.squashX = 1 + h * 0.06;
    out.lean = -h * 0.2; out.earLag = -0.6 * h; out.antennaLag = 0.5 * h;
  } else if (st === "cast") {
    const k = clamp(pose.cast, 0, 1);
    const pulse = Math.sin(k * Math.PI);
    out.squashY = 1 + pulse * 0.05; out.squashX = 1 + pulse * 0.04;
    out.glow = pulse * 1.1;
    out.antennaLag = -pulse * 0.45;
  }
  const land = clamp(pose.land, 0, 1);
  if (land > 0 && st !== "attack") { out.squashY -= land * 0.22; out.squashX += land * 0.18; }
  return out;
}

/**
 * Costura de caos: alternar habilidades distintas (J plasma=0, K rollo=1,
 * L caos=2) cose puntadas; a la tercera, la siguiente habilidad sale
 * potenciada y la costura se reinicia. Repetir la misma deshace una puntada.
 * Ventana de 6 s entre puntadas. Puro: entra estado, sale estado nuevo.
 */
export const STITCH_WINDOW_MS = 6000;
export function nextStitch(state = {}, slot, now = 0) {
  const prev = Array.isArray(state.sequence) ? state.sequence : [];
  const fresh = now - (Number(state.at) || 0) <= STITCH_WINDOW_MS;
  let sequence = fresh ? [...prev] : [];
  if (sequence.length && sequence[sequence.length - 1] === slot) sequence = sequence.slice(0, -1);
  else sequence.push(slot);
  const empowered = sequence.length >= 3;
  return {
    sequence: empowered ? [] : sequence,
    count: empowered ? 3 : sequence.length,
    empowered,
    at: now,
    line: empowered ? stitchoLine("stitch", now) : null,
  };
}

/** Momento memorable por evento: línea + pose sugerida + acento de forma. */
export function stitchoMoment(event, form = 0, seed = 0) {
  const id = stitchoFormIdentity(form);
  const poseByEvent = { selector: "victory", idle: "idle", rest: "rest", run: "run", hurt: "hurt",
    victory: "victory", collect: "victory", boss: "attack", kilo: "dance", chispin: "cast", cat: "idle", camp: "victory" };
  return { event, form: clamp(Math.floor(form), 0, 4), epithet: id.epithet, accent: id.accent,
    signature: id.signature, pose: poseByEvent[event] || "idle", line: stitchoLine(event, seed) };
}
