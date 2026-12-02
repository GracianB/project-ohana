import test from 'node:test';import assert from 'node:assert/strict';
import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {enterWorld1,updateWorld1,awardSeal,world1NextObjective} from '../systems/world1-play.js';
import {STITCHO_PRACTICE,STITCHO_RAIL,stitchoGrowth,stitchoRailDone} from '../systems/stitcho-chapter.js';
import {STITCHO_CHAPTER_BOSS_ID,STITCHO_CHAPTER_ARENA} from '../systems/stitcho-chapter.js';
import {createStitchoBoss,drawStitchoBossSignals,updateStitchoBoss} from '../systems/stitcho-boss.js';
import {prepareChapterBossV2} from '../systems/chapter-boss-v2.js';
import {damageEnemy} from '../systems/mutations.js';
const make=()=>{const g={roomDef:WORLD1_ROOMS['w1-stitcho'],roomId:'w1-stitcho',world1Seals:[],player:{id:'stitcho',x:0,y:1094,w:28,h:40,xp:0,grounded:true,health:80},save(){},nums:{add(){}},fx:{emit(){}}};enterWorld1(g);return g;};
const roll=(g,x)=>{Object.assign(g.player,{x:x-14,_abilMove:'roll'});updateWorld1(g);};
test('workshop growth derives from permanent actions without repeat XP or rewards',()=>{
 const g=make();assert.equal(stitchoGrowth(g),0);
 g.world1.stations[0].done=true;assert.equal(stitchoGrowth(g),55);
 assert.match(world1NextObjective(g).label,/Raíl/);
 for(let x=2940;x<=3340;x+=10)roll(g,x);
 assert.equal(stitchoRailDone(g),true);assert.equal(g.player.xp,140);assert.equal(g.score,150);
 for(let x=2940;x<=3340;x+=10)roll(g,x);assert.equal(g.score,150);
 g.world1.stations[1].done=true;assert.equal(stitchoGrowth(g),260);
 g.world1.stations[2].done=true;assert.equal(stitchoGrowth(g),420);
 assert.equal(awardSeal(g),false,'repairs and rail cannot grant a boss victory');
 g.player.xp=900;stitchoGrowth(g);assert.equal(g.player.xp,900);
});
test('walking, discontinuous movement and interrupted rolls cannot restore the rail',()=>{
 for(const mode of ['walk','teleport','interrupt']){
  const g=make();g.world1.stations[0].done=true;
  if(mode==='walk')for(let x=2940;x<=3340;x+=10){g.player.x=x-14;updateWorld1(g);}
  if(mode==='teleport'){roll(g,2940);roll(g,3340);}
  if(mode==='interrupt'){roll(g,2940);roll(g,3060);g.player._abilMove=null;updateWorld1(g);roll(g,3340);}
  assert.equal(stitchoRailDone(g),false,mode);
 }
});
test('saved rail and repairs restore growth; legacy seals stay valid',()=>{
 const g=make();g.world1Stations={'w1-stitcho':[0,1]};g.secrets={'w1-stitcho':[STITCHO_RAIL.id]};enterWorld1(g);
 assert.equal(g.player.xp,260);assert.equal(stitchoRailDone(g),true);assert.equal(g.score,undefined);
 g.world1Seals=['stitcho'];enterWorld1(g);assert.equal(g.world1.sealed,true);
});

test('earned workshop seal restores final growth for collection revisits without score payout',()=>{const g=make();g.world1Seals=['stitcho'];enterWorld1(g);assert.equal(g.world1.sealed,true);assert.equal(g.player.xp,420);assert.equal(g.score||0,0);});

test('the optional Stitcho target responds to a real plasma bolt without granting progress',()=>{
 const g=make(),target=STITCHO_PRACTICE;
 g.player.x=target.x-110;
 const bolt={x:target.x-10,y:target.y-28,w:20,h:10,vx:14,life:10};
 g.projectiles=[{...bolt,owner:'enemy',shape:'bolt'},{...bolt,owner:'player',shape:'orb'}];
 updateWorld1(g);
 assert.equal(g.world1.stitchoPlasmaHit,undefined);
 g.projectiles=[{...bolt,owner:'player',shape:'bolt'}];
 updateWorld1(g);
 assert.equal(g.world1.stitchoPlasmaHit,true);
 assert.equal(g.player.xp,0);
 assert.equal(g.score,undefined);
 assert.equal(g.world1.stations.some(s=>s.done),false);
 assert.ok(g.roomDef.foes[0][4].leash.left>target.x+target.w/2);
 enterWorld1(g);
 assert.equal(g.world1.stitchoPlasmaHit,undefined);
});

test('the chapter Glitch shows and accepts damage only in its recovery',()=>{
 const maker=(x,y)=>({x,y,stun:0,invuln:0});
 const g={player:{x:8500,y:1094,w:28,h:40},cam:{x:8200,y:0},viewW:1200,projectiles:[]};
 const boss=createStitchoBoss(maker,()=>.5,{roomId:'w1-stitcho',encounterId:STITCHO_CHAPTER_BOSS_ID,x:8750,arena:STITCHO_CHAPTER_ARENA});
 const labels=[];
 const c=new Proxy({fillText(text){labels.push(text);}},{get(target,key){return target[key]??(()=>{});}});
 const cue=()=>{labels.length=0;drawStitchoBossSignals(c,boss,g.cam,0,true);return labels.includes('NÚCLEO ABIERTO · ATACA');};
 const tick=()=>{prepareChapterBossV2(boss,g);updateStitchoBoss(boss,g);};
 assert.equal(cue(),false);
 assert.equal(damageEnemy(boss,10),false);
 boss._glitch.clock=1;
 tick();
 assert.equal(boss._glitch.phase,'rest');
 assert.equal(cue(),false);
 tick();
 assert.equal(cue(),true);
 boss.damageWindowRemaining=0;
 assert.equal(cue(),false);
 boss._glitch.clock=1;
 tick();
 assert.equal(boss._glitch.phase,'warn');
 assert.equal(cue(),false);
 assert.equal(damageEnemy(boss,10),false);
 tick();
 boss._glitch.clock=1;
 tick();
 assert.equal(boss._glitch.phase,'attack');
 assert.equal(damageEnemy(boss,10),false);
 boss._glitch.clock=1;
 tick();
 assert.equal(boss._glitch.phase,'rest');
 tick();
 assert.equal(cue(),true);
 assert.equal(damageEnemy(boss,10),true);
 assert.equal(boss.hp,boss.max-10);
 boss._glitch.clock=1;
 tick();
 assert.equal(cue(),false);
 prepareChapterBossV2(boss,g);
 assert.equal(damageEnemy(boss,10),false);
 assert.equal(damageEnemy(createStitchoBoss(maker),10),true);
});
