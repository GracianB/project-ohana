// V900 · ASTRAL ODYSSEY. Independent expedition over the original four-phase
// battle simulation. No writes to campaign or profile; persistence is injected
// storage holding the ordinary passport, re-verified on load (see below).
import {createBattleLab,advanceBattleLab,battleSnapshot,BATTLE_LIMIT} from './quimera-observatory-battle.js';
import {QUIMERA_ANCHORS} from './quimera-arena.js';
import {WORLD1_FLOOR as F} from './world1-rooms.js';
const goal=(metric,target,label)=>Object.freeze({metric,target,label});
const define=(id,path,name,subtitle,requires,difficulty,seed,goals)=>Object.freeze({id,path,name,subtitle,requires:Object.freeze(requires),difficulty,seed,goals:Object.freeze(goals)});
export const ASTRAL_PATHS=Object.freeze([
 Object.freeze({id:'aurora',name:'Aurora',subtitle:'El corazón del combate',glyph:'✧',color:'#f5c99c'}),
 Object.freeze({id:'tide',name:'Marea',subtitle:'La arquitectura de la arena',glyph:'◇',color:'#9de5d9'}),
 Object.freeze({id:'ember',name:'Ascua',subtitle:'La precisión del pulso',glyph:'✶',color:'#c7b9ff'})
]);
export const ASTRAL_MISSIONS=Object.freeze([
 define('aurora-1','aurora','Primer amanecer','Abre una grieta en la coraza.',[],'apprentice',638,[goal('damage',330,'Daño al núcleo')]),
 define('aurora-2','aurora','Umbral del vacío','Descubre el tercer rostro de Quimera.',['aurora-1'],'apprentice',0,[goal('phase',3,'Fase alcanzada')]),
 define('aurora-3','aurora','Sol de medianoche','Vence las cuatro fases originales.',['aurora-2'],'apprentice',638,[goal('victory',1,'Victoria real')]),
 define('tide-1','tide','La primera luz','Despierta un prisma de la arena.',[],'apprentice',638,[goal('uniquePrisms',1,'Prismas distintos')]),
 define('tide-2','tide','El eco que regresa','Activa un prisma y recoge una estrella aliada.',['tide-1'],'apprentice',638,[goal('uniquePrisms',1,'Prismas distintos'),goal('stars',1,'Estrellas recogidas')]),
 define('tide-3','tide','Triángulo del cielo','Despierta los tres prismas originales sin caer.',['tide-2'],'apprentice',638,[goal('uniquePrisms',3,'Prismas distintos')]),
 define('ember-1','ember','Chispa de obsidiana','Tres pulsos que conectan con sus objetivos.',[],'normal',638,[goal('landed',3,'Pulsos acertados')]),
 define('ember-2','ember','Geometría del fuego','Haz daño al núcleo sin desperdiciar la mayoría de tus pulsos.',['ember-1'],'apprentice',20261208,[goal('damage',660,'Daño al núcleo'),goal('accuracy',60,'Precisión (%)')]),
 define('ember-3','ember','Corona de cenizas','Vence a Quimera con precisión superior al ensayo básico.',['ember-2'],'apprentice',638,[goal('victory',1,'Victoria real'),goal('accuracy',45,'Precisión (%)')]),
 define('zenith','final','Cénit de los tres cielos','Los tres caminos se reúnen. Vence a Quimera con vida de Explorador.',['aurora-3','tide-3','ember-3'],'normal',638,[goal('victory',1,'Victoria real')])
]);
const missions=new Map(ASTRAL_MISSIONS.map(m=>[m.id,m]));
const verifiedPassports=new WeakMap(),verifiedEchoes=new WeakMap();
export const ASTRAL_ECHO_LIMIT=180000;
export const ASTRAL_GUEST_CAPACITY=5;
export const ASTRAL_PASSPORT_LIMIT=600000;
export const ASTRAL_PASSPORT_KEY='ohana-astral-passport-v1';
// Storage is injected: the model never touches localStorage itself. Loading
// must run createAstralPassportVerifier + restoreVerified, exactly like a
// passport file; a stored value is never trusted as-is.
export function saveAstralPassport(expedition,storage){try{storage.setItem(ASTRAL_PASSPORT_KEY,JSON.stringify(expedition.passport()));return true;}catch{return false;}}
export function loadAstralPassport(storage){try{return storage.getItem(ASTRAL_PASSPORT_KEY);}catch{return null;}}
export const astralMission=id=>missions.get(id)||null;
export function astralMetrics(run){
 const s=battleSnapshot(run);
 return {damage:s.bossMax-s.bossHP,phase:s.phase,victory:Number(s.outcome==='victory'),uniquePrisms:new Set(run.events.filter(e=>e.kind==='prism').map(e=>e.label)).size,stars:s.stars,landed:s.landed,accuracy:s.accuracy};
}
export function astralProgress(mission,run){
 const metrics=astralMetrics(run);
 return mission.goals.map(g=>Object.freeze({...g,value:metrics[g.metric],done:metrics[g.metric]>=g.target}));
}
export function astralSatisfied(mission,run){
 return !!mission&&run.difficulty===mission.difficulty&&run.seed===mission.seed&&run.game.player.health>0&&astralProgress(mission,run).every(g=>g.done);
}
export function createAstralExpedition(){
 const best=new Map(),receipts=new Map(),attempts=new Map(),tapes=new Map(),guests=new Map();let active=null,nextGuestKey=1;
 const available=id=>{const m=missions.get(id);return !!m&&m.requires.every(key=>receipts.has(key));};
 return {
  available,
  best(id){return best.get(id)||null;},
  guest(id){const pool=guests.get(id);return pool?.entries.find(e=>e.key===pool.selected)||null;},
  guestList(id){return Object.freeze([...(guests.get(id)?.entries||[])].sort((a,b)=>a.ticks-b.ticks||a.key-b.key));},
  selectEcho(id,key){
   const pool=guests.get(id);
   if(active||!pool||!pool.entries.some(e=>e.key===key))return false;
   pool.selected=key;return true;
  },
  exportEcho(id){
   const masks=best.get(id);if(!masks)return null;
   return Object.freeze({v:1,engine:'astral-v900-1',kind:'shared-echo',id,masks});
  },
  importEcho(token){
   if(active)throw Error('Termina el intento activo antes de importar.');
   const echo=verifiedEchoes.get(token);if(!echo)throw Error('Eco no verificado.');
   // A bounded collection, with exact-input deduplication (not a claimed identity).
   const pool=guests.get(echo.id)||{entries:[],selected:null};
   const existing=pool.entries.find(e=>e.ticks===echo.ticks&&e.masks.every((v,i)=>v===echo.masks[i]));
   if(existing){pool.selected=existing.key;return existing;}
   if(pool.entries.length>=ASTRAL_GUEST_CAPACITY)throw Error('Colección llena: retira un eco antes de importar otro.');
   const entry=Object.freeze({...echo,key:nextGuestKey++});
   pool.entries.push(entry);pool.selected=entry.key;guests.set(echo.id,pool);return entry;
  },
  removeEcho(id){
   const pool=guests.get(id);if(active||!pool)return false;
   pool.entries=pool.entries.filter(e=>e.key!==pool.selected);
   if(!pool.entries.length)guests.delete(id);
   else pool.selected=[...pool.entries].sort((a,b)=>a.ticks-b.ticks||a.key-b.key)[0].key;
   return true;
  },
  next(id){
   const pending=ASTRAL_MISSIONS.filter(m=>available(m.id)&&!receipts.has(m.id));
   return pending.find(m=>m.path===missions.get(id)?.path)||pending[0]||null;
  },
  begin(id,options={}){
   if(!available(id))throw Error('Misión todavía cerrada');
   const m=missions.get(id);const run=createBattleLab({difficulty:m.difficulty,seed:m.seed,reduceMotion:!!options.reduceMotion});
   active={id,run};attempts.set(id,(attempts.get(id)||0)+1);return run;
  },
  abandon(){active=null;},
  observe(run){
   if(!active||active.run!==run)return null;
   const m=missions.get(active.id);
   if(!astralSatisfied(m,run)){if(run.outcome)active=null;return null;}
   active=null;
   const s=battleSnapshot(run),old=receipts.get(m.id);
   // Keep the first receipt for the passport and the quickest live run for racing.
   const previous=best.get(m.id),record=!previous||s.ticks<previous.length;
   if(record)best.set(m.id,Object.freeze([...run.inputs]));
   if(old)return Object.freeze({id:m.id,new:false,receipt:old,record});
   const receipt=Object.freeze({id:m.id,origin:'live',ticks:s.ticks,health:s.health,damage:s.bossMax-s.bossHP,hits:s.hits,accuracy:s.accuracy,metrics:Object.freeze(astralMetrics(run))});
   receipts.set(m.id,receipt);tapes.set(m.id,best.get(m.id));return Object.freeze({id:m.id,new:true,receipt,record});
  },
  passport(){return Object.freeze({v:1,engine:'astral-v900-1',missions:Object.freeze(ASTRAL_MISSIONS.filter(m=>tapes.has(m.id)).map(m=>Object.freeze({id:m.id,masks:tapes.get(m.id)})))});},
  restoreVerified(token){
   if(active)throw Error('Termina el intento activo antes de importar.');
   const proof=verifiedPassports.get(token);if(!proof)throw Error('Pasaporte no verificado.');
   let added=0;
   for(const {id,masks,receipt} of proof){
    if(receipts.has(id))continue;
    if(!available(id))throw Error('Dependencia de pasaporte inválida.');
    receipts.set(id,Object.freeze({...receipt,origin:'passport'}));tapes.set(id,masks);added++;
   }
   return added;
  },
  status(id){return Object.freeze({id,available:available(id),completed:receipts.has(id),attempts:attempts.get(id)||0,receipt:receipts.get(id)||null});},
  summary(){return Object.freeze({completed:receipts.size,total:ASTRAL_MISSIONS.length,zenith:receipts.has('zenith'),paths:Object.freeze(ASTRAL_PATHS.map(p=>Object.freeze({id:p.id,completed:ASTRAL_MISSIONS.filter(m=>m.path===p.id&&receipts.has(m.id)).length,total:3}))) });}
 };
}
const center=p=>p.x+p.w/2;
// Actual authored policy, not an optimality claim. It returns only the six
// ordinary input flags. It is also used to verify every contract in CI.
export function astralPilot(mission,run,{precision=true,spacing=230}={}){
 const {player:p,boss:e}=run.game,b=e._fusion,dx=center(e)-center(p),t=b.special?.t;
 if(mission.path==='tide'){
  const awake=new Set(run.events.filter(v=>v.kind==='prism').map(v=>v.label));
  if(mission.id==='tide-2'&&awake.size){
   const star=b.pressure?.stars?.find(s=>!run.game._quimeraStarPocket?.taken?.has(s.id));
   if(star){const d=star.x-center(p);return {left:d<-8,right:d>8,drop:p.grounded&&p.y+p.h<F-1};}
  }
  const q=QUIMERA_ANCHORS.filter(q=>!awake.has(q.label)).sort((a,b)=>Math.abs(a.x-center(p))-Math.abs(b.x-center(p)))[0];
  if(q){const d=q.x-center(p);return {left:d<-25,right:d>25,interact:Math.abs(d)<45&&!run.interactHeld,drop:p.grounded&&p.y+p.h<F-1};}
 }
 const dir=Math.abs(dx)<spacing?0:Math.sign(dx);
 let jump=b.mode==='warn'&&b.clock===12||run.ticks%60===5;
 if(b.special?.id==='erupcion')jump=t===124;
 if(b.special?.id==='rota')jump=t===182||t===272||t===362;
 if(!precision)return {left:dir<0,right:dir>0,jump,attack:true};
 const face=Math.sign(dx)||p.facing;
 const vertical=Math.abs(p.y+p.h/2-(e.y+e.h/2))<(184+e.h)/2-15;
 const canStrike=b.mode==='rest'&&b.rest>1&&e.vulnerable&&e.invuln<=1&&Math.abs(dx)<390&&vertical;
 const move=dir||(canStrike&&p.facing!==face?face:0);
 return {left:move<0,right:move>0,jump,attack:canStrike&&(!move||move===face)};
}
// Sliced guide search, never given the expedition's live run or its receipts.
export function createAstralGuide(id,{reduceMotion=false}={}){
 const mission=missions.get(id);if(!mission)throw RangeError('Unknown astral mission');
 const policies=[{precision:true,spacing:230},{precision:true,spacing:180},{precision:true,spacing:290},{precision:false,spacing:230}];
 let index=0,run=createBattleLab({...mission,reduceMotion}),result=null,cancelled=false;
 return {
  cancel(){cancelled=true;},
  step(budget=240){
   if(!Number.isInteger(budget)||budget<1||budget>600)throw RangeError('Guide budget');
   if(cancelled)return {done:true,cancelled:true};
   if(result)return result;
   for(let i=0;i<budget;i++){
    advanceBattleLab(run,astralPilot(mission,run,policies[index]));
    if(astralSatisfied(mission,run)){
     result=Object.freeze({done:true,found:true,policy:Object.freeze({...policies[index]}),snapshot:battleSnapshot(run),masks:Object.freeze([...run.inputs])});return result;
    }
    if(run.outcome){
     index++;if(index===policies.length){result=Object.freeze({done:true,found:false});return result;}
     run=createBattleLab({...mission,reduceMotion});
    }
   }
   return {done:false,candidate:index+1,total:policies.length,ticks:run.ticks};
  }
 };
}
export function astralInput(mask){
 if(!Number.isInteger(mask)||mask<0||mask>63)throw RangeError('Invalid astral input');
 return {left:!!(mask&1),right:!!(mask&2),jump:!!(mask&4),attack:!!(mask&8),interact:!!(mask&16),drop:!!(mask&32)};
}

