import test from "node:test";
import assert from "node:assert/strict";
import { ROSTER } from "../characters/roster.js";
import { MELEE, meleeKit, markAt } from "../characters/signature.js";
import { meleeHitbox, spawnMeleeShots, chainMeleeTarget } from "../systems/hero-melee.js";

test("cada héroe tiene un kit H distinto: forma, cadencia, combo y proyectil", () => {
  assert.equal(ROSTER.length, 12);
  const shapes = new Set();
  const slashes = new Set();
  const signatures = new Set();
  for (const hero of ROSTER) {
    const kit = meleeKit(hero.id, 0);
    assert.ok(MELEE[hero.id], hero.id);
    assert.ok(kit.frames >= 6 && kit.frames <= 22, hero.id);
    assert.ok(kit.hits >= 1, hero.id);
    shapes.add(kit.shape);
    slashes.add(kit.slash);
    signatures.add([kit.shape, kit.slash, kit.frames, kit.hits, kit.projectile, kit.chain].join("|"));
    const grown = meleeKit(hero.id, 4);
    assert.ok(grown.reach > kit.reach, hero.id + " reach grows");
    assert.ok(grown.hits >= kit.hits, hero.id + " combo grows");
    assert.ok(grown.frames <= kit.frames, hero.id + " recovery shortens");
    if (hero.id === "kilo") assert.equal(grown.firesShot, false, "Kilo J remains the note attack");
    else assert.equal(grown.firesShot, true, hero.id + " final form fires a melee shot");
  }
  assert.equal(signatures.size, 12, "no two heroes share the same H signature");
  assert.ok(shapes.size >= 10);
  assert.ok(slashes.size >= 10);
});

test("las hitboxes de H no son el mismo rectángulo para todos", () => {
  const boxes = ROSTER.map((hero) => {
    const p = { id: hero.id, evo: 0, x: 100, y: 200, w: hero.forms[0].w, h: hero.forms[0].h, facing: 1, grounded: true };
    return meleeHitbox(p);
  });
  const keys = new Set(boxes.map((b) => [Math.round(b.w), Math.round(b.h), Math.round(b.y)].join(",")));
  assert.ok(keys.size >= 8, "hitboxes should diverge across the roster");
  const dino = meleeHitbox({ id: "dino", evo: 0, x: 0, y: 0, w: 24, h: 26, facing: 1, grounded: true });
  const frita = meleeHitbox({ id: "frita", evo: 0, x: 0, y: 0, w: 18, h: 28, facing: 1, grounded: true });
  const cuerno = meleeHitbox({ id: "cuerno", evo: 0, x: 0, y: 0, w: 22, h: 26, facing: 1, grounded: true });
  assert.ok(frita.y > dino.y, "Frita cuts low");
  assert.ok(cuerno.h < dino.h, "Cuerno thrusts in a thin lane");
});

test("la evolución abre proyectil de H y Chispín/IA encadenan", () => {
  const shots = [];
  const game = { projectiles: shots };
  const baby = { id: "dragon", evo: 0, x: 40, y: 80, w: 20, h: 22, facing: 1, color: "#e8452f" };
  // ohana-838: el bebé ya escupe su chispa humo dmg6 (detalle en dragon-kit-h).
  assert.equal(spawnMeleeShots(game, baby, meleeKit("dragon", 0)), 1);
  assert.equal(game.projectiles[0].dmg, 6);
  game.projectiles.length = 0;
  const adult = { ...baby, evo: 2 };
  assert.ok(spawnMeleeShots(game, adult, meleeKit("dragon", 2)) >= 1);
  assert.equal(game.projectiles[0].owner, "player");
  assert.equal(game.projectiles[0].shape, "flame");

  const spark = { id: "chispin", evo: 1, x: 0, y: 0, w: 22, h: 22, facing: 1 };
  const near = { x: 40, y: 0, w: 20, h: 20, hp: 10 };
  const far = { x: 400, y: 0, w: 20, h: 20, hp: 10 };
  const chained = chainMeleeTarget({ enemies: [near, far] }, spark, meleeKit("chispin", 1), new Set());
  assert.equal(chained, near);
  assert.equal(chainMeleeTarget({ enemies: [near] }, { id: "dino", evo: 0, x: 0, y: 0, w: 24, h: 26 }, meleeKit("dino", 0), new Set()), null);
});

test("Cuerno conserva el kit M con aviso y el H nuevo solo añade el trazo", async () => {
  const { readFile } = await import("node:fs/promises");
  const game = await readFile(new URL("../game.js", import.meta.url), "utf8");
  assert.match(game, /castCuerno\("M", p, game, def\)/);
  assert.match(game, /meleeSlash\(p, kit, reach\)/);
  assert.equal(meleeKit("cuerno", 0).shape, "thrust");
  assert.equal(meleeKit("cuerno", 4).firesShot, true);
});

test("el contrato histórico de daño H se conserva para las regresiones", () => {
  assert.equal(markAt("kilo", 0).dmg, 14);
  assert.equal(markAt("frita", 0).dmg, 18);
  assert.equal(markAt("dino", 0).dmg, 68);
  assert.equal(markAt("kilo", 0).style, "arc");
  assert.notEqual(markAt("ia", 0).name, markAt("yomi", 0).name);
});
