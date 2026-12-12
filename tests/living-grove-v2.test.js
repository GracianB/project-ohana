import test from 'node:test';
import assert from 'node:assert/strict';
import {enterKiloGrove,groveAbility,interactGrove,grovePrompt,updateKiloGrove,groveSnapshot} from '../systems/kilo-grove.js';

function game(hero='kilo'){
 return {roomId:'hub',t:30,platforms:[],player:{id:hero,x:900,y:1080,w:24,h:28,vx:0,vy:0,grounded:true,facing:1,xp:0},secrets:{},score:0,save(){this.saved=(this.saved||0)+1},nums:{add(){}}};
}

test('Kilo Grove has a differentiated living contract: currents and swallows',()=>{
 const g=game();enterKiloGrove(g);const before=g.kiloGrove.swallows[0].x;
 g.player.x=1450;g.player.y=700;g.player.vx=0;g.player.vy=0;g.player.grounded=false;
 updateKiloGrove(g);
 assert.ok(g.kiloGrove.currents.some(c=>c.flow>0),'the player should enter a wind current');
 assert.notEqual(g.player.vy,0,'wind should alter vertical movement');
 assert.notEqual(g.kiloGrove.swallows[0].x,before,'fauna should drift/react');
});

test('Nacar reads a current and persists a discovery while other heroes hear it',()=>{
 const nacar=game('nacar');enterKiloGrove(nacar);nacar.player.x=1880;nacar.player.y=820;
 assert.match(grovePrompt(nacar),/leer la corriente/);assert.equal(groveAbility(nacar,nacar.player,0),true);
 assert.equal(nacar.secrets.hub.includes('hub-wind-bell-east'),true);assert.equal(nacar.score,90);assert.equal(nacar.saved,1);
 const revisit=game('cat');revisit.secrets={hub:['hub-wind-bell-east']};enterKiloGrove(revisit);
 assert.equal(revisit.kiloGrove.discoveries['hub-wind-bell-east'],true);
});

test('Grove discoveries are bounded and never double reward',()=>{
 const g=game('cat');enterKiloGrove(g);g.player.x=1880;g.player.y=820;
 assert.equal(interactGrove(g),true);const score=g.score;assert.equal(interactGrove(g),false);assert.equal(g.score,score);
 const snap=groveSnapshot(g);assert.equal(snap.discoveries['hub-wind-bell-east'],true);assert.equal(snap.swallows,3);
});

test('Reduced motion freezes current fauna drift but keeps persistent interaction available',()=>{
 const g=game('kilo');g.reduceMotion=true;enterKiloGrove(g);g.player.x=1450;g.player.y=560;const bird=g.kiloGrove.swallows[0];const x=bird.x;updateKiloGrove(g);assert.equal(bird.x,x,'reduced motion should stop fauna animation');
 assert.equal(groveAbility(g,g.player,0),false,'the current discovery is not at the shrine');
});
