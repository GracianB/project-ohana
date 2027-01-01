// Guardián KIT DINO · textos K fantasma, helper {fall}, U 1,45x y Eco de Huella.
// Uso: copiar a tests/ del repo (node --test tests/dino-kit-k-u.test.js) o
// apuntar a un árbol con OHANA_ROOT=/ruta/al/repo node --test <este archivo>.
// Hoy (ohana-826) el escaneo falla en los 7 sitios canónicos + el combo guía;
// tras el parche 03-parche-kit-dino.patch debe pasar entero.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

function findRoot() {
  const candidates = [
    process.env.OHANA_ROOT,
    path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."),
    path.resolve(path.dirname(new URL(import.meta.url).pathname), "../../../../ohana-825"),
  ].filter(Boolean);
  for (const c of candidates) {
    if (fs.existsSync(path.join(c, "systems/ability-catalog.js"))) return c;
  }
  throw new Error("OHANA_ROOT no encontrado: " + candidates.join(", "));
}
const ROOT = findRoot();
const read = rel => fs.readFileSync(path.join(ROOT, rel), "utf8");
const imp = rel => import(pathToFileURL(path.join(ROOT, rel)).href);

// Promesas de K aérea sin guarda de forma: la mentira del bebé (K forma 1).
const K_PROMISE = /K en el aire|usa K|descarga K|K si quieres|K para ganar|K acelera|K caída/;
const CANONICAL_7 = [
  "systems/ability-catalog.js",
  "systems/world1-rooms.js",
  "systems/world1-story.js",
  "systems/world1-play.js",
  "systems/dino-chapter.js",
  "systems/dino-encounters-v613.js",
  "systems/field-guide.js",
];

