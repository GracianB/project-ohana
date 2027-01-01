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
// ohana-839: la cresta crema del bebé Dino suma +8px sobre el cuerpo de 64:
// bbox f0 70-74 declarada en el guardián (character-size/dino-baby-forms),
// sin tocar anatomía 124.6 ni la curva (si no, el cuerpo encogería a ~57).
// Dragón's measured height includes its raised wings; +30% keeps its BODY the
// same optical size as Dino's at every form instead of a shrunken torso.
// ohana-838: el bebé se calibra por eje corporal (72px suelo→coronilla, ala
// firma levantada como excepción declarada ≤92px de bbox): target 84, no 83.
export const DRAGON_WING_ALLOWANCE = 1.30;
// Michicornio (rebel line, ohana-836): monotonic CORE curve, feet -> pearl tip.
// The horn is identity, never body: outside the hitbox on purpose.
// MICHI_ART_CORE is measured art height (idle, reduceMotion); re-measure with
// tests/browser/michicornio-cuerno-escala.mjs before changing the art.
export const MICHI_CORE_TARGET = Object.freeze([62, 74, 86, 100, 116]);
export const MICHI_ART_CORE = Object.freeze([84.7, 108.3, 65.8, 128.7, 144.8]);
export const MICHI_SCALE = Object.freeze(MICHI_CORE_TARGET.map((h, f) => h / MICHI_ART_CORE[f]));
export const HERO_HEIGHT_TARGET = Object.freeze({
  // Selector/title/camp promise exactly the gameplay core curve.
  cat: MICHI_CORE_TARGET,
  // Nácar medusa viva (ohana-834): ×1,15 óptico (55/74/92/110/128), techo estándar 140.
  nacar: Object.freeze([55,74,92,110,128]),
  dino: DINO_DRAGON_HEIGHT,
  dragon: Object.freeze([84, ...DINO_DRAGON_HEIGHT.slice(1).map(h => Math.round(h * DRAGON_WING_ALLOWANCE))]),
  // Pizza & Frita follow the same standard curve: same size per form, told
  // apart by silhouette (wide elastic slice vs. tall crisp fry).
  pizza: STANDARD_HERO_HEIGHT,
  frita: STANDARD_HERO_HEIGHT,
  // Kilo (ohana-844): menú = juego; deja de caer a la curva genérica
  // CALIBRATED_HEIGHT. Algo por debajo del bbox en juego para la tarjeta.
  kilo: Object.freeze([70, 78, 90, 110, 128]),
});
export function heroHeightTarget(id, form) {
  const f = Math.max(0, Math.min(4, Math.round(Number(form) || 0)));
  return (HERO_HEIGHT_TARGET[id] || CALIBRATED_HEIGHT)[f];
}
export const CANVAS_ANATOMY_HEIGHT = Object.freeze({
  nacar: Object.freeze([51,78,115,118,154]),
  ia:Object.freeze([72,108,118,127,112]),
  dino: Object.freeze([124.6, 104.1, 114.5, 128.1, 133.7]),
  // ohana-838: f0 remedida en navegador (punta de ala 93u sobre el pie, eje
  // corporal 78,6u); divisor 92 => s=0,913, eje 72px, bbox de arte ~90px.
  dragon: Object.freeze([92, 109.9, 134.5, 152.3, 169]),
  yomi: Object.freeze([66, 86, 92, 98, 116]),
  pizza: Object.freeze([118.7, 123.8, 139.6, 145.6, 138.5]),
});
export const CALIBRATED_VISUAL_H = Object.freeze(Object.fromEntries(
  Object.entries(CANVAS_ANATOMY_HEIGHT).map(([id, heights]) => [id,
    Object.freeze(heights.map((height, form) => 100 * heroHeightTarget(id, form) / height)),
  ])
));

// Optical normalization of the remaining Canvas silhouettes; hitboxes stay physical.
// Michicornio is scaled by MICHI_SCALE above; no optical patch.
export const OPTICAL_SCALE = Object.freeze({"kilo": [0.8594, 0.8537, 0.8854, 0.9189, 0.8451], "stitcho": [1.22, 1.02, 1.18, 1.06, 1.08], "chispin": [1.10, 0.975, 0.865, 0.875, 0.935], "cuerno": [1.0185, 1.129, 1.0241, 1.0408, 1.0256]});
