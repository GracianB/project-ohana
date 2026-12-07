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

test("V804 offline install stays under 5.1 MB and keeps the boot graph", () => {
  assert.match(version, /^ohana-\d+$/);
  assert.ok(core.length > 300, "the core must contain the whole boot module graph");
  assert.ok(coreBytes < 5.1 * 1024 * 1024, "core is " + (coreBytes / 1048576).toFixed(3) + " MB");
  for (const required of ["./index.html", "./game.js?v=" + version, "./style.css?v=" + version, "./fonts.css?v=" + version, "./systems/title.js?v=" + version, "./systems/intro.js?v=" + version, "./characters/roster.js?v=" + version]) {
    assert.ok(core.includes(required), "missing from core: " + required);
  }
});

test("V803 every core asset is in the full manifest and has a verified revision", () => {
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

test("V803 install only downloads the core; the rest is cached on demand", () => {
  assert.match(sw, /const work=PRECACHE_CORE\.filter\(asset=>asset!=="\.\/"\)/);
  assert.doesNotMatch(sw, /const work=PRECACHE\.filter/);
});

test("V803 removed dead assets are neither shipped nor referenced", () => {
  const dead = [
    "assets/sprites/boss-queen.png",
    "assets/sprites/forms/kilo-4.png",
    "assets/sprites/forms/pizza-4.png",
    "assets/worlds/hub-plate.png",
    "systems/yomi-boss-v617.js",
    "systems/yomi-chapter-art-v617.js",
    "systems/yomi-encounters-v617.js",
    "systems/yomi-trail-v617.js",
    "systems/evo-cine/chispa-presentation.js",
    "characters/art/_template.js"
  ];
  const fullPaths = new Set(full.map(pathOf).filter(Boolean));
  for (const path of dead) {
    assert.equal(fs.existsSync(path), false, "dead file still exists: " + path);
    assert.equal(fullPaths.has(path), false, "dead file still precached: " + path);
    assert.equal(Object.hasOwn(revisions, path), false, "dead file still has a revision: " + path);
  }
});
