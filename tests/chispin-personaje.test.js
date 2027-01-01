import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { CHISPIN_LINES, chispinLine } from "../systems/chispin-voice.js";
import { drawChispaMarkOverlay } from "../engine/chispa-mark-overlay.js";

const read = (f) => fs.readFileSync(f, "utf8");

test("ohana-837 marca ⚡ overlay en todas las rutas, sin disco en drawEnemy", () => {
  const game = read("game.js"), enemies = read("engine/enemies.js");
  const loop = game.indexOf("for (const e of game.enemies)");
  const overlay = game.indexOf("drawChispaMarkOverlay(ctx,game.enemies");
  assert.ok(loop >= 0 && overlay > loop, "overlay tras el bucle de enemigos");
  assert.ok(!enemies.includes("_chispaMarkUntil"), "drawEnemy ya no dibuja la marca");
  // Badge funcional: enemigo marcado dibuja, caducado no.
  let arcs = 0;
  const ctx = new Proxy({}, { get: (o, k) => k === "arc" ? () => arcs++ : () => {}, set: () => true });
  const foe = { x: 100, y: 100, w: 30, h: 30, hp: 10, _chispaMarkUntil: 280, _chispaMarkStacks: 3, _chispaMarkMax: 180, _chispaMarkPulseAt: 95 };
  drawChispaMarkOverlay(ctx, [foe], { x: 0, y: 0 }, 100, { viewW: 800 });
  assert.ok(arcs >= 6, "disco+aro+aro3+pips");
  arcs = 0;
  drawChispaMarkOverlay(ctx, [foe], { x: 0, y: 0 }, 281, { viewW: 800 });
  assert.equal(arcs, 0, "marca caducada no se dibuja");
});

test("ohana-837 FX re-incluidos con guardas alphaScale, sin exclusión chispin", () => {
  const draw = read("characters/draw.js"), evo = read("characters/evolution.js");
  for (const banned of ['p.id!=="chispin")drawEvolutionCombatFX', 'p.id!=="chispin"&&p.id!=="yomi")drawCastFX',
    'p.id!=="chispin" && evo >= 1', 'p.id!=="chispin")drawFlavor', 'p.id!=="chispin"&&!ownAura)drawFlavor',
    'p.id!=="chispin"&&p.id!=="kilo"'])
    assert.ok(!draw.includes(banned), banned);
  for (const guard of ["pose.form>=4?0.3:0.45", 'p.id==="chispin"?0.7:1', "chispaRm?0.35:0.55",
    'evo>=4?"#ff5ad8"', 'p.id==="chispin"&&(evo>=4||chispaRm)', 'p.id==="chispin"?0.5:1'])
    assert.ok(draw.includes(guard), guard);
  assert.match(draw, /function drawFlavor\(ctx, id, H, t, evo, front, alphaScale=1\)/);
  assert.match(draw, /function drawCastFX\(ctx, H, color, pose, slot, abilityId, alphaScale=1\)/);
  assert.match(evo, /drawEvolutionSignatureFX\(ctx, p, H, pose, t, alphaScale=1\)/);
  assert.match(evo, /drawEvolutionCombatFX\(ctx, p, H, pose, t, alphaScale=1\)/);
});

test("ohana-837 paleta amarillo-rosa: cian fuera de las rutas Chispín", () => {
  const files = ["characters/roster.js", "systems/ability-catalog.js", "characters/specials.js",
    "characters/art/chispin.js", "characters/draw.js", "systems/abilities.js", "engine/enemies.js"];
  for (const f of files) {
    const src = read(f);
    for (const cyan of ["#5fd8ff", '"#9cf"', "#99ccff", "#d6f5ff", "160,255,245", "#9fd8ff", "#2a5fd0"])
      assert.ok(!src.includes(cyan), f + " " + cyan);
  }
  assert.match(read("characters/roster.js"), /Chispín Tormenta", color: "#ffe17b"/);
  assert.match(read("characters/roster.js"), /⚡ Sobrecarga: alterna J·K·L y detona/);
  assert.match(read("characters/draw.js"), /chispin: \{ kind: "bolt",  colors: \["#ffe17b", "#ff5ad8", "#fff3a0"\] \}/);
});

test("ohana-837 voz hiperactiva: 11 contextos ×3, cortas, campamento cableado", () => {
  const contexts = Object.keys(CHISPIN_LINES);
  assert.equal(contexts.length, 11);
  for (const ctx of contexts) {
    assert.equal(CHISPIN_LINES[ctx].length, 3, ctx);
    for (const line of CHISPIN_LINES[ctx]) assert.ok(line.length <= 60, line);
  }
  assert.equal(chispinLine("overload", 1), "¡PIKA-BUM!");
  assert.equal(chispinLine("no-existe", 0), CHISPIN_LINES.idle[0]);
  const camp = read("systems/family-camp-model.js");
  assert.match(camp, /lines:CHISPIN_LINES\.camp/);
  assert.ok(!camp.includes("Respira. Escucha."));
});

test("ohana-837 Sobrecarga HUD permanente y flash acotado", () => {
  const game = read("game.js"), abilities = read("systems/abilities.js"), hud = read("hud.css");
  assert.match(game, /overload-slot/);
  assert.match(game, /function syncOverloadHud\(\)/);
  assert.equal((game.match(/syncOverloadHud\(\)/g) || []).length, 3, "definición + render + updateHUD");
  assert.ok(!game.includes('abilityBarKey = game.player.id + ":" + evo + ":" + (game.player.abilities || []).join(",")\n + ":" + game.player.uPartner + overload'),
    "la Sobrecarga no entra en abilityBarKey");
  assert.match(hud, /\.ability-slot\.overload-slot\{min-width:132px\}/);
  assert.match(read("index.html"), /id="chispin-kit-help"/);
  assert.ok(!abilities.includes("marked?1.2:1"), "fuera el ×1,2 plano");
  assert.ok(!abilities.includes("_chispaMarkUntil=(Number(g.t)||0)+150"), "fuera la marca sin stacks");
  const flashes = [...abilities.matchAll(/registerOverload[\s\S]*?g\.flash=Math\.max\(g\.flash\|\|0,(\d+)\)/g)];
  assert.ok(flashes.length && Number(flashes[0][1]) <= 6, "flash Sobrecarga ≤6f");
  assert.match(abilities, /g\.flashColor="#fff3a0"/);
});
