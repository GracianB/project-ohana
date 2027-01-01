import {readKeepsakes,KEEPSAKES} from './keepsakes.js';
import {saveStore} from './save.js';
import {unlockedEvolution} from './evolution-ownership.js';
import {HERO_IDENTITY} from '../characters/identity-v2.js';
import {stitchoMoment} from '../characters/stitcho-revolution.js';
import {iaMoment} from '../characters/ia-voice.js';
import {cuernoMoment} from '../engine/cuerno-audio.js'; // ohana-842 voz selector
import {markAt} from '../characters/signature.js';
import {WORLD1_CHAPTER_PLANS} from './world1-rooms.js';
import {drawFamilyIslands,pairedScene} from "./family-islands.js";
import {ROSTER} from '../characters/roster.js';
import {drawCharacter} from '../characters/draw.js';
import {CAMP_HEROES,campNearest,campViewport,campPresentation} from './family-camp-model.js';
import {menuPaintAllowedInDocument} from './menu-visibility.js';
import {reducedMotion} from './cinema-kit.js';
import {heroHeightTarget} from '../characters/visual-size.js';
import {CHISPIN_VISUAL_H} from '../characters/art/chispin.js';
import {STITCHO_VISUAL_H} from '../characters/art/stitcho.js';
import {KILO_VISUAL_H} from '../characters/art/kilo.js';
import {CUERNO_VISUAL_H} from '../characters/art/cuerno.js';
import {CUERNO_V373_HEIGHT} from '../characters/art/cuerno-v373.js';
import {FRITA_VISUAL_H} from '../characters/art/frita.js';
import {ABILITY_DEFS, abilityDef} from './ability-catalog.js';
import {createWorld1Select,refreshWorld1Select,world1SelectKey,world1SelectPointer,drawWorld1Select} from './world1-select.js';
import {readWorld1Seals} from './world1-progress.js';
import {countsByHero,loadWorld1Collect} from './world1-collect.js';
const TAU=Math.PI*2;
export function campActor(def,evo=1,pose='idle',height=92){
 const f=def.forms[evo];
 const base=heroHeightTarget(def.id,evo);
 return {id:def.id,evo,color:f.color||def.color,w:f.w,h:f.h,x:-f.w/2,y:-f.h,facing:1,grounded:pose!=='jump',vx:pose==='run'?4:0,vy:pose==='jump'?-3:0,health:f.hp,maxHealth:f.hp,visualScale:height/base,invuln:0,melee:0,_poseOverride:pose,_introForceCanvas:true,_duetActor:true};
}
function ellipse(c,x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();}
function line(c,x,y,x2,y2,color,width=3){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();}
function label(c,text,x,y,size=15,color='#fff5cb'){c.font=`600 ${size}px Outfit,sans-serif`;c.textAlign='center';c.fillStyle=color;c.fillText(text,x,y);}
function island(c,t,reduce){drawFamilyIslands(c,t,reduce);}