// Import is bounded, versioned and all-or-nothing. The only accepted
// restoration token is created after replaying every contract in order.
// This is local integrity checking, not anti-cheat or an authenticated record.
export function createAstralPassportVerifier(json){
 if(typeof json!=='string'||json.length>ASTRAL_PASSPORT_LIMIT)throw RangeError('Pasaporte demasiado grande.');
 const raw=JSON.parse(json);
 if(raw?.v!==1||raw.engine!=='astral-v900-1'||!Array.isArray(raw.missions)||raw.missions.length>ASTRAL_MISSIONS.length)throw Error('Formato de pasaporte incompatible.');
 const list=[],seen=new Set();let order=-1;
 for(const entry of raw.missions){
  const m=missions.get(entry?.id),position=ASTRAL_MISSIONS.indexOf(m);
  if(!m||position<=order||!m.requires.every(id=>seen.has(id))||!Array.isArray(entry.masks)||!entry.masks.length||entry.masks.length>BATTLE_LIMIT||
     Array.from(entry.masks).some(v=>!Number.isInteger(v)||v<0||v>63))throw Error('Misión o entradas de pasaporte inválidas.');
  order=position;seen.add(m.id);list.push({id:m.id,masks:Object.freeze([...entry.masks])});
 }
 const staging=createAstralExpedition(),proof=[];let index=0,run=null,cancelled=false,token=null;
 const total=list.reduce((n,v)=>n+v.masks.length,0);let processed=0;
 return {
  cancel(){cancelled=true;},
  step(budget=360){
   if(!Number.isInteger(budget)||budget<1||budget>600)throw RangeError('Passport budget');
   if(cancelled)return {done:true,cancelled:true};
   if(token)return {done:true,token,processed,total};
   while(budget-->0&&index<list.length){
    const row=list[index];if(!run)run=staging.begin(row.id);
    advanceBattleLab(run,astralInput(row.masks[run.ticks]));processed++;
    const receipt=staging.observe(run);
    if(receipt){
     if(run.ticks!==row.masks.length)throw Error('Entradas posteriores al recibo de '+row.id);
     proof.push(Object.freeze({...row,receipt:receipt.receipt}));index++;run=null;
    }else if(run.outcome||run.ticks>=row.masks.length)throw Error('No se cumple el contrato '+row.id);
   }
   if(index===list.length){token=Object.freeze({count:proof.length});verifiedPassports.set(token,Object.freeze([...proof]));return {done:true,token,processed,total};}
   return {done:false,processed,total};
  }
 };
}

