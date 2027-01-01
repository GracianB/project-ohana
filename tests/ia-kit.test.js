// IA · Hilo de pensamiento — tests puros y deterministas (sin DOM).
// Destino en el repo: tests/ia-kit.test.js (importa ../systems/ia-kit.js,
// ruta válida tanto en patch/ como ya aplicado en el repo).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  IA_KIT, IA_LEAD, IA_GAIN_CAP, IA_SPEND_SLOTS, kitNumbers,
  predictPoint, leadFor, confirmRadius, isConfirmed, isNearMiss,
  ghostBrackets, calculationNodes, centerOf,
  THREAD_MAX, THREAD_WINDOW_F, THREAD_READY_WINDOW_F, THREAD_DECAY_F,
  DATO_MAX, DATO_WINDOW_F, emptyThread, confirmThread, missThread,
  tickThread, spendThread, canSpend, isReady, loseDatos, threadHud,
} from "../systems/ia-kit.js";

const near = (a, b, eps = 1e-9) => Math.abs(a - b) <= eps;

// --- Predicción ---------------------------------------------------------------

test("ia-kit: enemigo quieto ⇒ predicción = su centro, incertidumbre 0", () => {
  const e = { x: 100, y: 200, w: 40, h: 60, vx: 0, vy: 0 };
  const p = predictPoint(e, 18);
  assert.equal(p.x, 120); assert.equal(p.y, 230);
  assert.equal(p.uncertainty, 0); assert.equal(p.dx, 0); assert.equal(p.dy, 0);
});

test("ia-kit: terrestre avanza amortiguado (×0.92) y la y no se mueve", () => {
  const e = { x: 0, y: 0, w: 20, h: 20, vx: 4, vy: 9 }; // vy terrestre se ignora
  const p = predictPoint(e, 18);
  assert.ok(near(p.dx, 4 * 18 * 0.92));        // 66.24, no 72 lineal
  assert.equal(p.dy, 0); assert.equal(p.y, 10);
  assert.ok(near(p.uncertainty, 4 * 2.2 + 9 * 1.2)); // 19.6: duda visible
});

test("ia-kit: aéreo lineal + gravedad suave 0.02·lead²", () => {
  const e = { x: 0, y: 0, w: 20, h: 20, vx: 2, vy: -1, airborne: true };
  const p = predictPoint(e, 20);
  assert.ok(near(p.dx, 40));
  assert.ok(near(p.dy, -20 + 0.02 * 400));     // −12
  assert.equal(predictPoint(e, 20, { airborne: false }).dy, 0); // opts manda
});

test("ia-kit: desplazamiento capado a 180 px y entradas rotas no rompen", () => {
  const fast = predictPoint({ x: 0, y: 0, w: 0, h: 0, vx: 50, vy: 0 }, 26);
  assert.ok(near(Math.hypot(fast.dx, fast.dy), 180));
  for (const bad of [null, undefined, {}, { x: NaN, vx: Infinity, w: "x" }]) {
    const p = predictPoint(bad, NaN);
    assert.ok(Number.isFinite(p.x + p.y + p.uncertainty), JSON.stringify(bad));
  }
  assert.equal(predictPoint({ x: 5, y: 7 }, 10).x, 5); // sin w/h: x/y es centro
  assert.deepEqual(centerOf({ x: 10, y: 20, w: 30, h: 40 }), { x: 25, y: 40 });
});

test("ia-kit: incertidumbre crece con la velocidad y capa a 26", () => {
  assert.equal(predictPoint({ vx: 0, vy: 0 }, 10).uncertainty, 0);
  assert.ok(near(predictPoint({ vx: 5, vy: 0 }, 10).uncertainty, 11));
  assert.equal(predictPoint({ vx: 100, vy: 100 }, 10).uncertainty, 26);
});

