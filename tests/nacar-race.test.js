import test from 'node:test';
import assert from 'node:assert/strict';
import {buildNacarRoom} from '../systems/nacar-room.js';
import {activeNacarRoute,interactNacar,updateNacarChapter} from '../systems/nacar-chapter.js';
import {packSave,unpackSave} from '../systems/save.js';
import {validRaceSplits,recordRaceFinish,raceComparison,formatRaceDelta} from '../systems/nacar-race.js';
const room=buildNacarRoom(),route=room.swimRoutes[0];
const splits=[50,100,150,200,250,300];
test('split validation rejects reordered, incomplete, forged or stale arrays',()=>{
 assert.deepEqual(validRaceSplits(splits,route,300),splits);
 for(const a of [[0,100,150,200,250,300],[50,100,100,200,250,300],[50,100,150,200,250,299],[50,100],null,[50,100,150,200,250,'300']])assert.equal(validRaceSplits(a,route,300),null);
 assert.equal(validRaceSplits(splits,route,route.limit),null);
});
test('personal best is one complete run, never an invented sum of sector bests',()=>{
 const times={},records={};
 assert.deepEqual(recordRaceFinish(times,records,route,300,splits),{accepted:true,best:true});
 const slower=[45,95,160,210,270,330];
 assert.equal(recordRaceFinish(times,records,route,330,slower).best,false);
 assert.deepEqual(records.kelp,splits);
 const faster=[45,85,130,180,220,280];
 assert.equal(recordRaceFinish(times,records,route,280,faster).best,true);
 assert.deepEqual(records.kelp,faster);assert.equal(times.kelp,280);
 assert.equal(recordRaceFinish(times,records,route,200,[1,2,3]).accepted,false);
});
test('old records retain times but do not acquire fictitious splits; equal real run can fill them',()=>{
 const times={kelp:300},records={};
 assert.equal(recordRaceFinish(times,records,route,330,[55,110,165,220,275,330]).best,false);
 assert.equal(records.kelp,undefined);
 assert.equal(recordRaceFinish(times,records,route,300,splits).best,false);
 assert.deepEqual(records.kelp,splits);
 const comparison=raceComparison({ring:2,splits:[52,96]},route,times,records);
 assert.deepEqual(comparison,{ring:2,delta:-4,actual:96,reference:100});
 assert.equal(formatRaceDelta(-60),'−1,00 s vs. récord');
 assert.equal(formatRaceDelta(0),'Igual al récord');
});
function setup(){
 const roomDef=buildNacarRoom(),g={roomDef,roomId:roomDef.id,player:{id:'nacar',x:0,y:0,w:24,h:28,xp:0,health:40,maxHealth:100},world1:{tick:0,stations:roomDef.seal.stations}};
 const place=(x,y)=>Object.assign(g.player,{x:x-g.player.w/2,y:y-g.player.h/2});
 return {g,place};
}
test('real route interaction records each ring once and restores the full run from save',()=>{
 const {g,place}=setup();place(route.x,route.y);interactNacar(g);
 for(const [x,y] of route.rings){place(x,y);g.world1.tick+=50;updateNacarChapter(g);updateNacarChapter(g);}
 assert.equal(activeNacarRoute(g),null);
 assert.deepEqual(g.nacarSplits.kelp,splits);
 const snapshot=unpackSave(packSave(g));assert.deepEqual(snapshot.nacarSplits.kelp,splits);
 assert.deepEqual(unpackSave({...snapshot,nacarSplits:{kelp:[1,2,3]}}).nacarSplits,{});
 assert.deepEqual(unpackSave({...snapshot,nacarSplits:undefined}).nacarTimes,{kelp:300});
});
test('transport, online play and death cancel active runs without awarding records',()=>{
 for(const mode of ['shortcut','online','versus','dead']){
  const {g,place}=setup();place(route.x,route.y);interactNacar(g);
  if(mode==='shortcut'){
   g.secrets={'w1-nacar':['w1-nacar-discovery-lantern']};
   const d=g.roomDef.discoveries.find(d=>d.id==='shortcut-west');
   place(d.x,d.y);interactNacar(g);
  }else{if(mode==='online')g.onlineAdventure=true;if(mode==='versus')g.onlineVersus=true;if(mode==='dead')g.player.dead=true;g.world1.tick++;updateNacarChapter(g);}
  assert.equal(activeNacarRoute(g),null);assert.equal(g.nacarTimes,undefined);
 }
});
