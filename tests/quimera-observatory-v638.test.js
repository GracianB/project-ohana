import test from 'node:test';
import assert from 'node:assert/strict';
import {REHEARSAL_SCENARIOS,createRehearsal,advanceRehearsal,rehearsalSnapshot,REHEARSAL_LIMIT,rehearsalTape,openRehearsalTape,advanceRehearsalTape,createRehearsalScrubber} from '../systems/quimera-observatory-v638.js';
import {FUSION_PHASE_ATTACKS,FUSION_SPECIALS} from '../systems/fusion-boss.js';
import {WORLD1_ARENA as A,WORLD1_FLOOR as F} from '../systems/world1-rooms.js';
test('observatory covers every authored phase/attack pair and every special, without duplicate IDs',()=>{
 assert.equal(REHEARSAL_SCENARIOS.length,29);
 assert.equal(new Set(REHEARSAL_SCENARIOS.map(s=>s.id)).size,29);
 for(const [phase,ids] of Object.entries(FUSION_PHASE_ATTACKS))for(const id of ids)assert.ok(REHEARSAL_SCENARIOS.some(s=>s.id===phase+'-'+id));
 for(const [phase,s] of Object.entries(FUSION_SPECIALS))assert.ok(REHEARSAL_SCENARIOS.some(x=>x.phase===Number(phase)&&x.special===s.id));
 assert.throws(()=>createRehearsal('forged'),RangeError);
});
for(const scenario of REHEARSAL_SCENARIOS)test('isolated production pattern · '+scenario.id,()=>{
 const a=createRehearsal(scenario.id),b=createRehearsal(scenario.id,{reduceMotion:true});
 assert.equal(a.game.boss.phase,scenario.phase);
 assert.equal(a.game.boss._fusion.attack,scenario.attack||null);
 assert.equal(a.game.boss._fusion.special?.id||null,scenario.special||null);
 assert.equal(a.game.boss._fusion.mode,scenario.special?'special':'warn');
 const originalHp=a.game.boss.hp;
 for(let i=0;i<REHEARSAL_LIMIT&&!a.finished;i++){
  const input={left:i%180<70,right:i%180>=110,jump:i%95<4};
  advanceRehearsal(a,input);advanceRehearsal(b,input);
  assert.deepEqual(rehearsalSnapshot(a),rehearsalSnapshot(b));
  const p=a.game.player;
  assert.ok(p.x>=A.left&&p.x+p.w<=A.right&&p.y+p.h<=F);
  assert.ok(Number.isFinite(p.x)&&Number.isFinite(p.y));
 }
 const result=rehearsalSnapshot(a);
 assert.equal(result.finished,true);assert.equal(result.timedOut,false);
 assert.equal(result.shots,0);assert.equal(a.game.boss.hp,originalHp);assert.equal(a.game.player.health,100);
 assert.equal(a.game.world1Won,undefined);
 assert.ok(Object.values(a.game.boss._fusion.used).reduce((x,y)=>x+y,0)<=1,'no second attack');
 const tape=rehearsalTape(a),replay=openRehearsalTape(tape,{reduceMotion:true});
 assert.ok(Object.isFrozen(tape)&&Object.isFrozen(tape.masks));
 assert.equal(tape.masks.length,result.ticks);
 while(!replay.finished)advanceRehearsalTape(replay,tape);
 assert.deepEqual(rehearsalSnapshot(replay),result,'actual replay reproduces every outcome');
 assert.deepEqual(replay.timeline,a.timeline,'identical warning and impact timeline');
 assert.deepEqual(replay.path,a.path,'identical movement on every tick');
 const scrub=createRehearsalScrubber(tape);
 for(const tick of [result.ticks,1,Math.floor(result.ticks/2),2,result.ticks]){
  const frame=scrub.seek(tick),pos=frame.game.player;
  assert.equal(frame.ticks,tick);assert.deepEqual(frame.path.at(-1),a.path[tick-1]);
  assert.equal(pos.x+pos.w/2,a.path[tick-1].x);
 }
 assert.throws(()=>scrub.seek(0),RangeError);assert.throws(()=>scrub.seek(result.ticks+1),RangeError);
 advanceRehearsal(a,{right:true});assert.deepEqual(rehearsalSnapshot(a),result);
});
test('real lightning punishes standing still; escaping the marked columns earns a clean rehearsal',()=>{
 const still=createRehearsal('1-rayos'),move=createRehearsal('1-rayos');
 while(!still.finished)advanceRehearsal(still);
 while(!move.finished)advanceRehearsal(move,{left:move.ticks<15});
 assert.ok(still.hits>0);assert.equal(move.hits,0);
 assert.equal(rehearsalSnapshot(move).clean,true);
 assert.equal(createRehearsal('1-rayos').hits,0,'separate sessions never inherit damage');
});

