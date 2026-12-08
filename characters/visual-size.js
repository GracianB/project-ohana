// Measured Canvas anatomy, in art units, and intended visible heights in pixels.
// These four renderers already grow their geometry with each evolution.
// Multiplying generic evolution scale again makes babies tiny and adults huge.
export const CALIBRATED_HEIGHT = Object.freeze([55, 70, 85, 102, 120]);
// Dino & Dragón: one shared, larger growth curve (~+16%, smooth ×1.17–1.28
// steps). Same body size per form; they differ by silhouette (Dino wide and
// grounded, Dragón winged and hovering), never by an accidental scale jump.
// Hitboxes (roster w/h) are physical and intentionally unchanged.
export const STANDARD_HERO_HEIGHT = Object.freeze([64, 82, 100, 120, 140]);
export const DINO_DRAGON_HEIGHT = STANDARD_HERO_HEIGHT;
// Dragón's measured height includes its raised wings; +30% keeps its BODY the
// same optical size as Dino's at every form instead of a shrunken torso.
export const DRAGON_WING_ALLOWANCE = 1.30;
export const HERO_HEIGHT_TARGET = Object.freeze({
  // The final cat intentionally condenses into a small floating ghost.
  cat: Object.freeze([55,70,42,120,80]),
  // V826 rig has a taller first silhouette; the candidate restores an increasing optical curve.
  nacar: Object.freeze([48,64,80,96,112]),
  dino: DINO_DRAGON_HEIGHT,
  dragon: Object.freeze(DINO_DRAGON_HEIGHT.map(h => Math.round(h * DRAGON_WING_ALLOWANCE))),
  // Pizza & Frita follow the same standard curve: same size per form, told
  // apart by silhouette (wide elastic slice vs. tall crisp fry).
  pizza: STANDARD_HERO_HEIGHT,
  frita: STANDARD_HERO_HEIGHT,
});
export function heroHeightTarget(id, form) {
  const f = Math.max(0, Math.min(4, Math.round(Number(form) || 0)));
  return (HERO_HEIGHT_TARGET[id] || CALIBRATED_HEIGHT)[f];
}
export const CANVAS_ANATOMY_HEIGHT = Object.freeze({
  nacar: Object.freeze([51,78,115,118,154]),
  ia:Object.freeze([72,108,118,127,112]),
  dino: Object.freeze([124.6, 104.1, 114.5, 128.1, 133.7]),
  dragon: Object.freeze([90.8, 109.9, 134.5, 152.3, 169]),
  yomi: Object.freeze([66, 86, 92, 98, 116]),
  pizza: Object.freeze([118.7, 123.8, 139.6, 145.6, 138.5]),
});
export const CALIBRATED_VISUAL_H = Object.freeze(Object.fromEntries(
  Object.entries(CANVAS_ANATOMY_HEIGHT).map(([id, heights]) => [id,
    Object.freeze(heights.map((height, form) => 100 * heroHeightTarget(id, form) / height)),
  ])
));

// Optical normalization of the remaining Canvas silhouettes; hitboxes stay physical.
// Five different Michi anatomies, measured through the production draw path.
// Visible heights approximately 70/89/64/129/76 px; compact panther and ghost are intentional.
// Visual normalization only; gameplay collision boxes remain unchanged.
export const OPTICAL_SCALE = Object.freeze({"kilo": [0.8594, 0.8537, 0.8854, 0.9189, 0.8451], "stitcho": [0.8594, 0.7955, 0.9444, 0.8793, 0.8571], "chispin": [1.10, 0.975, 0.865, 0.875, 0.935], "cat": [1.3937, 1.1517, 1.413, .94, 1.089], "cuerno": [1.0185, 1.129, 1.0241, 1.0408, 1.0256]});
