import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD1_FLOOR, WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {enterWorld1, interactCooperativeEncounter, cooperativeEncounterObjective} from '../systems/world1-play.js';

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
