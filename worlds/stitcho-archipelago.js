// ARCHIPIÉLAGO DEL CAOS — Stitcho's dedicated procedural stage backdrop.
// 100% vector Canvas pipeline: zero runtime image requests, zero heavy layout thrash.
// Atmospheric parallax: electric aurora sea, cosmic moons, alien starship wreckage,
// crackling energy spires, plasma conduits and the ancient Glitch Temple.
import {cachedGradient} from '../systems/canvas-gradient-cache.js';
const TAU=Math.PI*2;
const wrap=(v,w)=>((v%w)+w)%w;
const visible=(x,w,pad=260)=>x>=-pad&&x<=w+pad;

function island(ctx,x,base,scale,col){
 ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x-180*scale,base);
 ctx.bezierCurveTo(x-140*scale,base-68*scale,x-95*scale,base-90*scale,x-48*scale,base-75*scale);
 ctx.bezierCurveTo(x-8*scale,base-140*scale,x+68*scale,base-145*scale,x+108*scale,base-82*scale);
 ctx.lineTo(x+188*scale,base);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#a6efff45';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(x-130*scale,base-12);ctx.quadraticCurveTo(x,base-44*scale,x+125*scale,base-13);ctx.stroke();
}

function crystal(ctx,x,y,size,t,reduced){
 const bob=reduced?0:Math.sin(t*.045+x*.03)*5;
 ctx.save();ctx.translate(x,y+bob);
 ctx.fillStyle='#80f0ff';ctx.strokeStyle='#e9feff';ctx.lineWidth=2;
 ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.5,-size*.2);ctx.lineTo(0,size);ctx.lineTo(-size*.5,-size*.2);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.strokeStyle='#dfffff99';ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(0,size);ctx.stroke();
 if(!reduced){
  ctx.fillStyle='#ffffff';ctx.globalAlpha=.4+.3*Math.sin(t*.1+x);
  ctx.beginPath();ctx.arc(0,0,size*.28,0,TAU);ctx.fill();
 }
 ctx.restore();
}

function wreck(ctx,x,y,phase,reduced){
 ctx.save();ctx.translate(x,y);ctx.rotate(-.13);
 // Main hull plating
 ctx.fillStyle='#1c3358';ctx.strokeStyle='#8cd4ff';ctx.lineWidth=3.5;
 ctx.beginPath();ctx.moveTo(-95,0);ctx.quadraticCurveTo(-60,-58,0,-70);
 ctx.quadraticCurveTo(80,-38,108,0);ctx.lineTo(62,18);ctx.lineTo(-72,21);ctx.closePath();ctx.fill();ctx.stroke();
 // Cockpit dome with alien glow
 ctx.fillStyle='#0f203a';ctx.beginPath();ctx.ellipse(8,-44,52,22,0,Math.PI,TAU);ctx.fill();
 ctx.strokeStyle='#7fe9ff';ctx.lineWidth=2;ctx.stroke();
 ctx.fillStyle='rgba(98,243,255,0.22)';ctx.beginPath();ctx.ellipse(8,-44,46,18,0,Math.PI,TAU);ctx.fill();
 // Broken wing / thruster unit
 ctx.fillStyle='#142744';ctx.beginPath();ctx.moveTo(-92,-6);ctx.lineTo(-135,-32);ctx.lineTo(-118,-45);ctx.lineTo(-78,-25);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#67b5eb';ctx.lineWidth=2;ctx.stroke();
 // Plasma thruster exhaust leak
 if(!reduced){
  ctx.fillStyle='rgba(128,240,255,0.45)';ctx.beginPath();
  const flicker=Math.sin(phase*.15)*4;
  ctx.ellipse(-132,-38,12+flicker,6,0.3,0,TAU);ctx.fill();
 }
 // Circuit vents
 for(let i=0;i<5;i++){ctx.fillStyle=i%2?'#9de5ff':'#c49bff';ctx.fillRect(-56+i*24,-24,12,6);}
 // Communication antenna & glitch spikes
 ctx.strokeStyle='#e3c0ff';ctx.lineWidth=3;
 ctx.beginPath();ctx.moveTo(-32,-58);ctx.lineTo(-54,-112);ctx.moveTo(38,-56);ctx.lineTo(58,-118);ctx.stroke();
 crystal(ctx,0,2,14,phase,reduced);
 ctx.restore();
}

