import {recordRaceFinish} from './nacar-race.js';
import {applyChapterXpFloor,XP_NEED} from './xp.js';
const near=(p,x,y,r=88)=>Math.hypot(p.x+p.w/2-x,p.y+p.h/2-y)<r;
export const NACAR_BOSS_ID='w1-nacar-anemone-v1';
export const pearlOpen=(tick,s)=>((tick+(s.phase||0))%180)<100;
// One authority for the actual damage window and its visual cue.
export function nacarCoreOpen(enemy){return enemy?._nacarBoss?.phase==='rest'&&enemy.damageTakenScale>0&&enemy.damageWindowRemaining>0;}
export const nacarChapter=g=>!!g?.roomDef?.nacarChapter;
const saved=g=>g.secrets?.['w1-nacar']||[];
function remember(g,id){g.secrets||={};const a=g.secrets['w1-nacar']||=[];if(!a.includes(id))a.push(id);g.save?.();}
export function enterNacarChapter(g){if(!nacarChapter(g))return;g._nacarCurrents=Object.fromEntries(g.roomDef.tides.map(v=>[v.id,v.up!==saved(g).includes('w1-nacar-valve-'+v.id)]));g.world1.sealed=saved(g).includes('w1-nacar-home');applyChapterXpFloor(g,XP_NEED[Math.min(4,g.world1.stations.filter(s=>s.done).length)]);}
export const nacarDiscovered=(g,id)=>saved(g).includes('w1-nacar-discovery-'+id);

export function nacarDiscoveryAvailable(g,discovery){
 return !discovery.requires || nacarDiscovered(g,discovery.requires);
}

function discoveryPrompt(g,discovery){
 if(!nacarDiscoveryAvailable(g,discovery))return 'Sigue el eco de la tripulación';
 if(discovery.kind==='refuge'){
  if(nacarDiscovered(g,discovery.id))return 'El refugio ya te ha prestado su luz';
  if(g.player.health>=g.player.maxHealth)return 'Refugio · tienes toda la vida';
  return 'E · recuperar vida';
 }
 return 'E · '+(discovery.kind==='shortcut'?'cruzar ': 'escuchar ')+discovery.name;
}

function useDiscovery(g,discovery){
 if(!nacarDiscoveryAvailable(g,discovery))return true;
 const player=g.player;
 if(discovery.kind==='shortcut'){
  if(activeNacarRoute(g)){g.world1.swimRoute=null;g.showOceanDiscovery?.('Ruta cancelada','Las corrientes de transporte no cuentan para los récords de natación.');}
  player.x=discovery.toX-player.w/2;
  player.y=discovery.toY-player.h/2;
  player.vx=0;
  player.vy=0;
  g.resetInput?.();
  return true;
 }
 const key='w1-nacar-discovery-'+discovery.id;
 if(discovery.kind==='refuge'){
  if(nacarDiscovered(g,discovery.id)||player.health>=player.maxHealth)return true;
  player.health=Math.min(player.maxHealth,player.health+Math.ceil(player.maxHealth*.35));
  remember(g,key);
  g.showOceanDiscovery?.(discovery.name,'La espuma recupera parte de tu vida.');
  return true;
 }
 if(!nacarDiscovered(g,discovery.id))remember(g,key);
 g.showOceanDiscovery?.(discovery.name,discovery.line);
 return true;
}

export const nacarRouteAvailable=(g,route)=>!route.afterVictory||g.world1?.sealed===true;

export function activeNacarRoute(g){
 const run=g.world1?.swimRoute;
 if(!run||!nacarChapter(g))return null;
 const route=g.roomDef.swimRoutes?.find(r=>r.id===run.id);
 return route?{run,route}:null;
}

function useSwimRoute(g,route){
 const previous=activeNacarRoute(g);
 if(previous?.run.id===route.id){
  g.world1.swimRoute=null;
  return true;
 }
 g.world1.swimRoute={id:route.id,ring:0,started:g.world1.tick,splits:[]};
 g.showOceanDiscovery?.(route.name,'Cruza los aros iluminados en orden. Puedes volver al inicio para abandonar la prueba.');
 return true;
}

