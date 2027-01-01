import {paintOceanJournal} from './ocean-journal.js';
import {mountQuimeraObservatory} from './quimera-observatory-v638.js';
import {mountBattleLab} from './quimera-observatory-battle-view.js';
import {createAstralExpedition,createAstralPassportVerifier,saveAstralPassport,loadAstralPassport,ASTRAL_PASSPORT_KEY} from './astral-odyssey.js';
import {ROSTER} from '../characters/roster.js';
import {drawFamilyActor,drawFramedFamilyActor} from './family-actor.js';
import {saveStore,canonId} from './save.js';
import {readWorld1Seals} from './world1-progress.js';
import {WORLD1_ORDER} from './world1-rooms.js';
import {world1SelectCards} from './world1-select.js';
import {readKeepsakes} from './keepsakes.js';
import {masteryOf} from './hero-mastery.js';
import {atlasEarnedForm,atlasProgress,atlasSelection,atlasControllerGate,ATLAS_MODES} from './hoku-atlas-model.js';
import {menuPaintAllowedInDocument} from './menu-visibility.js';

const TAU=Math.PI*2;
const reduced=()=>{
  let prefersReduced=false;
  try{prefersReduced=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;}catch{}
  return prefersReduced||!!document.body?.classList.contains('gentle-motion');
};
const online=()=>ATLAS_MODES.map(m=>`<a class="atlas-mode" href="${m.href}"><span aria-hidden="true">${m.id==='versus'?'⚔':'✦'}</span><strong>${m.name}</strong><small>${m.text}</small><b aria-hidden="true">→</b></a>`).join('');

// Theme palettes & motif styles for each hero's living sanctuary stage.
const HERO_BIOMES={
  kilo:{sky:['#06182c','#12384c','#255d62'],aurora:['#4ff0c8','#ffd972'],turf:['#3d7160','#6ba178','#a4cb92'],rock:'#0d2033',motif:'petals',accent:'#ff8e84'},
  stitcho:{sky:['#040f24','#0f2552','#1c456e'],aurora:['#54a4ff','#7ef5e8'],turf:['#31577a','#4e84a8','#86c9dd'],rock:'#0a1730',motif:'sparks',accent:'#4f8dff'},
  chispin:{sky:['#070d24','#17244d','#293e66'],aurora:['#ffe259','#68d8ff'],turf:['#3e5a6e','#658894','#d4c46a'],rock:'#101830',motif:'bolts',accent:'#ffd83a'},
  cat:{sky:['#090e26','#1c1f4a','#2f3860'],aurora:['#e89ef5','#7ee7ff'],turf:['#3d4f6e','#677da0','#b8b8e6'],rock:'#121633',motif:'lunar',accent:'#ffb6e4'},
  dragon:{sky:['#140914','#33141f','#522324'],aurora:['#ff6a45','#ffd466'],turf:['#542a2c','#824438','#c4764e'],rock:'#1e0e14',motif:'embers',accent:'#ff6b4a'},
  dino:{sky:['#05161e','#113638','#21564a'],aurora:['#6ee87a','#ffe07d'],turf:['#2f6642','#4fa15a','#9ee07a'],rock:'#0d2420',motif:'spores',accent:'#5ad466'},
  frita:{sky:['#141224','#2c2744','#4c3b46'],aurora:['#ffc254','#ff8562'],turf:['#61534a','#91795c','#e6b96c'],rock:'#1c182a',motif:'lanterns',accent:'#ffbe47'},
  pizza:{sky:['#160b16','#391a20','#5b2a25'],aurora:['#ff7b3b','#ffe070'],turf:['#5d352a','#915137','#e59852'],rock:'#211218',motif:'embers',accent:'#ff824a'},
  yomi:{sky:['#041322','#0c2c3e','#164c56'],aurora:['#4ff0c8','#9aa6ff'],turf:['#26585c','#458c86','#8ee8d4'],rock:'#091e2e',motif:'lanterns',accent:'#4ff0c8'},
  cuerno:{sky:['#0b0e28','#211d4d','#333669'],aurora:['#ebb8ff','#7ae9ff'],turf:['#454878','#7372a8','#c9c4f2'],rock:'#151536',motif:'prisms',accent:'#e9b8ff'},
  nacar:{sky:['#031124','#072947','#0d4a66'],aurora:['#7df0e6','#a6b5ff'],turf:['#1e5a6b','#3e919c','#8eece2'],rock:'#061b30',motif:'bubbles',accent:'#9de8e2'},
  ia:{sky:['#040d22','#0b2144','#153f64'],aurora:['#6ef2ff','#ffd67a'],turf:['#264c6b','#44809e','#8ee8ff'],rock:'#091834',motif:'prisms',accent:'#8ff7ff'},
};

const FAMILY_ORBS=['#ff9a8e','#68b3ff','#ffd95e','#f3b5f9','#ff7557','#6ede79','#ffbc57','#ff924f','#4ff0c8','#dbb8ff','#9de8e2','#8ff7ff'];

function oval(c,x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,Math.max(.5,rx),Math.max(.5,ry),0,0,TAU);c.fill();}

