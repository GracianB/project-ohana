import test from 'node:test';
import assert from 'node:assert/strict';
import {ROOMS} from '../systems/map.js';
import {enterAdventure,interactAdventure,updateAdventure,adventureSnapshot,adventurePrompt} from '../systems/room-adventures.js';
function game(roomId='hub'){
 const g={roomId,worldH:1260,player:{id:'kilo',x:0,y:0,w:30,h:40,evo:2,xp:0},score:0,enemies:[],fx:{emit(){}},nums:{add(){}},
  platforms:ROOMS[roomId].plats.map(([x,y,w,h])=>({x,y,w,h}))};
 const a=enterAdventure(g);if(a){g.player.x=a.x-15;g.player.y=a.y-40;}return g;
}
const ticks=(g,n)=>{for(let i=0;i<n;i++)updateAdventure(g);};
test('nine real rooms have grounded interactive challenges; boss arena stays clear',()=>{
 for(const id of Object.keys(ROOMS)){const g=game(id),a=g.adventure;if(id==='boss'){assert.equal(a,null);continue;}
 assert.ok(g.platforms.some(p=>p.h>40&&a.x>=p.x&&a.x<=p.x+p.w&&a.y===p.y),id);
 assert.match(adventurePrompt(g),/^E · /);assert.ok(a.path.length>=3);assert.ok(a.duration>=2400);}
});
test('race requires ordered world-space rings and rewards only once per run',()=>{
 const g=game('jungle');assert.equal(interactAdventure(g),true);const path=g.adventure.path;
 const last=path.at(-1);g.player.x=last.x-15;g.player.y=last.y-20;ticks(g,1);assert.equal(g.adventure.index,0);
 for(const r of path){g.player.x=r.x-15;g.player.y=r.y-20;ticks(g,1);}
 assert.equal(g.adventure.phase,'won');assert.ok(g.player.xp>0);const xp=g.player.xp;ticks(g,100);assert.equal(g.player.xp,xp);
 enterAdventure(g);assert.equal(g.adventure.phase,'won');assert.equal(interactAdventure(g),false);
});
test('timed race can be retried without paying a reward for failure',()=>{
 const g=game('jungle');interactAdventure(g);g.adventure.left=1;ticks(g,1);assert.equal(g.adventure.phase,'ready');assert.equal(g.player.xp,0);
 assert.equal(interactAdventure(g),true);assert.equal(g.adventure.index,0);
});
test('ambush warns before spawning, includes two waves and an elite guardian',()=>{
 const g=game('beach');interactAdventure(g);assert.equal(g.adventure.phase,'warning');assert.equal(g.enemies.length,0);
 ticks(g,60);assert.equal(g.enemies.length,0);ticks(g,100);assert.equal(g.adventure.phase,'fighting');assert.ok(g.enemies.length>=2);assert.ok(g.enemies.every(e=>!e.canSplit));
 g.enemies.forEach(e=>e.hp=0);ticks(g,1);assert.equal(g.adventure.wave,1);assert.equal(g.adventure.phase,'warning');
 ticks(g,130);assert.ok(g.enemies.some(e=>e.hp>0&&e.elite));assert.equal(g.player.xp,0);
 g.enemies.forEach(e=>e.hp=0);ticks(g,1);assert.equal(g.adventure.phase,'won');assert.equal(adventureSnapshot(g).medals,1);
});
test('death removes the optional wave and never awards a phantom completion',()=>{
 const g=game('lab');const regular={hp:200};g.enemies.push(regular);interactAdventure(g);ticks(g,140);assert.ok(g.enemies.length>1);
 g.player.dead=true;ticks(g,1);assert.deepEqual(g.enemies,[regular]);assert.equal(g.adventure.phase,'ready');assert.equal(g.player.xp,0);
});

test('hub rift turns a Kilo solar-flight rune route into two telegraphed waves and rewards harmony once',()=>{
 const g=game('hub');g.player._kiloFlightT=120;
 assert.equal(g.adventure.kind,'rift');assert.match(adventurePrompt(g),/runas, vuelo y guardián/);
 assert.equal(interactAdventure(g),true);
 const path=g.adventure.path,last=path.at(-1);g.player.x=last.x-15;g.player.y=last.y-20;ticks(g,1);assert.equal(g.adventure.index,0,'runes must be crossed in order');
 for(const rune of path){g.player.x=rune.x-15;g.player.y=rune.y-20;ticks(g,1);}
 assert.equal(g.adventure.phase,'warning');assert.equal(adventureSnapshot(g).attuned,path.length);
 assert.equal(g.player.xp,0,'the route alone does not grant the completion reward');
 ticks(g,150);assert.equal(g.adventure.phase,'fighting');assert.ok(g.adventure.spawned.some(e=>e.hp>0));
 g.adventure.spawned.forEach(e=>e.hp=0);ticks(g,1);assert.equal(g.adventure.wave,1);assert.equal(g.adventure.phase,'warning');
 ticks(g,180);assert.equal(g.adventure.phase,'fighting');g.adventure.spawned.forEach(e=>e.hp=0);ticks(g,1);
 assert.equal(g.adventure.phase,'won');assert.ok(g.player.xp>=28+2*8+Math.min(4,path.length)*6);assert.ok(g.score>=650+Math.min(4,path.length)*75);
 const xp=g.player.xp;ticks(g,120);assert.equal(g.player.xp,xp);assert.equal(adventureSnapshot(g).medals,1);
});
test('Stitcho can resonate by rolling through runes but the rift remains completable without a character gate',()=>{
 const g=game('hub');g.player.id='stitcho';interactAdventure(g);const path=g.adventure.path;
 for(const rune of path){g.player.x=rune.x-15;g.player.y=rune.y-20;g.player.vx=6;g.player._abilMove='roll';ticks(g,1);}
 assert.equal(g.adventure.phase,'warning');assert.equal(g.adventure.attuned,path.length);
 const other=game('hub');interactAdventure(other);for(const rune of other.adventure.path){other.player.x=rune.x-15;other.player.y=rune.y-20;ticks(other,1);}
 assert.equal(other.adventure.phase,'warning');assert.equal(other.adventure.attuned,0);
});

test('the new hub rift uses a separate medal key so old luciérnaga progress does not suppress it',()=>{
 const g=game('hub');g.adventureMedals.hub=true;enterAdventure(g);assert.equal(g.adventure.kind,'rift');assert.equal(g.adventure.phase,'ready');
});
test('a new character run does not inherit medals from the previous player',()=>{
 const g=game();g.adventureMedals.hub=true;g.player={...g.player};enterAdventure(g);assert.equal(g.adventure.phase,'ready');
});
