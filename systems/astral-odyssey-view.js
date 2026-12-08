import {ASTRAL_PATHS,ASTRAL_MISSIONS,astralMission,astralProgress} from './astral-odyssey.js';
export function mountAstralMap(root,expedition,{onSelect,onGuide}={}){
 const doc=root.ownerDocument;let selected=null,busy=false;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 root.innerHTML='<header class="astral-mast"><span>V900 · ASTRAL ODYSSEY</span><strong>La familia de las estrellas</strong><p>Tres caminos, una constelación. El progreso de esta expedición dura mientras mantienes abierta la página.</p><progress max="10" value="0" aria-label="Misiones cumplidas"></progress><output aria-live="polite"></output></header><div class="astral-paths"></div><div class="astral-final"></div><div class="astral-selection"></div><div class="astral-actions"><button type="button" data-astral-free>Volver a batalla libre</button><button type="button" data-astral-guide>Ver una demostración táctica</button></div><p class="astral-note" role="status"></p>';
 const $=s=>root.querySelector(s),note=$('.astral-note');
 function button(m){
  const state=expedition.status(m.id),b=el('button','astral-node');
  b.type='button';b.dataset.mission=m.id;b.dataset.complete=String(state.completed);b.disabled=busy||!state.available;
  b.setAttribute('aria-pressed',String(selected===m.id));
  b.append(el('span','astral-glyph',state.completed?'✦':state.available?'◈':'○'),el('strong','',m.name),el('small','',state.completed?'Cumplida':state.available?'Disponible':'Bloqueada'));
  if(!state.available)b.title='Completa '+m.requires.map(id=>astralMission(id).name).join(', ');
  return b;
 }
 function render(){
  const s=expedition.summary();$('.astral-mast progress').value=s.completed;$('.astral-mast output').textContent=s.completed+'/10 misiones · '+(s.zenith?'Constelación completa':'Cénit '+(expedition.available('zenith')?'disponible':'cerrado'));
  const focus=doc.activeElement?.dataset?.mission;
  $('.astral-paths').replaceChildren(...ASTRAL_PATHS.map(p=>{
   const lane=el('section','astral-lane');lane.style.setProperty('--astral-color',p.color);
   lane.append(el('h3','',p.glyph+' '+p.name),el('p','',p.subtitle),...ASTRAL_MISSIONS.filter(m=>m.path===p.id).map(button));return lane;
  }));
  $('.astral-final').replaceChildren(el('span','astral-convergence','Los tres caminos convergen'),button(astralMission('zenith')));
  const m=astralMission(selected),panel=$('.astral-selection');panel.replaceChildren();
  if(m){
   const status=expedition.status(m.id);panel.append(el('strong','',m.name),el('p','',m.subtitle));
   const list=el('ul','');for(const g of m.goals)list.append(el('li','',g.label+' · '+g.target));panel.append(list,el('small','',status.attempts+' intentos de expedición · '+(status.completed?'recibo ganado en '+(status.receipt.ticks/60).toFixed(1)+' s':'sin recibo todavía')));
  }else panel.append(el('p','','Selecciona una estrella disponible para preparar su misión.'));
  $('[data-astral-free]').disabled=busy||!selected;$('[data-astral-guide]').disabled=busy||!selected;
  if(focus){const next=[...root.querySelectorAll('[data-mission]')].find(b=>b.dataset.mission===focus);if(next&&!next.disabled)next.focus({preventScroll:true});}
 }
 function choose(id,notify=true){
  if(busy||id!==null&&!expedition.available(id))return false;
  selected=id;note.textContent='';render();if(notify)onSelect?.(id);return true;
 }
 const click=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.mission)choose(b.dataset.mission);
  else if(b.hasAttribute('data-astral-free'))choose(null);
  else if(b.hasAttribute('data-astral-guide'))onGuide?.(selected);
 };
 root.addEventListener('click',click);render();
 return {choose,selected:()=>selected,busy(value){busy=!!value;render();},refresh:render,note(value){note.textContent=value;},destroy(){root.removeEventListener('click',click);}};
}
export function renderAstralGoals(root,mission,run,mode){
 root.hidden=!mission;if(!mission)return;
 const goals=astralProgress(mission,run),doc=root.ownerDocument;
 const label=mode==='demo'?'DEMOSTRACIÓN · no otorga estrellas':mode==='mission'?'MISIÓN ACTIVA':'OBJETIVOS DE MISIÓN';
 const signature=JSON.stringify([mission.id,label,goals.map(g=>g.value)]);if(root.dataset.signature===signature)return;root.dataset.signature=signature;
 root.replaceChildren();
 const h=doc.createElement('strong');h.textContent=label+' · '+mission.name;root.append(h);
 for(const g of goals){const row=doc.createElement('div'),text=doc.createElement('span'),bar=doc.createElement('progress');row.className='astral-goal';text.textContent=g.label+' · '+g.value+'/'+g.target+(g.done?' ✓':'');bar.max=g.target;bar.value=Math.min(g.value,g.target);bar.setAttribute('aria-label',g.label);row.append(text,bar);root.append(row);}
}
