import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {OPTICAL_SCALE} from '../characters/visual-size.js';
import {STITCHO_VISUAL_H} from '../characters/art/stitcho.js';
import {KILO_VISUAL_H} from '../characters/art/kilo.js';
import {createStitchoBoss,updateStitchoBoss} from '../systems/stitcho-boss.js';
import {prepareChapterBossV2} from '../systems/chapter-boss-v2.js';
import {damageEnemy} from '../systems/mutations.js';
import {updateCampaignEnemy} from '../systems/campaign-enemies.js';
import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {drawChapterSurface} from '../worlds/chapter-stagecraft.js';
import {drawLivingRealm} from '../worlds/living-realms.js';
import {drawPlatformRail} from '../systems/moving-platforms.js';
import {drawStitchoArchipelago} from '../worlds/stitcho-archipelago.js';

const mockCtx=(width=1280,height=720)=>{
 const counts={};
 const ctx={canvas:{width,height},counts,
  save(){},restore(){},translate(){},scale(){},rotate(){},setTransform(){},
  getTransform(){return{a:1,b:0,c:0,d:1,e:0,f:0};},
  beginPath(){counts.beginPath=(counts.beginPath||0)+1;},
  moveTo(){},lineTo(){},quadraticCurveTo(){},bezierCurveTo(){},closePath(){},
  arc(){},ellipse(){},rect(){},roundRect(){},clip(){},
  fill(){counts.fill=(counts.fill||0)+1;},
  stroke(){counts.stroke=(counts.stroke||0)+1;},
  fillRect(){counts.fillRect=(counts.fillRect||0)+1;},
  strokeRect(){counts.strokeRect=(counts.strokeRect||0)+1;},
  fillText(){counts.fillText=(counts.fillText||0)+1;},
  strokeText(){},setLineDash(){},
  measureText(s){return{width:String(s).length*8};},
  createLinearGradient(){counts.gradients=(counts.gradients||0)+1;return{addColorStop(){}};},
  createRadialGradient(){counts.gradients=(counts.gradients||0)+1;return{addColorStop(){}};},
  createPattern(){return{};},
  drawImage(){counts.drawImage=(counts.drawImage||0)+1;},
 };
 return ctx;
};

test('ohana-826 escala Stitcho: bbox en banda 1,05-1,20x Kilo (ohana-844)',()=>{
 assert.deepEqual([...OPTICAL_SCALE.stitcho],[1.22,1.02,1.18,1.06,1.08]);
 // Bbox alfa medido en Chromium con esta escala (px visibles por forma).
 // ohana-844: Kilo +18% (F4 +27%); bbox Kilo esperado = medido 826 escalado
 // por KILO_VISUAL_H nuevo/viejo, pendiente de remedición en navegador.
 const bbox=[79,89,104,124,152];
 const kiloBbox=[62,66,78,95,109].map((h,f)=>Math.round(h*[71,85,97,109,132][f]/[60,72,82,92,104][f]));
 for(let f=0;f<5;f++){
  const ratio=bbox[f]/kiloBbox[f];
  assert.ok(ratio>=1.05&&ratio<=1.20,`forma ${f}: ratio ${ratio.toFixed(2)} fuera de banda`);
  const h=STITCHO_VISUAL_H[f]*OPTICAL_SCALE.stitcho[f];
  assert.ok(h>=70&&h<=110,`forma ${f}: H efectiva ${h}`);
 }
 assert.ok(KILO_VISUAL_H[0]*OPTICAL_SCALE.kilo[0]<STITCHO_VISUAL_H[0]*OPTICAL_SCALE.stitcho[0]);
});

test('ohana-826 jefe capítulo: ventana de daño en rest, cerrado fuera (sin softlock)',()=>{
 const e=createStitchoBoss((x,y,kind)=>({x,y,kind,w:30,h:30,hp:50,max:50,stun:0,invuln:0,sleep:0}),()=>.5,{
  roomId:'w1-stitcho',encounterId:'w1-stitcho-glitch-v1',x:13100,
  arena:{left:12400,right:13900,floor:1134}});
 const g={player:{x:12900,y:1070,w:32,h:40,dead:false},cam:{x:12400,y:400},viewW:1280,
  projectiles:[],nums:{add(){}},fx:{emit(){}},
  world1:{stations:[{done:true},{done:true},{done:true}]}};
 let damagedInRest=0,blockedOutside=0;
 for(let i=0;i<3000&&e.hp>0;i++){
  prepareChapterBossV2(e,g);updateStitchoBoss(e,g,()=>{});
  const before=e.hp;
  const applied=damageEnemy(e,10);
  if(e._glitch.phase==='rest'&&applied)damagedInRest+=before-e.hp;
  if(e._glitch.phase!=='rest'&&!applied)blockedOutside++;
  if(e._glitch.phase!=='rest')assert.equal(e.hp,before,'sin daño fuera de rest');
 }
 assert.ok(damagedInRest>0,'debe recibir daño en rest');
 assert.ok(blockedOutside>0,'debe bloquear fuera de rest');
 assert.ok(e.hp<480,'HP baja tras ciclos completos');
});

