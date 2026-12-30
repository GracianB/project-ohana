import test from 'node:test';import assert from 'node:assert/strict';
import {MEMORY_REWARDS,startMemoryCelebration,drawMemoryCelebration,drawMemoryAura} from '../systems/memory-rewards-v2.js';
import {MEMORY_PICKUPS,drawMemoryPickup} from '../systems/memory-pickup-art.js';
import {WORLD1_ROOMS,WORLD1_ORDER,WORLD1_ROOM_HEROES} from '../systems/world1-rooms.js';
import {cleanWorld1Collect,world1AlbumView,world1CollectPlacements} from '../systems/world1-collect.js';
function canvas(){
 const calls=[],state={globalAlpha:1};const c=new Proxy(state,{get(o,k){if(k in o)return o[k];if(k==='createLinearGradient'||k==='createRadialGradient')return()=>({addColorStop(){}});return(...a)=>{assert.ok(a.every(v=>typeof v!=='number'||Number.isFinite(v)),String(k));calls.push(k);};},set(o,k,v){assert.notEqual(v,undefined,String(k));o[k]=v;return true;}});
 return {c,calls};
}
test('all eleven album owners have authored rewards and visible pickup art',()=>{
 assert.equal(WORLD1_ORDER.length,10);assert.equal(WORLD1_ROOM_HEROES.length,11);
 assert.deepEqual(Object.keys(MEMORY_REWARDS).sort(),[...WORLD1_ROOM_HEROES].sort());
 assert.deepEqual(Object.keys(MEMORY_PICKUPS).sort(),[...WORLD1_ROOM_HEROES].sort());
 const {c,calls}=canvas();drawMemoryPickup(c,'nacar',100,100,{reduceMotion:true});assert.ok(calls.includes('fill'));
 const placements=world1CollectPlacements(WORLD1_ROOMS['w1-nacar']);
 assert.equal(placements.length,100);assert.equal(new Set(placements.map(m=>m.id)).size,100);
});
test('Nacar celebration is gated by real album completion; replay does not grant items or stats',()=>{
 const g={roomId:'w1-nacar',roomDef:WORLD1_ROOMS['w1-nacar'],world1CollectHero:'nacar',player:{id:'nacar',x:10,y:20,w:40,h:40,health:72,xp:19},score:30,world1Collect:cleanWorld1Collect({rooms:{nacar:{found:Array.from({length:99},(_,i)=>i),relic:false}}}),reduceMotion:true};
 assert.equal(startMemoryCelebration(g,'nacar',true),false);
 // Fixture tests only the reward gate and renderer, not earned collection.
 g.world1Collect.rooms.nacar={found:Array.from({length:100},(_,i)=>i),relic:true};
 const before=JSON.stringify(g.world1Collect),stats=JSON.stringify(g.player);
 assert.equal(world1AlbumView(g).count,100);assert.equal(startMemoryCelebration(g,'nacar',true),true);
 assert.equal(startMemoryCelebration(g,'nacar',true),false);
 const {c,calls}=canvas();drawMemoryAura(c,g,{x:0,y:0},0);let actor=null;
 drawMemoryCelebration(c,g,1280,720,(_c,p)=>actor=p);assert.equal(actor.id,'nacar');assert.equal(actor.evo,4);assert.ok(calls.includes('fillText'));
 assert.equal(JSON.stringify(g.world1Collect),before);assert.equal(JSON.stringify(g.player),stats);assert.equal(g.score,30);
});
