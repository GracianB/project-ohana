import {ROSTER} from '../characters/roster.js';

// Authored family presence: content only. Rendering, input, memory and save stay
// owned by the official camp, encounter and constellation systems.
const PRESENCE = {
  kilo: {line:'Kilo tararea el final; Stitcho propone una nota nueva. Kilo la llama maravillosa antes de oírla.', forms:['La nota cabe en tus dos patas.','Ahora puedes llevar el compás sin correr.','El estribillo ya tiene sitio para otra voz.','Una forma grande; un acorde pequeño.','La flor solar también sabe guardar silencio.']},
  stitcho: {line:'Stitcho gira el mapa para orientarlo al revés; Kilo señala que también ha girado la isla.', forms:['La ruta empieza a tu medida.','Dos saltos bastan para cambiar de plan.','El atajo funciona mejor con compañía.','Nébula dibuja un camino que aún no existe.','Has encontrado un borde nuevo del mapa.']},
  chispin: {line:'Chispín cuenta hasta tres, se ríe en el dos y culpa al trueno de hacerle cosquillas.', forms:['Una chispa pequeña también tiene nombre.','La luz no tiene que ganar una carrera.','El trueno aprende a esperar su turno.','La tormenta se queda dentro de la palma.','Brillas sin tener que despertar la isla.']},
  cat: {line:'Michicornio abre su escondite secreto. Caben los doce; el secreto no tanto.', forms:['La huella es tuya; el escondite, compartido.','Las alas descubren un tejado distinto.','Nadie te ve detrás de esa piedrita. Casi.','El salto puede ser una invitación, no una fuga.','El espectro deja la puerta entreabierta.']},
  dragon: {line:'Dragón prueba el aire antes de la fogata; Pizza pregunta si puede templar una galleta. Dragón acepta.', forms:['Un suspiro tibio basta por ahora.','Las alas preguntan antes de abrirse.','El vuelo empieza escuchando el viento.','La llama espera a que alguien diga sí.','Hasta el cielo cabe en un gesto suave.']},
  dino: {line:'Dino deja una huella diminuta junto a la suya. Frita la llama un aparcamiento estupendo.', forms:['Cada paso puede ser diminuto.','El suelo te oye aunque no lo sacudas.','La roca se mueve cuando tú lo decides.','Tu sombra hace un puente sin empujar.','El coloso cabe en una pausa.']},
  frita: {line:'Frita anuncia última vuelta. Pizza ya tiene merienda preparada para la sexta.', forms:['Hoy no hace falta llegar primera.','La vuelta puede acabar en saludo.','Dejas sitio en la pista.','El impulso también sirve para volver.','La meta puede ser la mesa de meriendas.']},
  pizza: {line:'Pizza cuenta doce platos. Frita se sienta primero; Pizza dice que era una prueba de velocidad.', forms:['La porción pequeña también es para ti.','El queso se estira, pero no separa.','La silla llega antes que el menú.','Guardas algo para quien aún viene.','El ingrediente secreto es dejar elegir.']},
  yomi: {line:'Yomi apaga el farol para escuchar; Chispín pregunta si los relámpagos también tienen botón.', forms:['La lumbre no necesita vigilar.','El farol ilumina sin interrogar.','La guardiana también puede pedir ayuda.','La custodia deja una salida abierta.','Tu luz no decide el camino de nadie.']},
  cuerno: {line:'Cuerno ensaya una reverencia sin público; Nácar aplaude con una ola y Cuerno finge que era brisa.', forms:['El destello se queda bajito.','La aurora no espera aplausos.','El galope cabe en un paso tranquilo.','La luz puede señalar, no mandar.','El eclipse es un escondite elegante.']},
  nacar: {line:'Nácar deja dos corrientes, de ida y vuelta. Stitcho elige la de vuelta y anuncia que era la ruta secreta.', forms:['La gota puede quedarse un rato.','La brújula tiene dos hogares.','La corriente no te lleva sola.','La aurora también sabe volver.','El abismo no te pide despedirte.']},
  ia: {line:'IA guarda una pregunta sin etiqueta. Stitcho intenta archivar el silencio en cosas que quizá eran galletas.', forms:['El campo vacío es una respuesta posible.','Dos señales no son la misma historia.','La pregunta se conserva sin cerrarse.','Pides permiso antes de archivar.','El silencio no necesita una categoría.']}
};

const rosterIds = new Set(ROSTER.map(hero => hero.id));
for (const id of Object.keys(PRESENCE)) {
  if (!rosterIds.has(id) || PRESENCE[id].forms.length !== 5) throw new Error(`Invalid family presence data: ${id}`);
}

export const FAMILY_PRESENCE = Object.freeze(Object.fromEntries(
  ROSTER.map(hero => [hero.id, Object.freeze({
    heroId: hero.id,
    name: hero.name,
    line: PRESENCE[hero.id].line,
    forms: Object.freeze(PRESENCE[hero.id].forms.map((text, form) => Object.freeze({form, text})))
  })])
));

export function familyPresence(heroId, form = 0) {
  const profile = FAMILY_PRESENCE[heroId];
  if (!profile) return null;
  const index = Math.max(0, Math.min(4, Math.round(Number(form) || 0)));
  return {heroId, name: profile.name, line: profile.line, form: index, text: profile.forms[index].text};
}

export function familyPresenceCoverage() {
  return ROSTER.map(hero => ({heroId: hero.id, forms: FAMILY_PRESENCE[hero.id].forms.length}));
}

const PRESENCE_STATES = Object.freeze({
  kilo: ['cast','victory','glide','victory','cast'], stitcho: ['run','jump','cast','run','victory'],
  chispin: ['cast','jump','run','cast','victory'], cat: ['run','glide','cast','jump','victory'],
  dragon: ['glide','cast','victory','glide','cast'], dino: ['victory','run','jump','victory','victory'],
  frita: ['jump','run','victory','jump','run'], pizza: ['victory','run','cast','jump','victory'],
  yomi: ['cast','idle','cast','victory','cast'], cuerno: ['glide','run','cast','victory','glide'],
  nacar: ['glide','cast','run','glide','victory'], ia: ['cast','idle','cast','victory','cast']
});

// Renderer adapter: only selects an existing action channel. It never moves an
// actor, changes hitboxes, or grants progression.
export function familyPresenceBeat(heroId, form = 0, tick = 0) {
  const profile = FAMILY_PRESENCE[heroId];
  if (!profile) return null;
  const index = Math.max(0, Math.min(4, Math.round(Number(form) || 0)));
  return Object.freeze({heroId, form:index, state:PRESENCE_STATES[heroId]?.[index] || 'victory', text:profile.forms[index].text, line:profile.line, tick:Number(tick) || 0});
}
