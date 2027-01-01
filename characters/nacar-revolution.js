// ============================================================================
// NÁCAR REVOLUTION · oleada S (ohana-834) · «La luz que el Eco no pudo copiar»
// Módulo puro y determinista fusionado: identidad/paleta/poses (personaje) +
// kit «Las cinco perlas» J/K/L/U/P + banco de voz único (música, 22+ contextos).
// Sin DOM, sin aleatorios, sin mutar la entrada. Canon intacto: diez robadas,
// diez sellos, doce familia; Nácar es la undécima luz y no cuenta.
// Hex forma 0 = #A85E14 (3,50:1 vs arena; guardián ≥3:1). Motivo Mi–Sol–Si
// en grados de escala [0,2,4], nunca semitonos. Fuera del núcleo offline
// (CORE_JS_EXCLUDED en sw.js), en el manifiesto completo con su revisión.
// ============================================================================


/** Escala óptica: ×1,15 sobre [48,64,80,96,112], techo duro 140 (curva estándar). */
export const NACAR_OPTICAL_MULTIPLIER = 1.15;
export const NACAR_HEIGHT_CEILING = 140;
export const NACAR_HEIGHT_TARGET = Object.freeze([55, 74, 92, 110, 128]);

/**
 * Flourishes de idle (t en frames, ~60 fps, como characters/rig.js):
 * el primero entra a los 54 frames (0,9 s ≤ 1,2 s) y es la provocación;
 * después alterna descanso/provocación cada ~3,5 s. La provocación dura
 * 1,1 s (66 frames); el descanso, un ciclo de burbuja-z de 2,4 s (144).
 */
export const NACAR_FIRST_FLOURISH_FRAMES = 54;
export const NACAR_FLOURISH_GAP_FRAMES = 210;
export const NACAR_TAUNT_FRAMES = 66;
export const NACAR_REST_FRAMES = 144;

/** Qué flourish toca: par = provocación («ven»), impar = descanso. */
export function nacarFlourishKind(flourishN = 0) {
  return Math.abs(Math.floor(flourishN) || 0) % 2 === 0 ? "taunt" : "rest";
}

// Paleta §2.2 de la spec: cuerpo saturado y oscuro en la base, luz solo en
// núcleo-perla, rim y farolillos. Doble contorno siempre: tinta abisal
// exterior (separa de fondos claros) + rim neón interior (de los oscuros).
// Única desviación de la spec: el cuerpo base de la forma 0 baja de
// #B96A1B a #A85E14 porque el original daba 2,91:1 contra la arena clara
// (#E8D9B0) y el objetivo declarado es ≥3:1; el nuevo da 3,50:1.
export const NACAR_FORMS_ID = Object.freeze([
  { name: "Gota de Luna", epithet: "La luz que no se fue",
    identity: "Gota cerrada, 4 tentáculos-cordón y un núcleo-perla enorme para su tamaño: el 40 % de la campana es corazón.",
    evoLine: "¿Me buscabais? Yo nunca me apagué.",
    signature: "primer latido", silhouette: "gota cerrada, núcleo gigante", lanterns: 1, crownPoints: 0,
    palette: { ink: "#2A1E0E", body: "#A85E14", bodyLight: "#F4A33C", core: "#FFF3C4", rim: "#FFD93B", accent: "#FF8A5C" } },
  { name: "Medusa de Nácar", epithet: "La amiga de la marea",
    identity: "Paraguas ancho y bajo, falda de 8 festones y 3 farolillos que hacen la ola.",
    evoLine: "La marea me conoce. Ahora vosotros también.",
    signature: "ola de farolillos", silhouette: "paraguas ancho, falda festoneada", lanterns: 3, crownPoints: 0,
    palette: { ink: "#0B1E33", body: "#0E5E7A", bodyLight: "#1FA8C9", core: "#EFFFFF", rim: "#3AE6FF", accent: "#7CFFD4" } },
  { name: "Medusa Brújula", epithet: "La que lee corrientes",
    identity: "Campana alta y puntiaguda con aguja-faro en la cúspide que gira buscando el norte.",
    evoLine: "Norte: la familia. Siempre la familia.",
    signature: "aguja que señala", silhouette: "campana alta con aguja-faro", lanterns: 3, crownPoints: 0,
    palette: { ink: "#0A241C", body: "#0E6B4F", bodyLight: "#22B98A", core: "#F4FFD6", rim: "#5CFF9D", accent: "#FFE066" } },
  { name: "Medusa Aurora", epithet: "La cortina que canta",
    identity: "Aletas laterales como cortinas, cintas de 1,6× el cuerpo y un velo aurora tras ella.",
    evoLine: "El cielo también tiene fondo del mar. Mirad.",
    signature: "cortina aurora", silhouette: "aletas-cortina y cintas larguísimas", lanterns: 4, crownPoints: 0,
    palette: { ink: "#1D1033", body: "#5B2A86", bodyLight: "#9B4DCA", core: "#FFF0FA", rim: "#FF5CD6", accent: "#5CFFC4" } },
  { name: "Reina Abisal", epithet: "La undécima luz",
    identity: "Corona festoneada de 11 puntas —¡once!—, 5 perlas orbitando la campana y manto de cintas.",
    evoLine: "Diez luces volvieron a casa. La undécima os estaba esperando.",
    signature: "corona de once", silhouette: "corona de 11 puntas, 5 perlas en órbita", lanterns: 5, crownPoints: 11,
    palette: { ink: "#060D24", body: "#1B2A6B", bodyLight: "#3D5AFE", core: "#FFFFFF", rim: "#4DFFE0", accent: "#B388FF" } },
].map((f) => Object.freeze({ ...f, accent: f.palette.rim, palette: Object.freeze(f.palette) })));

