// Tests guardianes del cuerpo de IA (parche por-heroe/ia).
// Corren igual en el parche (patch/tests -> patch/characters) y copiados al
// repo (tests/ -> characters/): rutas relativas a este archivo.
// Sin navegador: ctx grabador + geometría pura. La bbox alfa y la silueta
// IoU reales se verifican con hoja de contacto Chromium al integrar.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import {
  IA_AMBER, IA_FAMILY_STARS, IA_FORMS, IA_GEOMETRY, iaBodyBBox, iaFormIdentity,
  iaGlitch, iaHandTargets, iaMood, iaPoseBoost, iaSignature, iaSignatureAt32,
} from "../characters/ia-revolution.js";
import iaArt, { drawIA, iaCacheKey } from "../characters/art/ia.js";

const here = (rel) => fileURLToPath(new URL(rel, import.meta.url));
const artSource = readFileSync(here("../characters/art/ia.js"), "utf8");
const pureSource = readFileSync(here("../characters/ia-revolution.js"), "utf8");

const POSES = [
  { state: "idle", t: 40 }, { state: "run", t: 40, phase: 2 },
  { state: "jump", t: 40 }, { state: "fall", t: 40 }, { state: "glide", t: 40 },
  { state: "wall", t: 40 }, { state: "attack", t: 40, atk: 0.6 },
  { state: "cast", t: 40, cast: 0.6, castSlot: 0 },
  { state: "cast", t: 40, cast: 0.6, castSlot: 1 },
  { state: "cast", t: 40, cast: 0.6, castSlot: 2 },
  { state: "cast", t: 40, cast: 0.6, castSlot: 3 },
  { state: "hurt", t: 40, hurt: 0.8 }, { state: "rest", t: 40 },
  { state: "victory", t: 40 }, { state: "dead", t: 40 },
];

/** Ctx grabador: registra operaciones y estilo vigente, sin canvas real. */
function recorder() {
  const ops = [];
  const stack = [];
  const ctx = {
    fillStyle: "", strokeStyle: "", lineWidth: 1, globalAlpha: 1,
    lineCap: "", lineJoin: "",
    save() { stack.push([ctx.fillStyle, ctx.strokeStyle, ctx.lineWidth, ctx.globalAlpha]); ops.push(["save"]); },
    restore() {
      const s = stack.pop();
      if (s) [ctx.fillStyle, ctx.strokeStyle, ctx.lineWidth, ctx.globalAlpha] = s;
      ops.push(["restore"]);
    },
  };
  for (const name of ["translate", "rotate", "scale", "beginPath", "moveTo", "lineTo", "closePath", "arc"]) {
    ctx[name] = (...args) => ops.push([name, ...args]);
  }
  for (const name of ["fill", "stroke", "fillRect"]) {
    ctx[name] = (...args) => ops.push([name, ...args, ctx.fillStyle, ctx.strokeStyle, ctx.lineWidth, ctx.globalAlpha]);
  }
  return { ctx, ops };
}
const drawOps = (pose) => { const r = recorder(); drawIA(r.ctx, pose, {}); return r.ops; };

test("formas Bit→Escucha→Memoria→Pregunta→Doceava Luz con identidad propia", () => {
  assert.deepEqual(IA_FORMS.map((f) => f.name),
    ["Bit", "Escucha", "Memoria", "Pregunta", "Doceava Luz"]);
  for (const f of IA_FORMS) {
    assert.ok(f.epithet && f.identity && f.evoLine && f.accent, f.name);
    assert.match(f.signature, /anillo C/);
    assert.equal(f.palette.amber, IA_AMBER, "ámbar único y constante");
  }
  assert.equal(iaFormIdentity(99).name, "Doceava Luz");
  assert.equal(iaFormIdentity(-3).name, "Bit");
  assert.equal(iaFormIdentity(NaN).name, "Bit");
  assert.equal(IA_FAMILY_STARS.length, 10);
  assert.equal(new Set(IA_FAMILY_STARS).size, 10);
});