test("ia-kit: lead por tecla; J dinámico; cada Dato resta 3 f (mín. 8)", () => {
  assert.equal(IA_LEAD.K, 18); assert.equal(IA_LEAD.L, 12);
  assert.equal(IA_LEAD.I, 16); assert.equal(IA_LEAD.P, 30); assert.equal(IA_LEAD.U, 20);
  assert.equal(leadFor("J", 130), 10);          // 130/13
  assert.equal(leadFor("J", 260), 20);
  assert.equal(leadFor("J", 9999), 26);         // tope
  assert.equal(leadFor("J", 0), 10);            // suelo
  assert.equal(leadFor("K", 0, 2), 12);         // 18 − 2·3
  assert.equal(leadFor("L", 0, 2), 8);          // 12 − 6 → suelo 8
  assert.equal(leadFor("K", 0, 99), 12);        // datos capados a 2
});

test("ia-kit: confirmRadius suma base + incertidumbre + 10·datos + tamaño/4", () => {
  assert.equal(confirmRadius(34, 0, 0), 34);
  assert.equal(confirmRadius(34, 8.8, 2), 34 + 8.8 + 20);
  assert.equal(confirmRadius(46, 0, 0, { w: 80, h: 40 }), 46 + 10); // jefe
  assert.equal(confirmRadius(-5, 999, 0), 26);  // clamps
});

test("ia-kit: isConfirmed en el borde exacto confirma (≤); near-miss marca", () => {
  const pred = { x: 100, y: 100 };
  const at = (x) => ({ x: x - 10, y: 90, w: 20, h: 20 }); // centro (x,100)
  assert.equal(isConfirmed(pred, at(134), 34), true);   // borde exacto
  assert.equal(isConfirmed(pred, at(135), 34), false);
  assert.equal(isNearMiss(pred, at(134), 34), false);   // confirmado ≠ casi
  assert.equal(isNearMiss(pred, at(140), 34), true);    // ≤ 34·1.4 = 47.6
  assert.equal(isNearMiss(pred, at(160), 34), false);
  assert.equal(isConfirmed(null, at(100), 34), false);
});

test("ia-kit: fantasma = 8 segmentos de corchete + anillo de incertidumbre", () => {
  const pred = predictPoint({ x: 100, y: 100, w: 40, h: 40, vx: 5, vy: 0 }, 10);
  const g = ghostBrackets(pred, { w: 40, h: 40 }, { base: 34, datos: 1 });
  assert.equal(g.segments.length, 8);
  assert.equal(g.box.w, 48); assert.equal(g.box.h, 48);       // 40 + pad 4·2
  assert.ok(near(g.box.x + g.box.w / 2, pred.x));             // centrado en el futuro
  assert.ok(near(g.ring.r, 34 + 11 + 10 + 10));               // base+inc+dato+tamaño/4
  assert.equal(g.corner, 9);
  const [s0] = g.segments;
  assert.deepEqual(s0, [g.box.x + 9, g.box.y, g.box.x, g.box.y]);
});

test("ia-kit: nodos de cálculo se encienden en orden durante la telegrafía", () => {
  const from = { x: 0, y: 0 }, pred = { x: 100, y: 40 };
  assert.deepEqual(calculationNodes(from, pred, 0).map((n) => n.lit), [true, false, false]);
  assert.deepEqual(calculationNodes(from, pred, 4).map((n) => n.lit), [true, true, false]);
  assert.deepEqual(calculationNodes(from, pred, 8).map((n) => n.lit), [true, true, true]);
  const mid = calculationNodes(from, pred, 0)[1];
  assert.equal(mid.x, 50); assert.equal(mid.y, 20);
});

// --- Hilo ---------------------------------------------------------------------

test("ia-kit: confirmar cose 1→2→3, justReady solo al cruzar, tope 3", () => {
  let s = emptyThread();
  s = confirmThread(s, 0); assert.equal(s.nodes, 1); assert.equal(s.justReady, false);
  assert.equal(s.line, "◉ CONFIRMADA");
  s = confirmThread(s, 100); assert.equal(s.nodes, 2); assert.equal(s.ready, false);
  s = confirmThread(s, 200);
  assert.equal(s.nodes, 3); assert.equal(s.ready, true); assert.equal(s.justReady, true);
  assert.equal(s.line, "◉─◉─◉ ¡CONCLUSIÓN LISTA!");
  const again = confirmThread(s, 300);          // lleno: refresca, no pasa de 3
  assert.equal(again.nodes, 3); assert.equal(again.justReady, false);
  assert.equal(again.gained, 0); assert.equal(again.at, 300);
  assert.equal(confirmThread(emptyThread(), 0, 2).nodes, 2);   // L/P cosen 2
  assert.equal(confirmThread(emptyThread(), 0, 99).nodes, THREAD_MAX);
});

