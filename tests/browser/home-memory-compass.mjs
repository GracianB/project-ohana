// Explicit earned-state fixture for UI acceptance, not a physical collection run.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
const out='test-results/home/memory-compass';
try{
 await fs.mkdir(out,{recursive:true});
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'}),page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');
  await page.waitForFunction(()=>window.__OHANA_E2E);
  await page.evaluate(async()=>{
   const {WORLD1_ORDER}=await import('/systems/world1-rooms.js');
   const e=window.__OHANA_E2E;e.manualClock();
   localStorage.setItem('ohana-w1-seals-v1',JSON.stringify(WORLD1_ORDER));
   // 94 existing earned IDs, only the aquarium remains. This is intentionally
   // synthetic for UI state coverage; the native collection lane earns all 100.
   localStorage.setItem('ohana-w1-collect-v1',JSON.stringify({v:1,rooms:{cat:{found:Array.from({length:100},(_,i)=>i).filter(i=>i<70||i>75),relic:false}}}));
   e.startWorld1('cat');e.step(30);
  });
  const state=()=>page.evaluate(()=>window.__OHANA_E2E.state());
  for(let i=0;i<15&&(await state()).world1Cine;i++)await page.evaluate(()=>window.__OHANA_E2E.step(300));
  await page.locator('#game').focus();await page.keyboard.press('b');await page.evaluate(()=>window.__OHANA_E2E.step(2));
  const panel=page.locator('#world1-album'),compass=panel.locator('.album-michi-compass'),button=compass.locator('.album-compass-toggle');
  await compass.waitFor({state:'visible'});
  assert.equal(await panel.getAttribute('aria-hidden'),'false');
  assert.match(await panel.locator('.album-count').innerText(),/94\/100/);
  assert.match(await compass.innerText(),/Escondite sin descubrir/);
  assert.equal(await button.getAttribute('aria-pressed'),'false');
  const before=await page.evaluate(()=>localStorage.getItem('ohana-w1-collect-v1'));
  // Pending card's narrative must not be leaked to tooltips or a screen reader.
  for(let i=0;i<7;i++){
   await panel.locator('#world1-album-next').click();await page.evaluate(()=>window.__OHANA_E2E.step(1));
   await page.waitForFunction(n=>document.querySelector('.album-page-title')?.textContent.startsWith('Página '+n+'/10'),i+2,{polling:50,timeout:5000});
  }
  assert.equal(await panel.locator('li.pending').count(),6);
  assert.equal(await panel.locator('li.pending[title]').count(),0);
  assert.ok(!(await panel.locator('li.pending').first().getAttribute('aria-label')).includes('Kilo'));
  await button.scrollIntoViewIfNeeded();
  await page.screenshot({path:out+'/'+width+'x'+height+'.png'});
  const metrics=await panel.locator('.world1-album-panel').evaluate(e=>({scroll:e.scrollWidth,client:e.clientWidth}));
  assert.ok(metrics.scroll<=metrics.client+1,'album horizontal overflow');
  await button.click();await page.evaluate(()=>window.__OHANA_E2E.step(1));
  await panel.waitFor({state:'hidden'});
  assert.equal(await panel.getAttribute('aria-hidden'),'true');
  await page.locator('#game').focus();await page.keyboard.press('b');await page.evaluate(()=>window.__OHANA_E2E.step(1));
  await page.waitForFunction(()=>document.querySelector('.album-compass-toggle')?.getAttribute('aria-pressed')==='true',null,{polling:50,timeout:5000});
  await button.click();await page.evaluate(()=>window.__OHANA_E2E.step(1));
  assert.equal(await page.evaluate(()=>localStorage.getItem('ohana-w1-collect-v1')),before);
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS Michi compass: authored regions, hidden stories, real toggle, no save mutation, three viewports');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
