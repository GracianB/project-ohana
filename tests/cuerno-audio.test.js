// Tests de cuerno-audio.mjs — node:test, sin WebAudio.
// Ejecutar:  node --test cuerno-audio.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CUERNO_SFX_NAMES, CUERNO_MOTIF, CUERNO_LINES, CUERNO_FORMS,
  CUERNO_ROOM_THEME, CUERNO_WORLD1_ROW, HOOF_SURFACES,
  noteHz, midiHz, compasNote, playCompasNote, playCuernoMotif,
  createCuernoBank, createHoofGate, createRecordingPrimitives,
  cuernoLine, cuernoMoment,
} from "../engine/cuerno-audio.js";

const approx = (a, b, eps = 0.6) => Math.abs(a - b) <= eps;
const bankWith = (opts) => {
  const prim = createRecordingPrimitives();
  return { prim, bank: createCuernoBank(prim, opts) };
};

// --- Kit no mudo: el test que caza el bug de §1.3 ---------------------------
test("kit no mudo: las 6 recetas existen y cada una emite sonido", () => {
  const { prim, bank } = bankWith();
  assert.deepEqual(Object.keys(bank).sort(), [...CUERNO_SFX_NAMES].sort());
  for (const name of CUERNO_SFX_NAMES) {
    prim.calls.length = 0;
    assert.equal(bank[name](), true, `${name} debe sonar sin argumentos (sfx la llama así)`);
    assert.ok(prim.calls.length >= 1, `${name} no emite ninguna llamada`);
    const audible = prim.calls.some((c) => c.vol > 0 && c.dur > 0);
    assert.ok(audible, `${name} emite solo silencio`);
  }
});

test("gleam/gallop/rainbow suenan distinto entre sí (no es un placeholder)", () => {
  const sig = (name) => {
    const { prim, bank } = bankWith();
    bank[name]();
    return JSON.stringify(prim.calls);
  };
  const sigs = ["gleam", "gallop", "rainbow"].map(sig);
  assert.equal(new Set(sigs).size, 3);
});

test("presupuesto de mezcla: ninguna receta grita ni se eterniza", () => {
  const { prim, bank } = bankWith();
  for (const name of CUERNO_SFX_NAMES) {
    prim.calls.length = 0;
    bank[name]({ empowered: true });
    for (const c of prim.calls) {
      assert.ok(c.vol <= 0.08, `${name}: vol ${c.vol} > 0.08`);
      assert.ok(c.dur <= 1.6, `${name}: dur ${c.dur} > 1.6 s`);
      assert.ok((c.at ?? 0) >= 0, `${name}: at negativo`);
      const freqs = c.tipo === "tone" ? [c.f0, c.f1].filter(Boolean)
        : c.notes ?? [];
      for (const f of freqs) assert.ok(f >= 30 && f <= 6000, `${name}: ${f} Hz fuera de rango`);
    }
  }
});

test("volume 0 = silencio total; volume escala sin cambiar la receta", () => {
  const { prim, bank } = bankWith();
  assert.equal(bank.gleam({ volume: 0 }), false);
  assert.equal(prim.calls.length, 0);
  bank.rainbow({ volume: 0.5 });
  const half = prim.calls.map((c) => c.vol);
  prim.calls.length = 0;
  bank.rainbow();
  prim.calls.forEach((c, i) => assert.ok(approx(c.vol, half[i] * 2, 1e-9)));
});

test("createCuernoBank exige las primitivas (falla ruidoso, no mudo)", () => {
  assert.throws(() => createCuernoBank({}), /tone.*noise.*arp.*chord/);
  assert.throws(() => createCuernoBank(null), TypeError);
});

// --- Motivo Sol–Si–Re y Compás ----------------------------------------------
test("motivo: Sol4–Si4–Re5 (392/494/587 Hz) en 0 / 0,14 / 0,34 s", () => {
  assert.deepEqual(CUERNO_MOTIF.map((n) => n.name), ["Sol", "Si", "Re"]);
  assert.deepEqual(CUERNO_MOTIF.map((n) => n.midi), [67, 71, 74]);
  assert.ok(approx(CUERNO_MOTIF[0].hz, 392));
  assert.ok(approx(CUERNO_MOTIF[1].hz, 494));
  assert.ok(approx(CUERNO_MOTIF[2].hz, 587));
  assert.deepEqual(CUERNO_MOTIF.map((n) => n.at), [0, 0.14, 0.34]);
});

test("compasNote: J=Sol, K=Si, L=Re por índice, tecla o id de habilidad", () => {
  assert.equal(compasNote(0).name, "Sol");
  assert.equal(compasNote("K").name, "Si");
  assert.equal(compasNote("rainbow").name, "Re");
  assert.equal(compasNote("gleam").slot, "J");
  assert.equal(compasNote(3), null);
  assert.equal(compasNote("U"), null);
});

