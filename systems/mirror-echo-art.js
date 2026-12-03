const INK='#17233d';
const ART={
 kilo:['tambor',245,'#ffe08a'],stitcho:['aracne',248,'#adf5ff'],chispin:['titan',248,'#ffe16f'],
 cat:['eclipse-lion',255,'#b3ffe9'],cuerno:['aurora-stag',254,'#c7ffd7'],dragon:['ember-wyvern',255,'#ffc679'],
 dino:['shell-colossus',249,'#d9f6a0'],frita:['golden-king',224,'#ffe074'],
 pizza:['midnight-chef',217,'#ffc681'],yomi:['archive-keeper',218,'#fcdba4']
};
const WALK=new Set(['step','glide','prowl','trot','stride','stomp','scuttle','shuffle','drift']);
const AIR=new Set(['jump','flight','leap','bank']);
const INVOKE=new Set(['summon','invoke','charge','liftClaws','openBook','turnPage']);
const HIT=new Set(['strike','attack','impact','land','swipe','returnSwipe','gallop','prismStrike','breatheFire','vent','sweep','project']);
const atlases=new Map();

export function prepareMirrorEnemy(hero){
 if(!Object.hasOwn(ART,hero)||typeof Image!=='function')return null;
 if(atlases.has(hero))return atlases.get(hero);
 const image=new Image();
 image.src=new URL('../assets/sprites/guardians/'+ART[hero][0]+'-ohana.webp',import.meta.url).href;
 atlases.set(hero,image);
 return image;
}

function accent(c,owner,lift,light,strike){
 const spread=owner==='yomi'||owner==='chispin'?3:2;
 for(let n=0;n<spread;n++){
  const side=n%2===0?1:-1,x=side*(41+5*n),y=-145-lift-6*n;
  c.beginPath();
  if(owner==='chispin'||owner==='dragon'){
   c.moveTo(x,y);c.lineTo(x+side*7,y-9);c.lineTo(x+side*2,y-9);c.lineTo(x+side*8,y-18);
  }else if(owner==='cat'||owner==='cuerno'){
   c.arc(x,y,6,Math.PI*.73,Math.PI*1.93);
  }else{
   c.moveTo(x,y);c.quadraticCurveTo(x+side*12,y-8,x+side*7,y-17);
  }
  c.strokeStyle=INK;c.lineWidth=5;c.stroke();
  c.strokeStyle=light;c.lineWidth=strike?2.8:2;c.stroke();
 }
}

export function drawMirrorEcho(c,e,mind,t,reduced){
 const owner=e.gauntletBoss,image=prepareMirrorEnemy(owner);
 if(!image?.naturalWidth)return false;
 const [,width,light]=ART[owner],pose=mind.pose;
 const walk=WALK.has(pose),air=AIR.has(pose),cast=INVOKE.has(pose)||mind.phase==='warn';
 const strike=HIT.has(pose)||mind.phase==='attack'&&!pose;
 const open=mind.phase==='rest'&&!walk;
 const guard=mind.guardClosed||pose==='guard'||mind.phase==='idle';
 const step=walk&&!reduced?Math.sin((mind.steps||t)*.18):0;
 const frame=open?2:air||strike?1:0;
 const size=image.naturalHeight,returning=pose==='returnSwipe'||pose==='land';
 c.save();
 c.scale((e.vx||mind.aim||1)<0?-1:1,1);
 c.translate((strike?7:guard?-4:0)+step*4,-Math.abs(step)*5);
 if(!reduced)c.rotate(step*.055+(cast?-.06:returning?.07:0));
 c.scale(returning?1.06:1,cast?1.04:returning?.91:1+step*.025);
 c.drawImage(image,frame*size,0,size,size,-width/2,-width+4,width,width);
 if(e.flash>0){
  c.save();
  c.globalAlpha=.22;c.globalCompositeOperation='screen';
  c.drawImage(image,frame*size,0,size,size,-width/2,-width+4,width,width);
  c.restore();
 }
 if(cast||returning)accent(c,owner,air?7:0,light,returning);
 if(guard&&mind.clash>0){
  c.globalAlpha=mind.clash/12;
  c.beginPath();
  for(let n=0;n<3;n++){c.moveTo(68,-87+n*7);c.lineTo(85,-98+n*16);}
  c.strokeStyle=light;c.lineWidth=2;c.stroke();
 }
 c.restore();
 return true;
}
