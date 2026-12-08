import {validRaceSplits} from './nacar-race.js';
// Read-only view of the current saved ocean expedition; never grants progress.
import {WORLD1_ROOMS} from './world1-rooms.js';
const room=WORLD1_ROOMS['w1-nacar'];
const list=v=>Array.isArray(v)?v:[];
export function oceanJournal(save){
 const keys=new Set(list(save?.secrets?.[room.id]).filter(k=>typeof k==='string'));
 const discovered=id=>keys.has('w1-nacar-discovery-'+id);
 const stations=new Set(list(save?.world1Stations?.[room.id]));
 const pearls=room.seal.stations.map(s=>({id:s.id,name:s.name,heard:stations.has(s.id)}));
 const sealed=keys.has('w1-nacar-home');
 const echoes=room.discoveries.filter(d=>d.kind==='echo').map(d=>({
  id:d.id,heard:discovered(d.id),available:!d.requires||discovered(d.requires),
  name:discovered(d.id)||!d.requires||discovered(d.requires)?d.name:'Eco oculto',
  line:discovered(d.id)?d.line:null
 }));
 const routes=room.swimRoutes.map(r=>{
  const available=!r.afterVictory||sealed;
  const completed=available&&discovered('course-'+r.id);
  const t=save?.nacarTimes?.[r.id];
  const best=completed&&Number.isInteger(t)&&t>0&&t<r.limit?t:null;
  return {id:r.id,name:r.name,available,completed,gold:completed&&discovered('course-'+r.id+'-gold')&&(best===null||best<=r.fast),
   best,splits:validRaceSplits(save?.nacarSplits?.[r.id],r,best),ringCount:r.rings.length,limit:r.limit,fast:r.fast};
 });
 const shortcuts=room.discoveries.filter(d=>d.kind==='shortcut'&&d.requires).map(d=>({id:d.id,name:d.name,available:discovered(d.requires)}));
 const refuges=room.discoveries.filter(d=>d.kind==='refuge').map(d=>({id:d.id,name:d.name,used:discovered(d.id)}));
 const count=(arr,key)=>arr.filter(v=>v[key]).length;
 return {hasSave:!!save,sealed,pearls,echoes,routes,shortcuts,refuges,
  counts:{pearls:count(pearls,'heard'),echoes:count(echoes,'heard'),routes:count(routes,'completed'),gold:count(routes,'gold'),shortcuts:count(shortcuts,'available'),refuges:count(refuges,'used')}};
}
export function oceanTime(ticks){
 if(!Number.isInteger(ticks)||ticks<1)return 'Sin marca';
 return (ticks/60).toFixed(1).replace('.',',')+' s';
}

export function paintOceanJournal(root,save){
 const data=oceanJournal(save),doc=root.ownerDocument;
 const make=(tag,text,className)=>{const el=doc.createElement(tag);if(text!=null)el.textContent=text;if(className)el.className=className;return el;};
 root.replaceChildren();
 root.append(make('p',data.hasSave?(data.sealed?'Anémona vencida · la marea está a salvo.':'Tu partida guardada · la expedición continúa.'):'Aún no tienes una partida guardada. Aquí aparecerán tus hallazgos reales.','ocean-journal-intro'));
 const section=(title,rows)=>{const block=make('section',null,'ocean-journal-section');block.append(make('h3',title));const ul=make('ul');for(const row of rows){const li=make('li');li.append(make('strong',row.title),make('span',row.status));if(row.detail)li.append(make('small',row.detail));ul.append(li);}block.append(ul);root.append(block);};
 section('Perlas · '+data.counts.pearls+'/'+data.pearls.length,data.pearls.map(p=>({title:p.name,status:p.heard?'Escuchada':'Pendiente'})));
 section('Ecos · '+data.counts.echoes+'/'+data.echoes.length,data.echoes.map(e=>({title:e.name,status:e.heard?'Descubierto':e.available?'Por descubrir':'Bloqueado',detail:e.line})));
 section('Rutas · '+data.counts.routes+'/'+data.routes.length+' · '+data.counts.gold+' de oro',data.routes.map(r=>({title:r.name,status:!r.available?'Tras vencer a Anémona':r.gold?'Oro · '+oceanTime(r.best):r.completed?'Completada · '+oceanTime(r.best):'Pendiente',detail:r.ringCount+' aros · objetivo oro '+oceanTime(r.fast)+(r.splits?' · Parciales: '+r.splits.map((v,i)=>'A'+(i+1)+' '+oceanTime(v)).join(' / '):'')})));
 section('Corrientes desbloqueables',data.shortcuts.map(s=>({title:s.name,status:s.available?'Abierta':'Bloqueada'})));
 section('Refugios',data.refuges.map(s=>({title:s.name,status:s.used?'Luz utilizada':'Luz disponible'})));
 return data;
}
