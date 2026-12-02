import test from 'node:test';
import assert from 'node:assert/strict';
import {updateFinalGauntlet,gauntletReady,gauntletCineEnded} from '../systems/final-gauntlet.js';
import {KEEPSAKE_ORDER,KEEPSAKE_SAVE_KEY} from '../systems/keepsakes.js';
import {IA_OBSERVATORY_SEAL,FINAL_RESONANCE_KEY,ritualTokenPositions,readFinalResonances,chooseFinalFighter,interactFinalRitual} from '../systems/final-ritual.js';
import {packSave,unpackSave} from '../systems/save.js';
import {awardSeal,enterWorld1} from '../systems/world1-play.js';
import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {NEXT_CHAPTERS} from '../systems/chapters-lunar-prism-embers.js';
import {buildWorld1Scene,playWorld1Cine,dismissWorld1Cine} from '../systems/world1-cine.js';

test('the invocation cinema shows the chosen fighter while the memory keeps its original owner',()=>{
 const [intro]=buildWorld1Scene('keepsakeIntro','kilo',{fighter:'dino'});
 assert.deepEqual(intro.heroes,['dino']);assert.equal(intro.fighter,'dino');assert.equal(intro.owner,'kilo');assert.match(intro.line,/Tabla del hogar/);
 const [rescue]=buildWorld1Scene('keepsakeRescue','kilo',{fighter:'dino',nextFighter:'stitcho'});assert.deepEqual(rescue.heroes,['dino']);assert.equal(rescue.title,'Tabla del hogar');assert.match(rescue.handoff,/Stitcho/);
});

const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)||null,setItem:(key,value)=>data.set(key,value)};};
function fixture(saved=memory()){
 const choices=[],fighters=[],awards=[];
 const g={roomId:'w1-final',finalRitualEnabled:true,world1Seals:[...KEEPSAKE_ORDER],keepsakeStorage:saved,secrets:{},
  player:{id:'yomi',x:160,y:1054,w:60,h:80,health:150,maxHealth:200,dead:false,vx:0},enemies:[],projectiles:[],score:123,xp:420,
  requestFinalHero:request=>choices.push(request),onGauntletHero:hero=>{fighters.push(hero);g.player.id=hero;return true;},onGauntletAward:hero=>awards.push(hero)};
 return {g,choices,fighters,awards,saved};
}
function gather(g,hero){
 for(const token of ritualTokenPositions(hero)){g.player.x=token.x-g.player.w/2;g.player.y=1134-g.player.h;updateFinalGauntlet(g);}
}
function summon(g){for(let frame=0;frame<48;frame++)updateFinalGauntlet(g);}

test('V630: entering the Mirrors assigns Kilo and waits for his resonances',()=>{
 const {g,choices,fighters}=fixture();updateFinalGauntlet(g);
 assert.equal(g.finalGauntlet.phase,'gathering');assert.equal(g.finalGauntlet.hero,'kilo');
 assert.equal(g.player.id,'kilo');assert.equal(g.enemies.length,0);assert.equal(choices.length,0);assert.deepEqual(fighters,['kilo']);
 const tokens=ritualTokenPositions('kilo');
 g.player.x=tokens[0].x-g.player.w/2;g.player.y=1134-g.player.h;updateFinalGauntlet(g);
 assert.deepEqual(g.finalGauntlet.resonances.kilo,[0]);assert.equal(chooseFinalFighter(g,'cat'),false);
 const broken={...g,world1Seals:g.world1Seals.slice(1)};assert.equal(interactFinalRitual(broken),false);
});

test('the first two guardians require their own heroes and switching follows the rescued memory',()=>{
 const {g,choices,awards}=fixture();updateFinalGauntlet(g);gather(g,'kilo');
 const v=g.finalGauntlet;assert.deepEqual(v.resonances.kilo,[0,1,2]);assert.equal(v.phase,'summoning');assert.equal(choices.length,0);
 assert.equal(g.score,123);assert.equal(g.xp,420);assert.deepEqual(awards,[]);assert.equal(g.enemies.length,0);
 assert.equal(interactFinalRitual(g),false);assert.equal(chooseFinalFighter(g,'cat'),false);
 summon(g);assert.equal(v.phase,'fight');assert.equal(v.guardian.gauntletBoss,'kilo');assert.equal(g.player.id,'kilo');
 v.guardian.hp=0;updateFinalGauntlet(g);assert.equal(v.phase,'released');assert.deepEqual(v.found,[]);
 assert.equal(g.player.id,'kilo');
 g.player.x=v.object.x-g.player.w/2;updateFinalGauntlet(g);assert.deepEqual(v.found,['kilo']);assert.deepEqual(awards,['kilo']);
 updateFinalGauntlet(g);assert.equal(v.phase,'gathering');assert.equal(v.hero,'stitcho');assert.equal(g.player.id,'stitcho');
 gather(g,'stitcho');summon(g);assert.equal(v.guardian.gauntletBoss,'stitcho');assert.equal(g.player.id,'stitcho');assert.equal(choices.length,0);
});

