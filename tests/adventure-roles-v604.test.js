import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRoomService} from '../netlify/lib/room-service.mjs';
import {LocalRoomStore} from '../tools/local-multiplayer-server.mjs';
import {adventureCamp,adventureRoleAllowed} from '../multiplayer/adventure-roles.js';
async function team(){let time=100000;const service=createRoomService(new LocalRoomStore(),{now:()=>time});const h=await service.create('adventure'),g=await service.join(h.roomId);await service.choose(h.roomId,h.identity,'dino');await service.choose(h.roomId,g.identity,'stitcho');await service.ready(h.roomId,h.identity);await service.ready(h.roomId,g.identity);return{service,h,g,advance:n=>time+=n};}
const pose=(sequence,overrides={})=>({mode:'engine',worldRoomId:'w1-kilo',positionX:420,positionY:1094,sequence,actionId:'move:'+sequence,health:71,maxHealth:140,evolution:0,experience:12,grounded:true,...overrides});
test('relevo uses only a chapter owner or the chosen hero and only at authored camps',()=>{
 assert.equal(adventureRoleAllowed({characterId:'dino'},'w1-kilo','kilo'),true);assert.equal(adventureRoleAllowed({characterId:'kilo',homeCharacterId:'dino'},'w1-kilo','dino'),true);assert.equal(adventureRoleAllowed({characterId:'dino'},'w1-kilo','yomi'),false);
 assert.equal(adventureCamp('w1-kilo',420,1094),true);assert.equal(adventureCamp('w1-kilo',WORLD1_ROOMS['w1-kilo'].seal.stations[0].x,1094),false);assert.equal(adventureCamp('w1-kilo',WORLD1_ROOMS['w1-kilo'].seal.stations[0].x,1094,{stations:{'w1-kilo':[0]}}),true);assert.equal(adventureCamp('w1-kilo',420,400),false);
});
test('relevo preserves both heroes health and progress; stale movement cannot overwrite it',async()=>{
 const t=await team(),{service,h}=t;await service.move(h.roomId,h.identity,pose(1));let state=await service.role(h.roomId,h.identity,'kilo');let p=state.players.find(p=>p.isYou);assert.equal(p.characterId,'kilo');assert.equal(p.evolution,0);assert.equal(p.homeCharacterId,'dino');assert.equal(p.roleEpoch,1);
 await assert.rejects(service.move(h.roomId,h.identity,pose(2)),e=>e.code==='ROLE_CHANGED');
 await service.move(h.roomId,h.identity,pose(2,{characterId:'kilo',roleEpoch:1,health:32,maxHealth:80,experience:20}));
 t.advance(1300);state=await service.role(h.roomId,h.identity,'dino',1);p=state.players.find(p=>p.isYou);assert.equal(p.health,71);assert.equal(p.experience,12);assert.equal(p.roleEpoch,2);
 t.advance(1300);await assert.rejects(service.role(h.roomId,h.identity,'kilo',0),e=>e.code==='ROLE_CHANGED');state=await service.role(h.roomId,h.identity,'kilo',2);p=state.players.find(p=>p.isYou);assert.equal(p.health,32);assert.equal(p.experience,20);assert.equal(p.roleEpoch,3);
 const repeat=await service.role(h.roomId,h.identity,'kilo');assert.equal(repeat.players.find(p=>p.isYou).roleEpoch,3);
});
test('relevo rejects another roster hero, a mid-route swap, dead heroes and invalid credentials',async()=>{
 const {service,h}=await team();await assert.rejects(service.role(h.roomId,h.identity,'pizza'),e=>e.code==='ROLE_INVALID');await service.move(h.roomId,h.identity,pose(1,{positionX:7000}));await assert.rejects(service.role(h.roomId,h.identity,'kilo'),e=>e.code==='CAMP_REQUIRED');await service.move(h.roomId,h.identity,pose(2,{health:0}));await assert.rejects(service.role(h.roomId,h.identity,'kilo'),e=>e.code==='ROLE_UNAVAILABLE');await assert.rejects(service.role(h.roomId,{...h.identity,token:'wrong'},'kilo'),e=>e.code==='INVALID_SESSION');
});