test('replay refuses incomplete, malformed and cross-scenario input; never stores unfinished runs',()=>{
 const run=createRehearsal('1-rayos');assert.equal(rehearsalTape(run),null);
 for(const tape of [null,{id:'1-rayos',seed:638,masks:[1,0]},{id:'1-rayos',seed:638,masks:[0,8]},{id:'1-rayos',seed:-1,masks:[0,0]}])assert.throws(()=>openRehearsalTape(tape),RangeError);
 const tape={id:'1-rayos',seed:638,masks:[0,0]},r=openRehearsalTape(tape);
 assert.throws(()=>advanceRehearsalTape(r,tape),RangeError);
 assert.throws(()=>advanceRehearsalTape(createRehearsal('1-ola'),tape),RangeError);
});

import {QUIMERA_CIRCUITS,createCircuit,circuitRound,finishCircuitRound,circuitSummary} from '../systems/quimera-observatory-circuits.js';
test('the six authored circuits cover all 29 distinct patterns in narrative order',()=>{
 assert.equal(QUIMERA_CIRCUITS.length,6);
 assert.deepEqual(QUIMERA_CIRCUITS.map(c=>c.route.length),[3,7,8,11,3,29]);
 const marathon=QUIMERA_CIRCUITS.find(c=>c.id==='marathon');
 assert.deepEqual([...marathon.route].sort(),REHEARSAL_SCENARIOS.map(s=>s.id).sort());
 assert.equal(marathon.route[3],'special-2');
 assert.equal(marathon.route[10],'special-3');
 assert.equal(marathon.route[18],'special-4');
 assert.throws(()=>createCircuit('unknown'),RangeError);
});
for(const def of QUIMERA_CIRCUITS)test('complete live circuit · '+def.id,()=>{
 const c=createCircuit(def.id),seeds=new Set();
 while(circuitRound(c)){
  const next=circuitRound(c);
  assert.ok(!seeds.has(next.seed));seeds.add(next.seed);
  const run=createRehearsal(next.id,{seed:next.seed});
  assert.equal(finishCircuitRound(c,run),false,'unfinished run cannot count');
  while(!run.finished)advanceRehearsal(run,{left:run.ticks%120<40,jump:run.ticks%80===2});
  assert.ok(finishCircuitRound(c,run));assert.equal(finishCircuitRound(c,run),false,'same run cannot count twice');
 }
 const score=circuitSummary(c);
 assert.equal(score.completed,def.route.length);assert.equal(score.done,true);
 assert.ok(score.medal);assert.ok(score.hits>=0);
 assert.equal(score.ticks,c.rounds.reduce((n,r)=>n+r.ticks,0));
 assert.equal(score.clean,c.rounds.filter(r=>r.hits===0).length);
});
test('wrong seed, wrong scenario, incomplete tape and timeouts cannot advance a circuit',()=>{
 const c=createCircuit('phase-1'),round=circuitRound(c);
 for(const run of [createRehearsal(round.id),createRehearsal('1-rayos',{seed:round.seed})]){
  while(!run.finished)advanceRehearsal(run);
  assert.equal(finishCircuitRound(c,run),false);
 }
 const run=createRehearsal(round.id,{seed:round.seed});
 while(!run.finished)advanceRehearsal(run);
 run.timedOut=true;assert.equal(finishCircuitRound(c,run),false);
 run.timedOut=false;run.inputs.pop();assert.equal(finishCircuitRound(c,run),false);
 assert.equal(circuitSummary(c).completed,0);
});