function temple(ctx,x,y,t,reduced,tier){
 ctx.save();ctx.translate(x,y);
 // Heavy monolith foundation
 ctx.fillStyle='#10233d';ctx.strokeStyle='#82e4f6';ctx.lineWidth=5;
 ctx.beginPath();ctx.moveTo(-148,5);ctx.lineTo(-112,-235);ctx.lineTo(-44,-270);
 ctx.lineTo(32,-270);ctx.lineTo(128,-230);ctx.lineTo(152,5);ctx.closePath();ctx.fill();ctx.stroke();
 // Hexagonal core portal
 ctx.fillStyle=tier>=3?'#f99ee3':tier>=2?'#b7a5ff':'#62daf0';
 ctx.beginPath();ctx.ellipse(0,-158,68,94,0,0,TAU);ctx.fill();
 ctx.fillStyle='#081d38';ctx.beginPath();ctx.ellipse(0,-158,44,66,0,0,TAU);ctx.fill();
 // Temple energy conduits
 ctx.strokeStyle='#9fe8ff';ctx.lineWidth=3.5;
 for(let i=0;i<4;i++){const xx=-122+i*81;ctx.beginPath();ctx.moveTo(xx,-42);ctx.lineTo(xx,-106-i%2*38);ctx.stroke();}
 // Pulsing concentric containment fields
 if(!reduced){
  ctx.globalAlpha=.45+.28*Math.sin(t*.09);ctx.strokeStyle='#ffffff';ctx.lineWidth=2.2;
  for(let r=1;r<4;r++){ctx.beginPath();ctx.arc(0,-158,44+r*20,t*.014+r*.9,t*.014+r*.9+1.35);ctx.stroke();}
 }
 ctx.restore();
}

