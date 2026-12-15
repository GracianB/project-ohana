import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD1_FLOOR, WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {enterWorld1, interactCooperativeEncounter, cooperativeEncounterObjective, world1NextObjective} from '../systems/world1-play.js';
import {readFamilyMemory, FAMILY_MEMORY_KEY} from '../systems/family-memory.js';
import {packSave, unpackSave} from '../systems/save.js';
import {ROSTER} from '../characters/roster.js';

function gameForKilo() {
  const room = WORLD1_ROOMS['w1-kilo'];
  let saves = 0;
  const events = [];
  const hints = [];
  const g = {
    roomId: room.id, roomDef: {...room}, reduceMotion: true, world1Seals: ['kilo'], world1Visited: {},
    world1Stations: {}, secrets: {}, player: {id:'kilo', dead:false, facing:1, evo:0, x:0, y:WORLD1_FLOOR-40, w:28, h:40, grounded:true, vx:0, vy:0, health:80, maxHealth:100, xp:0},
    nums:{add:(x,y,text)=>hints.push(text)}, fx:{emit(){}}, onWorld1Beat:(kind,id)=>events.push([kind,id]), save:()=>{saves++;}
  };
  enterWorld1(g);
  return {g, events, hints, get saves(){return saves;}};
}

test('World 1 cooperative encounter uses real room state, companion assist and form changes', () => {
  const run = gameForKilo();
  const {g} = run;
  const objective = cooperativeEncounterObjective(g);
  assert.equal(objective.label, 'La nota bajo la arena');
  assert.match(objective.action, /STITCHO · CAOS/);
  g.player.x = objective.x - g.player.w / 2;
  g.player._familyPresenceBeat = null;
  g._assist = {heroId:'wrong-partner', t:120};
  assert.equal(interactCooperativeEncounter(g), true);
  assert.equal(g.world1.family.step, 0);
  assert.equal(g.secrets['w1-kilo'], undefined);
  assert.equal(run.hints.at(-1), 'Necesitas a Stitcho para completar este gesto.');
  g._assist = {heroId:'stitcho', t:120};
  assert.equal(interactCooperativeEncounter(g), true);
  assert.equal(g.world1.family.step, 1);
  assert.equal(g.player._familyPresenceBeat.state, 'cast');
  assert.equal(g._familyDuet?.hero, 'kilo');
  assert.equal(g._assist?.heroId, 'stitcho');
  g.player.evo = 2;
  assert.equal(interactCooperativeEncounter(g), true);
  assert.equal(g.world1.family.done, true);
  assert.deepEqual(g.secrets['w1-kilo'], ['family:family-echo']);
  assert.deepEqual(run.events, [['family','kilo']]);
  assert.equal(run.saves, 2);
  assert.equal(interactCooperativeEncounter(g), false, 'completed encounter is not actionable again');
  assert.deepEqual(g.secrets['w1-kilo'], ['family:family-echo']);
  assert.equal(run.saves, 2, 're-entry cannot grant another save');
});

test('World 1 family encounter honours a resonant alternative companion', () => {
  const run = gameForKilo();
  const {g} = run;
  const first = cooperativeEncounterObjective(g);
  assert.match(first.action, /STITCHO · CAOS/);
  assert.match(first.action, /o a Michicornio/, 'the first gesture offers a resonant alternative by name');
  g.player.x = first.x - g.player.w / 2;
  g.player._familyPresenceBeat = null;

  g._assist = {heroId:'dragon', t:120};
  assert.equal(interactCooperativeEncounter(g), true);
  assert.equal(g.world1.family.step, 0, 'a non-resonant companion cannot force the gesture');
  assert.equal(run.hints.at(-1), 'Necesitas a Stitcho para completar este gesto.');

  g._assist = {heroId:'stitcho', t:120};
  assert.equal(interactCooperativeEncounter(g), true);
  assert.equal(g.world1.family.step, 1);
  assert.equal(g.world1.family.partner, 'stitcho');

  const second = cooperativeEncounterObjective(g);
  assert.match(second.action, /o a Chispín/, 'the echo may be answered by a different companion');

  g.player.evo = 2;
  g._assist = {heroId:'chispin', t:120};
  assert.equal(interactCooperativeEncounter(g), true);
  assert.equal(g.world1.family.done, true);
  assert.equal(g.world1.family.partner, 'chispin', 'the encounter remembers who actually answered');
  assert.equal(g._assist?.heroId, 'chispin', 'the chosen companion\u2019s real duet is the one performed');
  assert.equal(g._familyDuet?.ally, 'chispin');
  assert.deepEqual(g.secrets['w1-kilo'], ['family:family-echo'], 'the shared memory persists through the existing secret');
  assert.ok(run.hints.at(-1).includes('Chispín'), 'the final celebration names the chosen companion');
  assert.equal(interactCooperativeEncounter(g), false, 'completed encounter stays completed');
});

