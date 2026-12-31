import {heroMeleeMultiplier} from './identity-v2.js';
// Cómo pega y cómo sale cada personaje. El arte ya los distingue; esto, el tacto.
// H sigue siendo un golpe cercano. J K L no viven aquí.

const ALIAS = { pikachu: "chispin", stitch: "stitcho", michi: "cat", lilo: "kilo" };

function canon(id) {
  const key = String(id || "").toLowerCase();
  return ALIAS[key] || key;
}

export const SIGNATURE = {
 nacar:{reach:12,dmg:0,kb:1.2,kind:'fan',dash:12,iframe:8},
  kilo:    { reach: 6,  dmg: -6, kb: 1.35, kind: "leaf",  dash: 12, iframe: 8,  hop: -1.4 },
  stitcho: { reach: 2,  dmg: 2,  kb: 1.05, kind: "claws", dash: 18, iframe: 12 },
  chispin: { reach: 8,  dmg: 2,  kb: 0.85, kind: "zap",   dash: 15, iframe: 8,  spark: true },
  cat:     { reach: -8, dmg: 4,  kb: 0.9,  kind: "claws", dash: 14, iframe: 10, air: 1.35 },
  dragon:  { reach: 16, dmg: 4,  kb: 1.15, kind: "fan",   dash: 13, iframe: 8,  fire: true },
  dino:    { reach: 8,  dmg: 26, kb: 1.9,  kind: "fan",   dash: 10, iframe: 6,  heavy: true, ram: true },
  frita:   { reach: 12, dmg: 0,  kb: 1,    kind: "fan",   dash: 14, iframe: 8,  low: true },
  pizza:   { reach: 4,  dmg: 2,  kb: 1.25, kind: "wedge", dash: 13, iframe: 8,  hop: -1.4 },
  yomi:    { reach: 10, dmg: 4,  kb: 1.15, kind: "fan",   dash: 12, iframe: 8 }, ia:{ reach: 14, dmg: 2,  kb: 0.95, kind: "zap",   dash: 13, iframe: 9, spark: true },
  cuerno:  { reach: 6,  dmg: 0,  kb: 1.05, kind: "leaf",  dash: 14, iframe: 8,  hop: -2 },
};

export function signature(id) {
  return SIGNATURE[canon(id)] || SIGNATURE.kilo;
}

const HITS = {
 nacar:{name:'Marea',kind:'paw',color:'#9de8e2'},
  kilo:    { name: "Nota",     kind: "note",  color: "#ff9ab0" },
  stitcho: { name: "Zarpa",    kind: "claws", color: "#7eb6ff" },
  chispin: { name: "Chispín", kind: "spark", color: "#ffe14a" },
  cat:     { name: "Zarpazo",  kind: "paw",   color: "#ffb6e4" },
  dragon:  { name: "Garra",    kind: "flame", color: "#ff6a2a" },
  dino:    { name: "Mordisco", kind: "bite",  color: "#8ee07a" },
  frita:   { name: "Corte",    kind: "slice", color: "#f0b43a" },
  pizza:   { name: "Porcion",  kind: "wedge", color: "#ffb43a" },
  yomi:    { name: "Palmada de farol", kind: "paper",  color: "#ffcb91" }, ia:{ name: "Pulso de bits", kind: "scanner",  color: "#7ef7e4" },
  cuerno:  { name: "Puya",     kind: "poke",  color: "#ffe9a8" },
};

export const DIFFICULTY = {
  kilo: 1, pizza: 1, cat: 1, cuerno: 1,
  chispin: 2, stitcho: 2, dragon: 2,
  dino: 3, frita: 3, yomi: 3, ia:3,
};

export function difficulty(id) {
  return DIFFICULTY[canon(id)] || 2;
}

export function markAt(id, evo) {
  const key = canon(id);
  const base = HITS[key] || HITS.kilo;
  const i = Math.max(0, Math.min(4, Number(evo) || 0));
  const sig = signature(key);
  return {
    name: base.name,
    kind: base.kind,
    color: base.color,
    style: "arc",
    dmg: Math.round((20 + i * 4 + sig.dmg) * heroMeleeMultiplier(key)),
    reach: 64 + i * 3 + sig.reach,
    kb: sig.kb,
    dash: sig.dash,
    iframe: sig.iframe,
    hop: sig.hop || 0,
    low: !!sig.low,
    heavy: !!sig.heavy,
    spark: !!sig.spark,
    fire: !!sig.fire,
  };
}

