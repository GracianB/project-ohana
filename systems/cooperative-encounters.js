import {WORLD1_IDS, WORLD1_THEMES} from './world1-rooms.js';
import {FAMILY_STARS} from './family-constellation-story.js';

// Selective rescue of HOME riddles. These are encounter authoring records only:
// World 1 owns rooms, input, progression, save and rendering.
// resonances: borrowed-L kinds (family-duets) that answer this gesture. The
// authored partner's kind is always one of them; every step also admits a
// different companion, but no kind resonates with every encounter, so the
// choice matters without ever becoming a universal key.
const ENCOUNTERS = [
  {id:'family-echo', pattern:'escucha y respuesta', roomId:'w1-kilo', seal:'serenata', title:'La nota bajo la arena', memoryLight:'kilo', steps:[
    {hero:'kilo', form:0, partner:'stitcho', action:'listen', resonances:['chaos','tails'], prompt:'Deja una pausa y escucha la nota del claro.'},
    {hero:'kilo', form:2, partner:'stitcho', action:'echo', resonances:['chaos','storm'], prompt:'Devuelve el pulso cuando Stitcho termine.'}
  ]},
  {id:'family-table', pattern:'ruta compartida', roomId:'w1-pizza', seal:'reparto', title:'La mesa para quien falta', memoryLight:'pizza', steps:[
    {hero:'pizza', form:0, partner:'frita', action:'make-space', resonances:['geyser','ohana'], prompt:'Deja una silla junto a la mesa.'},
    {hero:'pizza', form:1, partner:'frita', action:'share-wait', resonances:['geyser','maw'], prompt:'Completa el recorrido sin convertirlo en una carrera.'}
  ]},
  {id:'family-footstep', pattern:'peso y cuidado', roomId:'w1-dino', seal:'pisotones', title:'La huella que no asusta', memoryLight:'dino', steps:[
    {hero:'dino', form:4, partner:'dragon', action:'listen-under-weight', resonances:['meteor','ohana'], prompt:'Reparte el peso sobre la placa fósil.'},
    {hero:'dino', form:4, partner:'dragon', action:'warm-air', resonances:['meteor','rainbow'], prompt:'Templa el aire; no uses fuego sobre la huella.'}
  ]},
  {id:'family-reflection', pattern:'observación y reflejo', roomId:'w1-cat', seal:'medusas', title:'La luz que no se persigue', memoryLight:'cat', steps:[
    {hero:'cat', form:4, partner:'nacar', action:'find-reflection', resonances:['tails','maw'], prompt:'Observa el reflejo desde el agua, sin perseguirlo.'},
    {hero:'cat', form:4, partner:'cuerno', action:'hold-reflection', resonances:['rainbow','tails'], prompt:'Sostén una línea tenue para que el reflejo permanezca.'}
  ]},
  {id:'family-pause', pattern:'sincronía entre héroes', roomId:'w1-yomi', seal:'sincronia', title:'La pregunta antes del relámpago', memoryLight:'yomi', steps:[
    {hero:'yomi', form:2, partner:'chispin', action:'leave-space', resonances:['storm','chaos'], prompt:'Espera a que la señal termine antes de responder.'},
    {hero:'yomi', form:4, partner:'ia', action:'keep-pause', resonances:['maw','rainbow'], prompt:'Conserva la pausa compartida, no una respuesta definitiva.'}
  ]}
];

const roomIds = new Set(WORLD1_IDS);
const starIds = new Set(FAMILY_STARS.map(star => star.id));
for (const encounter of ENCOUNTERS) {
  if (!roomIds.has(encounter.roomId) || WORLD1_THEMES[encounter.roomId.slice(3)]?.seal !== encounter.seal) {
    throw new Error(`Invalid cooperative encounter room: ${encounter.id}`);
  }
  if (!starIds.has(encounter.memoryLight) || encounter.steps.length !== 2) throw new Error(`Invalid cooperative encounter: ${encounter.id}`);
}

for (const encounter of ENCOUNTERS) {
  for (const step of encounter.steps) {
    if (!Array.isArray(step.resonances) || !step.resonances.length || step.resonances.some(kind => typeof kind !== 'string' || !kind)) {
      throw new Error(`Invalid cooperative encounter resonance: ${encounter.id}`);
    }
  }
}

export const COOPERATIVE_ENCOUNTERS = Object.freeze(ENCOUNTERS.map(encounter => Object.freeze({
  ...encounter,
  steps: Object.freeze(encounter.steps.map(step => Object.freeze({...step, resonances: Object.freeze([...step.resonances])})))
})));

export function cooperativeEncounter(id) {
  return COOPERATIVE_ENCOUNTERS.find(encounter => encounter.id === id || encounter.roomId === id) || null;
}

export function cooperativeEncounterStep(id, stepIndex, context = {}) {
  const encounter = cooperativeEncounter(id);
  const step = encounter?.steps[Number(stepIndex)];
  if (!encounter || !step) return {ok:false, reason:'unknown-step'};
  if (context.roomId !== encounter.roomId) return {ok:false, reason:'wrong-room', hint:`Este encuentro pertenece a ${encounter.roomId}.`};
  if (context.hero !== step.hero) return {ok:false, reason:'wrong-hero', hint:step.prompt};
  if (Number(context.form) !== step.form) return {ok:false, reason:'wrong-form', hint:step.prompt};
  // A named companion must either be the authored partner or bring a
  // borrowed L whose kind resonates with this gesture. Callers that only
  // know a companion is present keep the legacy partnerPresent contract.
  const authorized = context.partnerId !== undefined
    ? context.partnerId === step.partner || (typeof context.partnerKind === 'string' && step.resonances.includes(context.partnerKind))
    : context.partnerPresent === true;
  if (!authorized) return {ok:false, reason:'partner-missing', hint:`Necesitas a ${step.partner} para completar este gesto.`};
  return {
    ok:true,
    id:encounter.id,
    step:Number(stepIndex),
    partner:context.partnerId || step.partner,
    authoredPartner:context.partnerId === undefined || context.partnerId === step.partner,
    nextStep:Number(stepIndex) + 1 < encounter.steps.length ? Number(stepIndex) + 1 : null,
    memoryEvent:Number(stepIndex) + 1 === encounter.steps.length ? {type:'family-light', id:encounter.memoryLight, source:encounter.id} : null
  };
}
