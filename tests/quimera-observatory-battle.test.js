import test from 'node:test';
import assert from 'node:assert/strict';
import {createBattleLab,advanceBattleLab,battleSnapshot,battleTape,openBattleTape,advanceBattleTape,battlePulseZone,battleAdvice,BATTLE_RULES,BATTLE_LIMIT,createBattleReview,battleRecommendations} from '../systems/quimera-observatory-battle.js';
import {WORLD1_ARENA as A,WORLD1_FLOOR as F} from '../systems/world1-rooms.js';
import {QUIMERA_ANCHORS} from '../systems/quimera-arena.js';
import {battlePadIntent} from '../systems/quimera-observatory-pad.js';
const play=(run,policy)=>{while(!run.outcome)advanceBattleLab(run,policy(run));return run;};
function pilot(run){
 const {player:p,boss:e}=run.game,b=e._fusion,dx=e.x+e.w/2-(p.x+p.w/2);
 // A real held-input policy, no HP/position/phase fixtures.
 const near=Math.abs(dx)<230;
 const dir=near?0:Math.sign(dx);
 const special=b.special?.t;
 let jump=b.mode==='warn'&&b.clock===12||run.ticks%60===5;
 if(b.special?.id==='erupcion')jump=special===124;
 if(b.special?.id==='rota')jump=special===182||special===272||special===362;
 return {left:dir<0,right:dir>0,jump,attack:true};
}
test('battle rules validate input settings and preserve full production HP and authored first phase',()=>{
 for(const [difficulty,rules] of Object.entries(BATTLE_RULES)){
  const r=createBattleLab({difficulty}),s=battleSnapshot(r);
  assert.equal(s.bossHP,2800);assert.equal(s.health,rules.health);assert.equal(s.phase,1);assert.equal(s.outcome,null);
  assert.equal(r.game.world1Won,undefined);assert.equal(r.game.save,undefined);
 }
 assert.throws(()=>createBattleLab({difficulty:'bad'}),RangeError);assert.throws(()=>createBattleLab({seed:-1}),RangeError);
});
test('attack has front-facing bounded geometry and cannot hurt a distant or protected boss',()=>{
 const r=createBattleLab(),p=r.game.player,e=r.game.boss;
 const zone=battlePulseZone(p);assert.equal(zone.x,p.x+p.w/2);assert.equal(zone.w,420);
 // Move outside the actual pulse range, then face back toward the boss.
 for(let i=0;i<16;i++)advanceBattleLab(r,{left:true});
 advanceBattleLab(r,{right:true,attack:true});assert.equal(e.hp,2800);assert.equal(r.swings,1);
 for(let i=0;i<32;i++)advanceBattleLab(r,{right:true});
 // At this point the actual boss is warning, not vulnerable.
 for(let i=0;i<25;i++)advanceBattleLab(r,{attack:true});
 assert.equal(e.hp,2800);assert.ok(r.blocked>0);
});
test('full production phase progression can be won using only held inputs, with deterministic replay',()=>{
 const r=play(createBattleLab({difficulty:'apprentice'}),pilot),s=battleSnapshot(r);
 console.log('BATTLE PROOF',JSON.stringify(s));
 assert.equal(s.outcome,'victory');assert.equal(s.bossHP,0);assert.equal(s.phase,4);
 assert.ok(s.phases.every(p=>p.ticks>0&&p.damageDealt>0));
 assert.equal(s.phases.reduce((n,p)=>n+p.damageDealt,0),2800);
 assert.ok(s.landed>0&&s.hits>0&&s.health>0);
 assert.deepEqual(r.events.filter(e=>e.kind==='phase').map(e=>e.phase),[1,2,3,4]);
 assert.equal(r.game.world1Won,undefined);assert.equal(r.game.save,undefined);
 assert.equal(r.game.boss._fusion.shots.length,0);
 const tape=battleTape(r),replay=openBattleTape(tape,{reduceMotion:true});
 while(!replay.outcome)advanceBattleTape(replay,tape);
 assert.deepEqual(battleSnapshot(replay),s);assert.deepEqual(replay.events,r.events);
 advanceBattleLab(r,{attack:true});assert.deepEqual(battleSnapshot(r),s);
});
test('idle avatar really takes damage and cannot win; battle has a finite tick budget',()=>{
 const r=play(createBattleLab({difficulty:'eclipse'}),()=>({}));
 const s=battleSnapshot(r);assert.notEqual(s.outcome,'victory');assert.equal(s.bossHP,2800);assert.ok(s.hits>0);assert.ok(s.ticks<=BATTLE_LIMIT);
 assert.ok(battleAdvice(r).length>0);
});
test('prism activation and stair geometry come from the production arena, with local-only secrets',()=>{
 const r=createBattleLab(),p=r.game.player,q=QUIMERA_ANCHORS[1];
 // Targeted geometry fixture, explicitly not a campaign or battle victory.
 p.x=q.x-p.w/2;advanceBattleLab(r,{interact:true});
 assert.equal(r.prisms,1);assert.ok(r.game.quimeraArena.cooldowns[q.id]>0);
 assert.ok(r.game.platforms.some(v=>v.quimeraStep));assert.equal(r.game.save,undefined);
 for(let i=0;i<10;i++)advanceBattleLab(r,{interact:true});
 assert.equal(r.prisms,1);assert.ok(r.game.secrets['w1-final'].includes('w1-final-eclipse-heart'));
});
test('battle tape refuses invalid masks and inconsistent termination',()=>{
 assert.equal(battleTape(createBattleLab()),null);
 for(const masks of [[64],[-1],[1.5],Array(2),[]])assert.throws(()=>openBattleTape({v:1,difficulty:'normal',seed:638,masks}),RangeError);
 const tape={v:1,difficulty:'normal',seed:638,masks:[0]},r=openBattleTape(tape);
 assert.throws(()=>advanceBattleTape(r,tape),RangeError);
});
test('battle controller re-arms every action after reconnect and pause has a single edge',()=>{
 const pad=(pressed=[],axis=0)=>({connected:true,index:0,id:'lab',axes:[axis,0],buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i)}))});
 let i=battlePadIntent(pad([2,3]));assert.equal(i.attack,false);assert.equal(i.interact,false);
 i=battlePadIntent(pad(),i.state);assert.equal(i.state.armed,true);
 i=battlePadIntent(pad([0,2,3,13,9],.8),i.state);assert.ok(i.jump&&i.attack&&i.interact&&i.drop&&i.right&&i.pause);
 i=battlePadIntent(pad([9]),i.state);assert.equal(i.pause,false);
});

