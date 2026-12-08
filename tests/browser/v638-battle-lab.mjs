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
  await page.locator('#battle-projections summary').click();
  assert.equal(await page.locator('#battle-hero option').count(),12);
  await page.locator('#battle-hero').selectOption('stitcho');
  assert.equal(await page.locator('#battle-form option').count(),5);
  await page.locator('#battle-form').selectOption('4');
  assert.equal(await page.locator('#battle-boss').getAttribute('value'),'2800');
  await page.locator('#battle-projections summary').click();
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
  assert.ok(Math.abs(layout.left-(width-layout.right))<4,'dialog must be horizontally centered '+JSON.stringify(layout));
  await page.screenshot({path:out+'/battle-'+width+'x'+height+'.png'});
  await page.locator('#battle-finish').click();assert.match(await page.locator('#battle-intent').innerText(),/interrumpido/);
  assert.equal(await page.locator('#battle-boss').getAttribute('value'),'2800');
  if(width===1440){
   // Earn a real defeat without modifying game HP or simulation state. Then
   // use the actual temporal UI to fork the frame just before an impact.
   await page.locator('#battle-difficulty').selectOption('eclipse');
   await page.locator('#battle-start').click();
   await page.waitForFunction(()=>document.querySelector('#battle-result').textContent.includes('avatar derrotado')&&!document.querySelector('#battle-debrief').hidden,null,{timeout:150000});
   const originalResult=await page.locator('#battle-result').innerText(),originalHealth=await page.locator('#battle-player-value').innerText();
   const lesson=page.locator('#battle-lessons button[data-scenario]').first();await lesson.waitFor({state:'visible'});
   const id=await lesson.getAttribute('data-scenario'),seed=await lesson.getAttribute('data-seed');
   await lesson.click();const drill=page.locator('#atlas-observatory-dialog');
   assert.equal(await drill.isVisible(),true);assert.equal(await modal.isVisible(),true);
   assert.equal(await page.locator('#observatory-scenario').inputValue(),id);assert.equal(await page.locator('#observatory-variant').inputValue(),seed);
   assert.match(await page.locator('.observatory-lesson').innerText(),/Práctica recomendada/);
   await page.locator('#observatory-start').click();
   await page.waitForFunction(()=>document.querySelector('#observatory-progress').textContent.startsWith('1 de 29'),null,{timeout:15000});
   await page.screenshot({path:out+'/recommended-drill.png'});
   await page.keyboard.press('Escape');await drill.waitFor({state:'hidden',timeout:3000});
   assert.equal(await modal.isVisible(),true);assert.equal(await page.locator('#battle-result').innerText(),originalResult);assert.equal(await page.locator('#battle-player-value').innerText(),originalHealth);
   await page.locator('#battle-review summary').click();
   // The final impact may be lethal. First inspect it, then select the
   // first impact for the live branch so a subsequent abort is meaningful.
   await page.locator('#battle-prev-impact').click();
   await page.waitForFunction(()=>!document.querySelector('#battle-fork').disabled);
   assert.match(await page.locator('#battle-seek-label').innerText(),/Fase 1.*vida/);
   await page.locator('#battle-seek').focus();await page.keyboard.press('Home');
   await page.waitForFunction(()=>document.querySelector('#battle-seek-label').textContent.startsWith('0.00 s'));
   await page.locator('#battle-next-impact').click();
   await page.waitForFunction(()=>!document.querySelector('#battle-fork').disabled);
   assert.match(await page.locator('#battle-seek-label').innerText(),/Fase 1.*140 vida/);
   await page.screenshot({path:out+'/temporal-review.png'});
   await page.locator('#battle-fork').click();
   assert.match(await page.locator('#battle-origin').innerText(),/Ensayo alternativo desde/);
   await page.keyboard.down('ArrowLeft');await page.keyboard.down('j');await page.waitForTimeout(300);await page.keyboard.up('j');await page.keyboard.up('ArrowLeft');
   assert.equal(await modal.getAttribute('data-practice-active'),'true','first-impact fork is still a live attempt');
   await page.locator('#battle-finish').click();assert.equal(await page.locator('#battle-replay').isDisabled(),false,'original attempt remains available');
  }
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
 const projections=await page.evaluate(async()=>{
  const {BATTLE_PROJECTIONS,paintBattleProjection}=await import('/systems/quimera-observatory-battle-view.js');
  const tile=document.createElement('canvas');tile.width=150;tile.height=142;const c=tile.getContext('2d');
  const sheet=document.createElement('canvas');sheet.width=150*5;sheet.height=142*12;const s=sheet.getContext('2d');
  const results=[];
  for(const [i,p] of BATTLE_PROJECTIONS.entries()){
   c.clearRect(0,0,150,142);const ok=paintBattleProjection(c,p,75,117,1,'idle',0,true,1.1);
   const pixels=c.getImageData(0,0,150,142).data;let count=0;for(let k=3;k<pixels.length;k+=4)if(pixels[k]>32)count++;
   results.push({id:p.hero+':'+p.form,ok,count,signature:tile.toDataURL()});
   const x=(i%5)*150,y=Math.floor(i/5)*142;s.fillStyle='#162b43';s.fillRect(x,y,150,142);s.drawImage(tile,x,y);
   s.fillStyle='#f6dfb0';s.font='12px sans-serif';s.fillText(p.hero+' · '+p.form,x+8,y+18);
  }
  return {count:results.length,unique:new Set(results.map(r=>r.signature)).size,minimum:Math.min(...results.map(r=>r.count)),all:results.every(r=>r.ok),png:sheet.toDataURL().split(',')[1]};
 });
 assert.equal(projections.count,60);assert.equal(projections.unique,60);assert.ok(projections.minimum>100);assert.ok(projections.all);
 await fs.writeFile(out+'/family-projections.png',Buffer.from(projections.png,'base64'));
 await fs.writeFile(out+'/victory.png',Buffer.from(proof.final,'base64'));await fs.writeFile(out+'/battle-proof.json',JSON.stringify(proof.snapshot,null,2));await page.close();
 console.log('PASS battle lab: keyboard/touch controls, pause, narrow layout, isolated storage, input-only browser victory through four phases');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