import {movementSummary} from '../systems/quimera-observatory-analysis.js';
test('movement statistics report actual distance, jumps, height and airtime',()=>{
 const run=createRehearsal('1-rayos');
 while(!run.finished)advanceRehearsal(run,{left:run.ticks<15,jump:run.ticks===4});
 const m=movementSummary(run.path);
 assert.equal(m.ticks,run.ticks);assert.equal(m.distance,98);assert.equal(m.jumps,1);assert.ok(m.maxHeight>100);assert.ok(m.airTicks>30);
 assert.equal(m.movingTicks,14);
 assert.deepEqual(movementSummary([]),{distance:0,movingTicks:0,airTicks:0,jumps:0,maxHeight:0,ticks:0});
});
test('scrubbing is independent of the actual run and rejects sparse input tapes',()=>{
 const run=createRehearsal('1-rayos');while(!run.finished)advanceRehearsal(run);
 const before=JSON.stringify(run),tape=rehearsalTape(run);
 const scrub=createRehearsalScrubber(tape);scrub.seek(run.ticks);scrub.seek(1);scrub.seek(3);
 assert.equal(JSON.stringify(run),before);
 const sparse=Array(3);sparse[0]=0;sparse[2]=0;
 assert.throws(()=>openRehearsalTape({id:'1-rayos',seed:638,masks:sparse}),RangeError);
});

import {practicePadIntent} from '../systems/quimera-observatory-pad.js';
const pad=(buttons=[],axis=0,index=0)=>({connected:true,index,id:'fixture',axes:[axis,0],buttons:Array.from({length:16},(_,i)=>({pressed:buttons.includes(i)}))});
test('controller requires neutral on connection, resume, and changed device identity',()=>{
 let a=practicePadIntent(pad([0,15]));
 assert.equal(a.jump,false);assert.equal(a.right,false);assert.equal(a.state.armed,false);
 a=practicePadIntent(pad([0,15]),a.state);assert.equal(a.right,false);
 a=practicePadIntent(pad(),a.state);assert.equal(a.state.armed,true);
 a=practicePadIntent(pad([0],.9),a.state);assert.equal(a.jump,true);assert.equal(a.right,true);
 a=practicePadIntent(pad([0],.9,1),a.state);assert.equal(a.jump,false);assert.equal(a.right,false);
 assert.equal(practicePadIntent(null,a.state).state,null);
});
test('practice controller applies dead zone, opposing direction cancellation and one pause edge',()=>{
 let a=practicePadIntent(pad());assert.ok(a.state.armed);
 a=practicePadIntent(pad([14,15],.1),a.state);assert.equal(a.left,false);assert.equal(a.right,false);
 a=practicePadIntent(pad([], .34),a.state);assert.equal(a.right,false);
 a=practicePadIntent(pad([1],-.8),a.state);assert.equal(a.left,true);assert.equal(a.pause,true);
 a=practicePadIntent(pad([1]),a.state);assert.equal(a.pause,false);
 a=practicePadIntent(pad(),a.state);a=practicePadIntent(pad([9]),a.state);assert.equal(a.pause,true);
});

