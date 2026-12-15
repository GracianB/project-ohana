// THE LIVING WORLD v2 — Jungle (Jungla Alta / Stitcho) vertical slice.
// Decorative motion stays local to this module state (not persisted).
// Discoveries that grant rewards are persisted in game.secrets.jungle with rules.
import {sfx} from '../engine/audio.js';

const ROOM='jungle';
const SEED_IDS=['jungle-seed-a','jungle-seed-b','jungle-seed-c'];
const AWAKEN_ID='jungle-awakened';

const SEEDS=[
  // Anchored above real Jungle (w1-stitcho) ledges, not empty air.
  {id:SEED_IDS[0],x:1780,y:910,r:56,kind:'canopy',hint:'algo brilla entre las hojas...'},
  {id:SEED_IDS[1],x:3800,y:910,r:70,kind:'vine',hint:'una enredadera antigua vibra aqui'},
  {id:SEED_IDS[2],x:7200,y:800,r:60,kind:'fern',hint:'los helechos esconden un destello'},
];

const VINES=[ // decorative hanging vines (x, topY, len)
  {x:520,topY:360,len:150},{x:1500,topY:260,len:170},{x:2580,topY:430,len:140},
  {x:3520,topY:300,len:180},{x:4480,topY:360,len:150},{x:5480,topY:300,len:165},{x:6400,topY:420,len:130}
];
const FERNS=[ // ground-reactive ferns
  {x:260,y:1134},{x:1180,y:1134},{x:2280,y:1134},{x:3050,y:1134},{x:4100,y:1134},{x:5200,y:1134},{x:6100,y:1134},{x:6900,y:1134}
];

function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
function hasSecret(g,id){const v=g?.secrets?.[ROOM];return Array.isArray(v)&&v.includes(id);}
function pushSecret(g,id){
  if(!g.secrets || typeof g.secrets!=='object' || Array.isArray(g.secrets)) g.secrets={};
  if(!Array.isArray(g.secrets[ROOM])) g.secrets[ROOM]=[];
  if(g.secrets[ROOM].includes(id)) return false;
  g.secrets[ROOM].push(id); return true;
}
function heroId(g){return String(g.player?.id||'');}
function isStitcho(g){return heroId(g)==='stitcho';}

function makeMoths(){
  return [
    {x:900,y:470,vx:0.35,vy:-0.12,phase:0,kind:'moth',r:3.2,scatter:0},
    {x:1700,y:620,vx:-0.28,vy:0.1,phase:1.3,kind:'moth',r:3.0,scatter:0},
    {x:3500,y:760,vx:0.22,vy:-0.08,phase:2.1,kind:'firefly',r:2.6,scatter:0},
    {x:4700,y:540,vx:-0.3,vy:0.06,phase:0.7,kind:'firefly',r:2.8,scatter:0},
    {x:6000,y:650,vx:0.25,vy:-0.1,phase:1.8,kind:'moth',r:3.1,scatter:0},
    {x:6900,y:820,vx:-0.2,vy:0.09,phase:2.7,kind:'firefly',r:2.5,scatter:0},
  ];
}
function makeFrogs(){
  return [
    {x:760,y:1134-12,baseY:1134-12,vy:0,grounded:true,phase:0,cool:0,kind:'frog'},
    {x:2920,y:1134-12,baseY:1134-12,vy:0,grounded:true,phase:1.1,cool:0,kind:'frog'},
    {x:5050,y:1134-12,baseY:1134-12,vy:0,grounded:true,phase:2.2,cool:0,kind:'frog'},
  ];
}

export function enterJungleLiving(g){
  if(g.roomId!==ROOM){ g.jungleLiving=null; return; }
  const found=Object.fromEntries(SEED_IDS.map(id=>[id,hasSecret(g,id)]));
  g.jungleLiving={
    t:0,
    moths:makeMoths(),
    frogs:makeFrogs(),
    vines:VINES.map(v=>({ ...v, sway:0, swayVel:0 })),
    ferns:FERNS.map(f=>({ ...f, bend:0 })),
    seeds:SEEDS.map(s=>({ ...s, found:!!found[s.id], pulse:0, revealed:!!found[s.id] })),
    burst:[], // ephemeral particles (decorative)
    awakened:hasSecret(g,AWAKEN_ID),
    lastRewardAt:-9999,
  };
}

