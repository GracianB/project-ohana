// Tests del kit Nácar «Las cinco perlas» — node --test nacar-revolution.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
  NACAR_FORMS, NACAR_LINES, nacarLine, nacarFormIdentity, nacarMoment,
  nacarPoseBoost, nacarFlourishAt, nacarKitNumbers, nextPearlField, pearlHud,
  nacarHudSlotHtml, planBubble, planCurrent, planStars, planSharedTide,
  planEleventhLight, contrastRatio,
  PEARL_MAX, PEARL_LIFE_MS, MAREA_ALTA_MIN, FIRST_FLOURISH_MS,
} from "../characters/nacar-revolution.js";

const anchorN = (n, t0 = 0) => {
  let s = {};
  for (let i = 0; i < n; i++) s = nextPearlField(s, { type: "anchor", x: i * 100, y: 0 }, t0 + i);
  return s;
};

test("cinco formas con identidad, paleta y línea de evolución; clamp 0-4", () => {
  assert.equal(NACAR_FORMS.length, 5);
  for (const f of NACAR_FORMS) {
    assert.ok(f.name && f.epithet && f.identity && f.evoLine && f.signature && f.accent);
    for (const k of ["ink", "body", "bodyLight", "core", "rim", "accent"]) {
      assert.match(f.palette[k], /^#[0-9A-Fa-f]{6}$/, `${f.name}.${k}`);
    }
  }
  assert.equal(nacarFormIdentity(4).name, "Reina Abisal");
  assert.equal(nacarFormIdentity(99).name, "Reina Abisal");
  assert.equal(nacarFormIdentity(-3).name, "Gota de Luna");
  assert.match(nacarFormIdentity(4).identity, /11 puntas/);
});

test("paleta: cuerpo vs arena ≥3:1 y rim vs agua oscura ≥4,5:1 (§2.2)", () => {
  for (const f of NACAR_FORMS) {
    assert.ok(contrastRatio(f.palette.body, "#E8D9B0") >= 3, `${f.name} cuerpo/arena`);
    assert.ok(contrastRatio(f.palette.rim, "#072947") >= 4.5, `${f.name} rim/agua`);
  }
});

test("líneas deterministas en todos los contextos de §5", () => {
  for (const ctx of ["selector", "idle", "rest", "taunt", "move", "synergyReady",
    "mareaAlta", "pearl", "hurt", "death", "victory", "boss", "collect",
    "cat", "kilo", "stitcho", "yomi", "camp", "portrait", "room", "turtle", "supreme"]) {
    assert.ok(NACAR_LINES[ctx].length >= 1, ctx);
    assert.equal(nacarLine(ctx, 7), nacarLine(ctx, 7));
  }
  assert.match(nacarLine("room", 0), /no supo copiarla/);
  assert.equal(nacarLine("contexto-inventado", 0), nacarLine("idle", 0));
});

test("momentos: pose, epíteto, acento y firma por evento/forma", () => {
  const m = nacarMoment("mareaAlta", 4, 0);
  assert.equal(m.pose, "victory"); assert.equal(m.epithet, "La undécima luz");
  assert.ok(m.line && m.accent && m.signature);
  assert.equal(nacarMoment("rest", 0).pose, "rest");
  assert.equal(nacarMoment("selector", 1).pose, "taunt");
  assert.equal(nacarMoment("boss", 2).pose, "taunt");
});

test("pose boost §7.3 y flourishes ≤1,2 s; reduceMotion/dead neutro", () => {
  assert.equal(nacarFlourishAt(FIRST_FLOURISH_MS - 1), null);
  assert.equal(nacarFlourishAt(900).kind, "taunt", "el primero es la provocación, como el rig");
  assert.ok(FIRST_FLOURISH_MS <= 1200);
  const rest = nacarPoseBoost({ state: "rest", t: 10 });
  assert.equal(rest.rest, 1); assert.ok(rest.squashY < 0.8 && rest.squashX > 1.1 && rest.bellOpen === 1);
  const taunt = nacarPoseBoost({ state: "taunt" });
  assert.equal(taunt.taunt, 1); assert.ok(taunt.squashX >= 1.15 && taunt.lean < 0);
  const hurt = nacarPoseBoost({ state: "hurt", hurt: 1 });
  assert.equal(hurt.glow, 0); assert.ok(hurt.tentacleLag < 0, "se recoge y se apaga");
  const fall = nacarPoseBoost({ state: "fall", t: 5 });
  assert.ok(fall.squashY < 1 && fall.squashX > 1 && fall.bellOpen === 1, "paracaídas");
  assert.equal(nacarPoseBoost({ state: "victory", t: 10 }).celebrate, 1);
  const swim = nacarPoseBoost({ state: "swim", stroke: 0.5 });
  assert.ok(swim.squashX < 1 && swim.tentacleLag > 0, "impulso estrecha, estela detrás");
  // reduceMotion/dead neutralizan el movimiento, no la lectura de estado.
  const calm = nacarPoseBoost({ state: "victory", reduceMotion: true });
  assert.deepEqual([calm.squashX, calm.squashY, calm.lean], [1, 1, 0]);
  assert.equal(calm.celebrate, 1, "victoria se sigue leyendo en quieto");
  const dead = nacarPoseBoost({ state: "dead" });
  assert.deepEqual([dead.squashX, dead.squashY, dead.lean, dead.rest, dead.taunt, dead.celebrate], [1, 1, 0, 0, 0, 0]);
});

test("campo de perlas: ancla hasta 5, desaloja la más vieja, no muta entrada", () => {
  const s0 = anchorN(5);
  assert.equal(s0.count, PEARL_MAX); assert.equal(s0.synergyReady, true);
  const frozen = JSON.stringify(s0.pearls);
  const s1 = nextPearlField(s0, { type: "anchor", x: 999, y: 0 }, 100);
  assert.equal(s1.count, 5); assert.ok(s1.evicted, "desaloja la más vieja");
  assert.equal(s1.pearls.at(-1).x, 999);
  assert.equal(JSON.stringify(s0.pearls), frozen, "entrada intacta");
  const dup = nextPearlField(s1, { type: "anchor", id: s1.pearls[0].id, x: 0, y: 0 }, 200);
  assert.equal(dup.count, 5, "id duplicado no doble-cuenta");
});

test("perlas expiran a los 7 s y el HUD avisa en los últimos 1,5 s", () => {
  const s = nextPearlField({}, { type: "anchor", x: 0, y: 0 }, 0);
  assert.equal(nextPearlField(s, { type: "expire" }, PEARL_LIFE_MS - 1).count, 1);
  const gone = nextPearlField(s, { type: "expire" }, PEARL_LIFE_MS);
  assert.equal(gone.count, 0); assert.equal(gone.expired, 1);
  assert.equal(pearlHud(s, PEARL_LIFE_MS - 1000).expiring, 1);
  assert.equal(pearlHud(s, 0).expiring, 0);
});

test("sinergia: línea al cruzar a 3; detonar 3+ = MAREA ALTA, 2 no", () => {
  let s = anchorN(2); assert.equal(s.line, null); assert.equal(s.synergyReady, false);
  s = nextPearlField(s, { type: "anchor", x: 300, y: 0 }, 10);
  assert.equal(s.synergyReady, true); assert.ok(s.line, "avisa al llegar a 3");
  const two = nextPearlField(s, { type: "detonate", ids: s.pearls.slice(0, 2).map((p) => p.id) }, 20);
  assert.equal(two.detonated, 2); assert.equal(two.mareaAlta, false);
  const three = nextPearlField(anchorN(3), { type: "detonate" }, 20);
  assert.equal(three.detonated, 3); assert.equal(three.mareaAlta, true); assert.ok(three.line);
  assert.equal(three.count, 0);
});

test("recoger: +2 PV y refund K solo 1 vez/2 s; recoger no detona", () => {
  const s = anchorN(3);
  const r1 = nextPearlField(s, { type: "collect", id: s.pearls[0].id }, 1000);
  assert.equal(r1.heal, 2); assert.equal(r1.cdRefundMs, 1000); assert.equal(r1.detonated, 0);
  const r2 = nextPearlField(r1, { type: "collect", id: r1.pearls[0].id }, 2000);
  assert.equal(r2.heal, 0, "gate de 2 s");
  const r3 = nextPearlField(r2, { type: "collect", id: r2.pearls[0].id }, 3000);
  assert.equal(r3.heal, 2, "tras el gate vuelve a premiar");
});

test("HUD permanente ●●○○○ MAREA espejo Costura + slot HTML", () => {
  assert.equal(pearlHud({}, 0).text, "○○○○○ MAREA");
  assert.equal(pearlHud(anchorN(2), 10).text, "●●○○○ MAREA");
  const hud = pearlHud(anchorN(3), 10);
  assert.equal(hud.ready, true); assert.match(hud.ariaLabel, /MAREA ALTA/);
  const html = nacarHudSlotHtml(1);
  assert.match(html, /marea-slot/); assert.match(html, /○○○○○/); assert.match(html, /J→K→L/);
});

test("J siembra: 1/1/2/2/3 perlas, ancla a los 46 frames, números §3", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((e) => planBubble(e).count), [1, 1, 2, 2, 3]);
  const j = planBubble(4, -1);
  assert.equal(j.cdMs, 700); assert.equal(j.dmg, 20); assert.equal(j.pierce, 1);
  assert.ok(j.projectiles.every((p) => p.anchorOnExpire && p.lifeFrames === 46 && p.vx < 0));
  assert.equal(planBubble(0).dmg, 12);
});

