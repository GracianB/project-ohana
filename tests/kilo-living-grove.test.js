import test from 'node:test';
import assert from 'node:assert/strict';
import {drawKiloLivingGrove,kiloGrovePanelBlend} from '../worlds/kilo-living-grove.js';

test('Kilo grove background crossfades both ways through every sector boundary',()=>{
 for(const edge of [2400,4800,7200]){
  const before=kiloGrovePanelBlend(edge-1),at=kiloGrovePanelBlend(edge),after=kiloGrovePanelBlend(edge+1);
  assert.deepEqual([before.from,before.to],[at.from,at.to]);
  assert.deepEqual([at.from,at.to],[after.from,after.to]);
  assert.ok(before.mix<at.mix&&at.mix<after.mix,`mix must be continuous at x=${edge}`);
  assert.ok(Math.abs(at.mix-.5)<.01,`the actual room boundary must be halfway through the blend at x=${edge}`);
 }
});

test('Kilo grove background includes all four panels and clamps outside the route',()=>{
 assert.deepEqual(kiloGrovePanelBlend(-500),{from:0,to:0,mix:0});
 assert.deepEqual(kiloGrovePanelBlend(9000),{from:3,to:3,mix:0});
 for(const x of [2040,4440,6840])assert.equal(kiloGrovePanelBlend(x).mix,0);
});

test('Kilo grove fallback paints both sides of a sector crossfade without loaded images',()=>{
 const calls={gradients:0,rects:0};
 const ctx=new Proxy({createLinearGradient(){calls.gradients++;return {addColorStop(){}};}},{
  get(target,key){if(key in target)return target[key];if(key==='fillRect')return ()=>{calls.rects++;};return ()=>{};},
  set(target,key,value){target[key]=value;return true;}
 });
 const game={player:{x:2400},world1:{stations:[]},roomDef:{windColumns:[],windBridge:null},reduceMotion:false};
 assert.doesNotThrow(()=>drawKiloLivingGrove(ctx,game,{x:2400,y:0},0,320,240));
 assert.equal(calls.gradients,2,'both fallback panels must render at the boundary');
 assert.ok(calls.rects>=2,'both fallback scenes must paint their layered backgrounds');
});
