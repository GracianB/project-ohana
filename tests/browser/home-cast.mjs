// Production renderer audit. Presentation fixtures, not earned campaign progression.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
import { startServer } from './server.mjs';

const out='test-results/home/cast';
const server=await startServer(0);
let browser;
try {
 await fs.mkdir(out,{recursive:true});
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 const page=await browser.newPage({viewport:{width:1500,height:960},reducedMotion:'reduce'});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');
 await page.waitForFunction(()=>window.__OHANA_E2E);
 const roster=await page.evaluate(async()=>(await import('/characters/roster.js')).ROSTER.map(h=>({id:h.id,forms:h.forms.length})));
 assert.equal(roster.length,12);
 assert.equal(new Set(roster.map(h=>h.id)).size,12);
 assert.ok(roster.every(h=>h.forms===5));
 const report=[];
 for(const {id} of roster){
  const samples=await page.evaluate(async id=>{
   const {ROSTER}=await import('/characters/roster.js');
   const {drawCharacter}=await import('/characters/draw.js');
   const hero=ROSTER.find(h=>h.id===id);
   const canvas=document.createElement('canvas');
   canvas.id='home-cast';canvas.width=1500;canvas.height=900;
   canvas.style.cssText='position:fixed;inset:0;z-index:2147483647;width:1500px;height:900px;background:#102634';
   document.body.append(canvas);
   const ctx=canvas.getContext('2d'),samples=[];
   const poses=['idle','run','jump','attack','hurt','victory'];
   for(let form=0;form<5;form++){
    const f=hero.forms[form];
    for(let n=0;n<poses.length;n++){
     const pose=poses[n],left=form*300,top=n*150;
     const actor={id,evo:form,x:left+150-f.w/2,y:top+126-f.h,w:f.w,h:f.h,color:f.color,visualScale:1,grounded:pose!=='jump',facing:1,vx:pose==='run'?3:0,vy:pose==='jump'?-4:0,attackT:pose==='attack'?10:0,hurtT:pose==='hurt'?8:0,health:f.hp,maxHealth:f.hp,abilities:hero.abilities,cds:{},_poseOverride:pose};
     const snapshot=a=>JSON.stringify([a.id,a.evo,a.x,a.y,a.w,a.h,a.vx,a.vy,a.health]);
     const before=snapshot(actor);
     ctx.save();ctx.beginPath();ctx.rect(left,top,300,150);ctx.clip();
     drawCharacter(ctx,actor,{x:0,y:0},73,{reduceMotion:true});ctx.restore();
     if(snapshot(actor)!==before)throw Error('Renderer mutated physical fields: '+id+' / '+form+' / '+pose);
     const pixels=ctx.getImageData(left,top,300,150).data;
     let visible=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>0)visible++;
     if(visible<30)throw Error('Empty render: '+id+' / '+form+' / '+pose);
     samples.push({id,form,pose,visiblePixels:visible});
     ctx.save();ctx.fillStyle='#e6e9ef';ctx.font='13px sans-serif';ctx.fillText(f.name+' · '+pose,left+8,top+15,280);ctx.restore();
    }
   }
   return samples;
  },id);
  assert.equal(samples.length,30);
  report.push(...samples);
  await page.locator('#home-cast').screenshot({path:out+'/'+id+'.png'});
  await page.locator('#home-cast').evaluate(el=>el.remove());
 }
 assert.equal(report.length,360);
 assert.deepEqual(errors,[]);
 await fs.writeFile(out+'/report.json',JSON.stringify({scope:'renderer fixtures; no earned forms or human aesthetic acceptance',heroes:12,forms:60,renderCalls:360,samples:report,errors},null,2)+'\n');
 console.log('HOME: 12 heroes, 60 forms, 360 production renderer calls');
}finally{
 await browser?.close();
 server.closeAllConnections();
 await new Promise(resolve=>server.close(resolve));
}
