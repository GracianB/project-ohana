export function movePlatform(g,platform,motion){
 const t=(Number(g.t)||0)-(motion.start||0),period=Math.max(120,Number(motion.period)||360);
 const wave=(1-Math.cos(t/period*Math.PI*2+(motion.phase||0)))/2;
 const oldX=platform.x,oldY=platform.y,p=g.player;
 const rider=p&&!p.dead&&p.grounded&&!p._dropWasHeld&&p.x+p.w>oldX+1&&p.x<oldX+platform.w-1&&Math.abs(p.y+p.h-oldY)<4;
 platform.x=motion.x+(motion.axis==='x'?wave*motion.span:0);
 platform.y=motion.y-(motion.axis==='y'?wave*motion.span:0);
 if(rider){p.x+=platform.x-oldX;p.y+=platform.y-oldY;}
 return {dx:platform.x-oldX,dy:platform.y-oldY,rider:!!rider};
}
export function drawPlatformRail(ctx,p,m,cam){
 // ohana-826: the rail guide was never stroked (only its end dots showed).
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';
 const x=m.x+p.w/2-cam.x,y=m.y+10-cam.y;
 const ex=x+(m.axis==='x'?m.span:0),ey=y-(m.axis==='y'?m.span:0);
 ctx.strokeStyle='rgba(10,28,42,.55)';ctx.lineWidth=5;ctx.setLineDash([10,8]);
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();
 ctx.strokeStyle='#d8f6ff';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.stroke();ctx.setLineDash([]);
 // Direction chevrons along the travel line.
 const dx=Math.sign(ex-x),dy=Math.sign(ey-y),len=Math.hypot(ex-x,ey-y);
 ctx.strokeStyle='#9fe8ff';ctx.lineWidth=2;
 for(let d=42;d<len-20;d+=64){
  const cx2=x+dx*d,cy2=y+dy*d;
  ctx.beginPath();
  if(m.axis==='x'){ctx.moveTo(cx2-6,cy2-6);ctx.lineTo(cx2+2,cy2);ctx.lineTo(cx2-6,cy2+6);}
  else{ctx.moveTo(cx2-6,cy2+6);ctx.lineTo(cx2,cy2-2);ctx.lineTo(cx2+6,cy2+6);}
  ctx.stroke();
 }
 if(m.axis==='y'){ // counterweight block at the top end
  ctx.fillStyle='#2c4a5e';ctx.strokeStyle='#9fe8ff';ctx.lineWidth=1.5;
  ctx.fillRect(ex-11,ey-16,22,16);ctx.strokeRect(ex-11,ey-16,22,16);
 }
 ctx.fillStyle='#e5e0b4';ctx.strokeStyle='#243e52';ctx.lineWidth=1.5;
 for(const[px,py]of[[x,y],[ex,ey]]){ctx.beginPath();ctx.arc(px,py,5,0,Math.PI*2);ctx.fill();ctx.stroke();}
 ctx.restore();
}