function drawBackdropAtmosphere(c,w,h,time,biome,heroCol,cx,cy,welcome){
  const bg=c.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,biome.sky[0]);bg.addColorStop(.52,biome.sky[1]);bg.addColorStop(1,biome.sky[2]);
  c.fillStyle=bg;c.fillRect(0,0,w,h);

  // Volumetric hero/aurora bloom behind the sanctuary center.
  const aura=c.createRadialGradient(cx,cy*.9,0,cx,cy*.9,Math.max(w,h)*.62);
  aura.addColorStop(0,heroCol+'3a');aura.addColorStop(.45,biome.aurora[0]+'1c');aura.addColorStop(1,heroCol+'00');
  c.fillStyle=aura;c.fillRect(0,0,w,h);

  // Soft slanted moonbeam / sanctuary light curtains.
  c.save();
  const beamG=c.createLinearGradient(cx-w*.1,0,cx+w*.12,cy*1.35);
  beamG.addColorStop(0,'rgba(255,244,210,0.09)');
  beamG.addColorStop(.6,biome.aurora[0]+'08');
  beamG.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=beamG;
  c.beginPath();
  c.moveTo(cx-w*.16,0);c.lineTo(cx+w*.05,0);c.lineTo(cx+w*.24,cy*1.5);c.lineTo(cx-w*.08,cy*1.5);
  c.closePath();c.fill();
  c.restore();

  // Flowing dual aurora ribbons across upper sky.
  for(let layer=0;layer<2;layer++){
    c.save();
    c.globalAlpha=layer===0?.18:.13;
    const g=c.createLinearGradient(0,h*.06,w,h*.44);
    g.addColorStop(0,biome.aurora[layer]+'00');
    g.addColorStop(.35,biome.aurora[layer]);
    g.addColorStop(.7,biome.aurora[1-layer]);
    g.addColorStop(1,biome.aurora[1-layer]+'00');
    c.fillStyle=g;
    c.beginPath();
    const baseY=h*(layer===0?.24:.33);
    c.moveTo(0,baseY);
    for(let x=0;x<=w;x+=Math.max(24,Math.round(w/18))){
      const wave=Math.sin(x*.0045+time*.7+layer*1.8)*h*.055+Math.cos(x*.009-time*.45)*h*.025;
      c.lineTo(x,baseY+wave);
    }
    c.lineTo(w,baseY+h*.16);
    for(let x=w;x>=0;x-=Math.max(24,Math.round(w/18))){
      const wave=Math.sin(x*.0045+time*.7+layer*1.8)*h*.035;
      c.lineTo(x,baseY+h*.14+wave);
    }
    c.closePath();c.fill();
    c.restore();
  }

  // Starfield with subtle twinkle and luminous dust.
  for(let i=0;i<78;i++){
    const x=((i*173+31)%997)/997*w,y=((i*97+17)%613)/613*h*.74;
    const tw=.45+.55*Math.sin(time*1.6+i*.9);
    const sz=i%11===0?2.1:i%4===0?1.5:1;
    c.save();c.globalAlpha=(i%9===0?.92:.58)*tw;
    oval(c,x,y,sz,sz,i%7===0?'#ffe5a9':i%5===0?biome.aurora[0]:'#d9f2f7');
    c.restore();
  }
}

function drawMoonAndConstellation(c,w,h,time,biome,cx,cy,r,heroIdx,form,welcome){
  // Luminous Hoku moon / celestial disc behind sanctuary.
  const moonR=r*.46;
  const sunGlow=c.createRadialGradient(cx,cy-r*.08,moonR*.2,cx,cy-r*.08,moonR*2.2);
  sunGlow.addColorStop(0,'rgba(255,244,205,0.22)');
  sunGlow.addColorStop(.5,biome.aurora[0]+'14');
  sunGlow.addColorStop(1,'rgba(0,0,0,0)');
  c.fillStyle=sunGlow;
  c.beginPath();c.arc(cx,cy-r*.08,moonR*2.2,0,TAU);c.fill();

  c.save();
  c.globalAlpha=.18;
  c.fillStyle='#fff2cf';
  c.beginPath();c.arc(cx,cy-r*.08,moonR*.62,0,TAU);c.fill();
  c.restore();

  // Concentric astrolabe rings: solid + rotating dotted track.
  c.save();
  c.strokeStyle='rgba(231,198,143,0.24)';
  c.lineWidth=1.1;
  c.beginPath();c.ellipse(cx,cy,r*.84,r*.84,-.18,0,TAU);c.stroke();

  c.strokeStyle=biome.aurora[0]+'44';
  c.lineWidth=1.3;
  c.setLineDash([2,9]);
  c.lineDashOffset=-time*12;
  c.beginPath();c.ellipse(cx,cy,r*1.04,r*1.04,0,0,TAU);c.stroke();

  c.strokeStyle='rgba(255,231,168,0.20)';
  c.setLineDash([1.5,14]);
  c.lineDashOffset=time*9;
  c.beginPath();c.ellipse(cx,cy,r*1.24,r*1.24,0,0,TAU);c.stroke();
  c.restore();

  // 12 family constellation jewels orbiting smoothly along the celestial track.
  for(let i=0;i<FAMILY_ORBS.length;i++){
    const angle=-Math.PI/2+i*TAU/FAMILY_ORBS.length+time*(welcome?.045:.025);
    const ox=cx+Math.cos(angle)*r*1.04,oy=cy+Math.sin(angle)*r*1.04;
    const col=FAMILY_ORBS[i];
    const active=!welcome&&i===heroIdx;
    const orbR=active?5.2:2.9;
    c.save();
    c.globalAlpha=active?1:.72;
    oval(c,ox,oy,orbR*2.4,orbR*2.4,col+'38');
    oval(c,ox,oy,orbR,orbR,col);
    oval(c,ox-orbR*.25,oy-orbR*.25,orbR*.42,orbR*.42,'#ffffffcc');
    c.restore();
  }

  // Form evolution crown pips along inner ring when inspecting a hero.
  if(!welcome&&form>0){
    c.save();
    for(let f=0;f<=form;f++){
      const a=-Math.PI*.78+(f/4)*Math.PI*.56;
      const px=cx+Math.cos(a)*r*.84,py=cy+Math.sin(a)*r*.84;
      oval(c,px,py,5.5,5.5,biome.aurora[1]+'45');
      oval(c,px,py,2.8,2.8,'#fff4cf');
    }
    c.restore();
  }
}

function drawHorizonAndOcean(c,w,h,time,biome){
  const seaY=h*.79;
  // Distant misty Isla Hoku mountain silhouettes.
  c.save();
  c.fillStyle=biome.rock;
  c.globalAlpha=.72;
  c.beginPath();
  c.moveTo(0,seaY+4);
  c.lineTo(w*.12,seaY-h*.07);c.lineTo(w*.24,seaY-h*.02);
  c.lineTo(w*.38,seaY-h*.11);c.lineTo(w*.54,seaY-h*.04);
  c.lineTo(w*.72,seaY-h*.13);c.lineTo(w*.86,seaY-h*.05);
  c.lineTo(w,seaY-h*.08);c.lineTo(w,seaY+4);
  c.closePath();c.fill();
  c.restore();

  // Bioluminescent ocean surface.
  const water=c.createLinearGradient(0,seaY,0,h);
  water.addColorStop(0,'rgba(8,31,48,0.88)');
  water.addColorStop(1,'rgba(3,12,24,0.98)');
  c.fillStyle=water;
  c.fillRect(0,seaY,w,h-seaY);

  // Shimmering glowing surf crest & reflections.
  c.save();
  c.strokeStyle=biome.aurora[0]+'70';
  c.lineWidth=1.5;
  c.beginPath();
  for(let x=0;x<=w;x+=16){
    const y=seaY+Math.sin(x*.025+time*2.2)*2.2;
    if(x===0)c.moveTo(x,y);else c.lineTo(x,y);
  }
  c.stroke();

  c.globalAlpha=.34;
  for(let row=0;row<4;row++){
    const wy=seaY+10+row*((h-seaY)*.22);
    const width=w*(.32-row*.05);
    const shift=Math.sin(time*1.3+row)*18;
    oval(c,w*.56+shift,wy,width,2.2,row%2?biome.aurora[0]:'#ffe5a9');
  }
  c.restore();
}

