import test from 'node:test';import assert from 'node:assert/strict';
import {createAstralGhost,ASTRAL_MISSIONS,ASTRAL_PATHS,astralMission,astralSatisfied,astralProgress,createAstralExpedition,createAstralGuide,astralInput,createAstralPassportVerifier,ASTRAL_PASSPORT_LIMIT,createAstralEchoVerifier,ASTRAL_ECHO_LIMIT,ASTRAL_GUEST_CAPACITY} from '../systems/astral-odyssey.js';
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

const verifyEcho=json=>{const v=createAstralEchoVerifier(json);let p;do{p=v.step(600);}while(!p.done);return p.token;};
const echoJSON=(id,masks,extra={})=>JSON.stringify({v:1,engine:'astral-v900-1',kind:'shared-echo',id,masks,...extra});
test('Ecos viajeros: all ten verified guest echoes remain separate from mission progression',()=>{
 const e=createAstralExpedition();
 for(const m of ASTRAL_MISSIONS){
  const route=guide(m.id);assert.ok(route.found);
  const token=verifyEcho(echoJSON(m.id,route.masks,{ticks:1,health:999999}));
  const guest=e.importEcho(token);
  assert.equal(guest.ticks,route.masks.length);assert.equal(e.guest(m.id),guest);
  assert.ok(Object.isFrozen(guest.masks));
  assert.equal(e.best(m.id),null);assert.equal(e.exportEcho(m.id),null);
  const ghost=createAstralGhost(m.id,guest.masks);
  for(let i=0;i<guest.ticks;i++)ghost.step();
  assert.ok(astralSatisfied(m,ghost.scene));assert.equal(e.observe(ghost.scene),null);
 }
 assert.equal(e.summary().completed,0);assert.equal(e.available('zenith'),false);
 assert.equal(e.status('tide-1').attempts,0);assert.deepEqual(e.passport().missions,[]);
 assert.equal(e.removeEcho('zenith'),true);assert.equal(e.guest('zenith'),null);
});
test('Ecos viajeros: a shared best round-trips but never replaces a live record or passport',()=>{
 const id='tide-1',e=createAstralExpedition(),route=guide(id);
 const run=e.begin(id);for(const mask of route.masks){advanceBattleLab(run,astralInput(mask));e.observe(run);}
 const best=e.best(id),passport=e.passport(),json=JSON.stringify(e.exportEcho(id));
 const token=verifyEcho(json);assert.equal(e.importEcho(token).ticks,best.length);
 assert.equal(e.best(id),best);assert.deepEqual(e.passport(),passport);
 e.begin(id);assert.throws(()=>e.importEcho(token),/activo/);assert.equal(e.removeEcho(id),false);e.abandon();
 assert.throws(()=>e.importEcho({id}),/no verificado/);assert.equal(e.removeEcho(id),true);
 assert.equal(e.best(id),best);assert.deepEqual(e.passport(),passport);
});
test('Ecos viajeros: reject malformed, incompatible, incomplete and trailing inputs without replacing guest',()=>{
 const id='tide-1',route=guide(id),e=createAstralExpedition();
 const original=e.importEcho(verifyEcho(echoJSON(id,route.masks)));
 for(const bad of [
  '{',echoJSON('unknown',[0]),echoJSON(id,[]),echoJSON(id,[64]),echoJSON(id,[null]),
  echoJSON(id,[0]),echoJSON(id,[...route.masks,0]),echoJSON(id,route.masks,{v:2}),
  echoJSON(id,route.masks,{engine:'wrong'}),echoJSON(id,route.masks,{kind:'passport'}),
  ' '.repeat(ASTRAL_ECHO_LIMIT+1)
 ])assert.throws(()=>verifyEcho(bad));
 const cancelled=createAstralEchoVerifier(echoJSON(id,route.masks));assert.throws(()=>cancelled.step(601),RangeError);
 cancelled.cancel();assert.equal(cancelled.step().cancelled,true);
 const failed=createAstralEchoVerifier(echoJSON(id,[0]));assert.throws(()=>failed.step());assert.throws(()=>failed.step());
 assert.throws(()=>createAstralGhost(id,[64]),RangeError);
 assert.equal(e.guest(id),original);assert.equal(e.summary().completed,0);
});

test('Ecos viajeros, colección: exact-input duplicates, capacity, ordering, selection and removal',()=>{
 const e=createAstralExpedition(),id='tide-1',route=guide(id),entries=[];
 // Produce distinct real routes by delaying at the initial position. Observe the first goal at each tick.
 for(let delay=0;delay<=ASTRAL_GUEST_CAPACITY;delay++){
  const run=createBattleLab(astralMission(id));
  for(let i=0;i<delay;i++)advanceBattleLab(run,{});
  for(const mask of route.masks){
   advanceBattleLab(run,astralInput(mask));if(astralSatisfied(astralMission(id),run))break;
  }
  assert.ok(astralSatisfied(astralMission(id),run));
  const token=verifyEcho(echoJSON(id,run.inputs));
  if(delay===ASTRAL_GUEST_CAPACITY){assert.throws(()=>e.importEcho(token),/llena/);break;}
  entries.push(e.importEcho(token));
 }
 assert.equal(e.guestList(id).length,ASTRAL_GUEST_CAPACITY);
 assert.deepEqual(e.guestList(id).map(v=>v.ticks),entries.map(v=>v.ticks).sort((a,b)=>a-b));
 assert.equal(e.importEcho(verifyEcho(echoJSON(id,entries[0].masks))),entries[0]);
 assert.equal(e.guest(id),entries[0]);assert.equal(e.selectEcho(id,entries[3].key),true);
 assert.equal(e.guest(id),entries[3]);assert.equal(e.selectEcho(id,999999),false);
 e.begin(id);assert.equal(e.selectEcho(id,entries[0].key),false);assert.equal(e.removeEcho(id),false);e.abandon();
 assert.equal(e.removeEcho(id),true);assert.equal(e.guestList(id).length,4);assert.equal(e.guest(id),entries[0]);
 assert.ok(Object.isFrozen(e.guestList(id)));assert.equal(e.summary().completed,0);
});
