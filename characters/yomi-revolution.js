// ============================================================================
// YOMI REVOLUTION · La Senda de los Faroles · guardiana del farol.
// Capa pura y determinista (plantilla characters/stitcho-revolution.js):
// identidad por forma, voz con disparador, impulso de pose, sinergia
// "Vigilia" (3 mechas), jefe Custodio reencendido y presupuesto de mundo.
// Sin DOM, sin aleatorios, sin gradientes: testeable en Node.
// Canon: el Eco robó 10 canciones; Yomi es el décimo sello. Nácar e IA no
// fueron robadas. Los datos son de IA; Yomi mantiene la luz del camino a casa.
// ============================================================================

export const YOMI_FORMS = Object.freeze([
  { name: "Yomi · Lumbre", epithet: "La primera mecha", accent: "#ffb84d",
    identity: "Una lumbre con túnica campana: aprende que su farol no se apaga.",
    evoLine: "¿Lo ves? Todavía arde. Todavía ardo.",
    signature: "farol que no se apaga" },
  { name: "Yomi", epithet: "Guardiana de la senda", accent: "#ff9e2c",
    identity: "Vara curva, ofuda al viento y paso firme sobre el suelo de la noche.",
    evoLine: "La senda ya tiene quien la cuide.",
    signature: "ofuda al viento" },
  { name: "Yomi · Guardiana", epithet: "La que espera despierta", accent: "#f28c28",
    identity: "Tres mechas en la llama: arma su luz y elige dónde gastarla.",
    evoLine: "Tres mechas. Una promesa: nadie se pierde.",
    signature: "Vigilia de tres mechas" },
  { name: "Yomi · Custodia Lunar", epithet: "Luna sobre el torii", accent: "#c9a0e8",
    identity: "Su aura revela lo que el Eco esconde y quema lo que finge ser luz.",
    evoLine: "Que la luna mire. Yo sigo alumbrando.",
    signature: "aura que revela" },
  { name: "Yomi · Farol del Hogar", epithet: "La luz del camino a casa", accent: "#ffd56b",
    identity: "El farol crece, no ella: la familia entera cabe en su resplandor.",
    evoLine: "Casa no es un sitio. Es esta luz, esperándoos.",
    signature: "resplandor del hogar" },
]);

// Paleta canónica ámbar/papel/ciruela. El menta #4ff0c8 es de IA, no de Yomi.
export const YOMI_PALETTE = Object.freeze({
  amber: "#ffb84d", flame: "#ff9e2c", paper: "#fff3d6",
  plum: "#4a2b4f", ink: "#241a2e", ofuda: "#f7e8c3",
});
export const YOMI_OPTICAL_SCALE = 1.15;

// Cada línea tiene disparador exacto: cero líneas muertas (test guardián).
export const YOMI_LINES = Object.freeze({
  selector: ["Yo cuido el camino de vuelta.", "Si te pierdes, busca mi luz.", "La noche no da miedo con farol."],
  idle: ["La llama escucha antes que yo.", "Quieta no es dormida. Es vigilia.", "Cada farol recuerda un nombre."],
  rest: ["Me siento. El farol vigila por mí.", "Cinco minutos de penumbra, no de oscuridad.", "Zzz… que nadie se apague…"],
  run: ["¡La senda no espera!", "Luz en alto y a correr.", "Que el viento avive, no apague."],
  hurt: ["¡Ay! Casi se me apaga… casi.", "Eso dolió. La llama, no.", "Vale. Ahora alumbra más fuerte."],
  victory: ["La senda sigue encendida.", "Todos a casa. Todos.", "¿Lo veis? Nadie se quedó atrás."],
  collect: ["Un recuerdo más para el farol.", "Esto brilla. Se queda con nosotros.", "Guardado, como se guarda la luz."],
  boss: ["Custodio, tu farol también fue hogar.", "No vengo a apagarte. Vengo a reencenderte.", "Aguanta. Ya casi ardes otra vez."],
  lanternLit: ["Uno más encendido. Uno menos perdido.", "Arde. La senda respira.", "Este farol ya sabe volver."],
  vigiliaArmed: ["¡Tres mechas! ¡Vigilia completa!", "Luz armada. Yo elijo dónde.", "Ahora sí: que se haga de día un instante."],
  vigiliaSpent: ["…y a volver a encender.", "La penumbra también es mía.", "Un respiro. La llama regresa."],
  ia: ["IA, tú archivas. Yo alumbré primero.", "Tus datos, mi luz. Buen trato, hermana."],
  camp: ["En casa, el farol descansa en la puerta.", "Si alguien tarda, dejo la luz encendida.", "La familia cena. Yo vigilo el camino."],
});
export const YOMI_LINE_TRIGGERS = Object.freeze({
  selector: "hoku-atlas: elegir a Yomi", idle: "rig: idleNeed alcanzado en suelo",
  rest: "rig: pose rest", run: "rig: galope sostenido 2 s", hurt: "game: daño recibido",
  victory: "game: sello/jefe resuelto", collect: "game: recoger recuerdo/orbe mayor",
  boss: "yomi-boss: entrada a la arena", lanternLit: "sala: encender farol mayor",
  vigiliaArmed: "nextVigilia: armed pasa a true", vigiliaSpent: "nextVigilia: gasto de la potenciada",
  ia: "campamento/dúo: IA presente", camp: "family-camp: Yomi en campamento",
});

