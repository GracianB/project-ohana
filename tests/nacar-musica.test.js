// Guardián música/voz Nácar (ohana-834): ningún sonido de Nácar sin receta,
// tema w1-nacar con motivo Mi–Sol–Si en grados [0,2,4] y voz única que
// nunca dice que fue robada/rescatada. Adaptado de musica/04 al repo real.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NACAR_LINES, NACAR_EVO_LINES, nacarLine, nacarEvoLine } from "../characters/nacar-revolution.js";
import { world1MusicProfile, themeForRoom } from "../engine/music.js";
import { SFX_NAMES } from "../engine/audio.js";

const audioSrc = readFileSync(new URL("../engine/audio.js", import.meta.url), "utf8");
const musicSrc = readFileSync(new URL("../engine/music.js", import.meta.url), "utf8");
const moduleSrc = readFileSync(new URL("../characters/nacar-revolution.js", import.meta.url), "utf8");

test("kit J/K/L/U/I/P: ids reales con receta en BANK, sin duplicar claves", () => {
  for (const id of ["bubble", "tideguard", "tidestars", "tide_guest", "nacar_ascend", "nacar_finale"]) {
    assert.ok(SFX_NAMES.includes(id), `sfx("${id}") sin receta: sonaría a nada`);
    const occurrences = audioSrc.match(new RegExp(`\\b${id}:\\s*(?:\\(|hero)`, "g")) || [];
    assert.equal(occurrences.length, 1, `${id} duplicado en BANK`);
  }
});

test("perlas/MAREA/poses: recetas completas y cadena pearlBoom1-5", () => {
  for (const id of ["bubbleAnchor", "pearlCollect", "pearlFade", "synergyReady",
    "pearlBoom", "pearlBoom1", "pearlBoom2", "pearlBoom3", "pearlBoom4", "pearlBoom5",
    "mareaAlta", "nacarRest", "nacarTaunt", "nacarVictory"]) {
    assert.ok(SFX_NAMES.includes(id), `falta receta ${id}`);
  }
});

test("motivo Mi–Sol–Si en J/K/L y cadena de perlas que sube por el motivo", () => {
  const recipe = (id) => {
    const m = audioSrc.match(new RegExp(`^\\s{2}${id}:.*$`, "m"));
    assert.ok(m, `receta ${id}`);
    return m[0];
  };
  // Mi4=N(-5), Sol4=N(-2), Si4=N(2): el motivo firma aparece en el kit.
  assert.match(recipe("bubble"), /N\(-5\)/);
  assert.match(recipe("tideguard"), /N\(-2\).*N\(2\)/);
  assert.match(recipe("tidestars"), /N\(-5\), N\(-2\), N\(2\)/);
  const starts = [1, 2, 3, 4, 5].map((n) => {
    const m = recipe(`pearlBoom${n}`).match(/tone\(N\((-?\d+)\)/);
    assert.ok(m, `pearlBoom${n} empieza en una nota del motivo`);
    return Number(m[1]);
  });
  assert.deepEqual(starts, [-5, -2, 2, 7, 10], "la cadena se oye subir Mi–Sol–Si–Mi–Sol");
});

test("recetas suaves: volumen ≤0,08 en todo el kit de Nácar", () => {
  for (const id of ["bubble", "tideguard", "tidestars", "bubbleAnchor", "pearlCollect",
    "pearlFade", "synergyReady", "pearlBoom1", "pearlBoom5", "mareaAlta",
    "nacarRest", "nacarTaunt", "nacarVictory"]) {
    const line = audioSrc.match(new RegExp(`^\\s{2}${id}:.*$`, "m"))[0];
    for (const vol of line.matchAll(/,\s(0\.\d+),\s"(?:sine|triangle)"/g)) {
      assert.ok(Number(vol[1]) <= 0.08, `${id}: volumen ${vol[1]}`);
    }
  }
});

test("tema w1-nacar: base marea, 72 bpm, raíz Mi3 y motivo en grados", () => {
  const profile = world1MusicProfile("nacar");
  assert.ok(profile, "w1-nacar existe (antes caía a fallback claro)");
  assert.equal(profile.name, "w1-nacar");
  assert.equal(profile.bpm, 72);
  assert.equal(profile.root, 52);
  assert.deepEqual(profile.motif, [0, 2, 4, 2, 4, 2, 0, 2]);
  assert.ok(profile.motif.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
    "motif son grados de escala 0-6, no semitonos");
  const dorian = [0, 2, 3, 5, 7, 9, 10];
  assert.deepEqual(profile.motif.slice(0, 3).map((d) => dorian[d]), [0, 3, 7],
    "grados 0-2-4 en dórico = Mi–Sol–Si");
  assert.equal(themeForRoom("w1-nacar"), "w1-nacar");
  assert.match(musicSrc, /marea:\s*\{[^}]*scale: "dorian"[^}]*swing: 0\.18/s);
  assert.match(musicSrc, /nacar:\['marea',72,52,\[0,2,4,2,4,2,0,2\]\]/);
});

test("voz única: contextos completos, determinista y nunca rescatada", () => {
  assert.equal((moduleSrc.match(/export const NACAR_LINES/g) || []).length, 1,
    "un solo banco de voz en el módulo fusionado");
  for (const ctx of ["enter", "seal", "selector", "idle", "rest", "taunt", "move",
    "synergyReady", "mareaAlta", "pearl", "hurt", "death", "victory", "boss",
    "collect", "cat", "kilo", "stitcho", "yomi", "camp", "turtle", "portrait",
    "eco", "room", "supreme"]) {
    assert.ok(NACAR_LINES[ctx]?.length >= 1, `contexto de voz vacío: ${ctx}`);
    assert.equal(nacarLine(ctx, 7), nacarLine(ctx, 7), `${ctx} no determinista`);
  }
  assert.equal(NACAR_EVO_LINES.length, 5);
  assert.equal(nacarEvoLine(99), NACAR_EVO_LINES[4]);
  assert.equal(nacarEvoLine(-3), NACAR_EVO_LINES[0]);
  const todo = [...Object.values(NACAR_LINES).flat(), ...NACAR_EVO_LINES].join(" ");
  assert.doesNotMatch(todo, /me robaron|fui rescatada|me rescatasteis|gracias por rescatarme|volví a encenderme/i);
  assert.match(todo, /marea/i);
  assert.match(NACAR_LINES.enter[0], /no supo copiarla/);
  assert.ok(NACAR_LINES.camp.includes("¿Puedo quedarme con vosotros?"));
});