function award(g,state,msg,color='#9ff0a8'){
  g.score=(g.score||0)+75;
  if(g.player){ g.player.xp=(g.player.xp||0)+8; if(typeof g.player.health==='number'&&typeof g.player.maxHealth==='number') g.player.health=Math.min(g.player.maxHealth,g.player.health+2); }
  g.nums?.add?.(g.player?g.player.x+g.player.w/2:3600, g.player?g.player.y-30:900, msg, color, true);
  state.lastRewardAt=state.t;
}

function revealSeed(g,state,seed,reason){
  if(!seed||seed.found||g.player?.dead) return false;
  seed.found=true; seed.revealed=true; seed.pulse=g.reduceMotion?0:1;
  const first=pushSecret(g,seed.id);
  if(first){
    award(g,state, reason==='stitcho'?'¡STITCHO DESPIERTA LA SEMILLA!':'¡SEMILLA DE LA JUNGLA!', reason==='stitcho'?'#7edfff':'#b8ff98');
    try{sfx('pickup');}catch{}
    if(state.seeds.every(s=>s.found) && pushSecret(g,AWAKEN_ID)){
      state.awakened=true;
      g.score=(g.score||0)+150;
      if(g.player) g.player.xp=(g.player.xp||0)+15;
      g.nums?.add?.(g.player?g.player.x+g.player.w/2:3600,(g.player?g.player.y-60:860),'¡LA JUNGLA DESPIERTA!','#ffe6a3',true);
      try{sfx('magic');}catch{}
    }
    g.save?.();
  }
  return first;
}

function nearestSeed(state,px,py,maxD){
  let best=null,bestD=maxD;
  for(const s of state.seeds){ if(s.found) continue; const d=Math.hypot(px-s.x,py-s.y); if(d<bestD){bestD=d;best=s;} }
  return best;
}

export function jungleLivingPrompt(g){
  const s=g.jungleLiving,p=g.player; if(!s||!p||p.dead||g.roomId!==ROOM) return '';
  const px=p.x+p.w/2, py=p.y+p.h/2;
  const seed=nearestSeed(s,px,py,90);
  if(seed){
    if(seed.kind==='vine') return isStitcho(g)?'E / J — despierta la enredadera':'E — tocar la enredadera';
    if(seed.kind==='fern') return isStitcho(g)?'E — buscar en los helechos (Stitcho percibe mas)':'E — buscar en los helechos';
    return 'E — observar el destello';
  }
  for(const v of s.vines){ if(Math.abs(px-v.x)<40 && Math.abs(py-(v.topY+v.len*0.5))<90) return isStitcho(g)?'La enredadera reacciona a Stitcho':'La jungla se mueve contigo'; }
  return '';
}

export function interactJungleLiving(g){
  const s=g.jungleLiving,p=g.player; if(!s||!p||p.dead||g.roomId!==ROOM) return false;
  const px=p.x+p.w/2, py=p.y+p.h/2;
  const seed=nearestSeed(s,px,py,90);
  if(!seed) return false;
  if(seed.kind==='vine' && !isStitcho(g)){ seed.revealed=true; seed.pulse=0.7; }
  return revealSeed(g,s,seed,isStitcho(g)?'stitcho':'hero');
}

export function jungleLivingAbility(g,p,index){
  const s=g.jungleLiving; if(!s||!p||p.dead||g.roomId!==ROOM) return false;
  if(!isStitcho(g)) return false;
  if(index!==0 && index!==1) return false; // Stitcho J/K interaction (ability-linked discovery)
  const px=p.x+p.w/2, py=p.y+p.h/2;
  const seed=nearestSeed(s,px,py,180);
  if(!seed) return false;
  if(!g.reduceMotion) s.burst.push({x:seed.x,y:seed.y,life:1,kind:'pulse'});
  try{sfx('ui');}catch{}
  return revealSeed(g,s,seed,'stitcho');
}

