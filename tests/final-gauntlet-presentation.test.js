import test from 'node:test';import assert from 'node:assert/strict';
import {gauntletPresentation,gauntletAccessibleText,gauntletHudLayout,guardianCameraFrame} from '../systems/final-gauntlet.js';

test('Claro mobile camera frames its own guardian without a mirror state',()=>{
 const guardian={x:690,y:930,w:180,h:176,hp:360,_kiloGuardianV606:true,_drummer:{phase:'waiting'}};
 const game={roomId:'w1-kilo',player:{x:610,y:1040,w:40,h:56},enemies:[guardian],finalGauntlet:null};
 assert.equal(guardianCameraFrame(game,390),null);
 guardian._drummer.phase='warn';
 assert.equal(guardianCameraFrame(game,390).guardianY,930+176*.43);
 assert.equal(guardianCameraFrame(game,900),null);
});
const fixture=()=>({finalGauntlet:{phase:'fight',hero:'cuerno',found:['kilo'],guardian:{hp:450,max:740,damageWindowRemaining:195,_prismBeast:{phase:'rest'}}}});
const measure={font:'12px sans-serif',measureText(text){return {width:text.length*(Number(this.font.match(/(\d+)px/)?.[1])||12)*.58};}};
test('the guardian cannot advertise an opening after its damage budget closes',()=>{
 const g=fixture();assert.equal(gauntletPresentation(g).open,true);assert.match(gauntletAccessibleText(g),/APERTURA/);g.finalGauntlet.guardian.damageWindowRemaining=0;assert.equal(gauntletPresentation(g).open,false);assert.doesNotMatch(gauntletAccessibleText(g),/ATACA AHORA/);
 g.finalGauntlet.guardian._prismBeast={phase:'warn',technique:{name:'Galope del alba',cue:'Sal de todo el corredor antes de que empiece la carga.'}};const text=gauntletAccessibleText(g);assert.match(text,/Galope del alba/);assert.match(text,/corredor/);assert.match(text,/AVISO/);
 g.finalGauntlet.phase='released';assert.match(gauntletAccessibleText(g),/recuperar Primer pincel/);g._pendingWorld1Cine={id:'keepsakeRescue'};assert.equal(gauntletAccessibleText(g),'');
});
test('guardian instructions wrap at real font sizes across phone, desktop and landscape',()=>{
 const g=fixture();g.finalGauntlet.guardian._prismBeast={phase:'warn',technique:{name:'Galope del alba',cue:'La franja muestra todo el recorrido de una carga larga y rápida: sal de su corredor antes de que comience.'}};const p=gauntletPresentation(g);
 for(const [W,H]of [[390,844],[1440,900],[844,390]]){
  const L=gauntletHudLayout(measure,p,W,H);assert.ok(L.x>=0&&L.x+L.w<=W);assert.ok(L.y>=0&&L.y+L.h<=H);assert.ok(L.bodySize>=11);measure.font=`${L.bodySize}px Outfit`;
  assert.ok(L.cue.every(line=>measure.measureText(line).width<=L.w-28));assert.equal(L.cue.join(' '),p.cue);if(W===390){assert.ok(L.cue.length>=3);assert.ok(L.y>=94&&L.y<150,'clears the player card without dropping into the duel');}
 }
});