test("K corriente: arrastra solo perlas del cono y cura atada al recurso", () => {
  let s = {};
  s = nextPearlField(s, { type: "anchor", x: 100, y: 0 }, 0);   // en el cono →
  s = nextPearlField(s, { type: "anchor", x: -300, y: 0 }, 1);  // detrás
  s = nextPearlField(s, { type: "anchor", x: 100, y: 400 }, 2); // fuera del cono
  const plan = planCurrent(s, { x: 0, y: 0 }, 1, 0, 10);
  assert.equal(plan.draggedIds.length, 1);
  assert.equal(plan.field.pearls.find((p) => p.id === plan.draggedIds[0]).x, 100 + plan.dragPx);
  assert.ok(plan.heal >= plan.healBase && plan.heal <= plan.healMax);
  assert.equal(plan.cdMs, 3200); assert.equal(plan.wallStunFrames, 20);
  const left = planCurrent(s, { x: 0, y: 0 }, -1, 4, 10);
  assert.equal(left.draggedIds.length, 1, "mirando a la izquierda arrastra la de detrás");
});

test("L detona en cadena 120 ms/paso; 3+ = MAREA ALTA +50 % y cura", () => {
  const foes = [{ x: 500, y: 0, w: 20, h: 20, hp: 80 }];
  const plan = planStars(anchorN(3), foes, { x: 0, y: 0 }, 0, 100);
  assert.equal(plan.mode, "detonate"); assert.equal(plan.mareaAlta, true);
  assert.deepEqual(plan.chain.map((c) => c.delayMs), [0, 120, 240]);
  assert.equal(plan.chain[0].dmg, Math.round(14 * 1.5));
  assert.equal(plan.chain[0].heal, 4);
  assert.equal(plan.field.count, 0, "consume las perlas");
  // la cadena empieza por la perla más cercana a un enemigo (x=200)
  assert.equal(plan.chain[0].x, 200);
  const two = planStars(anchorN(2), foes, { x: 0, y: 0 }, 0, 100);
  assert.equal(two.mareaAlta, false); assert.equal(two.chain[0].dmg, 14); assert.equal(two.chain[0].heal, 0);
});

