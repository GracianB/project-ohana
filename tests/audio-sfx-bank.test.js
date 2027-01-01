import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { SFX_NAMES, sfx } from "../engine/audio.js";
import { ABILITY_DEFS } from "../systems/ability-catalog.js";
import { ROSTER } from "../characters/roster.js";
import { HERO_POWERS } from "../systems/hero-combos.js";

// Guardián de audio: sfx() ignora en silencio los nombres sin receta en el
// BANK de engine/audio.js, así que un kit nuevo puede nacer mudo sin que
// nada falle. Este test extrae TODAS las referencias a sonidos del código
// de juego y exige una receta para cada una:
//   1. literales en sfx()/beep()/helpers.beep?.()/safeBeep()/festivalSfx?.()
//      (y play() en systems/magic.js, su envoltorio local de sfx), incluidos
//      ternarios, mapas {ataque: "sonido"} y asignaciones `.cue = ...`;
//   2. ids de habilidad J/K/L (useAbility toca sfx(id)): roster + catálogo;
//   3. ids supremos U (sfx(id) con SUPREME[p.id].id en systems/abilities.js);
//   4. poderes I/P (sfx(id) con `<héroe>_ascend` / `<héroe>_finale`).

const BANK = new Set(SFX_NAMES);
const ROOTS = ["game.js", "multiplayer.js", "engine", "systems", "characters", "worlds", "multiplayer"];

function jsFiles(entry) {
  if (!fs.existsSync(entry)) return [];
  if (fs.statSync(entry).isFile()) return [entry];
  return fs.readdirSync(entry, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? jsFiles(path.join(entry, d.name)) : d.name.endsWith(".js") ? [path.join(entry, d.name)] : []);
}

// Argumento completo de cada llamada `nombre(...)`, respetando cadenas y
// paréntesis anidados (los ternarios y mapas viven dentro del argumento).
function callArgs(source, names) {
  const args = [];
  const re = new RegExp(`\\b(?:${names.join("|")})\\s*(?:\\?\\.)?\\s*\\(`, "g");
  for (const m of source.matchAll(re)) {
    let i = m.index + m[0].length, depth = 1, quote = null;
    const start = i;
    while (i < source.length && depth > 0) {
      const c = source[i];
      if (quote) { if (c === "\\") i++; else if (c === quote) quote = null; }
      else if (c === '"' || c === "'" || c === "`") quote = c;
      else if (c === "(") depth++;
      else if (c === ")") depth--;
      i++;
    }
    args.push(source.slice(start, i - 1));
  }
  return args;
}

// Literales de sonido de un argumento: fuera los operandos de comparación
// (kind === "water" ? "windChime1" : ...) y expandido el prefijo conocido
// "windChime" + 1..3 de game.js y "pearlBoom" + 1..5 de Nácar (ohana-834).
// Otro prefijo dinámico = extender este test.
function literalsOf(arg, where, refs, problems) {
  const clean = arg
    .replace(/!?=+(\s*)(["'])[^"']*\2/g, "")
    .replace(/(["'])[^"']*\1(\s*)!?=+/g, "");
  for (const m of clean.matchAll(/(["'])([A-Za-z][\w-]*)\1/g)) {
    const name = m[2];
    const concatenated = /^\s*\+/.test(clean.slice(m.index + m[0].length));
    if (!concatenated) refs.set(name, [...(refs.get(name) || []), where]);
    else if (name === "windChime") for (const n of [1, 2, 3]) refs.set(name + n, [...(refs.get(name + n) || []), where]);
    else if (name === "pearlBoom") for (const n of [1, 2, 3, 4, 5]) refs.set(name + n, [...(refs.get(name + n) || []), where]); // cadena de perlas Nácar (ohana-834)
    else problems.push(`${where}: prefijo dinámico "${name}" + ... sin cubrir por el guardián`);
  }
}

function literalRefs() {
  const refs = new Map(), problems = [];
  for (const file of ROOTS.flatMap(jsFiles)) {
    if (file === path.join("engine", "audio.js")) continue; // es el BANK, no un emisor
    const source = fs.readFileSync(file, "utf8");
    const names = ["sfx", "beep", "safeBeep", "festivalSfx", ...(file === path.join("systems", "magic.js") ? ["play"] : [])];
    for (const arg of callArgs(source, names)) literalsOf(arg, file, refs, problems);
    for (const m of source.matchAll(/\.cue\s*=\s*([^;]+);/g)) literalsOf(m[1], file, refs, problems);
  }
  return { refs, problems };
}

function missing(refs) {
  return [...refs].filter(([name]) => !BANK.has(name))
    .map(([name, where]) => `${name} (${[...new Set(where)].join(", ")})`).sort();
}

test("audio: todo literal sfx/beep del juego tiene receta en el BANK", () => {
  const { refs, problems } = literalRefs();
  assert.ok(refs.size >= 30, `extracción sospechosamente vacía: ${refs.size} referencias`);
  assert.deepEqual(problems, []);
  assert.deepEqual(missing(refs), [], "sonidos referenciados sin receta en engine/audio.js");
});

test("audio: todo kit J/K/L (roster y catálogo) tiene receta", () => {
  const refs = new Map();
  for (const hero of ROSTER) for (const id of hero.abilities) refs.set(id, [`roster:${hero.id}`]);
  for (const id of Object.keys(ABILITY_DEFS)) refs.set(id, [...(refs.get(id) || []), "ability-catalog"]);
  assert.ok(refs.size >= 33, `kits sospechosamente pocos: ${refs.size}`);
  assert.deepEqual(missing(refs), [], "habilidades mudas: falta su receta en engine/audio.js");
});

test("audio: ids supremos U y poderes I/P que toca sfx(id) tienen receta", () => {
  const abilities = fs.readFileSync("systems/abilities.js", "utf8");
  assert.match(abilities, /sfx\(id\)/, "useAbility ya no toca sfx(id): revisa este guardián");
  const block = abilities.slice(abilities.indexOf("const SUPREME ="), abilities.indexOf("\n});", abilities.indexOf("const SUPREME =")));
  const supremeIds = [...block.matchAll(/id:\s*["']([\w]+)["']/g)].map((m) => m[1]);
  assert.ok(supremeIds.length >= 12, `ids supremos sospechosamente pocos: ${supremeIds.length}`);

  const evo = fs.readFileSync("systems/evolution-attacks.js", "utf8");
  assert.match(evo, /\$\{id\}_\$\{index===4\?'ascend':'finale'\}/, "extraAbility cambió de plantilla: revisa este guardián");

  const refs = new Map(supremeIds.map((id) => [id, ["SUPREME"]]));
  for (const hero of Object.keys(HERO_POWERS))
    for (const suffix of ["ascend", "finale"]) refs.set(`${hero}_${suffix}`, ["extraAbility"]);
  assert.deepEqual(missing(refs), [], "supremos/poderes mudos: falta su receta en engine/audio.js");
});

test("audio: regresión frente 5 (Nácar, Cuerno, supreme, victory, tick) y recetas sanas", () => {
  for (const name of ["bubble", "tideguard", "tidestars", "gleam", "gallop", "rainbow", "supreme", "victory", "tick"])
    assert.ok(BANK.has(name), `falta la receta ${name}`);
  // Sin gesto de usuario ac() devuelve null: tocar todo el BANK es un no-op seguro.
  for (const name of SFX_NAMES) assert.doesNotThrow(() => sfx(name), name);
});