function drawSanctuaryIsland(c,x,y,iw,time,biome,form=0,scaleVines=1){
  // Layered sculpted rock cliff + swaying luminescent tendrils.
  c.save();
  c.fillStyle=biome.rock;
  c.beginPath();
  c.moveTo(x-iw,y+2);
  c.lineTo(x-iw*.74,y+iw*.38);
  c.lineTo(x-iw*.36,y+iw*.62);
  c.lineTo(x-iw*.08,y+iw*.84*scaleVines);
  c.lineTo(x+iw*.26,y+iw*.58);
  c.lineTo(x+iw*.72,y+iw*.35);
  c.lineTo(x+iw,y+2);
  c.closePath();
  c.fill();

  // Lit rock facet highlights.
  c.fillStyle='rgba(255,255,255,0.06)';
  c.beginPath();
  c.moveTo(x-iw*.36,y+iw*.62);
  c.lineTo(x-iw*.08,y+iw*.84*scaleVines);
  c.lineTo(x+iw*.08,y+iw*.18);
  c.closePath();c.fill();

  // Swaying bioluminescent roots/vines.
  for(const side of[-.48,.38]){
    const vx=x+iw*side,vy=y+iw*.25;
    c.strokeStyle=biome.aurora[0]+'55';
    c.lineWidth=1.6;
    c.beginPath();c.moveTo(vx,vy);
    c.quadraticCurveTo(vx+Math.sin(time*1.8+side)*7,vy+22*scaleVines,vx+Math.sin(time*1.8+side)*11,vy+42*scaleVines);
    c.stroke();
  }

  // Lush moss & grass turf rings.
  oval(c,x,y+2,iw*1.02,Math.max(12,iw*.17),biome.turf[0]);
  oval(c,x,y-3,iw*.95,Math.max(10,iw*.13),biome.turf[1]);
  oval(c,x,y-5,iw*.72,Math.max(7,iw*.09),biome.turf[2]);

  // Glowing runic energy seal under feet (scales with evolution form).
  if(form>=0){
    const pulse=.65+.35*Math.sin(time*2.6);
    c.save();
    c.globalAlpha=(.22+form*.1)*pulse;
    c.strokeStyle=form>=3?'#ffe69c':biome.aurora[0];
    c.lineWidth=1.4+form*.25;
    c.setLineDash([4,6]);
    c.beginPath();c.ellipse(x,y-5,iw*(.46+form*.04),Math.max(6,iw*.068),0,0,TAU);c.stroke();
    c.restore();
  }
  c.restore();
}

function drawFloatingLedge(c,x,y,lw,biome,time){
  c.save();
  c.fillStyle=biome.rock;
  c.beginPath();c.moveTo(x-lw,y);c.lineTo(x-lw*.32,y+lw*.46);c.lineTo(x+lw*.28,y+lw*.34);c.lineTo(x+lw,y);c.closePath();c.fill();
  oval(c,x,y,lw,Math.max(6,lw*.21),biome.turf[0]);
  oval(c,x,y-2,lw*.82,Math.max(4,lw*.14),biome.turf[1]);
  oval(c,x,y-2,lw*.44,Math.max(3,lw*.08),biome.aurora[0]+'66');
  c.restore();
}

function drawBiomeParticles(c,w,h,time,biome,cx,cy,r){
  const colA=biome.aurora[0],colB=biome.aurora[1];
  for(let i=0;i<22;i++){
    const drift=biome.motif==='embers'||biome.motif==='bubbles'||biome.motif==='lanterns'?-1:1;
    const seed=(i*73+19)%100;
    const x=cx+(Math.sin(i*1.9+time*.45)*r*1.15)+((seed-50)/100)*w*.28;
    const rawY=(cy+r*.4+(seed*2.1)+time*drift*16*(1+(i%3)*.35))%Math.max(120,h*.82);
    const y=rawY<0?rawY+h*.82:rawY;
    const pCol=i%3===0?colB:colA;
    const alpha=.28+.32*Math.sin(time*2.3+i);
    c.save();c.globalAlpha=Math.max(0.08,alpha);
    if(biome.motif==='lanterns'&&i%4===0){
      c.fillStyle=colB;c.fillRect(x-3,y-4,6,8);
      oval(c,x,y,9,9,colB+'36');
    }else if(biome.motif==='bolts'&&i%5===0){
      c.strokeStyle=colA;c.lineWidth=1.2;
      c.beginPath();c.moveTo(x-4,y-4);c.lineTo(x+1,y);c.lineTo(x-2,y+5);c.stroke();
    }else if(biome.motif==='bubbles'){
      c.strokeStyle=colA;c.lineWidth=1;
      c.beginPath();c.arc(x,y,2.5+(i%3),0,TAU);c.stroke();
    }else{
      oval(c,x,y,4.5,4.5,pCol+'44');
      oval(c,x,y,1.9,1.9,pCol);
    }
    c.restore();
  }
}

