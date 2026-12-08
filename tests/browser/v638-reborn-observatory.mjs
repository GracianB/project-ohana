import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0),out='test-results/v638-reborn';let browser;
try{
 await fs.mkdir(out,{recursive:true});browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');
  await page.locator('.atlas-welcome .oi-enter').click();
  const saved=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
  const before=await saved();
  await page.locator('.atlas-observatory').click();
  const modal=page.locator('#atlas-observatory-dialog'),select=page.locator('#observatory-scenario');
  assert.equal(await modal.isVisible(),true);assert.equal(await select.locator('option').count(),29);
  await select.selectOption('1-rayos');
  await page.locator('#observatory-start').click();
  await page.locator('#observatory-pause').click();assert.match(await page.locator('#observatory-status').innerText(),/pausa/);
  const score=await page.locator('#observatory-score').innerText();await page.waitForTimeout(300);
  assert.equal(await page.locator('#observatory-score').innerText(),score);
  await page.locator('#observatory-pause').click();
  if(width>=500){await page.keyboard.down('ArrowLeft');await page.waitForTimeout(260);await page.keyboard.up('ArrowLeft');}
  else {const control=page.getByRole('button',{name:'Mover a la izquierda'});await control.scrollIntoViewIfNeeded();const b=await control.boundingBox();const cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2}]});await page.waitForTimeout(260);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
  await page.waitForFunction(()=>document.querySelector('#observatory-progress').textContent.startsWith('1 de 29'),null,{timeout:10000});
  assert.match(await page.locator('#observatory-status').innerText(),/Impecable|completado/);
  const firstScore=await page.locator('#observatory-score').innerText(),firstProgress=await page.locator('#observatory-progress').innerText();
  const firstTimeline=await page.locator('#observatory-timeline li').allTextContents();
  assert.ok(firstTimeline.length>=2);
  await page.locator('#observatory-replay').click();
  await page.waitForFunction(()=>document.querySelector('#observatory-status').textContent.startsWith('Repetición completada'),null,{timeout:10000});
  assert.equal(await page.locator('#observatory-score').innerText(),firstScore);
  assert.equal(await page.locator('#observatory-progress').innerText(),firstProgress);
  assert.deepEqual(await page.locator('#observatory-timeline li').allTextContents(),firstTimeline);
  await page.locator('#observatory-review summary').click();
  assert.match(await page.locator('#observatory-motion').innerText(),/saltos.*recorrido horizontal/);
  const reviewRange=page.locator('#observatory-seek');
  await reviewRange.focus();await page.keyboard.press('Home');
  assert.equal(await reviewRange.inputValue(),'1');
  assert.match(await page.locator('#observatory-seek-label').innerText(),/Aviso/);
  await page.locator('#observatory-next-tick').click();assert.equal(await reviewRange.inputValue(),'2');
  await reviewRange.focus();await page.keyboard.press('End');
  assert.equal(await reviewRange.inputValue(),await reviewRange.getAttribute('max'));
  assert.equal(await page.locator('#observatory-score').innerText(),firstScore);
  assert.equal(await page.locator('#observatory-progress').innerText(),firstProgress);
  assert.ok(await page.locator('#observatory-path').evaluate(c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data.some((v,i)=>i%4===3&&v>0)));
  await page.screenshot({path:out+'/review-'+width+'x'+height+'.png'});
  await page.locator('#observatory-review summary').click();
  const layout=await modal.evaluate(e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,scroll:e.scrollWidth,client:e.clientWidth};});
  assert.ok(layout.left>=0&&layout.right<=width+1&&layout.top>=0&&layout.bottom<=height+1&&layout.scroll<=layout.client+1,JSON.stringify(layout));
  await page.screenshot({path:out+'/'+width+'x'+height+'.png'});
  // Exercise circuit navigation via the actual UI; no save or fixture edits.
  if(width===1440){
   await page.locator('#observatory-mode').selectOption('phase-1');
   assert.equal(await select.isDisabled(),true);
   assert.match(await page.locator('#observatory-circuit-label').innerText(),/0\/3/);
   assert.equal(await page.locator('#observatory-next').isDisabled(),true);
   await page.locator('#observatory-start').click();
   await page.waitForFunction(()=>document.querySelector('#observatory-circuit-progress').value===1,null,{timeout:15000});
   assert.equal(await page.locator('#observatory-start').isDisabled(),true);
   assert.equal(await page.locator('#observatory-replay').isDisabled(),true);
   await page.locator('#observatory-next').click();
   assert.equal(await select.inputValue(),'1-plasma');
   await page.locator('#observatory-start').click();
   await page.waitForFunction(()=>document.querySelector('#observatory-circuit-progress').value===2,null,{timeout:15000});
   await page.locator('#observatory-next').click();
   assert.equal(await select.inputValue(),'1-rayos');
   await page.locator('#observatory-start').click();
   await page.waitForFunction(()=>document.querySelector('#observatory-circuit-progress').value===3,null,{timeout:15000});
   assert.match(await page.locator('#observatory-status').innerText(),/Circuito completado/);
   assert.equal(await page.locator('#observatory-next').isDisabled(),true);
   await page.screenshot({path:out+'/circuit-phase-one.png'});
   await page.locator('#observatory-exit').click();assert.equal(await select.isDisabled(),false);
  }
  await page.getByRole('button',{name:'Cerrar observatorio'}).click();assert.equal(await modal.isVisible(),false);
  assert.deepEqual(await saved(),before,'rehearsal must not write campaign or profile storage');
  await page.locator('.atlas-observatory').click();assert.match(await page.locator('#observatory-progress').innerText(),/^0 de 29/);
  await page.keyboard.press('Escape');await modal.waitFor({state:'hidden',timeout:3000});assert.equal(await modal.isVisible(),false);
  assert.deepEqual(errors,[]);await context.close();
 }
 console.log('PASS isolated Quimera observatory: desktop, touch, narrow layout, pause and no storage writes');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
