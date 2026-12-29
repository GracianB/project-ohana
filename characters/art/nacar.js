// Five jellyfish anatomies. Sea stars belong to her attacks, never her body.
const TAU=Math.PI*2;
export const NACAR_FORMS=Object.freeze([
 {name:'Gota de Luna',rx:14,ry:16,top:-50,tendrils:3,length:14,frills:0,hue:'#bdeee8'},
 {name:'Medusa de Nácar',rx:30,ry:18,top:-74,tendrils:8,length:42,frills:8,hue:'#9de3ef'},
 {name:'Medusa Brújula',rx:22,ry:36,top:-108,tendrils:5,length:54,frills:3,hue:'#a0edcc'},
 {name:'Medusa Aurora',rx:44,ry:22,top:-118,tendrils:16,length:62,frills:12,hue:'#d9bcf0'},
 {name:'Reina Abisal',rx:54,ry:34,top:-138,tendrils:22,length:78,frills:16,hue:'#b3eeea'}
].map(Object.freeze));
const oval=(c,x,y,rx,ry,col)=>{c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,TAU);c.fill();};
export function drawSeaStar(c,x,y,size=10,t=0,col='#f6cfaa'){
 c.save();c.translate(x,y);c.rotate(t);c.fillStyle=col;c.strokeStyle='#593d65';c.lineWidth=1.2;c.lineJoin='round';c.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=size*(i%2?.48:1);c.lineTo(Math.cos(a)*r,Math.sin(a)*r);}c.closePath();c.fill();c.stroke();oval(c,-size*.2,-size*.04,1.2,1.8,'#323b58');oval(c,size*.2,-size*.04,1.2,1.8,'#323b58');c.restore();
}
function draw(c,p={}){
 const f=Math.max(0,Math.min(4,Math.round(Number(p.form)||0))),d=NACAR_FORMS[f],reduced=!!p.reduceMotion,t=reduced?0:Number(p.t)||0,run=p.state==='run',hurt=p.state==='hurt',attack=p.state==='attack',victory=p.state==='victory';
 const pulse=reduced?0:Math.sin(t*.055+f)*.035,drift=reduced?0:Math.sin(t*.025)*2,cy=d.top+d.ry+2,hem=cy+d.ry*.55,spread=1+(attack?.1:0);
 c.save();c.translate(0,drift);c.rotate(reduced?0:Math.sin(t*.02)*.025+(run?.055:0));
 // Long trailing threads lie behind the bell and the expressive face.
 for(let i=0;i<d.tendrils;i++){
  const k=d.tendrils===1?0:i/(d.tendrils-1)*2-1,x=k*d.rx*.8,tip=hem+d.length*(.68+.32*Math.cos(k*1.7))+(f===2&&(i===2||i===3)?8:0),sway=reduced?0:Math.sin(t*.035+i*.8)*(4+f*1.4);
  const thread=c.createLinearGradient(x,hem,x+sway,tip+2);
  thread.addColorStop(0,i%3?'#75d2c9d9':'#b9a4db');
  thread.addColorStop(.62,i%3?'#d3fbebb0':'#efd4ef');
  thread.addColorStop(1,i%3?'#a9dcdb35':'#ecc8d9b0');
  c.strokeStyle=thread;c.lineWidth=(i%3?1.4:3.6)+(f===4?.5:0);c.lineCap='round';c.beginPath();c.moveTo(x,hem-3);c.bezierCurveTo(x-sway,hem+d.length*.3,x+sway*1.5,tip-10,x+sway,tip);c.stroke();
  if(i%3===0||f===2&&i===2){oval(c,x+sway,tip,2,f===2?4:3,'#f5dfb5');if(!reduced&&i%2===0)oval(c,x+sway+Math.sin(t*.04+i)*3,tip+7,1,1,'#c4f4eb88');}
 }
 // Oral arms are translucent ribbons, wider than the sensory tentacles.
 for(const side of[-1,1]){c.fillStyle=f>=3?'#b9a9df99':'#c8efdf99';c.beginPath();const x=side*d.rx*.35;c.moveTo(x,hem-4);c.bezierCurveTo(x+side*16,hem+12,x-side*12,hem+d.length*.65,x+side*8,hem+d.length*.92);c.bezierCurveTo(x-side*8,hem+d.length*.63,x+side*6,hem+17,x-5*side,hem);c.closePath();c.fill();}
 if(f===3){for(let i=0;i<2;i++){oval(c,0,d.top-8-i*11,14-i*4,6,'#aa9ed6');oval(c,-3,d.top-10-i*11,4,2,'#f6d8ed');}}
 if(f===4){for(let i=-2;i<=2;i++){c.strokeStyle='#c7e6d7';c.lineWidth=2;c.beginPath();c.moveTo(i*12,d.top+15);c.quadraticCurveTo(i*20,d.top-5,i*16,d.top-15-Math.abs(i)*3);c.stroke();oval(c,i*16,d.top-15-Math.abs(i)*3,3,4,'#ffe0a6');}}
 // A living scalloped bell, with separate inner membrane and radial organs.
 c.save();c.translate(0,cy);c.scale(spread*(1+pulse),1-pulse);const membrane=c.createLinearGradient(0,-d.ry,0,d.ry*.68);
 membrane.addColorStop(0,'#edfff5');membrane.addColorStop(.27,hurt?'#efd0cb':d.hue);
 membrane.addColorStop(.74,f>=3?'#9e9ada':'#7bc2cb');membrane.addColorStop(1,'#476b8e');
 c.fillStyle=membrane;c.strokeStyle='#304159';c.lineWidth=2.3;c.beginPath();c.moveTo(-d.rx,d.ry*.5);c.bezierCurveTo(-d.rx*1.05,-d.ry*.8,-d.rx*.45,-d.ry,0,-d.ry);c.bezierCurveTo(d.rx*.65,-d.ry,d.rx*1.05,-d.ry*.45,d.rx,d.ry*.5);
 const count=d.frills||4;for(let i=count;i>0;i--){const xx=-d.rx+2*d.rx*(i-1)/count,prev=-d.rx+2*d.rx*i/count;c.quadraticCurveTo((xx+prev)/2,d.ry*.85,xx,d.ry*.5);}c.closePath();c.fill();c.stroke();
 c.save();c.clip();
 const glow=c.createRadialGradient(-d.rx*.24,-d.ry*.4,1,0,0,d.rx*.84);
 glow.addColorStop(0,'#ffffff88');glow.addColorStop(.54,'#daf3ff30');glow.addColorStop(1,'#fff5dc00');
 c.fillStyle=glow;c.fillRect(-d.rx,-d.ry,d.rx*2,d.ry*2);c.restore();
 c.strokeStyle='#f7fff6ba';c.lineWidth=1.2;c.beginPath();
 c.moveTo(-d.rx*.69,-d.ry*.38);c.quadraticCurveTo(-d.rx*.4,-d.ry*.93,d.rx*.10,-d.ry*.79);c.stroke();
 for(let i=0;i<(f===0?3:5);i++){const a=Math.PI+(i+1)*Math.PI/6;c.strokeStyle='#648d9c44';c.lineWidth=1;c.beginPath();c.moveTo(0,d.ry*.35);c.quadraticCurveTo(Math.cos(a)*d.rx*.4,-d.ry*.1,Math.cos(a)*d.rx*.87,Math.sin(a)*d.ry*.8);c.stroke();}
 if(f===2){for(const side of[-1,1]){c.fillStyle='#a0c8bb';c.beginPath();c.moveTo(side*13,-22);c.quadraticCurveTo(side*36,-12,side*34,5);c.quadraticCurveTo(side*25,0,side*19,13);c.fill();}}
 // Four soft horseshoe organs distinguish a jellyfish from a floating cat.
 for(let i=0;i<4;i++){const a=i*Math.PI/2;c.strokeStyle='#c68ba177';c.lineWidth=2;c.beginPath();c.arc(Math.cos(a)*d.rx*.2,Math.sin(a)*d.ry*.18-2,3+f*.5,.5,Math.PI*1.9);c.stroke();}
 const eyeX=d.rx*.3,eyeY=d.ry*.1,blink=hurt||!reduced&&Math.sin(t*.023)> .993;
 for(const side of[-1,1]){if(blink){c.strokeStyle='#355165';c.lineWidth=2;c.beginPath();c.moveTo(side*eyeX-3,eyeY);c.quadraticCurveTo(side*eyeX,eyeY+2,side*eyeX+3,eyeY);c.stroke();}else{oval(c,side*eyeX,eyeY,4+f*.4,5+f*.3,'#f5f7e8');oval(c,side*eyeX+(run?1:0),eyeY+.5,2.2+f*.2,3.5,'#33475f');oval(c,side*eyeX-1,eyeY-1.5,1.1,1.3,'#fff');}oval(c,side*d.rx*.5,eyeY+6,3.5,1.7,'#dfadc0aa');}
 c.strokeStyle='#56717c';c.lineWidth=1.2;c.beginPath();c.arc(0,eyeY+4,victory?4:2.6,.2,Math.PI-.2);c.stroke();
 c.save();c.globalAlpha=.45;oval(c,-d.rx*.28,-d.ry*.42,d.rx*.22,d.ry*.12,'#ffffff');c.restore();
 if(f>=1){c.strokeStyle='#f7fff6aa';c.lineWidth=1.4;c.beginPath();c.arc(0,-d.ry*.15,d.rx*.42,Math.PI*1.1,Math.PI*1.9);c.stroke();}
 for(let i=0;i<count;i++)oval(c,-d.rx+(i+.5)*2*d.rx/count,d.ry*.58,1.5,1.8,'#ffedc4');
 c.restore();c.restore();
}
export default {id:'nacar',draw,cacheKey:p=>'jelly:'+Math.floor((p.reduceMotion?0:p.t||0)/2)};