test('final entry restores only the chosen hero; no role swap inside the arena',()=>{
 const p={characterId:'yomi',homeCharacterId:'dino'};
 assert.equal(adventureCamp('w1-final',550,1094),true);
 assert.equal(adventureCamp('w1-final',8600,1094),false);
 assert.equal(adventureRoleAllowed(p,'w1-final','dino'),true);
 assert.equal(adventureRoleAllowed(p,'w1-final','kilo'),false);
 assert.equal(adventureRoleAllowed(p,'hub','dino'),false);
});

test('authenticated final-entry return restores the saved lobby hero without healing',async()=>{
 const t=await team(),{service,h,g}=t;await service.move(h.roomId,h.identity,pose(1,{health:43,experience:12}));await service.role(h.roomId,h.identity,'kilo');
 const {WORLD1_ORDER}=await import('../systems/world1-rooms.js');
 for(const destination of [...WORLD1_ORDER.slice(1).map(id=>'w1-'+id),'w1-final']){const vote=await service.travel(h.roomId,h.identity,{decision:'propose',destination});await service.travel(h.roomId,g.identity,{decision:'accept',voteId:vote.travel.id});}
 t.advance(1300);const restored=await service.role(h.roomId,h.identity,'dino',1),p=restored.players.find(p=>p.isYou);
 assert.equal(p.worldRoomId,'w1-final');assert.equal(p.characterId,'dino');assert.equal(p.health,43);assert.equal(p.experience,12);assert.equal(p.evolution,0);
});

import {roleCampReceipt,awaitRoleCampReceipt} from '../systems/coop-role-v604.js';
const receiptFixture=()=>{
 const scope={hero:'stitcho',roomId:'w1-kilo',roleEpoch:0,attemptEpoch:0};
 const game={roomId:scope.roomId,coopAttemptEpoch:0,player:{id:scope.hero,x:500,y:1094,grounded:true,dead:false}};
 const me={isYou:true,characterId:scope.hero,worldRoomId:scope.roomId,roleEpoch:0,x:500,y:1094,lastSequence:10,pose:{grounded:true}};
 const snapshot={mode:'adventure',phase:'playing',players:[me]};
 return{game,me,snapshot,scope,read:seq=>roleCampReceipt(game,snapshot,scope,seq)};
};
test('role receipt requires the latest ordinary movement acknowledgement and both camp poses',()=>{
 const f=receiptFixture();
 assert.equal(f.read(11),'waiting');f.me.lastSequence=11;assert.equal(f.read(11),'ready');
 f.me.pose.grounded=false;assert.equal(f.read(11),'waiting');f.me.pose.grounded=true;
 f.me.x=900;assert.equal(f.read(11),'waiting');f.me.x=500;assert.equal(f.read(11),'ready');
 f.game.player.grounded=false;assert.equal(f.read(11),'invalid');
 f.game.player.grounded=true;f.game.player.x=900;assert.equal(f.read(11),'invalid');
});
test('role receipt invalidates changed hero, room, role epoch, attempt, death or retry',()=>{
 for(const mutate of [f=>f.game.player.id='kilo',f=>f.me.characterId='kilo',f=>f.game.roomId='w1-cat',f=>f.me.worldRoomId='w1-cat',f=>f.me.roleEpoch++,f=>f.game.coopAttemptEpoch++,f=>f.game.player.dead=true,f=>f.snapshot.adventureRetry={status:'down'}]){
  const f=receiptFixture();mutate(f);assert.equal(f.read(11),'invalid');
 }
});
test('bounded camp wait returns on actual confirmation, aborts on invalidation and never grants a receipt on timeout',async()=>{
 for(const states of [['waiting','waiting','ready'],['waiting','invalid'],['waiting']]){
  let elapsed=0,index=0;const actual=await awaitRoleCampReceipt(()=>states[Math.min(index++,states.length-1)],{timeout:240,interval:80,now:()=>elapsed,pause:async ms=>{elapsed+=ms;}});
  assert.equal(actual,states.includes('ready'));assert.ok(elapsed<=240);
 }
});
test('server role still rejects ungrounded or outside-camp acknowledgements',async()=>{
 const{service,h}=await team();await service.move(h.roomId,h.identity,pose(1,{grounded:false}));
 await assert.rejects(service.role(h.roomId,h.identity,'kilo'),e=>e.code==='CAMP_REQUIRED');
 await service.move(h.roomId,h.identity,pose(2,{grounded:true,positionX:500}));
 const swapped=await service.role(h.roomId,h.identity,'kilo');assert.equal(swapped.players.find(p=>p.isYou).characterId,'kilo');
});