test("no-clon: el arte de IA no importa ni reexporta el cuerpo histórico ajeno", async () => {
  for (const [label, src] of [["art/ia.js", artSource], ["ia-revolution.js", pureSource]]) {
    assert.doesNotMatch(src, /from\s+["']\.\/yomi/, label);
    assert.doesNotMatch(src, /drawArtificialIntelligence/, label);
    assert.doesNotMatch(src, /yomiCacheKey|yomiKnowledge|yomiWelcome/, label);
  }
  assert.equal(iaArt.id, "ia");
  assert.equal(typeof iaArt.draw, "function");
  assert.equal(typeof iaArt.cacheKey, "function");
  // En el repo (si el módulo vecino existe): referencias distintas de verdad.
  const neighbour = here("../characters/art/yomi.js");
  if (existsSync(neighbour)) {
    const other = (await import(neighbour)).default;
    assert.notEqual(iaArt.draw, other.draw);
    assert.notEqual(iaArt.cacheKey, other.cacheKey);
  }
  // Silueta rombo vertical, no campana ni bola: ancho/alto acotado.
  for (const g of IA_GEOMETRY) assert.ok(g.width / g.anatomyHeight < 0.65, `${g.width}/${g.anatomyHeight}`);
});

test("firma en 5 formas × todas las poses: C abierta al frente + píxel ámbar en la abertura", () => {
  for (let form = 0; form < 5; form++) {
    for (const pose of POSES) {
      const sig = iaSignature(form, { ...pose, form });
      assert.ok(sig.gapHalf >= 0.38, `gap ${form} ${pose.state}`);
      assert.ok(sig.gapCenter >= 0.25 && sig.gapCenter <= 1.05, `frente-abajo ${form} ${pose.state}`);
      assert.ok(sig.thickness >= 3.2, "trazo masa, no línea fina");
      assert.equal(sig.orphan.color, IA_AMBER);
      assert.ok(sig.orphan.alpha >= 0.4, `alfa ${form} ${pose.state}`);
      // El píxel vive EN la abertura: su ángulo elíptico ≈ gapCenter.
      const ang = Math.atan2((sig.orphan.y - sig.cy) / sig.ry, (sig.orphan.x - sig.cx) / sig.r);
      assert.ok(Math.abs(ang - sig.gapCenter) < 1e-9, `huérfano en abertura ${form} ${pose.state}`);
      // Y el arte lo pinta de verdad: fillRect ámbar del tamaño del píxel.
      const ops = drawOps({ ...pose, form });
      const amber = ops.filter((op) => op[0] === "fillRect" && op[5] === IA_AMBER);
      assert.ok(amber.some((op) => Math.abs(op[3] - sig.orphan.size) < 1e-9),
        `píxel pintado ${form} ${pose.state}`);
    }
  }
});

test("firma legible a 32 px (lógica): píxel >=2 px, anillo >=0.9 px, en todo", () => {
  for (let form = 0; form < 5; form++) {
    for (const pose of POSES) {
      const s = iaSignatureAt32(form, { ...pose, form }, 32);
      assert.ok(s.orphanPx >= 2, `huérfano ${form} ${pose.state}: ${s.orphanPx}`);
      assert.ok(s.ringPx >= 0.9, `anillo ${form} ${pose.state}: ${s.ringPx}`);
      assert.equal(s.legible, true, `${form} ${pose.state}`);
    }
    // También con reduceMotion (selector tranquilo).
    assert.equal(iaSignatureAt32(form, { state: "idle", form, reduceMotion: true }).legible, true);
  }
});

test("determinismo: doble dibujo idéntico, sin aleatorios ni gradientes ni sombra", () => {
  for (let form = 0; form < 5; form++) {
    for (const pose of POSES) {
      assert.deepEqual(drawOps({ ...pose, form }), drawOps({ ...pose, form }));
    }
  }
  for (const src of [artSource, pureSource]) {
    assert.doesNotMatch(src, /Math\.random/);
    assert.doesNotMatch(src, /create(Linear|Radial|Conic)Gradient/);
    assert.doesNotMatch(src, /shadowBlur/);
    assert.doesNotMatch(src, /fillText|strokeText/);
  }
});

test("bbox envolvente: idle dentro de lo declarado (±6% alto), poses finitas", () => {
  for (let form = 0; form < 5; form++) {
    const bb = iaBodyBBox(form, { state: "idle", t: 0, form });
    assert.ok(Math.abs(bb.height - bb.declaredHeight) / bb.declaredHeight <= 0.06,
      `alto F${form}: ${bb.height} vs ${bb.declaredHeight}`);
    assert.ok(bb.width <= bb.declaredWidth * 1.1, `ancho F${form}: ${bb.width}`);
    assert.ok(bb.width >= bb.declaredWidth * 0.75, `ancho no colapsa F${form}`);
    assert.ok(bb.minY >= bb.declaredTop - 5, `top F${form}: ${bb.minY}`);
    assert.ok(bb.maxY <= 4, `suelo F${form}: ${bb.maxY}`);
    for (const pose of POSES) {
      const b = iaBodyBBox(form, { ...pose, form });
      for (const v of [b.minX, b.minY, b.maxX, b.maxY, b.width, b.height]) {
        assert.ok(Number.isFinite(v), `finito F${form} ${pose.state}`);
      }
      assert.ok(b.width <= bb.declaredWidth * 1.9, `sin explosión F${form} ${pose.state}`);
    }
  }
});

test("glitch acotado: solo hurt, <=2.5 u, semilla cada >=3 frames, ojos/firma quietos", () => {
  for (const pose of POSES.filter((p) => p.state !== "hurt")) {
    assert.deepEqual(
      (({ dx, dy, sliceAlpha }) => [dx, dy, sliceAlpha])(iaGlitch(pose)), [0, 0, 0], pose.state);
  }
  let lastSeed = -1, seedChanges = 0;
  for (let t = 0; t <= 180; t++) {
    const g = iaGlitch({ state: "hurt", hurt: 1, t });
    assert.ok(Math.hypot(g.dx, g.dy) <= 2.5 + 1e-9, `amp t=${t}`);
    assert.ok(g.sliceAlpha <= 0.45);
    assert.equal(g.eyeDx, 0); assert.equal(g.signatureDx, 0);
    if (g.seed !== lastSeed) { seedChanges++; lastSeed = g.seed; }
  }
  assert.ok(seedChanges <= 61, "como mucho un cambio de semilla cada 3 frames");
  // reduceMotion: fijo, pequeño, sin rebanadas, constante en t.
  const a = iaGlitch({ state: "hurt", hurt: 1, t: 0, reduceMotion: true });
  const b = iaGlitch({ state: "hurt", hurt: 1, t: 999, reduceMotion: true });
  assert.deepEqual(a, b);
  assert.ok(Math.abs(a.dx) <= 0.8 && a.sliceAlpha === 0);
  assert.equal(iaPoseBoost({ state: "hurt", hurt: 1, reduceMotion: true }).glitchAmount, 0);
});

test("pose boost: anticipación/extensión, rest, celebración, reduceMotion neutro, basura segura", () => {
  const anti = iaPoseBoost({ state: "attack", atk: 0.17 });
  const ext = iaPoseBoost({ state: "attack", atk: 0.6 });
  assert.ok(anti.lean < 0 && ext.lean > 0, "anticipa y golpea");
  assert.ok(iaHandTargets({ state: "attack", atk: 0.6 }, 1).front[0]
    > iaHandTargets({ state: "idle" }, 1).front[0] + 10, "mano-tetra pincha");
  const rest = iaPoseBoost({ state: "rest", t: 10 });
  assert.equal(rest.rest, 1);
  assert.ok(rest.shardSpread <= 0.3 && rest.cursorAlpha === 0);
  assert.equal(iaPoseBoost({ state: "victory", t: 10 }).celebrate, 1);
  const calm = iaPoseBoost({ state: "attack", atk: 0.6, t: 99, reduceMotion: true });
  assert.deepEqual([calm.hover, calm.lean, calm.squashX, calm.squashY, calm.ringSpin], [0, 0, 1, 1, 0]);
  assert.equal(iaPoseBoost({ state: "rest", reduceMotion: true }).rest, 1, "bandera semántica se conserva");
  for (const junk of [{}, { form: 99 }, { form: -3 }, { t: NaN, hurt: NaN, state: "hurt" },
    { state: "cast", cast: NaN, castSlot: 99 }, null, undefined]) {
    const boost = iaPoseBoost(junk || {});
    for (const v of Object.values(boost)) assert.ok(Number.isFinite(v), JSON.stringify(junk));
    assert.ok(drawOps(junk || {}).length > 20, "dibuja con pose basura");
  }
});

test("moods: >=8 distintos, dead=off, hurt=glitch, U=heart, rest=sleep", () => {
  const moods = new Set(POSES.map((p) => iaMood(p)));
  assert.ok(moods.size >= 8, [...moods].join(","));
  assert.equal(iaMood({ state: "dead" }), "off");
  assert.equal(iaMood({ state: "hurt", hurt: 0.5 }), "glitch");
  assert.equal(iaMood({ state: "cast", castSlot: 3 }), "heart");
  assert.equal(iaMood({ state: "rest" }), "sleep");
});

test("caché: cambia con bucket y conocimiento; constante con reduceMotion", () => {
  assert.notEqual(iaCacheKey({ t: 0 }), iaCacheKey({ t: 10 }));
  assert.notEqual(iaCacheKey({ t: 0, iaKnowledge: 0 }), iaCacheKey({ t: 0, iaKnowledge: 5 }));
  assert.equal(
    iaCacheKey({ t: 0, reduceMotion: true }),
    iaCacheKey({ t: 10000, reduceMotion: true }));
  assert.match(iaCacheKey({ t: 0 }), /^ia2:/);
});

test("contraste: ojos (glow) sobre ventana y ámbar sobre ventana, >=4.5:1", () => {
  const lum = (hex) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const f of IA_FORMS) {
    assert.ok(ratio(f.palette.glow, f.palette.window) >= 4.5, f.name);
    assert.ok(ratio(IA_AMBER, f.palette.window) >= 4.5, f.name);
  }
});
