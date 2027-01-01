// ohana-837 · Marca ⚡ visible en TODAS las rutas de dibujo: overlay tras el
// bucle de enemigos (bespoke, jefes, campaña, gauntlet). Badge 28px con
// rayo, aro countdown y pips de stack; forma+número+proporción, no solo color.
import {chispaMarked} from "../systems/chispa-kit.js";
export function drawChispaMarkOverlay(ctx,enemies,cam,t,{reduceMotion=false,viewW=0}={}){
 for(const e of enemies||[]){
  if(!e||e.hp<=0||e.dying||e.fell||!chispaMarked(e,t))continue;
  const stacks=Math.max(1,Math.min(3,e._chispaMarkStacks|0||1));
  const left=e._chispaMarkUntil-t,max=Math.max(1,e._chispaMarkMax||180);
  const pulseAge=t-(e._chispaMarkPulseAt??-99);
  const scale=reduceMotion||pulseAge>10?1:1+0.18*Math.sin(Math.PI*pulseAge/10);
  let cx=e.x+e.w/2-cam.x,cy=e.y-cam.y-20;
  cy=Math.max(16,cy);if(viewW)cx=Math.max(16,Math.min(viewW-16,cx));
  ctx.save();ctx.translate(cx,cy);ctx.scale(scale,scale);
  ctx.globalAlpha=0.92;ctx.fillStyle="#1a1426";
  ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
  ctx.strokeStyle=stacks===3?"#ff5ad8":"#ffe17b";ctx.lineWidth=stacks===3?2:1.5;ctx.stroke();
  if(stacks===3){ctx.globalAlpha=0.5;ctx.lineWidth=1;
   ctx.beginPath();ctx.arc(0,0,10.5,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
  ctx.beginPath(); // rayo
  ctx.moveTo(2.5,-9);ctx.lineTo(-3.5,1.5);ctx.lineTo(0.5,1.5);
  ctx.lineTo(-2.5,5);ctx.lineTo(4,-2);ctx.lineTo(0.8,-2);ctx.closePath();
  ctx.fillStyle="#ffe17b";ctx.fill();
  ctx.strokeStyle="#fff3a0";ctx.lineWidth=1;ctx.stroke();
  ctx.strokeStyle="#ff5ad8";ctx.lineWidth=3;ctx.lineCap="round"; // aro countdown
  const frac=Math.max(0,Math.min(1,left/max));
  if(left<=30&&!reduceMotion){ // segmentado al expirar: forma, no flash
   for(let i=0;i<6;i++){const a0=-Math.PI/2+(i/6)*Math.PI*2*frac;
    const a1=-Math.PI/2+((i+0.55)/6)*Math.PI*2*frac;
    ctx.beginPath();ctx.arc(0,0,12.5,a0,a1);ctx.stroke();}
  }else{ctx.beginPath();
   ctx.arc(0,0,12.5,-Math.PI/2,-Math.PI/2+Math.PI*2*frac);ctx.stroke();}
  for(let i=0;i<3;i++){ // pips
   ctx.beginPath();ctx.arc((i-1)*7,8.5,2.2,0,Math.PI*2);
   if(i<stacks){ctx.fillStyle="#ff5ad8";ctx.fill();}
   else{ctx.strokeStyle="rgba(255,255,255,.35)";ctx.lineWidth=1;ctx.stroke();}}
  ctx.restore();}}
