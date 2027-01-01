// OHANA V86. Power metadata shared by HUD and combat. No graphics or physics.
import {renderKeyTokens} from './evolution-attacks.js';
export const ABILITY_DEFS = {
ukulele: { name: "Nota saltarina", key: "J", cd: 520, color: "#ffb347", desc: "En el suelo, notas que rebotan tres veces; durante la levitación o el vuelo solar, ráfaga en la última dirección de movimiento. Cada lanzamiento que acierta carga un pétalo (máximo 3; duran 4 s)." },
hula: { name: "Hula libre", key: "K", cd: 7000, color: "#ff5ad5", desc: "Levita en ocho direcciones durante 4,5–5,5 s. En Flor Solar, K activa vuelo sostenido y otra K permite descender; recibir daño lo corta. J apunta hacia la última dirección de vuelo. El baile ofensivo y el reflejo duran como máximo 6 s; la protección inicial solo 0,2 s. Reflejar un disparo durante esa apertura recupera 0,9 s de recarga, una vez por baile." },
ohana: { name: "Guardianes Ohana", key: "L", cd: 7200, color: "#ffd36a", desc: "Guardianes que te acompañan durante 4–5 s. Atacan a los enemigos que entran en su radio y curan al acertar. Los pétalos amplían su alcance y potencia." },
plasma: { name: "Ráfaga plasma", key: "J", cd: 600, color: "#5ad1ff", desc: "Tres disparos rápidos de plasma." },
rollo: { name: "Bola saltarina 626", key: "K", cd: 1900, color: "#2f6bff", desc: "Rueda atravesando enemigos. Guíala con ←/→ y rebota contra paredes y plataformas; las formas avanzadas permiten más rebotes." },
caos: { name: "Baile extraterrestre 626", key: "L", cd: 5600, color: "#8f7bff", desc: "Baila y convoca 1–5 naves según evolución. Sus láseres buscan enemigos; los impactos recuperan vida." },
chain: { name: "Rayo en cadena", key: "J", cd: 650, color: "#ffe14a", desc: "Relámpago que salta entre enemigos (2 a 5 blancos) y marca ⚡ con stacks (máx. 3). Alterna J·K·L sin repetir para cargar la Sobrecarga." },
blink: { name: "Chispazo", key: "K", cd: 1700, color: "#fff3a0", desc: "Paso de relámpago: cruza de 145 a 240 px con estela dañina; cruzando un marcado sube su marca ⚡." },
storm: { name: "Tormenta dirigida", key: "L", cd: 6000, color: "#ff5ad8", desc: "Tormenta dirigida: 1–5 rayos por descarga; sobre un marcado consume su marca ⚡ con ×1,15/1,30/1,45 según stacks." },
yarn: { name: "Zarpa lunar", key: "J", cd: 600, color: "#ff8ad4", desc: "Proyecta una zarpa de sueño a distancia: atraviesa enemigos una vez, sin regresar." },
purr: { name: "Ronroneo", key: "K", cd: 2400, color: "#ffb6e4", desc: "Ronroneo que duerme enemigos y cura: su alcance crece de 320 a 600 con las evoluciones." },
bubble:{name:"Perla de espuma",key:"J",cd:700,color:"#a5e6ed",desc:"J siembra perlas: si no impactan se anclan como luces (máx. 5, 7 s). Recoger una cura +2 y devuelve 1 s de K."},
tideguard:{name:"Corriente amable",key:"K",cd:3200,color:"#b8f0dc",desc:"K arrastra tus perlas y empuja enemigos en cono; cura más cuantas perlas te toquen. Contra una pared, aturde."},
tidestars:{name:"Estrellas de marea",key:"L",cd:6000,color:"#d6c2ee",desc:"L detona tus perlas ancladas en cadena; detonar 3 o más activa MAREA ALTA (+50 % y cura). Sin perlas, estrellas débiles."},
ninetails: { name: "Huellas de gatito", key: "L", cd: 6000, color: "#b78bff", desc: "Huellas luminosas que salen escalonadas y persiguen enemigos." },
breath: { name: "Llamarada", key: "J", cd: 750, color: "#ff6a2a", desc: "Cono de fuego continuo a corta distancia." },
gust: { name: "Aletazo", key: "K", cd: 1800, color: "#bfefff", desc: "Ráfaga que empuja enemigos y te impulsa arriba." },
meteor: { name: "Lluvia de meteoros", key: "L", cd: 6500, color: "#ff4a20", desc: "Meteoritos de fuego caen del cielo." },
bite: { name: "Mocosaurio", key: "J", cd: 700, color: "#bafa69", desc: "Escupe babitas con ojos que buscan enemigos; conserva un mordisco cercano." },
charge: { name: "Dino Rodillo", key: "K", cd: 2200, color: "#7de66e", desc: "Desde la segunda forma rueda protegido en suelo. En el aire, {fall} acelera la caída en su capítulo: aterrizar crea una onda que abre escudos cercanos. De bebé, ↓ ya es tu pisotón y J tu mordisco a distancia." },
quake: { name: "Extinción", key: "L", cd: 6000, color: "#ffc36c", desc: "Terremoto y fósiles que anuncian dónde caerán sus impactos." },
salt: { name: "Escopetazo de sal", key: "J", cd: 600, color: "#fff3c0", desc: "Abanico de sal. En el capítulo de Frita, J durante el vuelo del géiser permite una corrección de trayectoria." },
ketchup: { name: "Charco kétchup", key: "K", cd: 2000, color: "#e23b3b", desc: "Charco que ralentiza y daña con el tiempo." },
fryer: { name: "Géiseres de aceite", key: "L", cd: 6000, color: "#ffd36a", desc: "Columnas de aceite hirviendo brotan en fila." },
pepperoni: { name: "Disco pepperoni", key: "J", cd: 620, color: "#e0402a", desc: "Disco que rebota en paredes y suelo." },
cheese: { name: "Hilo de queso", key: "K", cd: 1600, color: "#ffd84a", desc: "Te engancha a un enemigo o a la plataforma de arriba." },
oven: { name: "Horno total", key: "L", cd: 6500, color: "#ff8a2a", desc: "Ola de calor y lluvia de porciones." },
ofuda: { name: "Ping curioso", key: "J", cd: 560, color: "#4ff0c8", desc: "J analiza enemigos y rebota. En los terminales de su capítulo, prolonga una ventana AHORA cercana para poder alcanzarla. Lo analizado recibe más daño de L." },
sleeve: { name: "Escáner", key: "K", cd: 2900, color: "#7ef7e4", desc: "K: barrido de radar (300–480 px según forma) que daña, aturde y ANALIZA a todos los enemigos que toca, y borra los disparos enemigos (cortafuegos)." },
maw: { name: "Síntesis", key: "L", cd: 5800, color: "#ff7f6e", desc: "L: carga un prisma con lo aprendido y dispara un haz frontal largo. Los enemigos analizados pierden la marca, reciben daño crítico y te devuelven vida." },
gleam: { name: "Onda arcoíris", key: "J", cd: 480, color: "#ffe9a8", desc: "J: una onda de siete colores nace del cuerno y atraviesa hasta tres enemigos." },
gallop: { name: "Prrrf arcoíris", key: "K", cd: 1400, color: "#f2c1ff", desc: "K: toma impulso, suelta una nube arcoíris y galopa. Su estela dura 3 s y daña a los enemigos que la pisan." },
rainbow: { name: "Corona de los Siete Cuernos", key: "L", cd: 5600, color: "#fff6c8", desc: "L: siete cuernos curvos siguen el borde de la onda real, con tres arcos iris de nácar." },
};

const YOMI_LANTERN_DEFS = Object.freeze({
  ofuda: Object.freeze({ name: "Ofuda del farol", color: "#ffcb91", desc: "Lanza sellos de papel que marcan al enemigo. Las formas altas tiran más ofudas y rebotan a otro blanco." }),
  sleeve: Object.freeze({ name: "Campanada guardiana", color: "#ffd279", desc: "Una campana de farol daña, aturde y cura. El radio crece con la forma y apaga disparos hostiles cercanos." }),
  maw: Object.freeze({ name: "Juicio del farol", color: "#ffb35c", desc: "Tras una carga visible, el farol dispara un haz. Los enemigos marcados reciben más daño y la marca se consume." }),
});

export function abilityDef(id, heroId, form = 0) {
  const base = ABILITY_DEFS[id];
  if (!base) return null;
  const def = heroId === "yomi" && YOMI_LANTERN_DEFS[id] ? { ...base, ...YOMI_LANTERN_DEFS[id] } : base;
  // Sin forma conocida se asume bebé: el texto nunca promete una tecla bloqueada.
  return def.desc?.includes('{fall}') ? { ...def, desc: renderKeyTokens(def.desc, form) } : def;
}
