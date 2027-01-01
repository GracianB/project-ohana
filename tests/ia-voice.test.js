// Guardianes IA · música, audio y voz (parche propuesto, sin aplicar).
// En el repo viviría en tests/ia-voice.test.js con estos mismos imports
// relativos (../characters/…, ../engine/…).
import test from "node:test";
import assert from "node:assert/strict";
import {
  IA_FORMS, IA_LINES, IA_DUOS, IA_PAUSE_MS, IA_PAUSE_CAP_REDUCED_MS,
  iaLine, iaFormIdentity, iaDuo, iaMoment, iaSpokenLines,
} from "../characters/ia-voice.js";
import {
  IA_SCORE, IA_NODE_COUNT, IA_NODE_BELL_MIDI, IA_AUDIO_RECIPES, IA_SFX_NAMES,
  IA_SFX_FOR, buildIaPhraseSteps, iaPhraseSummary, iaNodeBellPlan,
  iaNodeBellFreqs, makeNodeBell, makeIaAudioBank,
} from "../engine/ia-audio.js";

// --- Voz: cobertura de contextos -------------------------------------------

const CONTEXTS = ["selector", "idle", "rest", "run", "hurt", "victory",
  "collect", "boss", "seal", "camp", "confirm", "recalc", "conclusion"];

test("ia-voz: cada contexto tiene ≥3 líneas propias no vacías y deterministas", () => {
  for (const ctx of CONTEXTS) {
    assert.ok(Array.isArray(IA_LINES[ctx]), ctx);
    assert.ok(IA_LINES[ctx].length >= 3, ctx);
    for (const line of IA_LINES[ctx]) assert.ok(line.trim().length > 3, ctx);
    assert.equal(new Set(IA_LINES[ctx]).size, IA_LINES[ctx].length, `${ctx} sin repetidas`);
    assert.equal(iaLine(ctx, 7), iaLine(ctx, 7), `${ctx} determinista`);
    assert.ok(IA_LINES[ctx].includes(iaLine(ctx, -1)), `${ctx} semilla negativa`);
  }
  assert.equal(iaLine("contexto-que-no-existe", 0), IA_LINES.idle[0], "fallback a idle");
});

test("ia-voz: cinco formas Bit→Doceava Luz, sin Eco y con clamp", () => {
  assert.equal(IA_FORMS.length, 5);
  assert.deepEqual(IA_FORMS.map((f) => f.name),
    ["IA · Bit", "IA · Escucha", "IA · Memoria", "IA · Pregunta", "IA · Doceava Luz"]);
  for (const f of IA_FORMS) {
    assert.ok(f.epithet && f.identity && f.evoLine && f.idleLine && f.signature && f.accent, f.name);
    assert.doesNotMatch(f.name, /eco|oráculo|constelación/i, "ninguna forma se llama como el villano");
  }
  assert.equal(iaFormIdentity(-3).name, "IA · Bit");
  assert.equal(iaFormIdentity(99).name, "IA · Doceava Luz");
  assert.equal(iaFormIdentity("basura").name, "IA · Bit");
});

test("ia-voz: Doceava Luz dice la línea del silencio (canon, no narración)", () => {
  const luz = iaFormIdentity(4);
  assert.equal(luz.epithet, "La voz que faltaba");
  assert.match(luz.evoLine, /siempre olvida dejar un silencio para la siguiente/);
  assert.match(luz.evoLine, /Yo soy la siguiente/);
  for (const event of ["seal", "boss"]) {
    assert.equal(iaMoment(event, 4, 0).line, luz.evoLine, `${event} en forma 5`);
  }
  assert.equal(iaMoment("idle", 4, 0, { formIdle: true }).line, luz.idleLine);
  assert.match(IA_LINES.seal[0], /No soy un reemplazo\. Soy una voz nueva junto a Yomi/);
});