test("playCompasNote toca la nota del tiempo con timbre triangle+sine", () => {
  const prim = createRecordingPrimitives();
  const note = playCompasNote(prim, "K");
  assert.equal(note.name, "Si");
  assert.equal(prim.calls.length, 2);
  assert.ok(approx(prim.calls[0].f0, 494));
  assert.equal(prim.calls[0].wave, "triangle");
  assert.ok(approx(prim.calls[1].f0, 988)); // armónico
  prim.calls.length = 0;
  assert.equal(playCompasNote(prim, "U"), null);
  assert.equal(prim.calls.length, 0);
});

test("motivo eclipse: octava abajo y estirado ×2; victoria: ida y vuelta", () => {
  const prim = createRecordingPrimitives();
  const ecl = playCuernoMotif(prim, { variant: "eclipse" });
  assert.deepEqual(ecl.map((n) => n.midi), [55, 59, 62]); // Sol3 Si3 Re4
  assert.deepEqual(ecl.map((n) => n.at), [0, 0.28, 0.68]);
  const vic = playCuernoMotif(prim, { variant: "victory" });
  assert.deepEqual(vic.map((n) => n.name), ["Sol", "Si", "Re", "Re", "Si", "Sol"]);
  assert.throws(() => playCuernoMotif(prim, { variant: "rave" }), RangeError);
});

test("las recetas están en Sol mayor (corrección N() de la spec §6.3)", () => {
  const { prim, bank } = bankWith();
  bank.gleam();
  const arpGleam = prim.calls.find((c) => c.tipo === "arp");
  // Sol5–Si5–Re6: el motivo una octava arriba, no Mi mayor.
  assert.ok(approx(arpGleam.notes[0], midiHz(79)));
  assert.ok(approx(arpGleam.notes[2], midiHz(86)));
  prim.calls.length = 0;
  bank.eclipseIn();
  const arpEcl = prim.calls.find((c) => c.tipo === "arp");
  assert.ok(approx(arpEcl.notes[0], midiHz(55))); // Sol3
  assert.ok(approx(arpEcl.notes[2], midiHz(62))); // Re4
  prim.calls.length = 0;
  bank.eclipseOut();
  const arpOut = prim.calls.find((c) => c.tipo === "arp");
  assert.ok(approx(arpOut.notes.at(-1), midiHz(67))); // vuelve a Sol4
  prim.calls.length = 0;
  bank.rainbow();
  const arpRain = prim.calls.find((c) => c.tipo === "arp");
  assert.equal(arpRain.notes.length, 7); // siete bandas
  assert.ok(approx(arpRain.notes[0], midiHz(67)));
  assert.ok(approx(arpRain.notes.at(-1), midiHz(91))); // Sol6
});

// --- Gallop / cascos ---------------------------------------------------------
test("gallop: prrrf + 4 cascos 2+2; prrrf=false no duplica rainbowPuff", () => {
  const { prim, bank } = bankWith();
  bank.gallop();
  const hooves = prim.calls.filter((c) => c.tipo === "noise" && c.dur === 0.045);
  assert.equal(hooves.length, 4);
  hooves.forEach((c, i) => assert.ok(approx(c.at, [0.05, 0.16, 0.29, 0.4][i], 1e-9)));
  assert.ok(prim.calls.some((c) => c.opt?.vibrato === 24), "falta el resoplido");
  prim.calls.length = 0;
  bank.gallop({ prrrf: false });
  assert.equal(prim.calls.length, 4, "solo los cascos");
});

test("anti-spam cascos: máx. 4/s con ventana deslizante determinista", () => {
  const gate = createHoofGate();
  // 10 apoyos en 900 ms (galope imposible): solo suenan 4.
  const results = Array.from({ length: 10 }, (_, i) => gate.tryAcquire(i * 100));
  assert.deepEqual(results, [true, true, true, true, false, false, false, false, false, false]);
  // Al salir de la ventana vuelven a caber.
  assert.equal(gate.tryAcquire(1001), true);
  assert.equal(gate.count(1001), 4);
  gate.reset();
  assert.equal(gate.count(1001), 0);
  assert.equal(gate.tryAcquire(NaN), false);
  assert.throws(() => createHoofGate({ maxPerSecond: 0 }), RangeError);
});

test("hoof con gate inyectado respeta el presupuesto y devuelve false al descartar", () => {
  let t = 0;
  const { prim, bank } = bankWith({ hoofGate: createHoofGate(), now: () => t });
  for (let i = 0; i < 4; i++) { assert.equal(bank.hoof(), true); t += 100; }
  assert.equal(bank.hoof(), false);
  assert.equal(prim.calls.length, 4);
  t = 2000;
  assert.equal(bank.hoof(), true);
  // Sin gate, la receta pura siempre suena (el presupuesto es del llamante).
  const libre = bankWith();
  for (let i = 0; i < 8; i++) assert.equal(libre.bank.hoof(), true);
});

test("hoof: superficie cambia el tono, speedNorm el volumen, forma 5 −6 dB", () => {
  const one = (opts) => {
    const { prim, bank } = bankWith();
    bank.hoof(opts);
    return prim.calls[0];
  };
  assert.ok(one({ surface: "hielo" }).opt.f0 > one({ surface: "raiz" }).opt.f0);
  assert.equal(one({ surface: "inventada" }).opt.f0, HOOF_SURFACES.prisma.f0);
  assert.ok(one({ speedNorm: 1 }).vol > one({ speedNorm: 0.2 }).vol);
  assert.ok(approx(one({ form: 5 }).vol, one({ form: 4 }).vol * 0.5, 1e-9));
  assert.ok(approx(one({ reduceMotion: true }).vol, one({}).vol * 0.6, 1e-9));
  assert.ok(one({ foot: "near" }).opt.f0 > one({ foot: "far" }).opt.f0);
});

