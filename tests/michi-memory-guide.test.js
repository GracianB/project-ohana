import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {michiMemoryObjective,michiMemoryRegions,michiGuideAvailable,memoryZone} from '../systems/michi-memory-guide.js';
import {sanctuaryObjective} from '../systems/michi-sanctuary.js';
const roomDef=WORLD1_ROOMS['w1-cat'],r=roomDef.michiSanctuary;
function game({missing=[43],zone='court',secrets=[],sealed=true,guide=true}={}){
 const z=r.zones.find(z=>z.id===zone);
 return {roomId:'w1-cat',roomDef,player:{id:'cat',x:z.x+220,y:z.floor-42,w:40,h:42},
  world1:{sealed,stations:roomDef.seal.stations.map(s=>({...s,done:sealed}))},
  expedition:{done:roomDef.expedition.nodes.map(n=>n.id)},secrets:{'w1-cat':secrets.map(id=>'w1-cat-garden-'+id)},
  world1Collect:{rooms:{cat:{found:Array.from({length:100},(_,i)=>i).filter(i=>!missing.includes(i)),relic:false}}},
  world1CollectUI:{michiGuide:guide}};
}
test('every one of the hundred authored memories belongs to one physical region',()=>{
 const g=game({missing:Array.from({length:100},(_,i)=>i)});
 const rows=michiMemoryRegions(g);
 assert.equal(rows.reduce((n,r)=>n+r.total,0),100);
 assert.equal(rows.reduce((n,r)=>n+r.found,0),0);
 for(const m of r.memories)assert.ok(memoryZone(r.zones,m.x,m.y),'memory '+m.id);
 assert.equal(rows.find(z=>z.id==='tide').label,'Escondite sin descubrir');
 assert.equal(rows.find(z=>z.id==='hollow').unlocked,false);
});
test('gallery memory follows the balcony rather than unreachable coordinates',()=>{
 const g=game(),before=JSON.stringify(g);
 const plan=michiMemoryObjective(g);
 assert.equal(plan.kind,'passage');assert.equal(plan.passage,'court-gallery');
 assert.equal(plan.targetId,43);assert.deepEqual(sanctuaryObjective(g),plan);
 assert.equal(JSON.stringify(g),before);
 const there=michiMemoryObjective(game({zone:'gallery'}));
 const item=r.memories.find(m=>m.id===43);
 assert.equal(there.kind,'memory');assert.deepEqual([there.x,there.y],[item.x,item.y]);
});
test('locked aquarium directs to the wind flower; unlocked aquarium uses its real portal',()=>{
 const missing=[70,71,72,73,74,75];
 let g=game({missing,zone:'canopy'});
 assert.equal(michiMemoryObjective(g).kind,'unlock');
 assert.equal(michiMemoryObjective(g).label,'Flor del viento');
 assert.equal(michiMemoryRegions(g).find(z=>z.id==='tide').unlocked,false);
 g=game({missing,zone:'canopy',secrets:['wind']});
 assert.equal(michiMemoryObjective(g).passage,'canopy-tide');
 assert.equal(michiMemoryRegions(g).find(z=>z.id==='tide').unlocked,true);
});
test('root hideout requires the hush bell and never an invented unlock',()=>{
 const missing=[10,11,12,13,14,15];
 const g=game({missing,zone:'crypt'}),before=JSON.stringify(g);
 assert.equal(michiMemoryObjective(g).kind,'unlock');
 assert.equal(michiMemoryObjective(g).label,'Campana de las raíces');
 assert.equal(JSON.stringify(g),before);
 assert.equal(michiMemoryObjective(game({missing,zone:'crypt',secrets:['hush']})).passage,'crypt-hollow');
});
test('guidance is optional, earned and disabled in online play or completed albums',()=>{
 const g=game({sealed:false});assert.equal(michiMemoryObjective(g),null);
 assert.equal(michiGuideAvailable(game({missing:Array.from({length:76},(_,i)=>i)})),false);
 assert.equal(michiMemoryObjective(game({guide:false})),null);
 assert.equal(michiMemoryObjective(game({missing:[]})),null);
 for(const mode of ['onlineAdventure','onlineVersus']){
  const g=game();g[mode]=true;assert.equal(michiMemoryObjective(g),null);
 }
});