/** Alias del kit: una sola paleta/identidad para personaje y perlas. */
export const NACAR_FORMS = NACAR_FORMS_ID;

export const NACAR_LINES = Object.freeze({
  // Entrada a su sala (sustituye systems/world1-story.js:9, hoy genérica:
  // «El océano se ha quedado sin voz. Pero las perlas todavía respiran»).
  enter: [
    "El Eco vino a por todas las luces. La mía no supo copiarla. Bienvenidos a mi jardín.",
    "Llegué con la marea y me quedé encendida. Pasad, el agua está buena.",
  ],
  seal: [
    "Cinco perlas, un hogar. Y una luz que nunca se fue: la mía.",
    "El sello undécimo no abre ninguna puerta. Solo dice: aquí estuve, brillando.",
  ],
  selector: [
    "¿Yo? Llevo encendida desde antes de que me buscarais.",
    "No toco el suelo. El suelo y yo nos respetamos.",
    "Trae a la familia. Yo pongo la luz.",
  ],
  idle: [
    "Escucho el agua. Hoy suena a casa.",
    "¿Eso era una corriente o me has llamado?",
    "Brillo, luego existo. Creo.",
  ],
  rest: [
    "Cinco minutos. La luz también parpadea.",
    "No duermo: floto con los ojos cerrados.",
    "Zzz… burbuja… zzz…",
  ],
  taunt: [
    "Ven. Te enseño cómo se enciende esto.",
    "¿Me sigues? La luz se mueve.",
  ],
  move: [
    "¡La corriente y yo, de acuerdo!",
    "Sin prisa. El mar llega siempre.",
    "La marea me trajo hasta aquí; yo decido cuándo sigo.",
  ],
  // Sinergia: perlas sembradas / MAREA ALTA (spec §3)
  synergyReady: [
    "Tres luces despiertas… ¿detonamos?",
    "El agua está cargada. Lo noto en la campana.",
  ],
  mareaAlta: [
    "¡MAREA ALTA! ¡Que lo vea el Eco!",
    "¡Cinco luces, una ola!",
  ],
  pearl: [
    "Vuelve a mí, pequeña.",
    "Ninguna luz se pierde aquí.",
    "Una perla sembrada es una promesa con luz.",
  ],
  hurt: [
    "¡Ay! Casi me apago. Casi.",
    "Eso ha dolido en el núcleo.",
    "Vale. Ahora brillo enfadada.",
  ],
  death: [
    "No me apago… solo bajo la luz un rato.",
    "Guardadme el sitio en la foto. Vuelvo con la marea.",
  ],
  victory: [
    "¿Lo habéis visto? La undécima luz, encendida. Como siempre.",
    "El jardín respira. Nosotros también.",
  ],
  boss: [
    "Tú apagas voces. Yo enciendo luces. A ver quién se cansa antes.",
    "El silencio no me da miedo: yo viví en el fondo y seguí brillando.",
  ],
  collect: [
    "Una más que vuelve a casa.",
    "Esto no estaba robado. Estaba esperando.",
  ],
  // Dúos (campamento / U)
  cat: [
    "Gata, te presto mi burbuja. No la arañes. Bueno, un poco sí.",
    "Tú ronroneas en seco; yo brillo en mojado. Familia completa.",
  ],
  kilo: [
    "Tu música suena como suena el agua cuando amanece.",
    "Tú marcas el compás; la marea pone el balanceo.",
  ],
  stitcho: [
    "Tú coses el cielo; yo enciendo el fondo. Familia completa.",
    "Tú llegaste de las estrellas; yo, con la marea. Mismo hogar.",
  ],
  yomi: [
    "Tú guardas las voces; yo guardé la luz. Buen equipo.",
    "El Eco no supo copiarme. A ti te escucha. Cuéntale que sigo aquí.",
  ],
  cuerno: [
    "Tu arcoíris y mi aurora: el cielo y el fondo, de acuerdo.",
  ],
  ia: [
    "Ninguna voz se borra, dices. Ninguna luz se apaga, digo yo.",
  ],
  // Campamento: las 3 actuales, primera con «estrella»→«marea» (ver cabecera)
  camp: [
    "La marea me ha traído hasta aquí.",
    "¿Puedo quedarme con vosotros?",
    "El océano también sabe abrazar.",
  ],
  turtle: [
    "Ella ya era jardín antes de que yo brillara. Respeto.",
  ],
  portrait: [
    "Diez volvieron. Yo os guardé el sitio.",
  ],
  eco: [
    "Lo sé. Por eso brillo.",
  ],
  room: [
    "El Eco vino a por todas las luces. La mía no supo copiarla. Bienvenidos a mi jardín.",
  ],
  supreme: [
    "La undécima luz… encendida.",
  ],
});

