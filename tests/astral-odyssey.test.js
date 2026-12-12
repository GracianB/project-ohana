import test from 'node:test';import assert from 'node:assert/strict';
import {createAstralGhost,ASTRAL_MISSIONS,ASTRAL_PATHS,astralMission,astralSatisfied,astralProgress,createAstralExpedition,createAstralGuide,astralInput,createAstralPassportVerifier,ASTRAL_PASSPORT_LIMIT} from '../systems/astral-odyssey.js';
import {createBattleLab,advanceBattleLab,battleSnapshot} from '../systems/quimera-observatory-battle.js';
const guide=id=>{const g=createAstralGuide(id);let r;do{r=g.step(600);}while(!r.done);return r;};
test('ten missions, three independent paths and one final convergence form a closed DAG',()=>{
 assert.equal(ASTRAL_MISSIONS.length,10);assert.equal(new Set(ASTRAL_MISSIONS.map(m=>m.id)).size,10);
 assert.deepEqual(ASTRAL_PATHS.map(p=>ASTRAL_MISSIONS.filter(m=>m.path===p.id).length),[3,3,3]);
 const e=createAstralExpedition();assert.deepEqual(ASTRAL_MISSIONS.filter(m=>e.available(m.id)).map(m=>m.id),['aurora-1','tide-1','ember-1']);
 assert.throws(()=>e.begin('zenith'),/cerrada/);assert.throws(()=>e.begin('unknown'),/cerrada/);
 assert.equal(astralMission('unknown'),null);
});
test('all ten contracts have real input-only solutions and exact replay; unlock the zenith only after three routes',()=>{
 const expedition=createAstralExpedition();
 for(const m of ASTRAL_MISSIONS){
  assert.ok(expedition.available(m.id),m.id);
  const proof=guide(m.id);assert.ok(proof.found,'no real solution found for '+m.id);
  const demo=createBattleLab(m);
  for(const mask of proof.masks)advanceBattleLab(demo,astralInput(mask));
  assert.ok(astralSatisfied(m,demo));assert.deepEqual(battleSnapshot(demo),proof.snapshot);
  assert.equal(expedition.observe(demo),null,'demonstration cannot award progression');
  const actual=expedition.begin(m.id);let receipt;
  for(const mask of proof.masks){advanceBattleLab(actual,astralInput(mask));receipt=expedition.observe(actual)||receipt;}
  assert.ok(receipt?.new,m.id);assert.equal(expedition.observe(actual),null);assert.ok(expedition.status(m.id).completed);
  assert.ok(astralProgress(m,actual).every(g=>g.done));
  console.log('ASTRAL PROOF',JSON.stringify({id:m.id,ticks:actual.ticks,health:receipt.receipt.health,metrics:receipt.receipt.metrics}));
 }
 assert.equal(expedition.summary().completed,10);assert.equal(expedition.summary().zenith,true);
});
test('aborted, wrong, unfinished and foreign attempts cannot award stars',()=>{
 const e=createAstralExpedition(),run=e.begin('tide-1'),other=createBattleLab({difficulty:'apprentice'});
 assert.equal(e.observe(other),null);assert.equal(e.observe(run),null);e.abandon();assert.equal(e.observe(run),null);
 assert.equal(e.status('tide-1').attempts,1);assert.equal(e.summary().completed,0);
 const g=createAstralGuide('tide-1');assert.throws(()=>g.step(601),RangeError);g.cancel();assert.equal(g.step().cancelled,true);
 assert.throws(()=>astralInput(64),RangeError);
});

test('passport reconstructs real receipts, preserves current stars and rejects invalid imports atomically',()=>{
 const e=createAstralExpedition(),p=guide('tide-1'),run=e.begin('tide-1');
 for(const mask of p.masks){advanceBattleLab(run,astralInput(mask));e.observe(run);}
 const data=JSON.stringify(e.passport()),v=createAstralPassportVerifier(data);let r;
 do{r=v.step(7);}while(!r.done);
 const restored=createAstralExpedition();assert.equal(restored.restoreVerified(r.token),1);
 assert.equal(restored.status('tide-1').receipt.origin,'passport');assert.equal(restored.status('tide-1').attempts,0);
 assert.equal(restored.available('tide-2'),true);assert.equal(restored.available('zenith'),false);
 assert.equal(restored.restoreVerified(r.token),0);assert.deepEqual(restored.passport(),e.passport());
 assert.throws(()=>restored.restoreVerified({count:1}),/no verificado/);
 const active=restored.begin('tide-2');assert.throws(()=>restored.restoreVerified(r.token),/activo/);restored.abandon();
 for(const bad of [
  {v:2,engine:'astral-v900-1',missions:[]},
  {v:1,engine:'astral-v900-1',missions:[{id:'zenith',masks:[0]}]},
  {v:1,engine:'astral-v900-1',missions:[{id:'tide-1',masks:[64]}]},
  {v:1,engine:'astral-v900-1',missions:[{id:'tide-1',masks:[0]}]},
  {v:1,engine:'astral-v900-1',missions:[{id:'tide-1',masks:[...p.masks,0]}]}
 ]){
  assert.throws(()=>{const q=createAstralPassportVerifier(JSON.stringify(bad));let z;do{z=q.step(600);}while(!z.done);});
 }
 assert.throws(()=>createAstralPassportVerifier(' '.repeat(ASTRAL_PASSPORT_LIMIT+1)),RangeError);
 assert.equal(restored.summary().completed,1);assert.equal(restored.status('tide-1').receipt.origin,'passport');
});
test('a rival can finish every mission without advancing the live player',()=>{
 const expedition=createAstralExpedition();
 for(const m of ASTRAL_MISSIONS){
  const route=guide(m.id),ghost=createAstralGhost(m.id,route.masks,true);
  for(let i=0;i<=route.masks.length;i++)ghost.step();
  assert.deepEqual(battleSnapshot(ghost.scene),route.snapshot);
  assert.equal(expedition.observe(ghost.scene),null);
  assert.equal(expedition.best(m.id),null);
 }
 assert.equal(expedition.summary().completed,0);
});
test('only faster live runs replace the rival, leaving the passport unchanged',()=>{
 const id='tide-1',route=guide(id),e=createAstralExpedition();
 function play(delay){
  const run=e.begin(id);
  for(let i=0;i<delay;i++)advanceBattleLab(run,{});
  for(const mask of route.masks){
   advanceBattleLab(run,astralInput(mask));
   const won=e.observe(run);if(won)return won;
  }
 }
 assert.ok(play(10).new);
 const original=e.passport();
 assert.ok(play(0).record);
 assert.equal(play(5).record,false);
 assert.equal(e.best(id).length,route.masks.length);
 assert.ok(Object.isFrozen(e.best(id)));
 assert.deepEqual(e.passport(),original);
 assert.equal(e.next(id).id,'tide-2');
});
