// Guardián personaje Nácar · medusa viva (núcleo-perla, doble contorno,
// descanso/provocación ≤1,2 s, escala óptica ×1,15, gradientes cacheados).
// Destino en el repo: tests/nacar-personaje.test.js
import test from "node:test";
import assert from "node:assert/strict";
import {
  NACAR_FORMS_ID, NACAR_LINES, NACAR_HEIGHT_TARGET, NACAR_HEIGHT_CEILING,
  NACAR_FIRST_FLOURISH_FRAMES, NACAR_FLOURISH_GAP_FRAMES,
  NACAR_TAUNT_FRAMES, NACAR_REST_FRAMES,
  nacarLine, nacarFormIdentity, nacarFlourishKind, nacarPoseBoost, nacarMoment,
} from "../characters/nacar-revolution.js";
import nacarArt, { NACAR_FORMS, NACAR_NEON } from "../characters/art/nacar.js";
import { HERO_HEIGHT_TARGET, STANDARD_HERO_HEIGHT } from "../characters/visual-size.js";

// --- identidad y voz -------------------------------------------------------
test("cinco formas con epíteto, firma, silueta y línea de evolución", () => {
  assert.equal(NACAR_FORMS_ID.length, 5);
  for (const f of NACAR_FORMS_ID) {
    for (const k of ["name", "epithet", "identity", "evoLine", "signature", "silhouette"])
      assert.ok(f[k]?.length > 3, `${f.name}.${k}`);
    for (const k of ["ink", "body", "bodyLight", "core", "rim", "accent"])
      assert.match(f.palette[k], /^#[0-9A-F]{6}$/i, `${f.name}.palette.${k}`);
  }
  assert.equal(NACAR_FORMS_ID[4].crownPoints, 11, "corona de once puntas");
  assert.deepEqual(NACAR_FORMS_ID.map((f) => f.lanterns), [1, 3, 3, 4, 5]);
  assert.equal(nacarFormIdentity(99).name, "Reina Abisal", "clampa por arriba");
  assert.equal(nacarFormIdentity(-3).name, "Gota de Luna", "clampa por abajo");
});

test("líneas deterministas y todos los contextos de personaje cubiertos", () => {
  for (const ctx of ["selector", "idle", "rest", "taunt", "move", "hurt",
    "death", "victory", "boss", "collect", "cat", "kilo", "stitcho", "yomi",
    "camp", "portrait"]) {
    assert.ok(NACAR_LINES[ctx]?.length >= 1, ctx);
    assert.equal(nacarLine(ctx, 7), nacarLine(ctx, 7), `${ctx} determinista`);
    assert.ok(NACAR_LINES[ctx].includes(nacarLine(ctx, 7)));
  }
  assert.ok(NACAR_LINES.idle.includes(nacarLine("contexto-inventado", 0)));
  const m = nacarMoment("selector", 4, 0);
  assert.equal(m.pose, "taunt");
  assert.equal(m.epithet, "La undécima luz");
  assert.equal(nacarMoment("rest", 1).pose, "rest");
  assert.equal(nacarMoment("mareaAlta", 2).pose, "victory");
});

// --- paleta: contraste verificable (spec §2.2) -----------------------------
function luminance(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
test("contraste: cuerpo vs arena clara ≥3:1, rim vs agua oscura ≥4,5:1", () => {
  for (const f of NACAR_FORMS_ID) {
    assert.ok(contrast(f.palette.body, "#E8D9B0") >= 3,
      `${f.name} cuerpo/arena ${contrast(f.palette.body, "#E8D9B0").toFixed(2)}`);
    assert.ok(contrast(f.palette.ink, "#E8D9B0") >= 4.5, `${f.name} tinta/arena`);
    assert.ok(contrast(f.palette.rim, "#072947") >= 4.5,
      `${f.name} rim/agua ${contrast(f.palette.rim, "#072947").toFixed(2)}`);
    // El núcleo es lo más brillante del sprite, siempre.
    assert.ok(luminance(f.palette.core) > luminance(f.palette.bodyLight), f.name);
  }
});

// --- escala óptica (spec §2.5) ---------------------------------------------
test("escala óptica ×1,15 aplicada y bajo el techo estándar", () => {
  assert.deepEqual([...NACAR_HEIGHT_TARGET], [55, 74, 92, 110, 128]);
  assert.deepEqual([...HERO_HEIGHT_TARGET.nacar], [...NACAR_HEIGHT_TARGET],
    "visual-size.js y el módulo no se desincronizan");
  NACAR_HEIGHT_TARGET.forEach((h, i) => {
    assert.ok(h <= NACAR_HEIGHT_CEILING && h <= STANDARD_HERO_HEIGHT[i]);
    if (i) assert.ok(h > NACAR_HEIGHT_TARGET[i - 1], "curva creciente");
  });
});

// --- poses: descanso/provocación visibles a ≤1,2 s -------------------------
test("primer flourish a ≤1,2 s y alternancia provocación/descanso", () => {
  assert.ok(NACAR_FIRST_FLOURISH_FRAMES <= 72, "0,9 s a 60 fps");
  assert.ok(NACAR_FLOURISH_GAP_FRAMES >= 192 && NACAR_FLOURISH_GAP_FRAMES <= 270,
    "luego cada 3,2–4,5 s");
  assert.equal(NACAR_TAUNT_FRAMES, 66);
  assert.equal(NACAR_REST_FRAMES, 144);
  assert.equal(nacarFlourishKind(0), "taunt", "el primero es la provocación");
  assert.equal(nacarFlourishKind(1), "rest");
  assert.equal(nacarFlourishKind(2), "taunt");
});

test("pose descanso: gelatina, paraguas, núcleo al 60 %, brazos cruzados", () => {
  const b = nacarPoseBoost({ state: "idle", flourish: 0.5, flourishN: 1, t: 40 });
  assert.ok(b.rest > 0.9);
  assert.ok(b.squashY < 0.8 && b.squashX > 1.1, `squash ${b.squashX}/${b.squashY}`);
  assert.ok(b.bellOpen > 0.9);
  assert.ok(Math.abs(b.glow - 0.6) < 0.05);
  assert.ok(b.oralArms < -0.9);
  assert.equal(nacarPoseBoost({ state: "rest", t: 40 }).rest, 1);
});

test("pose provocación: se infla, guiña, gesto «ven» y destello de núcleo", () => {
  const b = nacarPoseBoost({ state: "idle", flourish: 0.5, flourishN: 0, t: 40 });
  assert.ok(b.taunt > 0.9 && b.wink > 0.9 && b.oralArms > 0.9);
  assert.ok(b.squashX > 1.1 && b.lean < 0);
  const flash = nacarPoseBoost({ state: "idle", flourish: 0.18, flourishN: 0, t: 12 });
  assert.ok(flash.corePulse > 0.5, "flash de ~120 ms al abrir el flourish");
});

test("idle late al contraer; daño apaga; victoria celebra; cast viaja la luz", () => {
  // t con sin(t·0,0654)=1 → contracción máxima → núcleo en su pico.
  const peak = nacarPoseBoost({ state: "idle", t: Math.PI / 2 / 0.0654 });
  const trough = nacarPoseBoost({ state: "idle", t: 3 * Math.PI / 2 / 0.0654 });
  assert.ok(peak.corePulse > 0.9 && trough.corePulse < 0.1);
  assert.ok(peak.squashX < trough.squashX, "campana estrecha al latir");
  const hurt = nacarPoseBoost({ state: "hurt", hurt: 1, t: 10 });
  assert.equal(hurt.glow, 0, "apagarse es su forma de sangrar");
  assert.equal(hurt.tentacleLag, -1, "tentáculos recogidos como un puño");
  const win = nacarPoseBoost({ state: "victory", t: 30 });
  assert.equal(win.celebrate, 1); assert.equal(win.oralArms, 2);
  const cast = nacarPoseBoost({ state: "cast", cast: 0.1, castSlot: 0, t: 5 });
  assert.ok(cast.corePulse > 0.7 && cast.channelWave === 0.1);
  const fall = nacarPoseBoost({ state: "fall", t: 20 });
  assert.equal(fall.bellOpen, 1, "falda-paracaídas");
});

test("reduceMotion y dead neutralizan el movimiento, no la lectura", () => {
  const calm = nacarPoseBoost({ state: "rest", t: 99, reduceMotion: true });
  assert.equal(calm.squashX, 1); assert.equal(calm.squashY, 1);
  assert.equal(calm.rest, 1, "sigue leyéndose descanso en quieto");
  assert.equal(calm.oralArms, -1);
  const dead = nacarPoseBoost({ state: "dead", t: 99 });
  assert.equal(dead.glow, 1); assert.equal(dead.celebrate, 0);
});

// --- arte: mock ctx espía ---------------------------------------------------
function mockCtx() {
  const ops = [];
  const grad = () => ({ addColorStop() {} });
  const c = {
    ops, gradients: 0, fillStyle: "", strokeStyle: "", lineWidth: 1,
    lineCap: "", lineJoin: "", globalAlpha: 1, font: "",
    save() {}, restore() {}, translate() {}, rotate() {}, scale() {}, clip() {},
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    quadraticCurveTo() {}, bezierCurveTo() {}, arc() {}, ellipse() {},
    fill() { ops.push(["fill", c.fillStyle]); },
    stroke() { ops.push(["stroke", c.strokeStyle, c.lineWidth]); },
    fillRect() {}, fillText(txt) { ops.push(["text", txt]); },
    createRadialGradient() { c.gradients++; return grad(); },
    createLinearGradient() { c.gradients++; return grad(); },
  };
  return c;
}

test("arte: las 5 formas dibujan en todas las poses sin explotar", () => {
  const poses = [
    { state: "idle", t: 30 }, { state: "idle", t: 90, flourish: 0.5, flourishN: 0 },
    { state: "idle", t: 130, flourish: 0.85, flourishN: 1 },
    { state: "rest", t: 120 }, { state: "taunt", t: 12 },
    { state: "run", t: 50, speed: 0.8, nacarStroke: 0.9 },
    { state: "fall", t: 50, vy: 0.7 }, { state: "hurt", t: 10, hurt: 1 },
    { state: "victory", t: 80 }, { state: "cast", t: 5, cast: 0.4, castSlot: 0 },
    { state: "cast", t: 5, cast: 0.4, castSlot: 2 },
    { state: "idle", t: 0, reduceMotion: true },
  ];
  for (let form = 0; form < 5; form++)
    for (const pose of poses) {
      const c = mockCtx();
      nacarArt.draw(c, { form, blink: 0, look: { x: 0.5 }, ...pose });
      assert.ok(c.ops.length > 25, `forma ${form} ${pose.state} pinta de verdad`);
    }
  assert.equal(nacarArt.id, "nacar");
  assert.equal(NACAR_FORMS.length, 5);
  assert.ok(NACAR_FORMS.every((d) => d.tendrils >= 4));
  assert.equal(NACAR_NEON.length, 5);
});

test("arte: doble contorno tinta 2,8 + rim 1,5 y núcleo opaco presente", () => {
  for (let form = 0; form < 5; form++) {
    const c = mockCtx();
    nacarArt.draw(c, { form, state: "idle", t: 30 });
    const pal = NACAR_FORMS_ID[form].palette;
    assert.ok(c.ops.some(([op, col, w]) => op === "stroke" && col === pal.ink && w === 2.8),
      `forma ${form}: contorno tinta exterior`);
    assert.ok(c.ops.some(([op, col, w]) => op === "stroke" && col === pal.rim && w === 1.5),
      `forma ${form}: rim interior`);
    assert.ok(c.ops.some(([op, col]) => op === "fill" && col === pal.core),
      `forma ${form}: núcleo-perla pintado`);
  }
});

test("arte: gradientes cacheados — el segundo frame no crea ninguno", () => {
  const c = mockCtx();
  nacarArt.draw(c, { form: 4, state: "victory", t: 80 });
  const first = c.gradients;
  assert.ok(first > 0 && first <= 8, `primer frame: ${first} gradientes`);
  nacarArt.draw(c, { form: 4, state: "victory", t: 82 });
  nacarArt.draw(c, { form: 4, state: "idle", t: 90, flourish: 0.5, flourishN: 1 });
  assert.equal(c.gradients, first, "régimen: 0 gradientes nuevos por frame");
});

test("arte: la burbuja-z del descanso llega a pintarse", () => {
  const c = mockCtx();
  nacarArt.draw(c, { form: 1, state: "rest", t: 130 }); // k=130/144>0,8
  assert.ok(c.ops.some(([op, txt]) => op === "text" && txt === "z"));
});