test("ia-kit: fallar no pierde nodos y da Dato suelto (tope 2, refresca)", () => {
  let s = confirmThread(confirmThread(emptyThread(), 0), 10); // 2 nodos
  s = missThread(s, 20);
  assert.equal(s.nodes, 2); assert.equal(s.at, 10);           // ventana intacta
  assert.equal(s.datos, 1); assert.equal(s.line, "¿? recalculando");
  s = missThread(s, 30); assert.equal(s.datos, DATO_MAX);
  s = missThread(s, 40); assert.equal(s.datos, 2); assert.equal(s.datoAt, 40);
  assert.equal(s.missed, 3);
  const confirmed = confirmThread(s, 50);                     // confirmar consume Datos
  assert.equal(confirmed.datos, 0); assert.equal(confirmed.nodes, 3);
});

test("ia-kit: Dato caduca a los 6 s; recibir daño lo tira sin tocar nodos", () => {
  let s = missThread(emptyThread(), 0);
  assert.equal(tickThread(s, DATO_WINDOW_F).datos, 1);        // borde: aún vive
  const expired = tickThread(s, DATO_WINDOW_F + 1);
  assert.equal(expired.datos, 0); assert.equal(expired.datosExpired, true);
  s = confirmThread(missThread(emptyThread(), 0), 10);
  const hurt = loseDatos(missThread(s, 20));
  assert.equal(hurt.datos, 0); assert.equal(hurt.nodes, 1);
});

test("ia-kit: decaimiento suave — cae 1 nodo y rearma 4,5 s; listo aguanta 12 s", () => {
  let s = confirmThread(confirmThread(emptyThread(), 0), 0);  // 2 nodos en t=0
  assert.equal(tickThread(s, THREAD_WINDOW_F).nodes, 2);      // borde: vive
  const decayed = tickThread(s, THREAD_WINDOW_F + 1);
  assert.equal(decayed.nodes, 1); assert.equal(decayed.decayed, true);
  // Quedan exactamente THREAD_DECAY_F en la nueva ventana:
  assert.equal(tickThread(decayed, THREAD_WINDOW_F + 1 + THREAD_DECAY_F).nodes, 1);
  assert.equal(tickThread(decayed, THREAD_WINDOW_F + 2 + THREAD_DECAY_F).nodes, 0);
  // Con Conclusión lista la ventana es 12 s, y al caer a 2 quedan 4,5 s:
  let ready = emptyThread();
  for (let i = 0; i < 3; i++) ready = confirmThread(ready, 0);
  assert.equal(tickThread(ready, THREAD_READY_WINDOW_F).nodes, 3);
  const fell = tickThread(ready, THREAD_READY_WINDOW_F + 1);
  assert.equal(fell.nodes, 2);
  assert.equal(tickThread(fell, THREAD_READY_WINDOW_F + 1 + THREAD_DECAY_F).nodes, 2);
  // Idempotente a igual now:
  assert.deepEqual(tickThread(s, 9999), tickThread(s, 9999));
});