test("L sin perlas: fallback honesto a enemigos con daño reducido", () => {
  const foes = [{ x: 300, y: 0, w: 20, h: 20, hp: 50 }, { x: 100, y: 0, w: 20, h: 20, hp: 50 }];
  const plan = planStars({}, foes, { x: 0, y: 0 }, 2, 0);
  assert.equal(plan.mode, "fallback"); assert.equal(plan.stars.length, 5);
  assert.equal(plan.stars[0].dmg, 13); // 9+2·2 < 14+3·2 sembrando
  assert.equal(plan.stars[0].target.x, 100, "primero el más cercano");
  assert.equal(planStars({}, [], { x: 0, y: 0 }, 0, 0).stars[0].target, null);
});

test("U burbuja-perla: Michi toca en dorado, reúne y cura sin consumir L", () => {
  const plan = planSharedTide(anchorN(4), 100);
  assert.equal(plan.ally, "cat"); assert.equal(plan.bubblePearl, true);
  assert.equal(plan.healPerSec, 6); assert.equal(plan.durMs, 3000);
  assert.equal(plan.goldenTouch.length, 4);
  assert.deepEqual(plan.goldenTouch.map((g) => g.delayMs), [0, 350, 700, 1050]);
  assert.equal(plan.mareaAlta, true); assert.equal(plan.consumesL, false);
  assert.equal(plan.field.count, 0); assert.ok(plan.line);
});

