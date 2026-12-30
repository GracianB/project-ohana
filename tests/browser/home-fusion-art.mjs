// Direct production rig audit: no unlocks, injected progress or gameplay claims.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';

const out='test-results/home/fusion-art';
const server=await startServer(0);
let browser;
try{
 await fs.mkdir(out,{recursive:true});
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 const page=await browser.newPage({viewport:{width:1500,height:960},deviceScaleFactor:1});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');
 await page.waitForFunction(()=>window.__OHANA_E2E);
 const report=[];
 for(const id of ['nacar','yomi','ia']){
  const samples=await page.evaluate(async id=>{
   const {ART}=await import('/characters/art/index.js');
   const {R}=await import('/characters/rig.js');
   const {ROSTER}=await import('/characters/roster.js');
   const {drawCharacter}=await import('/characters/draw.js');
   const hero=ROSTER.find(h=>h.id===id),rig=ART[id];
   if(!hero||!rig||hero.forms.length!==5)throw Error('Missing rig '+id);
   const states=['idle','run','jump','fall','glide','cast','hurt','victory'];
   const board=document.createElement('canvas');board.id='fusion-art-board';board.width=1500;board.height=960;
   board.style.cssText='position:fixed;inset:0;z-index:2147483647;width:1500px;height:960px;background:#193347';
   document.body.append(board);
   const bc=board.getContext('2d'),cv=document.createElement('canvas');
   cv.width=cv.height=300;
   const c=cv.getContext('2d'),samples=[],idle=new Set();
   function render(pose){
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,300,300);
    c.save();c.translate(150,236);c.scale(1.7,1.7);
    // Direct call: do not rely on drawCharacter's recovery/fallback.
    rig.draw(c,pose,R);c.restore();
    const data=c.getImageData(0,0,300,300).data;let count=0,hash=2166136261;
    for(let i=0;i<data.length;i+=4){if(data[i+3]>16)count++;hash=Math.imul(hash^data[i],16777619)>>>0;hash=Math.imul(hash^data[i+3],16777619)>>>0;}
    return {count,hash};
   }
   for(let form=0;form<5;form++){
    for(let i=0;i<states.length;i++)for(const reduced of [false,true]){
     const state=states[i],pose=Object.freeze({form,state,t:73,phase:1.8,speed:state==='run'?1:0,look:Object.freeze({x:.3,y:0}),atk:state==='cast'?.5:0,cast:state==='cast'?.6:0,castSlot:0,reduceMotion:reduced,nacarStroke:state==='jump'?-1:state==='fall'?1:0,nacarCurrent:.5,yomiKnowledge:form*2});
     const before=JSON.stringify(pose),sample=render(pose);
     if(JSON.stringify(pose)!==before)throw Error('Rig mutated pose '+id);
     if(sample.count<80)throw Error('Empty direct rig '+id+'/'+form+'/'+state);
     if(state==='idle'&&reduced)idle.add(sample.hash);
     samples.push({id,form,state,reduced,pixels:sample.count,hash:sample.hash});
     if(!reduced){bc.drawImage(cv,form*300,i*120,300,120);bc.fillStyle='#f7e8d1';bc.font='12px sans-serif';bc.fillText(hero.evoNames[form]+' / '+state,form*300+7,i*120+15,280);}
    }
    const f=hero.forms[form],actor={id,evo:form,x:120,y:220-f.h,w:f.w,h:f.h,color:f.color,grounded:true,facing:1,vx:0,vy:0,health:f.hp,maxHealth:f.hp,visualScale:1,abilities:hero.abilities,cds:{},_poseOverride:'idle'};
    const physical=()=>JSON.stringify([actor.x,actor.y,actor.w,actor.h,actor.health,actor.evo]);
    const before=physical();c.clearRect(0,0,300,300);drawCharacter(c,actor,{x:0,y:0},73,{reduceMotion:true});
    if(physical()!==before)throw Error('Production renderer mutated physics');
   }
   if(idle.size!==5)throw Error('Duplicate idle forms '+id);
   return samples;
  },id);
  assert.equal(samples.length,80);
  report.push(...samples);
  await page.locator('#fusion-art-board').screenshot({path:out+'/'+id+'.png'});
  await page.locator('#fusion-art-board').evaluate(e=>e.remove());
 }
 assert.equal(report.length,240);
 assert.deepEqual(errors,[]);
 await fs.writeFile(out+'/report.json',JSON.stringify({scope:'direct rig fixtures; human visual approval separate',heroes:3,forms:15,rigSamples:240,productionCalls:15,report,errors},null,2)+'\n');
 console.log('FUSION ART: 15 distinct forms, 240 direct rig samples, 15 production calls');
}finally{
 await browser?.close();
 server.closeAllConnections();
 await new Promise(resolve=>server.close(resolve));
}
