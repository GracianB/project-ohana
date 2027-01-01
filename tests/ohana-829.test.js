import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {drawFritaAtmosphere} from '../systems/frita-chapter-art-v614.js';
import {drawChapterBossV2} from '../systems/chapter-boss-art-v2.js';
import {drawSigns} from '../systems/map.js';
import {drawHazards} from '../systems/hazards.js';
import {drawIslandSprings} from '../systems/island-springs.js';
import {drawChampionSignals} from '../systems/enemy-champions.js';

const mockCtx=(width=1280,height=720)=>{
 const counts={};
 const ctx={canvas:{width,height},counts,
  save(){},restore(){},translate(){},scale(){},rotate(){},setTransform(){},
  getTransform(){return{a:1,b:0,c:0,d:1,e:0,f:0};},
  beginPath(){counts.beginPath=(counts.beginPath||0)+1;},
  moveTo(){},lineTo(){},quadraticCurveTo(){},bezierCurveTo(){},closePath(){},
  arc(){},arcTo(){},rect(){},roundRect(){},clip(){},
  ellipse(){counts.ellipse=(counts.ellipse||0)+1;},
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

test('ohana-829 atmósfera Frita: guard de héroe',()=>{
 const ajena=mockCtx();
 drawFritaAtmosphere(ajena,{viewW:1280,viewH:720,roomDef:{hero:'yomi'}},{x:0},10);
 assert.deepEqual(ajena.counts,{},'nada se pinta en sala ajena (antes 18 fill + 1 grad)');
 const propia=mockCtx();
 drawFritaAtmosphere(propia,{viewW:1280,viewH:720,roomDef:{hero:'frita'}},{x:0},10);
 assert.equal(propia.counts.fill,18);assert.equal(propia.counts.gradients,1);
});

test('ohana-829 boss-art: gradientes cacheados entre frames',()=>{
 const ctx=mockCtx();
 const e={roomId:'w1-yomi',miniBoss:true,x:1000,y:900,w:184,h:224,hp:800,max:940,
  _spiritGuide:{phase:'idle',clock:40,aim:1}};
 assert.equal(drawChapterBossV2(ctx,e,{x:500,y:400},73),true);
 const first=ctx.counts.gradients;
 // La caché también dedupe dentro del frame: 36 creaciones -> 10 claves únicas.
 assert.ok(first>0&&first<=15,`primer frame calienta caché (${first} únicos, antes 36/frame siempre)`);
 drawChapterBossV2(ctx,e,{x:500,y:400},74);
 assert.ok(ctx.counts.gradients-first<=4,
  `segundo frame casi sin gradientes nuevos (+${ctx.counts.gradients-first})`);
});

test('ohana-829 estrellas: batch en living-realms',()=>{
 // En Node no hay OffscreenCanvas y las placas se pintan directo: el conteo
 // total no sirve; se verifica la forma del batch + medición en navegador.
 const src=fs.readFileSync(new URL('../worlds/living-realms.js',import.meta.url),'utf8');
 assert.match(src,/c\.fillStyle=p\.mist\+'88';c\.beginPath\(\);/);
 assert.doesNotMatch(src,/oval\(c,x,y,i%7\?1:2/);
 assert.match(src,/const halos=Array\.from\(\{length:8\}/);
});

test('ohana-829 culling props: signs/pits/hazards/springs/champion',()=>{
 const room={width:9600,doors:{right:'hub',left:null},
  hazards:[{x:100,y:1100,w:200,h:100,type:'death'},{x:8000,y:1100,w:200,h:100,type:'death'}]};
 const s=mockCtx();drawSigns(s,room,{x:0,y:400},10,0,1280);
 assert.equal(s.counts.gradients,1,'solo el pit visible (antes 2)');
 assert.equal(s.counts.fillText,1,'sign lejos culleado (antes 3)');
 const hz=mockCtx();drawHazards(hz,'hub',{x:0,y:0},10,false,1280);
 assert.equal(hz.counts.gradients,1,'hazard de 2340 culleado (antes 2)');
 const sp=mockCtx();
 drawIslandSprings(sp,{roomId:'hub',viewW:1280,viewH:720,
  islandSprings:{room:'hub',pads:[{x:100,y:600,cd:0,flash:0},{x:9000,y:600,cd:0,flash:0}]}},
  {x:0,y:0},10);
 assert.equal(sp.counts.fill,6,'un pad visible (antes 12 con el lejano)');
 const ch=mockCtx();
 drawChampionSignals(ch,{player:{},viewW:1280,viewH:720,enemies:[
  {x:100,y:100,w:40,h:40,hp:10,_champion:{phase:'warning',left:24,angle:0}},
  {x:9000,y:100,w:40,h:40,hp:10,_champion:{phase:'warning',left:24,angle:0}}]},{x:0,y:0});
 assert.equal(ch.counts.fillText,1,'élite lejana culleada (antes 2)');
});

test('ohana-829 marcas Yomi: culling antes del cap',()=>{
 const src=fs.readFileSync(new URL('../systems/abilities.js',import.meta.url),'utf8');
 const fn=src.slice(src.indexOf('function drawYomiMarks'));
 assert.match(fn.slice(0,900),/visible >= 18[\s\S]*e\.x \+ e\.w < cam\.x - 40/);
});