function updateSwimRoute(g){
 const active=activeNacarRoute(g);
 if(!active)return;
 const {run,route}=active;
 const elapsed=g.world1.tick-run.started;
 if(!g.player||g.player.dead||g.onlineAdventure||g.onlineVersus||!Number.isInteger(elapsed)||elapsed<0||elapsed>=route.limit||!Number.isInteger(run.ring)||run.ring<0||run.ring>=route.rings.length){
  g.world1.swimRoute=null;
  if(!g.player?.dead)g.showOceanDiscovery?.(route.name,'Se apagaron los aros. Puedes volver a intentarlo desde el inicio.');
  return;
 }
 const [x,y]=route.rings[run.ring];
 if(!near(g.player,x,y,44))return;
 run.splits||=[];
 if(elapsed<=0||elapsed<=(run.splits.at(-1)||0))return;
 run.splits.push(elapsed);
 run.ring++;
 if(run.ring<route.rings.length){
  g.onWorld1Beat?.('station','nacar');
  return;
 }
 g.world1.swimRoute=null;
 const isFast=elapsed<=route.fast;
 const times=g.nacarTimes||={};
 const splits=g.nacarSplits||={};
 const {accepted,best}=recordRaceFinish(times,splits,route,elapsed,run.splits);
 if(!accepted)return;
 const finished='course-'+route.id;
 const record=finished+'-gold';
 if(!nacarDiscovered(g,finished))remember(g,'w1-nacar-discovery-'+finished);
 if(isFast&&!nacarDiscovered(g,record))remember(g,'w1-nacar-discovery-'+record);
 g.save?.();
 const result=isFast?'Marca de oro':'Ruta completada';
 g.showOceanDiscovery?.(route.name,result+' · '+(elapsed/60).toFixed(1)+' s'+(best?' · Récord personal':''));
}

export function nacarInteraction(g){
 if(!nacarChapter(g)||!g.player||g.player.dead)return null;
 const p=g.player;
 if(!g.onlineAdventure&&!g.onlineVersus){
  const route=g.roomDef.swimRoutes?.find(r=>nacarRouteAvailable(g,r)&&near(p,r.x,r.y,62));
  if(route)return{kind:'course',route};
  const discovery=g.roomDef.discoveries?.find(d=>
   (d.kind!=='shortcut'||nacarDiscoveryAvailable(g,d))&&near(p,d.x,d.y,72));
  if(discovery)return{kind:'discovery',discovery};
  if(g.roomDef.oceanExits?.some(exit=>near(p,exit.x,exit.y,112)))return{kind:'return'};
 }
 for(const valve of g.roomDef.tides)if(near(p,valve.x,valve.y))return{kind:'valve',valve};
 const pearl=g.world1?.stations.find(s=>!s.done&&near(p,s.x,s.y));
 return pearl?{kind:'pearl',pearl}:null;
}

export function nacarPrompt(g){
 const interaction=nacarInteraction(g);
 if(!interaction)return null;
 if(interaction.kind==='course'){
  const {route}=interaction;
  return activeNacarRoute(g)?.run.id===route.id?'E · parar la prueba':'E · nadar '+route.name;
 }
 if(interaction.kind==='discovery')return discoveryPrompt(g,interaction.discovery);
 if(interaction.kind==='return')return 'E · volver al jardín de Michi';
 if(interaction.kind==='valve')return 'E · invertir la corriente';
 return pearlOpen(g.world1.tick,interaction.pearl)
  ?'E · escuchar '+interaction.pearl.name
  :'Espera a que la perla se abra';
}

export function interactNacar(g){
 const interaction=nacarInteraction(g);
 if(!interaction)return false;
 if(interaction.kind==='course')return useSwimRoute(g,interaction.route);
 if(interaction.kind==='discovery')return useDiscovery(g,interaction.discovery);
 if(interaction.kind==='return')return g.loadRoom?.('w1-cat','ocean-return')===true;
 if(interaction.kind==='valve'){
  const id=interaction.valve.id;
  g._nacarCurrents[id]=!g._nacarCurrents[id];
  const key='w1-nacar-valve-'+id;
  g.secrets||={};
  const discoveries=g.secrets['w1-nacar']||=[];
  const index=discoveries.indexOf(key);
  if(index>=0)discoveries.splice(index,1);
  else discoveries.push(key);
  g.save?.();
  return true;
 }
 const station=interaction.pearl;
 if(!pearlOpen(g.world1.tick,station))return true;
 station.done=true;
 g.world1Stations||={};
 g.world1Stations['w1-nacar']=g.world1.stations.filter(s=>s.done).map(s=>s.id);
 if(!station._scored){
  g.score=(g.score||0)+150;
  station._scored=true;
 }
 applyChapterXpFloor(g,XP_NEED[Math.min(4,g.world1Stations['w1-nacar'].length)]);
 g.onWorld1Beat?.('station','nacar');
 g.save?.();
 return true;
}
export function nacarObjective(g){if(!nacarChapter(g))return null;const active=activeNacarRoute(g);if(active){const [x,y]=active.route.rings[active.run.ring];return{x,y,label:active.route.name,action:'Cruza el aro '+(active.run.ring+1)+' de '+active.route.rings.length};}const s=g.world1?.stations.find(s=>!s.done);if(s)return{x:s.x,y:s.y,label:s.name,action:'Nada hasta la perla y pulsa E / Usar cuando brille'};if(!g.world1.sealed)return{x:9550,y:1440,label:'Anémona del silencio',action:'Busca el pasillo iluminado y ataca mientras el núcleo esté abierto'};return{x:10800,y:1775,label:'Volver con Michi',action:'La marea está a salvo. Pulsa E / Usar en la corriente del este'};}
function dissipateAnemoneVolley(g){
 for(const projectile of g.projectiles||[]){
  if(!projectile.anemone)continue;
  projectile.life=0;
  projectile.dmg=0;
 }
}

