import {atlasSelection,atlasProgress} from '../systems/hoku-atlas-model.js';
import {packSave,unpackSave} from '../systems/save.js';
import {createNacarBoss,nacarCoreOpen,updateNacarBoss,NACAR_ATTACK_NAMES} from '../systems/nacar-chapter.js';
import {drawNacarBoss} from '../worlds/nacar-seabed.js';
import test from'node:test';import assert from'node:assert/strict';
import{WORLD1_ROOMS,WORLD1_ORDER}from'../systems/world1-rooms.js';
import{ROSTER,findRoster}from'../characters/roster.js';
import{world1StartRoom,world1ChapterEntry}from'../systems/world1-progress.js';
import{MICHI_PAGES,MICHI_FRAGMENTS,passageVisible,updateMichiAdventure}from'../systems/michi-adventure.js';
import{interactMichiSanctuary,nearestSanctuaryPassage}from'../systems/michi-sanctuary.js';
import{gardenHas,interactMichiGarden,updateMichiGarden,absorbMichiGardenHit}from'../systems/michi-garden-life.js';
import{adventureRoomProgress,mergeAdventureProgress,applyAdventureProgress}from'../multiplayer/adventure-progress.js';
import{readMichiEffects}from'../systems/michi-duet.js';
import yomi from'../characters/art/yomi.js';import lantern from'../characters/art/yomi-lantern.js';
const room=WORLD1_ROOMS['w1-cat'];

test('the aquarium return snapshot survives a Nácar save and belongs only to that trip',()=>{
 const snapshot={evo:2,xp:164,hp:37,nineUsed:true};
 const game={roomId:'w1-nacar',player:{id:'nacar'},_aquariumMichi:snapshot};
 const saved=JSON.parse(JSON.stringify(packSave(game)));
 assert.deepEqual(unpackSave(saved,'nacar').aquariumMichi,snapshot);
 assert.equal(unpackSave({...saved,roomId:'hub'}).aquariumMichi,null);
 assert.equal(unpackSave({...saved,id:'cat'}).aquariumMichi,null);
 assert.deepEqual(saved.aquariumReturn,snapshot);
 assert.equal(unpackSave({...saved,aquariumReturn:{...snapshot,hp:0}}).aquariumMichi,null);
 assert.equal(unpackSave({...saved,aquariumReturn:null}).aquariumMichi,null);
 const legacy={...saved};delete legacy.aquariumReturn;
 assert.deepEqual(unpackSave(legacy).aquariumMichi,snapshot);
 assert.equal(unpackSave({...legacy,aquariumMichi:{...snapshot,hp:0}}).aquariumMichi,null);
 delete legacy.aquariumMichi;
 assert.equal(unpackSave(legacy).aquariumMichi,null);
});