import {drawGauntletWorld,updateGauntletGuardian} from '../systems/final-gauntlet.js';
test('charge warning covers its entire committed travel and prism shows both real beam heights',()=>{
 const rectangles=[],c=new Proxy({fillRect(...r){rectangles.push(r);}}, {get(target,key){return key in target?target[key]:()=>{};}}),g=fixture(),v=g.finalGauntlet,e=v.guardian;v.object={x:9360,y:1119};e.x=9270;e.y=910;e.w=184;e.h=224;e._prismBeast={phase:'warn',chargePath:{from:9362,to:10058,y:1134}};
 drawGauntletWorld(c,g,{x:9000,y:400});const corridor=rectangles.find(r=>r[1]===604&&r[3]===130);assert.ok(corridor,'the visible warning marks the damaging body corridor');assert.ok(corridor[0]<=9362-9000-e.w*.65);assert.ok(corridor[0]+corridor[2]+1e-8>=10058-9000+e.w*.65,'charge destination cannot extend past its warning');
 rectangles.length=0;v.hero='yomi';e._spiritGuide={phase:'warn',beamYs:[1000,865],target:{y:1000}};drawGauntletWorld(c,g,{x:9000,y:400});const beams=rectangles.filter(r=>r[3]===30&&r[2]>1000);assert.deepEqual(beams.map(r=>r[1]),[585,450]);
});

test('fixed warning rectangles match the live attack bands and preserve the canvas stack',()=>{
 const cam={x:9000,y:400};
 for(const [hero,pattern] of [['chispin','lightning'],['frita','geysers'],['yomi','prism'],['dragon','ember']]){
  const g=fixture(),v=g.finalGauntlet,e=v.guardian,boxes=[];
  v.hero=hero;g.player={x:9350,w:50,health:100};g.projectiles=[];
  Object.assign(e,{gauntletBoss:hero,x:9250,y:910,w:184,h:224});
  const key={chispin:'_titan',frita:'_crispyKing',yomi:'_spiritGuide',dragon:'_igneousDragon'}[hero];
  e[key]={phase:'warn',attack:0,clock:1,columnWidth:38,marks:[9416,9547],beamYs:[1020,840],target:{x:9420,y:1020}};
  let depth=0;
  const c=new Proxy({save(){depth++;},restore(){depth--;},fillRect(...r){boxes.push(r);}}, {get(target,k){return target[k]??(()=>{});}});
  drawGauntletWorld(c,g,cam);assert.equal(depth,0);
  updateGauntletGuardian(e,g,()=>{});
  const shots=g.projectiles.filter(p=>p.gauntlet===pattern);assert.ok(shots.length>0,hero);
  for(const p of shots)assert.ok(boxes.some(box=>box.every((v,i)=>v===[p.x-cam.x,p.y-cam.y,p.w,p.h][i])),hero);
 }
});
test('the opening meter follows its original duration and disappears when damage closes',()=>{
 const g=fixture(),e=g.finalGauntlet.guardian;
 e._prismBeast.clock=24;e._prismBeast.openingTicks=48;
 assert.equal(gauntletPresentation(g).opening,.5);
 e.damageWindowRemaining=0;
 assert.equal(gauntletPresentation(g).opening,null);
});

test('the first-volley arrows follow the same directions and heights as the live shots',()=>{
 const cam={x:9000,y:400};
 for(const [hero,key] of [['kilo','_drummer'],['stitcho','_glitch'],['pizza','_magmaChef']]){
  for(const attack of [0,1,2]){
   const g=fixture(),v=g.finalGauntlet,e=v.guardian,lines=[];
   v.hero=hero;g.player={x:9350,w:50,health:100};g.projectiles=[];
   Object.assign(e,{gauntletBoss:hero,x:9250,y:910,w:184,h:224});
   e[key]={phase:'warn',attack,clock:1,target:{x:9420,y:1020}};
   let path=[];
   const c=new Proxy({beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},lineTo(x,y){path.push([x,y]);},
    stroke(){if(path.length===5&&this.lineWidth===2)lines.push(path.slice(0,2));}}, {get(target,k){return target[k]??(()=>{});}});
   const before=JSON.stringify(g);
   drawGauntletWorld(c,g,cam);assert.equal(JSON.stringify(g),before);
   updateGauntletGuardian(e,g,()=>{});
   assert.equal(lines.length,g.projectiles.length,hero);
   for(const [i,p] of g.projectiles.entries()){
    const [[sx,sy],[tx,ty]]=lines[i],m=Math.hypot(p.vx,p.vy);
    const ox=p.x+p.w/2-cam.x,oy=p.y+p.h/2-cam.y;
    assert.ok(Math.abs((tx-sx)/Math.hypot(tx-sx,ty-sy)-p.vx/m)<1e-8,hero);
    assert.ok(Math.abs((ty-sy)/Math.hypot(tx-sx,ty-sy)-p.vy/m)<1e-8,hero);
    assert.ok(Math.abs((sx-ox)*p.vy-(sy-oy)*p.vx)<1e-8,hero);
   }
  }
 }
});