export function drawStitchoArchipelago(ctx,cam,t,width,height,{reducedMotion=false,tier=1,progress=0}={}){
 const W=Math.max(1,width),H=Math.max(1,height),cX=Number(cam?.x)||0,cY=Number(cam?.y)||0;
 const reduced=!!reducedMotion,time=reduced?0:t;
 ctx.save();

 // Deep cosmic dusk: indigo into rich petrol nightfall
 const sky=cachedGradient(ctx,'archi-sky:'+Math.round(H),()=>{const g=ctx.createLinearGradient(0,0,0,H);
 g.addColorStop(0,'#05152f');g.addColorStop(.52,'#133f62');g.addColorStop(1,'#2c5d80');return g;});
 ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);

 // Undulating atmospheric aurora ribbons
 ctx.strokeStyle='#79e5f122';ctx.lineWidth=50;
 for(let i=0;i<3;i++){
  const y=75+i*54+Math.sin(time*.008+i)*13;
  ctx.beginPath();ctx.moveTo(-80,y+i*14);ctx.bezierCurveTo(W*.22,y-48,W*.68,y+68,W+80,y-14);ctx.stroke();
 }
 ctx.strokeStyle='#ba9bff18';ctx.lineWidth=34;
 ctx.beginPath();ctx.moveTo(-50,110);ctx.bezierCurveTo(W*.35,60,W*.65,160,W+60,95);ctx.stroke();

 // Three distant planetary moons with glowing halos
 for(let i=0;i<3;i++){
  const px=W*(.14+i*.32)-cX*.014,py=105+(i%2)*72,r=20+i*11;
  ctx.fillStyle=['#c8eaff','#b9aedf','#7ee0ec'][i];
  ctx.globalAlpha=[.58,.26,.32][i];
  ctx.beginPath();ctx.arc(px,py,r,0,TAU);ctx.fill();
  // Moon ring on the largest planet
  if(i===0){
   ctx.strokeStyle='#d5f3ff44';ctx.lineWidth=3;
   ctx.beginPath();ctx.ellipse(px,py,r*1.8,r*0.42,-0.35,0,TAU);ctx.stroke();
  }
 }
 ctx.globalAlpha=1;

 // ── CONSTELACIÓN 626 (Crucero Estelar de Caos) ───────────────────────────
 const stitchoStars=[
  {x:0.18,y:0.18},{x:0.25,y:0.14},{x:0.32,y:0.18},
  {x:0.29,y:0.25},{x:0.21,y:0.25},{x:0.25,y:0.20}, // Cockpit / Hull
  {x:0.12,y:0.22},{x:0.38,y:0.22}, // Wing tips
  {x:0.22,y:0.31},{x:0.28,y:0.31}  // Twin thruster exhausts
 ];
 ctx.save();
 ctx.strokeStyle='rgba(110,230,255,0.55)';ctx.lineWidth=1.2;
 ctx.beginPath();
 ctx.moveTo(stitchoStars[0].x*W,stitchoStars[0].y*H);
 for(let i=1;i<=4;i++)ctx.lineTo(stitchoStars[i].x*W,stitchoStars[i].y*H);
 ctx.closePath();ctx.stroke();
 // Wings & thrusters
 ctx.beginPath();
 ctx.moveTo(stitchoStars[0].x*W,stitchoStars[0].y*H);ctx.lineTo(stitchoStars[6].x*W,stitchoStars[6].y*H);
 ctx.moveTo(stitchoStars[2].x*W,stitchoStars[2].y*H);ctx.lineTo(stitchoStars[7].x*W,stitchoStars[7].y*H);
 ctx.moveTo(stitchoStars[4].x*W,stitchoStars[4].y*H);ctx.lineTo(stitchoStars[8].x*W,stitchoStars[8].y*H);
 ctx.moveTo(stitchoStars[3].x*W,stitchoStars[3].y*H);ctx.lineTo(stitchoStars[9].x*W,stitchoStars[9].y*H);
 ctx.stroke();
 for(const st of stitchoStars){
  ctx.fillStyle='rgba(255,255,255,0.95)';ctx.beginPath();ctx.arc(st.x*W,st.y*H,2.2,0,TAU);ctx.fill();
  ctx.fillStyle='rgba(110,230,255,0.40)';ctx.beginPath();ctx.arc(st.x*W,st.y*H,4.8,0,TAU);ctx.fill();
 }
 ctx.fillStyle='rgba(170,235,255,0.60)';ctx.font='bold 10px sans-serif';ctx.textAlign='left';
 ctx.fillText('CONSTELACIÓN 626 · CRUCERO ESTELAR',stitchoStars[6].x*W,stitchoStars[1].y*H-8);
 ctx.restore();

 // Distant ocean horizon and twilight water gradient
 const horizon=H*.69-cY*.018;
 const seaY=Math.round(horizon/16)*16;
 const sea=cachedGradient(ctx,'archi-sea:'+seaY+':'+Math.round(H),()=>{const g=ctx.createLinearGradient(0,seaY,0,H);
 g.addColorStop(0,'#2c6988');g.addColorStop(.5,'#184568');g.addColorStop(1,'#071a38');return g;});
 ctx.fillStyle=sea;ctx.fillRect(0,horizon,W,H-horizon);

 // Three layers of parallax island silhouettes
 for(let layer=0;layer<3;layer++){
  for(let i=-1;i<Math.ceil(W/350)+2;i++){
   const x=i*350-wrap(cX*(.055+layer*.04),350);
   island(ctx,x,H*(.62+layer*.055)-cY*.017,.65+layer*.17,
     ['#15314e','#173f5c','#184b6a'][layer]);
  }
 }

 // Ambient phosphorescent ocean foam
 for(let style=0;style<3;style++){
  ctx.strokeStyle=style?'#a8f5ef36':'#ccfeff64';ctx.lineWidth=style?1:2;ctx.beginPath();
  for(let i=style;i<48;i+=3){
   const x=wrap(i*163+time*(reduced?0:.12)-cX*.16,W+150)-75;
   const y=horizon+14+(i*79)%Math.max(20,H-horizon-24);
   ctx.moveTo(x,y);ctx.quadraticCurveTo(x+13,y-4,x+36,y);
  }
  ctx.stroke();
 }

 // Landmarks de la sala hub (4200px): fondo a parallax ~0,3 con montículo,
 // sombra y reflejo; el templo va anclado al mundo (arena del jefe).
 const landmarks=[
  {x:520,type:'wreck'},{x:1180,type:'spire'},{x:1760,type:'wreck'},
  {x:2280,type:'spire'},{x:2820,type:'spire'},{x:3300,type:'wreck'}
 ];
 const baseY=H*.72-cY*.05;
 for(const l of landmarks){
  const x=l.x-cX*.3;if(!visible(x,W,340))continue;
  const y=baseY;
  ctx.fillStyle='rgba(8,26,44,.5)';ctx.beginPath();ctx.ellipse(x,y+16,150,13,0,0,TAU);ctx.fill();
  ctx.fillStyle='#173f5c';ctx.beginPath();ctx.moveTo(x-170,y+14);
  ctx.quadraticCurveTo(x-90,y-34,x,y-30);ctx.quadraticCurveTo(x+95,y-34,x+170,y+14);ctx.closePath();ctx.fill();
  ctx.strokeStyle='rgba(140,230,255,.28)';ctx.lineWidth=2;ctx.beginPath();
  for(let r=0;r<3;r++){ctx.moveTo(x-70+r*18,y+30+r*13);ctx.quadraticCurveTo(x,y+24+r*13,x+70-r*18,y+30+r*13);}
  ctx.stroke();
  ctx.save();ctx.translate(x,y-6);ctx.scale(.82,.82);ctx.translate(-x,-(y-6));
  if(l.type==='wreck')wreck(ctx,x,y-6,time,reduced);
  else{
   ctx.fillStyle='#102e47';ctx.strokeStyle='#8de4f4';ctx.lineWidth=5;
   ctx.beginPath();ctx.moveTo(x-55,y+9);ctx.lineTo(-27+x,y-164);
   ctx.lineTo(x+8,y-238);ctx.lineTo(x+44,y-164);ctx.lineTo(x+62,y+9);ctx.closePath();
   ctx.fill();ctx.stroke();
   crystal(ctx,x+8,y-248,22,time,reduced);
  }
  ctx.restore();
 }
 { const x=3560-cX,y=1134-cY;
   if(visible(x,W,340)&&y>-500&&y<H+400)temple(ctx,x,y,time,reduced,tier); }

 // Conductos de plasma sobre la ruta de la sala; se encienden por tramo.
 for(let xx=200;xx<=4000;xx+=760){
  const x=xx-cX,y=1134-cY;if(!visible(x,W,90))continue;
  const lit=xx<=600+progress*1100;
  ctx.strokeStyle=lit?'#7cd4eb':'#4a5f86';ctx.lineWidth=5;ctx.beginPath();
  ctx.moveTo(x-36,y);ctx.lineTo(x-36,y-54);ctx.lineTo(x+36,y-54);ctx.lineTo(x+36,y);ctx.stroke();
  ctx.fillStyle=lit?'#b0f8ee':'#9b84d2';ctx.fillRect(x-42,y-59,84,7);
 }

 ctx.restore();
}