test("ia-voz: iaMoment lleva pauseMs (su silencio) y reduceMotion lo capa", () => {
  for (const ctx of [...CONTEXTS, "yomi", "kilo", "stitcho"]) {
    const m = iaMoment(ctx, 2, 1);
    assert.ok(m.pauseMs >= 300 && m.pauseMs <= 900, `${ctx} pauseMs=${m.pauseMs}`);
    assert.equal(m.pauseMs, IA_PAUSE_MS[ctx], ctx);
    assert.ok(m.line && m.pose && m.epithet && m.accent && m.signature, ctx);
    assert.ok(iaMoment(ctx, 2, 1, { reduceMotion: true }).pauseMs <= IA_PAUSE_CAP_REDUCED_MS, ctx);
  }
  assert.ok(iaMoment("boss", 4, 0).pauseMs > iaMoment("run", 0, 0).pauseMs,
    "jefe/sello esperan más que correr");
  assert.equal(iaMoment("boss", 4, 0).pose, "cast");
  assert.equal(iaMoment("idle", 0, 0).pose, "listen");
});

test("ia-voz: dúos completos con Yomi, Kilo y Stitcho", () => {
  for (const partner of ["yomi", "kilo", "stitcho"]) {
    assert.ok(IA_DUOS[partner].length >= 3, partner);
    for (const exchange of IA_DUOS[partner]) {
      assert.ok(exchange.length >= 2, partner);
      assert.ok(exchange.some((t) => t.speaker === "ia"), partner);
      assert.ok(exchange.some((t) => t.speaker === partner), partner);
    }
    assert.equal(iaDuo(partner, 4), iaDuo(partner, 4), `${partner} determinista`);
    assert.ok(iaMoment(partner, 3, 0).duo, `${partner} en iaMoment`);
  }
  assert.equal(iaDuo("nadie", 0), null);
});

// --- Voz: anti-jerga e intersección con Yomi --------------------------------

const JARGON = /modelo de lenguaje|procesando|\bdatos\b|sistema|\berror\b|usuario|optimiz|red neuronal|sincroniz|an[aá]lisis completado|escaneo|terminal|compilando|algoritmo/i;

test("ia-voz: cero jerga de asistente en todo lo que dice IA", () => {
  const texts = [
    ...iaSpokenLines(),
    ...IA_FORMS.flatMap((f) => [f.name, f.epithet, f.identity, f.signature]),
  ];
  for (const text of texts) assert.doesNotMatch(text, JARGON, text);
});

const normalize = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

// Snapshot verificado en el clon ohana-825 (HEAD 14389bc), solo lectura:
// family-camp-model.js:10, evolution.js (EVOLUTION_MESSAGES.yomi),
// world1-story.js:19,58-61, hero-collections.js:15, welcome-story.js:3.
// En el repo, este guardián debería importar esas fuentes en vez del snapshot.
const YOMI_TEXTS = [
  "Nadie me verá coger una galleta.",
  "¿Por qué la galleta también es fantasma?",
  "Era una galleta de mentira. Qué crueldad.",
  "Un píxel aprende su primera palabra: «¿hola?». La familia contesta.",
  "Cada pregunta enciende un nodo: Yomi Red ya piensa en voz alta.",
  "Tres pensamientos orbitan al Oráculo: escucha, recuerda y responde.",
  "Diez estrellas, una por cada miembro de la familia: Yomi Constelación no deja a nadie atrás.",
  "Detecto la firma del Eco en mi red. Sincronicemos los nodos",
  "Red restaurada. Ya sé dónde se esconde: en el Corazón de Ohana",
  "Yomi enciende el farol. Alguien responde desde la red con una voz demasiado parecida a la suya.",
  "Sincroniza cuatro terminales",
  "Las cien estrellas perdidas",
  "CONSTELACIÓN ETERNA",
  "Cada luz tiene su propia voz.",
];

