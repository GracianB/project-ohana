// Optional pieces of the Claro react to feet, notes and the interact action.
const ROOM='w1-kilo',FLOOR=1134,TAU=Math.PI*2;
const OBJECTS=[
 {id:'stone',x:354,kind:'water',name:'Piedra de la bienvenida',text:'Desde esta piedra, Kilo veía el reflejo de la casa. Sabía que todavía había alguien despierto.'},
 {id:'clover',x:1174,kind:'flower',name:'Hibisco dormido',text:'«Canta, aunque sea bajito», le decían. El hibisco siempre se abría un poquito más.'},
 {id:'bark',x:2440,kind:'chime',name:'Campanas de corteza',text:'El escudo del cangrejo protege de frente. Una nota rebotada puede encontrarle la espalda.'},
 {id:'willow',x:4060,kind:'chime',name:'Cintas del viento',text:'Los nudos señalan el camino alto. Sigue las cintas hasta las corrientes que llevan al dosel.'},
 {id:'pool',x:5980,kind:'water',name:'Poza de los reflejos',text:'«Uno, dos, tres». Al recordar cómo saltaba Kilo, dos nenúfares suben para hacerle sitio.'},
 {id:'letter',x:7140,kind:'flower',name:'Carta bajo el hibisco',text:'«Te hemos guardado sitio». Kilo alisó el papel antes de seguir hacia el Tambor.'},
 {id:'lantern',x:8110,kind:'chime',name:'Farol del regreso',text:'Cuando el Tambor golpee, toma distancia. Vuelve cuando baje las baquetas.'}
];
const states=new WeakMap();
const POOL_SECRET='w1-kilo-a1-pool';
const LILIES=[
 {id:'lower',x:6040,y:1050,w:95,h:16},
 {id:'upper',x:6162,y:980,w:94,h:16}
];
const FRAMES={water:1,flower:2,chime:3};
const TOKEN_COLORS=['#89e9dd','#ff9ea9','#deac83','#bbdfae','#86cfff','#ffcf98','#ffe087'];
let props;
function paintProp(c,frame,width,height=width){
 if(typeof Image!=='function')return false;
 if(!props){
  props=new Image();
  props.src=new URL('../assets/worlds/kilo-a1/jardin.webp',import.meta.url).href;
 }
 if(!props.naturalWidth)return false;
 const size=props.naturalHeight;
 c.drawImage(props,frame*size,0,size,size,-width/2,-height+3,width,height);
 return true;
}
const valid=g=>g.roomId===ROOM&&g.roomDef?.kiloEncounterVersion&&g.player&&!g.player.dead;
const base=(g,x)=>g.roomDef.terraces?.find(t=>x>=t.x&&x<t.x+t.w)?.y??FLOOR;
function state(g){
 let s=states.get(g);
 if(s?.actor===g.player&&s?.world===g.world1)return s;
 s={actor:g.player,world:g.world1,lastX:g.player.x,lastFeet:g.player.y+g.player.h,
  grounded:g.player.grounded,nodes:OBJECTS.map(()=>({pulse:0,walking:false,read:0}))};
 states.set(g,s);
 return s;
}
function closeObject(g){
 if(!valid(g))return null;
 const p=g.player,center=p.x+p.w/2,feet=p.y+p.h;
 return OBJECTS.find(o=>Math.abs(center-o.x)<54&&Math.abs(feet-base(g,o.x))<62)||null;
}
export function kiloA1Prompt(g){
 const o=closeObject(g);
 return o?'E · '+o.name:'';
}
export function interactKiloA1(g){
 const object=closeObject(g);
 if(!object)return null;
 const node=state(g).nodes[OBJECTS.indexOf(object)];
 node.pulse=90;node.read=110;
 const key='w1-kilo-a1-'+object.id;
 if(!g.onlineAdventure){
  g.secrets??={};
  const found=g.secrets[ROOM] ??= [];
  if(!found.includes(key)){found.push(key);g.save?.();}
  restoreLilyRoute(g);
 }
 return object;
}
function restoreLilyRoute(g){
 if(g.onlineAdventure||!Array.isArray(g.platforms)||!g.secrets?.[ROOM]?.includes(POOL_SECRET))return;
 for(const {id,x,y,w,h} of LILIES){
  if(!g.platforms.some(p=>p.kiloA1Lily===id))g.platforms.push({x,y,w,h,kiloA1Lily:id});
 }
}
export function updateKiloA1(g){
 if(!valid(g)){
  if(g.player?._kiloA1Attention)delete g.player._kiloA1Attention;
  return;
 }
 const p=g.player,s=state(g),x=p.x+p.w/2,feet=p.y+p.h;
 if(s.platforms!==g.platforms){
  restoreLilyRoute(g);s.platforms=g.platforms;
 }
 const landed=p.grounded&&!s.grounded&&feet>s.lastFeet;
 let attention=null;
 for(const [i,o] of OBJECTS.entries()){
  const n=s.nodes[i],y=base(g,o.x),inside=Math.abs(x-o.x)<42&&Math.abs(feet-y)<25;
  n.pulse=Math.max(0,n.pulse-1);
  n.read=Math.max(0,n.read-1);
  if(inside&&p.grounded&&(landed||!n.walking&&Math.abs(p.x-s.lastX)>1))n.pulse=o.kind==='water'?62:45;
  n.walking=inside;
  for(const note of g.kiloAbilityFx||[]){
   if(note.kind==='note'&&Math.abs(note.x-o.x)<44&&Math.abs(note.y-y+45)<62&&n.pulse<15)n.pulse=64;
  }
  if(Math.abs(x-o.x)<98&&Math.abs(feet-y)<74){
   attention={x:o.x,y:y-30,kind:n.read>0?'memory':'listen'};
  }
 }
 p._kiloA1Attention=attention;
 s.lastFeet=feet;s.lastX=p.x;s.grounded=p.grounded;
}
function path(c,fill,fn){
 c.beginPath();fn();c.closePath();c.fillStyle=fill;c.fill();
 c.strokeStyle='#26324a';c.lineWidth=2.8;c.stroke();
}
function disc(c,x,y,rx,ry,col){path(c,col,()=>c.ellipse(x,y,rx,ry,0,0,TAU));}
export function drawKiloA1Crystal(c,o,cam,t,reduced=false){
 const age=reduced?0:t/14+o.x*.037;
 c.save();c.translate(o.x-cam.x,o.y-cam.y+Math.sin(age)*2.5);
 path(c,'#f7ad59',()=>{c.moveTo(0,-14);c.lineTo(9,-3);c.lineTo(6,7);c.lineTo(0,13);c.lineTo(-6,7);c.lineTo(-9,-3);});
 c.fillStyle='#ffed9e';c.beginPath();c.moveTo(0,-12);c.lineTo(7,-3);c.lineTo(0,2);c.lineTo(-7,-3);c.fill();
 c.fillStyle='#fff9ce';c.beginPath();c.moveTo(0,-11);c.lineTo(0,8);c.lineTo(-4,-2);c.fill();
 if(!reduced){c.globalAlpha=.5+.38*Math.sin(age*.7);c.fillStyle='#fff9ce';c.fillRect(10,-10,2,6);c.fillRect(8,-8,6,2);}
 c.restore();
}
function memoryToken(c,i,y,color){
 c.save();c.translate(0,y);
 path(c,'#27354d',()=>{c.moveTo(0,-13);c.quadraticCurveTo(13,-10,13,0);c.quadraticCurveTo(10,12,0,14);c.quadraticCurveTo(-13,10,-13,0);c.quadraticCurveTo(-10,-10,0,-13);});
 c.fillStyle=color;c.strokeStyle=color;c.lineWidth=1.6;c.beginPath();
 if(i===5){c.rect(-6,-4,12,8);c.moveTo(-6,-4);c.lineTo(0,1);c.lineTo(6,-4);}
 else if(i===6){c.roundRect(-4,-5,8,11,2);c.moveTo(-3,-8);c.lineTo(3,-8);}
 else if(i===0||i===4){c.moveTo(-7,1);c.quadraticCurveTo(-3,-5,0,0);c.quadraticCurveTo(3,5,7,-1);c.moveTo(-5,5);c.quadraticCurveTo(0,0,5,4);}
 else{c.moveTo(-5,6);c.quadraticCurveTo(-8,-5,5,-7);c.quadraticCurveTo(8,3,-5,6);c.moveTo(-5,6);c.lineTo(3,-4);}
 c.stroke();c.restore();
}
export function drawKiloA1NatureEcho(c,g,cam,w,h){
 const s=states.get(g);
 if(!s||s.world!==g.world1)return;
 c.save();
 for(const [i,node] of s.nodes.entries()){
  if(node.pulse<=0)continue;
  const object=OBJECTS[i],x=object.x-cam.x,y=base(g,object.x)-cam.y;
  if(x<-160||x>w+160||y<-70||y>h+110)continue;
  const life=Math.min(1,node.pulse/64),growth=g.reduceMotion?0:(1-life)*42;
  c.globalAlpha=life*.22;
  for(let n=0;n<3;n++){
   c.beginPath();
   if(object.kind==='water'){
    c.ellipse(x,y-25,35+n*19+growth,7+n*4,0,0,TAU);
    c.strokeStyle='#dcffff';
   }else{
    const side=n%2===0?-1:1,dx=side*(21+n*19+growth);
    c.moveTo(x,y-41);c.quadraticCurveTo(x+dx*.6,y-51-n*20,x+dx,y-66-n*18);
    c.strokeStyle=object.kind==='flower'?'#ffcedc':'#f8eaad';
   }
   c.lineWidth=2;c.stroke();
  }
 }
 c.restore();
}
export function drawKiloA1(c,g,cam,t,w,h){
 if(g.roomId!==ROOM||!g.roomDef?.kiloEncounterVersion)return;
 const s=states.get(g)?.world===g.world1?states.get(g):null;
 const time=g.reduceMotion?0:t;
 c.save();c.lineJoin='round';c.lineCap='round';
 const legacy=g.roomDef.portals?.[0],opens=!!(g.world1?.sealed||g.world1Seals?.includes('kilo'));
 const gates=[{x:legacy?legacy.x+legacy.w/2:608,width:154,lit:false},
  {x:g.roomDef.width-92,width:182,lit:opens}];
 for(const gate of gates){
  const x=gate.x-cam.x,y=FLOOR-cam.y;
  if(x<-gate.width||x>w+gate.width)continue;
  c.save();c.translate(x,y);
  if(gate.lit){
   c.fillStyle='#ffdc8c38';c.beginPath();c.ellipse(0,-68,53,60,0,0,TAU);c.fill();
  }
  c.globalAlpha=gate.lit?1:.76;
  paintProp(c,0,gate.width,gate.width);
  c.restore();
 }
 for(const [i,o] of OBJECTS.entries()){
  const x=o.x-cam.x,y=base(g,o.x)-cam.y;
  if(x<-100||x>w+100||y<-90||y>h+110)continue;
  const pulse=s?.nodes[i].pulse||0,wave=g.reduceMotion?0:Math.sin(time*.095+i)*Math.min(1,pulse/20);
  const found=g.secrets?.[ROOM]?.includes('w1-kilo-a1-'+o.id);
  c.save();c.translate(x,y);
  const width=o.kind==='water'?86:o.kind==='flower'?58:90;
  const painted=paintProp(c,FRAMES[o.kind],width,width);
  if(o.kind==='water'){
   if(!painted){
    disc(c,0,-6,42,10,'#4ab6bc');
    disc(c,-9,-11,17,5,'#8fe0d8');
   }
   if(pulse){
    c.globalAlpha=.72;
    for(let n=0;n<3;n++){
     c.strokeStyle='#dbfff2';c.lineWidth=2;c.beginPath();
     c.ellipse(0,-8,12+n*12+Math.abs(wave)*7,3+n*2,0,0,TAU);c.stroke();
    }
    c.globalAlpha=1;
   }
  }else if(o.kind==='flower'&&!painted){
   path(c,'#4c996f',()=>{c.moveTo(-8,-3);c.quadraticCurveTo(-23,-29,-29,-26);c.quadraticCurveTo(-16,-42,-1,-18);c.quadraticCurveTo(8,-38,30,-32);c.quadraticCurveTo(22,-12,6,-3);});
   c.translate(0,-31);c.rotate(wave*.17);
   const span=pulse||found?14:10;
   for(let j=0;j<5;j++){const a=j*TAU/5;disc(c,Math.cos(a)*span,Math.sin(a)*span,10,9,'#ff84a9');}
   disc(c,0,0,7,7,'#ffde8a');
  }else if(!painted){
   path(c,'#96634e',()=>{c.moveTo(-26,0);c.lineTo(-28,-83);c.quadraticCurveTo(-6,-94,32,-81);c.lineTo(31,-72);c.quadraticCurveTo(-2,-80,-19,-74);c.lineTo(-19,0);});
   for(let j=0;j<3;j++){
    c.save();c.translate(j*17-4,-75);c.rotate(wave*.23);
    path(c,j===1?'#ffc677':'#99debb',()=>{c.moveTo(-4,1);c.lineTo(3,1);c.lineTo(5,30+j*4);c.quadraticCurveTo(1,35+j*4,-5,30+j*4);});
    c.restore();
   }
  }
  if(painted&&pulse&&o.kind!=='water'){
   for(let j=0;j<3;j++){
    const side=j%2===0?-1:1,px=side*(15+9*j+Math.abs(wave)*6),py=-width*.57-j*9;
    disc(c,px,py,2.7+j*.4,2.7+j*.4,o.kind==='flower'?'#ffeb99':'#bdfbe1');
   }
  }
  const reading=s?.nodes[i].read||0;
  if(painted&&(reading||found)){
   const raised=reading?Math.min(1,(110-reading)/20):0;
   c.globalAlpha=reading?1:.8;
   memoryToken(c,i,-width*.79-raised*17,TOKEN_COLORS[i]);
  }
  c.restore();
 }
 for(const lily of g.platforms||[]){
  if(!lily.kiloA1Lily)continue;
  const x=lily.x-cam.x,y=lily.y-cam.y;
  if(x+lily.w<0||x>w||y<-20||y>h+20)continue;
  path(c,'#83c986',()=>{
   c.moveTo(x,y);c.lineTo(x+lily.w,y);c.quadraticCurveTo(x+lily.w*.78,y+17,x+lily.w*.51,y+17);
   c.quadraticCurveTo(x+lily.w*.19,y+17,x,y);
  });
  c.strokeStyle='#e2f5ae';c.lineWidth=2;c.beginPath();c.moveTo(x+4,y+2);c.lineTo(x+lily.w-4,y+2);c.stroke();
 }
 c.restore();
}