test('returning to a remembered room greets the companion who answered', () => {
  const run = gameForKilo();
  const {g} = run;
  const values = new Map();
  const storage = {getItem:k => values.get(k) || null, setItem:(k,v) => values.set(k,v)};
  g.storage = storage;
  const objective = cooperativeEncounterObjective(g);
  g.player.x = objective.x - g.player.w / 2;
  g.player._familyPresenceBeat = null;
  g._assist = {heroId:'stitcho', t:120};
  assert.equal(interactCooperativeEncounter(g), true);
  g.player.evo = 2;
  g._assist = {heroId:'chispin', t:120};
  assert.equal(interactCooperativeEncounter(g), true);
  assert.equal(g.world1.family.done, true);
  assert.equal(readFamilyMemory(storage)?.partners?.['family-echo'], 'chispin', 'the answering companion is remembered, not only the light');

  g.player._familyPresenceBeat = null;
  enterWorld1(g);
  assert.equal(g.world1.family.done, true);
  assert.equal(g.world1.family.partner, 'chispin', 'returning re-reads who answered from the same memory');
  const back = world1NextObjective(g);
  assert.equal(back.label, 'La nota bajo la arena');
  assert.match(back.action, /Chispín respondió contigo aquí/);
  assert.equal(g.player._familyPresenceBeat?.heroId, 'kilo', 'returning carries the presence beat');
  assert.ok(run.hints.includes('El estribillo ya tiene sitio para otra voz.'), 'the authored presence line for this form is spoken on return');
  assert.deepEqual(run.events.at(-1), ['family', 'kilo'], 'returning replays the family wind-chime beat');

  const legacy = gameForKilo();
  const lg = legacy.g;
  lg.storage = {getItem:k => k === FAMILY_MEMORY_KEY ? JSON.stringify({v:1, world:1, hero:'kilo', lights:['kilo']}) : null, setItem() {}};
  lg.secrets = {'w1-kilo':['family:family-echo']};
  enterWorld1(lg);
  assert.equal(lg.world1.family.done, true);
  assert.equal(lg.world1.family.partner, null, 'older memories without a recorded answer keep no invented name');
  assert.match(world1NextObjective(lg).action, /ya brilla en la constelación/);
});

test('a completed family encounter survives the real save round trip', () => {
  const {g} = gameForKilo();
  g.secrets = {'w1-kilo':['family:family-echo', 'family:forged', 'w1-kilo-v2-trial-0']};
  const round = unpackSave(packSave(g), 'kilo');
  assert.deepEqual(round.secrets['w1-kilo'], ['family:family-echo', 'w1-kilo-v2-trial-0'],
    'earned family memories persist through the save sanitizer; forged ones do not');
});

test('remembered rooms carry the family answer inside the guiding objective', () => {
  const gameForCat = (withPartner) => {
    const room = WORLD1_ROOMS['w1-cat'];
    const hero = ROSTER.find(r => r.id === 'cat');
    const form = hero.forms[4];
    const record = {v:1, world:1, hero:'cat', lights:['cat'], ...(withPartner ? {partners:{'family-reflection':'nacar'}} : {})};
    const g = {
      roomId: room.id, roomDef: {...room}, reduceMotion: true, world1Seals: ['cat'], world1Visited: {},
      world1Stations: {}, clearedEncounters: {'w1-cat':['w1-cat-guardian']}, enemies: [],
      secrets: {'w1-cat':['family:family-reflection']},
      storage: {getItem:k => k === FAMILY_MEMORY_KEY ? JSON.stringify(record) : null, setItem() {}},
      player: {...hero, ...form, id:'cat', dead:false, facing:1, evo:4, x:100, y:WORLD1_FLOOR-form.h, w:form.w, h:form.h, grounded:true, vx:0, vy:0, health:form.hp, maxHealth:form.hp, xp:420},
      nums:{add(){}}, fx:{emit(){}}, onWorld1Beat(){}, save(){}
    };
    enterWorld1(g);
    return g;
  };

  const remembered = world1NextObjective(gameForCat(true));
  assert.match(remembered.action, /Nácar respondió aquí/, 'the room names who answered its family story');
  assert.ok(remembered.label.length && remembered.action.length > 'Nácar respondió aquí'.length, 'progression guidance stays in the same objective');

  const anonymous = world1NextObjective(gameForCat(false));
  assert.doesNotMatch(anonymous.action, /respondió aquí/, 'no recorded answer, no invented name');
});
