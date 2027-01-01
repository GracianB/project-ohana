// Distinct J/K/L identity per hero. Internal ability ids stay stable for saves,
// netplay and duets; this table owns role, timing, juice and evolution upgrades.
const ALIAS = { pikachu: "chispin", stitch: "stitcho", michi: "cat", lilo: "kilo" };

function canon(id) {
  const key = String(id || "").toLowerCase();
  return ALIAS[key] || key;
}

const slot = (name, vfx, shake, flash, extra) => Object.freeze({ name, vfx, shake, flash, extra });

export const SPECIAL_KITS = Object.freeze({
  kilo: Object.freeze({
    role: "support",
    J: slot("Nota saltarina", "note", 3, "#ffb347", "bounce-notes"),
    K: slot("Hula libre", "hula", 2, "#ff5ad5", "flight-reflect"),
    L: slot("Guardianes Ohana", "ohana", 4, "#ffd36a", "guardian-heal"),
    evo: Object.freeze(["J rebota", "K vuelo", "L guardianes", "notas extra", "vuelo solar"]),
  }),
  stitcho: Object.freeze({
    role: "rushdown",
    J: slot("Ráfaga plasma", "plasma", 3, "#5ad1ff", "burst"),
    K: slot("Bola saltarina 626", "roll", 4, "#2f6bff", "roll-armor"),
    L: slot("Baile extraterrestre 626", "chaos", 5, "#8f7bff", "fleet"),
    evo: Object.freeze(["3 plasmas", "más rebotes", "2 naves", "4 plasmas", "5 naves"]),
  }),
  chispin: Object.freeze({
    role: "rushdown",
    J: slot("Rayo en cadena", "chain", 3, "#ffe14a", "chain"),
    K: slot("Chispazo", "blink", 3, "#fff3a0", "dash-trail"),
    L: slot("Tormenta dirigida", "storm", 5, "#ff5ad8", "storm"),
    evo: Object.freeze(["2 blancos", "dash largo", "2 rayos", "4 blancos", "5 rayos"]),
  }),
  cat: Object.freeze({
    role: "skirmisher",
    J: slot("Zarpa lunar", "yarn", 3, "#ff8ad4", "pierce-yarn"),
    K: slot("Ronroneo", "purr", 2, "#ffb6e4", "sleep-heal"),
    L: slot("Huellas de gatito", "tails", 4, "#b78bff", "homing-wisps"),
    evo: Object.freeze(["zarpa", "ronroneo amplio", "huellas", "zarpa perfora", "nueve huellas"]),
  }),
  dragon: Object.freeze({
    role: "artillery",
    J: slot("Llamarada", "breath", 4, "#ff6a2a", "cone"),
    K: slot("Aletazo", "gust", 3, "#bfefff", "lift-push"),
    L: slot("Lluvia de meteoros", "meteor", 6, "#ff4a20", "meteors"),
    evo: Object.freeze(["cono corto", "impulso aéreo", "6 meteoros", "cono largo", "lluvia final"]),
  }),
  dino: Object.freeze({
    role: "grappler",
    J: slot("Mocosaurio", "spit", 5, "#bafa69", "bite-spit"),
    K: slot("Dino Rodillo", "charge", 5, "#7de66e", "roll-armor"),
    L: slot("Extinción", "quake", 7, "#ffc36c", "quake-fossils"),
    evo: Object.freeze(["mordisco", "rodillo", "fósiles", "2 babas", "3 babas"]),
  }),
  frita: Object.freeze({
    role: "zoner",
    J: slot("Escopetazo de sal", "salt", 3, "#fff3c0", "shotgun"),
    K: slot("Charco kétchup", "ketchup", 3, "#e23b3b", "slow-pool"),
    L: slot("Géiseres de aceite", "geyser", 5, "#ffd36a", "columns"),
    evo: Object.freeze(["5 granos", "charco", "4 géiseres", "7 granos", "9 granos"]),
  }),
  pizza: Object.freeze({
    role: "grappler",
    J: slot("Disco pepperoni", "disc", 3, "#e0402a", "bounce-disc"),
    K: slot("Hilo de queso", "cheese", 3, "#ffd84a", "tether"),
    L: slot("Horno total", "oven", 6, "#ff8a2a", "heat-slices"),
    evo: Object.freeze(["disco", "gancho", "horno", "más rebotes", "disco doble"]),
  }),
  yomi: Object.freeze({
    role: "support",
    J: slot("Ofuda del farol", "paper", 3, "#ffcb91", "lantern-seal"),
    K: slot("Campanada guardiana", "bell", 3, "#ffd279", "ward-heal"),
    L: slot("Juicio del farol", "lantern-beam", 5, "#ffb35c", "lantern-beam"),
    evo: Object.freeze(["1 ofuda", "campana", "juicio", "2 ofudas", "juicio amplio"]),
  }),
  ia: Object.freeze({
    role: "zoner",
    J: slot("Ping curioso", "ping", 2, "#7ef7e4", "scan-hop"),
    K: slot("Escáner", "scan", 3, "#4ff0c8", "radar-firewall"),
    L: slot("Síntesis", "prism", 5, "#ff7f6e", "marked-beam"),
    evo: Object.freeze(["1 rebote", "radio 345", "haz", "2 rebotes", "radio 480"]),
  }),
  cuerno: Object.freeze({
    role: "rushdown",
    J: slot("Onda arcoíris", "lance", 3, "#ffe9a8", "pierce-lance"),
    K: slot("Prrrf arcoíris", "gallop", 4, "#f2c1ff", "gallop-trail"),
    L: slot("Corona de los Siete Cuernos", "rainbow", 5, "#fff6c8", "seven-horns"),
    evo: Object.freeze(["lanza", "galope", "corona", "lanza larga", "siete cuernos"]),
  }),
  nacar: Object.freeze({
    role: "zoner",
    J: slot("Perla de espuma", "foam", 3, "#a5e6ed", "foam-pearls"),
    K: slot("Abrazo de marea", "tide", 3, "#b8f0dc", "calm-heal"),
    L: slot("Estrellas de marea", "stars", 4, "#d6c2ee", "starfish"),
    evo: Object.freeze(["1 perla", "calma", "estrellas", "2 perlas", "3 perlas"]),
  }),
});

export function specialKit(id, evo = 0) {
  const key = canon(id);
  const kit = SPECIAL_KITS[key] || SPECIAL_KITS.kilo;
  const i = Math.max(0, Math.min(4, Number(evo) || 0));
  return Object.freeze({
    id: key,
    evo: i,
    role: kit.role,
    J: kit.J,
    K: kit.K,
    L: kit.L,
    upgrade: kit.evo[i],
    extraJ: i >= 2 ? 1 : 0,
    extraK: i >= 3,
    extraL: i >= 4,
  });
}

export function specialSlot(id, index, evo = 0) {
  const kit = specialKit(id, evo);
  return [kit.J, kit.K, kit.L][index] || kit.J;
}
