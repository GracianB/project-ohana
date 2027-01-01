// ohana-841 · Queso visible (Pizza oleada S): contrato puro, LOD y huella
// de caché temp+LOD+reloj. Sin temp el cuerpo se ve tibio (default 35).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PIZZA_CHEESE, BUBBLE_SITES, pizzaCheeseVisual } from "../characters/art/pizza.js";
import { poseFingerprint } from "../characters/draw.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("contrato: default tibio 35 sin pizzaTemp, entradas sucias seguras", () => {
  assert.equal(pizzaCheeseVisual({}).temp, 35);
  assert.equal(pizzaCheeseVisual({}).zone, "warm");
  assert.equal(pizzaCheeseVisual({ pizzaTemp: NaN }).temp, 35);
  assert.equal(pizzaCheeseVisual({ pizzaTemp: -50 }).temp, 0);
  assert.equal(pizzaCheeseVisual({ pizzaTemp: 500 }).temp, 100);
  assert.equal(pizzaCheeseVisual({ pizzaTemp: 100 }).zone, "burn");
});

test("continuidad 69→70 sin pop: valores interpolados, no por zonas", () => {
  const a = pizzaCheeseVisual({ pizzaTemp: 69 }), b = pizzaCheeseVisual({ pizzaTemp: 70 });
  for (const k of ["melt", "toast", "steam", "bubblePeriod", "stringWidth", "stringSag", "dripLenK"])
    assert.ok(Math.abs(a[k] - b[k]) < ({ bubblePeriod: 2, stringSag: 0.25, stringWidth: 0.1 }[k] ?? 0.05), k);
  assert.equal(a.zone, "warm"); assert.equal(b.zone, "hot");
});

test("frío rígido / al rojo fundido / vapor desde 55 / quemado ≥90", () => {
  const cold = pizzaCheeseVisual({ pizzaTemp: 10 });
  const hot = pizzaCheeseVisual({ pizzaTemp: 85 });
  assert.ok(cold.squashK < 0.6 && hot.squashK > 1.05);
  assert.ok(cold.stringWidth < hot.stringWidth);
  assert.ok(cold.bubblePeriod > hot.bubblePeriod);
  assert.equal(pizzaCheeseVisual({ pizzaTemp: 54 }).steam, 0);
  assert.ok(pizzaCheeseVisual({ pizzaTemp: 70 }).steam > 0);
  assert.equal(pizzaCheeseVisual({ pizzaTemp: 89 }).char, 0);
  assert.ok(pizzaCheeseVisual({ pizzaTemp: 100 }).char > 0.9);
  assert.equal(BUBBLE_SITES.length, PIZZA_CHEESE.bubbleCount);
});

test("LOD por altura visible: mini <40, mid <72, full resto", () => {
  assert.equal(pizzaCheeseVisual({ pizzaPx: 32 }).lod, "mini");
  assert.equal(pizzaCheeseVisual({ pizzaPx: 50 }).lod, "mid");
  assert.equal(pizzaCheeseVisual({ pizzaPx: 100 }).lod, "full");
  assert.equal(pizzaCheeseVisual({}).lod, "full");
  assert.equal(pizzaCheeseVisual({ reduceMotion: true }).frozen, true);
});

test("huella invalida por temp, LOD y reloj solo Pizza", () => {
  const base = { state: "idle", form: 1, t: 90, pizzaTemp: 35, pizzaPx: 100 };
  const fp = poseFingerprint(base);
  assert.notEqual(poseFingerprint({ ...base, pizzaTemp: 80 }), fp);
  assert.notEqual(poseFingerprint({ ...base, pizzaPx: 32 }), fp);
  assert.notEqual(poseFingerprint({ ...base, t: 93 }), fp); // reloj floor(t/3)
  assert.equal(poseFingerprint({ ...base, t: 91 }), fp); // misma cubeta
  const noPizza = { state: "idle", form: 1, t: 90 };
  assert.equal(poseFingerprint({ ...noPizza, t: 93 }), poseFingerprint(noPizza));
});

test("guardián arte: consumo en params/draw, sin Math.random nuevo", () => {
  const art = read("characters/art/pizza.js");
  assert.match(art, /P\.cheese = cheese/);
  assert.match(art, /cheeseSteam\(ctx, R, F, t, P\.cheese/);
  assert.match(art, /BUBBLE_SITES\.filter/);
  assert.doesNotMatch(art, /Math\.random/);
  const draw = read("characters/draw.js");
  assert.match(draw, /pose\.pizzaTemp = p\._pizzaTemp; pose\.pizzaPx = H/);
});
