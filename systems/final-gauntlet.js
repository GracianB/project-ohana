import {findRoster} from '../characters/roster.js';
// Ten earned rematches, ten physical keepsakes, then the final Quimera.
// No network/model calls. Position is sampled when a warning commits.
import {KEEPSAKES,GUARDIAN_TACTICS,KEEPSAKE_ORDER,readKeepsakes,mergeKeepsakes,persistKeepsakes,drawKeepsake} from './keepsakes.js';
import {WORLD1_ARENA,WORLD1_FLOOR} from './world1-rooms.js';
import {readCombatDifficulty} from './combat-difficulty.js';
import {guardianRhythm,guardianTechnique} from './guardian-techniques.js';
import {updateSoloFinalRitual} from './final-ritual.js';
import {prepareMirrorEnemy} from './mirror-echo-art.js';
const TAU=Math.PI*2,A=WORLD1_ARENA,F=WORLD1_FLOOR,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function gauntletReady(g){return (g.finalGauntlet?.found||mergeKeepsakes(g.keepsakes,readKeepsakes(g.keepsakeStorage))).length===10&&(!g.finalRitualEnabled||g.finalGauntlet?.phase==='complete');}
function makeGuardian(hero,g){
 prepareMirrorEnemy(hero);
 const d=KEEPSAKES[hero],rhythm=guardianRhythm(readCombatDifficulty(g?.roomId)),hp=Math.round((hero==='dino'?940:hero==='cuerno'?740:820)*rhythm.health);
 return {x:9270,y:F-224,w:184,h:224,hp,max:hp,kind:'keeper',roomId:'w1-final',miniBoss:true,gauntletBoss:hero,evolved:true,
 color:d.color,vx:0,vy:0,invuln:0,stun:0,flash:0,contactDmg:0,damageTakenScale:0,_combatHealthScaled:true,
 _encounterSaveId:'keepsake-'+hero,[d.key]:{phase:'idle',clock:65,aim:-1,turn:0,attack:0,tick:0,target:null}};
}
function beginDuel(g,v){
 const hero=KEEPSAKE_ORDER.find(h=>!v.found.includes(h));if(!hero){v.phase='complete';if(!g.finalRitualEnabled)g.onGauntletHero?.('kilo');return;}
 v.hero=hero;v.phase='intro';v.guardian=makeGuardian(hero,g);v.object={x:9360,y:F-15};g.enemies=(g.enemies||[]).filter(e=>!e.gauntletBoss);g.enemies.push(v.guardian);g.projectiles=[];g.onGauntletHero?.(g.finalRitualEnabled?v.fighter:hero);const requested=g.playWorld1Cine?.('keepsakeIntro',hero);
 if(!requested&&!g.world1Cine)v.phase='fight';
}
export function updateFinalGauntlet(g){
 if(g.roomId!=='w1-final'||!g.player||g.player.dead||g.world1Won||g.onlineAdventure&&g.coopAuthority===false)return false;
 if(!KEEPSAKE_ORDER.every(h=>g.world1Seals?.includes(h)))return false;
 let v=g.finalGauntlet;if(!v)v=g.finalGauntlet={found:mergeKeepsakes(g.keepsakes,readKeepsakes(g.keepsakeStorage)),phase:'dormant',hero:null,guardian:null,object:null,tick:0};
 v.tick++;
 if(g.finalRitualEnabled){
  const ritual=updateSoloFinalRitual(g,v);
  if(ritual==='complete')return true;
  if(ritual==='duel')beginDuel(g,v);
 }else{
  if(v.found.length===10){if(v.phase!=='complete'){v.phase='complete';g.onGauntletHero?.('kilo');}return true;}
  if(v.phase==='dormant')beginDuel(g,v);
 }
 const p=g.player;if(v.phase==='fight'){
  p.x=clamp(p.x,A.left+550,A.right-550-p.w);
  if(v.guardian?.hp<=0){v.phase='released';g.projectiles=(g.projectiles||[]).filter(pr=>!pr.gauntlet);v.guardian.telegraph=false;g.onGauntletBeat?.('released',v.hero);}
 }
 const collectors=[p,...(g.onlineAdventure&&g.coopRemote&&!g.coopRemote.dead&&g.coopRemote.health>0?[{...g.coopRemote,w:findRoster(g.coopRemote.characterId)?.forms[g.coopRemote.evolution||0]?.w||60,h:findRoster(g.coopRemote.characterId)?.forms[g.coopRemote.evolution||0]?.h||80}]:[])];
 if(v.phase==='released'&&collectors.some(p=>Math.abs(p.x+p.w/2-v.object.x)<75&&Math.abs(p.y+p.h/2-(v.object.y-40))<115)){
  const fresh=!v.found.includes(v.hero);if(fresh){v.found.push(v.hero);g.keepsakes=[...v.found];g.keepsakeSavePending=!persistKeepsakes(v.found,g.keepsakeStorage);g.onGauntletAward?.(v.hero);}
  v.phase='rescue';const requested=g.playWorld1Cine?.('keepsakeRescue',v.hero);if(!requested&&!g.world1Cine)v.phase='dormant';const checkpoint=g.save?.();if(checkpoint||v.found.every(id=>readKeepsakes(g.keepsakeStorage).includes(id)))g.keepsakeSavePending=false;
 }
 return false;
}
export function gauntletCineEnded(g,id){const v=g.finalGauntlet;if(!v)return;if(id==='keepsakeIntro'&&v.phase==='intro')v.phase='fight';if(id==='keepsakeRescue'&&v.phase==='rescue')v.phase='dormant';}
export function resolveGuardianProjectileContact(pr,player,hurt){
 if(!pr.gauntlet)return false;
 if(player.invuln<=0)hurt(pr.dmg,'-'+Math.round(pr.dmg));
 if(!['prism','lightning','geysers','ember'].includes(pr.gauntlet))pr.life=0;
 return true;
}
function shoot(g,e,kind,x,y,vx,vy,w=18,h=w,life=130,dmg=19){if((g.projectiles?.length||0)>=150)return;g.projectiles.push({x,y,vx,vy,w,h,life,dmg,owner:'enemy',color:KEEPSAKES[e.gauntletBoss].color,gauntlet:kind,gauntletHero:e.gauntletBoss});}
function volley(e,g,b,fan=3,speed=6,spread=.22,emit=shoot){
 const angle=Math.atan2(b.target.y-(e.y+e.h*.4),b.target.x-(e.x+e.w/2)),pace=b.rhythm?.shot||1;
 for(let i=0;i<fan;i++){const a=angle+(i-(fan-1)/2)*spread;emit(g,e,'orb',e.x+e.w/2,e.y+e.h*.4,Math.cos(a)*speed*pace,Math.sin(a)*speed*pace);}
}
function waves(e,g,b,speed=7,emit=shoot){for(const side of [-1,1])emit(g,e,'wave',e.x+e.w/2,F-39,side*speed*(b.rhythm?.shot||1),0,47,27,170,23);}
function discs(e,g,b,high=true,emit=shoot){for(const side of [-1,1]){emit(g,e,'disc',e.x+e.w/2,F-43,side*(high?7:9)*(b.rhythm?.shot||1),0,44,32,160,22);if(high)emit(g,e,'disc',e.x+e.w/2,F-155,side*5.5*(b.rhythm?.shot||1),0,40,30,160,22);}}
function chefDisc(e,g,b,high,emit){
 for(const side of [-1,1]){
  const y=F-(high?155:43),size=high?40:44;
  emit(g,e,'disc',e.x+e.w/2,y,side*(high?7:9)*(b.rhythm?.shot||1),0,size,high?30:32,160,22);
 }
}
function chargeStart(b){return b.attack===3?16:1;}
function fixedShotBands(pattern,b,followup=false){
 if(pattern==='lightning'||pattern==='geysers'){
  const lightning=pattern==='lightning',w=followup?76:b.columnWidth||38;
  const marks=followup&&b.attack===3&&b.target?[clamp(b.target.x,A.left+610,A.right-610)]:b.marks||[];
  return marks.map(x=>[x-w/2,F-(lightning?500:300),w,lightning?470:260]);
 }
 if(pattern==='prism')return (b.beamYs||[]).map(y=>[A.left+550,y-15,A.right-A.left-1100,30]);
 if(pattern==='fire'&&b.attack!==1&&b.target){
  const offsets=b.attack===3?[-170,70]:[-65];
  return offsets.map(dx=>[b.target.x+dx,F-36,100,22]);
 }
 return [];
}
function launchProjectiles(e,g,b,pattern,emit=shoot){
 if(!b.target)return;
 const v=b.attack;
 const orb=(count,speed,spread)=>volley(e,g,b,count,speed,spread,emit);
 if(v===3){
  switch(pattern){
  case 'tide':waves(e,g,b,9,emit);break;
  case 'crossfire':orb(2,8,.35);break;
  case 'moons':orb(4,5.6,.37);break;
  case 'charge':waves(e,g,b,6.1,emit);break;
  case 'fire':orb(1,7.7);break;
  case 'quake':waves(e,g,b,5.8,emit);break;
  case 'discs':chefDisc(e,g,b,true,emit);break;
  }
  return;
 }
 switch(pattern){
 case 'tide':if(v!==1)waves(e,g,b,v===2?6.2:7,emit);orb(v===1?3:1,v===1?7:6);break;
 case 'crossfire':orb(v===0?3:v===1?1:5,v===1?8:6.5,v===2?.32:.22);break;
 case 'lightning':if(v===1)orb(1,6);break;
 case 'moons':orb(v===1?1:5,v===1?8:5,v===2?.34:.22);break;
 case 'charge':if(v===2){waves(e,g,b,7,emit);orb(3,5.8);}break;
 case 'fire':orb(v===1?1:v===2?5:3,v===1?8:5.8);break;
 case 'quake':if(v===1)waves(e,g,b,6,emit);break;
 case 'discs':discs(e,g,b,v!==1,emit);if(v===2)orb(1,6);break;
 case 'prism':if(v===2)orb(3,5);break;
 }
}
function fire(e,g,b){
 const pattern=KEEPSAKES[e.gauntletBoss].pattern;
 const bands=fixedShotBands(pattern,b);
 // Keep fixed strikes before their accompanying volley, including at the shot cap.
 if(pattern!=='fire')for(const [x,y,w,h] of bands)
  shoot(g,e,pattern,x,y,0,0,w,h,pattern==='prism'?28:32,pattern==='prism'?25:24);
 launchProjectiles(e,g,b,pattern);
 if(pattern==='fire')for(const [x,y,w,h] of bands)shoot(g,e,'ember',x,y,0,0,w,h,100,19);
 if(pattern==='charge'&&b.attack!==2&&chargeStart(b)===1)e.vx=b.aim*b.chargeSpeed;
}
const ATTACK_TICKS=58;
const FOLLOWUP_WARNING_TICKS=12;
const TAMBOR_LANDING_TICK=26;
const QUAKE_FOLLOWUPS=[[38],[38],[38,52]];
const TIDE_FOLLOWUPS=[[],[],[TAMBOR_LANDING_TICK]];
const FAN_FOLLOWUPS=[[],[22],[28]];
const FIRE_FOLLOWUPS=[[],[22],[]];
const NO_FOLLOWUPS=[];
const SIGNATURE_FOLLOWUPS={tide:[32],crossfire:[29],moons:[30],quake:[38],lightning:[35],geysers:[34],discs:[29]};
function followupTicks(pattern,variant){
 if(variant===3)return SIGNATURE_FOLLOWUPS[pattern]||NO_FOLLOWUPS;
 if(pattern==='quake')return QUAKE_FOLLOWUPS[variant]||NO_FOLLOWUPS;
 if(pattern==='tide')return TIDE_FOLLOWUPS[variant]||NO_FOLLOWUPS;
 if(pattern==='crossfire'||pattern==='moons')return FAN_FOLLOWUPS[variant]||NO_FOLLOWUPS;
 if(pattern==='fire')return FIRE_FOLLOWUPS[variant]||NO_FOLLOWUPS;
 return NO_FOLLOWUPS;
}
function pendingCharge(pattern,b){
 if(pattern!=='charge'||b?.phase!=='attack'||b.attack!==3)return false;
 const age=ATTACK_TICKS-b.clock;
 return age<chargeStart(b)&&chargeStart(b)-age<=FOLLOWUP_WARNING_TICKS;
}
function upcomingFollowup(pattern,b){
 if(b?.phase!=='attack')return null;
 const age=ATTACK_TICKS-b.clock;
 return followupTicks(pattern,b.attack).find(tick=>tick>age&&tick-age<=FOLLOWUP_WARNING_TICKS)??null;
}
function launchFollowup(e,g,b,pattern,tick,emit=shoot){
 if(b.attack===3&&(pattern==='lightning'||pattern==='geysers')){
  for(const [x,y,w,h] of fixedShotBands(pattern,b,true))emit(g,e,pattern,x,y,0,0,w,h,26,24);
 }else if(b.attack===3&&pattern==='discs')chefDisc(e,g,b,false,emit);
 else if(pattern==='quake'||pattern==='tide'){
  const speed=pattern==='tide'?(b.attack===3?6.2:8):tick===52?5.5:b.attack>=2?9:8;
  waves(e,g,b,speed,emit);
 }else if(b.target){
  const solo=tick===22,fan=b.attack===3&&pattern==='crossfire'?4:solo?1:3;
  volley(e,g,b,fan,solo?7:6,solo?.22:b.attack===3?.28:.3,emit);
 }
}
function commitWarning(e,g,b,p,rhythm){
 const pattern=KEEPSAKES[e.gauntletBoss].pattern;
 b.phase='warn';b.clock=rhythm.warn;b.turn++;
 if(g.finalRitualEnabled&&!g.onlineAdventure&&e.hp/e.max<=.45)b.stage=2;
 const signature=b.stage===2&&(b.signatureTurn=(b.signatureTurn||0)+1)%4===1;
 b.technique=guardianTechnique(pattern,b.turn,signature);b.attack=b.technique.variant;b.rhythm=rhythm;
 b.aim=Math.sign(p.x+p.w/2-e.x-e.w/2)||-1;
 b.target={x:p.x+p.w/2+clamp((p.vx||0)*rhythm.lead,-80,80),y:p.y+p.h/2};
 const offsets=b.attack===1?[0]:b.attack>=2?[-150,150]:[-190,0,200];
 b.marks=offsets.map(x=>clamp(x+b.target.x,A.left+610,A.right-610));b.columnWidth=b.attack===1?100:b.attack===3?50:38;
 b.beamYs=b.attack===3?[F-38,F-148,F-260]:b.attack===1?[b.target.y,b.target.y-135]:[b.attack===2?F-38:b.target.y];
 b.chargeSpeed=(b.attack===1?15:12)*rhythm.shot;
 b.chargePath=pattern==='charge'&&b.attack!==2?{from:e.x+e.w/2,to:clamp(e.x+b.aim*b.chargeSpeed*(ATTACK_TICKS-chargeStart(b)+1),A.left+600,A.right-600-e.w)+e.w/2,y:F}:null;
 e._guardianDrowse=0;e._sleepUntil=0;e.damageTakenScale=0;e.telegraph=true;e.vx=0;
 g.onGauntletBeat?.('warn',e.gauntletBoss,signature);
}
export function guardianCameraFrame(g,width){
 const p=g?.player;
 if(!p||width>=700||g.world1Cine||g._pendingWorld1Cine)return null;
 const v=g.finalGauntlet;
 const e=g.roomId==='w1-final'&&v?.phase==='fight'?v.guardian:
  g.roomId==='w1-kilo'?g.enemies?.find(enemy=>enemy._kiloGuardianV606&&enemy.hp>0&&enemy._drummer&&enemy._drummer.phase!=='waiting'):null;
 if(!e)return null;
 const px=p.x+p.w/2,bx=e.x+e.w/2;
 if(Math.abs(px-bx)>610)return null;
 const silhouette=e.w*.89,heroSilhouette=Math.max(62,p.w*.85);
 const left=Math.min(px-heroSilhouette,bx-silhouette)-24,right=Math.max(px+heroSilhouette,bx+silhouette)+24;
 return {zoom:g.reduceMotion?.72:clamp(width/(right-left),.5,1.02),center:(left+right)/2,playerX:px,guardianY:e.y+e.h*.43};
}
function guardianInView(e,g){return !g.cam||!Number.isFinite(g.viewW)||(e.x+e.w>g.cam.x+20&&e.x<g.cam.x+g.viewW-20);}
function updateTamborMotion(e,b,g){
 const last=b.pose;
 if(b.clash>0)b.clash--;
 if(b.phase==='idle')b.pose=b.clock>38?'idle':'guard';
 else if(b.phase==='rest')b.pose=e.vx?'step':'rest';
 else if(b.phase==='warn')b.pose=b.attack===1||b.attack===3?'summon':'warn';
 else if(b.phase==='attack'){
  const age=ATTACK_TICKS-b.clock;
  const next=followupTicks('tide',b.attack)[0];
  if(b.attack===2&&age>0&&age<TAMBOR_LANDING_TICK){
   e.y=F-e.h-Math.sin(Math.PI*age/TAMBOR_LANDING_TICK)*82;
   b.pose='jump';
  }else{
   e.y=F-e.h;
   if(b.attack===2&&age>=TAMBOR_LANDING_TICK&&age<TAMBOR_LANDING_TICK+8)b.pose='impact';
   else if(age<8||next!==undefined&&age>=next&&age<next+8)b.pose=b.attack===1?'summon':'attack';
   else if(next!==undefined&&age>=next-FOLLOWUP_WARNING_TICKS&&age<next)b.pose='warn';
   else b.pose='guard';
  }
 }
 b.steps=b.pose==='step'?(b.steps||0)+1:0;
 if(b.steps>0&&b.steps%8===1)g.onGauntletBeat?.('footstep','kilo');
 if(b.pose==='impact'&&last!=='impact')g.onGauntletBeat?.('landing','kilo');
}
function updateAracneMotion(e,b,g){
 const steps=b.steps||0;
 if(b.clash>0)b.clash--;
 if(b.phase==='warn')b.pose=b.attack===3?'summon':'aim';
 else if(b.phase==='rest')b.pose=e.vx?'step':'rest';
 else if(b.phase==='idle')b.pose='guard';
 else{
  const age=ATTACK_TICKS-b.clock,next=followupTicks('crossfire',b.attack)[0];
  // The recoil hop ends before the next shot is previewed from the muzzle.
  const airborne=b.attack===3&&age>0&&age<16;
  e.y=F-e.h-(airborne?Math.sin(Math.PI*age/16)*56:0);
  if(airborne)b.pose='jump';
  else if(age<7||next!==undefined&&age>=next&&age<next+7)b.pose='attack';
  else if(next!==undefined&&age>=next-FOLLOWUP_WARNING_TICKS&&age<next)b.pose='aim';
  else b.pose='guard';
 }
 b.steps=b.pose==='step'?steps+Math.abs(e.vx):0;
 if(b.steps>0&&Math.floor(b.steps/22)!==Math.floor(steps/22))g.onGauntletBeat?.('footstep',e.gauntletBoss);
}
function updateTitanMotion(e,b,g){
 if(b.clash>0)b.clash--;
 if(b.phase==='warn'){
  b.pose=b.attack===3?'summon':'charge';
  return;
 }
 if(b.phase==='rest'){
  b.pose=e.vx?'glide':'rest';
  if(e.vx&&b.tick%22===0)g.onGauntletBeat?.('wingbeat',e.gauntletBoss);
  return;
 }
 if(b.phase==='idle'){b.pose='guard';return;}
 const age=ATTACK_TICKS-b.clock;
 // The two exterior bolts fire first. The Titan is back down before the central warning.
 if(b.attack===3&&age>0&&age<20){
  e.y=F-e.h-Math.sin(age*Math.PI/20)*94;
  b.pose='flight';
  return;
 }
 e.y=F-e.h;
 const next=followupTicks('lightning',b.attack)[0];
 if(b.attack===3&&age>=20&&age<23){
  if(age===20)g.onGauntletBeat?.('landing','chispin');
  b.pose='land';
 }else if(age<7||next!==undefined&&age>=next&&age<next+8)b.pose='strike';
 else if(next!==undefined&&age>=next-FOLLOWUP_WARNING_TICKS&&age<next)b.pose='summon';
 else b.pose='guard';
}
function updateEclipseLionMotion(e,b,g){
 const steps=b.steps||0;
 if(b.clash>0)b.clash--;
 if(b.phase==='idle')b.pose='guard';
 else if(b.phase==='rest')b.pose=e.vx?'prowl':'rest';
 else if(b.phase==='warn')b.pose=b.attack===3?'invoke':'windup';
 else{
  const age=ATTACK_TICKS-b.clock,next=followupTicks('moons',b.attack)[0];
  // The lion returns to its firing height before the second fan is drawn.
  const leaping=b.attack===3&&age>0&&age<16;
  e.y=F-e.h-(leaping?Math.sin(Math.PI*age/16)*76:0);
  if(leaping)b.pose='leap';
  else if(age<7)b.pose='swipe';
  else if(next!==undefined&&age>=next&&age<next+7)b.pose='returnSwipe';
  else if(next!==undefined&&age>=next-FOLLOWUP_WARNING_TICKS&&age<next)b.pose='windup';
  else b.pose='guard';
 }
 b.steps=b.pose==='prowl'?steps+Math.abs(e.vx):0;
 if(b.steps>0&&Math.floor(b.steps/15)!==Math.floor(steps/15))g.onGauntletBeat?.('footstep',e.gauntletBoss);
}
const OTHER_GUARDIAN_POSES={
 cuerno:['brace','trot','lowerAntlers','gallop','feint','kneel'],
 dragon:['foldWings','stride','inhale','breatheFire','bank','cool'],
 dino:['shellGuard','stomp','brace','jump','land','exposeShell'],
 frita:['clawGuard','scuttle','liftClaws','vent','closeClaws','restClaws'],
 pizza:['peelGuard','shuffle','readyPeel','sweep','reload','leanOnPeel'],
 yomi:['sealBook','drift','openBook','project','turnPage','bow']
};
function updateRemainingGuardianMotion(e,b,pattern,g){
 const [guard,walk,warn,strike,transition,rest]=OTHER_GUARDIAN_POSES[e.gauntletBoss];
 const previous=b.pose,steps=b.steps||0;
 if(b.clash>0)b.clash--;
 if(b.phase==='idle')b.pose=guard;
 else if(b.phase==='rest')b.pose=e.vx?walk:rest;
 else if(b.phase==='warn')b.pose=warn;
 else{
  const age=ATTACK_TICKS-b.clock,next=followupTicks(pattern,b.attack);
  if(pattern==='charge'){
   b.pose=b.attack===2?(age<9?'prismStrike':guard):age>=chargeStart(b)?strike:transition;
  }else if(pattern==='quake'){
   b.pose=age<38?strike:age<46||next.some(t=>age>=t&&age<t+6)?transition:guard;
  }else if(pattern==='fire'&&b.attack===3&&age>=8&&age<=34){
   e.y=F-e.h-Math.sin(Math.PI*(age-8)/26)*80;
   b.pose=transition;
  }else if(age<8||next.some(t=>age>=t&&age<t+8))b.pose=strike;
  else if(next.some(t=>t>age&&t-age<=FOLLOWUP_WARNING_TICKS)||pattern==='prism'&&age<28)b.pose=transition;
  else b.pose=guard;
 }
 b.guardClosed=b.pose===guard;
 b.steps=b.pose===walk?steps+Math.abs(e.vx):0;
 if(b.steps>0&&pattern!=='prism'&&Math.floor(b.steps/16)!==Math.floor(steps/16))g.onGauntletBeat?.('footstep',e.gauntletBoss);
 if(b.pose==='land'&&previous==='jump')g.onGauntletBeat?.('landing',e.gauntletBoss);
}
export function updateGauntletGuardian(e,g,hurt){
 if(!e.gauntletBoss)return false;if(e.hp<=0)return true;
 const d=KEEPSAKES[e.gauntletBoss],b=e[d.key],p=g.player;if(!p||p.dead||g.finalGauntlet?.phase!=='fight')return true;
 const soloTambor=e.gauntletBoss==='kilo'&&g.finalRitualEnabled&&!g.onlineAdventure;
 const rhythm=guardianRhythm(readCombatDifficulty(g.roomId));b.tick++;if(e.invuln>0)e.invuln--;e.stun=Math.min(4,e.stun||0);
 if(b.phase==='rest'){
  // Close a distant camping position, but keep the committed warning still.
  const asleep=e._guardianDrowse>0&&e.damageWindowRemaining>0;
  if(asleep){e._guardianDrowse--;e.vx=0;}
  const gap=p.x+p.w/2-e.x-e.w/2;if(!asleep)e.vx=Math.abs(gap)>470?Math.sign(gap)*rhythm.pace:0;
  const previousX=e.x;
  e.x=clamp(e.x+e.vx,A.left+600,A.right-600-e.w);
  e.vx=e.x-previousX;
  if((!asleep&&--b.clock<=0)||e.damageWindowRemaining<=0)commitWarning(e,g,b,p,rhythm);
 }else if(b.phase==='idle'){if(guardianInView(e,g)&&--b.clock<=0){b.phase='rest';b.clock=b.openingTicks=rhythm.firstRest;e.damageWindowRemaining=rhythm.window;e._guardianOpening=(e._guardianOpening||0)+1;g.onGauntletBeat?.('opening',e.gauntletBoss);}}
 else if(b.phase==='warn'){if(--b.clock<=0){b.phase='attack';b.clock=ATTACK_TICKS;fire(e,g,b);g.onGauntletBeat?.('strike',e.gauntletBoss);}}
 else if(b.phase==='attack'){
  b.clock--;const age=ATTACK_TICKS-b.clock;
  if(followupTicks(d.pattern,b.attack).includes(age+FOLLOWUP_WARNING_TICKS)||
   d.pattern==='charge'&&b.attack===3&&age+FOLLOWUP_WARNING_TICKS===chargeStart(b))
   g.onGauntletBeat?.('followup',e.gauntletBoss);
  if(d.pattern==='charge'&&b.attack!==2&&age>=chargeStart(b)){e.x=clamp(e.x+b.aim*b.chargeSpeed,A.left+600,A.right-600-e.w);if(Math.abs(p.x+p.w/2-e.x-e.w/2)<e.w*.65+p.w*.4&&Math.abs(p.y+p.h-e.y-e.h)<130)hurt(25,'Embestida de la aurora');}
  if(d.pattern==='quake')e.y=F-e.h-Math.sin(Math.min(1,age/38)*Math.PI)*170;
  if(followupTicks(d.pattern,b.attack).includes(age))launchFollowup(e,g,b,d.pattern,age);
  if(b.clock<=0){b.phase='rest';b.clock=b.openingTicks=rhythm.rest;e.vx=0;e.y=F-e.h;e.damageWindowRemaining=rhythm.window;e._guardianOpening=(e._guardianOpening||0)+1;e._guardianDrowse=0;e._sleepUntil=0;g.onGauntletBeat?.('opening',e.gauntletBoss);}
 }
 if(soloTambor)updateTamborMotion(e,b,g);
 if(e.gauntletBoss==='stitcho'&&g.finalRitualEnabled&&!g.onlineAdventure)updateAracneMotion(e,b,g);
 if(e.gauntletBoss==='chispin'&&g.finalRitualEnabled&&!g.onlineAdventure)updateTitanMotion(e,b,g);
 if(e.gauntletBoss==='cat'&&g.finalRitualEnabled&&!g.onlineAdventure)updateEclipseLionMotion(e,b,g);
 if(OTHER_GUARDIAN_POSES[e.gauntletBoss]&&g.finalRitualEnabled&&!g.onlineAdventure)updateRemainingGuardianMotion(e,b,d.pattern,g);
 e.telegraph=b.phase==='warn';e.damageTakenScale=b.phase==='rest'&&e.damageWindowRemaining>0?1:0;
 return true;
}
export function gauntletSnapshot(g){const v=g.finalGauntlet;if(!v)return null;const e=v.guardian,b=e?e[KEEPSAKES[v.hero]?.key]:null;return {phase:v.phase,hero:v.hero,fighter:v.fighter||null,resonances:v.resonances?Object.fromEntries(Object.entries(v.resonances).map(([hero,items])=>[hero,[...items]])):null,summonTicks:v.summonTicks||0,found:[...v.found],object:v.object?{...v.object}:null,savePending:!!g.keepsakeSavePending,guardian:e?{x:e.x,y:e.y,w:e.w,h:e.h,hp:e.hp,max:e.max,phase:b?.phase,pose:b?.pose??null,clock:b?.clock,target:b?.target?{...b.target}:null,marks:b?.marks?[...b.marks]:[],pattern:KEEPSAKES[v.hero].pattern,technique:b?.technique?{...b.technique}:null,beamYs:b?.beamYs?[...b.beamYs]:[],chargePath:b?.chargePath?{...b.chargePath}:null,columnWidth:b?.columnWidth,windowRemaining:e.damageWindowRemaining,stage:b?.stage||1}:null};}
function drawLaunchArrows(c,g,e,b,pattern,cam,followup=null){
 let shown=false;
 const arrow=(_g,_e,kind,x,y,vx,vy,w=18,h=w)=>{
  const speed=Math.hypot(vx,vy);
  if(speed<=0)return;
  shown=true;
  const dx=vx/speed,dy=vy/speed,ox=x+w/2-cam.x,oy=y+h/2-cam.y;
  // A short arrow shows the launch direction rather than painting a danger band.
  const start=kind==='orb'?65:68,length=kind==='orb'?132:143;
  const tipX=ox+dx*length,tipY=oy+dy*length;
  c.beginPath();c.moveTo(ox+dx*start,oy+dy*start);c.lineTo(tipX,tipY);
  c.moveTo(tipX-dx*13-dy*7,tipY-dy*13+dx*7);c.lineTo(tipX,tipY);
  c.lineTo(tipX-dx*13+dy*7,tipY-dy*13-dx*7);
  c.strokeStyle='#251829';c.lineWidth=5;c.stroke();
  c.strokeStyle=followup!==null?'#ffc9a5':kind==='orb'?'#f8edc2':'#ffce87';c.lineWidth=2;c.stroke();
 };
 if(followup===null)launchProjectiles(e,g,b,pattern,arrow);
 else launchFollowup(e,g,b,pattern,followup,arrow);
 return shown;
}
function drawWarningBands(c,bands,cam){
 for(const [x,y,w,h] of bands){
  const left=x-cam.x,top=y-cam.y;
  c.fillStyle='#ffae6642';c.fillRect(left,top,w,h);
  c.strokeStyle='#251829';c.lineWidth=4;c.strokeRect(left+2,top+2,w-4,h-4);
  c.strokeStyle='#ffe0a6';c.lineWidth=1.5;c.strokeRect(left+2,top+2,w-4,h-4);
  c.fillStyle='#ffe0a6';
  if(h>w)c.fillRect(left+3,top+h-7,w-6,4);
  else c.fillRect(left+3,top+h/2-1,w-6,2);
 }
}
function drawChargeCorridor(c,path,e,cam,color){
 const pad=e.w*.65,left=Math.min(path.from,path.to)-pad-cam.x;
 const width=Math.abs(path.to-path.from)+pad*2,foot=path.y-cam.y;
 c.fillStyle='#ffae6642';c.fillRect(left,foot-130,width,130);
 c.strokeStyle='#251829';c.lineWidth=4;c.strokeRect(left+2,foot-128,width-4,126);
 c.strokeStyle=color;c.lineWidth=2;c.strokeRect(left+2,foot-128,width-4,126);
 c.fillStyle=color;c.fillRect(left,foot-5,width,5);
 const tip=path.to-cam.x,dir=Math.sign(path.to-path.from)||1;
 c.beginPath();c.moveTo(tip,foot-12);c.lineTo(tip-dir*20,foot-25);c.lineTo(tip-dir*20,foot-8);c.closePath();c.fill();
}
// World geometry follows the exact camera transform used by bodies and shots.
export function drawGauntletWorld(c,g,cam,t=0){
 const v=g.finalGauntlet;if(!v||v.phase==='complete'||g.world1Cine||g._pendingWorld1Cine)return;const d=KEEPSAKES[v.hero];if(!d)return;
 c.save();
 if(v.object&&(!g.finalRitualEnabled||v.phase==='released'||v.phase==='rescue')){const x=v.object.x-cam.x,y=v.object.y-cam.y;
 c.fillStyle='#1c3044';c.fillRect(x-46,y-6,92,16);c.strokeStyle=d.color;c.lineWidth=2;c.strokeRect(x-46,y-6,92,16);drawKeepsake(c,v.hero,x,y-8,65,{ghost:v.phase!=='released'});
 if(v.phase!=='released'){c.strokeStyle=d.color+'99';c.lineWidth=1.5;c.beginPath();c.ellipse(x,y-48,50,65,0,Math.PI,TAU);c.stroke();}}
 const b=v.guardian?.[d.key];if(b?.phase==='warn'){
  c.strokeStyle=d.color;c.lineWidth=2;
  const bands=fixedShotBands(d.pattern,b);
  if(bands.length)drawWarningBands(c,bands,cam);
  else if(d.pattern==='charge'&&b.chargePath)drawChargeCorridor(c,b.chargePath,v.guardian,cam,d.color);
  const launched=drawLaunchArrows(c,g,v.guardian,b,d.pattern,cam);
  if(!bands.length&&!b.chargePath&&!launched){
   c.beginPath();c.ellipse(v.guardian.x+v.guardian.w/2-cam.x,F-cam.y-4,100,13,0,0,TAU);c.stroke();
  }
 }else{
  if(pendingCharge(d.pattern,b)&&b.chargePath)drawChargeCorridor(c,b.chargePath,v.guardian,cam,'#ffc9a5');
  const followup=upcomingFollowup(d.pattern,b);
  if(followup!==null){
   if(b.attack===3&&(d.pattern==='lightning'||d.pattern==='geysers'))drawWarningBands(c,fixedShotBands(d.pattern,b,true),cam);
   else drawLaunchArrows(c,g,v.guardian,b,d.pattern,cam,followup);
  }
 }
 c.restore();
}
export function gauntletPresentation(g){
 const v=g?.finalGauntlet;if(!v||v.phase==='complete'||g.world1Cine||g._pendingWorld1Cine)return null;
 const d=KEEPSAKES[v.hero],e=v.guardian;if(!d||!e)return null;const b=e[d.key]||{},released=v.phase==='released',open=v.phase==='fight'&&b.phase==='rest'&&(e.damageWindowRemaining??1)>0;
 const phase=released?'released':open?'opening':b.phase==='warn'?'warning':b.phase==='attack'?'attack':'ready';
 let status=released?'RELICARIO ABIERTO':open?'APERTURA · ATACA AHORA':phase==='warning'?'AVISO · ESQUIVA':phase==='attack'?((upcomingFollowup(d.pattern,b)!==null||pendingCharge(d.pattern,b))?'OTRO GOLPE · ESQUIVA':'EVITA EL ATAQUE'):'OBSERVA AL GUARDIÁN';
 if(d.pattern==='tide'){
  if(b.pose==='jump'&&phase==='attack')status='VA A ATERRIZAR · SALTA';
  if(b.pose==='summon'&&phase==='warning')status=b.attack===1?'AVISO · INVOCA TRES NOTAS':'AVISO · INVOCA DOS ONDAS';
 }
 if(d.pattern==='lightning'&&b.attack===3&&b.pose==='summon'){
  if(phase==='warning')status='AVISO · RAYOS EXTERIORES';
  if(phase==='attack')status='RAYO CENTRAL · SAL DE LA MARCA';
 }
 if(d.pattern==='moons'&&b.attack===3){
  if(b.pose==='invoke'&&phase==='warning')status='AVISO · ABANICO LUNAR';
  if(b.pose==='windup'&&phase==='attack')status='SEGUNDO ABANICO · CAMBIA DE ALTURA';
 }
 if(phase==='attack'){
  if(b.pose==='feint'&&pendingCharge(d.pattern,b))status='EMBESTIDA INMINENTE · SAL DEL CORREDOR';
  if(b.pose==='gallop')status='EMBESTIDA · SAL DEL CORREDOR';
  if(b.pose==='jump'&&d.pattern==='quake'&&upcomingFollowup(d.pattern,b)!==null)status='ATERRIZA PRONTO · SALTA';
  if(b.pose==='closeClaws')status='CHORRO CENTRAL · SAL DE LA MARCA';
  if(b.pose==='reload'&&b.attack===3)status='RUEDAS BAJAS · SALTA';
 }
 if(b.clash>0&&(b.pose==='guard'||b.guardClosed))status='GOLPE BLOQUEADO · ESPERA LA APERTURA';
 const remaining=open&&Number.isFinite(b.clock)?Math.max(0,b.clock):null;
 const opening=remaining===null?null:Math.min(1,remaining/Math.max(1,b.openingTicks||remaining));
 const countdown=phase==='warning'&&Number.isFinite(b.clock)?Math.max(0,Math.min(1,b.clock/Math.max(1,b.rhythm?.warn||b.clock))):null;
 const approach=b.phase==='idle'&&!guardianInView(e,g);
 const objectDirection=v.object&&g.player?Math.sign(v.object.x-g.player.x-g.player.w/2):0,objectDistance=v.object&&g.player?Math.abs(v.object.x-g.player.x-g.player.w/2):0;
 const cue=approach?'Acércate al guardián, a tu '+(e.x>g.player?.x?'derecha':'izquierda')+'. El combate empieza cuando entra en pantalla.':released?(objectDistance<75?'Toca el relicario para recuperar '+d.name:'El relicario está a tu '+(objectDirection>0?'derecha':'izquierda')+'. Acércate y recoge '+d.name):open?'Su defensa está abierta. Acércate y ataca antes de que se recupere.':b.technique?.cue||GUARDIAN_TACTICS[d.pattern];
 return {guardian:d.guardian,object:d.name,color:d.color,phase,status,cue,move:b.technique?.name||'',found:v.found.length,hp:Math.max(0,e.hp),max:Math.max(1,e.max),open,opening,countdown,stage:b.stage||1};
}
function hudLines(c,text,width){
 const lines=[];let line='';
 for(const word of String(text).split(/\s+/)){
  const next=line?line+' '+word:word;
  if(line&&c.measureText(next).width>width){lines.push(line);line=word;}else line=next;
 }
 if(line)lines.push(line);
 return lines;
}
const HUD_LAYOUT_CACHE=new WeakMap();
const PHASE_STYLE={
 ready:{line:'#a3b9cd',wash:'#26364a',glyph:'watch'},
 warning:{line:'#ffd48e',wash:'#513428',glyph:'alert'},
 attack:{line:'#ffb6a3',wash:'#4a2d36',glyph:'burst'},
 opening:{line:'#b4f3d9',wash:'#224d4a',glyph:'open'},
 released:{line:'#ffe2a5',wash:'#4a3d32',glyph:'relic'}
};
export function gauntletHudLayout(c,p,W,H){
 const moveLabel=p.move&&(p.phase==='warning'||p.phase==='attack')?p.move:'';
 const key=JSON.stringify([W,H,p.guardian,p.cue,moveLabel]);
 const cached=HUD_LAYOUT_CACHE.get(c);
 if(cached?.key===key)return cached.layout;
 const landscape=H<500&&W>=640,compact=W<1000&&!landscape;
 const w=landscape?Math.min(430,W-355):compact?W-24:Math.min(640,W*.51);
 const width=Math.max(150,w),x=(W-width)/2,y=landscape?12:compact?98:88;
 const pad=compact?13:15,inner=width-pad*2;
 const titleSize=landscape?14:compact?16:18,bodySize=landscape?11:13,moveSize=landscape?11:12;
 c.font=`700 ${titleSize}px Outfit,sans-serif`;const title=hudLines(c,p.guardian,inner-68);
 c.font=`650 ${moveSize}px Outfit,sans-serif`;const move=moveLabel?hudLines(c,moveLabel,inner):[];
 c.font=`500 ${bodySize}px Outfit,sans-serif`;const cue=hudLines(c,p.cue,inner);
 const titleY=y+10,titleHeight=title.length*(titleSize+2);
 const barY=titleY+titleHeight+5,statusY=barY+12,moveY=statusY+22;
 const cueY=moveY+move.length*(moveSize+3),cueHeight=cue.length*(bodySize+4);
 const h=cueY+cueHeight+8-y;
 const layout={x,y,w:width,h,pad,inner,title,titleSize,titleY,barY,statusY,move,moveY,moveSize,cue,cueY,cueHeight,bodySize};
 HUD_LAYOUT_CACHE.set(c,{key,layout});
 return layout;
}
function hudPhaseGlyph(c,kind,x,y){
 c.beginPath();
 if(kind==='alert'){
  c.moveTo(x,y-5);c.lineTo(x+5,y+4);c.lineTo(x-5,y+4);c.closePath();
 }else if(kind==='burst'){
  c.moveTo(x+2,y-5);c.lineTo(x-4,y);c.lineTo(x+1,y);c.lineTo(x-2,y+5);c.lineTo(x+5,y-1);
 }else if(kind==='open'){
  c.moveTo(x-5,y);c.lineTo(x-2,y+3);c.lineTo(x+5,y-4);
 }else if(kind==='relic'){
  c.moveTo(x,y-5);c.lineTo(x+4,y);c.lineTo(x,y+5);c.lineTo(x-4,y);c.closePath();
 }else c.ellipse(x,y,5,3.3,0,0,TAU);
 c.stroke();
}
export function drawGauntletHud(c,g,W,H){
 drawGuardianCard(c,gauntletPresentation(g),W,H);
}
export function drawGuardianCard(c,p,W,H){
 if(!p)return;
 c.save();
 const L=gauntletHudLayout(c,p,W,H),phase=PHASE_STYLE[p.phase],edge=L.x+L.pad;
 c.textAlign='left';c.textBaseline='top';
 c.fillStyle='#102234ed';c.beginPath();c.roundRect(L.x,L.y,L.w,L.h,13);c.fill();
 c.strokeStyle='#4b62768f';c.lineWidth=1;c.stroke();
 c.fillStyle=p.color;c.fillRect(L.x+1,L.y+12,3,Math.max(12,L.barY-L.y-10));
 c.fillStyle='#fff1db';c.font=`700 ${L.titleSize}px Outfit,sans-serif`;
 L.title.forEach((line,i)=>c.fillText(line,edge,L.titleY+i*(L.titleSize+2)));
 c.fillStyle='#ccd2c9';c.font='650 11px Outfit,sans-serif';c.textAlign='right';
 c.fillText(p.badge??((p.stage===2?'II  ·  ':'')+p.found+' / 10'),L.x+L.w-L.pad,L.titleY+3);c.textAlign='left';
 c.fillStyle='#293d51';c.fillRect(edge,L.barY,L.inner,4);
 c.fillStyle=p.color;c.fillRect(edge,L.barY,L.inner*Math.min(1,p.hp/p.max),4);
 c.fillStyle=phase.wash;c.fillRect(edge,L.statusY,L.inner,17);
 c.strokeStyle=phase.line;c.lineWidth=1.4;hudPhaseGlyph(c,phase.glyph,edge+9,L.statusY+8);
 c.fillStyle=phase.line;c.font='700 10px Outfit,sans-serif';
 c.fillText(p.status,edge+19,L.statusY+3,L.inner-(p.countdown!==null||p.opening!==null?96:25));
 const timer=p.opening??p.countdown;
 if(timer!==null){
  const max=Math.min(78,L.inner*.23),right=edge+L.inner-5;
  c.fillStyle='#182a3a';c.fillRect(right-max,L.statusY+7,max,3);
  c.fillStyle=phase.line;c.fillRect(right-max,L.statusY+7,max*timer,3);
 }
 c.fillStyle='#ffe2a7';c.font=`650 ${L.moveSize}px Outfit,sans-serif`;
 L.move.forEach((line,i)=>c.fillText(line,edge,L.moveY+i*(L.moveSize+3)));
 c.fillStyle='#e6e5df';c.font=`500 ${L.bodySize}px Outfit,sans-serif`;
 L.cue.forEach((line,i)=>c.fillText(line,edge,L.cueY+i*(L.bodySize+4)));
 c.restore();
}
export function gauntletAccessibleText(g){
 const p=gauntletPresentation(g);if(!p)return '';const health=Math.ceil(p.hp/p.max*4)*25;
 return `${p.guardian}. ${p.stage===2?'Segunda fase. ':''}${p.found} de 10 recuerdos a salvo. ${p.status}. ${p.move&&['warning','attack'].includes(p.phase)?p.move+'. ':''}${p.cue}${p.phase==='released'?'':` Vida del guardián: ${health} por ciento.`}`;
}
// Kept for art fixtures and integrations that draw without a separate camera.
export function drawFinalGauntlet(c,g,cam,W,H,t=0){drawGauntletWorld(c,g,cam,t);drawGauntletHud(c,g,W,H);}
export function drawGauntletProjectile(c,pr,cam,t=0,reduced=false){
 if(!pr.gauntlet)return false;const x=pr.x-cam.x,y=pr.y-cam.y,clock=reduced?0:t;
 c.save();c.fillStyle=pr.color;c.strokeStyle='#fff0c7';c.lineWidth=2;c.lineJoin='round';c.lineCap='round';
 if(['prism','lightning','geysers'].includes(pr.gauntlet)){
  // The faint enclosure still marks the complete authoritative danger band.
  // Material, branching and volume replace a solid yellow rectangle.
  c.fillStyle='#102b3ce0';c.fillRect(x,y,pr.w,pr.h);
  const gradient=c.createLinearGradient(x,y,x+(pr.gauntlet==='prism'?0:pr.w),y+(pr.gauntlet==='prism'?pr.h:0));
  gradient.addColorStop(0,pr.color+'44');gradient.addColorStop(.46,pr.color+'bb');gradient.addColorStop(.55,'#fff6d6dd');gradient.addColorStop(1,pr.color+'44');c.fillStyle=gradient;c.fillRect(x,y,pr.w,pr.h);
  c.beginPath();c.rect(x,y,pr.w,pr.h);c.clip();
  if(pr.gauntlet==='lightning'){
   for(let branch=0;branch<3;branch++){
    c.strokeStyle=branch===1?'#fff8df':pr.color;c.lineWidth=branch===1?3.2:1.8;c.beginPath();
    for(let k=0;k<=12;k++){const xx=x+pr.w*(.2+branch*.28)+Math.sin(k*2.3+clock*.16+branch)*pr.w*.13,yy=y+k*pr.h/12;k?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.stroke();
   }
  }else if(pr.gauntlet==='prism'){
   for(let k=0;k<Math.min(40,Math.ceil(pr.w/85));k++){
    const xx=x+28+k*85,half=pr.h*.43;c.beginPath();c.moveTo(xx,y+2);c.lineTo(xx+24,y+pr.h/2);c.lineTo(xx,y+pr.h-2);c.lineTo(xx-24,y+pr.h/2);c.closePath();c.fillStyle=k%2?pr.color+'aa':'#f0ffe88c';c.fill();
    c.strokeStyle='#fff8e0';c.lineWidth=1;c.beginPath();c.moveTo(xx-half,y+pr.h/2);c.lineTo(xx+half,y+pr.h/2);c.stroke();
   }
  }else{
   for(let k=0;k<6;k++){
    const u=reduced?(k+.5)/6:(clock*.015+k/6)%1,yy=y+pr.h*(1-u),radius=pr.w*(.21+u*.12);
    c.beginPath();c.ellipse(x+pr.w*(.5+Math.sin(u*8+k)*.12),yy,radius,pr.h*.09,Math.sin(u*5)*.3,0,TAU);c.fillStyle=k%2?'#fff1c8aa':pr.color+'bb';c.fill();c.strokeStyle='#fff7dd99';c.lineWidth=1.2;c.stroke();
   }
  }
 }else if(pr.gauntlet==='ember'){
  c.beginPath();c.rect(x,y,pr.w,pr.h);c.clip();
  const heat=c.createLinearGradient(x,y,x,y+pr.h);
  heat.addColorStop(0,'#ffc177a8');heat.addColorStop(.52,'#b65148d8');heat.addColorStop(1,'#492837');
  c.fillStyle=heat;c.fillRect(x,y,pr.w,pr.h);
  for(let i=0;i<5;i++){
   const cx=x+(i+.5)*pr.w/5,h=pr.h*(.54+.15*Math.sin(clock*.13+i*2));
   c.fillStyle=i%2?'#ffbb6c':'#ffe6a5';c.beginPath();c.moveTo(cx-5,y+pr.h-3);
   c.quadraticCurveTo(cx-5,y+pr.h-h,cx+3,y+pr.h-h-3);
   c.quadraticCurveTo(cx+7,y+pr.h-h*.45,cx+4,y+pr.h-3);c.closePath();c.fill();
  }
  c.strokeStyle='#ffce9d';c.lineWidth=1.2;c.strokeRect(x+1,y+1,pr.w-2,pr.h-2);
 }else if(pr.gauntlet==='orb'&&pr.gauntletHero){drawGuardianNote(c,pr,x,y,clock);}
 else if(pr.gauntlet==='wave'){
  c.translate(x+pr.w/2,y+pr.h/2);c.scale((pr.vx<0?-1:1)*pr.w/2,pr.h/2);c.lineWidth=.1;
  if(pr.gauntletHero==='dino'||pr.gauntletHero==='cuerno'){
   const stone=pr.gauntletHero==='dino';
   c.fillStyle=stone?'#c5cfa7':'#a4dfcd';c.beginPath();c.moveTo(-.92,.78);
   c.lineTo(-.62,.06);c.lineTo(-.27,.20);c.lineTo(.12,-.78);c.lineTo(.48,-.64);
   c.lineTo(.61,-.19);c.lineTo(.93,.73);c.closePath();c.fill();c.stroke();
   c.strokeStyle=stone?'#687c64':'#637dad';c.lineWidth=.13;c.beginPath();
   c.moveTo(-.32,.68);c.lineTo(-.12,.31);c.lineTo(.19,.42);c.lineTo(.35,-.28);c.stroke();
  }else{
   c.beginPath();c.moveTo(-.95,.8);c.bezierCurveTo(-.4,.56,-.5,-.8,.12,-.88);c.bezierCurveTo(.86,-1,.95,-.22,.45,.02);c.quadraticCurveTo(.59,-.54,.19,-.52);c.bezierCurveTo(-.1,-.5,.07,.58,.97,.77);c.closePath();c.fillStyle=pr.color;c.fill();c.strokeStyle='#fff5d4';c.stroke();
  c.beginPath();c.moveTo(-.73,.65);c.bezierCurveTo(-.2,.37,-.2,-.62,.28,-.65);c.strokeStyle='#fff9e5';c.lineWidth=.13;c.stroke();
  }
 }else{
  c.translate(x+pr.w/2,y+pr.h/2);c.scale(pr.w/2,pr.h/2);c.beginPath();c.ellipse(0,0,.96,.96,0,0,TAU);c.fillStyle=pr.gauntlet==='disc'?'#c88c53':pr.color;c.fill();c.strokeStyle='#fff0c7';c.lineWidth=.1;c.stroke();
  if(pr.gauntlet==='disc'){
   c.beginPath();c.ellipse(0,0,.77,.77,0,0,TAU);c.fillStyle=pr.h===30?'#fff0bd':'#f4b672';c.fill();c.save();c.rotate(clock*.14);
   for(let k=0;k<4;k++){c.beginPath();c.ellipse(Math.cos(k*TAU/4)*.43,Math.sin(k*TAU/4)*.43,.16,.16,0,0,TAU);c.fillStyle='#b85c58';c.fill();c.beginPath();c.ellipse(Math.cos(k*TAU/4+.6)*.57,Math.sin(k*TAU/4+.6)*.57,.09,.13,.4,0,TAU);c.fillStyle='#779864';c.fill();}c.restore();
  }
 }
 c.restore();return true;
}

// Compact, readable shot anatomy stays within its physical projectile box.
function drawGuardianNote(c,pr,x,y,t){
 c.translate(x+pr.w/2,y+pr.h/2);c.scale(pr.w/2,pr.h/2);c.lineWidth=.16;c.lineJoin='round';c.lineCap='round';
 const hero=pr.gauntletHero;c.fillStyle=pr.color;c.strokeStyle='#fff0d0';
 if(hero==='kilo'){
  c.beginPath();c.ellipse(-.25,.45,.43,.29,-.25,0,TAU);c.fill();c.stroke();c.beginPath();c.moveTo(.1,.44);c.lineTo(.1,-.8);c.quadraticCurveTo(.8,-.65,.6,-.16);c.stroke();
 }else if(hero==='cat'){
  c.rotate(Math.sin(t*.05)*.2);c.beginPath();c.moveTo(.62,-.65);c.bezierCurveTo(-.95,-1.1,-1.1,1,.65,.72);c.bezierCurveTo(-.1,.55,-.15,-.42,.62,-.65);c.fill();c.stroke();
 }else if(hero==='dragon'){
  c.rotate(Math.atan2(pr.vy,pr.vx)+Math.PI/2);c.beginPath();c.moveTo(0,-.98);c.bezierCurveTo(.13,-.2,.9,-.1,.65,.6);c.bezierCurveTo(.35,1,-.65,1,-.67,.4);c.quadraticCurveTo(-.4,.05,0,-.98);c.fill();c.stroke();c.fillStyle='#fff0cb';c.beginPath();c.ellipse(0,.45,.22,.37,0,0,TAU);c.fill();
 }else if(hero==='stitcho'){
  c.rotate(t*.045);c.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6,r=i%2?.7:.93;i?c.lineTo(Math.cos(a)*r,Math.sin(a)*r):c.moveTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();c.stroke();c.strokeStyle='#6c75c9';c.lineWidth=.24;c.beginPath();c.moveTo(-.48,-.2);c.lineTo(.15,-.2);c.lineTo(-.1,.45);c.lineTo(.55,.12);c.stroke();
 }else if(hero==='cuerno'){
  c.rotate(t*.035);const colors=['#edaccb','#a8d9b8','#f8df9c','#bac9ed'];for(let i=0;i<4;i++){c.fillStyle=colors[i];c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(i*TAU/4)*.94,Math.sin(i*TAU/4)*.94);c.lineTo(Math.cos((i+1)*TAU/4)*.94,Math.sin((i+1)*TAU/4)*.94);c.closePath();c.fill();}c.beginPath();c.moveTo(0,-.94);c.lineTo(.94,0);c.lineTo(0,.94);c.lineTo(-.94,0);c.closePath();c.stroke();
 }else if(hero==='pizza'){
  c.rotate(Math.atan2(pr.vy,pr.vx)+Math.PI/2);
  c.fillStyle='#d28452';c.beginPath();c.moveTo(0,-.87);c.quadraticCurveTo(.86,-.13,.77,.24);
  c.quadraticCurveTo(.45,.94,-.35,.86);c.quadraticCurveTo(-.88,.5,-.74,.01);
  c.quadraticCurveTo(-.34,-.24,0,-.87);c.fill();c.stroke();
  c.fillStyle='#ffe2a1';c.beginPath();c.ellipse(0,.27,.39,.33,0,0,TAU);c.fill();
 }else if(hero==='yomi'){
  c.rotate(Math.sin(t*.06)*.12);c.beginPath();c.moveTo(-.85,-.65);c.quadraticCurveTo(-.25,-.95,0,-.55);c.quadraticCurveTo(.3,-.95,.85,-.65);c.lineTo(.85,.7);c.quadraticCurveTo(.25,.4,0,.8);c.quadraticCurveTo(-.3,.4,-.85,.7);c.closePath();c.fill();c.stroke();c.strokeStyle='#fff6d3';c.beginPath();c.moveTo(0,-.55);c.lineTo(0,.75);c.moveTo(-.65,-.25);c.lineTo(-.2,-.2);c.moveTo(.2,-.2);c.lineTo(.65,-.25);c.moveTo(-.65,.2);c.lineTo(-.2,.25);c.moveTo(.2,.25);c.lineTo(.65,.2);c.stroke();
 }else{
  c.beginPath();c.moveTo(.15,-.95);c.lineTo(-.6,.12);c.lineTo(-.02,.08);c.lineTo(-.25,.95);c.lineTo(.68,-.22);c.lineTo(.13,-.17);c.closePath();c.fill();c.stroke();
 }
}
