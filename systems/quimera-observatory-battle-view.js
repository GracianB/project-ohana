// Battle lab presentation; all game state is owned by the independent model.
import {BATTLE_RULES,BATTLE_PULSE,createBattleLab,advanceBattleLab,battleSnapshot,battleTape,openBattleTape,advanceBattleTape,battleAdvice,createBattleReview,battleRecommendations} from './quimera-observatory-battle.js';
import {drawFusionBoss,drawFusionAttackTelegraphs,FUSION_ATTACKS} from './fusion-boss.js';
import {drawQuimeraSanctum} from './quimera-regalia.js';
import {drawQuimeraArena,quimeraArenaPrompt,quimeraArenaNavigation,QUIMERA_ANCHORS} from './quimera-arena.js';
import {ROSTER} from '../characters/roster.js';
import {drawFramedFamilyActor} from './family-actor.js';
import {drawQuimeraMinion,drawQuimeraStars} from './quimera-pressure.js';
import {WORLD1_ARENA as A,WORLD1_FLOOR as F} from './world1-rooms.js';
import {PRACTICE_VARIANTS} from './quimera-observatory-records.js';
import {battlePadIntent} from './quimera-observatory-pad.js';
import {createAstralExpedition,astralMission,createAstralGuide,createAstralGhost,astralInput} from './astral-odyssey.js';
import {mountAstralMap,renderAstralGoals} from './astral-odyssey-view.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const modeNames={rest:'Núcleo abierto',warn:'Aviso',attack:'Ataque activo',leap:'Salto',charge:'Embestida',special:'Movimiento especial'};
export const BATTLE_PROJECTIONS=Object.freeze(ROSTER.flatMap(hero=>hero.forms.map((f,form)=>Object.freeze({hero:hero.id,form,name:f.name}))));
export function battleProjection(hero,form){
 return BATTLE_PROJECTIONS.find(p=>p.hero===hero&&p.form===form)||BATTLE_PROJECTIONS[0];
}
export function paintBattleProjection(c,projection,x,foot,facing=1,pose='idle',tick=0,reduced=false,scale=1){
 const choice=battleProjection(projection?.hero,projection?.form);
 c.save();c.translate(x,foot);c.scale(facing<0?-1:1,1);
 const rendered=drawFramedFamilyActor(c,choice.hero,0,0,94*scale,86*scale,1.35*scale,tick,{form:choice.form,pose},reduced);
 c.restore();
 return rendered;
}
function paintTacticalMap(c,run,W){
 const g=run.game,p=g.player,e=g.boss,b=e._fusion;
 const width=Math.min(W*.66,430),left=(W-width)/2,top=12,mid=top+20;
 const x=value=>left+8+clamp((value-A.left)/(A.right-A.left),0,1)*(width-16);
 c.save();c.fillStyle='#0c2036ee';c.strokeStyle='#6d8795';c.lineWidth=1;c.beginPath();c.roundRect(left,top,width,40,9);c.fill();c.stroke();
 c.strokeStyle='#708d9a';c.beginPath();c.moveTo(left+8,mid);c.lineTo(left+width-8,mid);c.stroke();
 for(const q of QUIMERA_ANCHORS){c.fillStyle=g.quimeraArena.cooldowns[q.id]>0?'#687a8b':'#f3d9a8';const xx=x(q.x);c.beginPath();c.moveTo(xx,mid-6);c.lineTo(xx+5,mid);c.lineTo(xx,mid+6);c.lineTo(xx-5,mid);c.closePath();c.fill();}
 for(const star of b.pressure?.stars||[])if(!g._quimeraStarPocket?.taken?.has(star.id)){c.fillStyle='#f6d69d';c.fillRect(x(star.x)-2,mid+8,4,4);}
 for(const m of b.pressure?.minions||[])if(m.hp>0){c.fillStyle='#c2a6d9';c.fillRect(x(m.x+m.w/2)-2,mid-10,4,4);}
 if(e.hp>0){c.fillStyle='#f0afd0';c.beginPath();c.arc(x(e.x+e.w/2),mid,5,0,Math.PI*2);c.fill();}
 c.fillStyle='#a5efdc';c.strokeStyle='#fff';c.beginPath();c.arc(x(p.x+p.w/2),mid,5,0,Math.PI*2);c.fill();c.stroke();
 c.restore();
}
export function paintBattleLab(c,run,W,H,{projection=null,compact=false,ghost=null}={}){
 const g=run.game,p=g.player,e=g.boss,b=e._fusion,t=run.ticks;
 const z=Math.min(W/(compact?1020:1240),H/(compact?580:690)),w=W/z,h=H/z;
 const x=p.x+p.w/2,ex=e.x+e.w/2,center=clamp((x+ex)/2,x-w*.31,x+w*.31);
 const cam={x:clamp(center-w/2,A.left,A.right-w),y:Math.min(F-h+55,p.y-h*.27)};
 c.save();c.clearRect(0,0,W,H);c.scale(z,z);
 drawQuimeraSanctum(c,{x:w*.54,y:h*.39,width:w,height:h,phase:e.phase,time:t,reduce:g.reduceMotion,freed:run.outcome==='victory',player:p,cam,boss:e,arena:g.quimeraArena});
 const ground=F-cam.y;c.fillStyle='#192e46';c.fillRect(0,ground,w,h-ground);c.fillStyle='#94c2c7';c.fillRect(0,ground,w,3);
 drawQuimeraArena(c,g,cam,t,g.reduceMotion);
 if(e.hp>0){
  drawFusionBoss(c,e,cam,t,g.reduceMotion);
  if(b.mode==='warn')drawFusionAttackTelegraphs(c,e,cam,t,g.reduceMotion);
  for(const m of b.pressure?.minions||[])drawQuimeraMinion(c,m,cam,t,g.reduceMotion);
  drawQuimeraStars(c,g,cam,t,g.reduceMotion);
 }
 if(run.pulse){
  const q=run.pulse;c.save();c.globalAlpha=.25+.4*q.life/8;
  c.fillStyle=q.blocked?'#c3a8b7':q.hit?'#f7da99':'#8ce9d0';c.fillRect(q.x-cam.x,q.y-cam.y,q.w,q.h);
  c.strokeStyle=q.hit?'#fff5c9':'#b8f1df';c.lineWidth=2;c.strokeRect(q.x-cam.x,q.y-cam.y,q.w,q.h);c.restore();
 }
 if(ghost){
  const rival=ghost.game.player,gx=rival.x+rival.w/2-cam.x,gy=rival.y+rival.h-cam.y;
  c.save();
  c.fillStyle='#e3c9ff';c.strokeStyle='#321e54';c.lineWidth=5;
  c.font='bold 22px system-ui';c.textAlign='center';
  const label=gx<0?'← ECO':gx>w?'ECO →':'◇ ECO';
  const lx=clamp(gx,52,w-52),ly=clamp(gy-163,105,h-24);
  c.strokeText(label,lx,ly);c.fillText(label,lx,ly);
  c.globalAlpha=.44;
  const pose=ghost.pulse?'attack':!rival.grounded?'jump':rival.vx?'run':'idle';
  paintBattleProjection(c,projection,gx,gy,rival.facing,pose,t,g.reduceMotion,compact?1.18:1);
  c.globalAlpha=.82;c.strokeStyle='#d9adff';c.lineWidth=3;
  c.beginPath();c.ellipse(gx,gy,38,7,0,0,Math.PI*2);c.stroke();c.restore();
 }
 const a=p.x-cam.x,y=p.y-cam.y;
 // The projection is art only; the precise training collision rectangle
 // stays visible, even when the decorative form extends beyond it.
 c.save();c.globalAlpha=p.dead?.45:1;
 const pose=run.pulse?'attack':!p.grounded?'jump':p.vx?'run':'idle';
 paintBattleProjection(c,projection,a+p.w/2,y+p.h,p.facing,pose,t,g.reduceMotion,compact?1.18:1);
 c.restore();
 c.fillStyle=p.invuln>0?'#efd9ae22':'#85dfcc12';c.strokeStyle=p.invuln>0?'#f8e4ae':'#b8f1df';c.lineWidth=1.6;
 c.fillRect(a,y,p.w,p.h);c.strokeRect(a,y,p.w,p.h);
 c.fillStyle='#d9fff0';c.beginPath();c.moveTo(a+p.w/2,y-90);c.lineTo(a+p.w/2-7,y-100);c.lineTo(a+p.w/2+7,y-100);c.closePath();c.fill();
 if(e.hp>0&&(ex<cam.x||ex>cam.x+w)){
  c.fillStyle='#fff0c8';c.font='bold 20px sans-serif';c.textAlign=ex<cam.x?'left':'right';c.fillText(ex<cam.x?'← Quimera':'Quimera →',ex<cam.x?16:w-16,28);
 }
 c.restore();paintTacticalMap(c,run,W);
}
export function mountBattleLab(root,dialog,{onPractice,expedition=createAstralExpedition(),astralOpen=false}={}){
 const doc=root.ownerDocument,win=doc.defaultView;
 root.innerHTML=`
 <p class="lab-intro">Cuatro fases consecutivas, refuerzos, estrellas y los tres prismas originales. Tu avatar de laboratorio usa un pulso direccional de entrenamiento, no el repertorio de un héroe. Nada de lo que ocurra aquí modifica tu campaña.</p>
 <details id="battle-astral" class="astral-expedition"><summary>✦ ASTRAL ODYSSEY · expedición de diez misiones</summary><div id="battle-astral-map"></div></details>
 <div id="battle-astral-goals" class="astral-goals" hidden></div>
 <div class="lab-options"><label>Dificultad del laboratorio<select id="battle-difficulty"></select></label><label>Semilla<select id="battle-seed"></select></label></div>
 <details id="battle-projections"><summary>Proyección de la familia · 60 apariencias</summary>
  <div class="lab-options"><label>Héroe<select id="battle-hero"></select></label><label>Forma<select id="battle-form"></select></label></div>
  <p class="lab-small">Solo apariencia. Todas las proyecciones mantienen la misma hitbox de 32 × 48 unidades, velocidad y pulso del laboratorio. El rectángulo claro marca la colisión real.</p>
 </details>
 <div class="lab-bars"><label>Vida del avatar <output id="battle-player-value"></output><progress id="battle-player" max="1" value="1"></progress></label><label>Quimera <output id="battle-boss-value"></output><progress id="battle-boss" max="2800" value="2800"></progress></label></div>
 <div id="battle-phases" aria-label="Fases de la batalla"></div>
 <p id="battle-intent" role="status" aria-live="polite">Preparado.</p>
 <canvas id="battle-canvas" width="1000" height="480" tabindex="0" aria-label="Arena de la batalla continua. A y D para moverte, W para saltar, J para atacar, E para interactuar, S para bajar."></canvas>
 <section id="battle-duel" hidden><span id="battle-clock"></span><div class="astral-actions"><button type="button" id="battle-rematch" hidden>Revancha</button><button type="button" id="battle-next" hidden></button></div></section>
 <p id="battle-prism"></p>
 <div class="lab-controls" aria-label="Controles de combate">
 <button type="button" data-battle="left" aria-label="Mover a la izquierda">←</button><button type="button" data-battle="jump">↑ Saltar</button><button type="button" data-battle="right" aria-label="Mover a la derecha">→</button>
 <button type="button" data-battle="drop">↓ Bajar</button><button type="button" data-battle="attack">J · Pulso</button><button type="button" data-battle="interact">E · Prisma</button>
 </div>
 <div class="lab-actions"><button type="button" id="battle-start">Iniciar batalla</button><button type="button" id="battle-pause" disabled>Pausa</button><button type="button" id="battle-replay" disabled>Repetir original</button></div>
 <button type="button" id="battle-finish" disabled>Terminar ensayo sin registrar un resultado</button>
 <p id="battle-origin" class="lab-small" hidden></p>
 <p id="battle-comparison" class="lab-small" hidden></p>
 <p id="battle-stats" class="lab-small"></p>
 <section id="battle-debrief" hidden aria-labelledby="battle-result"><h3 id="battle-result"></h3><div id="battle-phase-report"></div><ul id="battle-advice"></ul>
 <section id="battle-study" aria-label="Plan de entrenamiento recomendado"><h4>Tu próxima práctica</h4><p class="lab-small">Prioridad según el daño real recibido. Abre un patrón en el observatorio y vuelve a este informe sin perder tu intento.</p><div id="battle-lessons"></div></section>
 <details id="battle-review"><summary>Laboratorio temporal · revisa y cambia una decisión</summary>
  <p class="lab-small">Reconstruye un instante con tus entradas reales. Puedes repetir desde antes de recibir un impacto. El ensayo original se conserva.</p>
  <label for="battle-seek">Fotograma</label><input id="battle-seek" type="range" min="0" max="0" value="0" step="1">
  <output id="battle-seek-label" for="battle-seek"></output>
  <div class="lab-actions"><button type="button" id="battle-prev-impact">Impacto anterior</button><button type="button" id="battle-next-impact">Impacto siguiente</button><button type="button" id="battle-fork" disabled>Ensayar desde aquí</button></div>
 </details>
 <details><summary>Registro de combate</summary><ol id="battle-events"></ol></details></section>
 <p class="lab-small">Teclado: A/D o flechas · W/espacio salto · S/↓ bajar · J pulso · E prisma. Mando: cruceta/palanca, A salto, X pulso, Y prisma, abajo bajar, B/Start pausa. Mantén J o X para repetir el pulso cada 24 fotogramas.</p>`;
 const $=id=>root.querySelector('#battle-'+id),canvas=$('canvas'),ctx=canvas.getContext('2d');
 const reduced=!!win.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const compact=!!win.matchMedia?.('(max-width: 480px)').matches;
 if(compact){canvas.width=720;canvas.height=460;}
 const hero=$('hero'),form=$('form');
 for(const h of ROSTER){const o=doc.createElement('option');o.value=h.id;o.textContent=h.name;hero.append(o);}
 hero.value='kilo';
 const fillForms=()=>{const def=ROSTER.find(h=>h.id===hero.value)||ROSTER[0];form.replaceChildren(...def.forms.map((f,i)=>{const o=doc.createElement('option');o.value=String(i);o.textContent=f.name;return o;}));form.value='0';};
 fillForms();
 let rival=null,race=null;
 const paint=scene=>paintBattleLab(ctx,scene,canvas.width,canvas.height,{projection:battleProjection(hero.value,Number(form.value)),compact,ghost:scene===run&&rival&&run.ticks<rival.limit?rival.scene:null});
 for(const [id,v] of Object.entries(BATTLE_RULES)){const o=doc.createElement('option');o.value=id;o.textContent=v.name+' · '+v.health+' vida';$('difficulty').append(o);}
 $('difficulty').value='normal';
 for(const v of PRACTICE_VARIANTS){const o=doc.createElement('option');o.value=String(v.seed);o.textContent=v.name;$('seed').append(o);}
 $('seed').value='638';
 const keys=new Set(),held=new Map(),buttonKeys=new Set(),edgeKeys=new Set(),cleanup=[];
 const latch=k=>{if(['jump','attack','interact','drop'].includes(k))edgeKeys.add(k);};
 let run=null,tape=null,playback=null,raf=0,last=0,acc=0,running=false,disposed=false,pad=null,status='',review=null,reviewFrame=0,reviewReady=false,branchTick=null,originalTape=null,originalSnapshot=null,mode='free',guide=null,guideFrame=0,demoMasks=null,reviewScene=null;
 const astral=mountAstralMap($('astral-map'),expedition,{onSelect:id=>{
  const m=astralMission(id);if(m){$('difficulty').value=m.difficulty;$('seed').value=String(m.seed);}prepare();
 },onGuide:prepareGuide,onRace:(id,type)=>{
  if(type==='guide')prepareGuide(id,true);
  else {const masks=type==='guest'?expedition.guest(id)?.masks:expedition.best(id);if(masks)start(null,{type,masks});}
 },onImportBusy:value=>{if(value)resetRace();$('start').disabled=value;$('replay').disabled=value||!originalTape;lockSettings(value);}});
 const on=(t,e,f,opts)=>{t.addEventListener(e,f,opts);cleanup.push(()=>t.removeEventListener(e,f,opts));};
 const clear=()=>{keys.clear();held.clear();buttonKeys.clear();edgeKeys.clear();pad=null;};
 const active=v=>{running=v;dialog.dataset.practiceActive=String(v);};
 const cancelReview=()=>{win.cancelAnimationFrame(reviewFrame);reviewFrame=0;review=null;reviewReady=false;reviewScene=null;};
 const cancelGuide=()=>{guide?.cancel();guide=null;win.cancelAnimationFrame(guideFrame);guideFrame=0;demoMasks=null;};
 const lockSettings=busy=>{$('difficulty').disabled=busy||!!astral.selected();$('seed').disabled=busy||!!astral.selected();};
 const seconds=ticks=>(ticks/60).toFixed(2)+' s';
 function resetRace(){
  rival=race=null;
  $('duel').hidden=$('rematch').hidden=$('next').hidden=true;
 }
 function finishRace(won){
  const next=won&&expedition.next(astral.selected());
  const gap=rival?run.ticks-rival.limit:0;
  let label=won?'✦ '+seconds(run.ticks):'Sin completar';
  if(won&&rival)label+=gap===0?' · Empate':gap<0?' · Ventaja de '+seconds(-gap):' · A '+seconds(gap)+' del eco';
  if(won&&won.record)label+=' · Mejor marca de sesión';
  if(won&&expedition.summary().zenith)label+=' · ¡Constelación completa!';
  $('clock').textContent=label;
  $('duel').hidden=false;
  $('rematch').hidden=!race&&!won;
  $('rematch').textContent=race?'Revancha':'Batir mi marca';
  $('next').hidden=!next;
  if(next)$('next').textContent='Siguiente · '+next.name;
  rival=null;
 }
 const halt=()=>{active(false);win.cancelAnimationFrame(raf);raf=0;last=acc=0;clear();$('pause').disabled=true;$('pause').textContent='Pausa';lockSettings(false);astral.busy(false);$('finish').disabled=true;$('start').disabled=false;};
 const setOrigin=()=>{$('origin').hidden=branchTick===null;$('origin').textContent=branchTick===null?'':'Ensayo alternativo desde '+(branchTick/60).toFixed(2)+' s · el intento original se conserva.';};
 const selected=()=>({difficulty:$('difficulty').value,seed:Number($('seed').value),reduceMotion:reduced});
 const message=text=>{if(text!==status){$('intent').textContent=text;status=text;}};
 const text=(tag,value)=>{const el=doc.createElement(tag);el.textContent=value;return el;};
 function render(){
  const s=battleSnapshot(run),g=run.game,b=g.boss._fusion;
  $('player').max=s.maxHealth;$('player').value=s.health;$('player-value').textContent=Math.ceil(s.health)+'/'+s.maxHealth;
  $('boss').value=s.bossHP;$('boss-value').textContent=s.bossHP+'/'+s.bossMax;
  const phases=$('phases');if(phases.dataset.current!==String(s.phase)){phases.dataset.current=String(s.phase);phases.replaceChildren(...[1,2,3,4].map(i=>{const el=text('span','Fase '+i);if(i===s.phase)el.setAttribute('aria-current','step');if(i<s.phase)el.dataset.done='true';return el;}));}
  const name=b.mode==='warn'?FUSION_ATTACKS[b.attack]?.name:b.mode==='special'?b.special?.name:modeNames[b.mode];
  if(running)message((mode==='demo'?'Demostración · ':playback?'Repetición · ':mode==='mission'?'Expedición · ':'')+(name||'Combate')+(b.mode==='rest'?' · ¡Contraataca!':''));
  const guide=quimeraArenaNavigation(g);
  $('prism').textContent=quimeraArenaPrompt(g)||(guide?guide.label+' · '+(guide.direction==='near'?'Cerca':(guide.direction==='left'?'← ':'→ ')+guide.distance+' u')+(guide.ready?'':' · recarga '+guide.cooldown+' s'):'Acércate a un prisma para usar E.');
  $('stats').textContent=(s.ticks/60).toFixed(1)+' s · '+s.hits+' impactos · '+s.accuracy+'% de precisión · '+s.echoes+' ecos · '+s.stars+' estrellas · '+s.prisms+' prismas';
  renderAstralGoals($('astral-goals'),astralMission(astral.selected()),run,mode);
  if(rival){
   $('duel').hidden=false;
   $('clock').textContent='Tú '+seconds(run.ticks)+' · '+(race.type==='guide'?'Guía':race.type==='guest'?'Invitado':'Marca')+' '+seconds(rival.limit)+(run.ticks>=rival.limit?' · Eco en meta':'');
  }
  paint(run);
 }
 function reviewAt(tick){
  if(!review||running||!run.outcome)return;
  review.request(tick);reviewReady=false;$('fork').disabled=true;
  $('seek').value=String(tick);$('seek-label').textContent='Reconstruyendo fotograma '+tick+'…';
  win.cancelAnimationFrame(reviewFrame);
  const batch=()=>{
   reviewFrame=0;if(disposed||!dialog.open||!review)return;
   const result=review.step(180);
   if(!result.ready){reviewFrame=win.requestAnimationFrame(batch);return;}
   reviewReady=true;
   const s=result.snapshot;
   $('seek-label').textContent=(result.tick/60).toFixed(2)+' s · Fase '+s.phase+' · '+s.health+' vida · '+s.bossHP+' Quimera';
   $('prev-impact').disabled=!run.events.some(e=>e.kind==='impact'&&e.tick-1<tick);
   $('next-impact').disabled=!run.events.some(e=>e.kind==='impact'&&e.tick-1>tick);
   $('fork').disabled=tick>=run.ticks||!!s.outcome;
   reviewScene=result.scene;paint(result.scene);
  };
  reviewFrame=win.requestAnimationFrame(batch);
 }
 function debrief(){
  const s=battleSnapshot(run);$('debrief').hidden=false;
  $('result').textContent=s.outcome==='victory'?'¡Quimera vencida en el laboratorio!':s.outcome==='defeat'?'Fin del ensayo · avatar derrotado':'Fin del ensayo · límite de cinco minutos';
  if(playback)$('result').textContent='Repetición · '+$('result').textContent;
  const compare=$('comparison');compare.hidden=branchTick===null||!originalSnapshot;
  if(!compare.hidden){
   const signed=n=>(n>0?'+':'')+n;
   compare.textContent='Alternativa frente al intento original · vida restante '+signed(s.health-originalSnapshot.health)+' · daño recibido '+signed(s.damageTaken-originalSnapshot.damageTaken)+' · daño al núcleo '+signed(originalSnapshot.bossHP-s.bossHP)+' · impactos '+signed(s.hits-originalSnapshot.hits)+'.';
  }
  $('phase-report').replaceChildren(...s.phases.map(p=>{const article=doc.createElement('article');article.append(text('strong','Fase '+p.phase),text('span',p.ticks?(p.ticks/60).toFixed(1)+' s · '+p.damageDealt+' daño al núcleo · '+p.hits+' impactos recibidos':'No alcanzada'));return article;}));
  $('advice').replaceChildren(...battleAdvice(run).map(v=>text('li',v)));
  const plan=battleRecommendations(run);
  $('lessons').replaceChildren(...(plan.length?plan.slice(0,5).map(lesson=>{
   const article=doc.createElement('article');
   article.append(text('strong','Fase '+lesson.phase+' · '+lesson.label),text('span',lesson.hits+' impactos · '+Math.round(lesson.damage)+' de daño'));
   if(lesson.scenario&&typeof onPractice==='function'){
    const b=text('button','Practicar este patrón');b.type='button';b.dataset.scenario=lesson.scenario;b.dataset.seed=String(lesson.seed);
    article.append(b);
   }else article.append(text('small','Practica la gestión de ecos, prismas y estrellas en la batalla continua.'));
   return article;
  }):[text('p','Sin impactos registrados: no hay patrones que corregir.')]));
  $('events').replaceChildren(...run.events.filter(e=>e.kind!=='strike').map(e=>text('li',(e.tick/60).toFixed(2)+' s · F'+e.phase+' · '+e.label+(e.damage?' · '+e.damage+' de daño':''))));
  message($('result').textContent);
  cancelReview();review=createBattleReview(battleTape(run),{reduceMotion:reduced});
  $('review').open=false;$('seek').max=String(run.ticks);$('seek').value=String(run.ticks);$('seek-label').textContent=(run.ticks/60).toFixed(2)+' s · resultado final';
  $('fork').disabled=true;$('prev-impact').disabled=!run.events.some(e=>e.kind==='impact');$('next-impact').disabled=true;
 }
 function readPad(){
  let current;try{current=Array.from(win.navigator.getGamepads?.()||[]).find(p=>p?.connected);}catch{}
  const i=battlePadIntent(current,pad);pad=i.state;return i;
 }
 function input(i){
  const all=new Set([...keys,...held.values(),...buttonKeys,...edgeKeys]);edgeKeys.clear();
  return Object.fromEntries(['left','right','jump','attack','interact','drop'].map(k=>[k,all.has(k)||!!i[k]]));
 }
 function loop(now){
  if(!running||disposed||!dialog.open)return;
  const i=readPad();if(i.pause){pause();$('pause').focus({preventScroll:true});return;}
  if(!last)last=now;acc+=Math.min(100,Math.max(0,now-last));last=now;
  let n=0,receipt=null;
  while(acc>=1000/60&&n++<6&&!run.outcome){
   if(mode==='demo'){if(run.ticks>=demoMasks.length)break;advanceBattleLab(run,astralInput(demoMasks[run.ticks]));}
   else if(playback)advanceBattleTape(run,playback);
   else advanceBattleLab(run,input(i));
   rival?.step();
   acc-=1000/60;
   if(mode==='mission'&&(receipt=expedition.observe(run)))break;
  }
  render();
  if(receipt){
   halt();if(run.outcome)debrief();
   finishRace(receipt);astral.refresh();astral.note(receipt.new?'Estrella ganada · '+astralMission(receipt.id).name:'Misión repetida · recibo original conservado');
   message('Contrato cumplido · '+astralMission(receipt.id).name);$('start').textContent='Repetir misión';$('replay').disabled=!originalTape;return;
  }
  if(mode==='demo'&&run.ticks>=demoMasks.length){
   halt();message('Demostración completada · no otorga estrellas');astral.note('Ruta demostrada mediante entradas reales. Ahora juega tu misión.');$('start').textContent='Jugar misión';$('replay').disabled=!originalTape;return;
  }
  if(run.outcome){
   if(mode==='free'&&!playback){tape=battleTape(run);if(branchTick===null){originalTape=tape;originalSnapshot=battleSnapshot(run);}}
   halt();debrief();if(rival)finishRace(null);if(mode==='mission')astral.note('Objetivos pendientes · puedes volver a intentarlo.');
   $('start').textContent='Nueva batalla';$('replay').disabled=!originalTape;return;
  }
  raf=win.requestAnimationFrame(loop);
 }
 function prepare(){
  resetRace();
  halt();cancelReview();cancelGuide();expedition.abandon();playback=null;branchTick=null;mode=astral.selected()?'mission':'free';setOrigin();run=createBattleLab(selected());
  $('debrief').hidden=true;$('comparison').hidden=true;$('replay').disabled=!originalTape;$('start').textContent=astral.selected()?'Jugar misión':'Iniciar batalla';render();message('Preparado · Núcleo abierto al iniciar.');
 }
 function launch(){
  active(true);lockSettings(true);astral.busy(true);$('debrief').hidden=true;$('comparison').hidden=true;$('pause').disabled=false;$('finish').disabled=false;$('replay').disabled=true;$('start').textContent='Reiniciar';canvas.focus({preventScroll:true});if(mode==='mission'||mode==='demo')canvas.scrollIntoView({block:'center',behavior:'instant'});render();raf=win.requestAnimationFrame(loop);
 }
 function start(recording=null,opponent=null){
  resetRace();
  halt();cancelReview();cancelGuide();expedition.abandon();branchTick=null;setOrigin();playback=recording;
  if(recording){astral.choose(null,false);mode='replay';$('difficulty').value=recording.difficulty;$('seed').value=String(recording.seed);run=openBattleTape(recording,{reduceMotion:reduced});}
  else if(astral.selected()){mode='mission';run=expedition.begin(astral.selected(),{reduceMotion:reduced});astral.note('');}
  else{mode='free';run=createBattleLab(selected());}
  if(opponent&&mode==='mission'){
   race=opponent;rival=createAstralGhost(astral.selected(),race.masks,reduced);
  }
  launch();
 }
 function prepareGuide(id,compete=false){
  if(!id||running)return;
  resetRace();
  halt();cancelReview();cancelGuide();expedition.abandon();mode='demo';playback=null;branchTick=null;setOrigin();
  guide=createAstralGuide(id,{reduceMotion:reduced});astral.busy(true);lockSettings(true);$('start').disabled=true;$('finish').disabled=false;
  message('Buscando una ruta táctica verificable…');
  const batch=()=>{
   guideFrame=0;if(disposed||!dialog.open||!guide)return;
   const result=guide.step(360);
   if(!result.done){message('Analizando ruta '+result.candidate+'/'+result.total+' · '+result.ticks+' fotogramas');guideFrame=win.requestAnimationFrame(batch);return;}
   guide=null;$('start').disabled=false;
   if(!result.found){halt();message('No se encontró una ruta en el presupuesto de demostración.');return;}
   if(compete){start(null,{type:'guide',masks:result.masks});return;}
   demoMasks=result.masks;run=createBattleLab({...astralMission(id),reduceMotion:reduced});launch();
  };
  guideFrame=win.requestAnimationFrame(batch);
 }
 function fork(){
  if(!review||!reviewReady||running||$('start').disabled)return;
  resetRace();const scene=review.fork();halt();cancelReview();cancelGuide();expedition.abandon();astral.choose(null,false);mode='fork';run=scene;branchTick=scene.ticks;playback=null;setOrigin();launch();
 }
 function pause(){
  if(!run||run.outcome||$('pause').disabled)return;
  if(running){active(false);win.cancelAnimationFrame(raf);raf=0;clear();last=acc=0;$('pause').textContent='Continuar';message('Batalla en pausa.');}
  else{active(true);clear();last=acc=0;$('pause').textContent='Pausa';canvas.focus({preventScroll:true});raf=win.requestAnimationFrame(loop);}
 }
 on(hero,'change',()=>{fillForms();if(run)paint(reviewScene||run);});on(form,'change',()=>{if(run)paint(reviewScene||run);});
 on($('difficulty'),'change',prepare);on($('seed'),'change',prepare);on($('start'),'click',()=>start(null,rival?race:null));on($('pause'),'click',pause);on($('replay'),'click',()=>{if(originalTape)start(originalTape);});
 on($('rematch'),'click',()=>{
  const masks=expedition.best(astral.selected());
  if(race?.type==='guide'||race?.type==='guest')start(null,race);
  else if(masks)start(null,{type:'best',masks});
 });
 on($('next'),'click',()=>{
  const next=expedition.next(astral.selected());
  if(next&&astral.choose(next.id)){
   $('astral-goals').scrollIntoView({block:'center'});
   $('start').focus({preventScroll:true});
  }
 });
 on($('finish'),'click',()=>{prepare();message('Ensayo interrumpido · no se ha registrado ningún resultado.');});
 on($('seek'),'input',()=>reviewAt(Number($('seek').value)));
 on($('review'),'toggle',()=>{if($('review').open&&run.outcome&&review)reviewAt(Number($('seek').value));});
 on($('prev-impact'),'click',()=>{const t=Number($('seek').value),event=run.events.filter(e=>e.kind==='impact'&&e.tick-1<t).at(-1);if(event)reviewAt(event.tick-1);});
 on($('next-impact'),'click',()=>{const t=Number($('seek').value),event=run.events.find(e=>e.kind==='impact'&&e.tick-1>t);if(event)reviewAt(event.tick-1);});
 on($('fork'),'click',fork);
 on($('lessons'),'click',event=>{const b=event.target.closest('button[data-scenario]');if(!b||running||!run.outcome)return;onPractice?.({scenario:b.dataset.scenario,seed:Number(b.dataset.seed),fromBattle:true});});
 const keyMap={a:'left',d:'right',w:'jump',' ':'jump',j:'attack',e:'interact',s:'drop',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'jump',ArrowDown:'drop'};
 on(canvas,'keydown',e=>{const k=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(k){e.preventDefault();e.stopPropagation();if(running&&!e.repeat)latch(k);keys.add(k);}});
 on(canvas,'keyup',e=>{const k=keyMap[e.key]||keyMap[e.key.toLowerCase()];if(k){e.preventDefault();keys.delete(k);}});
 on(canvas,'blur',()=>{keys.clear();edgeKeys.clear();});
 for(const b of root.querySelectorAll('[data-battle]')){
  const k=b.dataset.battle,release=e=>held.delete(e.pointerId);
  on(b,'pointerdown',e=>{if(!running)return;e.preventDefault();latch(k);held.set(e.pointerId,k);b.setPointerCapture?.(e.pointerId);});
  for(const e of ['pointerup','pointercancel','lostpointercapture'])on(b,e,release);
  on(b,'keydown',e=>{if(running&&(e.key===' '||e.key==='Enter')){e.preventDefault();if(!e.repeat)latch(k);buttonKeys.add(k);}});
  on(b,'keyup',e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();buttonKeys.delete(k);}});
  on(b,'blur',()=>buttonKeys.delete(k));
 }
 on(win,'blur',()=>{clear();if(running)pause();});on(doc,'visibilitychange',()=>{if(doc.hidden&&running)pause();});
 const destroy=()=>{if(disposed)return;halt();cancelReview();cancelGuide();expedition.abandon();astral.destroy();disposed=true;for(const f of cleanup)f();};
 on(dialog,'close',destroy,{once:true});if(astralOpen){$('astral').open=true;astral.choose('aurora-1');}else prepare();return destroy;
}
