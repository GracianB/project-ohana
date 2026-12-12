import {movePlatform,drawPlatformRail} from './moving-platforms.js';
const SONG='hub-aloha-song';
const DISCOVERIES=Object.freeze([
 {id:'hub-wind-bell-east',x:1880,y:820,kind:'bell',hint:'una campana responde al viento'},
 {id:'hub-wind-bell-sky',x:3340,y:470,kind:'bell',hint:'el aire guarda una segunda voz'},
 {id:'hub-swallow-story',x:4200,y:920,kind:'story',hint:'las golondrinas dibujan el camino de vuelta'}
]);
const CURRENT_BANDS=Object.freeze([
 {x:1210,y:650,w:780,h:310,dx:.055,dy:-.035},
 {x:2470,y:450,w:620,h:500,dx:.02,dy:-.075},
 {x:3420,y:430,w:900,h:520,dx:-.045,dy:-.02}
]);
function hasSecret(g,id){return !!g.secrets?.hub?.includes(id);}
function claim(g,s,item,source){
 if(s.discoveries[item.id])return false;
 s.discoveries[item.id]=true;
 g.secrets||={};g.secrets.hub||=[];
 if(!g.secrets.hub.includes(item.id))g.secrets.hub.push(item.id);
 g.score=(g.score||0)+90;
 if(g.player)g.player.xp=(g.player.xp||0)+4;
 g.nums?.add?.(item.x,item.y-46,source==='nacar'?'¡NÁCAR LEE LA CORRIENTE!':'¡DESCUBRIMIENTO DEL CLARO!','#b9f5ff',true);
 g.save?.();
 return true;
}
export function installKiloGrove(room){
 room.plats=[
  [0,1134,1190,126],[1290,1134,1050,126],[2440,1134,1760,126],[160,1054,250,22],[270,960,330,22],
  [690,880,260,22],[990,730,270,22],
  [2150,894,260,22],[2220,780,255,22],[2490,974,250,22],[2620,1054,220,22],
  [3180,814,260,22],[3000,574,260,22],[2720,334,260,22],[2850,14,300,22],[3650,960,260,22]
 ];
 if(room.checkpoints&&!room.checkpoints.some(c=>c.id==='hub-guardian'))room.checkpoints.push({id:'hub-guardian',x:3000,y:1134,sector:2});
 room.upExit={x:2850,w:300,dest:'ridge'};
 room.hazards=[1190,2340].map((x,i)=>({id:`hub-abyss-${i}`,x,y:1100,w:100,h:360,type:'death',dest:null,label:'ABISMO MORTAL',color:'#ff8e86'}));
 room.orbs=[[390,910],[1110,675],[1440,665],[1850,665],[2260,835],[3120,515],[2820,275],[3780,905]];
 room.hint='Toca las flores con J si eres Kilo, o usa E junto al instrumento. La balsa cruza el claro; la flor ascensor sube al mirador.';
}
function makeSwallows(){return [
 {x:1450,y:540,vx:.8,vy:.1,phase:0},
 {x:2780,y:310,vx:-.65,vy:.05,phase:1.7},
 {x:3920,y:610,vx:.55,vy:-.08,phase:3.1}
];}
export function enterKiloGrove(g){
 if(g.roomId!=='hub'||(g.player?.id==='stitcho'&&g.personalAdventureSolo)){g.kiloGrove=null;return;}
 const lifts=[
  {axis:'x',x:1430,y:894,span:540,period:360},
  {axis:'y',x:2850,y:1054,span:960,period:480}
 ].map(m=>{m.start=Number(g.t)||0;const platform={x:m.x,y:m.y,w:m.axis==='y'?240:190,h:22,_campaignLift:true};g.platforms.push(platform);return {platform,motion:m};});
 g.kiloGrove={lifts,shrine:{x:980,y:1094},song:!!g.secrets?.hub?.includes(SONG),pulse:0,source:null,
  currents:CURRENT_BANDS.map(c=>({...c,flow:0})),swallows:makeSwallows(),discoveries:Object.fromEntries(DISCOVERIES.map(d=>[d.id,hasSecret(g,d.id)])),lastDiscoveryAt:-9999};
 g.kiloGrove.fragile=g.platforms.filter(p=>p.h<40&&!p._campaignLift&&[690,2150,2490].includes(p.x)).map(p=>{p._crumbles=true;return {platform:p,age:0,restore:0,w:p.w,x:p.x};});
}
function near(g,range=140){const s=g.kiloGrove,p=g.player;return !!s&&!!p&&!p.dead&&Math.hypot(p.x+p.w/2-s.shrine.x,p.y+p.h/2-s.shrine.y)<range;}
function nearestDiscovery(g,s,range=110){const p=g?.player;if(!s||!p)return null;const px=p.x+p.w/2,py=p.y+p.h/2;let best=null,dist=range;for(const item of DISCOVERIES){if(s.discoveries[item.id])continue;const d=Math.hypot(px-item.x,py-item.y);if(d<dist){dist=d;best=item;}}return best;}
function sing(g,source){
 const s=g.kiloGrove;if(!s)return false;
 s.pulse=100;s.source=source;
 if(!s.song){s.song=true;g.secrets||={};g.secrets.hub||=[];if(!g.secrets.hub.includes(SONG)){g.secrets.hub.push(SONG);g.score=(g.score||0)+300;g.player.xp=(g.player.xp||0)+12;g.save?.();}}
 g.nums?.add?.(s.shrine.x,s.shrine.y-70,source==='kilo'?'¡EL CLARO CANTA CONTIGO!':'¡MELODÍA DEL CLARO!','#ffe6a3',true);return true;
}
export function groveAbility(g,p,index){
 if(!p||p.dead||!g.kiloGrove)return false;
 const s=g.kiloGrove;
 if(p.id==='kilo'&&[0,1].includes(index)&&near(g,280)){
  if(index===0&&(p.facing||1)*(s.shrine.x-(p.x+p.w/2))<0)return false;
  return sing(g,'kilo');
 }
 const item=nearestDiscovery(g,s,180);
 if(item&&((p.id==='nacar'&&index===0)||(p.id==='kilo'&&index===1))){s.pulse=70;return claim(g,s,item,p.id);}
 return false;
}
export function interactGrove(g){
 if(!g?.kiloGrove||!g.player)return false;
 if(near(g))return sing(g,'instrument');
 const item=nearestDiscovery(g,g.kiloGrove,110);
 return item?claim(g,g.kiloGrove,item,g.player?.id):false;
}
export function grovePrompt(g){
 if(!g?.kiloGrove||!g.player)return '';
 if(near(g))return g.player.id==='kilo'?'J · canta al claro / E · ukelele':'E · toca el ukelele del claro';
 const item=nearestDiscovery(g,g.kiloGrove,180);
 if(item)return g.player?.id==='nacar'?'J · leer la corriente':'E · escuchar la campana';
 return '';
}
export function updateKiloGrove(g){
 const s=g.kiloGrove;if(!s)return;s.pulse=Math.max(0,s.pulse-1);
 for(const l of s.lifts)movePlatform(g,l.platform,l.motion);
 for(const f of s.fragile||[]){
  if(f.restore>0){if(--f.restore===0){f.platform.w=f.w;f.age=0;}continue;}
  const p=g.player,standing=p?.grounded&&Math.abs(p.y+p.h-f.platform.y)<4&&p.x+p.w>f.x&&p.x<f.x+f.w;
  if(standing||f.age>0)f.age++;
  if(f.age>=45){f.platform.w=0;f.restore=240;}
 }
 const p=g.player;if(!p)return;
 for(const c of s.currents){
  const inside=p.x+p.w>c.x&&p.x<c.x+c.w&&p.y+p.h>c.y&&p.y<c.y+c.h;
  c.flow=inside?Math.min(1,c.flow+.08):Math.max(0,c.flow-.04);
  if(inside&&!g.reduceMotion){const affinity=p.id==='nacar'?1.45:p.id==='kilo'?1.2:.75;p.vx=(p.vx||0)+c.dx*c.flow*affinity;p.vy=(p.vy||0)+c.dy*c.flow*affinity;}
 }
  for(const bird of s.swallows){
  if(g.reduceMotion)continue;
  const dx=(p.x+p.w/2)-bird.x,dy=(p.y+p.h/2)-bird.y,d=Math.hypot(dx,dy)||1;
  if(d<180){bird.vx-=dx/d*.018;bird.vy-=dy/d*.012;}
  bird.vx+=Math.sin((g.t||0)*.012+bird.phase)*.008;bird.vy+=Math.cos((g.t||0)*.016+bird.phase)*.006;
  bird.vx*=.985;bird.vy*=.985;bird.x+=bird.vx;bird.y+=bird.vy;
 }
 if(s.song&&p.id==='kilo'&&!p.grounded&&Math.abs(p.x+p.w/2-980)<55&&p.y>650&&p.y<1090&&p.vy>-.8&&!p._dropWasHeld){p.vy=-3.2;p._pmove='float';}
}
export function drawKiloGrove(ctx,g,cam,t){
 const s=g.kiloGrove;if(!s)return;
 for(const l of s.lifts)drawPlatformRail(ctx,l.platform,l.motion,cam);
 for(const f of s.fragile||[])if(!f.restore){ctx.save();ctx.strokeStyle=f.age?'#ffd36a':'#e9bdad';ctx.lineWidth=2;const x=f.x-cam.x,y=f.platform.y-cam.y;for(let i=0;i<3;i++){const xx=x+f.w*(i+1)/4;ctx.beginPath();ctx.moveTo(xx-4,y+3);ctx.lineTo(xx+3,y+10);ctx.lineTo(xx-3,y+19);ctx.stroke();}ctx.restore();}
 for(const c of s.currents){const x=c.x-cam.x,y=c.y-cam.y;if(x+c.w<0||x>(g.viewW||1280)+100)continue;ctx.save();ctx.globalAlpha=.08+.08*c.flow;ctx.strokeStyle='#a8edff';ctx.lineWidth=2;for(let i=0;i<4;i++){const yy=y+50+i*55;ctx.beginPath();ctx.moveTo(x,yy);ctx.bezierCurveTo(x+c.w*.3,yy-20,x+c.w*.6,yy+18,x+c.w,yy-12);ctx.stroke();}ctx.restore();}
 for(const bird of s.swallows){const x=bird.x-cam.x,y=bird.y-cam.y;ctx.save();ctx.globalAlpha=.7;ctx.strokeStyle='#d7f2ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x-5,y,7,Math.PI*1.1,Math.PI*1.85);ctx.arc(x+5,y,7,Math.PI*1.15,Math.PI*1.9);ctx.stroke();ctx.restore();}
 for(const item of DISCOVERIES){if(s.discoveries[item.id])continue;const x=item.x-cam.x,y=item.y-cam.y;ctx.save();ctx.globalAlpha=.28+.12*Math.sin((g.reduceMotion?0:t)*.05+x*.01);ctx.strokeStyle=item.kind==='story'?'#ffd98a':'#b9f5ff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.stroke();ctx.restore();}
 for(const xx of [3050,3750]){const x=xx-cam.x,y=1134-cam.y;ctx.save();ctx.fillStyle='#765544';ctx.fillRect(x-5,y-142,10,142);ctx.fillStyle='#e9b584';ctx.beginPath();ctx.ellipse(x,y-142,15,10,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f2cc99';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y-125);ctx.lineTo(x+48,y-105);ctx.stroke();ctx.fillStyle='#bc6c80';ctx.beginPath();ctx.moveTo(x+8,y-121);ctx.lineTo(x+40,y-108);ctx.lineTo(x+12,y-84);ctx.closePath();ctx.fill();ctx.restore();}
 const x=s.shrine.x-cam.x,y=s.shrine.y-cam.y;ctx.save();ctx.strokeStyle='#665542';ctx.lineWidth=5;ctx.fillStyle='#ddbb77';ctx.beginPath();ctx.ellipse(x,y+15,27,18,-.3,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#68513c';ctx.beginPath();ctx.arc(x,y+13,6,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(x+12,y+4);ctx.lineTo(x+37,y-35);ctx.stroke();if(s.song||s.pulse){ctx.strokeStyle='#ffe8a6';ctx.lineWidth=2;for(let i=0;i<4;i++){const yy=y-12-i*30,xx=x+Math.sin((g.reduceMotion?0:t)*.04+i)*24;ctx.beginPath();ctx.arc(xx,yy,4,0,Math.PI*2);ctx.stroke();}}ctx.font='600 12px sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffefbf';ctx.fillText('EL UKELELE DEL CLARO',x,y+55);ctx.restore();
}
export function groveSnapshot(g){const s=g.kiloGrove;return s?{song:s.song,source:s.source,lifts:s.lifts.map(l=>({axis:l.motion.axis,x:l.platform.x,y:l.platform.y,w:l.platform.w,h:l.platform.h})),discoveries:{...s.discoveries},currentFlow:s.currents.map(c=>Number(c.flow.toFixed(2))),swallows:s.swallows.length}:null;}