test('the Anemone opens only after releasing its attack and closes with the actual damage window',()=>{
 const boss=createNacarBoss(()=>({}));
 const game={player:{x:9300,y:1430,w:32,h:32},world1:{stations:[{done:true}]},projectiles:[]};
 const labels=[];
 const context=new Proxy({fillText(text){labels.push(text);}},{get(target,key){return target[key]??(()=>{});}});
 const cue=()=>{
  drawNacarBoss(context,boss,{x:9300,y:1280},0,true);
  return labels.at(-1);
 };
 assert.equal(nacarCoreOpen(boss),false);
 assert.match(cue(),/CINCO PERLAS/);
 updateNacarBoss(boss,game);
 assert.equal(boss._nacarBoss.phase,'approach');
 assert.match(cue(),/DESPIERTA/);
 assert.equal(nacarCoreOpen(boss),false);
 for(const phase of ['warn','attack','rest']){
  boss._nacarBoss.clock=1;
  updateNacarBoss(boss,game);
  assert.equal(boss._nacarBoss.phase,phase);
  assert.equal(nacarCoreOpen(boss),phase==='rest');
 }
 assert.match(cue(),/núcleo abierto/i);
 boss.damageWindowRemaining=0;
 assert.equal(nacarCoreOpen(boss),false);
 assert.match(cue(),/NÚCLEO SE CIERRA/);
 boss._nacarBoss.phase='warn';
 assert.equal(NACAR_ATTACK_NAMES.length,5,'preview adds two authored attack patterns');
 for(const [attack,label] of NACAR_ATTACK_NAMES.entries()){
  boss._nacarBoss.attack=attack;
  assert.equal(cue(),label.toUpperCase());
  assert.equal(nacarCoreOpen(boss),false);
 }
});
const game=()=>({roomId:'w1-cat',roomDef:room,worldW:14400,worldH:2100,viewW:1280,viewH:720,cam:{x:0,y:0},player:{id:'cat',x:4360,y:1092,w:40,h:42,evo:4,xp:480,health:100,maxHealth:155,grounded:true,vy:0,vx:0},platforms:room.plats.map(([x,y,w,h])=>({x,y,w,h})),enemies:[],secrets:{},world1:{stations:room.seal.stations.map(s=>({...s,done:true}))},save(){this.saves=(this.saves||0)+1;}});
function use(g,id){const q=room.michiSanctuary.garden.mechanisms.find(q=>q.id===id);g.player.x=q.x-g.player.w/2;g.player.y=q.floor-g.player.h;g._michiGardenUse=0;return interactMichiGarden(g);}
test('V800 final roster has eleven distinct heroes and fifty-five real forms, with ten campaign seals',()=>{assert.equal(ROSTER.length, 12);assert.equal(new Set(ROSTER.map(h=>h.id)).size,12);assert.equal(ROSTER.flatMap(h=>h.forms).length,60);assert.equal(WORLD1_ORDER.length,10);const n=findRoster('nacar');assert.equal(n.forms.length,5);assert.ok(n.evoNames.some(n=>n.includes('Medusa')));assert.ok(n.evoNames.every(n=>!n.includes('Estrella')));assert.equal(world1StartRoom('nacar'),'w1-nacar');assert.deepEqual(world1ChapterEntry('w1-nacar',{hero:'nacar',previousRoom:'w1-nacar',resume:true}),{hero:'nacar',reset:false});assert.equal(yomi.draw,lantern.draw);assert.equal(findRoster('yomi').role,'guardiana');});
test('V800 flat chapter routes are actual trails and never consume E or teleport the player',()=>{const g=game();for(const a of room.michiSanctuary.passages.filter(a=>a.walkThrough)){g.player.x=a.x-g.player.w/2;g.player.y=a.floor-g.player.h;assert.equal(nearestSanctuaryPassage(g),null);const x=g.player.x;assert.equal(interactMichiSanctuary(g),false);assert.equal(g.player.x,x);}});
test('V800 two optional rooms have physical floors and earned hidden shortcuts',()=>{const g=game();assert.deepEqual(room.michiSanctuary.zones.filter(z=>z.secret).map(z=>z.id),['hollow','tide']);for(const a of room.michiSanctuary.passages.filter(a=>a.secret)){assert.equal(passageVisible(g,a),false);assert.ok(room.plats.some(p=>a.toX>p[0]&&a.toX<p[0]+p[2]&&a.toFloor===p[1]));}use(g,'hush');assert.ok(passageVisible(g,room.michiSanctuary.passages.find(p=>p.id==='crypt-hollow')));use(g,'wind');assert.ok(passageVisible(g,room.michiSanctuary.passages.find(p=>p.id==='canopy-tide')));});
test('V800 three separate chimes require the advertised order, recover from mistakes and save once per key',()=>{const g=game();use(g,'hollow-0');assert.equal(g._michiChime,0);for(const note of[2,0,1])use(g,'hollow-'+note);assert.ok(gardenHas(g,'hollow'));assert.equal(g._michiChime,0);for(const note of[2,0,1])use(g,'hollow-'+note);assert.equal(g.secrets['w1-cat'].filter(k=>k==='w1-cat-garden-hollow').length,1);assert.equal(g.player.xp,480);});
test('V800 optional race can be retried, rejects a shortcut out of the course and never grants growth',()=>{const g=game();use(g,'race');g.player.x=14000;updateMichiAdventure(g);assert.equal(g._michiRace.active,false);assert.equal(gardenHas(g,'race'),false);use(g,'race');g.player.x=7690;updateMichiAdventure(g);assert.ok(gardenHas(g,'race'));assert.equal(g.player.xp,480);use(g,'race');g._michiRace.t=901;updateMichiAdventure(g);assert.equal(g._michiRace.active,false);});
test('V800 guardian refuge requires positioning, absorbs one hit and respects its cooldown',()=>{const g=game();use(g,'guardian-0');assert.equal(g._michiLampGuard,180);assert.equal(absorbMichiGardenHit(g,0),false);assert.equal(absorbMichiGardenHit(g,999),true);assert.equal(absorbMichiGardenHit(g,9),false);use(g,'guardian-1');assert.equal(g._michiLampGuard,0);for(let i=0;i<360;i++)updateMichiGarden(g);use(g,'guardian-1');assert.equal(g._michiLampGuard,180);assert.equal(g.player.health,100);});
test('V800 all hundred memory identities have distinct meaningful captions and supported placements',()=>{const m=room.michiSanctuary.memories;assert.equal(m.length,100);assert.equal(new Set(m.map(m=>m.id)).size,100);assert.equal(new Set(m.map(m=>m.caption)).size,100);assert.equal(MICHI_PAGES.length,10);assert.equal(MICHI_FRAGMENTS.flat().length,100);for(const q of m){assert.ok(q.story.includes(q.title));assert.ok(room.plats.some(p=>q.x>=p[0]&&q.x<=p[0]+p[2]&&Math.abs(p[1]-q.y-27)<1));}});
test('V800 optional-room discoveries synchronize without granting seals or experience',()=>{const host=game();for(const n of[2,0,1])use(host,'hollow-'+n);use(host,'wind');host.player.id='cat';const state=mergeAdventureProgress(null,adventureRoomProgress(host),{roomId:'w1-cat'}),peer=game();peer.onlineAdventure=true;applyAdventureProgress(peer,state);assert.ok(gardenHas(peer,'hollow'));assert.ok(gardenHas(peer,'wind'));assert.equal(peer.player.xp,480);assert.deepEqual(peer.world1Seals,[]);});
test('V800 marine L snapshots preserve form and marine identity while rejecting unbounded projectiles',()=>{const s={kind:'wisp',x:100,y:200,vx:4,vy:-1,life:180,age:50,tail:true,marine:true,form:4,color:'#9de8e2',delay:3,delay0:20};const out=readMichiEffects([s]);assert.equal(out[0].marine,true);assert.equal(out[0].form,4);assert.equal(out[0].delay,3);assert.equal(readMichiEffects([{...s,vx:999}]),null);});
test('V800 Use chooses the nearest doorway over a neighbouring story interaction',()=>{for(const [id,key]of[['crypt-hollow','hush'],['canopy-tide','wind']]){const g=game(),a=room.michiSanctuary.passages.find(p=>p.id===id);use(g,key);g.player.x=a.x-g.player.w/2;g.player.y=a.floor-g.player.h;g._michiGardenUse=0;assert.equal(interactMichiSanctuary(g),true);assert.equal(g.player.x+g.player.w/2,a.toX);assert.equal(g.player.y+g.player.h,a.toFloor-3);}});