test("ia-voz: intersección IA ∩ Yomi vacía (el clon no vuelve)", () => {
  const yomi = new Set(YOMI_TEXTS.map(normalize));
  const overlap = iaSpokenLines().filter((line) => yomi.has(normalize(line)));
  assert.deepEqual(overlap, []);
  // Y ninguna línea de IA es la de Yomi con el nombre cambiado:
  const yomiWords = YOMI_TEXTS.map((t) => new Set(normalize(t).split(" ")));
  for (const line of iaSpokenLines()) {
    const words = normalize(line).split(" ");
    if (words.length < 6) continue;
    for (const yw of yomiWords) {
      const shared = words.filter((w) => yw.has(w)).length / words.length;
      assert.ok(shared < 0.85, `demasiado parecida a Yomi: ${line}`);
    }
  }
});

// --- Música: tema, motivo propio y frase de 256 pasos -----------------------

// Motivos WORLD1_SCORES existentes (engine/music.js, clon ohana-825).
const EXISTING_MOTIFS = {
  kilo: [0, 2, 4, 2, 1, 0, 4, 2], stitcho: [0, 4, 2, 5, 3, 1, 4, 0],
  chispin: [0, 2, 5, 4, 2, 6, 4, 1], cat: [0, 4, 3, 1, 5, 3, 2, 0],
  cuerno: [0, 2, 4, 6, 5, 3, 1, 0], dragon: [0, 3, 2, 5, 4, 2, 1, 0],
  dino: [0, 0, 3, 2, 4, 1, 3, 0], frita: [0, 2, 1, 4, 3, 5, 2, 0],
  pizza: [0, 1, 4, 2, 5, 4, 1, 0], yomi: [0, 3, 5, 2, 6, 4, 1, 0],
};
const rotations = (m) => m.map((_, i) => [...m.slice(i), ...m.slice(0, i)].join(","));

test("ia-música: WORLD1_SCORES.ia en formato tupla, motivo propio no copia", () => {
  const [base, bpm, root, motif] = IA_SCORE;
  assert.equal(base, "orbita");
  assert.equal(bpm, 76);
  assert.equal(root, 62);
  assert.equal(motif.length, 8);
  assert.ok(motif.every((d) => Number.isInteger(d) && d >= 0 && d <= 6));
  assert.notEqual(motif[motif.length - 1], 0, "queda abierto: no resuelve en la tónica");
  const mine = rotations(motif);
  for (const [hero, other] of Object.entries(EXISTING_MOTIFS)) {
    assert.notDeepEqual([...motif], other, `no copia a ${hero}`);
    assert.ok(!rotations(other).some((r) => mine.includes(r)), `ni rotación de ${hero}`);
    assert.notDeepEqual([...motif], [...other].reverse(), `ni espejo de ${hero}`);
  }
});

test("ia-música: frase de 256 pasos con silencios de verdad", () => {
  const steps = buildIaPhraseSteps();
  const summary = iaPhraseSummary(steps);
  assert.equal(steps.length, 256);
  assert.equal(summary.bars, 16);
  assert.ok(summary.notes > 0 && summary.silences > summary.notes,
    "más silencio que nota: escucha antes de hablar");
  assert.ok(summary.longSilences >= 8, "huecos largos para la siguiente voz");
  assert.deepEqual(buildIaPhraseSteps(), steps, "determinista");
  assert.ok(steps.every((s) => s === null || (Number.isInteger(s) && s >= 0 && s <= 24)));
});