test("empowered añade capa sin quitar la receta base (J+/K+/L+)", () => {
  for (const name of ["gleam", "gallop", "rainbow"]) {
    const a = bankWith(); a.bank[name]();
    const b = bankWith(); b.bank[name]({ empowered: true });
    assert.ok(b.prim.calls.length > a.prim.calls.length, `${name}+ debe añadir`);
  }
});

// --- Voz determinista ---------------------------------------------------------
test("cuernoLine/cuernoMoment: deterministas, sin aleatorios", () => {
  for (let seed = 0; seed < 20; seed++) {
    assert.equal(cuernoLine("idle", seed), cuernoLine("idle", seed));
    assert.deepEqual(cuernoMoment("victory", 3, seed), cuernoMoment("victory", 3, seed));
  }
  // La semilla reparte: con 30 semillas salen las 3 líneas de idle.
  const seen = new Set(Array.from({ length: 30 }, (_, s) => cuernoLine("idle", s)));
  assert.equal(seen.size, CUERNO_LINES.idle.length);
  assert.equal(cuernoLine("contexto-inventado", 1), null);
  assert.equal(cuernoMoment("contexto-inventado", 1, 1), null);
});

test("cuernoMoment: línea + pose + forma + motivo por evento", () => {
  const sel = cuernoMoment("selector", 1, 7);
  assert.ok(CUERNO_LINES.selector.includes(sel.line));
  assert.equal(sel.formName, CUERNO_FORMS[0].name);
  assert.equal(sel.motif, "normal");
  assert.ok(sel.pose);
  const ecl = cuernoMoment("eclipse", 5, 0);
  assert.equal(ecl.motif, "eclipse");
  assert.equal(ecl.epithet, "La noche que eligió galopar");
  assert.equal(cuernoMoment("eclipseExit", 5, 0).line, "¿Ves? Siempre vuelve.");
  assert.equal(cuernoMoment("camp", 5, 99).line, "No tapo el sol. Le doy un respiro.");
  assert.equal(cuernoMoment("duo", 2, 0, { partner: "kilo" }).line,
    "Kilo, toca: yo galopo a compás.");
  assert.equal(cuernoMoment("duo", 2, 0, { partner: "nadie" }), null);
  // Forma fuera de rango se acota, no rompe.
  assert.equal(cuernoMoment("idle", 99, 0).form, 5);
  assert.equal(cuernoMoment("idle", 0, 0).form, 1);
});

test("banco de voz completo según §6.1 (contextos y dúos)", () => {
  for (const ctx of ["selector", "idle", "rest", "run", "hurt", "victory",
                     "collect", "boss", "eclipse", "eclipseExit"]) {
    assert.ok(CUERNO_LINES[ctx]?.length >= 1, `falta contexto ${ctx}`);
  }
  for (const p of ["kilo", "michi", "nacar", "stitcho"]) {
    assert.ok(CUERNO_LINES[`duo:${p}`]?.length === 1, `falta dúo ${p}`);
  }
  assert.equal(CUERNO_FORMS.length, 5);
  assert.ok(CUERNO_FORMS.every((f) => f.name && f.epithet && f.evoLine));
});

// --- Tema de sala -------------------------------------------------------------
test("tema prisma: formato music.js válido y motivo Sol–Si–Re en grados", () => {
  const t = CUERNO_ROOM_THEME;
  assert.equal(t.scale, "major");
  assert.equal(t.root % 12, 7, "raíz Sol (pitch class 7), como el motivo");
  for (const pat of [t.bass, t.arp, t.melody.rhythm, t.drums.k, t.drums.h]) {
    assert.equal(pat.length, 16, `patrón de ${pat.length} pasos, deben ser 16`);
    assert.match(pat, /^[x.]+$/);
  }
  assert.equal(t.chords.length, 4);
  assert.ok(["pluck", "uke", "marimba", "bell", "flute", "lead", "synth"].includes(t.arpInst));
  assert.ok(["pluck", "uke", "marimba", "bell", "flute", "lead", "synth"].includes(t.melody.inst));
  const [base, bpm, root, motif] = CUERNO_WORLD1_ROW;
  assert.equal(base, t.name);
  assert.equal(bpm, t.bpm);
  assert.equal(root, t.root);
  assert.deepEqual(motif.slice(0, 3), [0, 2, 4]); // Sol–Si–Re en grados mayores
  assert.ok(motif.every((d) => d >= 0 && d <= 6));
});

test("noteHz/midiHz coinciden con la N de engine/audio.js", () => {
  assert.equal(noteHz(0), 440);
  assert.equal(midiHz(69), 440);
  assert.ok(approx(noteHz(-2), midiHz(67), 1e-9)); // Sol4 por las dos vías
});
