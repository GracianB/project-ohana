import test from "node:test";
import assert from "node:assert/strict";
import { STITCHO_FORMS, STITCHO_LINES, stitchoLine, stitchoFormIdentity,
  stitchoPoseBoost, nextStitch, stitchoMoment, STITCH_WINDOW_MS }
  from "../characters/stitcho-revolution.js";

test("824: cinco formas con identidad, epíteto y línea de evolución", () => {
  assert.equal(STITCHO_FORMS.length, 5);
  for (const f of STITCHO_FORMS) {
    assert.ok(f.name && f.epithet && f.identity && f.evoLine && f.signature && f.accent);
  }
  assert.equal(stitchoFormIdentity(4).name, "Stitcho Nébula");
  assert.equal(stitchoFormIdentity(99).name, "Stitcho Nébula");
  assert.equal(stitchoFormIdentity(-3).name, "Mini Stitcho");
});

test("824: líneas contextuales deterministas y con voz propia", () => {
  for (const ctx of ["selector","idle","rest","run","hurt","victory","collect","boss","kilo","chispin","cat","camp","stitch"]) {
    assert.ok(STITCHO_LINES[ctx].length >= 2, ctx);
    assert.equal(stitchoLine(ctx, 7), stitchoLine(ctx, 7));
  }
  assert.match(stitchoLine("boss", 1), /626|familia/i);
});

test("824: pose boost anticipa, extiende, respira y celebra; reduceMotion neutraliza", () => {
  const anti = stitchoPoseBoost({ state: "attack", atk: 0.17 });
  const ext = stitchoPoseBoost({ state: "attack", atk: 0.6 });
  assert.ok(anti.squashY < 1 && anti.lean < 0, "anticipación encoge y retrocede");
  assert.ok(ext.squashX > 1 && ext.lean > 0 && ext.glow > 0, "extensión al golpe");
  assert.equal(stitchoPoseBoost({ state: "rest", t: 10 }).rest, 1);
  assert.equal(stitchoPoseBoost({ state: "idle", flourish: 0.5, flourishN: 1 }).rest, 1);
  assert.equal(stitchoPoseBoost({ state: "victory", t: 10 }).celebrate, 1);
  const calm = stitchoPoseBoost({ state: "attack", atk: 0.6, reduceMotion: true });
  assert.deepEqual([calm.squashX, calm.squashY, calm.lean], [1, 1, 0]);
  const land = stitchoPoseBoost({ state: "idle", land: 1 });
  assert.ok(land.squashY < 1 && land.squashX > 1);
});

test("824: Costura de caos potencia a la tercera habilidad distinta", () => {
  let s = nextStitch({}, 0, 1000); assert.equal(s.count, 1); assert.equal(s.empowered, false);
  s = nextStitch(s, 1, 2000); assert.equal(s.count, 2);
  s = nextStitch(s, 2, 3000); assert.equal(s.empowered, true); assert.ok(s.line);
  assert.deepEqual(s.sequence, []);
  // repetir deshace una puntada; caducar la ventana reinicia
  let r = nextStitch({}, 0, 0); r = nextStitch(r, 0, 100); assert.equal(r.count, 0);
  let w = nextStitch({}, 0, 0); w = nextStitch(w, 1, STITCH_WINDOW_MS + 1);
  assert.equal(w.count, 1); assert.deepEqual(w.sequence, [1]);
});

test("824: momentos con pose, acento y firma por forma", () => {
  const m = stitchoMoment("boss", 3, 0);
  assert.equal(m.pose, "attack"); assert.equal(m.epithet, "El laboratorio que ríe");
  assert.ok(m.line && m.accent && m.signature);
  assert.equal(stitchoMoment("rest", 0).pose, "rest");
});