test("ia-kit: gastar exige 3 nodos y tecla L/I/P/U; J/K nunca gastan", () => {
  let s = emptyThread();
  assert.equal(spendThread(s, 0, "L"), null);
  s = confirmThread(confirmThread(s, 0), 0);
  assert.equal(spendThread(s, 0, "L"), null);                 // 2 nodos no basta
  assert.equal(canSpend(s, 0, "L"), false);
  s = confirmThread(s, 0);
  assert.equal(isReady(s, 0), true);
  for (const slot of ["J", "K", "H"]) assert.equal(spendThread(s, 0, slot), null, slot);
  assert.deepEqual(IA_SPEND_SLOTS, ["L", "I", "P", "U"]);
  const spent = spendThread(s, 10, "P");
  assert.equal(spent.empowered, true); assert.equal(spent.line, "∴ Q.E.D.");
  assert.equal(spent.state.nodes, 0); assert.equal(spent.state.spent, 1);
  assert.equal(spent.state.confirmed, 3);                     // contadores se conservan
  assert.equal(spendThread(s, 10, "L").line, "∴ CONCLUSIÓN DEMOSTRADA");
  assert.equal(spendThread(s, 10, "U").line, "∴ RED DEMOSTRADA · NINGUNA VOZ SE BORRA");
  // Ventana caducada: ya no hay conclusión que gastar.
  assert.equal(spendThread(s, THREAD_READY_WINDOW_F + 1, "L"), null);
});

test("ia-kit: threadHud pinta ◉─◉─○, ◇, ventana y aria-label en palabras", () => {
  assert.equal(threadHud(emptyThread(), 0).label, "○─○─○");
  let s = confirmThread(emptyThread(), 0);
  s = missThread(confirmThread(s, 0), 0);
  const hud = threadHud(s, 0);
  assert.equal(hud.label, "◉─◉─○"); assert.equal(hud.datoLabel, "◇");
  assert.equal(hud.windowLeft01, 1); assert.equal(hud.ready, false);
  assert.match(hud.ariaLabel, /2 de 3 nodos, 1 dato suelto/);
  assert.equal(threadHud(s, THREAD_WINDOW_F / 2).windowLeft01, 0.5);
  let ready = emptyThread();
  for (let i = 0; i < 3; i++) ready = confirmThread(ready, 0);
  const hudReady = threadHud(ready, 0);
  assert.equal(hudReady.label, "◉─◉─◉"); assert.equal(hudReady.ready, true);
  assert.match(hudReady.ariaLabel, /conclusión lista/);
  assert.equal(threadHud(emptyThread(), 0).windowLeft01, 0);
});

test("ia-kit: pureza — ninguna función muta su entrada (ni congelada)", () => {
  const frozen = Object.freeze({ nodes: 2, datos: 1, at: 0, datoAt: 0, confirmed: 2, missed: 1, spent: 0 });
  for (const fn of [() => confirmThread(frozen, 10), () => missThread(frozen, 10),
    () => tickThread(frozen, 99999), () => spendThread(frozen, 10, "L"),
    () => threadHud(frozen, 10), () => loseDatos(frozen)]) {
    assert.doesNotThrow(fn);
  }
  assert.deepEqual({ ...frozen }, { nodes: 2, datos: 1, at: 0, datoAt: 0, confirmed: 2, missed: 1, spent: 0 });
  const enemy = Object.freeze({ x: 0, y: 0, w: 20, h: 20, vx: 3, vy: 0 });
  assert.doesNotThrow(() => predictPoint(enemy, 12));
});

test("ia-kit: determinismo — misma secuencia, mismo estado final", () => {
  const run = () => {
    let s = emptyThread();
    const events = [["c", 0, 1], ["m", 50], ["c", 100, 1], ["c", 200, 2], ["m", 300]];
    for (const [kind, t, gain] of events) {
      s = kind === "c" ? confirmThread(s, t, gain) : missThread(s, t);
    }
    const spent = spendThread(s, 400, "L");
    return { s, spent };
  };
  assert.deepEqual(run(), run());
  assert.equal(run().s.nodes, 3); // 1 +1 +2 capado a 3; el fallo no quita
});

// --- Tabla del kit: ids y números base intactos --------------------------------

test("ia-kit: ids internos intactos y nombres nuevos J/K/L/I/P/U", () => {
  assert.deepEqual(
    ["J", "K", "L", "I", "P", "U"].map((s) => [s, IA_KIT[s].id, IA_KIT[s].name]),
    [["J", "ofuda", "Hipótesis"], ["K", "sleeve", "Modelo del entorno"],
     ["L", "maw", "Conclusión"], ["I", "ia_ascend", "Atajo calculado"],
     ["P", "ia_finale", "Demostración"], ["U", "signal_guest", "Red de la familia"]]);
});

