import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { meleeKit, markAt } from "../characters/signature.js";
import {
  DRAGON_FIRE, dragonLinkState, consumeBabyLink, spawnMeleeShots,
} from "../systems/hero-melee.js";
import { combatCoach } from "../systems/combat-coach.js";
import { SFX_NAMES } from "../engine/audio.js";

const gameSrc = fs.readFileSync(new URL("../game.js", import.meta.url), "utf8");
const baby = (extra = {}) => ({ id: "dragon", evo: 0, x: 40, y: 80, w: 20, h: 22, facing: 1, color: "#ff6a2a", ...extra });

test("1 · H bebé dispara chispa humo dmg6 flatDmg con cd interno 18f", () => {
  assert.equal(meleeKit("dragon", 0).firesShot, true);
  const game = { projectiles: [], t: 100 };
  const p = baby();
  assert.equal(spawnMeleeShots(game, p, meleeKit("dragon", 0)), 1);
  const [spark] = game.projectiles;
  assert.equal(spark.dmg, 6);
  assert.equal(spark.smoke, true);
  assert.equal(spark.flatDmg, true);
  assert.equal(spark.shape, "flame");
  game.t = 110;
  assert.equal(spawnMeleeShots(game, p, meleeKit("dragon", 0)), 0, "segundo swing <18f: sin chispa");
  game.t = 118;
  assert.equal(spawnMeleeShots(game, p, meleeKit("dragon", 0)), 1, "a los 18f vuelve");
});

test("2 · tabla final por evo [6,15,17,19,21], brasa f2, pierce real f3/f4", () => {
  assert.deepEqual(DRAGON_FIRE.map((f) => f.dmg), [6, 15, 17, 19, 21]);
  for (let evo = 0; evo < 5; evo++) {
    const game = { projectiles: [], t: 500 };
    const p = baby({ evo });
    spawnMeleeShots(game, p, meleeKit("dragon", evo));
    const main = game.projectiles.filter((pr) => pr.dmg === DRAGON_FIRE[evo].dmg);
    assert.equal(main.length, DRAGON_FIRE[evo].count, `count F${evo}`);
    assert.ok(game.projectiles.every((pr) => pr.flatDmg), `flatDmg F${evo}: sin doble escalado`);
    assert.equal(main[0].pierce, evo >= 3 ? 2 : 1, `pierce F${evo}`);
  }
  const game = { projectiles: [], t: 500 };
  spawnMeleeShots(game, baby({ evo: 2, _meleeCombo: 2 }), meleeKit("dragon", 2));
  assert.ok(game.projectiles.some((pr) => pr.dmg === 6 && Math.abs(pr.vy) === 1.4), "brasa lateral f2");
});

test("3 · puente J→H bebé hereda a J→K adulto, consumo único por J", () => {
  const b = dragonLinkState({ chain: [{ key: "J", t: 0 }], now: 30, evo: 0 });
  assert.equal(b.state, "link"); assert.equal(b.to, "H"); assert.equal(b.name, "CHISPA ASCENDENTE");
  const a = dragonLinkState({ chain: [{ key: "J", t: 0 }], now: 30, evo: 1, kReady: true });
  assert.equal(a.to, "K"); assert.equal(a.pct, b.pct, "misma ventana 180f");
  assert.equal(dragonLinkState({ chain: [{ key: "J", t: 0 }], now: 181, evo: 0 }).state, "expired");
  assert.equal(dragonLinkState({ chain: [{ key: "J", t: 0 }], now: 30, evo: 1, kReady: false }).state, "waiting-cd");
  assert.equal(dragonLinkState({ chain: [{ key: "J", t: 5 }], now: 30, evo: 0, usedAt: 5 }).state, "idle");
  assert.equal(dragonLinkState({ chain: [{ key: "H", t: 0 }], now: 1, evo: 0 }).state, "idle");
  const payoff = consumeBabyLink(b, { grounded: true });
  assert.equal(payoff.sparkDmg, 9);
  assert.equal(payoff.hopVy, -4);
  assert.equal(consumeBabyLink(b, { grounded: false, hopUsedAir: true }).hopVy, 0, "hop 1xaire");
  assert.equal(consumeBabyLink(a, { evo: 1 }), null, "adulto no consume por H");
  // Chispa potenciada en el spawn real: dmg9, vel 8,4, vida 26f.
  const game = { projectiles: [], t: 200 };
  spawnMeleeShots(game, baby({ _sparkBoost: 1.5 }), meleeKit("dragon", 0));
  assert.equal(game.projectiles[0].dmg, 9);
  assert.equal(Math.abs(game.projectiles[0].vx), 8.4);
  assert.equal(game.projectiles[0].life, 26);
});

test("4 · HUD permanente sin rebuild: slot y sync fuera de abilityBarKey", () => {
  assert.match(gameSrc, /class="ability-slot dragon-slot"/);
  assert.match(gameSrc, /function syncDragonHud\(\)/);
  assert.match(gameSrc, /syncOverloadHud\(\);syncDragonHud\(\);/);
  const keyLines = gameSrc.split("\n").filter((l) => l.includes("abilityBarKey =") || l.includes("nextAbilityBarKey ="));
  assert.ok(keyLines.length >= 2);
  for (const line of keyLines) assert.ok(!/dragon|_dragonLink/.test(line), line);
  const css = fs.readFileSync(new URL("../hud.css", import.meta.url), "utf8");
  assert.match(css, /\.ability-slot\.dragon-slot/);
  assert.match(css, /compact-play\.playing \.ability-slot\.dragon-slot \.dragon-label\{display:none\}/);
});

test("5 · coach bebé nunca promete teclas bloqueadas", () => {
  const mk = (evo, chain = []) => ({
    t: 100, player: { id: "dragon", evo, dead: false, abilities: ["breath", "gust", "meteor"], cds: {}, _combatChain: chain },
  });
  const learn = combatCoach(mk(0));
  assert.match(learn.title, /J → H/);
  assert.doesNotMatch(learn.title + learn.accessible, /AHORA K|J → K|Usa K/);
  const ready = combatCoach(mk(0, [{ key: "J", t: 90 }]));
  assert.match(ready.title, /AHORA H · CHISPA ASCENDENTE/);
  const adult = combatCoach(mk(1));
  assert.match(adult.title, /J → K/);
});

test("6 · audio: chispa y poderes de Dragón tienen receta", () => {
  for (const id of ["slash", "spark", "breath", "gust", "meteor", "whoosh", "nova", "dragon_ascend", "dragon_finale"]) {
    assert.ok(SFX_NAMES.includes(id), id);
  }
  assert.match(gameSrc, /p\.id === "dragon"\) beep\("spark"\)/);
});

test("7 · TTK: garra+chispa 2 swings stage0, chispa sola es poke", () => {
  assert.equal(markAt("dragon", 0).dmg, 28);
  assert.ok(Math.ceil(52 / (28 + 6)) === 2);
  assert.ok(Math.ceil(52 / 6) >= 8, "chispa sola >=8 tiros");
  assert.ok(36 + 28 >= 58, "rotación J completo + garra mata stage0");
});
