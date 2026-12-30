// ============================================================================
// PROJECT OHANA · ART REGISTRY
// Registro único y estable de renderers vectoriales.
// ============================================================================

import {drawHero, redrawCacheKey} from "./redraw.js";

const live = (id) => ({ id, draw: (ctx, pose) => drawHero(id, ctx, pose), cacheKey: redrawCacheKey });
const ia = live("ia");
const nacar = live("nacar");
const kilo = live("kilo");
const stitch = live("stitcho");
const chispin = live("chispin");
const cat = live("cat");
const dragon = live("dragon");
const dino = live("dino");
const frita = live("frita");
const pizza = live("pizza");
const yomi = live("yomi");
const cuerno = live("cuerno");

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