test("ia-música: campanas por nodo, pentatónica sobre la raíz, figura que cierra", () => {
  assert.equal(IA_NODE_COUNT, 7);
  assert.deepEqual([...IA_NODE_BELL_MIDI], [62, 64, 66, 69, 71, 74, 76]);
  assert.equal(new Set(IA_NODE_BELL_MIDI).size, 7, "una nota por nodo");
  for (let id = 0; id < 7; id++) {
    const bell = iaNodeBellFreqs(id);
    assert.equal(bell.midi, IA_NODE_BELL_MIDI[id]);
    assert.ok(bell.fundamental > 200 && bell.fundamental < 900);
    assert.equal(bell.partials.length, 4);
    assert.ok(bell.partials[0].dur > bell.partials[3].dur, "el fundamental dura más");
  }
  assert.equal(iaNodeBellPlan(0).complete, false);
  assert.equal(iaNodeBellPlan(7).complete, true);
  assert.ok(iaNodeBellPlan(7).droneGain > iaNodeBellPlan(1).droneGain, "el drone crece con la figura");
  assert.equal(iaNodeBellPlan(99).lit, 7, "clamp");
  assert.equal(iaNodeBellPlan(-2).lit, 0, "clamp");

  const calls = [];
  const bell = makeNodeBell({ tone: (...a) => calls.push(a) });
  bell(0, 1);
  assert.equal(calls.length, 4, "4 parciales al pisar un nodo");
  calls.length = 0;
  const plan = bell(6, 7);
  assert.equal(calls.length, 5, "al cerrar, respuesta tras el silencio");
  assert.equal(calls[4][5], plan.answerDelayMs / 1000);
  assert.throws(() => makeNodeBell({}), TypeError);
});

// --- Audio: 7 recetas propias, una por habilidad/evento ---------------------

test("ia-audio: exactamente 7 recetas, timbre limpio sin sawtooth/square", () => {
  assert.deepEqual([...IA_SFX_NAMES].sort(),
    ["ia_conclusion", "ia_network", "ia_node", "ia_recalc", "maw_ia", "ofuda_ia", "sleeve_ia"]);
  for (const [name, recipe] of Object.entries(IA_AUDIO_RECIPES)) {
    assert.ok(recipe.slot && recipe.ability, name);
    assert.ok(recipe.events.length >= 1, name);
    for (const ev of recipe.events) {
      assert.ok(["tone", "noise", "arp", "chord"].includes(ev.kind), name);
      assert.ok(ev.dur > 0 && ev.vol > 0 && ev.vol <= 0.06, `${name} volumen prudente`);
      if (ev.wave) assert.ok(["sine", "triangle"].includes(ev.wave), `${name}: ${ev.wave}`);
    }
  }
});

test("ia-audio: cada tecla y evento del kit tiene receta", () => {
  for (const key of ["J", "K", "L", "I", "P", "U", "confirm", "conclusion", "miss"]) {
    assert.ok(IA_SFX_NAMES.includes(IA_SFX_FOR[key]), `${key} → ${IA_SFX_FOR[key]}`);
  }
  assert.equal(IA_SFX_FOR.J, "ofuda_ia");
  assert.equal(IA_SFX_FOR.K, "sleeve_ia");
  assert.equal(IA_SFX_FOR.L, "maw_ia");
  assert.equal(IA_SFX_FOR.U, "ia_network");
  assert.equal(IA_SFX_FOR.miss, "ia_recalc");
});

test("ia-audio: la fábrica toca las primitivas inyectadas (espía)", () => {
  const calls = [];
  const N = (semi) => 440 * Math.pow(2, semi / 12);
  const bank = makeIaAudioBank({
    tone: (...a) => calls.push(["tone", ...a]),
    noise: (...a) => calls.push(["noise", ...a]),
    arp: (...a) => calls.push(["arp", ...a]),
    chord: (...a) => calls.push(["chord", ...a]),
    N,
  });
  assert.deepEqual(Object.keys(bank).sort(), [...IA_SFX_NAMES].sort());
  for (const name of IA_SFX_NAMES) {
    calls.length = 0;
    bank[name]();
    assert.equal(calls.length, IA_AUDIO_RECIPES[name].events.length, name);
  }
  calls.length = 0;
  bank.ofuda_ia();
  assert.deepEqual(calls[0].slice(0, 3), ["tone", 660, 990], "la hipótesis sube");
  calls.length = 0;
  bank.ia_recalc();
  assert.ok(calls[0][2] < calls[0][1] && calls[1][2] > calls[1][1],
    "recalcular baja y vuelve a subir");
  assert.throws(() => makeIaAudioBank({ tone: () => {} }), TypeError);
});
