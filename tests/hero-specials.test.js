import test from "node:test";
import assert from "node:assert/strict";
import { ROSTER } from "../characters/roster.js";
import { SPECIAL_KITS, specialKit } from "../characters/specials.js";
import { abilityDef, ABILITY_DEFS } from "../systems/ability-catalog.js";
import { useAbility, updateAbilityFx, clearAbilityFx } from "../systems/abilities.js";

test("cada héroe tiene un kit J/K/L con rol, VFX y mejora de evolución", () => {
  assert.equal(ROSTER.length, 12);
  const roles = new Set();
  const signatures = new Set();
  for (const hero of ROSTER) {
    const kit = specialKit(hero.id, 0);
    assert.ok(SPECIAL_KITS[hero.id], hero.id);
    assert.ok(kit.J.name && kit.K.name && kit.L.name, hero.id);
    assert.notEqual(kit.J.vfx, kit.K.vfx, hero.id + " J/K");
    assert.notEqual(kit.K.vfx, kit.L.vfx, hero.id + " K/L");
    roles.add(kit.role);
    signatures.add([kit.role, kit.J.vfx, kit.K.vfx, kit.L.vfx].join("|"));
    const grown = specialKit(hero.id, 4);
    assert.notEqual(grown.upgrade, kit.upgrade, hero.id + " evolution upgrade");
    assert.equal(grown.extraL, true);
  }
  assert.equal(signatures.size, 12, "no two heroes share the same J/K/L signature");
  assert.ok(roles.size >= 5, "roles should cover zoner, rushdown, grappler and support");
});

test("Yomi e IA ya no comparten el nombre ni el color de sus especiales", () => {
  assert.equal(ABILITY_DEFS.ofuda.name, "Ping curioso");
  assert.equal(abilityDef("ofuda", "ia").name, "Ping curioso");
  assert.equal(abilityDef("ofuda", "yomi").name, "Ofuda del farol");
  assert.equal(abilityDef("sleeve", "yomi").name, "Campanada guardiana");
  assert.equal(abilityDef("maw", "yomi").name, "Juicio del farol");
  assert.notEqual(abilityDef("sleeve", "yomi").color, abilityDef("sleeve", "ia").color);
});

function arena(id, abilities) {
  return {
    player: {
      id, abilities, x: 100, y: 260, w: 28, h: 34, facing: 1, evo: 2,
      health: 80, maxHealth: 120, cds: {}, cdDur: {}, dead: false, vx: 0, vy: 0, grounded: true,
    },
    enemies: [{ x: 175, y: 260, w: 34, h: 40, hp: 500, max: 500, kind: "cucaracho", dying: false, invuln: 0, vx: 0, vy: 0, stun: 0, flash: 0 }],
    projectiles: [], ghosts: [], platforms: [{ x: 0, y: 300, w: 900, h: 40 }],
    cam: { x: 0, y: 0 }, worldW: 1600, worldH: 900, t: 0, reduceMotion: true, shake: 0, flash: 0,
    nums: { add() {} }, fx: { emit() {} },
  };
}

test("Yomi J lanza ofudas de farol y Nácar K/L ya no clonan a Michi", () => {
  clearAbilityFx();
  const yomi = arena("yomi", ["ofuda", "sleeve", "maw"]);
  assert.equal(useAbility(yomi, 0), true);
  for (let i = 0; i < 35; i++) { yomi.t++; updateAbilityFx(yomi); }
  assert.ok(yomi.enemies[0].hp < 500, "la ofuda de Yomi daña");

  clearAbilityFx();
  const nacar = arena("nacar", ["bubble", "tideguard", "tidestars"]);
  nacar.player.health = 40;
  assert.equal(useAbility(nacar, 1), true);
  for (let i = 0; i < 8; i++) { nacar.t++; updateAbilityFx(nacar); }
  assert.ok(nacar.player.health > 40, "la marea cura");
  assert.ok(nacar.enemies[0].hp < 500, "la marea daña");

  clearAbilityFx();
  const stars = arena("nacar", ["bubble", "tideguard", "tidestars"]);
  assert.equal(useAbility(stars, 2), true);
  for (let i = 0; i < 40; i++) { stars.t++; updateAbilityFx(stars); }
  assert.ok(stars.enemies[0].hp < 500, "las estrellas de marea alcanzan");
  clearAbilityFx();
});

test("IA conserva el ping de datos y la marca de análisis", () => {
  clearAbilityFx();
  const g = arena("ia", ["ofuda", "sleeve", "maw"]);
  assert.equal(useAbility(g, 1), true);
  for (let i = 0; i < 12; i++) { g.t++; updateAbilityFx(g); }
  assert.ok(g.enemies[0].hp < 500);
  assert.ok(g.enemies[0]._yomiMarkUntil > g.t);
  clearAbilityFx();
});