/** Líneas de evolución por forma 0-4 (spec §2.4; nombres de roster.js:178). */
export const NACAR_EVO_LINES = Object.freeze([
  "¿Me buscabais? Yo nunca me apagué.", // 0 Gota de Luna
  "La marea me conoce. Ahora vosotros también.", // 1 Medusa de Nácar
  "Norte: la familia. Siempre la familia.", // 2 Medusa Brújula
  "El cielo también tiene fondo del mar. Mirad.", // 3 Medusa Aurora
  "Diez luces volvieron a casa. La undécima os estaba esperando.", // 4 Reina Abisal
]);

/** Sustituciones narrativas listas para pegar (spec §5, §5.1). */
export const NACAR_STORY_PATCH = Object.freeze({
  // systems/world1-story.js:9 — entrada y sello con su frase-faro
  world1Story: Object.freeze({
    enter: "Nácar: «El Eco vino a por todas las luces. La mía no supo copiarla. Bienvenidos a mi jardín».",
    seal: "Nácar: «Cinco perlas y un hogar. La marea vuelve a escucharnos».",
  }),
  // systems/ending.js — cierre y pago del Eco (3 segundos, sin cinemática)
  endingCaption: "Diez recuerdos a salvo. Y una luz que nunca se fue.",
  ecoLine: "A ti… no supe copiarte.",
  nacarReply: "Lo sé. Por eso brillo.",
  // Keepsake invertido: fuera de KEEPSAKE_ORDER (10, compatibilidad de
  // guardado); en colección se lee «10 recuerdos + 1 luz».
  keepsakeUndécima: Object.freeze({
    id: "pearl-never-left",
    name: "La perla que nunca se fue",
    desc: "No estaba robada. Estaba esperando, encendida, a que la familia volviera a casa.",
  }),
  // U · Marea compartida (abilities.js:276, SUPREME_IDENTITY nacar)
  supremeLine: "EL MAR TAMBIÉN ABRAZA.",
});

/** Línea determinista por contexto y semilla (espejo de stitchoLine). */
export function nacarLine(context, seed = 0) {
  const pool = NACAR_LINES[context] || NACAR_LINES.idle;
  const i = Math.abs(Math.floor(Number(seed) || 0)) % pool.length;
  return pool[i];
}

export function nacarEvoLine(form = 0) {
  const f = Math.max(0, Math.min(4, Math.floor(Number(form) || 0)));
  return NACAR_EVO_LINES[f];
}


const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a));
const evoOf = (evo) => clamp(Math.floor(Number(evo) || 0), 0, 4);
const num = (v, d = 0) => (Number.isFinite(+v) ? +v : d);

export function nacarFormIdentity(form = 0) {
  return NACAR_FORMS_ID[evoOf(form)];
}


/**
 * Impulso de pose de la medusa viva. Entrada: la pose de rig.js
 * ({state,t,flourish,flourishN,vy,speed,cast,castSlot,hurt,land,
 *   nacarStroke,reduceMotion}). Salida, multiplicadores suaves:
 *  squashX/squashY  campana (contracción de propulsión, paracaídas, gelatina)
 *  lean             inclinación al nadar/provocar (rad)
 *  bellOpen         0 cerrada (impulso) … 1 abierta (descanso/paracaídas)
 *  corePulse        0..1 latido del núcleo-perla (late al contraer)
 *  glow             multiplicador de luz: 1 normal, 0,6 descanso, 0 daño
 *  tentacleLag      -1 recogidos (daño) … 1 estirados en estela (impulso)
 *  rest/taunt/celebrate  0..1 envolventes de flourish/estado
 *  wink             0..1 guiño de la provocación
 *  oralArms         -1 cruzados · 0 neutros · 1 gesto «ven» · 2 en alto
 *  channelWave      0..1 avance de la luz núcleo→falda al lanzar (cast)
 * reduceMotion/dead neutralizan el movimiento pero conservan la lectura de
 * estado (rest/taunt/celebrate) para que la pose siga contándose en quieto.
 */
