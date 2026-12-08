// Real Canvas acceptance of the authored visual layer. This fixture is not combat progression.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';

const out='test-results/home/attack-crests';
const server=await startServer(0);
let browser;
try{
 await fs.mkdir(out,{recursive:true});
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 const page=await browser.newPage({viewport:{width:1500,height:960}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');
 const ids=await page.evaluate(async()=>(await import('/characters/roster.js')).ROSTER.map(h=>h.id));
 assert.equal(ids.length,12);
 const result=[];
 for(const id of ids){
  const report=await page.evaluate(async id=>{
   const {drawAttackCrest,attackCastTimeline}=await import('/systems/remate-art.js');
   const cv=document.createElement('canvas');cv.width=300;cv.height=180;
   const c=cv.getContext('2d');
   const board=document.createElement('canvas');board.id='crest-board';board.width=1500;board.height=900;
   board.style.cssText='position:fixed;inset:0;z-index:2147483647;width:1500px;height:900px;background:#1a293d';
   document.body.append(board);
   const b=board.getContext('2d'),samples=[];
   const slots=[[0,18],[1,26],[2,32],[4,26],[5,46]];
   const pixels=()=>{const a=c.getImageData(0,0,300,180).data;let count=0,hash=2166136261;
    for(let i=0;i<a.length;i+=4){if(a[i+3]>16)count++;hash=Math.imul(hash^a[i]^a[i+3],16777619)>>>0;}
    return{count,hash};
   };
   for(let col=0;col<slots.length;col++){
    const [slot,life]=slots[col];
    if(attackCastTimeline(id,slot).length!==10)throw Error('Missing timeline');
    const seen=new Set();
    for(let beat=0;beat<10;beat++){
     const age=life*beat/10;
     for(const reduced of [false,true]){
      c.clearRect(0,0,300,180);
      drawAttackCrest(c,id,slot,{x:135,y:90,face:1,age,reduced});
      const {count,hash}=pixels();
      if(count<10)throw Error('Empty frame '+id+'/'+slot+'/'+beat);
      if(!reduced){seen.add(hash);if(beat%2===0)b.drawImage(cv,col*300,beat/2*180);}
      samples.push({id,slot,beat,reduced,count,hash});
     }
    }
    if(seen.size<8)throw Error('Insufficient actual motion '+id+'/'+slot);
    c.clearRect(0,0,300,180);drawAttackCrest(c,id,slot,{x:135,y:90,age:life});
    if(pixels().count!==0)throw Error('Expired crest still visible');
   }
   return samples;
  },id);
  assert.equal(report.length,100);
  result.push(...report);
  await page.locator('#crest-board').screenshot({path:out+'/'+id+'.png'});
  await page.locator('#crest-board').evaluate(e=>e.remove());
 }
 assert.equal(result.length,1200);
 assert.deepEqual(errors,[]);
 await fs.writeFile(out+'/report.json',JSON.stringify({scope:'direct Canvas visual fixtures, not damage or earned powers',attacks:60,frames:1200,samples:result,errors},null,2)+'\n');
 console.log('FUSION COMBAT: 60 visual attack identities, 1200 real Canvas samples');
}finally{
 await browser?.close();
 server.closeAllConnections();
 await new Promise(resolve=>server.close(resolve));
}