export function updateJungleLiving(g){
  const s=g.jungleLiving; if(!s||g.roomId!==ROOM) return;
  s.t++;
  const p=g.player;
  const px=p?(p.x+p.w/2):0, py=p?(p.y+p.h/2):0;
  const pvx=p?(p.vx||0):0, pvy=p?(p.vy||0):0;
  const speed=Math.hypot(pvx,pvy);
  const moving=speed>1.5;
  const fast=speed>5.5;
  const stitcho=isStitcho(g);
  const reduce=!!g.reduceMotion;

  for(const v of s.vines){
    const dx=px-v.x, dy=py-(v.topY+v.len*0.55);
    const near=Math.max(0,1-Math.hypot(dx,dy)/180);
    const target = (moving?dx*0.015*near:0) + (reduce?0:Math.sin((s.t*0.02)+(v.x*0.01))*2);
    v.swayVel += (target - v.sway)*0.08;
    v.swayVel *= 0.86;
    v.sway += v.swayVel;
    v.sway = clamp(v.sway,-28,28);
  }
  for(const f of s.ferns){
    const d=Math.abs(px-f.x);
    const near=Math.max(0,1-d/140);
    const target=(moving?(pvx*0.6*near):0) + (reduce?0:Math.sin(s.t*0.03+f.x*0.02)*1.5);
    f.bend += (target-f.bend)*0.12;
    f.bend = clamp(f.bend,-18,18);
  }

  for(const m of s.moths){
    m.scatter=Math.max(0,(m.scatter||0)-0.02);
    const dx=(m.x-px), dy=(m.y-py), dist=Math.hypot(dx,dy)||1;
    const scareRadius = m.kind==='firefly'?120:150;
    const heroMod = heroId(g)==='frita' ? 1.25 : heroId(g)==='chispin' ? 0.8 : 1.0;
    if(dist < scareRadius){
      const push=(1-dist/scareRadius)* (fast?2.2:1.0) * heroMod;
      m.vx += (dx/dist)*push*0.18;
      m.vy += (dy/dist)*push*0.12 - 0.02;
      if(fast && dist<90) m.scatter=1;
    }
    const idle= reduce?0:1;
    m.vx += Math.sin(s.t*0.01 + m.phase)*0.01*idle;
    m.vy += Math.cos(s.t*0.013 + m.phase*1.3)*0.008*idle;
    if(stitcho && dist<160){ m.vx*=0.96; m.vy*=0.96; }
    m.vx*=0.94; m.vy*=0.94;
    m.x += m.vx; m.y += m.vy;
    if(m.x<80) m.vx+=0.2; if(m.x>7120) m.vx-=0.2;
    if(m.y<260) m.vy+=0.15; if(m.y>1080) m.vy-=0.15;
  }

  for(const frog of s.frogs){
    frog.cool=Math.max(0,frog.cool-1);
    const d=Math.abs(px-frog.x);
    const near=d<120 && Math.abs(py-frog.baseY)<180;
    if(frog.grounded){
      frog.y=frog.baseY;
      if(near && frog.cool===0 && !reduce){
        frog.grounded=false;
        frog.vy = -4.2 - (fast?1.4:0);
        frog.vx = (frog.x<px?-1:1) * (1.6 + (fast?1.2:0));
        frog.cool=70;
        if(fast && !s.seeds[0].found && Math.abs(frog.x-s.seeds[0].x)<260) s.seeds[0].revealed=true;
      }
    } else {
      frog.vy += 0.22;
      frog.x += frog.vx;
      frog.y += frog.vy;
      frog.vx *= 0.98;
      if(frog.y>=frog.baseY){ frog.y=frog.baseY; frog.vy=0; frog.grounded=true; frog.vx=0; }
    }
    frog.x=clamp(frog.x,120,7080);
  }

  if(fast && !p?.dead && Math.abs(px-s.seeds[0].x)<220 && Math.abs(py-s.seeds[0].y)<180){
    s.seeds[0].revealed=true;
    if(!reduce && s.burst.length<24) for(let i=0;i<4;i++) s.burst.push({x:s.seeds[0].x+((i%3)-1)*10,y:s.seeds[0].y+((i%2)*8-4),vx:((i%3)-1)*0.8,vy:-0.8-i*0.1,life:1,kind:'leaf'});
  }
  if(!p?.dead && Math.abs(px-s.seeds[2].x)<90 && Math.abs(py-s.seeds[2].y)<120) s.seeds[2].revealed=true;
  if(!p?.dead && Math.abs(px-s.seeds[1].x)<120 && Math.abs(py-s.seeds[1].y)<120 && (stitcho||speed<0.6)) s.seeds[1].revealed=true;

  for(const seed of s.seeds){
    if(seed.found) continue;
    seed.pulse=reduce?0:Math.max(0,seed.pulse-0.02);
    if(!p?.dead && seed.revealed){
      const d=Math.hypot(px-seed.x,py-seed.y);
      if(d < seed.r){ revealSeed(g,s,seed,stitcho?'stitcho':'touch'); }
    }
  }

  for(const b of s.burst){ b.x+=(b.vx||0); b.y+=(b.vy||0); b.vy=(b.vy||0)+0.01; b.life-=0.02; }
  s.burst=s.burst.filter(b=>b.life>0).slice(-30);
}

