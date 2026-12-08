import test from 'node:test';import assert from 'node:assert/strict';
import {planThermalMemory,planLowDragonMemory} from './browser/thermal-memory-controls.mjs';
import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {world1CollectPlacements} from '../systems/world1-collect.js';
test('the real Dragon memory 64 lies inside the fourth lift; approach below rather than hover',()=>{
 const room=WORLD1_ROOMS['w1-dragon'],m=world1CollectPlacements(room).find(x=>x.id===64),p={x:9190,y:700,w:40,h:46,grounded:false};
 const plats=room.plats.map(([x,y,w,h])=>({x,y,w,h}));
 const route=planThermalMemory(p,m,room.thermals,plats);
 assert.equal(route.stage,'descend-outside');assert.ok(Math.abs(route.x-9200)>110);
 assert.equal(route.y,1134-23);
 const landed=planThermalMemory({...p,x:route.x-20,y:1088,grounded:true},m,room.thermals,plats);
 assert.deepEqual(landed,{x:m.x,y:1134-23,stage:'ground-approach'});
 assert.equal(planThermalMemory(p,{x:9200,y:800},room.thermals,plats),null,'upper thermal memory keeps ordinary jump control');
 assert.equal(planThermalMemory(p,{x:1000,y:900},room.thermals,plats),null);
});

test('Dragon memory 44 under stacked basalt shelves has a stable clear descent shaft',()=>{
 const room=WORLD1_ROOMS['w1-dragon'],m=world1CollectPlacements(room).find(x=>x.id===44),p={x:6438,y:668,w:40,h:46,grounded:true};
 const plats=room.plats.map(([x,y,w,h])=>({x,y,w,h}));
 const route=planLowDragonMemory(p,m,room.thermals,plats);
 assert.equal(route.stage,'descend-shaft');assert.equal(route.y,1111);
 assert.ok(plats.filter(v=>v.y>=704&&v.y<1122).every(v=>route.x+52<=v.x||route.x-52>=v.x+v.w));
 assert.ok(room.thermals.every(v=>Math.abs(route.x-v.x)>=v.w/2+52));
 assert.deepEqual(planLowDragonMemory({...p,x:route.x-20,y:850,grounded:false},m,room.thermals,plats,route),route);
 const ground=planLowDragonMemory({...p,x:route.x-20,y:1088},m,room.thermals,plats,route);
 assert.equal(ground.stage,'ground-approach');assert.equal(ground.x,m.x);
});
test('ground route does not suppress jumps across a different floor or target an elevated memory',()=>{
 const room=WORLD1_ROOMS['w1-dragon'],plats=room.plats.map(([x,y,w,h])=>({x,y,w,h}));
 const p={x:4000,y:1088,w:40,h:46,grounded:true};
 assert.equal(planLowDragonMemory(p,{id:44,x:6441,y:1054},room.thermals,plats),null);
 assert.equal(planLowDragonMemory(p,{id:45,x:4400,y:800},room.thermals,plats),null);
});
