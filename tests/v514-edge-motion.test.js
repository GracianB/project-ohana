import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixedClock } from '../engine/clock.js';
import { stitchoWelcomeBeat } from '../systems/intro-stitcho-stage.js';
import { WORLD1_ROOMS } from '../systems/world1-rooms.js';
import { drawStitchoChapter, interactStitchoRebelCache, stitchoRebelPrompt, STITCHO_REBEL_CACHE } from '../systems/stitcho-chapter.js';
import { OWN_EVOLUTION_CINE } from '../systems/evo-cine/presentation.js';
import { readFileSync } from 'node:fs';

test('V514 selector portrait clock advances through ordinary RAF timestamps',()=>{
 const clock=createFixedClock({stepMs:1000/30,maxSteps:1});let state=0;
 assert.equal(clock.advance(1000,()=>state++),0);
 assert.equal(clock.advance(1034,()=>state++),1);
 assert.equal(state,1,'portrait pose must advance after a normal frame interval');
 assert.equal(clock.advance(1068,()=>state++),1);
 assert.equal(state,2,'successive animation frames continue advancing selector state');
});

test('V514 reduced-motion intro keeps a slow ambient clock while authored gestures stay suppressed',()=>{
 const quiet=stitchoWelcomeBeat(2.05,true),a=stitchoWelcomeBeat(0.4),b=stitchoWelcomeBeat(2.05);
 assert.equal(quiet.reduced,true);assert.equal(quiet.phase,'idle');
 assert.equal(quiet.shock,0);assert.equal(quiet.antenna,0);assert.equal(quiet.tail,0);
 assert.notEqual(quiet.breath,stitchoWelcomeBeat(4.05,true).breath,'reduced mode retains only a very low-amplitude breath');
 assert.ok(Math.abs(quiet.breath-.5)<=.035);
 assert.notEqual(a.phase,b.phase,'normal intro time must reach a different authored act');
 assert.ok(b.shock>0,'Stitcho shock act must be time-dependent');
 const intro=readFileSync(new URL('../systems/intro.js',import.meta.url),'utf8');
 const theatre=readFileSync(new URL('../systems/theatre-stage.js',import.meta.url),'utf8');
 assert.match(intro,/const visualClock=frozenE2E\?0:storyTime/);
 assert.match(intro,/scene\(reduce\?\(frozenE2E\?0\.7:visualClock\*\.15\)/);
 assert.match(theatre,/const at=reduceMotion\?t\*\.15:t/);
});

test('V514 Stitcho stage remains wired to the real room encounter and renderer',()=>{
 const room=WORLD1_ROOMS['w1-stitcho'];
 assert.equal(room.stitchoEncounterVersion,607);
 assert.equal(typeof drawStitchoChapter,'function');
 assert.equal(room.stitchoArena.left,12400);
});

test('Stitcho optional rebel cache saves only a room secret and leaves campaign progress and rewards unchanged',()=>{
 const g={roomId:'w1-stitcho',roomDef:WORLD1_ROOMS['w1-stitcho'],world1:{sealed:false,stations:[{done:false},{done:false},{done:false}]},player:{x:STITCHO_REBEL_CACHE.x-14,y:1094,w:28,h:40,xp:55},secrets:{},score:0,save(){this.saved=JSON.stringify(this.secrets);}};
 assert.match(stitchoRebelPrompt(g),/opcional/);assert.equal(interactStitchoRebelCache(g),true);
 assert.equal(g.saved,JSON.stringify({'w1-stitcho':[STITCHO_REBEL_CACHE.key]}));
 assert.equal(g.world1.stations.some(s=>s.done),false);assert.equal(g.player.xp,55);assert.equal(g.score,0);
 assert.equal(stitchoRebelPrompt(g),null);assert.equal(interactStitchoRebelCache(g),false);
});

test('active Stitcho evolution is routed through family-own and gives its reveal a seam tear',()=>{
 assert.ok(OWN_EVOLUTION_CINE.stitcho,'the live presentation route must use family-own');
 assert.equal(OWN_EVOLUTION_CINE.stitcho.evoCinePhase(3.35),'revelacion');
 const source=readFileSync(new URL('../systems/evo-cine/family-own.js',import.meta.url),'utf8');
 assert.match(source,/theme\.id==='stitcho'&&!reduced/);assert.match(source,/tear\*\.32/);
 const route=readFileSync(new URL('../systems/evo-cine/presentation.js',import.meta.url),'utf8');
 assert.match(route,/\.\.\.FAMILY_OWN_CINE/);
});