export function drawAtlasSky(c,w,h,t=0,hero='kilo',form=0,welcome=false){
  const time=reduced()?0:t;
  const heroIdx=Math.max(0,ROSTER.findIndex(r=>r.id===hero));
  const def=ROSTER[heroIdx]||ROSTER[0];
  const biome=HERO_BIOMES[def.id]||HERO_BIOMES.kilo;
  const col=def.color||biome.accent;

  c.clearRect(0,0,w,h);
  const small=welcome&&w<=650;
  const cx=w*(small?.5:welcome?.635:.51);
  const cy=small?(w<350?112:188):h*.46;
  const r=small?Math.min(w*.34,122):Math.min(w*.33,h*.39);

  drawBackdropAtmosphere(c,w,h,time,biome,col,cx,cy,welcome);
  drawHorizonAndOcean(c,w,h,time,biome);
  drawMoonAndConstellation(c,w,h,time,biome,cx,cy,r,heroIdx,form,welcome);

  const iy=small?(w<350?172:252):welcome?h*.71:h*.75;
  const iw=small?Math.min(w*.30,104):welcome?Math.min(w*.24,h*.28):Math.min(w*.28,h*.30);
  drawSanctuaryIsland(c,cx,iy,iw,time,biome,welcome?2:form,small?.65:1);

  if(welcome){
    const floatSide=Math.sin(time*1.3)*5;
    if(w>960){
      const wingL={x:cx-iw*1.20,y:h*.57+floatSide,w:iw*.39};
      const wingR={x:cx+iw*1.18,y:h*.55-floatSide,w:iw*.39};
      const farL={x:cx-iw*.90,y:h*.40-floatSide*.7,w:iw*.28};
      const farR={x:cx+iw*.96,y:h*.38+floatSide*.7,w:iw*.28};
      const foreL={x:cx-iw*1.04,y:h*.77+floatSide*.4,w:iw*.32};
      const foreR={x:cx+iw*1.04,y:h*.78-floatSide*.4,w:iw*.32};
      for(const [id,spot,b,sc] of [
        ['cat',farL,HERO_BIOMES.cat,Math.min(h*.14,74)],
        ['yomi',farR,HERO_BIOMES.yomi,Math.min(h*.15,78)],
        ['stitcho',wingL,HERO_BIOMES.stitcho,Math.min(h*.20,102)],
        ['chispin',wingR,HERO_BIOMES.chispin,Math.min(h*.20,102)],
        ['dragon',foreL,HERO_BIOMES.dragon,Math.min(h*.16,84)],
        ['nacar',foreR,HERO_BIOMES.nacar,Math.min(h*.16,84)],
      ]){
        drawFloatingLedge(c,spot.x,spot.y,spot.w,b,time);
        c.save();c.globalAlpha=.22;oval(c,spot.x,spot.y-sc*.45,sc*.65,sc*.65,b.aurora[0]);c.restore();
        drawFamilyActor(c,id,spot.x,spot.y-4,sc/60,time*60,{form:0},reduced());
      }
    }else if(w>650){
      const lx=cx-iw*1.18,rx=cx+iw*1.16;
      drawFloatingLedge(c,lx,h*.61+floatSide,iw*.35,HERO_BIOMES.stitcho,time);
      drawFloatingLedge(c,rx,h*.62-floatSide,iw*.35,HERO_BIOMES.chispin,time);
      drawFamilyActor(c,'stitcho',lx,h*.61+floatSide-5,Math.min(h*.18,92)/60,time*60,{form:0},reduced());
      drawFamilyActor(c,'chispin',rx,h*.62-floatSide-5,Math.min(h*.18,92)/60,time*60,{form:0},reduced());
    }else if(w>=360){
      const lx=cx-iw*1.06,rx=cx+iw*1.06;
      drawFloatingLedge(c,lx,iy-28+floatSide*.6,iw*.34,HERO_BIOMES.stitcho,time);
      drawFloatingLedge(c,rx,iy-26-floatSide*.6,iw*.34,HERO_BIOMES.chispin,time);
      drawFamilyActor(c,'stitcho',lx,iy-31+floatSide*.6,Math.min(w*.14,58)/60,time*60,{form:0},reduced());
      drawFamilyActor(c,'chispin',rx,iy-29-floatSide*.6,Math.min(w*.14,58)/60,time*60,{form:0},reduced());
    }
  }else{
    // Supporting side ledges in character stage echo the hero's world.
    const floatB=Math.sin(time*1.2)*4;
    drawFloatingLedge(c,cx-iw*1.25,h*.61+floatB,iw*.34,biome,time);
    drawFloatingLedge(c,cx+iw*1.25,h*.63-floatB,iw*.34,biome,time);
  }

  const size=small?Math.min(126,w*.37):Math.min(h*.47,w*(welcome?.32:.48));
  if(hero==='kilo')drawFamilyActor(c,hero,cx,iy-8,size/60,time*60,{form,pose:'idle',performance:'dance'},reduced());
  else drawFramedFamilyActor(c,hero,cx,iy+4,w*.80,iy-h*.10,size/60,time*60,{form,pose:'idle'},reduced());

  drawBiomeParticles(c,w,h,time,biome,cx,cy,r);
}

let padState=null;
function resetAtlasController(){padState=null;}
function pollGamepad(root){
  if(!root?.isConnected||!root.getClientRects().length||root.closest('[hidden],.hidden')||document.hidden){resetAtlasController();return;}
  let pad;
  try{pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected);}catch{resetAtlasController();return;}
  const dialog=root.querySelector('dialog[open]'),scope=dialog||root;
  // Active rehearsal owns its movement and pause. Menu controls must not
  // consume the same A/B/directional samples or activate a hidden action.
  if(dialog?.dataset.practiceActive==='true'){resetAtlasController();return;}
  const intent=atlasControllerGate(pad,scope,padState);
  padState=intent.state;
  if(!pad)return;
  const controls=[...scope.querySelectorAll('button:not([disabled]),a[href],summary')].filter(n=>n.getClientRects().length&&!n.closest('[hidden],.hidden,[aria-hidden="true"]')&&n.getAttribute('aria-disabled')!=='true'&&(!n.closest('dialog')||n.closest('dialog').open));
  if(intent.back){
    if(dialog)dialog.close();
    else root.querySelector('.atlas-back')?.click();
    return;
  }
  if(intent.move&&controls.length){
    const i=controls.indexOf(document.activeElement);
    const next=i<0?(intent.move>0?0:controls.length-1):(i+intent.move+controls.length)%controls.length;
    controls[next].focus();
    return;
  }
  if(intent.confirm&&controls.includes(document.activeElement))document.activeElement.click();
}

