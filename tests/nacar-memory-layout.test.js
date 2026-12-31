import test from 'node:test';import assert from 'node:assert/strict';
import {buildNacarRoom,nacarMemoryPlacements,nacarWaterClear} from '../systems/nacar-room.js';
import {world1CollectPlacements,cleanWorld1Collect} from '../systems/world1-collect.js';
import {createOceanNavigator} from './browser/ocean-memory-navigation.mjs';
test('all 100 stable ocean IDs have distinct open-water placements, ten pages and thirty challenges',()=>{
 const room=buildNacarRoom(),items=nacarMemoryPlacements(room);
 assert.deepEqual(items,world1CollectPlacements(room));assert.deepEqual(items,nacarMemoryPlacements(room));
 assert.deepEqual(items.map(x=>x.id),Array.from({length:100},(_,i)=>i));
 assert.equal(items.filter(x=>x.challenge).length,30);
 for(const a of items){
  assert.equal(a.page,Math.floor(a.id/10));assert.ok(nacarWaterClear(room,a.x,a.y,64));
  assert.ok(items.every(b=>b===a||Math.hypot(a.x-b.x,a.y-b.y)>=82));
 }
 const stored=cleanWorld1Collect({rooms:{nacar:{found:[3,17,99],relic:false}}});
 assert.deepEqual(stored.rooms.nacar.found,[3,17,99]);
});
test('all ocean shells connect to the entry through open water without grotto transport',()=>{
 const room=buildNacarRoom(),nav=createOceanNavigator(room),start={x:450,y:1680};
 for(const target of nacarMemoryPlacements(room)){
  const route=nav.path(start,target);assert.ok(route?.length,'reachable shell '+target.id);
  let p=start;for(const q of route){assert.ok(nav.clear(p,q,44),'clear segment '+target.id);p=q;}
  assert.deepEqual(p,target);
 }
});