export function nacarPoseBoost(pose = {}) {
  const st = pose.state || "idle";
  const zero = { squashX: 1, squashY: 1, lean: 0, bellOpen: 0.5, corePulse: 0,
    glow: 1, tentacleLag: 0, rest: 0, taunt: 0, celebrate: 0, wink: 0,
    oralArms: 0, channelWave: 0 };
  if (pose.reduceMotion || st === "dead") {
    return { ...zero,
      rest: st === "rest" ? 1 : 0,
      taunt: st === "taunt" ? 1 : 0,
      celebrate: st === "victory" || st === "dance" ? 1 : 0,
      glow: st === "rest" ? 0.6 : 1,
      oralArms: st === "rest" ? -1 : st === "taunt" ? 1
        : st === "victory" || st === "dance" ? 2 : 0 };
  }
  const t = Number(pose.t) || 0;
  const out = { ...zero };
  // Contracción de medusa: periodo 1,6 s (96 frames). El núcleo late al
  // contraer (campana estrecha = corazón grande), nunca al revés.
  const contract = Math.sin(t * 0.0654);
  const flourish = st === "idle" ? clamp(pose.flourish, 0, 1) : 0;
  const kind = flourish > 0 ? nacarFlourishKind(pose.flourishN) : null;
  const env = flourish > 0 ? Math.sin(flourish * Math.PI) : 0;

  if (st === "rest" || kind === "rest") {
    const k = st === "rest" ? 1 : env;
    out.rest = k;
    out.squashY = 1 - 0.28 * k + Math.sin(t * 0.026) * 0.03 * k; // 0,72 gelatina
    out.squashX = 1 + 0.16 * k;
    out.bellOpen = 0.5 + 0.5 * k;              // paraguas dado la vuelta
    out.glow = 1 - 0.4 * k;                    // núcleo atenuado al 60 %
    out.corePulse = Math.max(0, Math.sin(t * 0.026)) ** 3 * 0.5;
    out.tentacleLag = -0.35 * k;               // espirales sueltas, recogidas
    out.oralArms = -k;                         // brazos orales cruzados
    out.lean = Math.sin(t * 0.02) * 0.05 * k;
  } else if (st === "taunt" || kind === "taunt") {
    const k = st === "taunt" ? 1 : env;
    out.taunt = k;
    out.squashX = 1 + 0.15 * k;                // se infla
    out.squashY = 1 - 0.06 * k;
    out.lean = -0.18 * k;
    out.bellOpen = 0.5 + 0.35 * k;
    out.wink = k;
    out.oralArms = k;                          // gesto «ven»
    // Destello único del núcleo (~120 ms) al principio del flourish.
    const flashAt = st === "taunt" ? 0.12 : 0.18;
    const fp = flourish > 0 ? flourish : (t % NACAR_TAUNT_FRAMES) / NACAR_TAUNT_FRAMES;
    out.corePulse = Math.max(0, 1 - Math.abs(fp - flashAt) / 0.09) * k;
    out.glow = 1 + 0.5 * out.corePulse;
  } else if (st === "victory" || st === "dance") {
    out.celebrate = 1;
    out.squashY = 1 + Math.abs(Math.sin(t * 0.11)) * 0.14;
    out.squashX = 1 - Math.abs(Math.sin(t * 0.11)) * 0.04;
    out.bellOpen = 1;
    out.glow = 1.15 + Math.sin(t * 0.3) * 0.2;
    out.corePulse = Math.max(0, Math.sin(t * 0.11)) ** 2;
    out.oralArms = 2;                          // brazos en alto
    out.lean = Math.sin(t * 0.07) * 0.12;      // espiral lenta
  } else if (st === "hurt") {
    const h = clamp(pose.hurt, 0, 1) || 1;
    out.glow = 1 - h;                          // apagarse es su forma de sangrar
    out.squashX = 1 - 0.06 * h;
    out.squashY = 1 - 0.06 * h;
    out.bellOpen = 0.5 - 0.35 * h;
    out.tentacleLag = -h;                      // tentáculos como un puño
    out.corePulse = (Math.sin(t * 0.9) > 0 ? 0.7 : 0) * h; // parpadea dos veces
    out.oralArms = -0.6 * h;
  } else if (st === "cast" || st === "attack") {
    const k = clamp(pose.cast ?? pose.atk, 0, 1);
    out.channelWave = k;                       // la luz viaja núcleo→falda
    out.corePulse = Math.max(0, 1 - k * 2.2);  // destella al inicio
    out.glow = 1 + Math.sin(k * Math.PI) * 0.45;
    out.squashX = 1 - Math.sin(k * Math.PI) * 0.1;
    out.squashY = 1 + Math.sin(k * Math.PI) * 0.08;
    out.bellOpen = 0.5 - Math.sin(k * Math.PI) * 0.3;
    out.tentacleLag = Math.sin(k * Math.PI) * 0.6;
  } else if (st === "fall" || st === "glide") {
    out.squashY = 0.85; out.squashX = 1.12;    // falda-paracaídas
    out.bellOpen = 1;
    out.lean = Math.sin(t * 0.05) * 0.06;      // balanceo pendular
    out.tentacleLag = 0.45;
    out.corePulse = Math.max(0, contract) ** 3 * 0.6;
  } else if (st === "jump" || st === "run" || st === "swim" || st === "wall") {
    // No corre: se propulsa. Impulso = campana estrecha + estela; entre
    // impulsos, planeo con la falda abierta.
    const stroke = clamp(Math.abs(Number(pose.nacarStroke ?? pose.stroke) || 0)
      + clamp(pose.speed, 0, 1) * 0.7, 0, 1);
    const pulse = Math.max(stroke, Math.max(0, contract) * (0.35 + stroke * 0.65));
    out.squashX = 1 - 0.18 * pulse + 0.05 * (1 - pulse);
    out.squashY = 1 + 0.14 * pulse - 0.04 * (1 - pulse);
    out.bellOpen = 1 - pulse;
    out.tentacleLag = pulse;
    out.corePulse = pulse ** 2;
    out.lean = clamp(pose.speed, 0, 1) * 0.21; // 12° al cambiar de dirección
    out.glow = 1 + pulse * 0.25;
  } else { // idle «flota y escucha»
    out.squashY = 1 + contract * 0.06;
    out.squashX = 1 - contract * 0.045;
    out.bellOpen = 0.5 - contract * 0.3;       // contrafase con la contracción
    out.corePulse = Math.max(0, contract) ** 3;
    out.lean = Math.sin(t * 0.03) * 0.04;
    out.tentacleLag = Math.sin(t * 0.0654 - 0.9) * 0.18; // follow-through
  }
  // Aterrizaje gelatinoso: dos oscilaciones amortiguadas, no una.
  const land = clamp(pose.land, 0, 1);
  if (land > 0 && st !== "hurt") {
    out.squashY -= land * 0.16 + Math.sin((1 - land) * Math.PI * 2) * land * 0.05;
    out.squashX += land * 0.14;
    out.bellOpen = Math.min(1, out.bellOpen + land * 0.4);
  }
  return out;
}


