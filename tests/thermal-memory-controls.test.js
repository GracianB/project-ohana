import test from 'node:test';import assert from 'node:assert/strict';
import {planThermalMemory} from './browser/thermal-memory-controls.mjs';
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