const clamp = (v, a, b) => Math.max(a, Math.min(b, Number.isFinite(+v) ? +v : a));

export function yomiLine(context, seed = 0) {
  const pool = YOMI_LINES[context] || YOMI_LINES.idle;
  return pool[Math.abs(Math.floor(seed)) % pool.length];
}
export function yomiFormIdentity(form = 0) {
  return YOMI_FORMS[clamp(Math.floor(form), 0, 4)];
}

/** Impulso de pose: balanceo del farol (péndulo), campana de la túnica y
 *  respiración de la llama. Puro; el dibujo suma estos deltas. */
export function yomiPoseBoost(pose = {}, t = 0) {
  const st = pose.state || "idle";
  const sway = Math.sin(t / 480) * (st === "run" ? 0.32 : 0.12);
  const out = { lanternSway: sway, bellFlare: 0, flamePulse: 1 + Math.sin(t / 210) * 0.06,
    squashX: 1, squashY: 1, lanternLift: 0 };
  if (st === "run") { out.bellFlare = 0.18; out.lanternLift = -2; }
  if (st === "attack") { out.lanternSway = 0.55; out.flamePulse = 1.35; out.squashX = 1.06; out.squashY = 0.94; }
  if (st === "rest") { out.lanternSway = Math.sin(t / 900) * 0.05; out.flamePulse = 0.82; out.squashY = 0.92; }
  if (st === "cast") { out.lanternLift = -6; out.flamePulse = 1.5; }
  const land = clamp(pose.land, 0, 1);
  if (land > 0 && st !== "attack") { out.squashY -= land * 0.18; out.squashX += land * 0.14; }
  return out;
}

// ---------------------------------------------------------------------------
// VIGILIA · 3 mechas (spec normativa en parts/02-kit.md §3).
// Alternar J(0)/K(1)/L(2) sin repetir la inmediata enciende una mecha por
// cast exitoso; a la tercera la luz queda LISTA y Yomi elige el gasto: su
// siguiente J/K/L sale potenciada y el farol se apaga 1,2 s (el precio).
// Repetir no castiga ni refresca la ventana. H/U/I/P neutros: ni encienden
// ni gastan. Desbloqueos POWER_LEVELS=[0,1,2,0,3,4]: bebé Vigilia dormida
// (solo aura+Iluminado), evo1 alterna J/K y arma, evo2+ J/K/L completo.
// ---------------------------------------------------------------------------
export const VIGILIA_WINDOW_MS = 7000;
export const VIGILIA_HOLD_MS = 8000;
export const VIGILIA_OFF_MS = 1200;
export const VIGILIA_HURT_LOCK_MS = 1000;
export const VIGILIA_SLOT_NEED = Object.freeze([0, 1, 2]); // forma que exige J/K/L
export const VIGILIA_MULTIPLIER = Object.freeze({ 0: 1.6, 1: 1.5, 2: 1.7 });

export function createVigilia() {
  return { mechas: 0, ready: false, last: -1, deadlineAt: null,
    offUntil: 0, hurtLockUntil: 0 };
}

/** Reducer puro cast/tick/hurt. El llamador aplica tick antes que cast/hurt
 *  en el mismo frame. Devuelve { state, empowered, multiplier, fx, line }. */