test('V800 Atlas preserves Nácar in the shared chapter and remembers her independently earned form',()=>{const storage={getItem:()=>JSON.stringify({nacar:3}),setItem(){}};const progress=atlasProgress(storage,null,[]);assert.equal(progress.earned.nacar,3);assert.deepEqual(atlasSelection('nacar','w1-nacar',2,progress),{hero:'nacar',room:'w1-nacar',form:2,allowed:true});assert.equal(atlasSelection('cat','w1-cat',4,{seals:['cat']}).form,4);});
test('V800 server accepts Nácar and restored Yomi in both authenticated multiplayer modes',async()=>{const{createRoomService}=await import('../netlify/lib/room-service.mjs'),{LocalRoomStore}=await import('../tools/local-multiplayer-server.mjs');for(const mode of['adventure','versus']){const s=createRoomService(new LocalRoomStore()),h=await s.create(mode),g=await s.join(h.roomId);await s.choose(h.roomId,h.identity,'nacar');await s.choose(h.roomId,g.identity,'yomi');await s.ready(h.roomId,h.identity);await s.ready(h.roomId,g.identity);const snap=await s.poll(h.roomId,h.identity);assert.equal(snap.phase,'playing');assert.deepEqual(snap.players.map(p=>p.characterId),['nacar','yomi']);await assert.rejects(()=>s.choose(h.roomId,h.identity,'fake'),e=>e.code==='INVALID_CHARACTER');}});