export function updateNacarChapter(g){
 if(!nacarChapter(g))return false;
 const w=g.world1;
 updateSwimRoute(g);
 for(const valve of g.roomDef.tides){
  const a=valve.area,up=g._nacarCurrents?.[valve.id];
  for(const shot of g.projectiles||[]){
   if(shot.owner!=='enemy'||shot.anemone)continue;
   if(shot.x>a.x&&shot.x<a.x+a.w&&shot.y>a.y&&shot.y<a.y+a.h)shot.vy=up?-4:4;
  }
 }
 if(!w.sealed&&w.stations.every(s=>s.done)&&g.clearedEncounters?.['w1-nacar']?.includes(NACAR_BOSS_ID)){
  w.sealed=true;
  dissipateAnemoneVolley(g);
  remember(g,'w1-nacar-home');
  g.playWorld1Cine?.('nacarVictory','nacar');
 }
 return true;
}
// Profiles are local to the ocean. Main campaign movement and other heroes use their normal physics.
export const NACAR_SWIM_PROFILES=Object.freeze([
 {up:5.2,down:5.0,steer:.43,tide:1.0},    // Gota: easy to place in a ring.
 {up:6.4,down:5.3,steer:.29,tide:1.1},    // Nácar: strong upward pulse.
 {up:5.8,down:6.3,steer:.48,tide:.52},    // Brújula: holds course across currents.
 {up:7.0,down:5.8,steer:.26,tide:1.28},   // Aurora: rides the current for speed.
 {up:6.3,down:7.1,steer:.31,tide:.74},    // Abisal: dives fastest.
].map(Object.freeze));

export function swimNacar(g,p,up,down){
 if(!nacarChapter(g)||p.dead)return;
 const form=Math.min(4,Math.max(0,p.evo|0));
 const profile=NACAR_SWIM_PROFILES[form];
 const stroke=up===down?0:up?-1:1;
 const target=stroke<0?-profile.up:stroke>0?profile.down:0;
 let current=0;
 p.vy=((Number.isFinite(p.vy)?p.vy:0)*(1-profile.steer))+target*profile.steer;
 for(const {id,area} of g.roomDef.tides){
  if(p.x+p.w>area.x&&p.x<area.x+area.w&&p.y+p.h>area.y&&p.y<area.y+area.h){
   const push=(g._nacarCurrents?.[id]?-1:1)*profile.tide;
   p.vy+=push;
   current+=push;
  }
 }
 p._nacarStroke=stroke;
 p._nacarCurrent=current;
 p.vy=Math.max(-9,Math.min(9,p.vy));
 if(Math.abs(p.vy)<.045)p.vy=0;
 p.buffer=0;
 p.jumps=0;
 p.coyote=0;
 if(p.y<100){p.y=100;p.vy=Math.max(0,p.vy);}
}
export function createNacarBoss(makeFoe,rng){const e=makeFoe(9500,1430,'medusa','w1-nacar',998,{rng});Object.assign(e,{x:9500,y:1430,w:130,h:135,hp:520,max:520,miniBoss:true,_encounterSaveId:NACAR_BOSS_ID,_nacarBoss:{phase:'rest',clock:90,attack:0,tier:1,active:false},damageTakenScale:0});return e;}
const bossSweepDirection=enemy=>enemy._nacarBoss.tx<enemy.x?1:-1;
export const NACAR_ATTACK_NAMES=Object.freeze(['Abanico de esporas','Lluvia de pólipos','Corona de aguijones','Marea cruzada','Doble presión']);

export function nacarBossPattern(enemy){
 const {attack,tier,tx,ty}=enemy._nacarBoss;
 const x=enemy.x+enemy.w/2,y=enemy.y+enemy.h/2;
 if(attack===4)return [];
 if(attack===3){
  const direction=bossSweepDirection(enemy);
  const source=direction>0?8840:10480;
  const gap=Math.max(1,Math.min(5,Math.round((ty-1090)/105)));
  return Array.from({length:8},(_,i)=>i).filter(i=>i!==gap&&i!==gap+1)
   .map(i=>({x:source,y:1090+i*105,angle:direction>0?0:Math.PI}));
 }
 if(attack===1)return [-1,0,1].map(i=>({x:tx+i*150,y:Math.max(150,ty-360),angle:Math.PI/2}));
 const count=attack===0?5+tier*2:6;
 const aim=Math.atan2(ty-y,tx-x);
 return Array.from({length:count},(_,i)=>({x,y,angle:attack===0?aim+(i-(count-1)/2)*.18:i*Math.PI*2/count}));
}

