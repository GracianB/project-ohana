import test from 'node:test';
import assert from 'node:assert/strict';
import {REHEARSAL_SCENARIOS,createRehearsal,advanceRehearsal,rehearsalSnapshot,REHEARSAL_LIMIT,rehearsalTape,openRehearsalTape,advanceRehearsalTape} from '../systems/quimera-observatory-v638.js';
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