test("ia-kit: cooldowns y daños base = los de hoy (sin tocar stats)", () => {
  assert.equal(IA_KIT.J.cdMs, 560); assert.equal(IA_KIT.K.cdMs, 2900);
  assert.equal(IA_KIT.L.cdMs, 5800); assert.equal(IA_KIT.I.cdMs, 3600);
  assert.equal(IA_KIT.U.cdMs, 18000);
  assert.equal(IA_KIT.P.cdMs, null); assert.equal(IA_KIT.P.charge, 100);
  assert.deepEqual(IA_KIT.J.dmg, [16, 3]); assert.deepEqual(IA_KIT.K.dmg, [16, 4]);
  assert.deepEqual(IA_KIT.L.dmg, [30, 6]);
  assert.deepEqual(IA_KIT.K.radiusByEvo, [300, 345, 390, 435, 480]);
  assert.deepEqual(IA_KIT.J.hops, [1, 1, 2, 2, 3]);
  assert.equal(IA_KIT.L.markedMul, 1.7);
  assert.deepEqual(IA_GAIN_CAP, { J: 1, K: 1, L: 2, I: 1, P: 2, U: 0, H: 0 });
  // Desbloqueos por forma: J bebé, K forma 2, L forma 3, I forma 4, P forma 5, U bebé.
  assert.deepEqual(["J", "K", "L", "I", "P", "U"].map((s) => IA_KIT[s].unlockEvo),
    [0, 1, 2, 3, 4, 0]);
});

test("ia-kit: kitNumbers normal vs demostrado (el poder nuevo exige hilo)", () => {
  const l0 = kitNumbers("L", 0), l0dem = kitNumbers("L", 0, true);
  assert.equal(l0.dmg, 30); assert.equal(l0.len, 300); assert.equal(l0.half, 20);
  assert.equal(l0dem.len, 360); assert.equal(l0dem.half, 30);
  assert.equal(l0dem.markedMul, 2.0); assert.equal(l0dem.healPerLearned, 3);
  assert.equal(l0dem.dmg, 30); // demostrada no sube el daño base: área y crítico
  const p4 = kitNumbers("P", 4), p4dem = kitNumbers("P", 4, true);
  assert.deepEqual(p4.pulses, [12, 40, 68]); assert.equal(p4.dmgMarked, 58);
  assert.deepEqual(p4dem.pulses, [12, 40, 68, 92]);
  assert.equal(p4dem.dmgMarked, 66); assert.equal(p4dem.zoneR, 136);
  const u2 = kitNumbers("U", 2), u2dem = kitNumbers("U", 2, true);
  assert.equal(u2.nodes, 6); assert.equal(u2.dmg, 38);        // 26+6·2
  assert.equal(u2dem.nodes, 10); assert.equal(u2dem.dmg, 46);  // 34+6·2
  assert.equal(u2dem.companionF, 600);
  const i3dem = kitNumbers("I", 3, true);
  assert.equal(i3dem.pulseDmg, 38); assert.equal(i3dem.invulnF, 18);
  assert.deepEqual(i3dem.decoy, { delayF: 20, r: 70, dmg: 24, stun: 14 });
  assert.equal(kitNumbers("I", 3).decoy, null);
  // J/K nunca gastan: pedir demostrada no cambia nada.
  assert.equal(kitNumbers("J", 4, true).dem, false);
  assert.equal(kitNumbers("J", 4).radius, 50);                // 34+4·4
  assert.equal(kitNumbers("K", 4).radius, 480);
  assert.equal(kitNumbers("X", 0), null);
});

test("ia-kit: el módulo no usa reloj real, aleatorios ni DOM (guardián)", () => {
  const src = readFileSync(new URL("../systems/ia-kit.js", import.meta.url), "utf8");
  // Solo código: fuera comentarios, que sí nombran lo prohibido.
  const code = src.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  assert.doesNotMatch(code, /Math\.random|Date\.now|document\.|window\.|localStorage/);
});