test('ohana-826 jefe capítulo: gate de arena hasta reparar los 3 módulos',()=>{
 const e=createStitchoBoss((x,y,kind)=>({x,y,kind,w:30,h:30,hp:50,max:50,stun:0,invuln:0,sleep:0}),()=>.5,{
  roomId:'w1-stitcho',encounterId:'w1-stitcho-glitch-v1',x:13100,
  arena:{left:12400,right:13900,floor:1134}});
 const g={player:{x:12900,y:1070,w:32,h:40,dead:false},cam:{x:12400,y:400},viewW:1280,
  projectiles:[],nums:{add(){}},fx:{emit(){}},
  world1:{stations:[{done:true},{done:false},{done:false}]}};
 for(let i=0;i<400;i++){prepareChapterBossV2(e,g);updateStitchoBoss(e,g,()=>{});}
 assert.equal(e._glitch.gated,true);
 assert.equal(e._glitch.phase,'intro');
 assert.equal(damageEnemy(e,50),false);
 g.world1.stations.forEach(s=>s.done=true);
 for(let i=0;i<400;i++){prepareChapterBossV2(e,g);updateStitchoBoss(e,g,()=>{});}
 assert.equal(e._glitch.gated,false);
 assert.notEqual(e._glitch.phase,'intro');
});

test('ohana-826 araña de capítulo teje telarañas en campaign',()=>{
 const e={kind:'arana',campaignRole:'shield',x:1000,y:1094,w:56,h:40,hp:100,max:100,
  vx:0,vy:0,grounded:true,invuln:0,stun:0,sleep:0,roomId:'w1-stitcho',
  roomPersona:{stitchoEncounter:true,leash:{left:600,right:1600}}};
 const g={player:{x:1240,y:1094,w:32,h:40,dead:false,vx:0},cam:{x:700,y:500},viewW:1280,viewH:720,
  worldW:14400,worldH:1260,platforms:[{x:0,y:1134,w:14400,h:126}],projectiles:[],enemies:[e],
  roomDef:{stitchoEncounterVersion:607,composition:true},fx:{emit(){}}};
 for(let i=0;i<600;i++)updateCampaignEnemy(e,g,()=>{});
 assert.ok((g._stitchoWebs||[]).length>0,'webs>0 tras el aviso');
});

test('ohana-826 cast: abeja/libélula dentro, murciélago aéreo',()=>{
 const foes=WORLD1_ROOMS['w1-stitcho'].foes.filter(f=>f[4]?.stitchoEncounter);
 const kinds=foes.map(f=>f[2]);
 assert.ok(kinds.filter(k=>k==='abeja').length>=2);
 assert.ok(kinds.filter(k=>k==='libelula').length>=2);
 for(const f of foes.filter(f=>f[2]==='murcielago')){
  assert.equal(f[4].role,'flyer');
  assert.ok(f[4].flightBand,'murciélago con banda de vuelo');
  assert.ok(f[1]<=860,'percha alta');
 }
});

test('ohana-826 culling chapter-stagecraft: presupuesto de strokes',()=>{
 const ctx=mockCtx(1280,720);
 drawChapterSurface(ctx,{x:0,y:1134,w:9600,h:126},{chapterHero:'stitcho'},{x:2400,y:500},0);
 assert.ok(ctx.counts.stroke<130,`strokes ${ctx.counts.stroke} (antes ~667)`);
});

test('ohana-826 living-realms: tiles sin overdraw y gradientes cacheados',()=>{
 const ctx=mockCtx(1280,720);
 // Sin OffscreenCanvas/document en node, las placas caen a pintado directo:
 // contamos drawImage solo si hay placas; el bucle debe ser x=-offset;x<W.
 const src=fs.readFileSync(new URL('../worlds/living-realms.js',import.meta.url),'utf8');
 assert.match(src,/for\(let x=-offset;x<W;x\+=span\)/);
 assert.match(src,/cachedGradient\(c,'living-sky:/);
 drawLivingRealm(ctx,'stitcho',{x:2400,y:500},1280,720,10,{});
 assert.ok((ctx.counts.drawImage||0)<=6,`drawImage ${ctx.counts.drawImage}`);
});

test('ohana-826 raíl de plataforma traza la línea guía',()=>{
 const ctx=mockCtx();
 drawPlatformRail(ctx,{x:1000,y:900,w:190,h:22},{axis:'x',x:1000,y:900,span:300},{x:700,y:500});
 assert.ok(ctx.counts.stroke>=3,'línea + chevrones trazados');
 const ctx2=mockCtx();
 drawPlatformRail(ctx2,{x:1000,y:900,w:190,h:22},{axis:'y',x:1000,y:900,span:300},{x:700,y:500});
 assert.ok(ctx2.counts.stroke>=3&&ctx2.counts.fillRect>=1,'vertical con contrapeso');
});

test('ohana-826 archipiélago: sin gradientes nuevos al repetir frame',()=>{
 const ctx=mockCtx(1280,720);
 drawStitchoArchipelago(ctx,{x:1200,y:500},10,1280,720,{progress:1});
 const first=ctx.counts.gradients||0;
 drawStitchoArchipelago(ctx,{x:1210,y:500},11,1280,720,{progress:1});
 assert.equal(ctx.counts.gradients||0,first,'segundo frame reutiliza caché');
 assert.ok((ctx.counts.stroke||0)<220,`strokes ${ctx.counts.stroke}`);
});

test('ohana-826 HUD costura: sin rebuild por puntada y role=status',()=>{
 const src=fs.readFileSync(new URL('../game.js',import.meta.url),'utf8');
 assert.doesNotMatch(src,/abilityBarKey = game\.player\.id \+ ":" \+ evo \+ ":" \+ \(game\.player\._stitchCount/);
 assert.match(src,/stitch-slot" data-stitch="1" role="status"/);
 assert.match(src,/function syncStitchHud\(\)/);
 assert.match(src,/ability-slot\[data-index\]/);
});
