import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {michiNextPassage,michiZoneAtArrival,michiShouldDescendToArch,michiShouldDescendForWalkThrough,michiShouldDescendToEcho,MICHI_FAROL_ZONES} from './browser/michi-campaign-route.mjs';

const room=WORLD1_ROOMS['w1-cat'];
const next=(from,to,lamps,sealed=false,echoes=0)=>
 michiNextPassage(room,from,to,lamps,sealed,echoes);
test('Michi route follows authored lantern gates without skipping locked passages',()=>{
 assert.deepEqual(MICHI_FAROL_ZONES,['court','crypt','maze','canopy','gallery']);
 assert.equal(next('court','crypt',0),null);
 assert.equal(next('court','crypt',1)?.id,'court-crypt');
 assert.equal(next('crypt','maze',2)?.id,'crypt-court');
 assert.equal(next('court','maze',2)?.id,'court-maze');
 assert.equal(next('maze','canopy',3)?.id,'maze-canopy');
 assert.equal(next('canopy','gallery',4)?.id,'canopy-maze');
 assert.equal(next('maze','gallery',4)?.id,'maze-court');
 assert.equal(next('court','gallery',4)?.id,'court-gallery');
 assert.equal(next('gallery','arena',5)?.id,'gallery-court');
 assert.equal(next('court','arena',5)?.id,'court-arena');
 assert.equal(next('arena','court',5)?.id,'arena-court');
 assert.equal(next('court','return',5,true,2),null);
 assert.equal(next('court','return',5,true,3)?.id,'court-maze');
});
test('Michi maze stone thresholds are passable before the fairy flight unlock',()=>{
 const roomFloor=room.michiSanctuary.zones.find(z=>z.id==='maze').floor;
 for(const x of [6420,7480]){
  const wall=room.plats.find(q=>q[0]===x&&q[2]===28);
  assert.ok(wall,'missing authored maze landmark '+x);
  assert.equal(wall[1]+wall[3],roomFloor);
  assert.ok(wall[3]<=130,'maze threshold must be jumpable as evo 2, not require evo 1/4 flight');
 }
});
test('Michi canopy floor is a one-way terrace, never a lateral wall at the maze entrance',()=>{
 const canopy=room.plats.find(q=>q[0]===5800&&q[2]===2400);
 assert.ok(canopy,'missing authored canopy terrace');
 assert.equal(canopy[1],620);
 assert.ok(canopy[3]<=24,'canopy terrace must not block the physical maze-to-arena route laterally');
 const arena=room.plats.find(q=>q[0]===8200&&q[1]===1134);
 assert.ok(arena&&arena[3]>24,'arena floor remains a solid authored floor');
});
test('every legal Michi entrance arrives at a named chapter floor',()=>{
 for(const arch of room.michiSanctuary.passages){
  const zone=michiZoneAtArrival(room,arch);
  assert.ok(zone,arch.id+' destination must be on authored floor');
  assert.ok(room.michiSanctuary.zones.some(z=>z.id===zone),arch.id);
 }
});

test('Michi descends to a lower native arch with the real DOWN control',()=>{
 const arch={x:6180,floor:1134},elevated={x:6153,y:905,w:22,h:34,grounded:true};
 assert.equal(michiShouldDescendToArch(elevated,arch),true);
 assert.equal(michiShouldDescendToArch({...elevated,grounded:false},arch),true);
 assert.equal(michiShouldDescendToArch({x:5760,y:664,w:40,h:42,grounded:false},{x:5680,floor:1134}),true);
 assert.equal(michiShouldDescendToArch({...elevated,y:1080},arch),false);
 assert.equal(michiShouldDescendToArch({...elevated,x:5840},arch),false);
 assert.equal(michiShouldDescendToArch(elevated,null),false);
});
test('Michi descends toward the second airborne echo before the balcony blocks horizontal movement',()=>{
 const node={x:5070,y:930},approach={x:4440,y:852,w:40,h:42,grounded:false};
 assert.equal(michiShouldDescendToEcho(approach,node,node.x),true);
 assert.equal(michiShouldDescendToEcho({...approach,x:4300},node,node.x),false);
 assert.equal(michiShouldDescendToEcho({...approach,y:900},node,node.x),false);
});
test('Michi descends below the canopy lip before walking the lower court-to-maze route',()=>{
 const passage={walkThrough:true,toFloor:1134},blocked={x:5760,y:675,w:40,h:42,grounded:false};
 assert.equal(michiShouldDescendForWalkThrough(blocked,passage,6000),true);
 assert.equal(michiShouldDescendForWalkThrough({...blocked,y:1080},passage,6000),false);
 assert.equal(michiShouldDescendForWalkThrough({...blocked,x:5300},passage,6000),false);
 assert.equal(michiShouldDescendForWalkThrough(blocked,{...passage,walkThrough:false},6000),false);
});