export const ANEMONE_ARENA=Object.freeze({left:8790,right:10650,top:810,floor:1850});
const PRESSURE_TIME=105;
const PRESSURE_WARNING=132;
const ATTACK_ORDERS=[[0,1,2],[3,1,0,2],[4,3,2,0,1]];
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function anemonePressure(enemy){
 const {attack,ty,phase,clock}=enemy._nacarBoss;
 if(attack!==4||(phase!=='warn'&&phase!=='attack'))return null;
 const second=phase==='attack'&&clock<=99;
 const upper=(ty>1300)!==second;
 const safeY=upper?1140:1530;
 return {safeY,halfHeight:112,warningTime:PRESSURE_WARNING,ticks:phase==='warn'?clock:clock>99?0:Math.max(0,clock-19),
  impact:phase==='attack'&&(clock===PRESSURE_TIME||clock===19),
  flash:phase==='attack'&&(clock>99||clock<=19)};
}

function opening(enemy){
 const b=enemy._nacarBoss;
 b.phase='rest';
 b.clock=[108,100,94][b.tier-1];
 b.openTime=b.clock;
 b.openDamage=[180,152,142][b.tier-1];
 enemy.damageWindowRemaining=b.openDamage;
 enemy.damageTakenScale=1;
}

function emitAnemoneVolley(enemy,g){
 const b=enemy._nacarBoss;
 for(const shot of nacarBossPattern(enemy)){
  if(g.projectiles.length>=120)break;
  g.projectiles.push({
   x:shot.x-8,y:shot.y-8,vx:Math.cos(shot.angle)*5.2,vy:Math.sin(shot.angle)*5.2,
   w:16,h:16,life:b.attack===3?340:150,dmg:12+b.tier*2,owner:'enemy',
   color:'#d7a7d1',anemone:true,
  });
 }
}

function applyAnemonePressure(e,p,hurt){
 const field=anemonePressure(e);
 if(!field?.impact)return;
 const x=p.x+p.w/2,y=p.y+p.h/2;
 const a=ANEMONE_ARENA;
 if(x>a.left&&x<a.right&&y>a.top&&y<a.floor&&Math.abs(y-field.safeY)>field.halfHeight)
  hurt?.(19,'PRESIÓN ABISAL');
}

export function updateNacarBoss(e,g,hurt){
 const b=e._nacarBoss;
 if(!b)return false;
 e.vx=0;e.vy=0;e.stun=0;
 // This native guardian returns before the generic enemy update. Own its
 // hit-immunity clock here, exactly once per real update.
 if(e.invuln>0)e.invuln--;
 if(e.hp<=0)return true;
 const p=g.player,a=ANEMONE_ARENA;
 if(!p||p.dead||!g.world1?.stations.every(s=>s.done)){
  e.damageTakenScale=0;
  return true;
 }
 const x=p.x+p.w/2,y=p.y+p.h/2;
 if(!b.active){
  if(x<a.left||x>a.right||y<a.top||y>a.floor)return true;
  b.active=true;
  b.phase='approach';
  b.clock=34;
 }
 if(x<a.left-480||x>a.right+240){
  b.active=false;
  e.damageTakenScale=0;
  dissipateAnemoneVolley(g);
  return true;
 }
 if(b.phase==='attack'&&b.attack===4)applyAnemonePressure(e,p,hurt);
 if(--b.clock>0){
  if(b.phase==='rest')e.damageTakenScale=e.damageWindowRemaining>0?1:0;
  return true;
 }
 if(b.phase==='rest'||b.phase==='approach'){
  const tier=e.hp<e.max*.3?3:e.hp<e.max*.65?2:1;
  const order=ATTACK_ORDERS[tier-1];
  b.turn=b.tier===tier?(b.turn??-1)+1:0;
  b.tier=tier;
  b.attack=order[b.turn%order.length];
  b.phase='warn';
  b.clock=b.attack===4?PRESSURE_WARNING:65;
  b.tx=clamp(x,a.left+40,a.right-40);
  b.ty=clamp(y,a.top+35,a.floor-35);
  e.damageTakenScale=0;
 }else if(b.phase==='warn'){
  b.phase='attack';
  b.clock=b.attack===4?PRESSURE_TIME:32;
  if(b.attack!==4)emitAnemoneVolley(e,g);
 }else opening(e);
 return true;
}
