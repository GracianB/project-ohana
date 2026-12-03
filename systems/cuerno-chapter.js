import {XP_NEED,applyChapterXpFloor} from './xp.js';
import {drawCuernoPrism,drawCuernoDawnMirror,drawCuernoAtmosphere} from './cuerno-chapter-art-v610.js';
export const CUERNO_CHAPTER_BOSS_ID='w1-cuerno-prism-v1';
export const CUERNO_CHAPTER_ARENA=Object.freeze({left:8260,right:9320,floor:1134,hp:640});
export const DAWN_MIRROR=Object.freeze({id:'w1-cuerno-dawn-mirror-v1',x:1000,y:1134});
const PRISM_NUMERALS=['I','II','III'];

export const cuernoChapter=g=>g?.roomDef?.id==='w1-cuerno'&&!!g.roomDef.growthChapter;
export const mirrorRestored=g=>!!g.secrets?.['w1-cuerno']?.includes(DAWN_MIRROR.id);
export const cuernoBossDefeated=g=>!!g.clearedEncounters?.['w1-cuerno']?.includes(CUERNO_CHAPTER_BOSS_ID);

export function cuernoChapterReady(g){
 return !cuernoChapter(g)||!!g.world1Seals?.includes('cuerno')||(g.world1?.stations.every(s=>s.done)&&mirrorRestored(g)&&cuernoBossDefeated(g));
}

export function cuernoGrowth(g){
 if(!cuernoChapter(g)||!g.world1||!g.player)return 0;
 const n=g.world1.stations.filter(s=>s.done).length;
 const stage=Math.min(4,n+(mirrorRestored(g)?1:0));
 const floor=XP_NEED[stage]||0;
 return applyChapterXpFloor(g,floor);
}

export function updateCuernoChapter(g){
 if(!cuernoChapter(g)||!g.world1||!g.player||g.player.dead)return;
 cuernoGrowth(g);
}

export function restoreDawnMirror(g,p){
 if(mirrorRestored(g)||Math.abs(p.x+p.w/2-DAWN_MIRROR.x)>=210||Math.abs(p.y+p.h-DAWN_MIRROR.y)>=180)return;
 g.secrets||={};
 (g.secrets['w1-cuerno']||=[]).push(DAWN_MIRROR.id);
 g.score=(g.score||0)+150;
 cuernoGrowth(g);
 g.nums?.add?.(DAWN_MIRROR.x,1030,'EL ESPEJO DEVUELVE EL ALBA · K DESPIERTA','#fff0bd',true);
 g.fx?.emit?.(DAWN_MIRROR.x,1060,{color:'#ffe082',count:16,size:3.5,star:true,life:35});
 g.save?.();
}

export function cuernoObjective(g){
 if(!cuernoChapter(g)||g.world1?.sealed)return null;
 if(!mirrorRestored(g)){
  return {
   x:DAWN_MIRROR.x,y:DAWN_MIRROR.y,
   label:'Espejo del alba',
   action:'Acércate a una de las marcas del suelo y pulsa J. Después toca los prismas en orden: I, II y III.'
  };
 }
 const stations=g.world1?.stations||[];
 const next=stations.find(s=>!s.done&&s.order===g.world1?.order);
 if(next)return {x:next.x,y:next.y,label:`Prisma ${PRISM_NUMERALS[next.order]}`,action:'Acércate para alinear la luz y abrir paso al siguiente prisma.'};
 if(stations.every(s=>s.done)){
  return {
   x:8750,y:1134,
   label:'Bestia Prisma',
   action:'Los tres prismas y el espejo están alineados · esquiva sus embestidas y ataca en recuperación'
  };
 }
 return null;
}

export function drawCuernoChapter(ctx,g,cam){
 if(!cuernoChapter(g))return;
 const t=g.world1?.tick||0,reduced=!!g.reduceMotion;

 // 1. Atmósfera del Bosque Prisma: Haces de luz solar y auroras
 drawCuernoAtmosphere(ctx,g,cam,t,reduced);

 // 2. Espejo del Alba
 const restored=mirrorRestored(g);
 const mx=DAWN_MIRROR.x-cam.x;
 if(mx>-160&&mx<(g.viewW||1280)+160){
  drawCuernoDawnMirror(ctx,DAWN_MIRROR,cam,t,reduced,restored);
  if(!restored){
   const y=DAWN_MIRROR.y-cam.y;
   ctx.save();ctx.textAlign='center';ctx.font='600 12px sans-serif';
   for(const side of [-1,1]){
    const x=mx+side*145;
    ctx.strokeStyle='#decfb2';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(x,y-48);ctx.lineTo(x,y-5);ctx.stroke();
    ctx.fillStyle='#23383d';ctx.fillRect(x-23,y-72,46,24);
    ctx.fillStyle='#fff2c8';ctx.fillText(side<0?'J →':'← J',x,y-55);
   }
   ctx.restore();
  }
 }

 // 3. Prismas I, II y III
 const stations=g.world1?.stations||[];
 for(const s of stations){
  if(s.kind!=='prism')continue;
  const sx=s.x-cam.x;
  if(sx<-160||sx>(g.viewW||1280)+160)continue;
  drawCuernoPrism(ctx,s,cam,t,reduced);
 }
}