export function nextVigilia(state = {}, event = {}, now = 0) {
  const s = { ...createVigilia(), ...state };
  const out = (fx, extra = {}) => ({ state: s, empowered: false,
    multiplier: 1, fx, line: null, ...extra });
  if (event.type === "cast") {
    const slot = event.slot, form = clamp(Math.floor(event.form ?? 2), 0, 4);
    if (!VIGILIA_SLOT_NEED.includes(slot) && slot !== 0 && slot !== 1 && slot !== 2)
      return out("neutral"); // H/U/I/P no llegan aquí; defensa
    if (form < 1 || form < VIGILIA_SLOT_NEED[slot]) return out("locked");
    if (now < s.offUntil) return out("off-cast");
    if (s.ready) {
      Object.assign(s, createVigilia(), { offUntil: now + VIGILIA_OFF_MS,
        hurtLockUntil: s.hurtLockUntil });
      return out("spend", { empowered: true,
        multiplier: VIGILIA_MULTIPLIER[slot] ?? 1.5,
        line: yomiLine("vigiliaSpent", now) });
    }
    if (slot === s.last && s.mechas > 0) return out("repeat"); // sin refrescar
    s.mechas = Math.min(3, s.mechas + 1); s.last = slot;
    if (s.mechas >= 3) {
      s.ready = true; s.deadlineAt = now + VIGILIA_HOLD_MS;
      return out("ready", { line: yomiLine("vigiliaArmed", now) });
    }
    s.deadlineAt = now + VIGILIA_WINDOW_MS;
    return out("mecha");
  }
  if (event.type === "tick") {
    if (s.offUntil && now >= s.offUntil) { s.offUntil = 0; return out("relight"); }
    if (s.deadlineAt != null && now >= s.deadlineAt) {
      if (s.ready) {
        s.ready = false; s.mechas = 2; s.deadlineAt += VIGILIA_WINDOW_MS;
        return out("ready-decay");
      }
      if (s.mechas > 0) {
        s.mechas -= 1;
        if (s.mechas === 0) { s.last = -1; s.deadlineAt = null; }
        else s.deadlineAt += VIGILIA_WINDOW_MS;
        return out("decay");
      }
    }
    return out("none");
  }
  if (event.type === "hurt") {
    if (now < s.hurtLockUntil || now < s.offUntil || (s.mechas === 0 && !s.ready))
      return out("none");
    s.hurtLockUntil = now + VIGILIA_HURT_LOCK_MS;
    if (s.ready) { s.ready = false; s.mechas = 2; s.deadlineAt = now + VIGILIA_WINDOW_MS; }
    else {
      s.mechas -= 1;
      if (s.mechas === 0) { s.last = -1; s.deadlineAt = null; }
      else s.deadlineAt = now + VIGILIA_WINDOW_MS;
    }
    return out("hurt");
  }
  return out("none");
}

/** Estado del farol: silueta distinta por estado, nunca solo color. */
export function lanternState(state = {}, now = 0) {
  if (now < (Number(state.offUntil) || 0))
    return { id: "off", glyph: "○", label: "apagado", auraRadius: 70 };
  if (state.ready)
    return { id: "ready", glyph: "●", label: "Vigilia lista", auraRadius: 190 };
  const w = clamp(Math.floor(state.mechas) || 0, 0, 3);
  return { id: "lit", glyph: "◐", label: w ? `${w} mecha${w > 1 ? "s" : ""}` : "encendido",
    auraRadius: 120 + w * 18 };
}

export function vigiliaHud(state = {}, form = 2, now = 0) {
  const mechas = clamp(Math.floor(state.mechas) || 0, 0, 3);
  const pips = [0, 1, 2].map((i) => (i < mechas ? "●" : "○")).join("");
  const lantern = lanternState(state, now);
  const f = clamp(Math.floor(form), 0, 4);
  return { pips, text: `${pips} ${mechas}/3 · ${lantern.label}`,
    ready: Boolean(state.ready),
    hint: f < 1 ? "La Vigilia despierta en la Forma 2" :
      state.ready ? "Luz lista: elige dónde gastarla" :
      f === 1 ? "Alterna J y K sin repetir" : "Alterna J, K y L sin repetir" };
}

/** Iluminado: lo que el aura marca recibe +15 % y se lee por rayas, no color. */
export const ILUMINADO_BONUS = 1.15;
export function illuminatedDamage(base, illuminated = false) {
  return Math.round((Number(base) || 0) * (illuminated ? ILUMINADO_BONUS : 1));
}

