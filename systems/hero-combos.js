import {planEleventhLight} from '../characters/nacar-revolution.js';
const mid=e=>({x:e.x+e.w/2,y:e.y+e.h/2});
const living=e=>e&&e.hp>0&&!e.dying&&!e.fell;
const close=(g,x,y,r)=>g.enemies.filter(living).filter(e=>Math.hypot(mid(e).x-x,mid(e).y-y)<r);
export const HERO_POWERS=Object.freeze({
 nacar:['Salto de espuma','LA UNDÉCIMA LUZ','Impulso ascendente que deja una burbuja en el punto de partida.','Oscurece el fondo y enciende cinco perlas gigantes: escudo y cura para la familia, marca de luz para los enemigos; tus perlas ancladas explotan como menores extra.'],
 kilo:['Remate aloha','A compás del sol','Acierta tres ataques H o J en cualquier orden; cuando ponga I LISTO, pulsa I: paso evasivo y golpe ascendente.','Carga 100 causando daño real; pulsa P para lanzar y al ritmo de sus tres señales para ampliar ondas y daño.'],
 stitcho:['Rebote 626','Flota cruzada','Rebota hacia el siguiente enemigo al acertar con paso acrobático de plasma.','La flota 626 bombardea la zona señalada con rayos orbitales de plasma.'],
 chispin:['Carrera relámpago','Tormenta enlazada','Cruza enemigos y conecta las marcas de J.','Detona las marcas y encadena descargas.'],
 cat:['Garra ascendente','Cacería lunar','Zarpazo aéreo que rebota al acertar.','Persigue tus presas y termina con una caída lunar.'],
 dragon:['Picado del cometa','Vuelo volcánico','Pica y recupera altura al golpear.','Dirige el vuelo y deja una estela de fuego.'],
 dino:['Carga fósil','Estampida ancestral','Carga pesada y onda fósil al terminar.','Encadena tres saltos y golpes de suelo.'],
 frita:['Derrape de aceite','Freidora exprés','Deslízate dejando aceite en el recorrido.','Enciende tus pistas de aceite y acaba con una explosión.'],
 pizza:['Porción de regreso','Rueda de pizza','La porción golpea una vez por trayecto. Recógela al regresar.','Conduce la rueda y lanza porciones al terminar.'],
 yomi:['Salto de datos','Tres respuestas','Se teletransporta entre enemigos analizados y recuerda el recorrido.','Tres pensamientos repiten tus tres últimos golpes como runas de código.'],
 ia:['Salto de datos','Zona de contención','Avanza con una ráfaga corta para abrirse paso.','Mira hacia un enemigo analizado y pulsa P para gastar su marca. Tres pulsos golpean el lugar fijado. Sin marca, los pulsos cubren una zona menor delante de ti.'],
 cuerno:['Lanza de aurora','Arco de constelaciones','Carga atravesando una fila de enemigos.','Salta sobre un arco y deja caer lanzas tras de ti.'],
});
export function beginHeroPower(g,index,s){
 const p=g.player,id=p.id,c=mid(p),face=p.facing||1,final=index===5;
 const move={id,index,age:0,life:final?120:24,face,start:c,hit:new Set(),beats:new Set(),bonus:0,phase:0};
 if(id==='kilo'&&!final){move.speed=10+(Number(p.evo)||0)*.5;p.invuln=Math.max(p.invuln||0,10);p.vx=face*3;}
 if(final){p._finisherActive=true;move.life=id==='stitcho'?100:['yomi','ia'].includes(id)?96:120;}
 else if(id==='pizza'){
  s.shots.push({id,x:c.x,y:c.y,vx:face*12,vy:0,damage:35*(p._ovenFlat||1),kind:'return',remate:true,age:0,life:100,r:12,hit:new Set(),origin:p,_ovenI:true});move.life=1; // ohana-841 tibio=35 exactos
 }else if(id==='cat'||id==='dragon'){p.vy=id==='cat'?-9:9;p.grounded=false;move.life=32;}
 if(!final&&id==='nacar'){p.vy=-6;p.grounded=false;move.life=26;}
 if(!final&&id==='dino')move.life=32;
 if(id==='yomi'&&!final){p._spectralCuts||=[];p._spectralCuts.push({x:c.x,y:c.y,face});p._spectralCuts=p._spectralCuts.slice(-3);}
 if(id==='cat'&&final)move.prey=close(g,c.x,c.y,800).filter(e=>e._lunarMarkUntil>(g.t||0));
 if(id==='yomi'&&final)move.cuts=(p._spectralCuts||[]).map(v=>({...v}));
 if(id==='ia'&&final){
  const target=close(g,c.x,c.y,550)
   .filter(e=>e._yomiMarkUntil>(g.t||0)&&(mid(e).x-c.x)*face>=0)
   .sort((a,b)=>Math.hypot(mid(a).x-c.x,mid(a).y-c.y)-Math.hypot(mid(b).x-c.x,mid(b).y-c.y))[0];
  move.zone={...(target?mid(target):{x:c.x+face*110,y:c.y}),radius:target?112:88,marked:!!target};
  if(target)target._yomiMarkUntil=0;
  g.nums?.add?.(move.zone.x,move.zone.y-34,target?'ZONA FIJADA':'CONTENCIÓN LOCAL','#a0f4dc',true);
 }
 s.moves||=[];s.moves.push(move);return move;
}
export function rhythmPress(g){
 const m=g._evolutionAttacks?.moves?.find(m=>m.id==='kilo'&&m.index===5);if(!m)return false;
 const next=[30,60,90].find(t=>Math.abs(m.age-t)<=8&&!m.beats.has(t));
 if(next){m.beats.add(next);m.bonus++;g.nums?.add?.(g.player.x,g.player.y-25,'¡A COMPÁS!','#fff0b1',true);}return true;
}
export function updateHeroPowers(g,s,hit,color){
 const p=g.player;s.moves||=[];p._finisherActive=s.moves.some(m=>m.index===5);
 if(s.lunarDrop&&++s.lunarDrop.age>=16)s.lunarDrop=null;
 const pulse=(m,x,y,r,damage,once=true)=>{for(const e of close(g,x,y,r)){
  if(once&&m.hit.has(e))continue;const landed=hit(g,e,damage,{color:color(m.id),kx:m.face*5,ky:-4,hitstop:0});
  if(!landed)continue;m.hit.add(e);
  if(m.id==='kilo'){m.impacts||=[];if(m.impacts.length<16)m.impacts.push({...mid(e),life:12});}
  if(m.id==='cat')e._lunarMarkUntil=(g.t||0)+360;
  if(m.id==='stitcho'&&m.index===4){p.vy=-7;p.grounded=false;m.face=Math.sign(mid(close(g,x,y,400).find(v=>v!==e)||p).x-x)||-m.face;}
  if(['cat','dragon'].includes(m.id)&&m.index===4){p.vy=-11;p.grounded=false;p.jumps=Math.max(0,(p.jumps||0)-1);}
  if(m.id==='dino'&&!e.boss){e.vx=m.face*11;e.vy=-2;}
 }};
 const field=(m,x,y,r,damage,mode='burst',delay=12)=>s.fields.push({id:m.id,x,y,age:0,life:delay+20,r,damage,mode,next:delay,noCharge:m.index===5});
 for(const m of s.moves){m.age++;m.life--;m.impacts=(m.impacts||[]).filter(v=>--v.life>0);const c=mid(p),a=m.age,final=m.index===5;
  if(!final){
   if(m.id!=='pizza'){
    p.vx=m.face*(m.id==='cuerno'?13:m.id==='frita'?12:m.id==='kilo'?(a<6?3:m.speed):10);
    if(['yomi','ia'].includes(m.id))p.invuln=Math.max(p.invuln||0,2);
    if(m.id==='kilo'){if(a>=7&&a<=20)pulse(m,c.x+m.face*25,c.y,70,48+(Number(p.evo)||0)*8);}
    else {
     const timing={nacar:[4,19],dino:[6,22],yomi:[5,18],ia:[2,15]}[m.id];
     if(!timing||a>=timing[0]&&a<=timing[1])pulse(m,c.x+m.face*20,c.y,Math.max(p.w*.65,48),m.id==='cuerno'?42:32);
     if(m.id==='nacar'&&a===4)field(m,m.start.x,m.start.y,76,19,'constellation',8);
     if(m.id==='dino'&&a===22)field(m,c.x+m.face*30,c.y,88,22,'quake',5);
     if(m.id==='yomi'&&a===18)field(m,c.x+m.face*23,c.y,64,21,'pounce',8);
     if(m.id==='ia'&&a===2){
      for(const e of close(g,c.x,c.y,265)){
       const q=mid(e),dx=(q.x-c.x)*m.face;
       if(m.hit.has(e)||!(e._yomiMarkUntil>(g.t||0))||dx<0||dx>=220||Math.abs(q.y-c.y)>=24+e.h*.5)continue;
       if(!hit(g,e,52,{color:color(m.id),kx:m.face*5,ky:-4,hitstop:0,impactHero:m.id}))continue;
       m.hit.add(e);s.beams.push({id:m.id,x:c.x,y:c.y,tx:q.x,ty:q.y,life:10});
      }
     }
    }
    if(m.id==='chispin')for(const e of close(g,c.x,c.y,260))if(e._chispaMarkUntil>(g.t||0)&&!m.hit.has(e)){pulse(m,mid(e).x,mid(e).y,45,38);}
    if(m.id==='frita'&&a%6===0){s.oil||=[];s.oil.push({x:c.x,y:p.y+p.h,life:480});s.oil=s.oil.slice(-32);}
   }
  }else if(m.id==='kilo'){
   if([39,69,99].includes(a)){m.hit.clear();m.pulseAge=a;m.pulseRadius=210+m.bonus*45;pulse(m,c.x,c.y,m.pulseRadius,36+m.bonus*12);field(m,c.x,c.y,m.pulseRadius,12,'garden',1);}
  }else if(m.id==='stitcho'){
   if(a%20===1){const x=m.start.x+m.face*260,y=m.start.y;for(const side of [-1,1])s.drones.push({id:'stitcho',x:x+side*220,y:y-160,age:0,life:38,index:side===1?1:0,count:2,next:8,noCharge:true});field(m,x,y,150,38,'burst',18);}
  }else if(m.id==='chispin'){
   if(a%20===1){const list=close(g,c.x,c.y,900).sort((u,v)=>(v._chispaMarkUntil||0)-(u._chispaMarkUntil||0));let from=c;for(const e of list.slice(0,3+(Number(p.evo)||0))){const q=mid(e),marked=e._chispaMarkUntil>(g.t||0);s.beams.push({id:m.id,x:from.x,y:from.y,tx:q.x,ty:q.y,life:10});field(m,q.x,q.y,55,marked?70:32,'thunder',8);e._chispaMarkStacks=marked?1:0;e._chispaMarkUntil=marked?(g.t||0)+120:0;e._chispaMarkMax=120;from=q;}}
  }else if(m.id==='cat'){
   if(a<85){const target=(m.prey||[]).find(living)||close(g,c.x,c.y,600).find(e=>!m.hit.has(e));if(target){const q=mid(target);p.vx=Math.sign(q.x-c.x)*12;if(a%24===1)p.vy=-9;pulse(m,c.x,c.y,70,48);}}
   else {p.vy=Math.max(p.vy||0,10);if(p.grounded||a===119){pulse(m,c.x,c.y,220,65);s.lunarDrop={x:c.x,y:c.y,radius:220,age:0};m.life=0;}}
  }else if(m.id==='dragon'){
   p.vy=-2+Math.sin(a*.12)*2;p.grounded=false;p.vx=(p.facing||m.face)*8;
   if(a%10===0)field(m,c.x,p.y+p.h,70,25,'eruption',8);
  }else if(m.id==='nacar'){
   // ohana-834 · LA UNDÉCIMA LUZ: oscurece (coop ≤200 ms al 40 %), perlas
   // gigantes aliadas/enemigas y menores ancladas extra. Carga/cd intactos.
   p.vx*=.92;
   if(a===12&&!m._nacarLight){
    m._nacarLight=true;
    const coop=!!(g.onlineAdventure||g.onlineVersus);
    const plan=planEleventhLight(p._pearlField||{},[p],close(g,c.x,c.y,900),Number(p.evo)||0,(Number(g.t)||0)*16.7,coop);
    p._pearlField={pearls:plan.field.pearls,nextId:plan.field.nextId,lastCollectAt:plan.field.lastCollectAt};
    p._pearlCount=plan.field.count;
    g._nacarDarken={until:(Number(g.t)||0)+Math.round(plan.darkenMs/16.7),alpha:plan.darkenAlpha,total:Math.max(1,Math.round(plan.darkenMs/16.7))};
    for(const ally of plan.allyPearls){
      if(ally.target===p){
        p._nacarShieldHits=Math.max(Number(p._nacarShieldHits)||0,ally.shieldHits);
        p.health=Math.min(p.maxHealth||p.health,(Number(p.health)||0)+(p.maxHealth||0)*ally.healPct);
      }
    }
    for(const ep of plan.enemyPearls){
      if(hit(g,ep.target,ep.dmg,{color:'#3ae6ff',kx:m.face*5,ky:-4,hitstop:0}))
        ep.target._nacarLightUntil=(Number(g.t)||0)+Math.round(ep.markMs/16.7);
    }
    for(const minor of plan.minorPearls)
      for(const e of close(g,minor.x,minor.y,minor.radius))
        hit(g,e,minor.dmg,{color:'#9de8e2',kx:Math.sign(mid(e).x-minor.x)*5,ky:-3,hitstop:0});
    g.nums?.add?.(c.x,p.y-70,'LA UNDÉCIMA LUZ','#3ae6ff',true);
    g.nums?.add?.(c.x,p.y-46,plan.line,'#b8f0dc',true);
    g.fx?.emit?.(c.x,c.y,{color:'#3ae6ff',count:26,size:4,star:true,speed:3.6,life:20});
   }
  }else if(m.id==='dino'){
   p.vx=(p.facing||m.face)*8;if([1,40,80].includes(a)){p.vy=-10;p.grounded=false;m.phase++;}
   if(a%40===32){m.hit.clear();pulse(m,c.x,p.y+p.h,180,56);field(m,c.x,p.y+p.h,180,18,'quake',1);}
  }else if(m.id==='frita'){
   p.vx=(p.facing||m.face)*13;if(a===1)for(const oil of s.oil||[])field(m,oil.x,oil.y-30,95,44,'fryer',8);
   pulse(m,c.x,c.y,65,38);if(a===119)field(m,c.x,c.y,210,85,'fryer',1);
  }else if(m.id==='pizza'){
   p.vx=(p.facing||m.face)*11;pulse(m,c.x,c.y,Math.max(65,p.w),45*(p._ovenFlat||1)); // ohana-841 tibio=45
   if(a===119)for(let i=-2;i<=2;i++)s.shots.push({id:m.id,x:c.x,y:c.y,vx:Math.cos(i*.3)*m.face*12,vy:Math.sin(i*.3)*10,damage:40*(p._ovenFlat||1),noCharge:true,kind:'return',age:0,life:75,r:12,hit:new Set(),origin:p});
  }else if(m.id==='ia'){
   if([12,40,68].includes(a)){
    const {x,y,radius,marked}=m.zone;
    field(m,x,y,radius,marked?58:34,'constellation',8);
   }
  }else if(m.id==='yomi'){
   if([12,40,68].includes(a)){const cut=m.cuts[Math.floor(a/28)]||{...m.start,face:m.face};field(m,cut.x+cut.face*80,cut.y,130,72,'pounce',12);s.beams.push({id:m.id,x:cut.x,y:cut.y,tx:cut.x+cut.face*190,ty:cut.y,life:18});}
  }else if(m.id==='cuerno'){
   if(a===1){p.vy=-12;p.grounded=false;}p.vx=m.face*6;
   if(a%12===0){const below=close(g,c.x,c.y+120,450).filter(e=>Math.abs(mid(e).x-c.x)<100).sort((u,v)=>Math.abs(mid(u).y-c.y)-Math.abs(mid(v).y-c.y))[0];field(m,c.x,below?mid(below).y:p.y+p.h+80,85,45,'constellation',18);}
  }
 }
 s.moves=s.moves.filter(m=>m.life>0);s.oil=(s.oil||[]).filter(o=>--o.life>0);p._finisherActive=s.moves.some(m=>m.index===5);
}
function drawKiloPower(ctx,m,p,x,y,cam){
 ctx.strokeStyle=m.index===5?'#fff1b5':'#b6f5ed';ctx.lineWidth=3;ctx.globalAlpha=.6;ctx.beginPath();
 if(m.index===5){
   const beats=[30,60,90],next=beats.find(v=>v>=m.age-8&&!m.beats.has(v)),ready=next!==undefined&&Math.abs(next-m.age)<=8;
   ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle='#183e48';ctx.fillRect(x-68,y-103,136,45);
   ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillStyle=ready?'#fff0a2':'#d9e5df';ctx.fillText(ready?'P — ¡AHORA!':'SIGUE EL COMPÁS',x,y-86);
   beats.forEach((beat,i)=>{const bx=x+(i-1)*34,hit=m.beats.has(beat),miss=m.age>beat+8&&!hit;
    ctx.fillStyle=hit?'#b6f5cd':miss?'#ac8494':'#efe4c0';ctx.beginPath();ctx.arc(bx,y-70,hit?5:3,0,Math.PI*2);ctx.fill();
    if(!hit&&!miss){ctx.strokeStyle='#ffe492';ctx.lineWidth=2;ctx.beginPath();ctx.arc(bx,y-70,5+Math.min(22,Math.abs(beat-m.age)*.55),0,Math.PI*2);ctx.stroke();}
   });
   const flash=m.age-(m.pulseAge??-100);if(flash>=0&&flash<14){ctx.globalAlpha=(1-flash/14)*.7;ctx.strokeStyle='#fff0a2';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,p.y+p.h-cam.y,m.pulseRadius,m.pulseRadius*.24,0,0,Math.PI*2);ctx.stroke();}
   ctx.beginPath();
  }
 else{
   const strike=m.age>=7&&m.age<=20,reach=strike?70:34,tx=x+m.face*25;
   ctx.globalAlpha=strike?.85:.5;ctx.strokeStyle=strike?'#ffe39a':'#e9a5bd';ctx.lineWidth=strike?4:2;
   ctx.ellipse(tx,y,reach*.65,reach,strike?m.face*.3:0,m.face>0?-1.4:1.74,m.face>0?1.4:4.54);
   for(let i=0;i<5;i++){const u=i/4,xx=x-m.face*(18+u*50),yy=y+Math.sin(u*Math.PI)*12;ctx.fillStyle=i%2?'#ffd998':'#efb1bd';ctx.fillRect(xx,yy,4,2);}
  }
 ctx.stroke();
 for(const impact of m.impacts||[]){ctx.globalAlpha=impact.life/12;ctx.strokeStyle='#fff0b1';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+impact.x-cam.x)/2,y-40,impact.x-cam.x,impact.y-cam.y);ctx.stroke();}
}
function drawPowerMovement(ctx,m,p,cam,reduced) {
 const x=p.x+p.w/2-cam.x,y=p.y+p.h/2-cam.y,face=m.face;
 const phase=reduced?0:m.age*.13,alpha=m.index===5?.58:Math.min(.77,.2+m.life/28);
 ctx.globalAlpha=alpha;ctx.lineJoin='round';ctx.lineCap='round';ctx.lineWidth=3;
 ctx.beginPath();
 if(m.id==='stitcho'&&m.index===4){
  ctx.strokeStyle='#86effb';ctx.ellipse(x,y,Math.max(p.w,p.h)*.73,17,face*phase,-2.45,1.5);
 }else if(m.id==='chispin'&&m.index===4){
  ctx.strokeStyle='#f9e696';
  ctx.moveTo(x-face*64,y+10);ctx.lineTo(x-face*42,y-12);ctx.lineTo(x-face*22,y+7);
  ctx.lineTo(x+face*7,y-15);ctx.lineTo(x+face*41,y);
 }else if(m.id==='cat'&&m.index===4){
  ctx.strokeStyle='#f7bde4';
  for(let i=-1;i<=1;i++){
   ctx.moveTo(x+face*(6+i*7),y+i*13+16);
   ctx.quadraticCurveTo(x+face*(45+i*7),y+i*13+10,x+face*(39+i*7),y+i*13-31);
  }
 }else if(m.id==='dragon'){
  ctx.strokeStyle='#ff9e65';
  for(let i=0;i<3;i++){
   ctx.moveTo(x-face*(9+i*8),y+(i-1)*13);
   ctx.quadraticCurveTo(x-face*(51+i*6),y+(m.index===5?12:-14)+i*8,x-face*(76+i*6),y+Math.sin(phase+i)*10);
  }
 }else if(m.id==='dino'){
  ctx.strokeStyle='#cadca2';
  ctx.moveTo(x-face*7,y+22);ctx.lineTo(x-face*34,y+24);
  ctx.lineTo(x-face*41,y+35);ctx.lineTo(x-face*62,y+29);
 }else if(m.id==='frita'){
  ctx.strokeStyle='#f7c56a';
  for(let i=0;i<3;i++){
   ctx.moveTo(x-face*19,y-2+i*9);
   ctx.quadraticCurveTo(x-face*43,y+11+i*10,x-face*(67+i*8),y+17+i*8);
  }
 }else if(m.id==='pizza'&&m.index===5){
  ctx.strokeStyle='#ffb067';const radius=Math.max(p.w,p.h)*.68;
  ctx.arc(x,y,radius,phase,phase+Math.PI*1.66);
  ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(phase)*radius,y+Math.sin(phase)*radius);
 }else if(['ia','yomi'].includes(m.id)&&m.index===4){
  ctx.strokeStyle=m.id==='ia'?'#91f6d2':'#eab7c8';
  for(let i=0;i<3;i++){
   const px=x-face*(18+i*16),py=y-10+i*9;
   ctx.moveTo(px,py-7);ctx.lineTo(px-face*10,py-7);ctx.lineTo(px-face*10,py+7);
  }
 }else if(m.id==='cuerno'){
  ctx.strokeStyle='#b2eee1';
  for(let i=0;i<3;i++){
   ctx.moveTo(x-face*(7+i*9),y-10+i*14);
   ctx.quadraticCurveTo(x-face*(40+i*6),y-29+i*16,x-face*(68+i*8),y+3+i*5);
  }
 }else if(m.id==='nacar'&&m.index===4){
  ctx.strokeStyle='#b3f8df';
  ctx.moveTo(x-face*46,y+20);
  ctx.quadraticCurveTo(x-face*16,y-18,x+face*29,y+3);ctx.quadraticCurveTo(x+face*32,y+16,x+face*8,y+20);
 }
 ctx.stroke();
}
export function drawHeroPowers(ctx,g,cam){
 const s=g._evolutionAttacks;if(!s)return;
 ctx.save();
 for(const o of s.oil||[]){
  ctx.fillStyle='#d8964977';ctx.beginPath();ctx.ellipse(o.x-cam.x,o.y-cam.y-2,35,5,0,0,Math.PI*2);ctx.fill();
 }
 for(const m of s.moves||[]){
  const p=g.player;
  if(m.id==='kilo')drawKiloPower(ctx,m,p,p.x+p.w/2-cam.x,p.y+p.h/2-cam.y,cam);
  else drawPowerMovement(ctx,m,p,cam,!!g.reduceMotion);
 }
 if(s.lunarDrop){
  const {x,y,radius,age}=s.lunarDrop;
  ctx.globalAlpha=(1-age/16)*.65;ctx.strokeStyle='#efd1f6';ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(x-cam.x,y-cam.y,radius,0,Math.PI*2);ctx.stroke();
 }
 ctx.restore();
}