function animate(canvas,draw,allowed){
  let raf=0,last=-Infinity,start=performance.now(),failed=false;
  const tick=now=>{
    raf=0;
    if(failed||document.hidden||!allowed()){resetAtlasController();return;}
    try{
    if(now-last>48){
      last=now;
      const r=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,1.5);
      if(r.width&&r.height){
        const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
        const c=canvas.getContext?.('2d');if(!c)throw new Error('Canvas 2D context unavailable');c.setTransform(dpr,0,0,dpr,0,0);
        draw(c,r.width,r.height,(now-start)/1000);
        pollGamepad(canvas.closest('#ohana-intro,#hoku-atlas'));
      }
    }
    }catch(error){
      failed=true;
      canvas.closest('#ohana-intro,#hoku-atlas')?.classList.add('atlas-canvas-fallback');
      canvas.style.visibility='hidden';
      console.warn('[Ohana] Atlas Canvas unavailable; keeping the menu usable with its CSS fallback.',error);
      return;
    }
    raf=requestAnimationFrame(tick);
  };
  const wake=()=>{if(!raf&&allowed()&&!document.hidden)raf=requestAnimationFrame(tick);};
  const observer=new MutationObserver(wake);observer.observe(document.body,{attributes:true,attributeFilter:['class']});
  const visibility=()=>{resetAtlasController();wake();};
  document.addEventListener('visibilitychange',visibility);window.addEventListener('blur',resetAtlasController);wake();
  return()=>{observer.disconnect();document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',resetAtlasController);resetAtlasController();cancelAnimationFrame(raf);};
}

function trap(dialog,event){
  if(event.key!=='Tab')return;
  const items=[...dialog.querySelectorAll('button:not([disabled]),a[href],select:not([disabled]),input:not([disabled]),summary,[tabindex]:not([tabindex="-1"])')].filter(n=>n.tabIndex>=0&&n.getClientRects().length&&!n.closest('[hidden],.hidden,[inert],[aria-hidden="true"]')&&n.getAttribute('aria-disabled')!=='true'&&(!n.closest('details:not([open])')||n.matches('summary')&&n.parentElement===n.closest('details:not([open])')));
  if(!items.length)return;
  const i=items.indexOf(document.activeElement);event.preventDefault();
  items[(i+(event.shiftKey?-1:1)+items.length)%items.length].focus();
}


export function mountAtlasWelcome(el,finish){
  if(el.dataset.atlasWelcome==='true')return;el.dataset.atlasWelcome='true';
  const saved=saveStore.read(),valid=saved&&ROSTER.some(r=>r.id===canonId(saved.id));
  const constellationStrip=FAMILY_ORBS.map((col,i)=>`<i style="--orb:${col};--i:${i}"></i>`).join('');
  el.className='show ready atlas-welcome';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label','Ohana · Atlas de Hoku');el.setAttribute('aria-hidden','false');
  document.body.classList.remove('intro-complete');document.body.classList.add('intro-playing');
  el.innerHTML=`
    <canvas class="atlas-welcome-sky" aria-hidden="true"></canvas>
    <img class="atlas-welcome-art" src="assets/startup/hoku-harbor.webp" alt="" decoding="async" draggable="false" onerror="this.remove()">
    <div class="atlas-welcome-copy">
      <div class="atlas-welcome-top">
        <a class="atlas-signature" href="https://gracianb.github.io/GracianB/" target="_blank" rel="noopener">GB <span>PLAY / OHANA</span></a>
        <span class="atlas-season-pill" aria-hidden="true">✦ ${ROSTER.length} HÉROES · ${WORLD1_ORDER.length} SELLOS</span>
      </div>
      <p class="atlas-eyebrow"><span class="atlas-eyebrow-dot" aria-hidden="true"></span>ISLA HOKU · SANTUARIO ESTELAR</p>
      <h1>OHA<span>NA</span><i>Un lugar al que volver.</i></h1>
      <p class="atlas-welcome-lead">Elige entre ${ROSTER.length} héroes, despierta cinco formas y recupera los ${WORLD1_ORDER.length} sellos de la isla.</p>
      <div class="atlas-welcome-constellation" aria-hidden="true">${constellationStrip}</div>
      <div class="atlas-welcome-actions">
        ${valid?'<button class="atlas-primary atlas-resume" type="button">Continuar tu historia <span>→</span></button>':''}
        <button class="${valid?'atlas-secondary':'atlas-primary'} oi-enter" type="button">Preparar aventura <span>→</span></button>
        <button class="atlas-online" type="button">2 jugadores <span>→</span></button>
      </div>
      <div class="atlas-welcome-minor">
        <button type="button" data-welcome="story">✦ Ver la historia</button>
        <button type="button" data-welcome="album">◈ Colección</button>
        <button type="button" data-welcome="settings">⚙ Ajustes</button>
      </div>
    </div>
    <dialog class="atlas-dialog atlas-modes">
      <button class="atlas-dialog-close" aria-label="Cerrar multijugador">×</button>
      <h2>Jugar en compañía</h2>${online()}
      <p class="atlas-muted">Crea una sala o entra con el código de tu amigo.</p>
    </dialog>`;
  const stop=animate(el.querySelector('canvas'),(c,w,h,t)=>drawAtlasSky(c,w,h,t,'kilo',0,true),()=>el.isConnected&&el.classList.contains('show'));
  let done=false;
  const close=(action='play')=>{
    if(done)return;done=true;stop();removeEventListener('keydown',keys,true);finish();el.remove();
    dispatchEvent(new CustomEvent('ohana-atlas-open',{detail:{action}}));
    if(action==='resume')dispatchEvent(new Event('ohana-atlas-continue'));
  };
  const primary=el.querySelector('.atlas-primary');
  const keys=e=>{
    if(el.querySelector('dialog[open]'))return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();close();}
    else if(e.key==='Enter'&&!e.target.closest('button,a')){e.preventDefault();e.stopImmediatePropagation();primary.click();}
    else trap(el,e);
  };
  addEventListener('keydown',keys,true);
  el.querySelector('.oi-enter').onclick=()=>close();
  el.querySelector('.atlas-resume')?.addEventListener('click',()=>close('resume'));
  const modes=el.querySelector('dialog');
  el.querySelector('.atlas-online').onclick=()=>modes.showModal();
  el.querySelector('.atlas-dialog-close').onclick=()=>modes.close();
  for(const b of el.querySelectorAll('[data-welcome]'))b.onclick=()=>close(b.dataset.welcome);
  primary.focus({preventScroll:true});
}