test('input-only route activates the heart prism and collects a real phase gift',()=>{
 const r=createBattleLab({difficulty:'apprentice'}),p=r.game.player,q=QUIMERA_ANCHORS[1];
 for(let i=0;i<100&&Math.abs(p.x+p.w/2-q.x)>30;i++)advanceBattleLab(r,{left:p.x+p.w/2>q.x,right:p.x+p.w/2<q.x});
 advanceBattleLab(r,{interact:true});
 assert.equal(r.prisms,1);assert.ok(r.game.platforms.some(v=>v.quimeraStep));
 for(let i=0;i<100&&!r.stars;i++){
  const star=r.game.boss._fusion.pressure.stars.find(s=>!r.game._quimeraStarPocket?.taken?.has(s.id));
  const dx=star?star.x-(p.x+p.w/2):0;
  advanceBattleLab(r,{left:dx<-8,right:dx>8});
 }
 assert.ok(r.stars>0,'the real pressure star was collected, not granted');
 assert.equal(r.game.world1Won,undefined);
});
test('input-only battle review reconstructs exact pre-impact state and forks without touching original',()=>{
 const original=play(createBattleLab({difficulty:'apprentice'}),pilot),tape=battleTape(original),snap=battleSnapshot(original);
 const impact=original.events.find(e=>e.kind==='impact');assert.ok(impact);
 const review=createBattleReview(tape,{reduceMotion:true});
 review.request(impact.tick-1);let result;
 do{result=review.step(17);}while(!result.ready);
 assert.equal(result.tick,impact.tick-1);
 const expected=openBattleTape(tape);while(expected.ticks<result.tick)advanceBattleTape(expected,tape);
 assert.deepEqual(result.snapshot,battleSnapshot(expected));
 review.request(original.ticks);do{result=review.step(180);}while(!result.ready);
 assert.deepEqual(result.snapshot,snap);assert.throws(()=>review.fork(),/unfinished/);
 review.request(impact.tick-1);do{result=review.step(180);}while(!result.ready);
 const fork=review.fork();assert.throws(()=>review.step(),/forked/);
 assert.equal(fork.outcome,null);assert.deepEqual(fork.inputs,tape.masks.slice(0,fork.ticks));
 advanceBattleLab(fork,{left:true,jump:true});assert.equal(fork.ticks,impact.tick);
 assert.deepEqual(battleSnapshot(original),snap);assert.deepEqual(battleTape(original),tape);
});

import {BATTLE_PROJECTIONS,battleProjection} from '../systems/quimera-observatory-battle-view.js';
test('all 60 canonical projections are presentation-only and no appearance changes battle physics',()=>{
 assert.equal(BATTLE_PROJECTIONS.length,60);
 assert.equal(new Set(BATTLE_PROJECTIONS.map(p=>p.hero+':'+p.form)).size,60);
 assert.equal(new Set(BATTLE_PROJECTIONS.map(p=>p.hero)).size,12);
 const r=createBattleLab(),before=battleSnapshot(r);
 for(const p of BATTLE_PROJECTIONS)assert.equal(battleProjection(p.hero,p.form),p);
 assert.equal(battleProjection('invalid',999),BATTLE_PROJECTIONS[0]);
 assert.deepEqual(battleSnapshot(r),before);
});

test('study plan ranks only real accepted impacts and maps authored attacks to exact phase drills',()=>{
 const r=play(createBattleLab({difficulty:'apprentice'}),pilot),before=JSON.stringify(r.events),plan=battleRecommendations(r);
 assert.ok(plan.length>0);assert.ok(plan.some(p=>p.scenario));
 assert.equal(plan.reduce((n,p)=>n+p.damage,0),battleSnapshot(r).damageTaken);
 assert.equal(plan.reduce((n,p)=>n+p.hits,0),battleSnapshot(r).hits);
 assert.ok(plan.every((p,i)=>!i||plan[i-1].damage>=p.damage));
 assert.ok(plan.every(p=>p.seed===r.seed&&p.firstTick>0));
 assert.equal(JSON.stringify(r.events),before);assert.deepEqual(battleRecommendations(createBattleLab()),[]);
});
test('unknown reinforcement sources are explicitly retained as arena coaching, never fabricated as an attack pattern',()=>{
 const r=createBattleLab();
 r.events.push({kind:'impact',label:'Vigía del eclipse',phase:3,tick:20,damage:8});
 r.events.push({kind:'impact',label:'Vigía del eclipse',phase:3,tick:25,damage:4});
 r.events.push({kind:'stage',label:'Vigía del eclipse',phase:3,tick:26,damage:999});
 const plan=battleRecommendations(r);assert.equal(plan.length,1);assert.equal(plan[0].scenario,null);assert.equal(plan[0].damage,12);assert.equal(plan[0].hits,2);
});