test('delayed launches give twelve ticks of warning without moving the real firing tick',()=>{
 const patterns=[
  ['kilo','_drummer',2,26,2],['stitcho','_glitch',1,22,1],
  ['stitcho','_glitch',2,28,3],['cat','_astralCat',2,28,3],
  ['dragon','_igneousDragon',1,22,1],['dino','_stoneColossus',2,38,2],
  ['dino','_stoneColossus',2,52,2]
 ];
 for(const [hero,key,attack,tick,count] of patterns){
  const g=fixture(),v=g.finalGauntlet,e=v.guardian,arrows=[];
  v.hero=hero;g.player={x:9350,w:50,health:100};g.projectiles=[];
  Object.assign(e,{gauntletBoss:hero,x:9250,y:910,w:184,h:224});
  const mind=e[key]={phase:'attack',attack,clock:58-tick+13,target:{x:9420,y:1020}};
  const c=new Proxy({stroke(){if(this.strokeStyle==='#ffc9a5')arrows.push(1);}}, {get(target,k){return target[k]??(()=>{});}});
  const paint=()=>drawGauntletWorld(c,g,{x:9000,y:400});
  paint();assert.equal(arrows.length,0,hero);
  updateGauntletGuardian(e,g,()=>{});
  paint();assert.equal(arrows.length,count,hero);
  assert.match(gauntletAccessibleText(g),/OTRO GOLPE/);
  while(mind.clock>58-tick+1)updateGauntletGuardian(e,g,()=>{});
  assert.equal(g.projectiles.length,0,hero);
  updateGauntletGuardian(e,g,()=>{});
  assert.equal(g.projectiles.length,count,hero);
  assert.doesNotMatch(gauntletAccessibleText(g),/OTRO GOLPE/);
 }
});

test('the phone camera keeps the guardian and the player inside the close duel',()=>{
 const g=fixture();g.roomId='w1-final';g.player={x:9000,w:60};
 const e=g.finalGauntlet.guardian;Object.assign(e,{x:9230,w:184});
 const frame=guardianCameraFrame(g,390);
 const left=frame.center-390/frame.zoom/2,right=frame.center+390/frame.zoom/2;
 assert.ok(left<g.player.x&&right>e.x+e.w);
 const narrow=guardianCameraFrame(g,320);
 assert.ok(narrow.center+160/narrow.zoom>e.x+e.w/2+e.w*.89);
 assert.equal(guardianCameraFrame(g,844),null);
 assert.equal(guardianCameraFrame({...g,world1Cine:{id:'keepsakeIntro'}},390),null);
 assert.equal(guardianCameraFrame({...g,reduceMotion:true},390).zoom,.72);
});
test('a blocked blow informs the player while the real opening remains on its own phase',()=>{
 const g=fixture(),e=g.finalGauntlet.guardian;
 const mind=e._prismBeast;
 Object.assign(mind,{phase:'attack',pose:'guard',clock:20,clash:9});
 e.damageTakenScale=0;
 assert.match(gauntletAccessibleText(g),/GOLPE BLOQUEADO/i);
 Object.assign(mind,{phase:'rest',pose:'rest',clock:30});
 e.damageWindowRemaining=100;
 e.damageTakenScale=1;
 assert.match(gauntletAccessibleText(g),/APERTURA/i);
});
