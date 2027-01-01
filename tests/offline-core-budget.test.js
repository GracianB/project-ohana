import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const sw = fs.readFileSync("sw.js", "utf8");
const sandbox = vm.createContext({
  self: { addEventListener() {} },
  caches: {},
  fetch() {},
  Response,
  Set,
  Promise,
  URL
});
vm.runInContext(sw + ";globalThis.__offline={full:PRECACHE,core:PRECACHE_CORE,revisions:PRECACHE_REVISIONS,version:VERSION};", sandbox);
const { full, core, revisions, version } = sandbox.__offline;
const pathOf = (asset) => asset.slice(2).split("?")[0];
const coreBytes = core.reduce((total, asset) => {
  const path = pathOf(asset);
  return total + (path ? fs.statSync(path).size : 0);
}, 0);

test("offline install stays under 5 MB and keeps the boot graph", () => {
  assert.match(version, /^ohana-\d+$/);
  assert.ok(core.length > 300, "the core must contain the whole boot module graph");
  assert.ok(coreBytes < 5 * 1024 * 1024, "core is " + (coreBytes / 1048576).toFixed(3) + " MB");
  for (const required of ["./index.html", "./game.js?v=" + version, "./style.css?v=" + version, "./fonts.css?v=" + version, "./systems/title.js?v=" + version, "./systems/intro.js?v=" + version, "./characters/roster.js?v=" + version, "./characters/michi-horn.js?v=" + version]) {
    assert.ok(core.includes(required), "missing from core: " + required);
  }
});

test("every core asset is in the full manifest and has a verified revision", () => {
  const fullPaths = new Set(full.map(pathOf).filter(Boolean));
  for (const asset of core) {
    const path = pathOf(asset);
    if (!path) continue;
    assert.ok(fullPaths.has(path), "core asset outside the full manifest: " + path);
    assert.match(revisions[path] || "", /^[0-9a-f]{40}$/, "core asset without revision: " + path);
    assert.equal(fs.existsSync(path), true, "core asset missing on disk: " + path);
  }
  assert.ok(full.length > core.length, "lazy assets must stay in the full manifest");
});

test("install only downloads the core; the rest is cached on demand", () => {
  assert.match(sw, /const work=PRECACHE_CORE\.filter\(asset=>asset!=="\.\/"\)/);
  assert.doesNotMatch(sw, /const work=PRECACHE\.filter/);
});

test("dead and lazy modules are not in the offline core", () => {
  const corePaths = new Set(core.map(pathOf).filter(Boolean));
  for (const path of [
    "systems/yomi-boss-v617.js",
    "systems/yomi-chapter-art-v617.js",
    "systems/yomi-encounters-v617.js",
    "systems/yomi-trail-v617.js",
    "systems/evo-cine/chispa-presentation.js",
    "characters/art/_template.js",
    "characters/art/redraw.js",
    "characters/art/studio.js",
    // ohana-834: módulos lazy de la oleada S de Nácar, fuera del núcleo.
    "characters/nacar-revolution.js",
    "worlds/nacar-seabed.js",
    // ohana-835: Vigilia y arte de capítulo Yomi, fuera del núcleo.
    "characters/yomi-revolution.js",
    "systems/yomi-chapter-art-v616.js",
    // ohana-836: arte de capítulo Michi fuera; el cuerno sí es núcleo.
    "worlds/michi-adventure-art.js",
    // ohana-837: Sobrecarga/marca/voz y arte de capítulo Chispín, fuera del núcleo.
    "characters/chispin-revolution.js",
    "engine/chispa-mark-overlay.js",
    "systems/chispin-voice.js",
    "systems/chispin-chapter-art-v608.js",
    // ohana-838: arte de capítulo Dragón fuera del núcleo, compensa S1+S2+S3.
    "systems/dragon-chapter-art-v611.js",
    // ohana-839: módulo Eco/coloso de Dino fuera del núcleo, precache completo.
    "characters/dino-revolution.js",
    // ohana-840: Punto de sal de Frita y arte de su capítulo fuera del núcleo
    // (margen inicial 9.371 B), precache completo en ambos.
    "characters/frita-revolution.js",
    "systems/frita-chapter-art-v614.js",
    // ohana-841: Horno de Pizza y arte de su capítulo fuera del núcleo
    // (margen inicial 11.659 B), precache completo en ambos.
    "characters/pizza-oven.js",
    "systems/pizza-chapter-art-v615.js",
    // ohana-842: audio/Compás/galope de Cuerno y arte de su capítulo fuera
    // del núcleo (margen inicial 6.716 B), precache completo en los cuatro.
    "engine/cuerno-audio.js",
    "systems/cuerno-compas.js",
    "characters/cuerno-gallop.js",
    "systems/cuerno-chapter-art-v610.js",
    // ohana-843: Costura v2 de Stitcho y arte de su capítulo fuera del
    // núcleo (margen inicial 4.680 B), precache completo en ambos.
    "systems/stitcho-costura.js",
    "systems/stitcho-chapter-art-v607.js"
  ]) {
    assert.equal(corePaths.has(path), false, "dead module in core: " + path);
  }
});
