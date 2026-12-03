import test from 'node:test';
import assert from 'node:assert/strict';
import {ROSTER} from '../characters/roster.js';
import {castEvolutionAttack,summonDanceFleet,startBattleCompanion,updateEvolutionAttacks,POWER_LEVELS} from '../systems/evolution-attacks.js';
function game(id='stitcho',evo=0){return {roomId:'hub',worldW:3000,t:0,player:{id,evo,x:100,y:100,w:40,h:50,facing:1,health:20},enemies:Array.from({length:6},(_,i)=>({x:180+i*65,y:100,w:36,h:50,hp:10000})),fx:{emit(){}},nums:{add(){}}};}
function tick(g,n){for(let i=0;i<n;i++){g.player.x+=(g.player.vx||0);updateEvolutionAttacks(g,(_g,e,d)=>{e.hp-=d;return true;},(p,n)=>{p.health+=n;});}}
test('each hero has two damaging evolution attacks',()=>{for(const hero of ROSTER)for(const index of [4,5]){const g=game(hero.id,4);castEvolutionAttack(g,index);tick(g,180);assert.ok(g.enemies.some(e=>e.hp<10000),hero.id+' '+index);}});
test('IA spends one forward mark and anchors all three pulses without moving the zone with the target',()=>{
 const g=game('ia',4);
 const [inFront,marked,distant]=g.enemies;
 inFront.x=0;inFront._yomiMarkUntil=100;
 marked._yomiMarkUntil=100;distant._yomiMarkUntil=100;
 castEvolutionAttack(g,5);
 const {zone}=g._evolutionAttacks.moves[0];
 assert.equal(zone.x,marked.x+marked.w/2);
 assert.equal(marked._yomiMarkUntil,0);
 assert.equal(inFront._yomiMarkUntil,100);
 assert.equal(distant._yomiMarkUntil,100);
 marked.x=1000;
 distant.x=zone.x-distant.w/2;
 tick(g,100);
 assert.equal(marked.hp,10000);
 assert.equal(distant.hp,10000-3*58);
 assert.equal(inFront.hp,10000);
});
test('Yomi still repeats its last cuts without consuming an analyzed target',()=>{
 const g=game('yomi',4);
 g.player._spectralCuts=[{x:25,y:40,face:1}];
 g.enemies[0]._yomiMarkUntil=100;
 castEvolutionAttack(g,5);
 assert.deepEqual(g._evolutionAttacks.moves[0].cuts,g.player._spectralCuts);
 assert.equal(g.enemies[0]._yomiMarkUntil,100);
});
test('late thunder strikes survive their staggered warning period',()=>{const g=game('chispin',4);castEvolutionAttack(g,5);tick(g,80);assert.ok(g.enemies.every(e=>e.hp<10000));});
test('dance fleet grows, hits distant enemies and heals only with a hit',()=>{for(let evo=0;evo<5;evo++){const g=game('stitcho',evo);summonDanceFleet(g);assert.equal(g._evolutionAttacks.drones.length,evo+1);tick(g,80);assert.ok(g.player.health>20);assert.ok(g.enemies.some(e=>e.hp<10000));}const g=game();g.enemies=[];summonDanceFleet(g);tick(g,80);assert.equal(g.player.health,20);});
test('baby companions stay beside the hero and attack repeatedly in world space',()=>{for(const hero of ROSTER){const g=game();g.enemies=[{x:340,y:100,w:40,h:50,hp:10000}];assert.equal(startBattleCompanion(g,hero.id),true);tick(g,150);assert.ok(Math.abs(g._evolutionAttacks.guest.x-(g.player.x+g.player.w/2))<=90);assert.equal(g._evolutionAttacks.guest.y,g.player.y+g.player.h);assert.ok(g.enemies[0].hp<9970);assert.equal(g.enemies.length,1);tick(g,250);assert.ok(g._evolutionAttacks.guest);const hp=g.enemies[0].hp;tick(g,70);assert.equal(g.enemies[0].hp,hp,"encore adds no extra damage after existing fields expire");tick(g,10);assert.equal(g._evolutionAttacks.guest,null);}});
test('room transitions and death discard companion attacks',()=>{const g=game();startBattleCompanion(g,'kilo');summonDanceFleet(g);g.roomId='beach';tick(g,1);assert.equal(g._evolutionAttacks.guest,null);assert.equal(g._evolutionAttacks.drones.length,0);startBattleCompanion(g,'kilo');g.player.dead=true;tick(g,1);assert.equal(g._assist,null);});
test('one new attack per evolution with U unlocked from baby',()=>assert.deepEqual(POWER_LEVELS,[0,1,2,0,3,4]));
