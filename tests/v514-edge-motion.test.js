import test from 'node:test';
import assert from 'node:assert/strict';
import { createFixedClock } from '../engine/clock.js';
import { stitchoWelcomeBeat } from '../systems/intro-stitcho-stage.js';
import { WORLD1_ROOMS } from '../systems/world1-rooms.js';
import { drawStitchoChapter } from '../systems/stitcho-chapter.js';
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