// Advance on simulation ticks only. A ghost owns a separate battle, never an attempt.
export function createAstralGhost(id,masks,reduceMotion=false){
 const mission=astralMission(id);
 if(!mission||!Array.isArray(masks)||!masks.length||masks.length>BATTLE_LIMIT||Array.from(masks).some(v=>!Number.isInteger(v)||v<0||v>63))throw RangeError('Eco inválido');
 const scene=createBattleLab({...mission,reduceMotion});
 return {
  scene,limit:masks.length,
  step(){
   if(scene.ticks<masks.length&&!scene.outcome)advanceBattleLab(scene,astralInput(masks[scene.ticks]));
  }
 };
}

// V902 · Ecos viajeros. Share only ordinary simulation inputs, not identity, campaign,
// claimed statistics or an authority token. Deterministic integrity, not anti-cheat.
export function createAstralEchoVerifier(json){
 if(typeof json!=='string'||json.length>ASTRAL_ECHO_LIMIT)throw RangeError('Eco demasiado grande.');
 const raw=JSON.parse(json),mission=astralMission(raw?.id);
 if(raw?.v!==1||raw.engine!=='astral-v900-1'||raw.kind!=='shared-echo'||!mission||
    !Array.isArray(raw.masks)||!raw.masks.length||raw.masks.length>BATTLE_LIMIT||
    Array.from(raw.masks).some(v=>!Number.isInteger(v)||v<0||v>63))throw Error('Formato de eco incompatible.');
 const masks=Object.freeze([...raw.masks]),run=createBattleLab(mission);
 let cancelled=false,token=null,failure=null;
 return {
  cancel(){cancelled=true;},
  step(budget=360){
   if(!Number.isInteger(budget)||budget<1||budget>600)throw RangeError('Echo budget');
   if(cancelled)return {done:true,cancelled:true};
   if(failure)throw failure;
   if(token)return {done:true,token,processed:masks.length,total:masks.length};
   while(budget-->0&&run.ticks<masks.length){
    advanceBattleLab(run,astralInput(masks[run.ticks]));
    if(astralSatisfied(mission,run)){
     if(run.ticks!==masks.length){failure=Error('Entradas posteriores a la meta.');throw failure;}
     const echo=Object.freeze({id:mission.id,masks,ticks:run.ticks});
     token=Object.freeze({id:mission.id});verifiedEchoes.set(token,echo);
     return {done:true,token,processed:run.ticks,total:masks.length};
    }
    if(run.outcome||run.ticks>=masks.length){failure=Error('El eco no cumple la misión.');throw failure;}
   }
   return {done:false,processed:run.ticks,total:masks.length};
  }
 };
}
