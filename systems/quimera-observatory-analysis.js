// V638 REBORN · read-only movement analysis, derived exclusively from tick samples.
import {WORLD1_ARENA as A,WORLD1_FLOOR as F} from './world1-rooms.js';
export function movementSummary(path){
 let distance=0,moving=0,air=0,jumps=0,maxHeight=0;
 for(let i=0;i<path.length;i++){
  const p=path[i],prior=path[i-1];maxHeight=Math.max(maxHeight,F-p.y);
  if(!p.grounded)air++;
  if(prior){const dx=Math.abs(p.x-prior.x);distance+=dx;if(dx>.01)moving++;if(prior.grounded&&!p.grounded)jumps++;}
 }
 return {distance:Math.round(distance),movingTicks:moving,airTicks:air,jumps,maxHeight:Math.round(maxHeight),ticks:path.length};
}
export function paintMovementReview(c,path,timeline,tick,W,H){
 const pad=28, left=pad,right=W-pad,top=18,bottom=H-62,timeY=H-25;
 const x=p=>left+(p.x-A.left)/(A.right-A.left)*(right-left);
 const y=p=>bottom-Math.max(0,Math.min(260,F-p.y))/260*(bottom-top);
 const tx=t=>left+(t-1)/Math.max(1,path.length-1)*(right-left);
 c.save();c.clearRect(0,0,W,H);c.fillStyle='#102239';c.fillRect(0,0,W,H);
 c.strokeStyle='#496679';c.lineWidth=1;
 for(let height=0;height<=240;height+=80){const yy=y({y:F-height});c.beginPath();c.moveTo(left,yy);c.lineTo(right,yy);c.stroke();}
 c.fillStyle='#c2dae0';c.font='12px sans-serif';c.textAlign='left';c.fillText('OESTE',left,12);c.textAlign='right';c.fillText('ESTE',right,12);
 c.lineWidth=2.4;c.lineCap='round';c.lineJoin='round';
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];c.strokeStyle=['warn','rest'].includes(b.mode)?'#85d6c6':'#f2bd78';c.beginPath();c.moveTo(x(a),y(a));c.lineTo(x(b),y(b));c.stroke();}
 c.strokeStyle='#7493a5';c.beginPath();c.moveTo(left,timeY);c.lineTo(right,timeY);c.stroke();
 for(const event of timeline){
  const px=tx(event.tick),point=path[event.tick-1];
  if(event.kind==='stage'){c.fillStyle='#a4c4d2';c.fillRect(px-1,timeY-6,2,12);}
  if(event.kind==='impact'&&point){const xx=x(point),yy=y(point);c.strokeStyle='#ffb3af';c.lineWidth=2.5;c.beginPath();c.moveTo(xx-5,yy-5);c.lineTo(xx+5,yy+5);c.moveTo(xx+5,yy-5);c.lineTo(xx-5,yy+5);c.stroke();c.fillStyle='#ffb3af';c.fillRect(px-2,timeY-9,4,18);}
 }
 const point=path[Math.max(0,Math.min(path.length-1,tick-1))];
 if(point){c.strokeStyle='#fff3c5';c.lineWidth=2;c.beginPath();c.arc(x(point),y(point),6,0,Math.PI*2);c.stroke();c.beginPath();c.moveTo(tx(point.tick),timeY-12);c.lineTo(tx(point.tick),timeY+12);c.stroke();}
 c.fillStyle='#c2dae0';c.textAlign='left';c.fillText('0 s',left,H-5);c.textAlign='right';c.fillText((path.length/60).toFixed(1)+' s',right,H-5);c.restore();
}
