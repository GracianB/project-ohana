// Optional compass for the authored sanctuary. Pure route planning; no grants.
const secret=(g,id)=>Array.isArray(g?.secrets?.['w1-cat'])&&g.secrets['w1-cat'].includes('w1-cat-garden-'+id);
const done=g=>g?.world1?.stations?.filter(s=>s.done).length||0;
const room=g=>g?.roomDef?.michiSanctuary;
const found=g=>new Set(g?.world1Collect?.rooms?.cat?.found||[]);
const finite=(x,y)=>Number.isFinite(x)&&Number.isFinite(y);

export function memoryZone(zones,x,y){
 if(!finite(x,y))return null;
 const matches=(zones||[]).filter(z=>x>=z.x&&x<z.x+z.w&&y>=z.y&&y<=z.y+z.h);
 return matches.sort((a,b)=>Math.abs(a.floor-y)-Math.abs(b.floor-y)||a.id.localeCompare(b.id))[0]||null;
}
function currentZone(g){
 const p=g?.player,zones=room(g)?.zones||[];
 if(!p||!finite(p.x,p.y))return null;
 const x=p.x+(p.w||0)/2,foot=p.y+(p.h||0);
 return memoryZone(zones,x,foot)||zones.filter(z=>x>=z.x&&x<z.x+z.w)
  .sort((a,b)=>Math.abs(a.floor-foot)-Math.abs(b.floor-foot))[0]||null;
}
function open(g,a){return !a.exit&&done(g)>=(a.need||0)&&(!a.hiddenBy||secret(g,a.hiddenBy));}
function routes(g,source){
 const r=room(g),map=new Map();
 if(!r||!source)return map;
 map.set(source.id,{hops:0,first:null});
 const queue=[source.id];
 while(queue.length){
  const id=queue.shift(),parent=map.get(id);
  for(const a of r.passages){
   if(!open(g,a)||memoryZone(r.zones,a.x,a.floor)?.id!==id)continue;
   const dest=memoryZone(r.zones,a.toX,a.toFloor);
   if(!dest||map.has(dest.id))continue;
   map.set(dest.id,{hops:parent.hops+1,first:parent.first||a});queue.push(dest.id);
  }
 }
 return map;
}

export function michiGuideAvailable(g){
 return !!room(g)&&g.roomId==='w1-cat'&&g.player?.id==='cat'&&!g.onlineAdventure&&!g.onlineVersus&&
  g.world1?.sealed===true&&found(g).size>=25&&found(g).size<100;
}
export function michiMemoryRegions(g){
 const r=room(g);if(!r)return [];
 const have=found(g),rows=[];
 for(const z of r.zones){
  const items=r.memories.filter(m=>memoryZone(r.zones,m.x,m.y)?.id===z.id);
  if(!items.length)continue;
  const count=items.filter(m=>have.has(m.id)).length;
  const unlocked=!z.secret||count>0||r.passages.some(a=>open(g,a)&&memoryZone(r.zones,a.toX,a.toFloor)?.id===z.id);
  rows.push({id:z.id,label:unlocked?z.name:'Escondite sin descubrir',found:count,total:items.length,unlocked});
 }
 return rows;
}
function waypoint(step,label,kind,targetId){
 return {x:step.x,y:step.floor-35,label:step.label,action:(step.walkThrough?'Sigue el sendero':'E / Usar')+' · '+label,
  guide:true,kind,targetId,passage:step.id};
}

export function michiMemoryObjective(g){
 if(!g?.world1CollectUI?.michiGuide||!michiGuideAvailable(g)||g.player.dead)return null;
 const r=room(g),source=currentZone(g);if(!source)return null;
 const have=found(g),reachable=routes(g,source);
 const p=g.player,x=p.x+p.w/2,y=p.y+p.h/2;
 const candidates=[];
 for(const m of r.memories){
  if(have.has(m.id))continue;
  const zone=memoryZone(r.zones,m.x,m.y),path=zone&&reachable.get(zone.id);
  if(!path)continue;
  const first=path.first;
  const cost=path.hops*10000+(first?Math.abs(first.x-x)+Math.abs(first.floor-y):Math.abs(m.x-x)+Math.abs(m.y-y)*1.6);
  candidates.push({m,zone,path,cost});
 }
 candidates.sort((a,b)=>a.cost-b.cost||a.m.id-b.m.id);
 const chosen=candidates[0];
 if(chosen){
  const {m,zone,path}=chosen;
  if(path.first)return waypoint(path.first,'Recuerdos pendientes · '+zone.name,'passage',m.id);
  return {x:m.x,y:m.y,label:'Recuerdo '+(m.id+1)+'/100',action:'Acércate a la luz · '+zone.name,
   guide:true,kind:'memory',targetId:m.id};
 }
 // Secret destinations remain gated by the real garden interactions. When
 // no accessible memory remains, point at the mechanism, never the secret.
 for(const id of ['hush','wind']){
  if(secret(g,id))continue;
  const gated=r.passages.find(a=>a.hiddenBy===id);
  const targetZone=gated&&memoryZone(r.zones,gated.toX,gated.toFloor);
  if(!targetZone||!r.memories.some(m=>!have.has(m.id)&&memoryZone(r.zones,m.x,m.y)?.id===targetZone.id))continue;
  const mechanism=r.garden?.mechanisms?.find(q=>q.id===id);
  const zone=mechanism&&memoryZone(r.zones,mechanism.x,mechanism.floor);
  const path=zone&&reachable.get(zone.id);
  if(!path)continue;
  if(path.first)return waypoint(path.first,'Busca una pista del jardín','unlock',null);
  return {x:mechanism.x,y:mechanism.floor-35,label:mechanism.label,
   action:mechanism.action||'E / Usar · Descubre un camino',guide:true,kind:'unlock',targetId:null};
 }
 return null;
}
