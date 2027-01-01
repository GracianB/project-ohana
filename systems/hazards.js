import { ROOMS } from "./map.js";
import { drawLavaSurface } from "../worlds/dragon-caldera.js";
import { cachedGradient } from "./canvas-gradient-cache.js";

export const HAZARD_TYPES = Object.freeze({
  TRANSFER: "transfer",
  DEATH: "death",
  RESCUE: "rescue",
});

export const ROOM_HAZARDS=Object.freeze(Object.fromEntries(Object.values(ROOMS).map(r=>[r.id,r.hazards])));

const clamp=(v,min,max)=>Math.max(min,Math.min(max,Number(v)||0));

export function hazardsForRoom(roomId="", roomDef=null) {
  if (roomDef?.hazards?.length) return roomDef.hazards;
  if (typeof game !== "undefined" && game?.roomDef?.hazards?.length && (game.roomId === roomId || !roomId)) {
    return game.roomDef.hazards;
  }
  return ROOMS[String(roomId)]?.hazards || ROOM_HAZARDS[String(roomId)] || Object.freeze([]);
}

// Minimum real body overlap, rather than one centre pixel. The inset avoids
// lethal grazes when the hero is still supported by the bank at either edge.
function overlapBodyX(h, player) {
  const x=Number(player?.x)||0,w=Math.max(0,Number(player?.w)||0);
  return Math.max(0,Math.min(x+w,h.x+h.w)-Math.max(x,h.x));
}
function committedToPit(h, player) {
  const w=Math.max(1,Number(player?.w)||1);
  return overlapBodyX(h,player)>=Math.min(w*.55,h.w*.55);
}
export function hazardAt(roomId, player, roomDef=null) {
  if (!player) return null;
  const feet=(Number(player.y)||0)+(Number(player.h)||0);
  for(const h of hazardsForRoom(roomId,roomDef)) {
    if(committedToPit(h,player) && feet>h.y && feet<h.y+h.h)return h;
  }
  return null;
}
export function hazardContainsX(roomId,player,roomDef=null) {
  if(!player)return null;
  return hazardsForRoom(roomId,roomDef).find(h=>committedToPit(h,player))||null;
}

export function hazardTrigger(roomId, player, roomDef=null) {
  const h=hazardAt(roomId,player,roomDef);
  if (!h || !player || Number(player.vy)<0) return null;
  const feet=(Number(player.y)||0)+(Number(player.h)||0);
  const depth=clamp((feet-h.y)/Math.max(1,h.h),0,1);
  if (depth < (h.type===HAZARD_TYPES.TRANSFER ? 0.34 : 0.08)) return null;
  return Object.freeze({...h,depth});
}

export function drawHazards(ctx, roomId, cam, t=0, reduceMotion=false, viewW=1600) {
  if (!ctx || !cam) return;
  for (const h of hazardsForRoom(roomId)) {
    const x=h.x-cam.x,y=h.y-cam.y,w=h.w;
    if (x + w < -80 || x > viewW + 80) continue;
    const cx=x+w/2;
    const pulse=reduceMotion?0.5:(0.5+Math.sin(t*0.075+h.x*0.01)*0.5);
    ctx.save();

    const lava=h.type===HAZARD_TYPES.DEATH&&/lava|magma|dragon/i.test(h.id+' '+h.label);
    ctx.fillStyle=cachedGradient(ctx,'hazard-depth:'+h.type+':'+h.h+':'+Math.round(y),()=>{
      const depth=ctx.createLinearGradient(0,y,0,y+h.h);
      if(h.type===HAZARD_TYPES.DEATH){
        depth.addColorStop(0,"rgba(20,4,8,.08)");
        depth.addColorStop(.22,"rgba(80,10,8,.58)");
        depth.addColorStop(1,"rgba(3,0,0,.98)");
      }else{
        depth.addColorStop(0,"rgba(0,18,28,.04)");
        depth.addColorStop(.22,"rgba(8,55,75,.42)");
        depth.addColorStop(1,"rgba(0,4,12,.96)");
      }
      return depth;
    });
    ctx.fillRect(x,y,w,h.h);

    if(lava){drawLavaSurface(ctx,x,y+34,w,t,reduceMotion);ctx.restore();continue;}
    ctx.globalCompositeOperation="lighter";
    ctx.globalAlpha=.28+.22*pulse;
    ctx.strokeStyle=h.color||"#7ee7ff";
    ctx.lineWidth=2;
    for(let i=0;i<4;i++){
      const yy=y+18+i*22+Math.sin(t*.08+i)*5;
      ctx.beginPath();
      ctx.moveTo(x+20,yy);
      ctx.quadraticCurveTo(cx,yy+12*Math.sin(t*.04+i),x+w-20,yy);
      ctx.stroke();
    }

    if(h.type===HAZARD_TYPES.DEATH){
      ctx.globalAlpha=.3+.2*pulse;
      ctx.fillStyle=h.color||"#ff5c36";
      for(let i=0;i<7;i++){
        const a=i/6*Math.PI;
        const px=cx+Math.cos(a)*w*.34;
        const py=y+44+Math.sin(t*.11+i)*8;
        ctx.beginPath();ctx.arc(px,py,3+(i%3),0,Math.PI*2);ctx.fill();
      }
    }else{
      ctx.globalAlpha=.38+.22*pulse;
      ctx.strokeStyle=h.color||"#7ee7ff";
      ctx.lineWidth=3;
      for(let i=0;i<2;i++){
        const yy=y+26+i*16;
        ctx.beginPath();
        ctx.moveTo(cx-18,yy);
        ctx.lineTo(cx,yy+10);
        ctx.lineTo(cx+18,yy);
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
