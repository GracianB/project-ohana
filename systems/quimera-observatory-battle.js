// V638 REBORN · independent four-phase combat laboratory.
// Production boss/pressure/prism systems, simplified training avatar and pulse.
// No campaign saves, networking, rewards, global unlocks or live hero mutation.
import {createFusionBoss,updateFusionBoss,fusionPhaseFor,FUSION_ATTACKS,FUSION_PHASE_ATTACKS,FUSION_SPECIALS} from './fusion-boss.js';
import {createWorld1BossDirector,world1BossFilterDamage,updateWorld1BossDirector} from './world1-boss.js';
import {updateQuimeraArena,interactQuimeraArena,QUIMERA_ANCHORS} from './quimera-arena.js';
import {WORLD1_ARENA as A,WORLD1_FLOOR as F} from './world1-rooms.js';

export const BATTLE_LIMIT=18000;
export const BATTLE_RULES=Object.freeze({
 apprentice:Object.freeze({name:'Aprendiz',health:340,pulse:110}),
 normal:Object.freeze({name:'Explorador',health:220,pulse:92}),
 eclipse:Object.freeze({name:'Eclipse',health:140,pulse:76})
});
export const BATTLE_PULSE=Object.freeze({range:420,height:184,cooldown:24});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const px=p=>p.x+p.w/2;
const py=p=>p.y+p.h/2;
const bits={left:1,right:2,jump:4,attack:8,interact:16,drop:32};
const maskOf=input=>Object.entries(bits).reduce((n,[k,v])=>n|(input[k]?v:0),0);
const inputOf=mask=>Object.fromEntries(Object.entries(bits).map(([k,v])=>[k,!!(mask&v)]));
function record(run,kind,label,extra={}){
 run.events.push({tick:run.ticks,phase:run.game.boss.phase,kind,label,...extra});
}
export function createBattleLab({difficulty='normal',seed=638,reduceMotion=false}={}){
 if(!Object.hasOwn(BATTLE_RULES,difficulty)||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new RangeError('Invalid battle lab settings');
 const rules=BATTLE_RULES[difficulty],boss=createFusionBoss(seed);
 const player={x:boss.x-420,y:F-48,w:32,h:48,vx:0,vy:0,grounded:true,facing:1,health:rules.health,maxHealth:rules.health,invuln:0,dead:false};
 const game={roomId:'w1-final',boss,player,enemies:[],platforms:[],secrets:Object.create(null),reduceMotion:!!reduceMotion,world1Boss:createWorld1BossDirector(boss)};
 const run={game,difficulty,seed,ticks:0,outcome:null,inputs:[],events:[],phaseStats:[null,...[1,2,3,4].map(phase=>({phase,ticks:0,hits:0,damageTaken:0,damageDealt:0,attacks:0}))],attackCooldown:0,jumpHeld:false,interactHeld:false,dropHeld:false,dropTicks:0,swings:0,landed:0,blocked:0,echoes:0,stars:0,prisms:0,pulse:null};
 // Keep the entire production attack/phase progression. Skip only the
 // introductory noninteractive cinematic in this explicitly labeled lab.
 boss._fusion.mode='rest';boss._fusion.rest=40;boss._fusion.restMax=40;boss.vulnerable=true;
 updateQuimeraArena(game);
 record(run,'phase','Fase 1');
 return run;
}
export function battlePulseZone(p){
 const x=px(p),y=py(p);
 // One front-facing pulse has a visible rectangle, identical to its hit test.
 return {x:p.facing<0?x-BATTLE_PULSE.range:x,y:y-BATTLE_PULSE.height/2,w:BATTLE_PULSE.range,h:BATTLE_PULSE.height};
}
function move(run,input){
 const g=run.game,p=g.player,priorBottom=p.y+p.h;
 const d=Number(!!input.right)-Number(!!input.left);
 if(d)p.facing=d;
 p.vx=d*7;p.x=clamp(p.x+p.vx,A.left+8,A.right-p.w-8);
 if(input.drop&&!run.dropHeld&&p.grounded&&p.y+p.h<F-1){p.grounded=false;run.dropTicks=16;p.y+=2;p.vy=2;}
 if(input.jump&&!run.jumpHeld&&p.grounded){p.vy=-12.8;p.grounded=false;}
 run.jumpHeld=!!input.jump;run.dropHeld=!!input.drop;
 if(run.dropTicks>0)run.dropTicks--;
 if(p.grounded&&p.y+p.h<F-1&&!g.platforms.some(v=>Math.abs(p.y+p.h-v.y)<1&&p.x+p.w>v.x&&p.x<v.x+v.w))p.grounded=false;
 if(!p.grounded){
  p.vy+=.42;p.y+=p.vy;
  const landing=!run.dropTicks&&p.vy>=0?g.platforms.filter(v=>v.oneWay&&priorBottom<=v.y+.01&&p.y+p.h>=v.y&&p.x+p.w>v.x&&p.x<v.x+v.w).sort((a,b)=>a.y-b.y)[0]:null;
  if(landing){p.y=landing.y-p.h;p.vy=0;p.grounded=true;}
  if(p.y+p.h>=F){p.y=F-p.h;p.vy=0;p.grounded=true;}
 }
}
function strike(run){
 const g=run.game,p=g.player,e=g.boss,b=e._fusion,stats=run.phaseStats[e.phase];
 const zone=battlePulseZone(p);
 run.attackCooldown=BATTLE_PULSE.cooldown;run.swings++;stats.attacks++;
 run.pulse={...zone,life:8,hit:false,blocked:false};
 const candidates=[e,...(b.pressure?.minions||[])].filter(target=>target.hp>0&&overlap(zone,target)).sort((a,b)=>Math.abs(px(a)-px(p))-Math.abs(px(b)-px(p)));
 const target=candidates[0];if(!target)return;
 if(target===e&&(b.mode!=='rest'||!e.vulnerable||e.invuln>0||fusionPhaseFor(e.hp,e.max)!==e.phase)||target!==e&&target.mode==='spawn'){
  run.blocked++;run.pulse.blocked=true;return;
 }
 const dealt=Math.min(target.hp,target===e?BATTLE_RULES[run.difficulty].pulse:36);
 target.hp-=dealt;target.flash=8;run.landed++;run.pulse.hit=true;
 if(target===e){stats.damageDealt+=dealt;record(run,'strike','Núcleo alcanzado',{damage:dealt,hp:e.hp});}
 else if(target.hp<=0){run.echoes++;record(run,'echo','Eco liberado',{id:target.id});}
}
export function advanceBattleLab(run,input={}){
 if(run.outcome)return run;
 const g=run.game,p=g.player,e=g.boss,b=e._fusion;
 run.inputs.push(maskOf(input));run.ticks++;
 const previousPhase=e.phase,previousMode=b.mode,previousStars=g._quimeraStarPocket?.taken?.size||0;
 if(p.invuln>0)p.invuln--;if(e.invuln>0)e.invuln--;if(run.attackCooldown>0)run.attackCooldown--;if(run.pulse&&--run.pulse.life<=0)run.pulse=null;
 move(run,input);
 updateQuimeraArena(g);
 if(input.interact&&!run.interactHeld){
  const anchor=QUIMERA_ANCHORS.find(q=>Math.abs(px(p)-q.x)<84&&Math.abs(p.y+p.h-F)<90);
  const ready=anchor&&!(g.quimeraArena.cooldowns[anchor.id]>0);
  if(interactQuimeraArena(g)&&ready&&g.quimeraArena.cooldowns[anchor.id]===600){run.prisms++;record(run,'prism',anchor.label);}
 }
 run.interactHeld=!!input.interact;
 const hurt=(amount,source)=>{
  if(p.dead||p.invuln>0)return;
  const accepted=world1BossFilterDamage(g,amount);if(!accepted)return;
  const actual=Math.min(p.health,accepted);
  p.health-=actual;p.invuln=42;
  const s=run.phaseStats[e.phase];s.hits++;s.damageTaken+=actual;
  record(run,'impact',source||'Quimera',{damage:actual,hp:p.health,x:Math.round(px(p)),y:Math.round(py(p))});
  if(p.health<=0)p.dead=true;
 };
 updateFusionBoss(e,g,{hurtPlayer:hurt});
 updateWorld1BossDirector(g);
 if(e.phase!==previousPhase)record(run,'phase','Fase '+e.phase);
 if(b.mode!==previousMode)record(run,'stage',b.mode==='warn'?FUSION_ATTACKS[b.attack]?.name||'Aviso':b.mode==='special'?b.special?.name||'Especial':b.mode);
 run.phaseStats[e.phase].ticks++;
 const stars=g._quimeraStarPocket?.taken?.size||0;
 if(stars>previousStars){run.stars+=stars-previousStars;record(run,'star','Estrella aliada',{count:stars-previousStars});}
 // The production pressure engine retains its dead minion until star drop;
 // remove only the redundant arena registry, not the pressure state.
 g.enemies=g.enemies.filter(x=>x.hp>0);
 if(!p.dead&&input.attack&&!run.attackCooldown)strike(run);
 if(p.dead)run.outcome='defeat';
 else if(e.hp<=0){run.outcome='victory';b.shots=[];b.fx=[];if(b.pressure){b.pressure.minions=[];b.pressure.stars=[];}g.enemies=[];}
 else if(run.ticks>=BATTLE_LIMIT)run.outcome='timeout';
 if(run.outcome)record(run,'result',run.outcome);
 return run;
}
export function battleSnapshot(run){
 const g=run.game,p=g.player,e=g.boss,b=e._fusion;
 return {difficulty:run.difficulty,seed:run.seed,ticks:run.ticks,outcome:run.outcome,phase:e.phase,bossHP:e.hp,bossMax:e.max,health:p.health,maxHealth:p.maxHealth,mode:b.mode,attack:b.attack,special:b.special?.id||null,swings:run.swings,landed:run.landed,blocked:run.blocked,echoes:run.echoes,stars:run.stars,prisms:run.prisms,hits:run.phaseStats.slice(1).reduce((n,v)=>n+v.hits,0),damageTaken:run.phaseStats.slice(1).reduce((n,v)=>n+v.damageTaken,0),accuracy:run.swings?Math.round(run.landed/run.swings*100):0,phases:run.phaseStats.slice(1).map(s=>({...s}))};
}
export function battleTape(run){
 if(!run.outcome)return null;
 return Object.freeze({v:1,difficulty:run.difficulty,seed:run.seed,masks:Object.freeze([...run.inputs])});
}
export function openBattleTape(tape,{reduceMotion=false}={}){
 if(tape?.v!==1||!Array.isArray(tape.masks)||!tape.masks.length||tape.masks.length>BATTLE_LIMIT||Array.from(tape.masks).some(v=>!Number.isInteger(v)||v<0||v>63))throw new RangeError('Invalid battle tape');
 return createBattleLab({difficulty:tape.difficulty,seed:tape.seed,reduceMotion});
}
export function advanceBattleTape(run,tape){
 if(run.outcome)return run;
 if(run.seed!==tape.seed||run.difficulty!==tape.difficulty||run.ticks>=tape.masks.length)throw new RangeError('Battle tape mismatch');
 advanceBattleLab(run,inputOf(tape.masks[run.ticks]));
 if(!!run.outcome!==(run.ticks===tape.masks.length))throw new RangeError('Battle tape length mismatch');
 return run;
}
// Read-only review reconstructs exclusively from a private copy of input
// masks. Callers can ask for earlier/later ticks in bounded slices, then
// explicitly fork the reconstructed state into a new training attempt.
export function createBattleReview(tape,options={}){
 let cursor=openBattleTape(tape,options),target=0,consumed=false;
 const safe=Object.freeze({v:1,difficulty:tape.difficulty,seed:tape.seed,masks:Object.freeze([...tape.masks])});
 function requireOpen(){if(consumed)throw new Error('Review has been forked');}
 return {
  request(tick){requireOpen();if(!Number.isInteger(tick)||tick<0||tick>safe.masks.length)throw new RangeError('Battle review tick out of range');target=tick;if(target<cursor.ticks)cursor=openBattleTape(safe,options);return target;},
  step(budget=180){requireOpen();if(!Number.isInteger(budget)||budget<1||budget>600)throw new RangeError('Invalid review budget');
   for(let i=0;i<budget&&cursor.ticks<target;i++)advanceBattleTape(cursor,safe);
   return {ready:cursor.ticks===target,tick:cursor.ticks,target,snapshot:battleSnapshot(cursor),scene:cursor};
  },
  fork(){requireOpen();if(cursor.ticks!==target||cursor.outcome||target>=safe.masks.length)throw new Error('Select an unfinished review frame');consumed=true;return cursor;}
 };
}
// Evidence-driven study plan: only accepted, recorded damage events can
// recommend an exact authored pattern. Reinforcement damage is not relabeled.
export function battleRecommendations(run){
 const groups=new Map();
 for(const event of run.events){
  if(event.kind!=='impact'||!(event.damage>0)||!Number.isInteger(event.phase))continue;
  const phase=event.phase,ordinary=Object.entries(FUSION_ATTACKS).find(([id,a])=>a.name===event.label&&FUSION_PHASE_ATTACKS[phase]?.includes(id));
  const special=FUSION_SPECIALS[phase];
  const scenario=ordinary?phase+'-'+ordinary[0]:special?.name===event.label?'special-'+phase:null;
  const key=scenario||'arena:'+phase+':'+event.label;
  const old=groups.get(key)||{scenario,phase,label:event.label,damage:0,hits:0,seed:run.seed,firstTick:event.tick};
  old.damage+=event.damage;old.hits++;old.firstTick=Math.min(old.firstTick,event.tick);groups.set(key,old);
 }
 return [...groups.values()].sort((a,b)=>b.damage-a.damage||b.hits-a.hits||a.firstTick-b.firstTick).map(v=>Object.freeze({...v}));
}
export function battleAdvice(run){
 const s=battleSnapshot(run),notes=[];
 if(s.blocked>0)notes.push('Has atacado '+s.blocked+' veces contra una protección. Espera al núcleo abierto.');
 if(s.swings&&s.accuracy<50)notes.push('Menos de la mitad de tus pulsos conectaron. Acércate y mira hacia el objetivo.');
 const hardest=s.phases.filter(p=>p.ticks>0).sort((a,b)=>b.damageTaken-a.damageTaken)[0];
 if(hardest?.damageTaken>0)notes.push('La fase '+hardest.phase+' concentró '+Math.round(hardest.damageTaken)+' puntos de daño recibido.');
 if(!s.stars)notes.push('Busca las estrellas aliadas que dejan los ecos y los cambios de fase.');
 if(s.prisms===0)notes.push('Los tres prismas de la arena ofrecen escudo, dispersión e impulso vertical.');
 if(!notes.length)notes.push('Buena lectura de las ventanas. Revisa tus tiempos de ataque y prueba otra dificultad.');
 return notes;
}
