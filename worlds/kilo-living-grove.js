import {cachedGradient} from '../systems/canvas-gradient-cache.js';
import {drawKiloA1NatureEcho} from './kilo-a1-garden.js';
const TAU=Math.PI*2;
const PANELS=[
 {past:0,art:'arroyo',fallback:['#143744','#568e8b','#bad4aa'],mote:'#c7fff0'},
 {past:2400,art:'corteza',fallback:['#112f36','#3e7668','#a5c584'],mote:'#ffd594'},
 {past:4800,art:'dosel',fallback:['#152d3e','#4d7d75','#9bc8a4'],mote:'#b7daff'},
 {past:7200,art:'tambor',fallback:['#3f3441','#956d6d','#e9bd92'],mote:'#ffc286'}
];
const backdropArt=new Map();
function sceneArt(index){
 if(typeof Image!=='function'||!PANELS[index])return null;
 if(!backdropArt.has(index)){
  const image=new Image();
  image.src=new URL('../assets/worlds/kilo-a1/'+PANELS[index].art+'.webp',import.meta.url).href;
  backdropArt.set(index,image);
 }
 return backdropArt.get(index);
}
function layer(c,image,cam,w,h,floor,opacity){
 if(!image?.naturalWidth)return false;
 const scale=Math.max(w/image.naturalWidth,h/image.naturalHeight);
 const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
 const local=((cam.x%2400)+2400)%2400,pan=.35+.3*local/2400;
 const y=Math.min(0,Math.max(h-height,floor+80-height));
 c.save();c.globalAlpha=opacity;
 c.drawImage(image,(w-width)*pan,y,width,height);
 c.restore();
 return true;
}
function ellipse(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.fill();}
const smooth=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);};
export function kiloGrovePanelBlend(worldX){
 const x=Number(worldX)||0;
 for(let to=1;to<PANELS.length;to++){
  const edge=PANELS[to].past;
  if(x>=edge-360&&x<=edge+360)return {from:to-1,to,mix:smooth((x-edge+360)/720)};
 }
 const panel=Math.max(0,PANELS.findLastIndex(item=>x>=item.past));
 return {from:panel,to:panel,mix:0};
}
function paintPanel(c,index,cam,w,h,floor,opacity){
 const panel=PANELS[index];c.save();c.globalAlpha=opacity;
 const bg=cachedGradient(c,`grove641:${index}:${w}:${h}`,()=>{const a=c.createLinearGradient(0,0,0,h);a.addColorStop(0,panel.fallback[0]);a.addColorStop(.65,panel.fallback[1]);a.addColorStop(1,panel.fallback[2]);return a;});
 c.fillStyle=bg;c.fillRect(0,0,w,h);
 const hasArt=layer(c,sceneArt(index),cam,w,h,floor,opacity);
 if(hasArt){c.globalAlpha=opacity;c.fillStyle='#15364624';c.fillRect(0,0,w,h);}
 else{
  ellipse(c,w*.74-cam.x*.025%150,h*.24,60,60,'#f5dfb580');
  for(let depth=0;depth<3;depth++){
   const spacing=depth===0?420:depth===1?260:195,parallax=.1+depth*.11,shift=cam.x*parallax;
   c.globalAlpha=opacity*(.3+depth*.15);
   for(let i=Math.floor(shift/spacing)-2;i<(shift+w)/spacing+2;i++){
    const px=i*spacing-shift,base=floor+70+depth*10,height=280+((i*37+depth*53)%170+170)%170;
    if(index===0)ellipse(c,px,base,spacing*.8,height*.46,['#234e52','#2f625b','#3c7361'][depth]);
    else{
     c.fillStyle=['#193e43','#285650','#3d6f5a'][depth];c.beginPath();c.moveTo(px-12,base);c.quadraticCurveTo(px-28,base-height*.65,px+4,base-height);c.lineTo(px+20,base-height);c.quadraticCurveTo(px-4,base-height*.5,px+28,base);c.closePath();c.fill();
     if(index===1)for(let k=0;k<5;k++){c.strokeStyle='#9ebd8b';c.lineWidth=2;c.beginPath();c.moveTo(px-10,base-k*55-30);c.lineTo(px+19,base-k*55-34);c.stroke();}
     ellipse(c,px+8,base-height,70+depth*15,40+depth*15,['#244e4e','#467661','#679471'][depth]);
    }
   }
  }
  c.globalAlpha=opacity;
  if(index===0){c.fillStyle='#649c9d55';c.fillRect(0,floor+20,w,h);for(let i=0;i<6;i++){c.strokeStyle='#d2e4c44d';c.lineWidth=1;c.beginPath();const py=floor+40+i*17;c.moveTo(0,py);c.bezierCurveTo(w*.3,py-9,w*.7,py+8,w,py);c.stroke();}}
 }
 c.restore();return hasArt;
}
function blendColor(a,b,k){
 const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
 const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v+(y[i]-v)*k).toString(16).padStart(2,'0')).join('');
}
export function drawKiloLivingGrove(c,g,cam,t,w,h){
 const x=g.player?.x||0,blend=kiloGrovePanelBlend(x),zone=blend.mix<.5?blend.from:blend.to,reduced=!!g.reduceMotion,time=reduced?0:t;
 const panel=PANELS[zone];
 c.save();
 const floor=1134-cam.y;
 if(blend.from===blend.to)paintPanel(c,blend.from,cam,w,h,floor,1);
 else{paintPanel(c,blend.from,cam,w,h,floor,1-blend.mix);paintPanel(c,blend.to,cam,w,h,floor,blend.mix);}
 // Instruments restore living fireflies; their number follows earned progress.
 const voices=Math.min(4,g.world1?.stations?.filter(s=>s.done).length||0);
 // Let the distance soften as the four instruments return, keeping the route
 // and its actors in the foreground. Below the solid bank, show earth.
 if(voices){
  c.fillStyle=['#ffffff00','#ffdc7610','#ffdc7616','#ffce7e1d','#ffd18a25'][voices];
  c.fillRect(0,0,w,h);
 }
 if(floor+122<h){
  c.fillStyle='#455a4c';c.fillRect(0,floor+122,w,h-floor-122);
  c.fillStyle='#7d7154';
  for(let px=-(cam.x%120);px<w;px+=120){
   c.beginPath();c.ellipse(px,floor+143,6,3,-.25,0,TAU);c.fill();
  }
 }
 const mote=blend.from===blend.to?panel.mote:blendColor(PANELS[blend.from].mote,PANELS[blend.to].mote,blend.mix);
 for(let i=0;i<7+voices*4;i++){const px=((i*193-cam.x*.07)%(w+80)+w+80)%(w+80)-40,py=floor-90-((i*83)%320)+(reduced?0:Math.sin(time*.035+i)*8);ellipse(c,px,py,1.8,1.8,voices?mote:'#c8dcc670');}
 drawKiloA1NatureEcho(c,g,cam,w,h);
 // Real wind columns and the earned upper bridge use their exact world boxes.
 for(const a of g.roomDef.windColumns||[]){const px=a.x-cam.x,py=a.y-cam.y;if(px+a.w<0||px>w)continue;c.globalAlpha=.14;c.fillStyle='#b7e5d7';c.fillRect(px,py,a.w,a.h);c.globalAlpha=.6;c.strokeStyle='#d5efdf';c.lineWidth=1.2;for(let i=0;i<4;i++){const dx=px+a.w*(i+1)/5,start=py+(reduced?a.h*.4:((time*2+i*70)%a.h));c.beginPath();c.moveTo(dx,start+30);c.quadraticCurveTo(dx-7,start,dx+3,start-30);c.stroke();}c.globalAlpha=1;}
 const bridge=g.roomDef.windBridge;if(bridge&&g.world1?.stations?.[1]?.done){const bx=bridge.x-cam.x,by=bridge.y-cam.y;c.fillStyle='#8cad83';c.fillRect(bx,by,bridge.w,bridge.h);c.strokeStyle='#dce1b7';c.lineWidth=2;c.beginPath();c.moveTo(bx,by-18);c.quadraticCurveTo(bx+bridge.w*.5,by+3,bx+bridge.w,by-18);c.stroke();for(let i=0;i<bridge.w;i+=35){c.strokeStyle='#4c715c';c.lineWidth=1;c.beginPath();c.moveTo(bx+i,by);c.lineTo(bx+i,by+bridge.h);c.stroke();}}
 c.restore();
}