function prop(c,id,x,y,t,active,reduce){
 const type=CAMP_HEROES[id].prop,phase=reduce?0:t;
 if(id==='stitcho'&&active){c.save();c.translate(x+45,y-65+(reduce?0:Math.sin(t*3)*6));ellipse(c,0,0,24,8,'#718da7');ellipse(c,0,-7,13,10,'#a8e1df');ellipse(c,0,4,18,3,'#334967');for(let i=-1;i<=1;i++)ellipse(c,i*12,1,3,2,i===Math.floor(t*3)%3-1?'#ffdda0':'#a3d6b5');c.restore();return;}
 c.save();c.translate(x,y);
 if(type==='rainbow'){for(let i=0;i<4;i++){c.strokeStyle=['#edb8d0','#ead69b','#b4d7ba','#b1c8e4'][i];c.lineWidth=5;c.beginPath();c.arc(40,-20,25+i*5,Math.PI,TAU);c.stroke();}}
 else if(type==='moon'){ellipse(c,30,-38,13,13,'#fff0be');ellipse(c,35,-43,12,12,'#95d1cf');}
 else if(type==='rock'){ellipse(c,30,0,22,12,'#83918a');line(c,26,-10,31,2,'#596d67',2);}
 else if(type==='kite'){line(c,40,0,60+Math.sin(phase)*5,-95,'#fff3cf',1);c.fillStyle='#e9c299';c.beginPath();c.moveTo(60,-120);c.lineTo(78,-100);c.lineTo(60,-70);c.lineTo(42,-100);c.closePath();c.fill();}
 else if(type==='lantern'){line(c,33,-60,33,-40,'#776a74',2);ellipse(c,33,-25,13,18,'#edb9b4');ellipse(c,33,-25,5,10,'#fff1b6');}
 else if(type==='cheese'){c.fillStyle='#f9dc88';c.fillRect(32,-8,36,9);line(c,32,-4,active?-20:27,-30,'#f9dc88',3);}
 else if(type==='salt'){c.fillStyle='#fff0ce';c.fillRect(30,-24,16,24);c.fillStyle='#b0c1c1';c.fillRect(28,-27,20,6);}
 else if(type==='spark'){for(let i=0;i<3;i++){ellipse(c,30+i*14,-18-Math.sin(phase*3+i)*5,4,4,'#fff2a0');}}
 else if(type==='music'){label(c,'♪',40,-30+Math.sin(phase)*3,30,'#fff0bd');}
 else if(type==='fire'){ellipse(c,35,-35,8,14,'#f4b27e');}
 c.restore();
}
export function mountFamilyCamp({select,onBegin,document:doc=globalThis.document}={}){
 const menu=doc.getElementById('char-select');if(!menu||doc.getElementById('family-camp'))return;
 menu.classList.add('camp-on');menu.dataset.selectorMode='family-camp';
 const host=doc.createElement('section');host.id='family-camp';host.setAttribute('aria-label','El Observatorio de las Diez Voces');
 host.innerHTML=`<div class="camp-scene"><div class="camp-scene-heading"><span>ANTES DE SALVAR EL MUNDO…</span><strong>Un ratito con la familia.</strong></div><canvas id="camp-canvas" tabindex="0" role="img" aria-label="Cinco islas de la familia. Flechas o WASD mueven la luciérnaga; acércate a un personaje o elígelo en los botones inferiores."></canvas><p class="camp-instructions">Mueve la luciérnaga · toca un personaje · descubre sus travesuras</p><div class="camp-mystery" aria-label="La U revela un compañero sorpresa"><span aria-hidden="true">?</span><p>Una ayuda inesperada.<small>Tu compañero se revela al pulsar U.</small></p></div></div><aside class="camp-dossier"><p class="camp-eyebrow">TU COMPAÑERO DE AVENTURA</p><h2 id="camp-name"></h2><p id="camp-role"></p><div class="camp-album-art"><canvas id="camp-portrait" width="300" height="240" role="img"></canvas><span id="camp-form-name"></span></div><p class="camp-form-prompt">ELIGE TU FORMA INICIAL</p><div class="camp-forms" role="group" aria-label="Elige la forma inicial de tu personaje">${[0,1,2,3,4].map(n=>`<button type="button" data-camp-form="${n}" aria-label="Ver forma ${n+1}"><canvas width="100" height="120" aria-hidden="true"></canvas><span class="camp-form-index">${n+1}</span><span class="camp-form-title" aria-hidden="true"></span></button>`).join('')}</div><p id="camp-resume-hint" aria-live="polite"></p><p id="camp-route"></p><dl id="camp-stats"></dl><div class="camp-talk" aria-live="polite"><p id="camp-line"></p></div><div class="camp-film-controls"><button type="button" id="camp-film">Ver su travesura</button><button type="button" id="camp-film-stop" hidden>Terminar escena</button></div><button type="button" id="camp-start">¡Vámonos de aventura! ↗</button><button type="button" id="camp-resume" hidden>Continuar partida guardada →</button></aside>`;
 menu.querySelector('.hero-stage').before(host);
 host.querySelector('.camp-scene').append(menu.querySelector('.hero-stage'));
 let railSize='',featuredPaintKey='';
const powers=doc.createElement('p');powers.id='camp-powers';host.querySelector('#camp-route').after(powers);const keepsake=doc.createElement('p');keepsake.id='camp-keepsake';powers.after(keepsake);
 let portraitKey="";
 let selected=menu.dataset.hero||'kilo',form=0,film=null,last=0,time=0,raf=0,view={scale:1,x:0};
 let cursor={x:CAMP_HEROES[selected].x,y:CAMP_HEROES[selected].y+40},target={...cursor};const keys=new Set();let walkSelectionLatched=false;
 const canvas=host.querySelector('#camp-canvas'),ctx=canvas.getContext('2d');
 let lastFormThumb=0;
 // V468: selección del Mundo 1 — una carta-portal por héroe enlazada a SU sala (sin islas en pareja).
 const w1opts=()=>{let counts={};try{const g={};loadWorld1Collect(g);counts=countsByHero(g);}catch(_){}return {seals:readWorld1Seals(),counts,keepsakes:readKeepsakes()};};
 let w1sel=null;try{w1sel=createWorld1Select({...w1opts(),start:selected});}catch(_){w1sel=null;}
 if(w1sel){host.querySelector('.camp-scene-heading span').textContent='EL OBSERVATORIO DE LAS DIEZ VOCES';host.querySelector('.camp-scene-heading strong').textContent='Elige tu historia';host.querySelector('.camp-instructions').textContent='Elige un capítulo y su forma inicial · reúne diez sellos';menu.dataset.selectorMode='world1-rooms';host.dataset.world='1';const caption=menu.querySelector('.family-grid-caption');if(caption)caption.textContent='ACCESO DIRECTO A LOS CAPÍTULOS';canvas.setAttribute('aria-label','Mundo 1: diez salas, una por héroe, y el Corazón de Ohana. Flechas para elegir, Intro para entrar.');}
 const w1enter=(r)=>{
  if(!r)return;
  if(r.card?.final){
   stopFilm();
   host.dataset.final='true';$('camp-name').textContent='El Corazón';$('camp-role').textContent='Diez guardianes · diez recuerdos · Quimera';$('camp-line').textContent=r.card.tagline;$('camp-start').textContent='Entrar en el Corazón →';
  }else if(r.card?.hero){
   if(r.action!=='enter'&&r.card.hero!==selected)selectHero(r.card.hero);
   else if(host.dataset.final==='true')update();
  }
  if(r.action==='enter'){
   globalThis.__ohanaWorld1Start=r.room;
   globalThis.__ohanaStartHero=selected;
   globalThis.__ohanaStartForm=form;
   onBegin();
  }
  else if(r.action==='locked'&&r.message)$('camp-line').textContent=r.message;
 };
 if(w1sel){
  canvas.addEventListener('pointerdown',e=>{const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top;canvas.focus({preventScroll:true});e.stopImmediatePropagation();const m=world1SelectPointer(w1sel,x,y,false);if(!m)return;const again=m.card.final||m.card.hero===selected;w1enter(again?world1SelectPointer(w1sel,x,y,true):m);},true);
  canvas.addEventListener('pointermove',e=>{const b=canvas.getBoundingClientRect(),index=w1sel.index;world1SelectPointer(w1sel,e.clientX-b.left,e.clientY-b.top,false);w1sel.index=index;});
  canvas.addEventListener('keydown',e=>{const r=world1SelectKey(w1sel,e.key);if(!r||r.action==='back')return;e.preventDefault();e.stopImmediatePropagation();w1enter(r);},true);
  addEventListener('focus',()=>{try{refreshWorld1Select(w1sel,w1opts());}catch(_){}});
 }const portrait=host.querySelector('#camp-portrait'),pc=portrait.getContext('2d');
 const scenery=doc.createElement('canvas');scenery.width=1400;scenery.height=660;island(scenery.getContext('2d'),0,true);
 const idleActors=new Map();
 const $=id=>host.querySelector('#'+id);
 function update(){host.dataset.final='false';const def=ROSTER.find(r=>r.id===selected),data=CAMP_HEROES[selected],f=def.forms[form];
 const previous=selected==='cat'?saveStore.read('cat'):null;
 const unlocked=previous?unlockedEvolution(previous):-1;
 host.dataset.resumeCheckpoint=String(!!previous);
 host.querySelector('.camp-form-prompt').textContent=previous?'ELIGE UNA EVOLUCIÓN DESBLOQUEADA PARA CONTINUAR':'ELIGE TU FORMA INICIAL';
 const selectedResume=globalThis.__ohanaResumeForm;
 const willResume=Number.isInteger(selectedResume)&&selectedResume>=0&&selectedResume<=unlocked?selectedResume:previous?.evo;
 $('camp-resume').hidden=!previous;
 if(previous){
  $('camp-resume').textContent='CONTINUAR · '+def.evoNames[willResume]+' →';
  $('camp-resume-hint').textContent='PARTIDA GUARDADA · '+def.evoNames[previous.evo]+' · '+(unlocked+1)+' de 5 formas desbloqueadas. Selecciona una de tus formas y pulsa CONTINUAR para retomar el capítulo sin perder XP.';
 }else $('camp-resume-hint').textContent='';
 $('camp-start').textContent=w1sel?'Entrar en su capítulo →':'¡Vámonos de aventura! ↗';
 $('camp-name').textContent=def.name;$('camp-role').textContent=w1sel?'Su capítulo · '+(def.identity?.title||'comienza como bebé'):data.role;$('camp-route').textContent=w1sel?('VENTAJA: '+def.identity?.strength+' · RETO: '+def.identity?.weakness):'Tu camino: '+data.route+'.';$('camp-form-name').textContent=def.evoNames[form];
 portrait.setAttribute('aria-label',def.evoNames[form]+' · personaje real');
 host.style.setProperty('--hero-accent',w1sel?.cards.find(c=>c.hero===selected)?.color||'#dfcc99');
 $('camp-stats').innerHTML=`<div><dt>Vida</dt><dd>${f.hp}</dd></div><div><dt>Velocidad</dt><dd>${f.speed}</dd></div><div><dt>Salto</dt><dd>${f.jump}</dd></div><div><dt>Saltos</dt><dd>${f.jumps}</dd></div><div><dt>Golpe H</dt><dd>${markAt(selected,form).dmg}</dd></div>`;
 for(const [i,node] of [...$('camp-stats').children].entries()){const values=[f.hp/360,f.speed/10,f.jump/20,f.jumps/5,markAt(selected,form).dmg/100];node.style.setProperty('--stat-fill',Math.max(4,Math.min(100,values[i]*100))+'%');}
 $('camp-keepsake').textContent=(readKeepsakes().includes(selected)?'A SALVO · ':'EN EL CORAZÓN · ')+KEEPSAKES[selected].name;
 $('camp-powers').textContent=def.abilities.map((id,i)=>['J','K','L'][i]+' · '+(abilityDef(id, selected)?.name||id)).join(' / ');
 for(const b of host.querySelectorAll('[data-camp-form]')){
  const i=Number(b.dataset.campForm);
  b.setAttribute('aria-pressed',String(i===form));
  b.setAttribute('aria-label',`Elegir forma ${i+1}: ${def.evoNames[i]}`);
  b.title=def.evoNames[i];
  b.dataset.resumeOwned=String(!!previous&&i<=unlocked);
  if(previous)b.title+=' · '+(i<=unlocked?'desbloqueada para CONTINUAR':'solo vista previa/nueva partida');
  const caption=b.querySelector('.camp-form-title');if(caption)caption.textContent=def.evoNames[i];
 }
 $('camp-line').textContent=selected==='stitcho'?(()=>{const m=stitchoMoment('selector',form,form);return '«'+m.line+'» — '+m.epithet+' · ✂ Alterna J→K→L: Costura de caos';})():selected==='ia'?(()=>{const m=iaMoment('selector',form,form);return '«'+m.line+'» · ◉─◉─◉ Hilo de pensamiento';})():selected==='cuerno'?(()=>{const m=cuernoMoment('selector',form+1,form);return '«'+m.line+'» — '+m.epithet+' · ∩ Alterna J·K·L: Compás del Alba';})():HERO_IDENTITY[selected].strength+' · '+HERO_IDENTITY[selected].weakness;host.dataset.hero=selected;host.dataset.form=String(form);
 }
 function stopFilm(){film=null;$('camp-film-stop').hidden=true;$('camp-film').hidden=false;}
 function choose(id,walk=false){if(!CAMP_HEROES[id])return;selected=id;form=0;stopFilm();
 // Keep keyboard focus and the Canvas portal selection in sync with the HTML hero cards.
 // V468 replaced paired islands with eleven cards; the old selector index could
 // still point at Dino after the player clicked Kilo, breaking ArrowRight.
 if(w1sel){const cardIndex=w1sel.cards.findIndex(card=>card.hero===id);if(cardIndex>=0){w1sel.index=cardIndex;w1sel.hover=-1;}}
 if(!walk){
  // Direct card/pointer selections must also relocate the firefly. Otherwise
  // the next arrow key starts from a stale character across the archipelago.
  cursor={x:CAMP_HEROES[id].x,y:CAMP_HEROES[id].y+40};
  target={...cursor};
  walkSelectionLatched=false;
 }update();}
 const selectHero=(id,walk=false)=>{choose(id,walk);select(id);};
 addEventListener('ohana-title-hero',e=>{if(e.detail.id!==selected||host.dataset.final==='true')choose(e.detail.id);});
 host.querySelector('.camp-forms').addEventListener('click',e=>{const b=e.target.closest('[data-camp-form]');if(b){form=Number(b.dataset.campForm);
  if(selected==='cat'){
   const saved=saveStore.read('cat');
   globalThis.__ohanaResumeForm=saved&&form<=unlockedEvolution(saved)?form:null;
   dispatchEvent(new Event('ohana-resume-form-change'));
  }
  update();}});
 $('camp-resume').onclick=()=>doc.getElementById('btn-continue')?.click();
 $('camp-film').onclick=()=>{film={id:selected,start:time};$('camp-line').textContent=campPresentation(selected,0).line;$('camp-film-stop').hidden=false;$('camp-film').hidden=true;};
 $('camp-film-stop').onclick=()=>{stopFilm();$('camp-line').textContent=CAMP_HEROES[selected].lines[0];};
 $('camp-start').onclick=()=>{
  globalThis.__ohanaStartHero=selected;
  globalThis.__ohanaStartForm=form;
  if(w1sel){
   const currentCard=w1sel.cards[w1sel.index];
   globalThis.__ohanaWorld1Start=(currentCard&&currentCard.room)?currentCard.room:('w1-'+selected);
   w1enter({action:'enter',room:globalThis.__ohanaWorld1Start,hero:selected,card:currentCard});
  }else onBegin();
 };
 function position(e){const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/view.scale+view.x,y:(e.clientY-r.top)/view.scale};}
 canvas.addEventListener('pointerdown',e=>{canvas.focus({preventScroll:true});const p=position(e),id=campNearest(p.x,p.y+35,100);if(id)selectHero(id);else target={x:Math.max(140,Math.min(1230,p.x)),y:Math.max(190,Math.min(540,p.y))};});
 canvas.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','w','a','s','d','W','A','S','D'].includes(e.key)){e.preventDefault();e.stopPropagation();if(!keys.size)walkSelectionLatched=false;keys.add(e.key.toLowerCase());}});
 canvas.addEventListener('keyup',e=>{keys.delete(e.key.toLowerCase());if(!keys.size)target={...cursor};});canvas.addEventListener('blur',()=>{keys.clear();walkSelectionLatched=false;target={...cursor};});
 function formStrip(t,reduce){
  if(selected!=='cat'||(lastFormThumb>0&&t-lastFormThumb<.13))return;
  lastFormThumb=t;
  for(const button of host.querySelectorAll('[data-camp-form]')){
   const cv=button.querySelector('canvas');if(!cv)continue;
   const i=Number(button.dataset.campForm),c=cv.getContext('2d');
   c.clearRect(0,0,cv.width,cv.height);
   c.save();c.translate(cv.width/2,107);
   c.scale([.78,.63,.70,.72,.53][i],[.78,.63,.70,.72,.53][i]);
   const def=ROSTER.find(r=>r.id==='cat');drawCharacter(c,campActor(def,i,i===form?'victory':'idle',92),{x:0,y:0},reduce?0:Math.round(t*60),{reduceMotion:reduce});
   c.restore();
  }
 }
 function paint(now){raf=0;if(!menuPaintAllowedInDocument(doc)){last=0;return;}if(last&&now-last<50){raf=requestAnimationFrame(paint);return;}
 if(!last&&w1sel){refreshWorld1Select(w1sel,w1opts());update();if(w1sel.cards[w1sel.index]?.final)w1enter({action:'move',card:w1sel.cards[w1sel.index]});}
 const dt=last?Math.min(.08,(now-last)/1000):0;last=now;time+=dt;const reduce=reducedMotion(),width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);
 if(canvas.width!==Math.round(width*dpr)||canvas.height!==Math.round(height*dpr)){canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);}
 const desired=campViewport(width,height,selected);view.scale=desired.scale;view.x=reduce?desired.x:view.x+(desired.x-view.x)*Math.min(1,dt*5);
 if(keys.size&&!walkSelectionLatched){const dx=(keys.has('arrowright')||keys.has('d')?1:0)-(keys.has('arrowleft')||keys.has('a')?1:0),dy=(keys.has('arrowdown')||keys.has('s')?1:0)-(keys.has('arrowup')||keys.has('w')?1:0);target={x:Math.max(140,Math.min(1230,cursor.x+dx*200)),y:Math.max(190,Math.min(540,cursor.y+dy*200))};}
 const distance=Math.hypot(target.x-cursor.x,target.y-cursor.y),step=Math.min(distance,dt*250);if(distance){cursor.x+=(target.x-cursor.x)/distance*step;cursor.y+=(target.y-cursor.y)/distance*step;}
 const near=campNearest(cursor.x,cursor.y-35,72);
 if(near&&near!==selected&&!walkSelectionLatched&&(keys.size>0||distance<20)){
  selectHero(near,true);
  if(keys.size){walkSelectionLatched=true;target={...cursor};}
 }
 formStrip(time,reduce);
 if(w1sel){ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);drawWorld1Select(ctx,width,height,reduce?0:time*60,w1sel,{reduceMotion:reduce,previewForm:form,drawActor:(c,hero,x,y,sc,acting={})=>{const actorTime=Math.floor(time*60+(acting.animationOffset||0));const d=ROSTER.find(r=>r.id===hero);if(!d)throw Error('hero');c.save();c.translate(x,y);const pose=!acting.miniature&&film?.id===hero?campPresentation(hero,time-film.start).pose:acting.pose||'idle';const actor=campActor(d,acting.form??0,pose,Math.max(28,sc*64));actor._theatreHQ=sc*64>150;if(acting.performance)actor._kiloPerformance={kind:acting.performance,time:actorTime/60};drawCharacter(c,actor,{x:0,y:0},reduce?0:actorTime,{reduceMotion:reduce});c.restore();}});
 // Publish the form only after the visible Canvas has actually painted it.
 // Update attributes on selection/form changes, never on every animation tick.
 const featured=w1sel.cards[w1sel.index],paintKey=(featured?.hero||'final')+':'+form;
 if(featuredPaintKey!==paintKey){featuredPaintKey=paintKey;canvas.dataset.paintedHero=featured?.hero||'final';canvas.dataset.paintedForm=String(form);}
 // World 1 portal hit targets use the actual viewport rectangle of the Canvas.
 // CSS ancestors may flex, clip or reposition the stage on mobile; absolute
 // hitboxes inside the title shell previously ended up behind that shell.
 // Fixed, viewport-aligned native buttons preserve real touch/mouse/keyboard
 // activation without synthesizing clicks or bypassing accessibility.
 // The canvas and HTML hit-targets share one positioned stage.
 // Fixed buttons drift when an ancestor is transformed. Clicks on Dino's
 // painted portal could otherwise activate an unrelated hero.
 const bounds=canvas.getBoundingClientRect(),
   sx=bounds.width/Math.max(1,width),sy=bounds.height/Math.max(1,height);
 // The buttons' containing block is not guaranteed to start at the Canvas
 // origin: nested title layers can be positioned independently on phones.
 // Map the actual painted rectangle into each button's real offsetParent.
 const geometryKey=[bounds.left,bounds.top,bounds.width,bounds.height,width,height]
   .map(n=>Math.round(n*2)/2).join(':');
 if(railSize!==geometryKey){
  railSize=geometryKey;
  for(const button of menu.querySelectorAll('.char-card')){
   const cardIndex=w1sel.cards.findIndex(c=>c.hero===button.dataset.id),r=w1sel.rects[cardIndex];
   if(!r)continue;
   const anchor=button.offsetParent||host.querySelector('.camp-scene');
   const parentBounds=anchor.getBoundingClientRect();
   const x=bounds.left+r.x*sx-parentBounds.left-(anchor.clientLeft||0);
   const y=bounds.top+r.y*sy-parentBounds.top-(anchor.clientTop||0);
   const w=r.w*sx,h=Math.max(44,r.h*sy);
   // Inline important wins over legacy carousel CSS and always follows the
   // visible Canvas, regardless of viewport, wrapping or a scrolling title.
   for(const [key,value] of Object.entries({x,y,w,h}))button.style.setProperty('--hit-'+key,value+'px');
   button.style.setProperty('position','absolute','important');
   for(const [name,value] of Object.entries({left:x,top:y,width:w,height:h}))
     button.style.setProperty(name,value+'px','important');
   button.style.setProperty('pointer-events','auto','important');
  }
 }

 }
 else{ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);ctx.scale(view.scale,view.scale);ctx.translate(-view.x,0);ctx.drawImage(scenery,0,0);
 for(const def of ROSTER){const p=CAMP_HEROES[def.id],hot=def.id===selected,beat=film?.id===def.id?campPresentation(def.id,time-film.start):null;
 ellipse(ctx,p.x,p.y+4,hot?50:35,12,hot?'#fff5c066':'#425f5029');
 const pair=film?pairedScene(def.id,selected,time-film.start):null;
 const pose=pair?.pose||beat?.pose||'idle';let x=p.x+(reduce?0:pair?.dx||0),y=p.y+(reduce?0:pair?.dy||0);
 if(beat&&!reduce){const phase=(time-film.start)%4;if(pose==='run')x+=Math.sin(phase*Math.PI/2)*30;if(pose==='jump')y-=Math.sin(phase*Math.PI/4)*35;}
 prop(ctx,def.id,x,y,time,!!beat||!!pair,reduce);
 if(hot||pair){ctx.save();ctx.translate(x,y);const actor=campActor(def,hot?form:1,pose,94);if(def.id==='kilo'){actor._kiloPerformance=pair?.performance||{kind:'dance',time};if(reduce)actor._kiloPerformance={...actor._kiloPerformance,time:3.5};}drawCharacter(ctx,actor,{x:0,y:0},reduce?0:Math.floor(time*60),{reduceMotion:reduce});ctx.restore();}
 else {
  let cached=idleActors.get(def.id);
  if(!cached){const image=doc.createElement('canvas');image.width=220;image.height=190;cached={image,at:-Infinity,reduce};idleActors.set(def.id,cached);}
  if(time-cached.at>.35||cached.reduce!==reduce){const c=cached.image.getContext('2d');c.clearRect(0,0,220,190);c.save();c.translate(110,155);drawCharacter(c,campActor(def,1,'idle',84),{x:0,y:0},reduce?0:Math.floor(time*60),{reduceMotion:reduce});c.restore();cached.at=time;cached.reduce=reduce;}
  ctx.drawImage(cached.image,x-110,y-155);
 }
 label(ctx,def.name,p.x,p.y+32,hot?19:16,hot?'#4d3e46':'#475e5c');if(hot){label(ctx,'▼',p.x,p.y-110,18,'#fff5c2');}
 }
 ellipse(ctx,cursor.x,cursor.y,reduce?8:8+Math.sin(time*6),8,'#fff4b9');ellipse(ctx,cursor.x-10,cursor.y-4,7,3,'#f3f9e6aa');ellipse(ctx,cursor.x+10,cursor.y-4,7,3,'#f3f9e6aa');
}
 if(portraitKey!==selected+":"+form){portraitKey=selected+":"+form;
 const def=ROSTER.find(r=>r.id===selected);pc.clearRect(0,0,300,240);ellipse(pc,150,206,65,12,'#ae9de32b');pc.save();pc.translate(150,207);const portraitActor=campActor(def,form,film?campPresentation(selected,time-film.start).pose:'idle',140);if(def.id==='kilo')portraitActor._kiloPerformance=reduce?{kind:'relic',time:3.5}:film?pairedScene('kilo',selected,time-film.start)?.performance:{kind:'dance',time};drawCharacter(pc,portraitActor,{x:0,y:0},reduce?0:Math.floor(time*60),{reduceMotion:reduce});pc.restore();}
 if(film){const beat=campPresentation(selected,time-film.start);if($('camp-line').textContent!==beat.line)$('camp-line').textContent=beat.line;if(beat.done)$('camp-film-stop').click();}
 raf=requestAnimationFrame(paint);
 }
 function wake(){if(!raf&&menuPaintAllowedInDocument(doc))raf=requestAnimationFrame(paint);}
 const observer=new MutationObserver(()=>{if(!menuPaintAllowedInDocument(doc)){keys.clear();last=0;}wake();});observer.observe(doc.body,{attributes:true,attributeFilter:['class']});doc.addEventListener('visibilitychange',wake);update();wake();
 return {choose:selectHero,destroy(){observer.disconnect();cancelAnimationFrame(raf);host.remove();}};
}