test("P La undécima luz: escudo+cura aliada, daño+marca enemiga, menores extra", () => {
  const allies = [{ id: "kilo" }], foes = [{ x: 0, y: 0, w: 10, h: 10, hp: 90 }];
  const plan = planEleventhLight(anchorN(2), allies, foes, 4, 100);
  assert.equal(plan.name, "LA UNDÉCIMA LUZ"); assert.equal(plan.giantPearls, 5);
  assert.equal(plan.enemyPearls[0].dmg, 64); // 40+6·4
  assert.equal(plan.enemyPearls[0].markMs, 6000);
  assert.equal(plan.enemyPearls[0].markDmgTakenMult, 1.15);
  assert.equal(plan.allyPearls[0].shieldHits, 1); assert.equal(plan.allyPearls[0].healPct, 0.15);
  assert.equal(plan.minorPearls.length, 2); assert.equal(plan.field.count, 0);
  assert.equal(plan.darkenMs, 300);
  const coop = planEleventhLight({}, [], [], 0, 0, true);
  assert.equal(coop.darkenMs, 200); assert.equal(coop.darkenAlpha, 0.4, "coop no ciega al compañero");
  assert.equal(coop.allyPearls[0].target, "self-orbit", "en solitario orbitan a Nácar");
});

test("números balanceados: sembrar > no sembrar, cds y techos sanos", () => {
  for (let e = 0; e <= 4; e++) {
    const n = nacarKitNumbers(e);
    assert.ok(n.l.starToPearlDmg > n.l.starToEnemyDmg, `evo ${e}: detonar premia`);
    assert.equal(n.j.pearlDmg + 4 + e, n.l.starToPearlDmg, "estrella+perla coherente");
    assert.ok(n.k.healMax === 13 && n.u.cdMs === 18000 && n.p.cdMs === 7200);
    assert.ok(n.j.cdMs < n.k.cdMs && n.k.cdMs < n.l.cdMs, "ritmo siembro→junto→detono");
  }
  assert.equal(MAREA_ALTA_MIN, 3);
});

test("ohana-834 · hex forma 0 fijado y coop de P no ciega (guardianes §5)", () => {
  assert.equal(NACAR_FORMS[0].palette.body, "#A85E14");
  const coop = planEleventhLight({}, [], [], 4, 0, true);
  assert.ok(coop.darkenMs <= 200 && coop.darkenAlpha <= 0.4);
  const solo = planEleventhLight({}, [], [], 4, 0, false);
  assert.equal(solo.darkenMs, 300);
});