export function mountHokuAtlas({select,onBegin,onContinue,onStory,onHome,document:doc=globalThis.document}={}){
  const menu=doc.getElementById('char-select');if(!menu||doc.getElementById('hoku-atlas'))return;
  doc.body.classList.add('hoku-atlas-on');menu.dataset.selectorMode='hoku-atlas';
  const host=doc.createElement('section');host.id='hoku-atlas';host.setAttribute('aria-label','Prepara tu aventura en el Atlas de Hoku');
  host.innerHTML=`
    <header class="atlas-header">
      <button type="button" class="atlas-home" aria-label="Volver a la portada">OHANA <span>ATLAS DE HOKU</span></button>
      <nav aria-label="Opciones del Atlas">
        <button type="button" id="atlas-resume" hidden>↶ Continuar historia</button>
        <button type="button" data-atlas-dialog="online">2 jugadores →</button>
        <button type="button" data-atlas-action="album">Colección</button>
        <button type="button" data-atlas-dialog="settings" aria-label="Ajustes">⚙</button>
      </nav>
    </header>
    <nav class="atlas-steps" aria-label="Preparar aventura">
      <button type="button" data-atlas-step="0"><span>01</span> Personaje</button>
      <button type="button" data-atlas-step="1"><span>02</span> Destino</button>
      <button type="button" data-atlas-step="2"><span>03</span> Forma</button>
    </nav>
    <div class="atlas-main">
      <section class="atlas-stage-wrap">
        <img class="atlas-stage-art" src="assets/startup/hoku-showroom.webp" alt="" decoding="async" draggable="false" onerror="this.remove()">
        <canvas id="atlas-stage" role="img" aria-label="Tu héroe en una isla del Atlas"></canvas>
        <div class="atlas-stage-caption">
          <span id="atlas-stage-index">01 / ${ROSTER.length}</span>
          <span id="atlas-stage-form"></span>
        </div>
      </section>
      <section class="atlas-choice">
        <p class="atlas-eyebrow" id="atlas-kicker"></p>
        <h2 id="atlas-title"></h2>
        <p id="atlas-description"></p>
        <p class="atlas-hero-profile" id="atlas-hero-profile"></p>
        <div id="atlas-characters" class="atlas-panel"></div>
        <div id="atlas-destinations" class="atlas-panel" hidden></div>
        <div id="atlas-forms" class="atlas-panel" hidden></div>
        <details id="atlas-details">
          <summary>Conocer a este héroe <span>+</span></summary>
          <p id="atlas-mastery"></p>
          <p id="atlas-form-name"></p>
        </details>
        <button type="button" class="atlas-setting atlas-ocean-journal" data-atlas-dialog="ocean-journal" hidden>Bitácora de mareas · descubrimientos y marcas</button>
        <button type="button" class="atlas-setting atlas-observatory" data-atlas-dialog="observatory">✦ Observatorio de Quimera · ensayos sin riesgo</button>
        <button type="button" class="atlas-setting atlas-battle-lab" data-atlas-dialog="battle-lab">⚔ Laboratorio del eclipse · batalla continua</button>
        <button type="button" class="atlas-setting atlas-astral" data-atlas-dialog="battle-lab" data-astral>✦ Astral Odyssey · 10 misiones · ★0/10</button>
        <p id="atlas-feedback" role="status" aria-live="polite"></p>
      </section>
    </div>
    <footer class="atlas-confirm">
      <button class="atlas-back" type="button">← Atrás</button>
      <div class="atlas-summary"><strong id="atlas-summary-hero"></strong><span id="atlas-summary-route"></span></div>
      <button type="button" class="atlas-primary" id="atlas-next">Elegir destino <span>→</span></button>
    </footer>
    <dialog class="atlas-dialog ocean-journal-dialog" id="atlas-ocean-journal-dialog" aria-labelledby="ocean-journal-title">
      <button type="button" class="atlas-dialog-close" aria-label="Cerrar bitácora">×</button>
      <p class="atlas-eyebrow">NÁCAR · CUADERNO DE EXPLORACIÓN</p>
      <h2 id="ocean-journal-title">Bitácora de mareas</h2>
      <div id="atlas-ocean-journal-content"></div>
    </dialog>
    <dialog class="atlas-dialog observatory-dialog" id="atlas-observatory-dialog" aria-labelledby="observatory-title">
      <button type="button" class="atlas-dialog-close" aria-label="Cerrar observatorio">×</button>
      <p class="atlas-eyebrow">OHANA · V638 REBORN</p>
      <h2 id="observatory-title">Observatorio del eclipse</h2>
      <div id="atlas-observatory-content"></div>
    </dialog>
    <dialog class="atlas-dialog battle-lab-dialog" id="atlas-battle-lab-dialog" aria-labelledby="battle-lab-title">
      <button type="button" class="atlas-dialog-close" aria-label="Cerrar laboratorio">×</button>
      <p class="atlas-eyebrow">OHANA · V638 REBORN</p><h2 id="battle-lab-title">Laboratorio del eclipse</h2>
      <div id="atlas-battle-lab-content"></div>
    </dialog>
    <dialog class="atlas-dialog" id="atlas-online-dialog">
      <button type="button" class="atlas-dialog-close" aria-label="Cerrar multijugador">×</button>
      <p class="atlas-eyebrow">MEJOR EN COMPAÑÍA</p>
      <h2>Compartid la aventura.</h2>${online()}
      <p class="atlas-muted">El vestíbulo online permite crear sala, entrar con código y elegir héroes.</p>
    </dialog>
    <dialog class="atlas-dialog" id="atlas-settings-dialog">
      <button type="button" class="atlas-dialog-close" aria-label="Cerrar ajustes">×</button>
      <p class="atlas-eyebrow">A TU MANERA</p>
      <h2>Ajusta el viaje.</h2>
      <p>Dificultad</p>
      <div id="atlas-difficulty"></div>
      <button type="button" class="atlas-setting" id="atlas-sound">Activar / desactivar sonido</button>
      <button type="button" class="atlas-setting" id="atlas-memory" hidden>La constelación familiar</button>
      <button type="button" class="atlas-setting" id="atlas-story">Ver la historia de Ohana</button>
    </dialog>`;
  menu.append(host);
  // Reuse the roster's native buttons and their selection contract.
  const chars=doc.getElementById('chars');host.querySelector('#atlas-characters').append(chars);host.querySelector('#atlas-difficulty').append(doc.getElementById('difficulty'));

  for(const button of chars.querySelectorAll('.char-card')){
    const id=button.dataset.id,portrait=button.querySelector('.portrait'),thumb=doc.createElement('canvas');thumb.width=150;thumb.height=120;
    portrait.replaceChildren(thumb);const c=thumb.getContext('2d');drawFamilyActor(c,id,75,110,1.42,73,{form:0},true);
    const def=ROSTER.find(r=>r.id===id);const label=doc.createElement('span');label.className='atlas-hero-label';label.textContent=def.name;button.append(label);button.style.setProperty('--hero-card-accent',def.color);button.setAttribute('aria-label',def.name);
  }
  const $=id=>host.querySelector('#'+id);let hero=menu.dataset.hero||'kilo',room=hero==='ia'?'w1-yomi':'w1-'+hero,form=0,step=0,progress;
  const refresh=()=>{progress=atlasProgress(localStorage,saveStore.read(),readWorld1Seals());};
  const cards=()=>world1SelectCards({seals:progress.seals,keepsakes:readKeepsakes()});
  const expedition=createAstralExpedition(),astralBtn=host.querySelector('.atlas-astral');
  const astralBadge=()=>{const t='✦ Astral Odyssey · 10 misiones · ★'+expedition.summary().completed+'/10';if(astralBtn.textContent!==t)astralBtn.textContent=t;};
  const persistAstral=()=>{saveAstralPassport(expedition,localStorage);astralBadge();};
  const stored=loadAstralPassport(localStorage);
  if(stored){
   const labBtns=[...host.querySelectorAll('[data-atlas-dialog="battle-lab"]')];
   for(const b of labBtns){b.disabled=true;b.setAttribute('aria-busy','true');}
   const settle=()=>{for(const b of labBtns){b.disabled=false;b.removeAttribute('aria-busy');}astralBadge();};
   const discard=()=>{try{localStorage.removeItem(ASTRAL_PASSPORT_KEY);}catch{}};
   try{const verifier=createAstralPassportVerifier(stored);
    const batch=()=>{let r;try{r=verifier.step(600);}catch{discard();settle();return;}
     if(!r.done){requestAnimationFrame(batch);return;}
     try{expedition.restoreVerified(r.token);}catch{/* intento activo: conservar la clave */}
     settle();};
    requestAnimationFrame(batch);
   }catch{discard();settle();}
  }

  function drawDestinations(destinations,sealCount){
    const panel=$('atlas-destinations');
    const focusedRoom=panel.contains(doc.activeElement)?doc.activeElement.dataset.atlasRoom:null;
    panel.innerHTML=destinations.map((card,i)=>`<button type="button" class="atlas-destination ${card.room===room?'is-selected':''}" data-atlas-room="${card.room}" aria-pressed="${card.room===room}" ${card.unlocked?'':'aria-disabled="true"'}><span class="atlas-destination-number">${card.final?'✦':String(i+1).padStart(2,'0')}</span><span><strong>${card.roomName}</strong><small>${card.final?(card.unlocked?'Relevo de guardianes antes de Quimera':`Requiere los diez sellos · ${sealCount} / ${WORLD1_ORDER.length}`):card.sealed?'Sello recuperado':card.hero==='nacar'?'Capítulo opcional':`Capítulo de ${card.name}`}</small></span><b aria-hidden="true">${card.final&&!card.unlocked?'◇':card.sealed?'✓':'→'}</b></button>`).join('');
    if(focusedRoom)panel.querySelector(`[data-atlas-room="${focusedRoom}"]`)?.focus({preventScroll:true});
  }
  function drawForms(def,max){
    const panel=$('atlas-forms');
    const focusedForm=panel.contains(doc.activeElement)?doc.activeElement.dataset.atlasForm:null;
    panel.innerHTML=def.forms.map((f,i)=>`<button type="button" data-atlas-form="${i}" class="atlas-form ${i===form?'is-selected':''}" aria-pressed="${i===form}" ${i>max?'disabled':''}><span>${i>max?'◇':String(i+1).padStart(2,'0')}</span><strong>${f.name}</strong><small>${i>max?'Consíguela durante su aventura':i===0?'Tu primera forma':'Conseguida'}</small></button>`).join('');
    if(focusedForm!=null)panel.querySelector(`[data-atlas-form="${focusedForm}"]`)?.focus({preventScroll:true});
  }
  function update(){
    astralBadge();refresh();$('atlas-memory').hidden=!localStorage.getItem('ohana-family-memory-v500');
    const saved=progress.save;$('atlas-resume').hidden=!(saved&&ROSTER.some(r=>r.id===canonId(saved.id)));
    const def=ROSTER.find(r=>r.id===hero),mastery=masteryOf(hero),max=atlasEarnedForm(hero,progress);
    const destinations=cards(),destination=destinations.find(c=>c.room===room);
    form=Math.min(form,max);host.dataset.hero=hero;host.dataset.final=String(room==='w1-final');host.dataset.world='1';host.dataset.form=String(form);host.dataset.step=String(step);host.style.setProperty('--atlas-accent',def.color);
    for(const button of host.querySelectorAll('[data-atlas-step]')){const active=Number(button.dataset.atlasStep)===step;button.setAttribute('aria-current',active?'step':'false');button.classList.toggle('is-current',active);}
    $('atlas-characters').hidden=step!==0;$('atlas-destinations').hidden=step!==1;$('atlas-forms').hidden=step!==2;
    $('atlas-kicker').textContent=[mastery.name,'Destino',`${max+1} de ${def.forms.length} formas disponibles`][step];
    $('atlas-title').textContent=step===0?def.name:step===1?'Elige tu rumbo.':'Tu forma de jugar.';
    $('atlas-description').textContent=step===0?mastery.desc:step===1?'Elige un capítulo. El Corazón de Ohana se abre con los diez sellos.':room==='w1-final'?'Cada héroe combate contra su guardián. Al reunir los diez recuerdos, elige quién desafía a Quimera.':'Elige con qué forma empezar este capítulo.';
    $('atlas-hero-profile').hidden=step!==0;$('atlas-hero-profile').textContent=mastery.name+' · '+(max+1)+' de '+def.forms.length+' formas';for(const b of chars.querySelectorAll('.char-card'))b.setAttribute('aria-pressed',String(b.dataset.id===hero));$('atlas-stage-form').textContent=def.forms[form].name;$('atlas-stage-index').textContent=String(ROSTER.indexOf(def)+1).padStart(2,'0')+' / '+ROSTER.length;$('atlas-stage').setAttribute('aria-label',def.name+' · '+def.forms[form].name+' · personaje animado real');
    $('atlas-summary-hero').textContent=def.name+' · '+def.forms[form].name;$('atlas-summary-route').textContent=destination?.roomName||'';
    $('atlas-next').innerHTML=(step===0?'Elegir destino':step===1?'Elegir forma':'Entrar en '+(destination?.roomName||'su capítulo')+(saved?' · nueva partida':''))+' <span>→</span>';
    $('atlas-mastery').textContent=`Destino · ${destination?.roomName||''}`;$('atlas-form-name').textContent=def.forms[form].name;
    $('atlas-details').hidden=step===1;
    host.querySelector('.atlas-ocean-journal').hidden=hero!=='nacar';
    drawDestinations(destinations,progress.seals.length);
    drawForms(def,max);
  }
  function choose(id){if(!ROSTER.some(r=>r.id===id))return;hero=id;room=hero==='ia'?'w1-yomi':'w1-'+hero;form=0;select?.(id);update();}
  const external=e=>{if(e.detail?.id&&e.detail.id!==hero)choose(e.detail.id);};addEventListener('ohana-title-hero',external);
  function move(next){step=Math.max(0,Math.min(2,next));$('atlas-feedback').textContent='';update();$('atlas-title').tabIndex=-1;$('atlas-title').focus({preventScroll:true});host.scrollIntoView({block:'start'});}
  for(const b of host.querySelectorAll('[data-atlas-step]'))b.onclick=()=>move(Number(b.dataset.atlasStep));
  $('atlas-next').onclick=()=>{if(step<2)return move(step+1);const selection=atlasSelection(hero,room,form,progress);if(!selection.allowed){$('atlas-feedback').textContent='Reúne los diez sellos antes de entrar en el Corazón.';return;}globalThis.__ohanaWorld1Start=selection.room;globalThis.__ohanaStartHero=selection.hero;globalThis.__ohanaStartForm=selection.form;select?.(selection.hero);onBegin?.();};
  host.querySelector('.atlas-back').onclick=()=>step?move(step-1):onHome?.();host.querySelector('.atlas-home').onclick=()=>onHome?.();
  $('atlas-destinations').onclick=e=>{const button=e.target.closest('[data-atlas-room]');if(!button)return;if(button.getAttribute('aria-disabled')==='true'){$('atlas-feedback').textContent='El Corazón se abre al recuperar los diez sellos.';return;}room=button.dataset.atlasRoom;const owner=cards().find(c=>c.room===room)?.hero;if(owner&&owner!==hero&&!(hero==='ia'&&room==='w1-yomi')){hero=owner;form=0;select?.(hero);}update();};
  $('atlas-forms').onclick=e=>{const b=e.target.closest('[data-atlas-form]');if(!b||b.disabled)return;form=Number(b.dataset.atlasForm);update();};
  let destroyObservatory=null,destroyBattleLab=null;
  const openObservatory=(options={})=>{
    const dialog=$('atlas-observatory-dialog');if(dialog.open)return;
    destroyObservatory?.();destroyObservatory=mountQuimeraObservatory($('atlas-observatory-content'),dialog,options);dialog.showModal();
  };
  for(const b of host.querySelectorAll('[data-atlas-dialog]'))b.onclick=()=>{
    const kind=b.dataset.atlasDialog,dialog=$('atlas-'+kind+'-dialog');
    if(kind==='observatory'){openObservatory();return;}
    if(kind==='ocean-journal')paintOceanJournal($('atlas-ocean-journal-content'),saveStore.read());
    if(kind==='battle-lab'){destroyBattleLab?.();destroyBattleLab=mountBattleLab($('atlas-battle-lab-content'),dialog,{onPractice:openObservatory,expedition,astralOpen:b.hasAttribute('data-astral'),onAstralStar:persistAstral});}
    dialog.showModal();
  };
  for(const b of host.querySelectorAll('.atlas-dialog-close'))b.onclick=()=>b.closest('dialog').close();
  host.querySelector('[data-atlas-action="album"]').onclick=()=>doc.getElementById('btn-festival-title')?.click();
  $('atlas-memory').onclick=()=>{$('atlas-settings-dialog').close();doc.getElementById('btn-family-memory')?.click();};
  $('atlas-resume').onclick=()=>{if(!$('atlas-resume').hidden)onContinue?.();};
  $('atlas-sound').onclick=()=>doc.getElementById('btn-mute')?.click();$('atlas-story').onclick=()=>{$('atlas-settings-dialog').close();onStory?.();};
  const open=e=>{update();if(e.detail?.action==='story')onStory?.();else if(e.detail?.action==='settings')$('atlas-settings-dialog').showModal();else if(e.detail?.action==='album')doc.getElementById('btn-festival-title')?.click();else host.querySelector('#chars-grid .selected')?.focus({preventScroll:true});};
  const resume=()=>onContinue?.();
  addEventListener('ohana-atlas-open',open);
  addEventListener('ohana-atlas-continue',resume);
  // Native buttons provide keyboard and assistive-technology activation. Arrows
  // navigate within a group; selecting never doubles as starting the adventure.
  host.addEventListener('keydown',e=>{
    if(e.target.closest('dialog'))return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();step?move(step-1):onHome?.();return;}
    if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){
      const group=e.target.closest('#chars-grid,#atlas-destinations,#atlas-forms,.atlas-steps');if(!group)return;
      const buttons=[...group.querySelectorAll('button:not([disabled])')],i=buttons.indexOf(e.target.closest('button'));if(i<0)return;
      const vertical=e.key==='ArrowUp'||e.key==='ArrowDown';
      const columns=group.id==='chars-grid'?getComputedStyle(group).gridTemplateColumns.split(' ').length:1;
      const stride=vertical?columns:1;
      const n=e.key==='Home'?0:e.key==='End'?buttons.length-1:(i+(e.key==='ArrowLeft'||e.key==='ArrowUp'?-stride:stride)+buttons.length)%buttons.length;
      e.preventDefault();e.stopImmediatePropagation();buttons[n].focus();if(group.id==='chars-grid')buttons[n].click();
    }
  },true);
  const stop=animate($('atlas-stage'),(c,w,h,t)=>{drawAtlasSky(c,w,h,t,hero,form);const cv=$('atlas-stage');cv.dataset.paintedHero=hero;cv.dataset.paintedForm=String(form);},()=>menuPaintAllowedInDocument(doc));
  const observer=new MutationObserver(()=>{if(menuPaintAllowedInDocument(doc))update();});observer.observe(doc.body,{attributes:true,attributeFilter:['class']});update();
  return{choose,destroy(){destroyObservatory?.();destroyBattleLab?.();stop();observer.disconnect();removeEventListener('ohana-title-hero',external);removeEventListener('ohana-atlas-open',open);removeEventListener('ohana-atlas-continue',resume);host.remove();}};
}
