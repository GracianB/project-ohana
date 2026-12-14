import test from 'node:test';
import assert from 'node:assert/strict';
import {COOPERATIVE_ENCOUNTERS, cooperativeEncounter, cooperativeEncounterStep} from '../systems/cooperative-encounters.js';

test('maps the five authored patterns to official World 1 rooms', () => {
  assert.equal(COOPERATIVE_ENCOUNTERS.length, 5);
  assert.deepEqual(COOPERATIVE_ENCOUNTERS.map(item => item.roomId), ['w1-kilo','w1-pizza','w1-dino','w1-cat','w1-yomi']);
  for (const encounter of COOPERATIVE_ENCOUNTERS) {
    assert.equal(encounter.steps.length, 2);
    assert.ok(encounter.title.length > 10);
    assert.ok(encounter.memoryLight);
    assert.ok(encounter.steps.every(step => step.hero && step.partner && step.action));
  }
});

test('requires the authored hero, form, room and companion without mutating state', () => {
  const id = 'family-footstep';
  const before = JSON.stringify(COOPERATIVE_ENCOUNTERS);
  assert.equal(cooperativeEncounter(id).steps[0].form, 4);
  assert.equal(cooperativeEncounterStep(id, 0, {roomId:'w1-dino', hero:'dino', form:4, partnerPresent:false}).reason, 'partner-missing');
  const success = cooperativeEncounterStep(id, 0, {roomId:'w1-dino', hero:'dino', form:4, partnerPresent:true});
  assert.equal(success.ok, true);
  assert.equal(success.nextStep, 1);
  assert.equal(success.memoryEvent, null);
  assert.equal(cooperativeEncounterStep(id, 0, {roomId:'w1-dino', hero:'dino', form:4, partnerPresent:true}).nextStep, 1);
  assert.equal(JSON.stringify(COOPERATIVE_ENCOUNTERS), before);
});

test('emits an official constellation-light event only after the final step', () => {
  const result = cooperativeEncounterStep('family-pause', 1, {roomId:'w1-yomi', hero:'yomi', form:4, partnerPresent:true});
  assert.deepEqual(result.memoryEvent, {type:'family-light', id:'yomi', source:'family-pause'});
  assert.equal(cooperativeEncounterStep('missing', 0).ok, false, 'unknown encounters must not be actionable');
});
