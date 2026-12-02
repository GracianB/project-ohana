import assert from 'node:assert/strict';
import test from 'node:test';
import {interactKiloA1,kiloA1Prompt,updateKiloA1} from '../worlds/kilo-a1-garden.js';

function garden(x=354){
 const g={roomId:'w1-kilo',roomDef:{kiloEncounterVersion:639,terraces:[]},
  player:{x:x-10,y:1104,w:20,h:30,xp:13,evo:0,grounded:true},
  world1:{stations:[{done:false}]},platforms:[],saves:0,save(){this.saves++;}};
 return g;
}

test('a Claro memory is local, persists only once, and leaves earned notes and form alone',()=>{
 const g=garden();
 assert.match(kiloA1Prompt(g),/Piedra de la bienvenida/);
 assert.equal(interactKiloA1(g).kind,'water');
 updateKiloA1(g);
 assert.equal(g.player._kiloA1Attention.kind,'memory');
 assert.equal(interactKiloA1(g).kind,'water');
 assert.deepEqual(g.secrets['w1-kilo'],['w1-kilo-a1-stone']);
 assert.equal(g.saves,1);
 assert.equal(g.player.xp,13);
 assert.equal(g.player.evo,0);
 assert.equal(g.world1.stations[0].done,false);
 g.roomId='w1-stitcho';
 updateKiloA1(g);
 assert.equal(g.player._kiloA1Attention,undefined);
 assert.equal(kiloA1Prompt(g),'');
 assert.equal(interactKiloA1(g),null);
});

test('the optional pond adds two reachable lily supports and restores them on return',()=>{
 const g=garden(5980);
 updateKiloA1(g);
 assert.equal(g.platforms.length,0);
 interactKiloA1(g);
 assert.equal(g.platforms.length,2);
 interactKiloA1(g);
 assert.equal(g.platforms.length,2);
 assert.ok(g.platforms.every(p=>p.kiloA1Lily&&p.w>90&&p.y<1134));
 g.platforms=[];
 updateKiloA1(g);
 assert.equal(g.platforms.length,2);
 const guest={...garden(5980),onlineAdventure:true};
 assert.ok(interactKiloA1(guest));
 assert.equal(guest.saves,0);
 assert.equal(guest.platforms.length,0);
});