export function drawJungleLiving(ctx,g,cam,t){
  const s=g.jungleLiving; if(!s||g.roomId!==ROOM||!ctx) return;
  const camX=cam?.x||0, camY=cam?.y||0;
  const W=g.viewW||1280, H=g.viewH||720;
  const stitcho=isStitcho(g);
  const reduce=!!g.reduceMotion;

  for(const f of s.ferns){
    const x=f.x-camX, y=f.y-camY;
    if(x<-80||x>W+80||y<-120||y>H+120) continue;
    ctx.save();
    ctx.strokeStyle = stitcho ? '#7ef2a6' : '#5ecb7a';
    ctx.lineWidth=2.2;
    for(let i=-2;i<=2;i++){
      const bx=i*10;
      ctx.beginPath();
      ctx.moveTo(x+bx,y);
      ctx.quadraticCurveTo(x+bx+f.bend*0.6+i*2, y-18-Math.abs(i)*2, x+bx+f.bend+i*4, y-34-Math.abs(i)*3);
      ctx.stroke();
    }
    ctx.restore();
  }

  for(const v of s.vines){
    const x=v.x-camX, top=v.topY-camY;
    if(x<-60||x>W+60) continue;
    ctx.save();
    ctx.strokeStyle='#6fb36a';
    ctx.lineWidth=3;
    ctx.beginPath();
    ctx.moveTo(x,top);
    ctx.quadraticCurveTo(x+v.sway, top+v.len*0.5, x+v.sway*0.4, top+v.len);
    ctx.stroke();
    ctx.fillStyle='#8fe08a';
    for(let k=1;k<=4;k++){
      const ly=top + v.len*(k/5);
      const lx=x + v.sway*(k/5);
      ctx.beginPath(); ctx.ellipse(lx+4,ly,6,2.6,0.4+v.sway*0.01,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();
  }

  for(const seed of s.seeds){
    const x=seed.x-camX, y=seed.y-camY;
    if(x<-60||x>W+60||y<-60||y>H+60) continue;
    if(seed.found){
      ctx.save(); ctx.globalAlpha=0.18; ctx.fillStyle='#d8ffd0'; ctx.beginPath(); ctx.arc(x,y,10,0,Math.PI*2); ctx.fill(); ctx.restore();
      continue;
    }
    if(!seed.revealed && seed.kind!=='canopy') {
      ctx.save(); ctx.globalAlpha=reduce?0.15:0.12+0.06*Math.sin(t*0.05+seed.x*0.01); ctx.fillStyle='#baffc8'; ctx.beginPath(); ctx.arc(x,y,6,0,Math.PI*2); ctx.fill(); ctx.restore();
      continue;
    }
    const pulse=reduce?0.9:0.7+0.3*Math.sin(t*0.08 + seed.x*0.02) + seed.pulse*0.6;
    ctx.save();
    if(!reduce) ctx.globalCompositeOperation='lighter';
    ctx.globalAlpha=0.25*pulse;
    ctx.fillStyle=seed.kind==='vine'?'#7ef2c4':'#d8ff8a';
    ctx.beginPath(); ctx.arc(x,y,18,0,Math.PI*2); ctx.fill();
    ctx.globalAlpha=0.9;
    ctx.fillStyle='#f4ffe6';
    ctx.beginPath(); ctx.arc(x,y,4.5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle=seed.kind==='vine'?'#9fffe0':'#fff6a8';
    ctx.lineWidth=1.2;
    ctx.beginPath(); ctx.arc(x,y,reduce?9:9+Math.sin(t*0.1)*1.5,0,Math.PI*2); ctx.stroke();
    ctx.restore();
  }

  for(const frog of s.frogs){
    const x=frog.x-camX, y=frog.y-camY;
    if(x<-40||x>W+40||y<-40||y>H+40) continue;
    ctx.save();
    ctx.fillStyle = stitcho ? '#8ef7a0' : '#74d68a';
    ctx.beginPath(); ctx.ellipse(x,y,8,5,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle='#1f4a2a';
    ctx.beginPath(); ctx.arc(x+2,y-2,1.5,0,Math.PI*2); ctx.fill();
    ctx.strokeStyle='#5fbe72'; ctx.lineWidth=1.5;
    ctx.beginPath(); ctx.moveTo(x-6,y+2); ctx.lineTo(x-10,y+6); ctx.moveTo(x+6,y+2); ctx.lineTo(x+10,y+6); ctx.stroke();
    ctx.restore();
  }

  for(const m of s.moths){
    const x=m.x-camX, y=m.y-camY;
    if(x<-30||x>W+30||y<-30||y>H+30) continue;
    ctx.save();
    if(m.kind==='firefly'){
      if(!reduce) ctx.globalCompositeOperation='lighter';
      const a=reduce?0.5:0.35+0.25*Math.sin(t*0.12+m.phase);
      ctx.globalAlpha=a;
      ctx.fillStyle= heroId(g)==='chispin' ? '#fff59a' : '#c8ff9a';
      ctx.beginPath(); ctx.arc(x,y,4.5,0,Math.PI*2); ctx.fill();
      ctx.globalAlpha=a*0.8; ctx.fillStyle='#fff8d0'; ctx.beginPath(); ctx.arc(x,y,1.8,0,Math.PI*2); ctx.fill();
    } else {
      ctx.globalAlpha=0.55;
      ctx.fillStyle='#d7c6ff';
      const flap=reduce?0:Math.sin(t*0.2+m.phase)*2.2;
      ctx.beginPath(); ctx.ellipse(x-flap,y,4.2,2.4,-0.4,0,Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(x+flap,y,4.2,2.4,0.4,0,Math.PI*2); ctx.fill();
      ctx.fillStyle='#f7f0ff'; ctx.fillRect(x-0.5,y-2,1,4);
    }
    ctx.restore();
  }

  if(reduce) return;
  for(const b of s.burst){
    const x=b.x-camX, y=b.y-camY;
    if(x<-20||x>W+20||y<-20||y>H+20) continue;
    ctx.save(); ctx.globalAlpha=clamp(b.life,0,1)*0.7;
    ctx.fillStyle=b.kind==='pulse'?'#9fffe8':'#a7f08f';
    ctx.beginPath(); ctx.arc(x,y,b.kind==='pulse'?4:2.5,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
}

export function jungleLivingSnapshot(g){
  const s=g.jungleLiving; if(!s) return null;
  return {
    room:g.roomId,
    awakened:!!s.awakened,
    seeds:s.seeds.map(x=>({id:x.id,found:!!x.found,revealed:!!x.revealed,kind:x.kind})),
    moths:s.moths.length,
    frogs:s.frogs.length,
  };
}
