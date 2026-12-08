import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0);let browser;const out='test-results/v638-battle-lab';
try{
 await fs.mkdir(out,{recursive:true});
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');
  await page.locator('.atlas-welcome .oi-enter').click();
  const storage=()=>page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
  const before=await storage();
  await page.locator('.atlas-battle-lab').click();const modal=page.locator('#atlas-battle-lab-dialog');
  assert.equal(await modal.isVisible(),true);assert.equal(await page.locator('#battle-boss').getAttribute('value'),'2800');
  await page.locator('#battle-difficulty').selectOption('apprentice');
  await page.locator('#battle-start').click();
  if(width>=500){
   await page.keyboard.down('d');await page.keyboard.down('j');await page.waitForTimeout(220);await page.keyboard.up('d');await page.waitForTimeout(500);await page.keyboard.up('j');
  }else{
   const control=page.locator('[data-battle="attack"]');await control.scrollIntoViewIfNeeded();const box=await control.boundingBox(),cdp=await context.newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await page.waitForTimeout(500);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
  }
  await page.locator('#battle-pause').click();assert.match(await page.locator('#battle-intent').innerText(),/pausa/);
  const paused=await page.locator('#battle-stats').innerText();await page.waitForTimeout(300);assert.equal(await page.locator('#battle-stats').innerText(),paused);
  const layout=await modal.evaluate(e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,scroll:e.scrollWidth,client:e.clientWidth};});
  assert.ok(layout.left>=0&&layout.right<=width+1&&layout.top>=0&&layout.bottom<=height+1&&layout.scroll<=layout.client+1,JSON.stringify(layout));
  await page.screenshot({path:out+'/battle-'+width+'x'+height+'.png'});
  await page.locator('#battle-finish').click();assert.match(await page.locator('#battle-intent').innerText(),/interrumpido/);
  assert.equal(await page.locator('#battle-boss').getAttribute('value'),'2800');
  await page.keyboard.press('Escape');await modal.waitFor({state:'hidden',timeout:3000});assert.deepEqual(await storage(),before);
  await page.locator('.atlas-battle-lab').click();assert.equal(await page.locator('#battle-boss').getAttribute('value'),'2800');
  await page.getByRole('button',{name:'Cerrar laboratorio'}).click();assert.equal(await modal.isVisible(),false);
  assert.deepEqual(errors,[]);await context.close();
 }
 // Browser-side simulation of a complete battle with input-only pilot, using
 // the same renderer as the live UI. The UI controls above are separate tests.
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto('http://127.0.0.1:'+server.address().port+'/gallery.html');
 const proof=await page.evaluate(async()=>{
  const {createBattleLab,advanceBattleLab,battleSnapshot}=await import('/systems/quimera-observatory-battle.js');
  const {paintBattleLab}=await import('/systems/quimera-observatory-battle-view.js');
  const run=createBattleLab({difficulty:'apprentice',reduceMotion:true}),can=document.createElement('canvas');can.width=1000;can.height=480;document.body.replaceChildren(can);
  const c=can.getContext('2d'),frames=[];let lastPhase=0;
  while(!run.outcome){
   const {player:p,boss:e}=run.game,b=e._fusion,dx=e.x+e.w/2-(p.x+p.w/2),dir=Math.abs(dx)<230?0:Math.sign(dx),t=b.special?.t;
   let jump=b.mode==='warn'&&b.clock===12||run.ticks%60===5;
   if(b.special?.id==='erupcion')jump=t===124;if(b.special?.id==='rota')jump=t===182||t===272||t===362;
   advanceBattleLab(run,{left:dir<0,right:dir>0,jump,attack:true});
   if(e.phase!==lastPhase){lastPhase=e.phase;paintBattleLab(c,run,can.width,can.height);frames.push({phase:e.phase,png:can.toDataURL().split(',')[1]});}
  }
  paintBattleLab(c,run,can.width,can.height);
  return {snapshot:battleSnapshot(run),frames,final:can.toDataURL().split(',')[1]};
 });
 assert.equal(proof.snapshot.outcome,'victory');assert.deepEqual(proof.frames.map(f=>f.phase),[1,2,3,4]);
 for(const f of proof.frames)await fs.writeFile(out+'/phase-'+f.phase+'.png',Buffer.from(f.png,'base64'));
 await fs.writeFile(out+'/victory.png',Buffer.from(proof.final,'base64'));await fs.writeFile(out+'/battle-proof.json',JSON.stringify(proof.snapshot,null,2));await page.close();
 console.log('PASS battle lab: keyboard/touch controls, pause, narrow layout, isolated storage, input-only browser victory through four phases');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