test('cancel preserves the rescues and E reopens the Quimera choice',()=>{
 const {g,choices,fighters}=fixture();g.keepsakes=[...KEEPSAKE_ORDER];updateFinalGauntlet(g);choices[0].cancel();
 assert.equal(g.finalGauntlet.phase,'gathering');
 for(let tick=0;tick<120;tick++)updateFinalGauntlet(g);
 assert.equal(choices.length,1);
 g.player.x=6900-g.player.w/2;
 assert.equal(interactFinalRitual(g),true);assert.equal(choices.length,2);assert.deepEqual(fighters,[]);
});

test('V630: valid floor discoveries survive a retry and malformed storage grants none',()=>{
 const {g,saved}=fixture();updateFinalGauntlet(g);gather(g,'kilo');
 const checkpoint=packSave(g);const recovered=fixture(memory()).g;recovered.secrets=checkpoint.secrets;
 assert.deepEqual(readFinalResonances(recovered).kilo,[0,1,2],'the ordinary checkpoint also preserves the earned floor discoveries');
 const resumed=fixture(saved);updateFinalGauntlet(resumed.g);assert.deepEqual(resumed.g.finalGauntlet.resonances.kilo,[0,1,2]);assert.equal(resumed.choices.length,0);assert.equal(resumed.g.finalGauntlet.phase,'summoning');assert.deepEqual(resumed.awards,[]);
 saved.setItem(FINAL_RESONANCE_KEY,JSON.stringify({kilo:'012',cat:[-1,0,0,1,3,'2'],unknown:[0,1,2]}));
 const state=readFinalResonances(fixture(saved).g);assert.deepEqual(state.kilo,[]);assert.deepEqual(state.cat,[0,1]);assert.equal(state.unknown,undefined);
 const fallback=fixture(memory()).g;fallback.secrets['w1-final']=['w1-final-ritual-v630-dragon-2','w1-final-ritual-v630-unknown-0'];assert.deepEqual(readFinalResonances(fallback).dragon,[2]);
});

test('V630: ten earned memories still require an explicit fighter choice before Quimera',()=>{
 const {g,saved,choices,fighters,awards}=fixture();saved.setItem(KEEPSAKE_SAVE_KEY,JSON.stringify(KEEPSAKE_ORDER));
 updateFinalGauntlet(g);assert.equal(g.finalGauntlet.hero,'quimera');assert.equal(g.finalGauntlet.phase,'choosing');assert.equal(gauntletReady(g),false);
 assert.equal(choices[0].quimera,true);assert.equal(choices[0].choose('ia'),true);summon(g);
 assert.equal(g.finalGauntlet.phase,'complete');assert.equal(gauntletReady(g),true);assert.deepEqual(fighters,['ia']);assert.deepEqual(awards,[]);
 updateFinalGauntlet(g);assert.deepEqual(fighters,['ia']);assert.equal(g.player.id,'ia');
});

test('V630: stale choice callbacks cannot act after death, cinema or leaving the final room',()=>{
 for(const invalid of[g=>{g.player.dead=true;},g=>{g.world1Cine={id:'other'};},g=>{g.roomId='w1-cat';}]){
  const {g,choices,fighters}=fixture();g.keepsakes=[...KEEPSAKE_ORDER];updateFinalGauntlet(g);invalid(g);
  assert.equal(choices[0].choose('dragon'),false);assert.deepEqual(fighters,[]);
 }
});

test('the Observatorio winner IA takes the tenth rematch before any final choice',()=>{
 const {g,choices}=fixture();
 g.keepsakes=KEEPSAKE_ORDER.slice(0,-1);
 const room=WORLD1_ROOMS['w1-yomi'];
 const observatory={roomId:room.id,roomDef:{...room,expedition:null},player:{...g.player,id:'ia',evo:4,xp:420},world1Seals:KEEPSAKE_ORDER.slice(0,-1)};
 enterWorld1(observatory);
 for(const station of observatory.world1.stations)station.done=true;
 assert.equal(awardSeal(observatory),false);
 observatory.clearedEncounters={[room.id]:[NEXT_CHAPTERS.yomi.bossId]};
 assert.equal(awardSeal(observatory),true);
 const checkpoint=unpackSave(packSave(observatory),'ia');
 g.secrets=checkpoint.secrets;
 assert.deepEqual(g.secrets['w1-yomi'],[IA_OBSERVATORY_SEAL]);
 updateFinalGauntlet(g);assert.equal(g.player.id,'ia');assert.equal(g.finalGauntlet.hero,'yomi');
 gather(g,'yomi');summon(g);
 assert.equal(g.finalGauntlet.guardian.gauntletBoss,'yomi');assert.equal(choices.length,0);
 assert.deepEqual(buildWorld1Scene('keepsakeIntro','yomi',{fighter:'ia'})[0].heroes,['ia']);
 g.finalGauntlet.guardian.hp=0;updateFinalGauntlet(g);
 g.playWorld1Cine=(id,hero)=>playWorld1Cine(g,id,hero);
 g.player.x=g.finalGauntlet.object.x-g.player.w/2;updateFinalGauntlet(g);
 const [rescue]=g.world1Cine.shots;
 assert.deepEqual(rescue.heroes,['ia']);assert.equal(rescue.title,'Cinta de las voces');
 assert.match(rescue.handoff,/Quimera/);assert.equal(choices.length,0);
 g.world1Cine.t=200;assert.equal(dismissWorld1Cine(g),true);
 gauntletCineEnded(g,'keepsakeRescue');updateFinalGauntlet(g);
 assert.equal(choices.length,1);assert.equal(choices[0].target,'quimera');
});
