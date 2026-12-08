// V638 REBORN · isolated rehearsal of the production Quimera encounter.
// Never imports saves, campaign progression, rewards, networking or the live game.
// Movement is deliberately a simplified training avatar, not a hero's full kit.
import {createFusionBoss,updateFusionBoss,updateFusionProjectilesOnly,drawFusionBoss,drawFusionAttackTelegraphs,FUSION_ATTACKS,FUSION_PHASE_ATTACKS,FUSION_SPECIALS} from './fusion-boss.js';
import {ATTACK_CARDS,world1BossFilterDamage,createWorld1BossDirector,updateWorld1BossDirector} from './world1-boss.js';
import {WORLD1_ARENA as A,WORLD1_FLOOR as F} from './world1-rooms.js';
import {QUIMERA_CIRCUITS,createCircuit,circuitRound,finishCircuitRound,circuitSummary} from './quimera-observatory-circuits.js';
import {movementSummary,paintMovementReview} from './quimera-observatory-analysis.js';
import {practicePadIntent} from './quimera-observatory-pad.js';
import {createGuideSearch} from './quimera-observatory-guide.js';
import {PRACTICE_VARIANTS,createPracticeRecords} from './quimera-observatory-records.js';

const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const ratios=[0,.95,.6,.35,.1];
const specialTips={eco:'No permanezcas bajo las marcas de los meteoritos.',erupcion:'Salta el barrido bajo; permanece abajo durante el alto.',rota:'Salta los ecos bajos y deja que los altos pasen por encima.'};
export const REHEARSAL_SCENARIOS=Object.freeze([
 ...Object.entries(FUSION_PHASE_ATTACKS).flatMap(([phase,ids])=>ids.map(attack=>Object.freeze({id:phase+'-'+attack,phase:Number(phase),attack,name:FUSION_ATTACKS[attack].name,tip:ATTACK_CARDS[attack]}))),
 ...Object.entries(FUSION_SPECIALS).map(([phase,s])=>Object.freeze({id:'special-'+phase,phase:Number(phase),special:s.id,name:s.name,tip:specialTips[s.id]}))
]);
export const REHEARSAL_LIMIT=900;