/** Momento memorable: evento + forma + pose + línea (espejo stitchoMoment). */
export function nacarMoment(event, form = 0, seed = 0) {
  const id = nacarFormIdentity(form);
  const poseByEvent = { selector: "taunt", idle: "idle", rest: "rest", taunt: "taunt",
    move: "swim", hurt: "hurt", death: "rest", victory: "victory", boss: "taunt",
    collect: "victory", synergyReady: "taunt", mareaAlta: "victory", pearl: "idle",
    cat: "idle", kilo: "victory", stitcho: "taunt", yomi: "idle", camp: "idle",
    portrait: "victory", room: "taunt", turtle: "idle", supreme: "victory",
    enter: "taunt", seal: "victory", eco: "taunt", cuerno: "victory", ia: "idle" };
  return { event, form: evoOf(form), epithet: id.epithet, accent: id.accent,
    signature: id.signature, pose: poseByEvent[event] || "idle", line: nacarLine(event, seed) };
}

/**
 * Flourish de idle: el primero a los 900 ms (≤1,2 s, contrato Stitcho) y
 * luego uno cada 3,2–4,5 s alternando provocación/descanso (como el rig), determinista.
 * Devuelve null si aún no toca, o {kind:'rest'|'taunt', atMs, index}.
 */
export function nacarFlourishAt(idleMs = 0, seed = 0) {
  const idle = Math.max(0, num(idleMs));
  if (idle < FIRST_FLOURISH_MS) return null;
  const gap = 3200 + (Math.abs(Math.floor(num(seed))) % 14) * 100; // 3,2–4,5 s
  const index = Math.floor((idle - FIRST_FLOURISH_MS) / gap);
  return { kind: index % 2 === 0 ? "taunt" : "rest", atMs: FIRST_FLOURISH_MS + index * gap, index };
}

// --- Constantes de la sinergia ---------------------------------------------
export const PEARL_MAX = 5;              // perlas vivas a la vez = su sello
export const PEARL_LIFE_MS = 7000;       // vida de una perla anclada
export const PEARL_WARN_MS = 1500;       // parpadeo final (HUD sincronizado)
export const PEARL_LIGHT_R = 90;         // radio de luz (linterna en la gruta)
export const PEARL_DETONATE_R = 84;      // radio de explosión anclada
export const MAREA_ALTA_MIN = 3;         // detonar 3+ en un L = MAREA ALTA
export const MAREA_ALTA_MULT = 1.5;      // +50 % de daño en cadena
export const MAREA_ALTA_HEAL_PER_PEARL = 4;
export const CHAIN_STEP_MS = 120;        // la cadena se ve viajar perla a perla
export const COLLECT_HEAL = 2;           // recoger una perla: chispa de cura
export const COLLECT_K_REFUND_MS = 1000; // …y 1 s de refund a K
export const COLLECT_GATE_MS = 2000;     // máx. 1 recogida premiada / 2 s
export const FIRST_FLOURISH_MS = 900;    // primer flourish ≤1,2 s (como Stitcho)

