// Native-input approach to memories inside a Dragon thermal. A pilot that
// hovers above the target will never descend against the continuous lift.
// Land alongside it, then walk in beneath the lift. No position/HP grants.
export function planThermalMemory(player,target,thermals,terraces){
 const p=player,cx=p.x+p.w/2,cy=p.y+p.h/2,foot=p.y+p.h;
 const vent=thermals.find(v=>Math.abs(target.x-v.x)<v.w/2&&target.y>v.y-v.h&&target.y<v.y);
 // Only reroute low memories reachable with the already-earned magnet;
 // higher targets should keep the normal flight/jump approach.
 if(!vent||Math.abs(vent.y-p.h/2-target.y)>=62)return null;
 if(foot>=vent.y-18&&p.grounded)return {x:target.x,y:vent.y-p.h/2,stage:'ground-approach'};
 // Prefer the side already occupied; a clear strip next to the vent avoids
 // elevated shelves and gives the avatar room to fall to the basalt floor.
 const candidates=[vent.x-vent.w/2-p.w/2-48,vent.x+vent.w/2+p.w/2+48];
 const cost=x=>Math.abs(cx-x)+terraces.filter(t=>t.y>cy&&t.y<vent.y-18&&x+p.w/2>t.x&&x-p.w/2<t.x+t.w).length*300;
 const x=candidates.sort((a,b)=>cost(a)-cost(b))[0];
 return {x,y:vent.y-p.h/2,stage:'descend-outside'};
}

// A stable ground-access route for low Dragon memories underneath stacked
// ledges or continuous lift. Keep the chosen shaft until grounded, rather
// than recomputing the nearest shelf edge on every frame.
export function planLowDragonMemory(p,target,thermals,platforms,previous=null){
 const cx=p.x+p.w/2,foot=p.y+p.h,margin=p.w/2+32;
 const floor=platforms.find(v=>v.h>40&&v.y>=target.y&&Math.abs(v.y-p.h/2-target.y)<62&&target.x>=v.x+margin&&target.x<=v.x+v.w-margin);
 if(!floor)return null;
 if(foot>=floor.y-18&&p.grounded){
  if(cx>=floor.x&&cx<=floor.x+floor.w)return {x:target.x,y:floor.y-p.h/2,stage:'ground-approach',target:target.id};
  return null; // ordinary pit/terrain navigation owns the crossing
 }
 if(cx<floor.x+margin||cx>floor.x+floor.w-margin||Math.abs(cx-target.x)>1100)return null;
 if(previous?.target===target.id&&previous.stage==='descend-shaft')return previous;
 const clear=x=>x>=floor.x+margin&&x<=floor.x+floor.w-margin&&
  !platforms.some(v=>v!==floor&&v.y>=foot-10&&v.y<floor.y-12&&x+margin>v.x&&x-margin<v.x+v.w)&&
  !thermals.some(v=>Math.abs(x-v.x)<v.w/2+margin&&v.y>foot&&v.y-v.h<floor.y);
 const candidates=[];
 for(let x=Math.ceil((floor.x+margin)/10)*10;x<=floor.x+floor.w-margin;x+=10)if(clear(x))candidates.push(x);
 candidates.sort((a,b)=>(Math.abs(a-cx)+Math.abs(a-target.x))-(Math.abs(b-cx)+Math.abs(b-target.x)));
 return candidates.length?{x:candidates[0],y:floor.y-p.h/2,stage:'descend-shaft',target:target.id}:null;
}