export function createRehearsal(id,{seed=638,reduceMotion=false}={}){
 const scenario=REHEARSAL_SCENARIOS.find(s=>s.id===id);
 if(!scenario)throw new RangeError('Unknown Quimera rehearsal: '+id);
 const boss=createFusionBoss(seed);
 const phase=scenario.special?scenario.phase-1:scenario.phase;
 boss.phase=phase;boss.hp=Math.floor(boss.max*ratios[scenario.phase]);
 const b=boss._fusion;
 b.mode='rest';b.rest=1;b.restMax=1;
 if(scenario.attack){b.deck=[scenario.attack];b.deckPhase=phase;}
 const player={x:boss.x-420,y:F-48,w:32,h:48,vx:0,vy:0,grounded:true,health:100,maxHealth:100};
 const game={boss,player,reduceMotion:!!reduceMotion,world1Boss:createWorld1BossDirector(boss)};
 const run={scenario,game,seed:seed>>>0,ticks:0,hits:0,damage:0,sources:{},started:false,finished:false,timedOut:false,jumpHeld:false,inputs:[],timeline:[],path:[]};
 // Start the authentic warning or phase special immediately, before the
 // learner moves. No enemy reinforcements: this is one isolated pattern.
 advanceRehearsal(run,{});
 return run;
}
export function advanceRehearsal(run,input={}){
 if(run.finished)return run;
 const g=run.game,p=g.player,e=g.boss,b=e._fusion;
 const mask=(input.left?1:0)|(input.right?2:0)|(input.jump?4:0);
 run.inputs.push(mask);
 const previousMode=b.mode;
 const direction=Number(!!input.right)-Number(!!input.left);
 p.vx=direction*7;
 if(input.jump&&!run.jumpHeld&&p.grounded){p.vy=-12.8;p.grounded=false;}
 run.jumpHeld=!!input.jump;
 p.x=clamp(p.x+p.vx,A.left+8,A.right-p.w-8);
 if(!p.grounded){p.vy+=.42;p.y+=p.vy;if(p.y+p.h>=F){p.y=F-p.h;p.vy=0;p.grounded=true;}}
 const hurt=(amount,source)=>{
  const accepted=world1BossFilterDamage(g,amount);
  if(!accepted)return;
  run.hits++;run.damage+=accepted;
  const key=String(source||'Quimera');run.sources[key]=(run.sources[key]||0)+1;
  run.timeline.push({tick:run.ticks,kind:'impact',label:key,damage:accepted,x:Math.round(p.x),y:Math.round(p.y)});
 };
 run.ticks++;
 // Once the selected pattern has ended, let real projectiles finish instead
 // of allowing the boss to draw a second attack from its production deck.
 if(run.started&&b.mode==='rest')updateFusionProjectilesOnly(e,g,hurt);
 else updateFusionBoss(e,g,{hurtPlayer:hurt});
 updateWorld1BossDirector(g);
 if(b.mode!==previousMode)run.timeline.push({tick:run.ticks,kind:'stage',label:b.mode});
 run.path.push({tick:run.ticks,x:p.x+p.w/2,y:p.y+p.h,grounded:p.grounded,mode:b.mode});
 if(b.mode!=='rest')run.started=true;
 if(run.started&&b.mode==='rest'&&b.shots.length===0)run.finished=true;
 if(run.ticks>=REHEARSAL_LIMIT&&!run.finished){run.finished=true;run.timedOut=true;}
 return run;
}
export function rehearsalSnapshot(run){
 const b=run.game.boss._fusion;
 return {id:run.scenario.id,phase:run.game.boss.phase,mode:b.mode,attack:b.attack,special:b.special?.id||null,ticks:run.ticks,hits:run.hits,damage:run.damage,finished:run.finished,timedOut:run.timedOut,clean:run.finished&&!run.timedOut&&run.hits===0,shots:b.shots.length};
}
// The only replay payload is the selected pattern, deterministic seed and
// one three-bit input per real simulation tick. No HP, damage, world, rewards
// or other mutable game state can be restored by a tape.
export function rehearsalTape(run){
 if(!run.finished||run.timedOut)return null;
 return Object.freeze({id:run.scenario.id,seed:run.seed,masks:Object.freeze([...run.inputs])});
}
export function openRehearsalTape(tape,{reduceMotion=false}={}){
 if(!tape||!Number.isInteger(tape.seed)||tape.seed<0||tape.seed>0xffffffff||
    !Array.isArray(tape.masks)||tape.masks.length<2||tape.masks.length>REHEARSAL_LIMIT||
    tape.masks[0]!==0||Array.from(tape.masks).some(v=>!Number.isInteger(v)||v<0||v>7))throw new RangeError('Invalid rehearsal tape');
 return createRehearsal(tape.id,{seed:tape.seed,reduceMotion});
}
export function advanceRehearsalTape(run,tape){
 if(run.finished)return run;
 if(run.scenario.id!==tape.id||run.seed!==tape.seed||run.ticks>=tape.masks.length)throw new RangeError('Incomplete rehearsal tape');
 const mask=tape.masks[run.ticks];
 advanceRehearsal(run,{left:!!(mask&1),right:!!(mask&2),jump:!!(mask&4)});
 if(run.finished!== (run.ticks===tape.masks.length))throw new RangeError('Rehearsal replay length mismatch');
 return run;
}
// Seek from actual input ticks. A backwards seek resets only the review model;
// no checkpoint, saved game or live mastery counter is modified.
export function createRehearsalScrubber(tape,options={}){
 let cursor=openRehearsalTape(tape,options);
 const safe=Object.freeze({id:tape.id,seed:tape.seed,masks:Object.freeze([...tape.masks])});
 return {seek(tick){
  if(!Number.isInteger(tick)||tick<1||tick>safe.masks.length)throw new RangeError('Review tick out of range');
  if(tick<cursor.ticks)cursor=openRehearsalTape(safe,options);
  while(cursor.ticks<tick)advanceRehearsalTape(cursor,safe);
  return cursor;
 }};
}
export function paintRehearsal(ctx,run,width,height,{compact=false}={}){
 const {game:g,ticks:t}=run,e=g.boss,p=g.player,b=e._fusion;
 const scale=Math.min(width/(compact?1020:1550),height/620),worldW=width/scale,worldH=height/scale;
 const px=p.x+p.w/2,ex=e.x+e.w/2,center=clamp((px+ex)/2,px-worldW*.32,px+worldW*.32);
 const cam={x:clamp(center-worldW/2,A.left,A.right-worldW),y:F-worldH+50};
 ctx.save();ctx.clearRect(0,0,width,height);
 const sky=ctx.createLinearGradient(0,0,0,height);sky.addColorStop(0,'#101a37');sky.addColorStop(1,'#294c61');ctx.fillStyle=sky;ctx.fillRect(0,0,width,height);
 ctx.scale(scale,scale);
 // World-anchored stars and pillars are deliberately static in reduced motion.
 for(let i=0;i<36;i++){const x=A.left+i*143-cam.x,y=45+(i*137)%330;ctx.fillStyle=i%3?'#a6c8d14d':'#f6d69d';ctx.fillRect(x,y,2,2);}
 const floor=F-cam.y;ctx.fillStyle='#192e46';ctx.fillRect(0,floor,worldW,worldH-floor);
 ctx.fillStyle='#9dc4ce';ctx.fillRect(0,floor,worldW,3);
 for(let x=Math.floor(cam.x/100)*100;x<cam.x+worldW;x+=100){ctx.fillStyle='#395467';ctx.fillRect(x-cam.x,floor+5,1,25);}
 if(b.mode==='warn')drawFusionAttackTelegraphs(ctx,e,cam,t,g.reduceMotion);
 drawFusionBoss(ctx,e,cam,t,g.reduceMotion);
 const x=p.x+p.w/2-cam.x,y=p.y+p.h/2-cam.y;
 ctx.fillStyle='#85dfcc';ctx.strokeStyle='#e7fff3';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(x-p.w/2,y-p.h/2,p.w,p.h,8);ctx.fill();ctx.stroke();
 ctx.fillStyle='#20384c';ctx.fillRect(x-8,y-6,5,7);ctx.fillRect(x+3,y-6,5,7);
 ctx.fillStyle='#fff3c4';ctx.beginPath();ctx.arc(x,y-33,5,0,Math.PI*2);ctx.fill();
 ctx.restore();
 if(ex<cam.x||ex>cam.x+worldW){ctx.save();ctx.fillStyle='#fff0c8';ctx.font='bold 14px sans-serif';ctx.textAlign=ex<cam.x?'left':'right';ctx.fillText(ex<cam.x?'← Quimera':'Quimera →',ex<cam.x?12:width-12,22);ctx.restore();}
}

