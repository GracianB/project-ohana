// ============================================================================
// PROJECT OHANA · ART REGISTRY
// Registro único y estable de renderers vectoriales.
// ============================================================================

// Arte detallado original de cada héroe (listón: Kilo). El redraw
// simplificado de ohana-807 sustituyó este registro y los personajes
// se veían pequeños, oscuros y deformados en juego y selector;
// se restaura el arte por personaje, que es el de las escenas.
import ia from "./ia.js";
import nacar from "./nacar.js";
import kilo from "./kilo.js";
import stitch from "./stitcho.js";
import chispin from "./chispin.js";
import cat from "./cat.js";
import dragon from "./dragon.js";
import dino from "./dino.js";
import frita from "./frita.js";
import pizza from "./pizza.js";
import yomi from "./yomi.js";
import cuerno from "./cuerno-v373.js";

const ART = Object.freeze({
  ia,
  nacar,
  kilo,
  lilo: kilo,

  stitch,
  stitcho: stitch,

  chispin,
  pikachu: chispin,

  cat,
  michi: cat,
  michicornio: cat,

  dragon,
  dino,
  frita,
  pizza,
  yomi,
  cuerno
});

const FALLBACK_ID = "kilo";

export function getArt(id){
  const key = String(id ?? "")
    .trim()
    .toLowerCase();

  return ART[key] || ART[FALLBACK_ID];
}

export function hasArt(id){
  const key = String(id ?? "")
    .trim()
    .toLowerCase();

  return !!ART[key];
}

export const ART_IDS = Object.freeze(Object.keys(ART));

export { ART };
