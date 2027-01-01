import {ASTRAL_PATHS,ASTRAL_MISSIONS,astralMission,astralProgress,createAstralPassportVerifier,ASTRAL_PASSPORT_LIMIT,createAstralEchoVerifier,ASTRAL_ECHO_LIMIT,ASTRAL_GUEST_CAPACITY} from './astral-odyssey.js';
export function mountAstralMap(root,expedition,{onSelect,onGuide,onRace,onImportBusy,onProgress}={}){
 const doc=root.ownerDocument,win=doc.defaultView;let selected=null,busy=false,importing=false,disposed=false,verifier=null,raf=0;
 const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 root.innerHTML='<header class="astral-mast"><span>V902 · Ecos viajeros</span><strong>La familia de las estrellas</strong><p>Tres caminos, una constelación. Las estrellas se guardan en este navegador y se verifican al cargar. El pasaporte también permite llevarlas en un archivo local.</p><progress max="10" value="0" aria-label="Misiones cumplidas"></progress><output aria-live="polite"></output></header><div class="astral-paths"></div><div class="astral-final"></div><div class="astral-selection"></div><div class="astral-actions"><button type="button" data-astral-free>Volver a batalla libre</button><button type="button" data-astral-guide>Ver una demostración táctica</button></div><section class="astral-race"><strong>Duelo de ecos</strong><p>Persigue la silueta violeta. Solo tus acciones cuentan para ganar la estrella.</p><div class="astral-actions"><button type="button" data-race="guide">Competir con la guía</button><button type="button" data-race="best"></button></div><details class="astral-echo"><summary>Ecos viajeros · desafía a otra persona</summary><p>Comparte tu mejor intento en un archivo. Guarda hasta cinco rivales por misión, ordenados por tiempo. Los ecos se verifican, no conceden estrellas y solo viven en esta sesión.</p><div class="astral-actions"><button type="button" data-echo-export>Compartir mi marca</button><label class="astral-file-label">Importar eco<input type="file" accept=".json,application/json" data-echo-import></label><label class="astral-guest-picker">Clasificación de ecos<select data-echo-select aria-label="Elegir eco invitado"></select></label><p data-echo-comparison></p><button type="button" data-race="guest">Competir con eco invitado</button><button type="button" data-echo-remove>Retirar eco</button></div><p data-echo-status role="status"></p></details></section><p class="astral-note" role="status"></p><details class="astral-passport"><summary>Pasaporte de la constelación</summary><p>Guarda únicamente las entradas de tus misiones cumplidas. La importación reconstruye cada recibo antes de incorporarlo; no modifica la campaña.</p><div class="astral-actions"><button type="button" data-astral-export>Guardar pasaporte</button><label class="astral-file-label">Restaurar pasaporte<input type="file" accept=".json,application/json" data-astral-import></label></div><p data-astral-file-status role="status"></p></details>';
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
   const list=el('ul','');for(const g of m.goals)list.append(el('li','',g.label+' · '+g.target));panel.append(list,el('small','',status.attempts+' intentos de expedición · '+(status.completed?(status.receipt.origin==='passport'?'recibo verificado en ':'recibo ganado en ')+(status.receipt.ticks/60).toFixed(1)+' s':'sin recibo todavía')));
  }else panel.append(el('p','','Selecciona una estrella disponible para preparar su misión.'));
  $('[data-astral-free]').disabled=busy||!selected;$('[data-astral-guide]').disabled=busy||!selected;
  const best=expedition.best(selected),personal=$('[data-race="best"]');
  $('.astral-race').hidden=!m;
  $('[data-race="guide"]').disabled=busy||!m;
  personal.disabled=busy||!best;
  personal.textContent=best?'Batir mi marca · '+(best.length/60).toFixed(2)+' s':'Sin marca en esta sesión';
  const guest=expedition.guest(selected),guestButton=$('[data-race="guest"]'),picker=$('[data-echo-select]'),list=expedition.guestList(selected);
  picker.replaceChildren(...list.map((entry,i)=>{
   const o=el('option','', (i+1)+'. Eco '+entry.key+' · '+(entry.ticks/60).toFixed(2)+' s');o.value=String(entry.key);return o;
  }));
  if(guest)picker.value=String(guest.key);
  picker.disabled=busy||!list.length;
  const delta=guest&&best?best.length-guest.ticks:null;
  $('[data-echo-comparison]').textContent=list.length+'/'+ASTRAL_GUEST_CAPACITY+' ecos · '+(delta===null?'Aún sin comparación personal':delta===0?'Empate con tu marca':(Math.abs(delta)/60).toFixed(2)+' s '+(delta>0?'por detrás del eco':'por delante del eco'));
  guestButton.disabled=busy||!guest;guestButton.textContent=guest?'Competir con eco invitado · '+(guest.ticks/60).toFixed(2)+' s':'Sin eco invitado para esta misión';
  $('[data-echo-export]').disabled=busy||!best;$('[data-echo-import]').disabled=busy;$('[data-echo-remove]').disabled=busy||!guest;
  $('[data-astral-export]').disabled=busy||!s.completed;$('[data-astral-import]').disabled=busy;
  if(focus){const next=[...root.querySelectorAll('[data-mission]')].find(b=>b.dataset.mission===focus);if(next&&!next.disabled)next.focus({preventScroll:true});}
 }
 function choose(id,notify=true){
  if(busy||id!==null&&!expedition.available(id))return false;
  selected=id;note.textContent='';render();if(notify)onSelect?.(id);return true;
 }
 const click=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.dataset.mission)choose(b.dataset.mission);
  else if(b.dataset.race)onRace?.(selected,b.dataset.race);
  else if(b.hasAttribute('data-echo-remove')){
   if(expedition.removeEcho(selected))$('[data-echo-status]').textContent='Eco retirado.';render();
  }
  else if(b.hasAttribute('data-echo-export')){
   const echo=expedition.exportEcho(selected);if(!echo)return;
   const url=win.URL.createObjectURL(new win.Blob([JSON.stringify(echo)],{type:'application/json'}));
   const a=el('a');a.href=url;a.download='ohana-echo-'+echo.id+'.json';doc.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),2000);
   $('[data-echo-status]').textContent='Eco preparado · '+astralMission(echo.id).name+'.';
  }
  else if(b.hasAttribute('data-astral-free'))choose(null);
  else if(b.hasAttribute('data-astral-guide'))onGuide?.(selected);
  else if(b.hasAttribute('data-astral-export')){
   const url=win.URL.createObjectURL(new win.Blob([JSON.stringify(expedition.passport())],{type:'application/json'}));
   const a=el('a');a.href=url;a.download='ohana-astral-passport.json';doc.body.append(a);a.click();a.remove();win.setTimeout(()=>win.URL.revokeObjectURL(url),2000);
   $('[data-astral-file-status]').textContent='Pasaporte preparado · '+expedition.summary().completed+' misiones.';
  }
 };
 const file=$('[data-astral-import]'),echoFile=$('[data-echo-import]'),picker=$('[data-echo-select]');
 const selectGuest=()=>{if(!busy&&expedition.selectEcho(selected,Number(picker.value)))render();};
 let fileStatus=$('[data-astral-file-status]'),activeFile=file;
 const done=text=>{if(disposed)return;importing=false;busy=false;verifier=null;activeFile.value='';fileStatus.textContent=text;onImportBusy?.(false);render();};
 const change=async(event)=>{
  const input=event.currentTarget,echo=input===echoFile;
  const selectedFile=input.files?.[0];if(!selectedFile||busy||disposed)return;
  activeFile=input;fileStatus=$(echo?'[data-echo-status]':'[data-astral-file-status]');
  importing=true;busy=true;onImportBusy?.(true);render();fileStatus.textContent=echo?'Verificando el eco…':'Verificando el pasaporte…';
  try{
   if(selectedFile.size>(echo?ASTRAL_ECHO_LIMIT:ASTRAL_PASSPORT_LIMIT))throw Error('Archivo demasiado grande.');
   const json=await selectedFile.text();if(disposed)return;
   verifier=echo?createAstralEchoVerifier(json):createAstralPassportVerifier(json);
   const batch=()=>{
    raf=0;if(disposed||!importing)return;
    try{
     const r=verifier.step(360);
     if(!r.done){fileStatus.textContent='Reconstruyendo '+r.processed+'/'+r.total+' entradas…';raf=win.requestAnimationFrame(batch);return;}
     if(echo){
      const guest=expedition.importEcho(r.token);
      done('Eco verificado · '+astralMission(guest.id).name+' · '+(guest.ticks/60).toFixed(2)+' s. No otorga estrellas.');
      if(expedition.available(guest.id))choose(guest.id);
      else fileStatus.textContent+=' Se podrá competir al desbloquear la misión.';
     }else{
      const added=expedition.restoreVerified(r.token);done('Pasaporte verificado · '+added+' nuevas estrellas restauradas. Las anteriores se conservan.');onProgress?.();
     }
    }catch(error){done((echo?'Eco':'Pasaporte')+' rechazado · '+error.message);}
   };
   raf=win.requestAnimationFrame(batch);
  }catch(error){done((echo?'Eco':'Pasaporte')+' rechazado · '+error.message);}
 };
 root.addEventListener('click',click);file.addEventListener('change',change);echoFile.addEventListener('change',change);picker.addEventListener('change',selectGuest);render();
 return {choose,selected:()=>selected,busy(value){busy=!!value||importing;render();},refresh:render,note(value){note.textContent=value;},destroy(){disposed=true;verifier?.cancel();win.cancelAnimationFrame(raf);root.removeEventListener('click',click);file.removeEventListener('change',change);echoFile.removeEventListener('change',change);picker.removeEventListener('change',selectGuest);}};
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