export function mountQuimeraObservatory(root,dialog,{scenario:initialScenario,seed:initialSeed,fromBattle=false}={}){
 const doc=root.ownerDocument,win=doc.defaultView;
 root.innerHTML=`
 ${fromBattle?'<p class="observatory-lesson">✦ Práctica recomendada por tu batalla. Cierra el observatorio para volver al informe original.</p>':''}
 <p class="observatory-intro">Aprende las señales de la Quimera sin arriesgar tu partida. Practicas con un avatar sencillo; los ataques, avisos y colisiones son los del jefe real. No se conceden recompensas ni desbloqueos.</p>
 <label for="observatory-mode">Modalidad de entrenamiento</label>
 <select id="observatory-mode"><option value="free">Ensayo libre · elige un ataque</option></select>
 <section id="observatory-circuit" hidden aria-label="Circuito de entrenamiento">
  <p id="observatory-circuit-label"></p>
  <progress id="observatory-circuit-progress" value="0" max="1" aria-label="Progreso del circuito"></progress>
  <p id="observatory-circuit-score"></p>
  <ol id="observatory-circuit-rounds"></ol>
  <button type="button" id="observatory-exit">Salir del circuito</button>
 </section>
 <label for="observatory-variant">Variante de ensayo libre</label>
 <select id="observatory-variant"></select>
 <p class="observatory-help">Las semillas cambian los patrones que usan azar; otros ataques son idénticos entre variantes. El circuito emplea sus propias semillas.</p>
 <label for="observatory-scenario">Simulación · posibles detalles de la batalla final</label>
 <select id="observatory-scenario"></select>
 <p id="observatory-tip"></p>
 <div class="observatory-stats"><span id="observatory-progress">0 de 29 practicados</span><span id="observatory-score">0 impactos · 0,0 s</span></div>
 <p id="observatory-total" class="observatory-help"></p>
 <p id="observatory-personal" class="observatory-help"></p>
 <canvas id="observatory-canvas" width="960" height="390" tabindex="0" aria-label="Arena de entrenamiento. Flechas izquierda y derecha para moverte, espacio para saltar."></canvas>
 <p id="observatory-status" role="status" aria-live="polite">Elige un ataque e inicia el ensayo.</p>
 <div class="observatory-controls" aria-label="Controles de entrenamiento">
  <button type="button" data-move="left" aria-label="Mover a la izquierda">←</button>
  <button type="button" data-move="jump" aria-label="Saltar">↑ Saltar</button>
  <button type="button" data-move="right" aria-label="Mover a la derecha">→</button>
  <button type="button" id="observatory-start">Iniciar ensayo</button>
  <button type="button" id="observatory-pause" disabled>Pausa</button>
  <button type="button" id="observatory-next">Siguiente ataque</button>
 </div>
 <button type="button" id="observatory-replay" disabled>↺ Ver mi último ensayo</button>
 <button type="button" id="observatory-best" disabled>✦ Ver mi mejor ensayo</button>
 <button type="button" id="observatory-guide">✦ Ver una demostración</button>
 <p id="observatory-guide-note" class="observatory-help" hidden></p>
 <details id="observatory-review" hidden><summary>Cuaderno de movimientos e impactos</summary>
  <p id="observatory-motion"></p>
  <canvas id="observatory-path" width="720" height="210" aria-label="Trayectoria espacial y cronología del ensayo. Los impactos se marcan con una cruz."></canvas>
  <p class="observatory-help">Verde: aviso o recuperación · ámbar: ataque · cruz: impacto · círculo: posición revisada.</p>
  <label for="observatory-seek">Revisar fotograma</label>
  <input id="observatory-seek" type="range" min="1" max="1" value="1" step="1">
  <output id="observatory-seek-label" for="observatory-seek"></output>
  <div class="observatory-seek-controls"><button type="button" id="observatory-prev-tick">−1 fotograma</button><button type="button" id="observatory-next-tick">+1 fotograma</button><button type="button" id="observatory-impact">Siguiente impacto</button></div>
  <ol id="observatory-timeline"></ol>
 </details>
 <p class="observatory-help">Teclado: A/D o flechas; W, ↑ o espacio para saltar. Mantén pulsados los controles táctiles para desplazarte. Mando: cruceta o palanca, A para saltar, B o Start para pausar. Suelta los controles al conectar o reanudar. Las marcas de esta sesión desaparecen al cerrar.</p>`;
 const $=id=>root.querySelector('#observatory-'+id),select=$('scenario'),canvas=$('canvas'),ctx=canvas.getContext('2d');
 const reduced=!!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const compact=!!win.matchMedia?.('(max-width: 480px)').matches;
 if(compact){canvas.width=720;canvas.height=460;}
 const pathCanvas=$('path'),pathCtx=pathCanvas.getContext('2d');
 const paint=scene=>paintRehearsal(ctx,scene,canvas.width,canvas.height,{compact});
 const records=createPracticeRecords(),held=new Set(),keys=new Set(),pointerInputs=new Map();
 const variant=$('variant');for(const v of PRACTICE_VARIANTS){const option=doc.createElement('option');option.value=String(v.seed);option.textContent=v.name;variant.append(option);}
 variant.value=String(PRACTICE_VARIANTS.some(v=>v.seed===initialSeed)?initialSeed:638);const seed=()=>Number(variant.value),personal=()=>records.read(select.value,seed());
 let circuit=null,settledRun=null;
 for(const def of QUIMERA_CIRCUITS){const option=doc.createElement('option');option.value=def.id;option.textContent=def.name+' · '+def.route.length+' pruebas';$('mode').append(option);}
 let frame=0,last=0,acc=0,run=null,playback=null,running=false,disposed=false,lastStatus='',scrubber=null,padState=null,padInput={},guideFrame=0,guideMode=false;
 const on=(target,type,fn,opts)=>{target.addEventListener(type,fn,opts);return()=>target.removeEventListener(type,fn,opts);};
 const cleanup=[];
 for(const phase of [1,2,3,4,'special']){
  const group=doc.createElement('optgroup');group.label=phase==='special'?'Movimientos especiales':'Fase '+phase;
  for(const s of REHEARSAL_SCENARIOS.filter(s=>phase==='special'?s.special:!s.special&&s.phase===phase)){
   const option=doc.createElement('option');option.value=s.id;option.textContent=(s.special?'Fase '+s.phase+' · ':'')+s.name;group.append(option);
  }select.append(group);
 }
 const status=text=>{if(lastStatus!==text){$('status').textContent=text;lastStatus=text;}};
 const clear=()=>{held.clear();keys.clear();pointerInputs.clear();padState=null;padInput={};};
 const active=value=>{running=value;dialog.dataset.practiceActive=String(value);};
 const readPad=()=>{let pad;try{pad=Array.from(win.navigator.getGamepads?.()||[]).find(p=>p?.connected);}catch{}const intent=practicePadIntent(pad,padState);padState=intent.state;padInput=intent;return intent;};
 const stop=()=>{active(false);win.cancelAnimationFrame(frame);win.cancelAnimationFrame(guideFrame);frame=guideFrame=0;last=0;acc=0;clear();$('pause').disabled=true;$('pause').textContent='Pausa';$('guide').disabled=!!circuit;};
 const inputs=()=>({left:held.has('left')||keys.has('left')||padInput.left,right:held.has('right')||keys.has('right')||padInput.right,jump:held.has('jump')||keys.has('jump')||padInput.jump});
 const names={warn:'Aviso',attack:'Ataque',charge:'Carga',leap:'Salto',special:'Movimiento especial',rest:'Recuperación'};
 const seek=tick=>{
  if(!scrubber||running||!run.finished)return;
  const scene=scrubber.seek(tick),p=scene.game.player;
  $('seek').value=String(tick);
  $('seek-label').textContent=(tick/60).toFixed(2).replace('.',',')+' s · '+(names[scene.game.boss._fusion.mode]||scene.game.boss._fusion.mode)+' · '+scene.hits+' impactos hasta aquí · x '+Math.round(p.x+p.w/2)+' · altura '+Math.round(F-p.y-p.h);
  $('prev-tick').disabled=tick<=1;$('next-tick').disabled=tick>=run.ticks;
  $('impact').disabled=!run.timeline.some(e=>e.kind==='impact'&&e.tick>tick);
  paint(scene);paintMovementReview(pathCtx,run.path,run.timeline,tick,pathCanvas.width,pathCanvas.height);
 };
 const review=()=>{
  const list=$('timeline');
  list.replaceChildren(...run.timeline.map(e=>{const li=doc.createElement('li');li.textContent=(e.tick/60).toFixed(2).replace('.',',')+' s · '+(e.kind==='impact'?e.label+' · impacto '+e.damage:names[e.label]||e.label);return li;}));
  const m=movementSummary(run.path);
  $('motion').textContent=m.jumps+' saltos · '+m.distance+' u de recorrido horizontal · altura máxima '+m.maxHeight+' u · '+(m.airTicks/60).toFixed(1).replace('.',',')+' s en el aire';
  $('review').hidden=false;
  const tape=rehearsalTape(run);
  scrubber=tape?createRehearsalScrubber(tape,{reduceMotion:reduced}):null;
  $('seek').max=String(run.ticks);$('seek').disabled=!scrubber;
  $('prev-tick').disabled=!scrubber;$('next-tick').disabled=true;$('impact').disabled=true;
  $('seek').value=String(run.ticks);
  $('seek-label').textContent=(run.ticks/60).toFixed(2).replace('.',',')+' s · '+run.hits+' impactos';
  paintMovementReview(pathCtx,run.path,run.timeline,run.ticks,pathCanvas.width,pathCanvas.height);
 };
 const updateCircuit=()=>{
  $('circuit').hidden=!circuit;
  if(!circuit)return;
  const summary=circuitSummary(circuit),next=circuitRound(circuit);
  $('circuit-label').textContent=circuit.def.name+' · '+summary.completed+'/'+summary.total;
  $('circuit-progress').max=summary.total;$('circuit-progress').value=summary.completed;
  $('circuit-score').textContent=summary.clean+' sin impactos · '+summary.hits+' impactos totales'+(summary.done?' · '+({constellation:'Constelación perfecta',aurora:'Aurora',explorer:'Explorador'}[summary.medal]):'');
  const list=$('circuit-rounds');
  list.replaceChildren(...circuit.def.route.map((id,i)=>{const li=doc.createElement('li'),round=circuit.rounds[i],scenario=REHEARSAL_SCENARIOS.find(s=>s.id===id);li.textContent=(i+1)+'. '+scenario.name+' · '+(round?(round.clean?'Sin impactos':round.hits+' impactos'):i===circuit.index?'Siguiente':'Pendiente');if(i===circuit.index)li.setAttribute('aria-current','step');return li;}));
  $('next').disabled=!next||!run?.finished||run.timedOut;
  $('replay').disabled=true;$('best').disabled=true;$('guide').disabled=true;
 };
 const updateRecords=()=>{
  const s=records.summary(seed()),p=personal();
  $('progress').textContent=s.played+' de '+s.total+' practicados · '+s.clean+' sin impactos';
  $('total').textContent=s.allPlayed+'/'+s.allTotal+' combinaciones de ensayo libre · '+s.allClean+' sin impactos';
  $('personal').textContent=circuit?'Las pruebas de circuito tienen su propio marcador.':p?p.attempts+' intentos · mejor: '+p.best.hits+' impactos · último: '+p.last.hits+' impactos':'Todavía no has completado este patrón en la variante elegida.';
  $('replay').disabled=!!circuit||!p||running;$('best').disabled=!!circuit||!p||running;
 };
 const refresh=()=>{
  const snap=rehearsalSnapshot(run);
  $('score').textContent=snap.hits+' impactos · '+(snap.ticks/60).toFixed(1).replace('.',',')+' s';
  const progress=records.summary(seed());
  $('progress').textContent=progress.played+' de '+progress.total+' practicados · '+progress.clean+' sin impactos';
  paint(run);
  if(snap.finished){
   if(!snap.timedOut&&!playback){
    if(circuit&&settledRun!==run){
     if(!finishCircuitRound(circuit,run))throw Error('Circuit round did not match the live rehearsal');
     settledRun=run;updateCircuit();
    }else if(!circuit)records.record(run,rehearsalTape(run));
   }
   updateRecords();
   review();
   status(circuit&&circuitSummary(circuit).done?'Circuito completado · '+circuitSummary(circuit).clean+'/'+circuitSummary(circuit).total+' sin impactos.':playback?(guideMode?'Demostración completada · '+snap.hits+' impactos · no cuenta para tu dominio.':'Repetición completada · '+snap.hits+' impactos.'):snap.timedOut?'Ensayo interrumpido. Reinicia.':snap.clean?'¡Impecable! Has esquivado el patrón completo.':'Ensayo completado · '+snap.hits+' impactos. '+(circuit?'Continúa con la siguiente prueba.':'Puedes repetir.'));
   // Records and circuit receipts are independent and only actual live runs count.
  }else if(running)status((playback?(guideMode?'Demostración · ':'Repetición · '):'')+(snap.mode==='warn'?'Aviso · '+run.scenario.tip:snap.mode==='special'?'Especial · '+run.scenario.tip:snap.mode==='rest'?'Últimos proyectiles · sigue atento.':'Ataque activo · esquiva.'));
 };
 const fresh=()=>{const round=circuit&&circuitRound(circuit);if(round)select.value=round.id;return createRehearsal(select.value,{seed:round?.seed??seed(),reduceMotion:reduced});};
 const prepare=()=>{stop();scrubber=null;playback=null;guideMode=false;$('guide-note').hidden=true;settledRun=null;run=fresh();$('tip').textContent=run.scenario.tip;$('start').disabled=false;$('start').textContent='Iniciar ensayo';updateRecords();$('review').hidden=true;$('review').open=false;refresh();if(circuit)updateCircuit();else $('next').disabled=false;status('Preparado · '+run.scenario.name);};
 const changeMode=()=>{stop();circuit=$('mode').value==='free'?null:createCircuit($('mode').value);select.disabled=!!circuit;variant.disabled=!!circuit;$('next').textContent=circuit?'Siguiente prueba':'Siguiente ataque';$('circuit').hidden=!circuit;prepare();};
 const next=()=>{if(circuit){if(!run.finished||run.timedOut||!circuitRound(circuit))return;prepare();}else{select.selectedIndex=(select.selectedIndex+1)%select.options.length;prepare();}};
 const loop=now=>{
  if(!running||disposed||!dialog.open)return;
  if(readPad().pause){pause();$('pause').focus({preventScroll:true});return;}
  if(!last)last=now;
  acc+=Math.min(100,Math.max(0,now-last));last=now;
  let steps=0;while(acc>=1000/60&&steps++<6&&!run.finished){if(playback)advanceRehearsalTape(run,playback);else advanceRehearsal(run,inputs());acc-=1000/60;}
  refresh();
  if(run.finished){stop();updateRecords();if(circuit){const done=circuitSummary(circuit).done;$('start').textContent=done?'Reiniciar circuito':run.timedOut?'Reintentar prueba':'Prueba completada';$('start').disabled=!done&&!run.timedOut;}else $('start').textContent='Repetir ensayo';return;}
  frame=win.requestAnimationFrame(loop);
 };
 const begin=()=>{if(disposed)return;stop();scrubber=null;guideMode=false;$('guide-note').hidden=true;$('guide').disabled=true;if(circuit&&circuitSummary(circuit).done)circuit=createCircuit(circuit.def.id,{seed:circuit.seed});playback=null;settledRun=null;run=fresh();active(true);$('start').textContent='Reiniciar';$('start').disabled=false;$('next').disabled=!!circuit;$('pause').disabled=false;$('replay').disabled=true;$('best').disabled=true;$('review').hidden=true;$('review').open=false;canvas.focus({preventScroll:true});refresh();if(circuit)updateCircuit();frame=win.requestAnimationFrame(loop);};
 const startPlayback=(tape,isGuide=false)=>{
  stop();scrubber=null;playback=tape;guideMode=isGuide;
  if(!isGuide)$('guide-note').hidden=true;
  run=openRehearsalTape(tape,{reduceMotion:reduced});active(true);$('start').textContent='Nuevo ensayo';$('pause').disabled=false;$('replay').disabled=true;$('best').disabled=true;$('guide').disabled=true;$('review').hidden=true;$('review').open=false;canvas.focus({preventScroll:true});refresh();frame=win.requestAnimationFrame(loop);
 };
 const replay=(best=false)=>{const entry=personal(),tape=(best?entry?.best:entry?.last)?.tape;if(!tape||disposed||circuit)return;startPlayback(tape);};
 const guide=()=>{
  if(disposed||circuit||running)return;
  stop();$('guide').disabled=true;$('replay').disabled=true;$('best').disabled=true;$('guide-note').hidden=false;
  $('guide-note').textContent='Buscando una secuencia válida con el motor real. No se anotará como un ensayo tuyo.';
  const search=createGuideSearch(select.value,{create:createRehearsal,advance:advanceRehearsal,tape:rehearsalTape,seed:seed()});
  const calculate=()=>{
   guideFrame=0;if(disposed||!dialog.open)return;
   const result=search.step(3);
   if(!result.done){$('guide-note').textContent='Simulando estrategias · '+result.tried+'/'+result.total;guideFrame=win.requestAnimationFrame(calculate);return;}
   if(!result.best){$('guide-note').textContent='No hay una demostración válida para este patrón.';$('guide').disabled=false;updateRecords();return;}
   const b=result.best;
   $('guide-note').textContent=b.label+' · '+(b.hits===0?'Sin impactos verificados':'Mejor intento encontrado: '+b.hits+' impactos')+' · no cuenta para tu dominio.';
   startPlayback(b.tape,true);
  };
  guideFrame=win.requestAnimationFrame(calculate);
 };
 const pause=()=>{if(!run||run.finished)return;if(running){active(false);win.cancelAnimationFrame(frame);frame=0;clear();last=0;acc=0;$('pause').textContent='Continuar';status('Ensayo en pausa.');}else{active(true);padState=null;padInput={};last=0;acc=0;$('pause').textContent='Pausa';canvas.focus({preventScroll:true});frame=win.requestAnimationFrame(loop);}};
 cleanup.push(on(select,'change',prepare),on(variant,'change',prepare),on($('mode'),'change',changeMode),on($('exit'),'click',()=>{$('mode').value='free';changeMode();}),on($('start'),'click',begin),on($('pause'),'click',pause),on($('replay'),'click',()=>replay(false)),on($('best'),'click',()=>replay(true)),on($('guide'),'click',guide),on($('next'),'click',next));
 cleanup.push(on($('seek'),'input',()=>seek(Number($('seek').value))),on($('prev-tick'),'click',()=>seek(Math.max(1,Number($('seek').value)-1))),on($('next-tick'),'click',()=>seek(Math.min(run.ticks,Number($('seek').value)+1))),on($('impact'),'click',()=>{const event=run.timeline.find(e=>e.kind==='impact'&&e.tick>Number($('seek').value));if(event)seek(event.tick);}));
 const keyMap={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'jump',w:'jump',W:'jump',' ':'jump'};
 cleanup.push(on(canvas,'keydown',e=>{const k=keyMap[e.key];if(k){e.preventDefault();e.stopPropagation();keys.add(k);}}),on(canvas,'keyup',e=>{const k=keyMap[e.key];if(k){e.preventDefault();keys.delete(k);}}),on(canvas,'blur',()=>keys.clear()));
 for(const button of root.querySelectorAll('[data-move]')){
  const move=button.dataset.move;
  const release=e=>{pointerInputs.delete(e.pointerId);if(![...pointerInputs.values()].includes(move))held.delete(move);};
  cleanup.push(on(button,'pointerdown',e=>{if(!running)return;e.preventDefault();pointerInputs.set(e.pointerId,move);held.add(move);button.setPointerCapture?.(e.pointerId);}),on(button,'pointerup',release),on(button,'pointercancel',release),on(button,'lostpointercapture',release),
   on(button,'keydown',e=>{if((e.key===' '||e.key==='Enter')&&running){e.preventDefault();held.add(move);}}),on(button,'keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();held.delete(move);}}),on(button,'blur',()=>held.delete(move)));
 }
 cleanup.push(on(win,'blur',()=>{clear();if(running)pause();}),on(doc,'visibilitychange',()=>{if(doc.hidden&&running)pause();}));
 const destroy=()=>{if(disposed)return;stop();disposed=true;for(const fn of cleanup)fn();};
 cleanup.push(on(dialog,'close',destroy,{once:true}));
 select.value=REHEARSAL_SCENARIOS.some(s=>s.id===initialScenario)?initialScenario:REHEARSAL_SCENARIOS[0].id;prepare();
 return destroy;
}
