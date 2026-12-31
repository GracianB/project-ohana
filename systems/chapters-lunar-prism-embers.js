import {fritaLaunched} from './frita-yomi-chapters.js';
import {pizzaBaked} from './pizza-chapter.js';
import {XP_NEED,applyChapterXpFloor} from './xp.js';
import {DAWN_MIRROR,mirrorRestored,restoreDawnMirror} from './cuerno-chapter.js';
export {DAWN_MIRROR,mirrorRestored};
export const NEXT_CHAPTERS=Object.freeze({
 frita:{bossId:'w1-frita-king-v1',name:'Rey Crujiente',color:'#f1d6a4',state:'_crispyKing',patterns:['SALTA LA CARRERA','ESQUIVA LAS BURBUJAS','SALTA EL ACEITE','BUSCA EL HUECO ENTRE GOTAS']},
 yomi:{bossId:'w1-yomi-custodian-v1',name:'Custodio del Observatorio',color:'#c5e4df',state:'_spiritGuide',patterns:['ESQUIVA LA DERIVA','APÁRTATE DE LOS ORBES','CAMBIA DE ALTURA','BUSCA EL HUECO ASTRAL']},
 pizza:{bossId:'w1-pizza-chef-v1',name:'Chef Magmático',color:'#f3d3ac',state:'_magmaChef',patterns:['SALTA LA CARRERA DEL CHEF','ESQUIVA EL QUESO','SALTA EL GOLPE DE PALA','BUSCA EL HUECO DEL ABANICO']},
 dino:{bossId:'w1-dino-colossus-v1',name:'Coloso de Piedra Ancestral',color:'#dce9b8',state:'_stoneColossus',patterns:['SALTA LA EMBESTIDA','ESQUIVA LAS ROCAS','SALTA LA ONDA FÓSIL','BUSCA EL HUECO DEL ABANICO']},
 cat:{bossId:'w1-cat-astral-v1',name:'Polilla del Farol',color:'#e6c4f1',state:'_astralCat',patterns:['ESQUIVA EL LATIGAZO ABISAL','SEPARA LOS ORBES','SALTA LA MEDIA LUNA','SAL DE LAS COLUMNAS']},
 cuerno:{bossId:'w1-cuerno-prism-v1',name:'Bestia Prisma',color:'#c8e7bd',state:'_prismBeast',patterns:['ESQUIVA LA CARGA','CAMBIA DE ALTURA','SALTA EL ABANICO','BUSCA EL HUECO ENTRE PRISMAS']},
 dragon:{bossId:'w1-dragon-igneous-v1',name:'Guardián del Núcleo Ígneo',color:'#ffc594',state:'_igneousDragon',patterns:['ESQUIVA LA CARGA','APÁRTATE DE LA LAVA','SALTA LA ONDA','CAMBIA DE ALTURA']}
});
export const NEXT_ARENA=Object.freeze({left:8260,right:9320,floor:1134,hp:640});
export const DRAGON_THERMALS=Object.freeze([3050,4750,6450].map(x=>Object.freeze({x,y:1134,h:470,w:136})));
export function nextChapter(g){const hero=g?.roomDef?.growthChapter;return NEXT_CHAPTERS[hero]?hero:null;}
export function nextChapterGrowth(g){
 const hero=nextChapter(g),w=g?.world1,p=g?.player;if(!hero||!w||!p)return 0;
 // V636: the shared chapter-growth engine also runs for cat, so guard here
 // as well as catGrowth. Sealed stages are already earned; a saved or chosen
 // Michicornio form must not be replaced by an automatic 420-XP grant.
 if(hero==='cat'&&w.sealed&&p.id==='cat'&&g._preserveCompletedCatForm)
  return XP_NEED[p.evo]||0;
 const n=w.stations.filter(s=>s.done).length;
 const stage=w.sealed?4:hero==='frita'?Math.min(4,n+(fritaLaunched(g)?1:0)):hero==='pizza'?Math.min(4,n+(pizzaBaked(g)?1:0)):hero==='cat'?[0,1,2,3,3,4][Math.min(5,n)]:hero==='cuerno'?Math.min(4,n+(mirrorRestored(g)?1:0)):Math.min(4,n);
 const floor=XP_NEED[stage]||0;return applyChapterXpFloor(g,floor);
}
export function nextChapterReady(g){
 const hero=nextChapter(g);if(!hero)return true;
 if(g.world1Seals?.includes(hero))return true;
 return !!g.world1?.stations.every(s=>s.kind==='oven'||s.done)&&(hero!=='cuerno'||mirrorRestored(g))&&!!g.clearedEncounters?.[g.roomDef.id]?.includes(NEXT_CHAPTERS[hero].bossId);
}
export function nextChapterAbility(g,p,index){
 const hero=nextChapter(g);if(!hero||p?.id!==hero||index!==0||!g.world1)return;
 if(hero==='cuerno')restoreDawnMirror(g,p);
 if(hero==='dragon')for(const s of g.world1.stations){const dx=s.x-p.x-p.w/2;if(!s.done&&Math.abs(dx)<270&&dx*(p.facing||1)>-30&&Math.abs(p.y+p.h-s.y)<160)s.flameUntil=g.world1.tick+25;}
}
export function updateNextChapter(g){
 const hero=nextChapter(g),p=g?.player,w=g?.world1;if(!hero||!p||p.dead||!w)return;
 nextChapterGrowth(g);
 if(hero==='cat'){
  g.platforms||=[];
  for(const s of w.stations)if(s.done&&!g.platforms.some(pl=>pl._michiBridge===s.id))g.platforms.push({x:s.x-78,y:s.y+26,w:156,h:16,_michiBridge:s.id});
 }
 if(hero==='dragon'&&p.evo>=1&&!p.grounded)for(const vent of DRAGON_THERMALS)if(Math.abs(p.x+p.w/2-vent.x)<vent.w/2&&p.y+p.h<vent.y-18&&p.y+p.h>vent.y-vent.h){p.vy=Math.max(-10,(p.vy||0)-.8);p.coyote=0;w.thermalFrames=(w.thermalFrames||0)+1;}
}
export function nextChapterObjective(g){
 const hero=nextChapter(g),w=g?.world1;if(!hero||!w||w.sealed)return null;
 if(hero==='cuerno'&&!mirrorRestored(g))return {x:DAWN_MIRROR.x,y:1134,label:'Espejo del alba',action:'Acércate y pulsa J para devolver la luz al bosque. Después sigue los prismas I → II → III'};
 if(w.stations.every(s=>s.kind==='oven'||s.done))return {x:8750,y:1134,label:NEXT_CHAPTERS[hero].name,action:'La sala está restaurada. Esquiva el ataque anunciado y golpea durante la recuperación'};
 return null;
}
export function drawNextChapter(ctx,g,cam,t){
 const hero=nextChapter(g);if(!hero)return;ctx.save();ctx.textAlign='center';
 if(hero==='cuerno'&&!g.roomDef.cuernoEncounterVersion){
  const x=DAWN_MIRROR.x-cam.x,y=1134-cam.y,done=mirrorRestored(g);ctx.strokeStyle='#6f8e7c';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-26,y);ctx.quadraticCurveTo(x-5,y-28,x,y-90);ctx.stroke();
  ctx.fillStyle=done?'#fff5c9':'#d5e7df';ctx.strokeStyle='#779c99';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y-110,32,43,.2,0,Math.PI*2);ctx.fill();ctx.stroke();
  ctx.strokeStyle='#f9f6db';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-12,y-131);ctx.lineTo(x+12,y-104);ctx.stroke();
  if(done){ctx.strokeStyle='#fff0b6';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-110);ctx.lineTo(x+270,y-160);ctx.stroke();}
  ctx.fillStyle='#284c45';ctx.font='bold 12px sans-serif';ctx.fillText(done?'LUZ DEL ALBA RESTAURADA':'ESPEJO DEL ALBA · J',x,y-175);
 }
 if(hero==='dragon')for(const vent of DRAGON_THERMALS){const x=vent.x-cam.x,y=vent.y-cam.y;if(x<-120||x>(g.viewW||1280)+120)continue;
  ctx.fillStyle='#6d625b';ctx.beginPath();ctx.ellipse(x,y-5,72,15,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#ffc791';ctx.lineWidth=2;
  for(let i=0;i<5;i++){const rise=g.reduceMotion?i/5:((t*.006+i/5)%1),yy=y-rise*vent.h;ctx.globalAlpha=.65*(1-rise);ctx.beginPath();ctx.moveTo(x-35,yy);ctx.bezierCurveTo(x-15,yy-14,x+15,yy+14,x+35,yy);ctx.stroke();}ctx.globalAlpha=1;
  ctx.fillStyle='#594a42';ctx.font='bold 12px sans-serif';ctx.fillText('TÉRMICA · SALTA PARA ASCENDER',x,y-45);
 }
 ctx.restore();
}
export function chapterBossStart(e,g,b){
 const hero=e._growthChapter;if(!hero)return true;
 e.x=Math.max(NEXT_ARENA.left,Math.min(NEXT_ARENA.right-e.w,e.x));e.y=NEXT_ARENA.floor-e.h;
 if(b.phase==='intro'&&g.world1&&(g.world1.stations.some(s=>s.kind!=='oven'&&!s.done)||(hero==='cuerno'&&!mirrorRestored(g))||g.player.evo<4))return false;
 return true;
}
export function chapterBossFinish(e,g,b,previous){
 const hero=e._growthChapter;if(!hero)return;
 if(b.phase==='warn'&&previous!=='warn'){
  b.columns=[-110,0,110].map(dx=>Math.max(NEXT_ARENA.left+20,Math.min(NEXT_ARENA.right-20,g.player.x+g.player.w/2+dx)));
  if(hero==='dragon'&&g.player.y+g.player.h/2<e.y-60){const a=Math.atan2(g.player.y+g.player.h/2-(e.y+35),g.player.x+g.player.w/2-(e.x+e.w/2));b.airRays=[-.18,0,.18].map(d=>({vx:Math.cos(a+d)*5.5,vy:Math.sin(a+d)*5.5}));}else b.airRays=null;
 }
 if(b.phase==='attack'&&previous!=='attack'){
  b.attacksExecuted=(b.attacksExecuted||0)+1;
  for(const ray of b.airRays||[])if(g.projectiles.length<130)g.projectiles.push({x:e.x+e.w/2,y:e.y+35,w:14,h:14,...ray,owner:'enemy',dmg:16,life:150,color:'#ffd3a3'});
 }
 if(b.phase==='rest'&&previous!=='rest')e.damageWindowRemaining=CHAPTER_DAMAGE_BUDGET;
 e.damageTakenScale=b.phase==='rest'&&e.damageWindowRemaining>0?1:0;
 e.stun=Math.min(e.stun||0,2);e.x=Math.max(NEXT_ARENA.left,Math.min(NEXT_ARENA.right-e.w,e.x));e.y=NEXT_ARENA.floor-e.h;
}
const CHAPTER_DAMAGE_BUDGET=160;
export function chapterBossOpening(e,b){
 if(b.phase!=='rest')return 0;
 if(!e._growthChapter)return 1;
 return e.damageTakenScale>0?Math.max(0,Math.min(1,(e.damageWindowRemaining||0)/CHAPTER_DAMAGE_BUDGET)):0;
}
function visibleChapterBoss(e,viewport){
 return !viewport||(e.x+e.w>viewport.x&&e.x<viewport.x+viewport.w&&e.y+e.h>viewport.y&&e.y<viewport.y+viewport.h);
}
function chapterCombatStatus(e,mind){
 const open=chapterBossOpening(e,mind)>0;
 if(open)return {label:'APERTURA · ATACA',color:'#b8f5d2'};
 if(mind.phase==='warn')return {label:'AVISO · ESQUIVA',color:'#ffd391'};
 if(mind.phase==='attack'||mind.phase==='strike')return {label:'ATAQUE · MANTÉN DISTANCIA',color:'#ffc0a9'};
 return {label:'DEFENSA CERRADA',color:'#b7c8db'};
}
export function chapterBossAccessibleText(g){
 if(g?.world1Cine||g?._pendingWorld1Cine||!g?.player||g.player.dead)return '';
 const view=g.cam&&Number.isFinite(g.viewW)?{...g.cam,w:g.viewW,h:g.viewH||Infinity}:null;
 const enemy=g.enemies?.find(e=>e.hp>0&&e._growthChapter&&visibleChapterBoss(e,view));
 const def=NEXT_CHAPTERS[enemy?._growthChapter],mind=def&&enemy[def.state];
 if(!mind)return '';
 const status=chapterCombatStatus(enemy,mind),move=mind.phase==='warn'?(mind.airRays?.length?'Cambia de altura.':def.patterns[mind.attack]):'';
 const health=Math.ceil(Math.max(0,enemy.hp/enemy.max)*4)*25;
 return `${def.name}. ${status.label}. ${move?move+'. ':''}Vida del guardián: ${health} por ciento.`;
}
export function drawChapterBossHud(ctx,e,cam,viewportW=Infinity){
 const def=NEXT_CHAPTERS[e._growthChapter];if(!def||e.hp<=0)return;
 const b=e[def.state];if(!b)return;
 const x=e.x+e.w/2-cam.x,y=e.y-cam.y;
 const ownPanel=e._growthChapter==='dino'||e._growthChapter==='dragon';
 if(ownPanel&&(b.phase!=='warn'||!b.airRays?.length))return;
 ctx.save();ctx.textAlign='center';ctx.textBaseline='top';
 const width=Math.min(278,viewportW-20),half=width/2;
 const center=Math.max(half+7,Math.min(x,viewportW-half-7)),left=center-half;
 const hint=b.phase==='warn'?(b.airRays?.length?'CAMBIA DE ALTURA · ABANICO':def.patterns[b.attack]):'';
 if(!ownPanel&&width>80){
  const status=chapterCombatStatus(e,b),top=Math.max(14,y-(hint?94:79)),height=hint?76:61;
  ctx.fillStyle='#102234f0';ctx.strokeStyle='#4b6276';ctx.lineWidth=1;
  ctx.beginPath();ctx.roundRect(left,top,width,height,11);ctx.fill();ctx.stroke();
  ctx.fillStyle='#f9efd6';ctx.font='700 13px Outfit,sans-serif';
  ctx.fillText(`${def.name} · ${b.tier||1}/3`,center,top+9,width-16);
  ctx.fillStyle='#293d51';ctx.fillRect(left+12,top+30,width-24,4);
  ctx.fillStyle=def.color;ctx.fillRect(left+12,top+30,(width-24)*Math.max(0,Math.min(1,e.hp/e.max)),4);
  ctx.fillStyle=status.color;ctx.font='700 11px Outfit,sans-serif';ctx.fillText(status.label,center,top+41,width-16);
  if(hint){
   ctx.fillStyle='#fff0ce';ctx.font='600 10.5px Outfit,sans-serif';ctx.fillText(hint,center,top+57,width-16);
  }
 }
 if(b.phase==='warn'&&!e._michiSanctuary){
  ctx.strokeStyle='#ffe0a6';ctx.lineWidth=3;ctx.setLineDash([7,6]);
  if(e._growthChapter==='cat'&&b.attack===3)for(const col of b.columns||[]){
   ctx.beginPath();ctx.moveTo(col-cam.x,NEXT_ARENA.floor-cam.y-300);ctx.lineTo(col-cam.x,NEXT_ARENA.floor-cam.y);ctx.stroke();
  }else if(b.airRays?.length){
   for(const ray of b.airRays){ctx.beginPath();ctx.moveTo(x,y+35);ctx.lineTo(x+ray.vx*50,y+35+ray.vy*50);ctx.stroke();}
  }else{
   ctx.beginPath();ctx.moveTo(x,NEXT_ARENA.floor-cam.y-10);ctx.lineTo(x+(b.aim||1)*300,NEXT_ARENA.floor-cam.y-10);ctx.stroke();
  }
  ctx.setLineDash([]);
  if(ownPanel){ctx.font='700 11px Outfit,sans-serif';ctx.fillStyle='#ffe6b4';ctx.fillText(hint,center,y-104,width-16);}
 }
 ctx.restore();
}
