import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { moduleGraph } from "../tools/module-graph.mjs";

test("index.html preloads the complete game.js module graph (no import waterfall)", () => {
  const html = fs.readFileSync("index.html", "utf8");
  const preloaded = [...html.matchAll(/<link rel="modulepreload" href="([^"]+)">/g)].map((m) => m[1]);
  const graph = moduleGraph("game.js").filter((f) => f !== "game.js");
  assert.deepEqual([...preloaded].sort(), [...graph].sort(), "run tools/module-graph.mjs game.js and refresh the modulepreload list");
});

test("a11y baseline: visible keyboard focus, reduced motion, decorative canvas hidden", () => {
  const css = fs.readFileSync("style.css", "utf8");
  assert.match(css, /:focus-visible\{outline:/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  const html = fs.readFileSync("index.html", "utf8");
  assert.match(html, /<canvas id="title-fx" aria-hidden="true">/);
  assert.match(html, /<canvas id="game"[^>]*aria-label=/);
});
