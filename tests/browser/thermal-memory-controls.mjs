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