test("kit dino: ningún texto promete K aérea al bebé (7 sitios canónicos)", () => {
  const offenders = CANONICAL_7.filter(rel => K_PROMISE.test(read(rel)));
  assert.deepEqual(offenders, [],
    "textos que prometen K bloqueada en forma 0 (deben decir ↓ o {fall}): " + offenders.join(", "));
  for (const rel of CANONICAL_7) {
    assert.match(read(rel), /↓|\{fall\}|fallKey\(/, rel + " debe enseñar la caída real ↓");
  }
});

test("kit dino: el combo de la guía tampoco promete K (8º sitio hallado)", () => {
  assert.doesNotMatch(read("systems/adventure-guide-v2.js"),
    /dino:\['Salto → K/, "combo Dino debe ser Salto → ↓ pisotón → J → H");
});

test("kit dino: keyUnlocked refleja POWER_LEVELS (H+J+U bebé, K1 L2 I3 P4)", async () => {
  const { POWER_LEVELS, keyUnlocked, fallKey, renderKeyTokens } =
    await imp("systems/evolution-attacks.js");
  assert.deepEqual([...POWER_LEVELS], [0, 1, 2, 0, 3, 4], "uniformidad intacta");
  for (const key of ["H", "J", "U", "↓"]) assert.equal(keyUnlocked(0, key), true, key + " bebé");
  assert.equal(keyUnlocked(0, "K"), false); assert.equal(keyUnlocked(1, "K"), true);
  assert.equal(keyUnlocked(1, "L"), false); assert.equal(keyUnlocked(2, "L"), true);
  assert.equal(keyUnlocked(2, "I"), false); assert.equal(keyUnlocked(3, "I"), true);
  assert.equal(keyUnlocked(3, "P"), false); assert.equal(keyUnlocked(4, "P"), true);
  assert.equal(fallKey(0), "↓");
  assert.equal(fallKey(1), "↓ o K");
  assert.equal(renderKeyTokens("pulsa {fall}", 0), "pulsa ↓");
  assert.equal(renderKeyTokens("pulsa {fall}", 4), "pulsa ↓ o K");
});

test("kit dino: catálogo y objetivo de placa dicen ↓ en forma 0", async () => {
  const { abilityDef } = await imp("systems/ability-catalog.js");
  const baby = abilityDef("charge", "dino", 0).desc;
  assert.match(baby, /↓/); assert.doesNotMatch(baby, K_PROMISE);
  assert.match(abilityDef("charge", "dino").desc, /↓/, "sin forma = bebé, nunca K");
  assert.match(abilityDef("charge", "dino", 1).desc, /↓ o K/);
  const { dinoObjective } = await imp("systems/dino-chapter.js");
  const g = {
    roomDef: { id: "w1-dino", growthChapter: "dino" },
    world1: { sealed: false, stations: [{ done: false, x: 2480, y: 1134, dropHeight: 40, name: "Fósil I" }] },
    player: { evo: 0 },
  };
  const obj = dinoObjective(g);
  assert.match(obj.action, /↓/); assert.doesNotMatch(obj.action, /\bK\b/);
  g.player.evo = 1;
  assert.match(dinoObjective(g).action, /↓ o K/);
});

test("kit dino: K aérea forma>=1 ya no es peor que ↓ (vy 16) y sigue gateada", () => {
  const chapter = read("systems/dino-chapter.js");
  assert.match(chapter, /p\.vy = Math\.max\(16, p\.vy \|\| 0\)/);
  assert.match(read("systems/abilities.js"), /\(Number\(p\.evo\)\|\|0\)<POWER_LEVELS\[index\]/,
    "useAbility sigue cortando por POWER_LEVELS: K inalcanzable en forma 0");
  assert.match(read("systems/passives.js"), /p\.vy = 16/, "pisotón ↓ vy16 intacto");
});

test("kit dino: U crece 1,45x anclada a pies, hitbox intacta, HUD duración", async () => {
  const { titanScale, titanHud, DINO_TITAN } = await imp("characters/dino-revolution.js");
  assert.equal(DINO_TITAN.maxScale, 1.45);
  assert.equal(titanScale(0), 1, "sin U no crece");
  assert.equal(titanScale(260), 1, "arranca en 1");
  assert.ok(titanScale(248) >= 1.44, "meseta 1,45x tras 12 ticks: " + titanScale(248));
  assert.equal(titanScale(130), 1.45, "meseta");
  const decay = titanScale(15);
  assert.ok(decay > 1 && decay < 1.45, "decay últimos 30 ticks: " + decay);
  assert.ok(titanScale(259) < titanScale(254), "crecimiento monótono");
  assert.equal(Math.round(64 * titanScale(130)), 93, "bebé 64->93px");
  assert.equal(Math.round(140 * titanScale(130)), 203, "forma 4 140->203px");
  assert.deepEqual(
    (({ active, pct, seconds }) => ({ active, pct, seconds }))(titanHud(130)),
    { active: true, pct: 50, seconds: 2.2 });
  const draw = read("characters/draw.js");
  assert.match(draw, /titanScale\(p\._specialTitanT/, "draw consume _specialTitanT");
  assert.match(draw, /ctx\.translate\(footX, footY\)/, "ancla en pies preexistente");
  assert.doesNotMatch(draw, /p\.w\s*=|p\.h\s*=/, "hitbox jamás se reescribe al dibujar");
  const game = read("game.js");
  assert.match(game, /dino-echo-slot" data-dino-echo="1" role="status"/, "slot HUD permanente");
  assert.match(game, /function syncDinoHud\(\)/, "sync en sitio estilo Costura");
  assert.match(game, /dino-titan-fill/, "barra de duración U");
  assert.doesNotMatch(game, /abilityBarKey = game\.player\.id \+ ":" \+ evo \+ ":" \+ \(game\.player\.abilities \|\| \[\]\)\.join\(","\)\s*\+\s*":" \+ game\.player\.uPartner \+[^;]*(_dinoEcho|_specialTitanT)/,
    "la clave de render no lleva estado por tick: sin rebuild");
});

test("kit dino: Eco de Huella ↓→J→H con ventana, repetición y caducidad", async () => {
  const { nextDinoEcho, DINO_ECHO_WINDOW_MS } = await imp("characters/dino-revolution.js");
  let s = nextDinoEcho({}, "fall", 1000);
  assert.equal(s.count, 1); assert.equal(s.empowered, false);
  s = nextDinoEcho(s, "J", 2000); assert.equal(s.count, 2);
  s = nextDinoEcho(s, "H", 3000);
  assert.equal(s.empowered, true); assert.deepEqual(s.sequence, []);
  // orden libre entre las tres acciones del bebé
  let t = nextDinoEcho({}, "H", 0);
  t = nextDinoEcho(t, "fall", 100); t = nextDinoEcho(t, "J", 200);
  assert.equal(t.empowered, true);
  // repetir deshace una huella; acción ajena no cuenta; ventana caduca
  let r = nextDinoEcho({}, "J", 0); r = nextDinoEcho(r, "J", 100);
  assert.equal(r.count, 0);
  assert.equal(nextDinoEcho({}, "K", 0).count, 0, "K no es acción del bebé");
  let w = nextDinoEcho({}, "fall", 0);
  w = nextDinoEcho(w, "J", DINO_ECHO_WINDOW_MS + 1);
  assert.equal(w.count, 1); assert.deepEqual(w.sequence, ["J"]);
  // cableado real: J en bite, ↓ en passives, H en game; premio en el pisotón
  assert.match(read("systems/abilities.js"), /registerDinoEcho\(g,p,'J'\)/);
  assert.match(read("systems/passives.js"), /registerDinoEcho\(game, p, 'fall'\)/);
  assert.match(read("systems/passives.js"), /echoReady \? 1\.3 : 1/);
  assert.match(read("systems/passives.js"), /echoReady \? 1\.25 : 1/);
  assert.match(read("game.js"), /registerDinoEcho\(game,p,'H'\)/);
});