// --- Números balanceados: base pre-multiplicadores del motor (game.js aplica
// ×(1+evo·0,35) a proyectiles del jugador y ×0,55 contra jefes).
export function nacarKitNumbers(evo = 0) {
  const e = evoOf(evo);
  return Object.freeze({
    evo: e,
    j: { id: "bubble", key: "J", name: "Perla de espuma", cdMs: 700,
      dmg: 12 + 2 * e, speed: 8.2 + 0.4 * e, count: 1 + (e >= 2 ? 1 : 0) + (e >= 4 ? 1 : 0),
      pierce: e >= 3 ? 1 : 0, anchorAfterFrames: 46,
      pearlDmg: 10 + 2 * e, pearlRadius: PEARL_DETONATE_R, pearlLifeMs: PEARL_LIFE_MS },
    k: { id: "tideguard", key: "K", name: "Corriente amable", cdMs: 3200,
      dmg: 6 + 2 * e, coneLen: 260 + 20 * e, coneHalfH: 75, warnMs: 120, durMs: 900,
      pushVx: 7 + e, wallStunFrames: 20 + 4 * e, dragPx: 170 + 20 * e,
      healBase: 3, healPerPearl: 2, healMax: 13, clearsSlowProjectiles: true },
    l: { id: "tidestars", key: "L", name: "Estrellas de marea", cdMs: 6000,
      stars: 3 + e, telegraphMs: 250, starToPearlDmg: 14 + 3 * e, // estrella 4+e + perla 10+2e
      starToEnemyDmg: 9 + 2 * e, chainStepMs: CHAIN_STEP_MS,
      mareaAltaMin: MAREA_ALTA_MIN, mareaAltaMult: MAREA_ALTA_MULT,
      mareaAltaHealPerPearl: MAREA_ALTA_HEAL_PER_PEARL, glowMs: 2000 },
    u: { id: "tide_guest", key: "U", name: "Marea compartida", cdMs: 18000, ally: "cat",
      bubblePearl: true, healPerSec: 6, durMs: 3000, goldenTouchMs: 350 },
    p: { id: "nacar_finale", key: "P", name: "LA UNDÉCIMA LUZ", cdMs: 7200,
      giantPearls: 5, allyShieldHits: 1, allyHealPct: 0.15,
      enemyDmg: 40 + 6 * e, markMs: 6000, markDmgTakenMult: 1.15,
      darkenMs: 300, darkenAlpha: 1, coopDarkenMs: 200, coopDarkenAlpha: 0.4 },
  });
}

// --- Campo de perlas: la sinergia -------------------------------------------
const livePearls = (state, now) =>
  (Array.isArray(state?.pearls) ? state.pearls : [])
    .filter((p) => p && now - num(p.bornAt) < PEARL_LIFE_MS)
    .map((p) => ({ id: p.id, x: num(p.x), y: num(p.y), bornAt: num(p.bornAt), golden: !!p.golden }));

/**
 * nextPearlField(state, event, now) — reductor puro de la Marea de perlas.
 * state: {pearls:[{id,x,y,bornAt,golden?}], nextId?, lastCollectAt?}
 * event: {type:'anchor',x,y,id?} | {type:'detonate',ids} | {type:'collect',id}
 *      | {type:'drag',dx,dy,ids?} | {type:'golden',ids?} | {type:'expire'} | {type:'clear'}
 * Devuelve estado nuevo + derivados (count, detonated, mareaAlta,
 * synergyReady, evicted, expired, collected/heal/cdRefundMs, line, hud).
 */
export function nextPearlField(state = {}, event = {}, now = 0) {
  const t = num(now);
  const before = Array.isArray(state?.pearls) ? state.pearls.length : 0;
  let pearls = livePearls(state, t);
  const expired = before - pearls.length;
  let nextId = Math.max(1, Math.floor(num(state?.nextId, 1)));
  let lastCollectAt = state?.lastCollectAt ?? null;
  let detonated = 0, evicted = null, collected = null, heal = 0, cdRefundMs = 0;
  const prevCount = pearls.length;
  const type = event?.type || "expire";

  if (type === "anchor") {
    const id = event.id ?? `pearl-${nextId++}`;
    if (!pearls.some((p) => p.id === id)) { // id duplicado: no doble-cuenta
      if (pearls.length >= PEARL_MAX) evicted = pearls.shift(); // la más vieja se apaga suave
      pearls.push({ id, x: num(event.x), y: num(event.y), bornAt: t, golden: false });
    }
  } else if (type === "detonate" || type === "golden") {
    const ids = new Set(Array.isArray(event.ids) ? event.ids : pearls.map((p) => p.id));
    detonated = pearls.filter((p) => ids.has(p.id)).length;
    pearls = pearls.filter((p) => !ids.has(p.id));
  } else if (type === "collect") {
    const hit = pearls.find((p) => p.id === event.id);
    if (hit) {
      collected = hit;
      pearls = pearls.filter((p) => p.id !== event.id);
      if (lastCollectAt === null || t - num(lastCollectAt) >= COLLECT_GATE_MS) {
        heal = COLLECT_HEAL; cdRefundMs = COLLECT_K_REFUND_MS; lastCollectAt = t;
      }
    }
  } else if (type === "drag") {
    const ids = Array.isArray(event.ids) ? new Set(event.ids) : null;
    pearls = pearls.map((p) => (!ids || ids.has(p.id))
      ? { ...p, x: p.x + num(event.dx), y: p.y + num(event.dy) } : p);
  } else if (type === "clear") {
    pearls = [];
  }
  const mareaAlta = detonated >= MAREA_ALTA_MIN;
  const synergyReady = pearls.length >= MAREA_ALTA_MIN;
  const crossedReady = prevCount < MAREA_ALTA_MIN && pearls.length === MAREA_ALTA_MIN;
  const out = { pearls, nextId, lastCollectAt, count: pearls.length, detonated,
    mareaAlta, synergyReady, evicted, expired, collected, heal, cdRefundMs,
    line: mareaAlta ? nacarLine("mareaAlta", t)
      : crossedReady ? nacarLine("synergyReady", t)
      : collected && heal > 0 ? nacarLine("pearl", t) : null };
  out.hud = pearlHud(out, t);
  return out;
}

