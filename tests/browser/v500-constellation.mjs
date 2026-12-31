// UI fixture: intentionally seeds only the separate memory. Does not claim
// campaign victory; the natural unlock is checked in v493's physical run.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {chromium} from 'playwright';import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
try{
 browser=await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {});const page=await browser.newPage({viewport:{width:1440,height:1000},serviceWorkers:'block',reducedMotion:'reduce'});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const base='http://127.0.0.1:'+server.address().port+'/';
 async function openConstellation(){
  await page.locator('#ohana-intro.ready .oi-enter').click();
  await page.locator('[data-atlas-dialog="settings"]').click();
  await page.locator('#atlas-memory').click();
  await page.locator('#family-constellation.open').waitFor();
 }
 await page.goto(base);await page.waitForFunction(()=>document.documentElement.dataset.ohanaBoot==='ready');
 assert.equal(await page.locator('#btn-family-memory').isVisible(),false,'locked before any memory');
 await page.evaluate(()=>{localStorage.setItem('ohana-family-memory-v500',JSON.stringify({v:1,world:1,hero:'kilo',lights:[]}));localStorage.setItem('ohana-gentle-motion','1');});
 await page.reload();await openConstellation();
 assert.equal(await page.locator('.constellation-stars button').count(),12);
 assert.equal(await page.locator('.constellation-progress').textContent(),'0 / 12 voces recuperadas');
 for(const button of await page.locator('.constellation-stars button').all())await button.click();
 await page.mouse.move(0,0);
 assert.equal(await page.locator('#family-constellation').evaluate(e=>e.classList.contains('all-lit')),true);
 assert.equal(await page.locator('.constellation-last-title').textContent(),'La última luz eres tú.');
 assert.equal(await page.locator('.constellation-progress').textContent(),'12 / 12 voces recuperadas');
 await fs.mkdir('test-results/v500',{recursive:true});
 for(const [name,width,height] of [['desktop',1440,1000],['mobile',390,844],['compact',320,568],['landscape',844,390]]){
  await page.setViewportSize({width,height});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  const buttons=await page.locator('.constellation-stars button').evaluateAll(elements=>elements.map(button=>{
   const {left,right,top,bottom,width,height}=button.getBoundingClientRect();
   return {id:button.dataset.constellationHero,left,right,top,bottom,width,height};
  }));
  assert.ok(buttons.every(b=>b.left>=0&&b.right<=width&&b.width>=44&&b.height>=44),JSON.stringify(buttons));
  for(const [index,button] of buttons.entries()){
   for(const other of buttons.slice(index+1)){
    assert.ok(button.right<=other.left||other.right<=button.left||button.bottom<=other.top||other.bottom<=button.top,
     `${name}: ${button.id} and ${other.id} overlap`);
   }
  }
  // Every voice must be actionable at every size, including scrollable compact layouts.
  for(const button of await page.locator('.constellation-stars button').all()){
   const id=await button.getAttribute('data-constellation-hero');
   await button.scrollIntoViewIfNeeded();
   await button.click();
   assert.equal(await button.getAttribute('aria-pressed'),'true',name+' cannot select '+id);
  }
  await page.locator('#family-constellation').evaluate(e=>e.scrollTop=0);
  const bounds=await page.locator('#family-constellation').evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height};});
  assert.deepEqual(bounds,{x:0,y:0,w:width,h:height},'dialog covers the viewport');
  assert.equal(await page.evaluate(()=>document.body.style.overflow),'hidden');
  await page.screenshot({path:`test-results/v500/${name}.png`});
  if(name==='mobile'){
   await page.locator('.constellation-last-copy').scrollIntoViewIfNeeded();
   await page.screenshot({path:'test-results/v500/mobile-last-light.png'});
   await page.locator('#family-constellation').evaluate(e=>e.scrollTop=0);
  }
 }
 await page.setViewportSize({width:1440,height:1000});
 await page.locator('.constellation-close').focus();
 await page.keyboard.press('Shift+Tab');
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset.constellationHero),'nacar');
 await page.keyboard.press('Tab');assert.equal(await page.evaluate(()=>document.activeElement?.className),'constellation-close');
 await page.keyboard.press('Escape');assert.equal(await page.locator('#family-constellation').isVisible(),false);
 await page.reload();await openConstellation();
 assert.equal(await page.locator('#family-constellation').evaluate(e=>e.classList.contains('all-lit')),true,'memory survives reload');
 for(const id of ['ia','nacar']){
  assert.equal(await page.locator(`[data-constellation-hero="${id}"]`).getAttribute('data-lit'),'true');
 }
 assert.deepEqual(errors,[]);console.log('PASS V500 UI: lock, twelve rendered heroes, full constellation, mobile, landscape, focus, reduced motion and reload. Physical unlock belongs to V493.');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
