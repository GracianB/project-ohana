import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

// ohana-823: el redraw simplificado de ohana-807 sustituyó el arte
// detallado por personaje y los 12 se veían pequeños, oscuros y
// deformados. El registro debe servir el arte original de cada héroe
// (listón Kilo, el de las escenas de historia), nunca el redraw.
test("art registry serves detailed per-hero art, not the simplified redraw", () => {
  const src = fs.readFileSync("characters/art/index.js", "utf8");
  assert.doesNotMatch(src, /from "\.\/redraw\.js"/);
  for (const id of ["kilo", "stitcho", "chispin", "cat", "dragon", "dino",
    "frita", "pizza", "yomi", "ia", "nacar"]) {
    assert.match(src, new RegExp(`from "\\./${id}\\.js"`), id);
  }
  assert.match(src, /from "\.\/cuerno-v373\.js"/);
  const draw = fs.readFileSync("characters/draw.js", "utf8");
  assert.doesNotMatch(draw, /redrawScale/);
});