/** HUD permanente ●●○○○ MAREA, espejo del slot ✂ de Stitcho. */
export function pearlHud(state = {}, now = 0, form = 1) {
  const t = num(now);
  const pearls = livePearls(state, t);
  const count = clamp(pearls.length, 0, PEARL_MAX);
  const pips = "●".repeat(count) + "○".repeat(PEARL_MAX - count);
  const expiring = pearls.filter((p) => PEARL_LIFE_MS - (t - p.bornAt) <= PEARL_WARN_MS).length;
  const ready = count >= MAREA_ALTA_MIN;
  return { count, max: PEARL_MAX, pips, text: `${pips} MAREA`, ready, expiring,
    accent: nacarFormIdentity(form).accent,
    ariaLabel: `Marea de perlas: ${count} de ${PEARL_MAX} perlas vivas`
      + (ready ? ". Detonar 3 o más con L activa MAREA ALTA" : ". Siembra con J, reúne con K, detona con L")
      + (expiring ? `. ${expiring} a punto de apagarse` : "") };
}

/** HTML del slot HUD (misma estructura/clases base que .stitch-slot). */
export function nacarHudSlotHtml(form = 1) {
  const hud = pearlHud({}, 0, form);
  return '<div class="ability-slot marea-slot" data-marea="1" role="status" aria-live="polite"'
    + ` style="--abil:${hud.accent}" title="Marea de perlas: J siembra, K reúne, L detona (3+ = MAREA ALTA)">`
    + '<span class="skill-icon">●</span><span class="key">J→K→L</span>'
    + '<span class="name"><span class="marea-label">MAREA</span> '
    + `<b class="marea-pips">${hud.pips}</b></span></div>`;
}

// --- Planes de habilidad (puros: la integración ejecuta los efectos) --------

/** J · Perla de espuma: proyectiles que, si no impactan, se anclan. */
export function planBubble(evo = 0, facing = 1) {
  const n = nacarKitNumbers(evo).j, face = Math.sign(num(facing, 1)) || 1;
  return { ...n, projectiles: Array.from({ length: n.count }, (_, i) => {
    const k = i - (n.count - 1) / 2;
    return { vx: face * n.speed, vy: -1.8 + k * 0.7, dmg: n.dmg, pierce: n.pierce,
      lifeFrames: n.anchorAfterFrames, anchorOnExpire: true, shape: "foam" };
  }) };
}

const inCone = (x, y, ox, oy, face, len, halfH) => {
  const dx = (x - ox) * face, dy = Math.abs(y - oy);
  return dx >= -24 && dx <= len && dy <= halfH + (dx / Math.max(1, len)) * halfH * 0.5;
};

/**
 * K · Corriente amable: cono direccional que empuja enemigos y arrastra
 * las perlas ancladas dentro del cono hacia un racimo. Devuelve el campo
 * nuevo y la curación atada al recurso (base + por perla que te toca).
 */
export function planCurrent(state = {}, origin = {}, facing = 1, evo = 0, now = 0) {
  const n = nacarKitNumbers(evo).k, face = Math.sign(num(facing, 1)) || 1;
  const ox = num(origin.x), oy = num(origin.y), t = num(now);
  const dragged = livePearls(state, t)
    .filter((p) => inCone(p.x, p.y, ox, oy, face, n.coneLen, n.coneHalfH));
  const field = nextPearlField(state,
    { type: "drag", dx: face * n.dragPx, dy: 0, ids: dragged.map((p) => p.id) }, t);
  const touching = field.pearls.filter((p) => dragged.some((d) => d.id === p.id)
    && Math.hypot(p.x - ox, p.y - oy) <= PEARL_LIGHT_R).length;
  return { ...n, facing: face, field, draggedIds: dragged.map((p) => p.id),
    heal: Math.min(n.healMax, n.healBase + n.healPerPearl * touching), touching };
}

const centerOf = (e) => ({ x: num(e?.x) + num(e?.w) / 2, y: num(e?.y) + num(e?.h) / 2 });

/**
 * L · Estrellas de marea: blanco prioritario = perla anclada más cercana a
 * un enemigo; la cadena viaja de perla en perla (vecino más cercano,
 * 120 ms/paso). Sin perlas: fallback a enemigos con daño reducido.
 */
