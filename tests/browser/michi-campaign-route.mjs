// Physical Michi chapter pilot routing. Pure planning over authored passage IDs.
// The caller must walk to the selected arch and press the REAL E key.
// Never writes to a game object, grants a farol or teleports the actor.
export const MICHI_FAROL_ZONES=Object.freeze(['court','crypt','maze','canopy','gallery']);
const zoneAt=(zones,x,floor)=>zones.find(z=>x>=z.x&&x<z.x+z.w&&(Number.isFinite(z.y)?floor>=z.y&&floor<=z.y+z.h:Math.abs(z.floor-floor)<6))?.id||null;
export function michiNextPassage(room,source,target,lit=0,sealed=false,echoes=0){
 const r=room?.michiSanctuary;
 if(!r||!source||!target||source===target)return null;
 // Once all five faroles are lit, the authored court-arena trail is the
 // shortest physical route to the guardian. Prefer it over the maze return
 // edge, which otherwise creates a court → maze → court planning cycle.
 if(target==='arena'){
  const direct=r.passages.find(a=>a.id==='court-arena'&&source==='court'&&a.need<=lit);
  if(direct)return direct;
 }
 const q=[{zone:source,first:null}],visited=new Set();
 while(q.length){
  const node=q.shift();if(visited.has(node.zone))continue;visited.add(node.zone);
  if(node.zone===target)return node.first;
  for(const a of r.passages){
   if(a.need>lit||a.exit&&(!sealed||echoes<3))continue;
   if(zoneAt(r.zones,a.x,a.floor)!==node.zone)continue;
   const dest=zoneAt(r.zones,a.toX,a.toFloor);
   if(dest&&!visited.has(dest))q.push({zone:dest,first:node.first||a});
  }
 }
 return null;
}
export function michiZoneAtArrival(room,passage){
 return zoneAt(room.michiSanctuary.zones,passage.toX,passage.toFloor);
}
export function michiShouldDescendToEcho(player,node,targetX,maxApproach=700){
 if(!player||!node||!Number.isFinite(targetX)||!Number.isFinite(maxApproach))return false;
 const centerX=player.x+player.w/2,centerY=player.y+player.h/2;
 return Math.abs(centerX-targetX)<maxApproach&&centerY<node.y-20;
}
export function michiShouldDescendForWalkThrough(player,passage,targetX,targetFloor=passage?.toFloor??passage?.floor){
 if(!player||!passage?.walkThrough||!Number.isFinite(targetX)||!Number.isFinite(targetFloor))return false;
 const center=player.x+player.w/2,foot=player.y+player.h;
 // Walk-through routes can meet the solid side of an overhead terrace; descend
 // with the real control before crossing at the authored lower arrival floor.
 return Math.abs(center-targetX)<360&&foot<targetFloor-95;
}

export function michiShouldDescendToArch(player,passage){
 if(!player||!passage)return false;
 const center=player.x+player.w/2,foot=player.y+player.h;
 // Evo-4 can hover below a one-way terrace and remain stuck against its edge.
 // Holding real DOWN lets her descend to the authored arch floor before E.
 return Math.abs(center-passage.x)<125&&foot<passage.floor-95;
}
