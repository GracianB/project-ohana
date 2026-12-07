// Real Atlas, native controls. No campaign or earned-form grants.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';

const server=await startServer(0);
let browser;
const out='test-results/home/atlas-layout';
try{
 await fs.mkdir(out,{recursive:true});
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 const reports=[];
 for(const [width,height] of [[1440,900],[1280,720],[1024,640],[800,600],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<641,isMobile:width<641,reducedMotion:'reduce'});
  const p=await context.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/');
  await p.locator('.atlas-welcome .oi-enter').click();
  await p.locator('#hoku-atlas').waitFor();
  const next=p.locator('#atlas-next');
  const audit=async step=>{
   assert.equal(await p.locator('#hoku-atlas').getAttribute('data-step'),String(step));
   await next.scrollIntoViewIfNeeded();
   const geometry=await p.evaluate(()=>{
    const rect=selector=>{const el=document.querySelector(selector);const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width,height:r.height,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight};};
    const button=document.querySelector('#atlas-next'),b=button.getBoundingClientRect(),hit=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
    return {header:rect('.atlas-header'),stage:rect('.atlas-stage-wrap'),choice:rect('.atlas-choice'),footer:rect('.atlas-confirm'),next:rect('#atlas-next'),hit:button===hit||button.contains(hit),scrollWidth:document.documentElement.scrollWidth};
   });
   assert.ok(geometry.hit,'primary action is obscured '+JSON.stringify(geometry));
   assert.ok(geometry.next.width>=44&&geometry.next.height>=44,'primary action is too small');
   assert.ok(geometry.scrollWidth<=width+1,'horizontal document overflow');
   if(width>=641){
    assert.ok(geometry.choice.bottom<=geometry.footer.top+2,'dossier overlaps primary action');
    assert.ok(geometry.stage.bottom<=geometry.footer.top+2,'stage overlaps primary action');
    assert.ok(geometry.footer.bottom<=height+2,'desktop primary action outside viewport');
    assert.ok(geometry.header.bottom<=geometry.stage.top+2,'header overlaps stage');
   }
   reports.push({width,height,step,geometry});
   await p.screenshot({path:out+'/'+width+'x'+height+'-step-'+step+'.png'});
  };
  await audit(0);
  // A last-row hero must remain reachable even when the dossier scrolls.
  await p.locator('.char-card[data-id="nacar"]').click();
  assert.equal(await p.locator('#hoku-atlas').getAttribute('data-hero'),'nacar');
  await next.click();await audit(1);
  await next.click();await audit(2);
  assert.equal(await p.locator('[data-atlas-form="4"]').isDisabled(),true,'fresh save must not grant final form');
  await next.click();
  await p.waitForFunction(()=>document.body.classList.contains('playing'));
  assert.deepEqual(errors,[]);
  await context.close();
 }
 await fs.writeFile(out+'/report.json',JSON.stringify({scope:'native Atlas, fresh save, viewport geometry',reports},null,2)+'\n');
 console.log('HOME Atlas: six viewports, three selection steps, reachable action rail');
}finally{
 await browser?.close();
 server.closeAllConnections();
 await new Promise(resolve=>server.close(resolve));
}