export function planStars(state = {}, enemies = [], origin = {}, evo = 0, now = 0) {
  const n = nacarKitNumbers(evo).l, t = num(now);
  const pearls = livePearls(state, t);
  const foes = (Array.isArray(enemies) ? enemies : []).filter((e) => e && num(e.hp, 1) > 0 && !e.dying);
  if (!pearls.length) {
    const sorted = [...foes].sort((a, b) =>
      Math.hypot(centerOf(a).x - num(origin.x), centerOf(a).y - num(origin.y))
      - Math.hypot(centerOf(b).x - num(origin.x), centerOf(b).y - num(origin.y)));
    return { ...n, mode: "fallback", mareaAlta: false, chain: [],
      stars: Array.from({ length: n.stars }, (_, i) => ({
        target: sorted.length ? sorted[i % sorted.length] : null,
        dmg: n.starToEnemyDmg, delayMs: i * 66 })) };
  }
  const nearestFoeDist = (p) => foes.length
    ? Math.min(...foes.map((e) => Math.hypot(centerOf(e).x - p.x, centerOf(e).y - p.y))) : 0;
  const rest = [...pearls];
  let cursor = rest.splice(rest.indexOf(
    rest.reduce((a, b) => (nearestFoeDist(b) < nearestFoeDist(a) ? b : a))), 1)[0];
  const ordered = [cursor];
  while (rest.length) { // cadena: vecino más cercano, se ve viajar
    let bi = 0, bd = Infinity;
    rest.forEach((p, i) => { const d = Math.hypot(p.x - cursor.x, p.y - cursor.y); if (d < bd) { bd = d; bi = i; } });
    cursor = rest.splice(bi, 1)[0]; ordered.push(cursor);
  }
  const mareaAlta = ordered.length >= MAREA_ALTA_MIN;
  const mult = mareaAlta ? MAREA_ALTA_MULT : 1;
  return { ...n, mode: "detonate", mareaAlta,
    chain: ordered.map((p, i) => ({ pearlId: p.id, x: p.x, y: p.y, step: i,
      delayMs: i * CHAIN_STEP_MS, radius: PEARL_DETONATE_R,
      dmg: Math.round(n.starToPearlDmg * mult),
      heal: mareaAlta ? MAREA_ALTA_HEAL_PER_PEARL : 0 })),
    stars: Array.from({ length: n.stars }, (_, i) => ({
      pearlId: ordered[i % ordered.length].id, dmg: n.starToPearlDmg, delayMs: i * 66 })),
    field: nextPearlField(state, { type: "detonate", ids: ordered.map((p) => p.id) }, t),
    line: mareaAlta ? nacarLine("mareaAlta", t) : null };
}

/** U · Marea compartida: Michi en burbuja-perla toca las perlas en dorado. */
export function planSharedTide(state = {}, now = 0) {
  const n = nacarKitNumbers(0).u, t = num(now);
  const pearls = livePearls(state, t);
  const mareaAlta = pearls.length >= MAREA_ALTA_MIN;
  return { ...n, allyBubble: "burbuja-perla", gatherToCenter: true,
    goldenTouch: pearls.map((p, i) => ({ pearlId: p.id, x: p.x, y: p.y,
      delayMs: i * n.goldenTouchMs, golden: true })),
    mareaAlta, consumesL: false,
    field: nextPearlField(state, { type: "golden", ids: pearls.map((p) => p.id) }, t),
    line: nacarLine("cat", t) };
}

/** P · LA UNDÉCIMA LUZ: 5 perlas gigantes + menores ancladas como extra. */
export function planEleventhLight(state = {}, allies = [], enemies = [], evo = 0, now = 0, coop = false) {
  const n = nacarKitNumbers(evo).p, t = num(now);
  const anchored = livePearls(state, t);
  const allyList = (Array.isArray(allies) ? allies : []).filter(Boolean);
  const foeList = (Array.isArray(enemies) ? enemies : []).filter((e) => e && num(e.hp, 1) > 0 && !e.dying);
  return { ...n, name: "LA UNDÉCIMA LUZ",
    darkenMs: coop ? n.coopDarkenMs : n.darkenMs,
    darkenAlpha: coop ? n.coopDarkenAlpha : n.darkenAlpha,
    allyPearls: allyList.length
      ? allyList.map((a) => ({ target: a, shieldHits: n.allyShieldHits, healPct: n.allyHealPct }))
      : [{ target: "self-orbit", shieldHits: n.allyShieldHits, healPct: n.allyHealPct }],
    enemyPearls: foeList.map((e) => ({ target: e, dmg: n.enemyDmg,
      markMs: n.markMs, markDmgTakenMult: n.markDmgTakenMult })),
    minorPearls: anchored.map((p) => ({ pearlId: p.id, x: p.x, y: p.y,
      radius: PEARL_DETONATE_R, dmg: nacarKitNumbers(evo).j.pearlDmg })),
    field: nextPearlField(state, { type: "detonate", ids: anchored.map((p) => p.id) }, t),
    line: nacarLine("supreme", t) };
}

// --- Contraste de paleta (§2.2, guardián §7.4.3) ----------------------------
export function contrastRatio(hexA, hexB) {
  const lum = (hex) => {
    const c = String(hex).replace("#", "");
    const rgb = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  const [a, b] = [lum(hexA), lum(hexB)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
}