import {createGuideSearch,GUIDE_POLICY_COUNT} from '../systems/quimera-observatory-guide.js';
const guideAdapter={create:createRehearsal,advance:advanceRehearsal,tape:rehearsalTape};
for(const scenario of REHEARSAL_SCENARIOS)test('verified demonstration · '+scenario.id,()=>{
 const search=createGuideSearch(scenario.id,guideAdapter);
 let result;do{result=search.step(3);}while(!result.done);
 assert.ok(result.tried<=GUIDE_POLICY_COUNT);assert.ok(result.best?.tape);
 const b=result.best,replay=openRehearsalTape(b.tape);
 while(!replay.finished)advanceRehearsalTape(replay,b.tape);
 assert.equal(replay.hits,b.hits);assert.equal(replay.damage,b.damage);
 assert.equal(replay.ticks,b.ticks);assert.equal(replay.timedOut,false);
 assert.equal(b.hits,0,'every baseline scenario must have a verified clean demonstration');
 assert.equal(rehearsalSnapshot(replay).clean,true);
 console.log('GUIDE PROOF',scenario.id,b.hits,b.policy,result.tried);
});
test('demonstration search is bounded and deterministic; lightning finds a real clean tape',()=>{
 const first=createGuideSearch('1-rayos',guideAdapter),second=createGuideSearch('1-rayos',guideAdapter);
 assert.throws(()=>first.step(0),RangeError);
 let a;do{a=first.step(1);}while(!a.done);
 const b=second.step(GUIDE_POLICY_COUNT);
 assert.deepEqual(a,b);assert.equal(a.best.hits,0);
 assert.equal(a.best.tape.id,'1-rayos');assert.ok(a.best.tape.masks.some(Boolean));
});

test('three alternate deterministic seeds retain a clean demonstration for every scenario',()=>{
 for(const seed of [0,20261208,0xffffffff])for(const scenario of REHEARSAL_SCENARIOS){
  const search=createGuideSearch(scenario.id,{...guideAdapter,seed});
  const result=search.step(GUIDE_POLICY_COUNT);
  assert.equal(result.done,true);assert.equal(result.best?.hits,0,scenario.id+' seed '+seed);
  const replay=openRehearsalTape(result.best.tape);
  while(!replay.finished)advanceRehearsalTape(replay,result.best.tape);
  assert.equal(replay.hits,0);assert.equal(replay.seed,seed);
 }
});

import {PRACTICE_VARIANTS,createPracticeRecords} from '../systems/quimera-observatory-records.js';
test('four practice variants keep best and latest actual attempts separate, with no duplicate credit',()=>{
 const ledger=createPracticeRecords(),play=(seed,escape)=>{const run=createRehearsal('1-rayos',{seed});while(!run.finished)advanceRehearsal(run,{left:escape&&run.ticks<15});return run;};
 const clean=play(638,true),hit=play(638,false),other=play(0,false);
 assert.equal(ledger.record(clean,rehearsalTape(clean)),true);assert.equal(ledger.record(clean,rehearsalTape(clean)),false);
 assert.equal(ledger.record(hit,rehearsalTape(hit)),true);assert.equal(ledger.record(other,rehearsalTape(other)),true);
 assert.equal(ledger.read('1-rayos',638).attempts,2);assert.equal(ledger.read('1-rayos',638).best.hits,0);
 assert.ok(ledger.read('1-rayos',638).last.hits>0);assert.ok(ledger.read('1-rayos',0).best.hits>0);
 assert.deepEqual(ledger.summary(638),{played:1,clean:1,total:29,allPlayed:2,allClean:1,allTotal:116});
 const foreign=play(12345,true);assert.equal(ledger.record(foreign,rehearsalTape(foreign)),false);
 assert.equal(ledger.record(createRehearsal('1-rayos'),null),false);
});
test('all 116 scenario-seed receipts are independently indexed and reset with a new session',()=>{
 const ledger=createPracticeRecords();
 for(const {seed} of PRACTICE_VARIANTS)for(const scenario of REHEARSAL_SCENARIOS){
  const run=createRehearsal(scenario.id,{seed});while(!run.finished)advanceRehearsal(run);
  assert.ok(ledger.record(run,rehearsalTape(run)));
 }
 for(const {seed} of PRACTICE_VARIANTS){const s=ledger.summary(seed);assert.equal(s.played,29);assert.equal(s.allPlayed,116);}
 assert.equal(createPracticeRecords().summary(638).allPlayed,0);
});