// ---------------------------------------------------------------------------
// CUSTODIO APAGADO · jefe reencendido, no matado. Oscuridad 640 (480 personal); a 0 se arrodilla 6 s: canalizar 90 ticks
// (1,5 s) junto a él enciende su farol y pasa a NPC aliado. Si la ventana
// vence, la oscuridad vuelve hostil a media vida. Reducer: hit/channel/tick.
// ---------------------------------------------------------------------------
export const CUSTODIAN = Object.freeze({
  darknessHp: 640,        // sala personal: 480 (parts/03-sala.md)
  personalHp: 480,
  kneelWindowMs: 6000, channelMs: 1500, // 90 ticks canalizando
  reigniteHp: 320,
});
export function createCustodian(hp = CUSTODIAN.darknessHp) {
  return { hp, maxHp: hp, phase: "hostile", kneelUntil: 0,
    channelMs: 0, redeemed: false };
}
export function nextCustodian(state = createCustodian(), event = {}, now = 0) {
  const s = { ...createCustodian(), ...state };
  if (s.redeemed) return { ...s, event: null };
  if (event.type === "hit" && s.phase === "hostile") {
    s.hp = Math.max(0, s.hp - (Number(event.damage) || 0));
    if (s.hp === 0) {
      s.phase = "kneeling"; s.channelMs = 0;
      s.kneelUntil = now + CUSTODIAN.kneelWindowMs;
      return { ...s, event: "extinguished", line: yomiLine("boss", now) };
    }
    return { ...s, event: "hit" };
  }
  const reignite = () => ({ ...s, phase: "hostile", hp: CUSTODIAN.reigniteHp,
    channelMs: 0, event: "reignited-hostile" });
  if (event.type === "channel" && s.phase === "kneeling") {
    if (now > s.kneelUntil) return reignite();
    s.channelMs += Math.max(0, Number(event.ms) || 0);
    if (s.channelMs >= CUSTODIAN.channelMs) {
      return { ...s, phase: "redeemed", redeemed: true, hp: 0,
        event: "redeemed", line: yomiLine("victory", now) };
    }
    return { ...s, event: "channeling" };
  }
  if (event.type === "tick" && s.phase === "kneeling" && now > s.kneelUntil)
    return reignite();
  return { ...s, event: null };
}

// ---------------------------------------------------------------------------
// Mundo único Observatorio-Farol: presupuesto y caché de gradientes.
// Regla: 0 gradientes creados por frame en régimen; todo gradiente pasa por
// systems/canvas-gradient-cache.js con clave estable de esta función.
// ---------------------------------------------------------------------------
export const YOMI_WORLD_BUDGET = Object.freeze({
  routeDrawsPerFrame: 380, guardianDrawsPerFrame: 1400,
  gradientsPerFrame: 0, gradientHardCap: 40,
  stampBudgetMB: 4.86, foregroundParallax: 1.15,
});
export function yomiGradientKey(kind, w, h, stops = []) {
  const q = (v) => Math.round(clamp(v, 0, 4096) / 16) * 16; // cuantiza: la caché acierta
  return `yomi:${kind}:${q(w)}x${q(h)}:${stops.join("-")}`;
}

// Motivo farolero: Do5–Mi5–Sol5 (familia) en ámbar; cada mecha añade una nota.
export const YOMI_MOTIF = Object.freeze({
  base: Object.freeze([523.25, 659.25, 783.99]),       // Do5 Mi5 Sol5
  wickNotes: Object.freeze([659.25, 783.99, 1046.5]),  // mecha 1/2/3
  darkNote: 392.0,                                       // Sol4 al apagarse
  relightArpeggio: Object.freeze([523.25, 659.25, 783.99, 1046.5]),
});
export const YOMI_SFX = Object.freeze({
  lanternOn:      { wave: "sine",     from: 523.25, to: 783.99, seconds: 0.38 },
  lanternOut:     { wave: "sine",     from: 783.99, to: 392.0,  seconds: 0.45 },
  vigiliaWick1:   { wave: "sine",     from: 523.25, to: 523.25, seconds: 0.22 },
  vigiliaWick2:   { wave: "sine",     from: 659.25, to: 659.25, seconds: 0.22 },
  vigiliaReady:   { wave: "triangle", from: 523.25, to: 783.99, seconds: 0.5 },
  vigiliaWickDown:{ wave: "sine",     from: 659.25, to: 440.0,  seconds: 0.25 },
  vigiliaSpend:   { wave: "triangle", from: 1046.5, to: 392.0,  seconds: 0.7 },
  custodianRelight:{ wave: "triangle", from: 110.0, to: 1046.5, seconds: 2.6 },
  yomiNight:      { wave: "sine",     from: 392.0,  to: 523.25, seconds: 1.2 },
});

/** Momento memorable por evento (espejo de stitchoMoment). */
export function yomiMoment(event, form = 0, seed = 0) {
  const id = yomiFormIdentity(form);
  const poseByEvent = { selector: "cast", idle: "idle", rest: "rest", run: "run",
    hurt: "hurt", victory: "cast", collect: "cast", boss: "attack",
    lanternLit: "cast", vigiliaArmed: "cast", vigiliaSpent: "idle",
    ia: "idle", camp: "rest" };
  return { event, form: clamp(Math.floor(form), 0, 4), epithet: id.epithet,
    accent: id.accent, signature: id.signature,
    pose: poseByEvent[event] || "idle", line: yomiLine(event, seed) };
}