// Distinct H kits. markAt keeps the historical damage/reach contract used by
// regression tests; the live swing reads shape, timing, combo and projectiles here.
export const MELEE = Object.freeze({
  kilo:    Object.freeze({ shape:"arc",    slash:"note",    frames:[12,11,10,9,8],  combo:[1,1,2,2,3], width:1.00, height:1.00, startup:1, projectileFrom:99, projectile:"note",    chain:false, air:1.00, shake:5, hitstop:3, reachMul:[1.00,1.06,1.14,1.22,1.34] }),
  stitcho: Object.freeze({ shape:"claws",  slash:"claws",   frames:[9,8,8,7,7],    combo:[2,2,3,3,4], width:0.86, height:1.05, startup:0, projectileFrom:3, projectile:"bolt",    chain:false, air:1.12, shake:4, hitstop:2, reachMul:[0.92,0.98,1.06,1.14,1.24] }),
  chispin: Object.freeze({ shape:"zap",    slash:"spark",   frames:[8,7,7,6,6],    combo:[1,2,2,3,3], width:0.90, height:0.92, startup:0, projectileFrom:1, projectile:"bolt",    chain:true,  air:1.08, shake:4, hitstop:2, reachMul:[1.04,1.10,1.18,1.26,1.38] }),
  cat:     Object.freeze({ shape:"pounce", slash:"paw",     frames:[10,9,8,8,7],   combo:[1,1,2,2,3], width:0.78, height:0.88, startup:1, projectileFrom:2, projectile:"yarn",    chain:false, air:1.35, shake:4, hitstop:3, reachMul:[0.88,0.94,1.02,1.10,1.22] }),
  dragon:  Object.freeze({ shape:"fan",    slash:"flame",   frames:[14,13,12,11,10],combo:[1,1,1,2,2], width:1.18, height:1.10, startup:2, projectileFrom:1, projectile:"flame",   chain:false, air:1.20, shake:6, hitstop:4, reachMul:[1.16,1.22,1.30,1.40,1.52] }),
  dino:    Object.freeze({ shape:"bite",   slash:"bite",    frames:[20,19,18,17,16],combo:[1,1,1,1,2], width:1.05, height:0.92, startup:3, projectileFrom:3, projectile:"bone",    chain:false, air:0.90, shake:8, hitstop:5, reachMul:[1.08,1.14,1.22,1.32,1.44] }),
  frita:   Object.freeze({ shape:"low",    slash:"slice",   frames:[11,10,9,9,8],  combo:[1,1,2,2,3], width:1.22, height:0.62, startup:1, projectileFrom:2, projectile:"salt",    chain:false, air:0.95, shake:4, hitstop:3, reachMul:[1.10,1.16,1.24,1.32,1.42] }),
  pizza:   Object.freeze({ shape:"spin",   slash:"wedge",   frames:[12,11,10,10,9],combo:[1,1,2,2,3], width:1.00, height:1.00, startup:1, projectileFrom:2, projectile:"wedge",   chain:false, air:1.05, shake:5, hitstop:3, reachMul:[1.00,1.06,1.14,1.22,1.32] }),
  yomi:    Object.freeze({ shape:"lantern",slash:"paper",   frames:[13,12,11,10,10],combo:[1,1,1,2,2], width:1.08, height:1.12, startup:2, projectileFrom:2, projectile:"paper",   chain:false, air:1.00, shake:5, hitstop:3, reachMul:[1.06,1.12,1.20,1.28,1.38] }),
  ia:      Object.freeze({ shape:"scan",   slash:"scanner", frames:[10,9,9,8,8],   combo:[1,2,2,3,4], width:1.24, height:0.70, startup:1, projectileFrom:1, projectile:"scan",    chain:true,  air:1.00, shake:4, hitstop:2, reachMul:[1.18,1.24,1.32,1.40,1.50] }),
  cuerno:  Object.freeze({ shape:"thrust", slash:"poke",    frames:[11,10,9,9,8],  combo:[1,1,1,2,2], width:1.28, height:0.58, startup:1, projectileFrom:2, projectile:"lance",   chain:false, air:1.10, shake:4, hitstop:3, reachMul:[1.20,1.28,1.36,1.46,1.58] }),
  nacar:   Object.freeze({ shape:"tide",   slash:"foam",    frames:[12,11,10,10,9],combo:[1,1,2,2,3], width:1.14, height:1.08, startup:1, projectileFrom:1, projectile:"foam",    chain:false, air:1.15, shake:5, hitstop:3, reachMul:[1.08,1.14,1.22,1.30,1.40] }),
});

export function meleeKit(id, evo = 0) {
  const key = canon(id);
  const kit = MELEE[key] || MELEE.kilo;
  const i = Math.max(0, Math.min(4, Number(evo) || 0));
  const mark = markAt(key, i);
  return Object.freeze({
    id: key,
    evo: i,
    ...kit,
    name: mark.name,
    color: mark.color,
    dmg: mark.dmg,
    reach: Math.round(mark.reach * kit.reachMul[i]),
    kb: mark.kb,
    frames: kit.frames[i],
    hits: kit.combo[i],
    projectile: kit.projectile,
    firesShot: i >= kit.projectileFrom,
    low: kit.shape === "low",
    heavy: key === "dino" || kit.hitstop >= 5,
  });
}
