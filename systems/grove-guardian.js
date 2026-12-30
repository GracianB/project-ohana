import {KILO_CHAPTER_BOSS_ID} from './kilo-chapter.js';
import {readCombatDifficulty} from './combat-difficulty.js';
export const GROVE_GUARDIAN={hp:360,width:100,height:76,left:3050,right:3730};
export function initGroveGuardian(e){
 if(!e.roomPersona?.special||e.roomPersona.name!=='Tambor del Claro')return;
 const feet=e.y+48;e.w=100;e.h=76;e.y=feet-e.h;e.hp=e.max=360;e.miniBoss=true;e._encounterSaveId=e.roomPersona.encounterId||'hub-tambor-v1';
 e._groveArena=e.roomPersona.arena||{...GROVE_GUARDIAN,floor:1134};
 e._drummer={phase:'waiting',timer:0,pattern:0,aim:1,round:1};
 if(e._encounterSaveId===KILO_CHAPTER_BOSS_ID){e.w=180;e.h=176;e.y=feet-e.h;e.hp=e.max=540;e.damageTakenScale=0;e.damageWindowRemaining=0;e._kiloGuardianV606=true;Object.assign(e._drummer,{turn:0,sleepPause:0});}
}
export function groveAerialVolley(e,p){
 if(e._encounterSaveId!==KILO_CHAPTER_BOSS_ID||p.y+p.h/2>e.y+e.h/2-100)return null;
 const angle=Math.atan2(p.y+p.h/2-(e.y+e.h*.45),p.x+p.w/2-(e.x+e.w/2));
 return [-.18,0,.18].map(offset=>({vx:Math.cos(angle+offset)*5.2,vy:Math.sin(angle+offset)*5.2}));
}
// This encounter owns its clock and damage opening. The generic V2 wrapper
// must never replenish a window after a projectile spent it on its first frame.
export const KILO_GUARDIAN_RHYTHMS=Object.freeze({
 easy:Object.freeze({warn:82,rest:110,window:190,step:1.6,wave:5.2,charge:7.2,shot:5.0}),
 normal:Object.freeze({warn:58,rest:82,window:150,step:2.5,wave:6.8,charge:9.4,shot:6.2}),
 hard:Object.freeze({warn:44,rest:66,window:140,step:3.1,wave:7.8,charge:11.2,shot:7.0})
});
const KILO_TAU=Math.PI*2;
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
function chapterRhythm(g){const d=g.combatDifficulty||readCombatDifficulty('w1-kilo');return d.budget<=1?KILO_GUARDIAN_RHYTHMS.easy:d.budget>=4?KILO_GUARDIAN_RHYTHMS.hard:KILO_GUARDIAN_RHYTHMS.normal;}
function chapterShot(e,g,vx,vy,{wave=false}={}){
 if((g.projectiles?.length||0)>=160)return;
 (g.projectiles||=[]).push({x:e.x+e.w/2,y:wave?e._groveArena.floor-21:e.y+e.h*.35,
  w:wave?30:16,h:wave?18:16,vx,vy,life:240,dmg:wave?18:16,
  owner:'enemy',shape:'orb',color:wave?'#e8c28c':'#a3d9bd',kiloGuardian:wave?'ground':'seed'});
}
export function drawClaroProjectile(c,pr,cam){
 if(!pr.kiloGuardian&&!pr.claroSeed)return false;
 const x=pr.x-cam.x,y=pr.y-cam.y,w=pr.w,h=pr.h;
 c.save();c.translate(x,y);
 c.beginPath();c.rect(0,0,w,h);c.clip();
 if(pr.kiloGuardian==='ground'){
  if(pr.vx<0){c.translate(w,0);c.scale(-1,1);}
  c.beginPath();c.moveTo(2,h-3);c.quadraticCurveTo(w*.4,h-3,w*.51,h*.38);
  c.quadraticCurveTo(w*.65,2,w-3,3);c.quadraticCurveTo(w*.74,h*.57,w-3,h-3);c.closePath();
  c.fillStyle='#ffbc74';c.fill();c.strokeStyle='#28223a';c.lineWidth=2;c.stroke();
  c.fillStyle='#fff0c1';c.fillRect(4,h-4,w-8,2);
 }else{
  c.translate(w*.5,h*.5);c.rotate(Math.atan2(pr.vy||0,pr.vx||1));
  const radius=Math.min(w,h)*.43;
  c.beginPath();c.ellipse(0,0,radius,radius*.65,0,0,KILO_TAU);
  c.fillStyle=pr.claroSeed?'#ff8aaa':'#9aeac4';c.fill();
  c.strokeStyle='#26324a';c.lineWidth=2;c.stroke();
  c.fillStyle='#fff2ca';c.beginPath();c.ellipse(radius*.22,-radius*.23,radius*.26,1.3,0,0,KILO_TAU);c.fill();
 }
 c.restore();return true;
}
function chapterFan(e,g,shift=0){
 const a=e._drummer,r=a.rhythm;
 // The target and fan are frozen at warning time. A moving player can take
 // one of the two generous gaps; no seed follows them after launch.
 for(const angle of chapterFanAngles(a,shift))chapterShot(e,g,Math.cos(angle)*r.shot,Math.sin(angle)*r.shot);
}
function chapterFanAngles(a,shift=0){
 const offsets=a.rhythm===KILO_GUARDIAN_RHYTHMS.hard?[-.44,-.22,0,.22,.44]:[-.38,0,.38];
 return offsets.map(offset=>a.volleyAngle+offset+shift);
}
function chapterFollowupTick(a){
 return a.pattern===1?Math.max(1,Math.ceil(Math.abs(a.chargeEndX-a.chargeStartX)/a.rhythm.charge)):26;
}
function upcomingClaroFollowup(a){
 if(a.phase!=='strike'||a.round!==2||!a.rhythm)return null;
 const ticks=chapterFollowupTick(a)-(a.elapsed||0);
 return ticks>0&&(ticks<=14||a.pattern>=3)?Math.min(14,ticks):null;
}
const CLARO_MOVES=['Redoble de raíz','Carga de corteza','Abanico de semillas','Raíces del eco','Redoble cruzado'];
export function kiloGuardianPresentation(g){
 if(g.roomId!=='w1-kilo'||g.world1Cine||g._pendingWorld1Cine||g.player?.dead)return null;
 const e=g.enemies?.find(e=>e._kiloGuardianV606&&e.hp>0&&e._drummer&&e._drummer.phase!=='waiting');
 if(!e)return null;
 const a=e._drummer,ticks=upcomingClaroFollowup(a),opening=a.phase==='rest'&&e.damageTakenScale>0&&e.damageWindowRemaining>0;
 const warn=a.phase==='warn',strike=a.phase==='strike',phase=opening?'opening':warn?'warning':strike?'attack':'ready';
 const cue=opening?'Acércate y golpea. El Tambor volverá a cubrirse.':ticks!==null?
  (a.pattern===3?'Las raíces van a brotar. Sal de la marca.':a.pattern===4?'Prepárate para las ondas a ambos lados.':a.pattern===2?'Deja pasar el primer abanico y cambia de altura.':'Salta cuando llegue la segunda onda.'):
  warn||strike?[a.airTarget?'Esquiva las semillas en el aire y deja pasar la onda.':'Salta cuando la onda se acerque.', 'Sal del corredor de la carga.', 'Cambia de altura tras fijarse las semillas.', 'Sal del círculo marcado o pasa por encima.', 'Salta por encima de las dos ondas.'][a.pattern]:
  'Escucha el compás. Tras el golpe, baja las baquetas.';
 return {guardian:'Tambor del Claro',badge:(a.round===2?'II':'I')+' / II',color:a.round===2?'#ffbf6d':'#f6d69d',
  phase,stage:a.round,hp:e.hp,max:Math.max(1,e.max),move:warn||strike?CLARO_MOVES[a.pattern]:'',
  status:opening?'APERTURA · ATACA':ticks!==null?(a.pattern>=3?'GOLPE INMINENTE':'SEGUNDO GOLPE · ESQUIVA'):warn?'AVISO · ESQUIVA':strike?'ATAQUE EN CURSO':'GUARDIA CERRADA',
  cue,countdown:warn?clamp(a.timer/(a.warnMax||60),0,1):ticks===null?null:ticks/14,
  opening:opening?clamp(a.timer/(a.rhythm?.rest||82),0,1):null};
}
function chapterWarn(e,g){
 const a=e._drummer,p=g.player,arena=e._groveArena,r=a.rhythm;
 a.turn++;a.pattern=(a.turn-1)%3;
 a.airTarget=p.y+p.h<arena.floor-110;
 if(a.pattern===1&&a.airTarget)a.pattern=2;
 if(a.round===2&&a.turn>=4&&a.turn%3===1){
  const preferred=Math.abs(p.x+p.w/2-e.x-e.w/2)<285&&!a.airTarget?4:3;
  a.pattern=a.lastVariation===preferred?7-preferred:preferred;
  a.lastVariation=a.pattern;
 }
 a.aim=Math.sign(p.x+p.w/2-(e.x+e.w/2))||a.aim||1;
 a.targetX=p.x+p.w/2+clamp((p.vx||0)*8,-65,65);a.targetY=p.y+p.h/2;
 a.rootX=clamp(a.targetX,arena.left+100,arena.right-100);
 a.chargeStartX=e.x;a.chargeEndX=clamp(a.targetX-e.w/2+a.aim*80,arena.left,arena.right-e.w);
 a.volleyAngle=Math.atan2(a.targetY-(e.y+e.h*.35),a.targetX-(e.x+e.w/2));
 a.aerialVolley=a.pattern===2||a.airTarget?[{vx:Math.cos(a.volleyAngle)*r.shot,vy:Math.sin(a.volleyAngle)*r.shot}]:null;
 a.warnMax=Math.max(34,r.warn-(a.round===2?8:0));a.phase='warn';a.timer=a.warnMax;a.sleepPause=0;
 e.damageWindowRemaining=0;e.damageTakenScale=0;
 g.onGauntletBeat?.('warn','kilo',a.round===2);
}
function chapterRest(e){
 const a=e._drummer;a.phase='rest';a.timer=a.rhythm.rest;a.sleepPause=0;
 e.vx=0;e.damageWindowRemaining=a.rhythm.window;e.damageTakenScale=1;
}
function updateChapterGuardian(e,g,hurt){
 const p=g.player,a=e._drummer,arena=e._groveArena;if(!p||p.dead)return true;
 a.rhythm=chapterRhythm(g);a.round=e.hp<=e.max*.5?2:1;
 if(a.round===2&&!a._phase2Announced){
  a._phase2Announced=true;
  g.nums?.add?.(e.x+e.w/2,e.y-45,'¡FURIA DEL CLARO · SEGUNDO COMPÁS!','#ffd54f',true);
  g.fx?.emit?.(e.x+e.w/2,e.y+e.h*.45,{color:'#ffd54f',count:16,size:3.5,life:26});
 }
 const visible=e.x+e.w>g.cam.x&&e.x<g.cam.x+(g.viewW||1000)&&e.y+e.h>g.cam.y&&e.y<g.cam.y+(g.viewH||720),
  dx=p.x+p.w/2-(e.x+e.w/2);
 if(e.invuln>0)e.invuln--;
 // One short pause per phase preserves companion control without allowing
 // repeated sleep/stagger to freeze an armoured warning indefinitely.
 if(e.sleep>0&&a.sleepPause<12){e.sleep--;a.sleepPause++;e.vx=0;e.telegraph=false;return true;}
 e.sleep=0;e.stun=Math.min(e.stun||0,2);e.vx=0;e.telegraph=false;e.wind=0;e.lunge=0;
 if(a.phase==='waiting'){
  a.notes=g.world1?.stations?.filter(s=>s.done).length??4;
  if(a.notes>=4&&(p.evo??4)>=4&&visible&&Math.abs(dx)<880){a.phase='intro';a.timer=66;a.sleepPause=0;g.nums?.add?.(e.x,e.y-45,'TAMBOR DEL CLARO · ESCUCHA Y RESPONDE','#ffe6a0',true);}
 }else if(a.phase==='intro'){
  if(--a.timer<=0){a.phase='step';a.timer=90;a.sleepPause=0;}
 }else if(a.phase==='step'){
  // Close a useless long-range gap BEFORE committing the warning. The charge
  // never turns to chase a player who moved after the warning began.
  const dir=Math.sign(dx)||1;
  if(Math.abs(dx)>580)e.vx=dir*a.rhythm.step;
  if((Math.abs(dx)<=580||--a.timer<=0)&&visible&&e.aiAttackPermit!==false)chapterWarn(e,g);
 }else if(a.phase==='warn'){
  e.telegraph=true;e.wind=a.timer;
  if(--a.timer<=0){
   a.phase='strike';a.attacksExecuted=(a.attacksExecuted||0)+1;a.elapsed=0;a.sleepPause=0;e.telegraph=false;
   a.timer=a.pattern===1?Math.max(30,Math.ceil(Math.abs(a.chargeEndX-e.x)/a.rhythm.charge)+16):a.round===2?64:46;
   if(a.pattern===0){chapterShot(e,g,a.aim*a.rhythm.wave,0,{wave:true});if(a.airTarget)chapterFan(e,g);}
   if(a.pattern===2)chapterFan(e,g);
   g.onGauntletBeat?.('strike','kilo');
  }
 }else if(a.phase==='strike'){
  a.elapsed=(a.elapsed||0)+1;e.lunge=a.timer;
  if(a.round===2&&chapterFollowupTick(a)-a.elapsed===14)g.onGauntletBeat?.('followup','kilo');
  if(a.elapsed===26&&a.pattern===3&&Math.abs(p.x+p.w/2-a.rootX)<88+p.w/2&&p.y+p.h>arena.floor-70)hurt(24,'¡SAL DE LAS RAÍCES!');
  if(a.elapsed===26&&a.pattern===4)for(const dir of [-1,1])chapterShot(e,g,dir*a.rhythm.wave,0,{wave:true});
  if(a.pattern===1){
   const left=a.chargeEndX-e.x;
   if(left*a.aim>0)e.vx=a.aim*Math.min(Math.abs(left),a.rhythm.charge);
   if(a.round===2&&a.elapsed===chapterFollowupTick(a))chapterShot(e,g,a.aim*a.rhythm.wave,0,{wave:true});
  }
  if(a.round===2&&a.elapsed===26){if(a.pattern===0)chapterShot(e,g,a.aim*a.rhythm.wave*.87,0,{wave:true});if(a.pattern===2)chapterFan(e,g,.13*a.aim);}
  if(Math.abs(dx)<(p.w+e.w)/2&&Math.abs(p.y+p.h/2-(e.y+e.h/2))<(p.h+e.h)/2)hurt(22,'¡SALTA EL REDOBLE!');
  if(--a.timer<=0){chapterRest(e);g.onGauntletBeat?.('opening','kilo');}
 }else if(a.phase==='rest'){
  if(--a.timer<=0||e.damageWindowRemaining<=0){a.phase='step';a.timer=90;a.sleepPause=0;e.damageWindowRemaining=0;}
 }
 if(a.phase!=='rest'&&e.flash>0)g.fx?.emit?.(e.x+e.w/2,e.y+e.h*.45,{color:'#d4af37',count:3,size:2,life:10});
 e.damageTakenScale=a.phase==='rest'&&e.damageWindowRemaining>0?1:0;
 if(a.phase!=='rest')e.damageWindowRemaining=0;
 e.x=clamp(e.x+e.vx,arena.left,arena.right-e.w);e.y=arena.floor-e.h;e.vy=0;e.grounded=true;
 e._campaign={wind:e.wind,active:e.lunge,aim:a.aim};return true;
}
export function updateGroveGuardian(e,g,hurt){
 if(!e.miniBoss)return false;if(e._kiloGuardianV606)return updateChapterGuardian(e,g,hurt);const p=g.player,a=e._drummer,chapter=e._encounterSaveId===KILO_CHAPTER_BOSS_ID,previousPhase=a.phase;if(!p||p.dead)return true;
 if(e.invuln>0)e.invuln--;
 if(e.sleep>0){e.sleep--;e.vx=0;e.telegraph=false;return true;}
 const dx=p.x+p.w/2-e.x-e.w/2,visible=e.x+e.w>g.cam.x&&e.x<g.cam.x+(g.viewW||1000)&&e.y+e.h>g.cam.y&&e.y<g.cam.y+(g.viewH||720);
 a.round=e.hp<=e.max*.5?2:1;e.vx=0;e.telegraph=false;e.wind=0;e.lunge=0;
 const wave=(dir,speed=4.5)=>{if(g.projectiles.length<160)g.projectiles.push({x:e.x+e.w/2,y:e.y+e.h-18,w:24,h:16,vx:dir*speed,vy:0,life:125,dmg:chapter?20:14,owner:'enemy',shape:'orb',color:'#f3c87e'});};
 if(a.phase==='waiting'){
  if(chapter&&g.world1){a.notes=g.world1.stations.filter(s=>s.done).length;if(a.notes<4||p.evo<4){e.damageTakenScale=0;return true;}}
  if(visible&&Math.abs(dx)<520){a.phase='intro';a.timer=90;g.nums?.add?.(e.x,e.y-45,'TAMBOR DEL CLARO · GUARDIÁN DEL COMPÁS','#ffe6a0',true);}
 }else if(a.phase==='intro'){if(--a.timer<=0){const chapter=e._encounterSaveId===KILO_CHAPTER_BOSS_ID;a.phase=chapter?'warn':'rest';a.timer=chapter?60:25;if(chapter){a.aim=Math.sign(dx)||1;a.aerialVolley=groveAerialVolley(e,p);}}}
 else if(a.phase==='rest'){
  if((--a.timer<=0||chapter&&e.damageWindowRemaining<=0)&&visible&&Math.abs(dx)<900&&e.aiAttackPermit!==false){a.aim=Math.sign(dx)||1;a.phase='warn';a.timer=a.round===2?48:60;a.aerialVolley=groveAerialVolley(e,p);}
 }else if(a.phase==='warn'){
  e.telegraph=true;e.wind=a.timer;
  if(e.stun>=25&&!chapter){a.phase='rest';a.timer=65;g.nums?.add?.(e.x,e.y-35,'¡COMPÁS ROTO!','#b9efd0',true);}
  else if(--a.timer<=0){a.phase='strike';a.attacksExecuted=(a.attacksExecuted||0)+1;a.timer=a.pattern===1?28:18;
   if(a.aerialVolley){for(const ray of a.aerialVolley)if(g.projectiles.length<160)g.projectiles.push({x:e.x+e.w/2,y:e.y+e.h*.45,w:14,h:14,...ray,life:145,dmg:chapter?20:14,owner:'enemy',shape:'orb',color:'#f3c87e'});}
   else if(a.pattern===0){wave(a.aim);if(a.round===2)wave(-a.aim,3.5);}
   if(!a.aerialVolley&&a.pattern===2){wave(-1,4);wave(1,4);if(a.round===2){wave(-1,6);wave(1,6);}}
  }
 }else if(a.phase==='strike'){
  e.lunge=a.timer;
  if(a.pattern===1){e.vx=a.aim*(a.round===2?(chapter?9:7):(chapter?7:5));if(Math.abs(dx)<(p.w+e.w)/2&&Math.abs(p.y+p.h/2-(e.y+e.h/2))<(p.h+e.h)/2)hurt(18,'¡REDOBLE!');}
  if(--a.timer<=0){a.phase='rest';a.timer=chapter?54:75;a.pattern=(a.pattern+1)%3;}
 }
 if(chapter){
  if(a.phase==='rest'&&previousPhase!=='rest')e.damageWindowRemaining=180;
  e.damageTakenScale=a.phase==='rest'&&e.damageWindowRemaining>0?1:0;
  if(a.phase==='strike'&&Math.abs(dx)<(p.w+e.w)/2&&Math.abs(p.y+p.h/2-(e.y+e.h/2))<(p.h+e.h)/2)hurt(22,'¡APÁRTATE DEL TAMBOR!');
 }
 e.stun=Math.min(e.stun||0,2);e.x=Math.max(e._groveArena.left,Math.min(e._groveArena.right-e.w,e.x+e.vx));
 // Anchor the fight to its safe floor; knockback cannot throw it into another sector.
 e.y=e._groveArena.floor-e.h;e.vy=0;e.grounded=true;e._campaign={wind:e.wind,active:e.lunge,aim:a.aim};return true;
}
function drawChapterGuardianSignals(c,e,cam){
 const a=e._drummer,ticks=upcomingClaroFollowup(a),warn=a.phase==='warn';
 const rootsActive=a.pattern===3&&a.phase==='strike'&&a.elapsed>=26&&a.elapsed<37;
 if(!warn&&ticks===null&&!rootsActive)return;
 const x=e.x+e.w/2-cam.x,y=e.y+e.h*.35-cam.y,floor=e._groveArena.floor-cam.y;
 c.save();c.lineJoin='round';c.lineCap='round';
 if(a.pattern===3&&Number.isFinite(a.rootX)){
  const root=a.rootX-cam.x;
  c.fillStyle=rootsActive?'#fabe7190':'#ffae6848';c.fillRect(root-88,floor-70,176,70);
  c.strokeStyle='#ffde9e';c.lineWidth=2;c.strokeRect(root-88,floor-70,176,70);
  for(let i=-2;i<=2;i++){c.beginPath();c.moveTo(root+i*32-9,floor-11);c.lineTo(root+i*32,floor-(rootsActive?66:34));c.lineTo(root+i*32+9,floor-11);if(rootsActive)c.fill();c.stroke();}
 }else if(a.pattern===4){
  c.strokeStyle='#ffe0a2';c.lineWidth=3;
  for(const dir of [-1,1]){c.beginPath();c.moveTo(x+dir*25,floor-12);c.lineTo(x+dir*164,floor-12);c.lineTo(x+dir*148,floor-22);c.moveTo(x+dir*164,floor-12);c.lineTo(x+dir*148,floor-2);c.stroke();}
 }else if(warn&&a.pattern===1){
  const from=a.chargeStartX+e.w/2-cam.x,to=a.chargeEndX+e.w/2-cam.x;
  const left=Math.min(from,to)-e.w/2,width=Math.abs(to-from)+e.w;
  c.fillStyle='#ffbb6c29';c.fillRect(left,floor-e.h,width,e.h);
  c.strokeStyle='#ffda91';c.lineWidth=2;c.strokeRect(left,floor-e.h,width,e.h);
  c.beginPath();c.moveTo(to-a.aim*15,floor-30);c.lineTo(to,floor-21);c.lineTo(to-a.aim*15,floor-12);c.stroke();
 }else{
  const fan=a.pattern===2||warn&&a.airTarget;
  c.strokeStyle='#f9e3b2';c.lineWidth=2;c.setLineDash([6,8]);
  if(fan&&Number.isFinite(a.volleyAngle)){
   // Same committed angles as the physical seed launch, including the second fan.
   const angles=chapterFanAngles(a,warn?0:.13*a.aim);
   for(const angle of angles){
    const dx=Math.cos(angle),dy=Math.sin(angle);
    c.beginPath();c.moveTo(x+dx*68,y+dy*68);c.lineTo(x+dx*245,y+dy*245);c.stroke();
   }
  }
  if(a.pattern!==2){
   const start=a.pattern===1?a.chargeEndX+e.w/2-cam.x:x;
   c.beginPath();c.moveTo(start+a.aim*28,floor-12);c.lineTo(start+a.aim*183,floor-12);c.stroke();
   c.setLineDash([]);
   c.beginPath();c.moveTo(start+a.aim*168,floor-19);c.lineTo(start+a.aim*184,floor-12);c.lineTo(start+a.aim*168,floor-5);c.stroke();
  }
 }
 c.restore();
}
export function drawGroveGuardianSignals(ctx,e,cam){
 if(!e?.miniBoss||e.hp<=0||!e._drummer)return false;
 if(e._kiloGuardianV606)return drawChapterGuardianSignals(ctx,e,cam);const a=e._drummer,x=e.x+e.w/2-cam.x,y=e.y-cam.y;
 ctx.save();if(a.phase==='waiting'&&a.notes!=null){ctx.fillStyle='#ffe3a0';ctx.font='bold 13px sans-serif';ctx.textAlign='center';ctx.fillText('CUATRO NOTAS PARA DESPERTAR · '+a.notes+'/4',x,y-74);}ctx.fillStyle='#173b45';ctx.fillRect(x-100,y-51,200,31);ctx.fillStyle='#ffe3a0';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText('TAMBOR DEL CLARO · '+a.round+'/2',x,y-36);
 ctx.fillStyle='#4d6670';ctx.fillRect(x-95,y-29,190,5);ctx.fillStyle='#e4b77d';ctx.fillRect(x-95,y-29,190*Math.max(0,e.hp/e.max),5);
 if(a.phase==='warn'){
  const floor=e.y+e.h-cam.y;
  ctx.fillStyle='#f2c790';ctx.globalAlpha=.16;
  ctx.beginPath();ctx.ellipse(x+(a.aerialVolley?0:a.pattern===2?0:a.aim*105),floor-2,a.pattern===2?220:120,9,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  // The raised mallets and warm membrane carry anticipation; a short floor
  // pulse shows reach without yellow debug rays through the whole scene.
  ctx.fillStyle='#fff1ce';ctx.fillText(a.aerialVolley?'CAMBIA DE ALTURA · ABANICO':['SALTA LA ONDA','APÁRTATE DE LA CARGA','SALTA EL DOBLE TAMBOR'][a.pattern],x,y-62);
 }
 if(e._encounterSaveId===KILO_CHAPTER_BOSS_ID&&a.phase!=='waiting'&&e.damageTakenScale<1){ctx.fillStyle='#ffe2a0';ctx.fillText(a.phase==='intro'?'ESCUCHA EL COMPÁS':'BLINDADO · ESQUIVA EL ATAQUE',x,y-79);}
 if(a.phase==='rest'){ctx.fillStyle='#c2eed8';ctx.fillText('RECUPERANDO · ¡ATACA!',x,y-61);}
 ctx.restore();
}

// The guardian is a living taiko tree, with real mallet anticipation, drum
// membrane recoil and planted root legs. Its drawing never applies damage.
export function drawGroveGuardianBody(c,e,cam,t,reduced=false){
 const a=e._drummer;if(!a)return;const x=e.x+e.w/2-cam.x,y=e.y+e.h-cam.y,
  scale=e.w/150,wind=a.phase==='warn',strike=a.phase==='strike',rest=a.phase==='rest',
  pulse=reduced?0:Math.sin(t*.08),lift=wind?1-Math.min(1,a.timer/60):strike?.9:0;
 c.save();c.translate(x,y);c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
 if(!reduced)c.translate(0,strike?Math.sin(t*.7)*2:pulse*.7);
 for(let side of [-1,1])for(let k=0;k<2;k++){
  c.strokeStyle=k?'#47695a':'#36524d';c.lineWidth=k?9:12;c.beginPath();c.moveTo(side*(32+k*13),-35);c.bezierCurveTo(side*53,-23,side*(71+k*8),-15,side*(63+k*12),-1);c.stroke();
  c.strokeStyle='#a9b587';c.lineWidth=2;c.beginPath();c.moveTo(side*44,-25);c.quadraticCurveTo(side*64,-17,side*(63+k*12),-2);c.stroke();
 }
 for(let side of [-1,1]){
  const hy=wind?-63-lift*58:strike?-44:-68,handX=side*(wind?84:77);
  c.strokeStyle='#52725c';c.lineWidth=14;c.beginPath();c.moveTo(side*49,-69);c.bezierCurveTo(side*73,-83,side*91,hy+24,handX,hy);c.stroke();
  c.strokeStyle='#c7b58a';c.lineWidth=5;c.beginPath();c.moveTo(handX,hy+8);c.lineTo(handX-side*12,hy-24);c.stroke();
  c.fillStyle='#e5c48d';c.strokeStyle='#4d514a';c.lineWidth=2;c.beginPath();c.ellipse(handX-side*12,hy-24,15,10,-side*.25,0,Math.PI*2);c.fill();c.stroke();
 }
 c.fillStyle='#976752';c.strokeStyle='#3e4c49';c.lineWidth=3;c.beginPath();c.moveTo(-54,-100);c.bezierCurveTo(-66,-72,-58,-30,-46,-20);c.quadraticCurveTo(0,-5,46,-20);c.bezierCurveTo(59,-36,66,-73,54,-100);c.closePath();c.fill();c.stroke();
 for(let i=-4;i<=4;i++){c.strokeStyle=i%2?'#c39365':'#78594e';c.lineWidth=2;c.beginPath();c.moveTo(i*11,-94);c.bezierCurveTo(i*12+3,-73,i*11-4,-48,i*10,-22);c.stroke();}
 for(let yy of [-94,-27]){c.strokeStyle='#d4b27a';c.lineWidth=7;c.beginPath();c.ellipse(0,yy,55,11,0,0,Math.PI*2);c.stroke();c.strokeStyle='#46514c';c.lineWidth=1.2;c.stroke();}
 for(let i=-4;i<4;i++){c.strokeStyle='#eed7a2';c.lineWidth=1.6;c.beginPath();c.moveTo(i*12,-91);c.lineTo((i+1)*11,-30);c.lineTo((i+1)*12,-91);c.stroke();}
 c.fillStyle=strike?'#f4d595':wind?'#f0d29b':'#ded1a7';c.strokeStyle='#435349';c.lineWidth=3;c.beginPath();c.ellipse(0,-100,55,18,0,0,Math.PI*2);c.fill();c.stroke();
 c.strokeStyle='#9c805c';c.lineWidth=1.5;c.beginPath();c.ellipse(0,-100,40,12,0,0,Math.PI*2);c.stroke();
 // A carved mask reads clearly from the floor, framed by fern brows.
 c.fillStyle='#46685b';c.beginPath();c.moveTo(-31,-76);c.quadraticCurveTo(0,-91,31,-76);c.lineTo(25,-43);c.quadraticCurveTo(0,-30,-25,-43);c.closePath();c.fill();c.stroke();
 for(let side of [-1,1]){
  c.fillStyle='#fff2c8';c.beginPath();c.ellipse(side*13,-64,8,rest?6:9,side*.08,0,Math.PI*2);c.fill();
  c.fillStyle='#2a3e43';c.beginPath();c.ellipse(side*13+(a.aim||1)*2,-63,3.8,5.3,0,0,Math.PI*2);c.fill();
  c.fillStyle='#edb5a0';c.beginPath();c.ellipse(side*23,-51,6,3,side*.2,0,Math.PI*2);c.fill();
  c.strokeStyle='#a0be8e';c.lineWidth=3;c.beginPath();c.moveTo(side*7,-78);c.quadraticCurveTo(side*23,-88,side*37,-81);c.stroke();
 }
 c.strokeStyle='#e4d3a3';c.lineWidth=2;c.beginPath();c.moveTo(-9,-48);c.quadraticCurveTo(0,rest?-40:-44,9,-48);c.stroke();
 if(strike){c.globalAlpha=.5;c.strokeStyle='#ffebb6';c.lineWidth=2;for(let k=0;k<3;k++){c.beginPath();c.ellipse(0,-101,60+k*11,20+k*4,0,0,Math.PI*2);c.stroke();}}
 c.restore();
}
