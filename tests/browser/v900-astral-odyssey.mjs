import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {chromium} from 'playwright';import {startServer} from './server.mjs';
const server=await startServer(0),out='test-results/v900-astral';let browser;
try{
 await fs.mkdir(out,{recursive:true});browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');await p.locator('.atlas-welcome .oi-enter').click();
  const storage=()=>p.evaluate(()=>Object.fromEntries(Object.keys(localStorage).sort().map(k=>[k,localStorage.getItem(k)])));
  const before=await storage();
  await p.locator('.atlas-astral').click();
  const modal=p.locator('#atlas-battle-lab-dialog'),map=p.locator('#battle-astral-map'),node=id=>map.locator('[data-mission="'+id+'"]'),progress=()=>map.locator('header progress').evaluate(e=>e.value);
  assert.equal(await modal.isVisible(),true);assert.equal(await map.locator('[data-mission]').count(),10);assert.equal(await progress(),0);
  assert.equal(await node('zenith').isDisabled(),true);assert.equal(await node('aurora-2').isDisabled(),true);assert.equal(await node('tide-1').isDisabled(),false);
  assert.equal(await p.locator('#battle-difficulty').isDisabled(),true);
  await p.screenshot({path:out+'/constellation-'+width+'x'+height+'.png'});
  const layout=await modal.evaluate(e=>{const b=e.getBoundingClientRect();return {left:b.left,right:b.right,top:b.top,bottom:b.bottom,scroll:e.scrollWidth,client:e.clientWidth};});
  assert.ok(layout.left>=0&&layout.right<=width+1&&layout.top>=0&&layout.bottom<=height+1&&layout.scroll<=layout.client+1,JSON.stringify(layout));
  await node('tide-1').click();
  const race=map.locator('[data-race="guide"]'),best=map.locator('[data-race="best"]');
  assert.ok(await best.isDisabled());
  if(width===1440){
   // An authored input-only demonstration renders real battle state without
   // creating a mission attempt or granting its star.
   await map.locator('[data-astral-guide]').click();
   await p.waitForFunction(()=>document.querySelector('#battle-intent').textContent.startsWith('Demostración completada'),null,{timeout:30000});
   assert.equal(await progress(),0);assert.equal(await node('tide-2').isDisabled(),true);assert.match(await map.locator('.astral-selection small').innerText(),/0 intentos/);
   await p.screenshot({path:out+'/tactical-demo.png'});
   // Determine only the direction of the nearest actual authored prism from
   // the initial geometry. The actual live inputs and receipt are UI-driven.
   const dir=await p.evaluate(async()=>{
    const {createBattleLab}=await import('/systems/quimera-observatory-battle.js'),{QUIMERA_ANCHORS}=await import('/systems/quimera-arena.js');
    const {player}=createBattleLab({difficulty:'apprentice'}).game,x=player.x+player.w/2;
    const q=[...QUIMERA_ANCHORS].sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x))[0];
    return q.x>=x?'d':'a';
   });
   await p.locator('#battle-start').click();
   await p.keyboard.down(dir);
   try{await p.waitForFunction(()=>document.querySelector('#battle-prism').textContent.startsWith('E ·'),null,{timeout:15000});}
   finally{await p.keyboard.up(dir);}
   // A real short key press is latched until the next simulation tick.
   await p.keyboard.press('e');
   try{await p.waitForFunction(()=>document.querySelector('#battle-intent').textContent.startsWith('Contrato cumplido'),null,{timeout:10000});}
   catch(error){await p.screenshot({path:out+'/prism-input-failure.png'});console.log('PRISM INPUT DIAGNOSTIC',await p.locator('#battle-intent').innerText(),await p.locator('#battle-prism').innerText(),await p.locator('#battle-stats').innerText());throw error;}
   assert.equal(await progress(),1);assert.equal(await node('tide-1').getAttribute('data-complete'),'true');assert.equal(await node('tide-2').isDisabled(),false);
   assert.equal(await node('zenith').isDisabled(),true);
   await p.screenshot({path:out+'/earned-star.png'});
   // Export a genuine live mark, not a demonstration or a passport.
   await map.locator('.astral-echo summary').click();
   const echoDownload=p.waitForEvent('download');await map.locator('[data-echo-export]').click();
   await (await echoDownload).saveAs(out+'/shared-echo.json');
   const echo=JSON.parse(await fs.readFile(out+'/shared-echo.json','utf8'));
   assert.equal(echo.id,'tide-1');assert.equal(echo.kind,'shared-echo');
   assert.ok(echo.masks.length>0);await map.locator('.astral-echo summary').click();
   assert.ok(await best.isEnabled());
   await p.locator('#battle-rematch').click();
   await p.waitForFunction(()=>document.querySelector('#battle-clock').textContent.includes('Marca'));
   await p.locator('#battle-finish').click();
   await race.click();
   await p.waitForFunction(()=>document.querySelector('#battle-clock').textContent.includes('Eco en meta'));
   assert.equal(await progress(),1);
   await p.keyboard.down(dir);
   try{await p.waitForFunction(()=>document.querySelector('#battle-prism').textContent.startsWith('E ·'));}
   finally{await p.keyboard.up(dir);}
   await p.keyboard.press('e');
   await p.locator('#battle-next').waitFor();
   assert.match(await p.locator('#battle-clock').innerText(),/del eco/);
   await p.locator('#battle-next').click();
   assert.equal(await node('tide-2').getAttribute('aria-pressed'),'true');
   await p.locator('#battle-start').click();await p.locator('#battle-finish').click();
   assert.equal(await progress(),1);assert.equal(await node('tide-3').isDisabled(),true);
   await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
   await p.locator('.atlas-astral').click();assert.equal(await progress(),1,'session expedition survives closing the dialog');
   await map.locator('.astral-passport summary').click();const download=p.waitForEvent('download');await map.locator('[data-astral-export]').click();
   const passport=await download;await passport.saveAs(out+'/earned-passport.json');
   const saved=JSON.parse(await fs.readFile(out+'/earned-passport.json','utf8'));assert.deepEqual(saved.missions.map(m=>m.id),['tide-1']);
   await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});await p.reload();
   await p.locator('.atlas-welcome .oi-enter').click();
   await p.waitForFunction(()=>{const b=document.querySelector('.atlas-astral');return b&&!b.disabled&&b.textContent.includes('★1/10');});
   await p.locator('.atlas-astral').click();assert.equal(await progress(),1,'stars persist as a re-verified passport');
   await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
   await p.evaluate(()=>localStorage.removeItem('ohana-astral-passport-v1'));await p.reload();
   await p.locator('.atlas-welcome .oi-enter').click();await p.locator('.atlas-astral').click();assert.equal(await progress(),0);
   // A fresh session receives the challenge but none of its sender's progress.
   await map.locator('.astral-echo summary').click();
   await map.locator('[data-echo-import]').setInputFiles(out+'/shared-echo.json');
   await p.waitForFunction(()=>document.querySelector('[data-echo-status]').textContent.includes('Eco verificado'));
   assert.equal(await progress(),0);assert.equal(await node('tide-1').getAttribute('aria-pressed'),'true');
   assert.equal(await node('tide-2').isDisabled(),true);assert.ok(await best.isDisabled());
   await map.locator('[data-echo-import]').setInputFiles({name:'bad-echo.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({v:1,kind:'shared-echo',engine:'astral-v900-1',id:'tide-1',masks:[64]}))});
   await p.waitForFunction(()=>document.querySelector('[data-echo-status]').textContent.includes('rechazado'));
   const guest=map.locator('[data-race="guest"]'),picker=map.locator('[data-echo-select]');assert.ok(await guest.isEnabled());
   assert.equal(await picker.locator('option').count(),1);
   await map.locator('[data-echo-import]').setInputFiles(out+'/shared-echo.json');
   await p.waitForFunction(()=>document.querySelector('[data-echo-status]').textContent.includes('Eco verificado'));
   assert.equal(await picker.locator('option').count(),1,'duplicate echo must not add another rival');
   assert.match(await map.locator('[data-echo-comparison]').innerText(),/1\/5 ecos/);
   await guest.click();await p.waitForFunction(()=>document.querySelector('#battle-clock').textContent.includes('Invitado'));
   await p.screenshot({path:out+'/ecos-viajeros.png'});await p.locator('#battle-finish').click();
   assert.equal(await progress(),0);await map.locator('[data-echo-remove]').click();assert.ok(await guest.isDisabled());
   await map.locator('.astral-echo summary').click();
   await map.locator('.astral-passport summary').click();
   await map.locator('[data-astral-import]').setInputFiles({name:'invalid.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({v:1,engine:'astral-v900-1',missions:[{id:'zenith',masks:[0]}]}))});
   await p.waitForFunction(()=>document.querySelector('[data-astral-file-status]').textContent.includes('rechazado'));assert.equal(await progress(),0);
   await map.locator('[data-astral-import]').setInputFiles(out+'/earned-passport.json');
   await p.waitForFunction(()=>document.querySelector('[data-astral-file-status]').textContent.includes('verificado'));
   assert.equal(await progress(),1);assert.equal(await node('tide-2').isDisabled(),false);assert.equal(await node('zenith').isDisabled(),true);
   await p.screenshot({path:out+'/restored-passport.png'});
   await node('tide-1').click();assert.ok(await best.isDisabled());
   await node('aurora-1').click();await race.click();
   await p.waitForFunction(()=>document.querySelector('#battle-clock').textContent.includes('Guía'));
   await p.locator('#battle-start').click();
   await p.locator('#battle-duel').waitFor();
   await p.keyboard.down('a');await p.waitForTimeout(500);await p.keyboard.up('a');
   await p.locator('#battle-pause').click();
   await p.screenshot({path:out+'/duelo-ecos.png'});
   await p.locator('#battle-finish').click();assert.equal(await progress(),1);
  }else{
   await p.locator('#battle-start').click();
   await p.locator('#battle-finish').click();
   await race.tap();
   await p.locator('#battle-duel').waitFor();
   const b=p.locator('[data-battle="right"]');await b.scrollIntoViewIfNeeded();const box=await b.boundingBox(),cdp=await ctx.newCDPSession(p);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+box.width/2,y:box.y+box.height/2}]});await p.waitForTimeout(300);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
   await p.locator('#battle-pause').click();assert.match(await p.locator('#battle-intent').innerText(),/pausa/);
   const frozen=await p.locator('#battle-clock').innerText();
   await p.waitForTimeout(100);assert.equal(await p.locator('#battle-clock').innerText(),frozen);
   await p.screenshot({path:out+'/mission-'+width+'x'+height+'.png'});
   await p.locator('#battle-finish').click();assert.equal(await progress(),0);
  }
  await p.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
  const after=await storage(),addedKeys=Object.keys(after).filter(k=>!(k in before));
  assert.deepEqual(addedKeys,width===1440?['ohana-astral-passport-v1']:[]);
  for(const k of Object.keys(before))assert.equal(after[k],before[k],k);
  if(width===1440)assert.deepEqual(JSON.parse(after['ohana-astral-passport-v1']).missions.map(m=>m.id),['tide-1']);
  assert.deepEqual(errors,[]);
  await ctx.close();
 }
 // In a real Chromium JS runtime, reproduce all the mission proofs using the
 // production engine. This is separate from the human-control browser test.
 const p=await browser.newPage();await p.goto('http://127.0.0.1:'+server.address().port+'/gallery.html');
 const proof=await p.evaluate(async()=>{
  const {ASTRAL_MISSIONS,createAstralExpedition,createAstralGuide,astralInput}=await import('/systems/astral-odyssey.js');
  const {advanceBattleLab,battleSnapshot}=await import('/systems/quimera-observatory-battle.js');
  const {paintBattleLab}=await import('/systems/quimera-observatory-battle-view.js');
  const e=createAstralExpedition(),rows=[],canvas=document.createElement('canvas');canvas.width=1000;canvas.height=480;document.body.replaceChildren(canvas);
  for(const m of ASTRAL_MISSIONS){
   const g=createAstralGuide(m.id,{reduceMotion:true});let result;do{result=g.step(600);}while(!result.done);
   if(!result.found)throw Error('No route for '+m.id);
   const run=e.begin(m.id,{reduceMotion:true});let earned;
   for(const mask of result.masks){advanceBattleLab(run,astralInput(mask));earned=e.observe(run)||earned;}
   if(!earned?.new)throw Error('No receipt for '+m.id);
   paintBattleLab(canvas.getContext('2d'),run,canvas.width,canvas.height,{projection:{hero:m.path==='tide'?'nacar':m.path==='ember'?'dragon':'ia',form:4}});
   rows.push({id:m.id,snapshot:battleSnapshot(run),receipt:earned.receipt,png:canvas.toDataURL().split(',')[1]});
  }
  return {summary:e.summary(),rows};
 });
 assert.equal(proof.summary.completed,10);assert.equal(proof.summary.zenith,true);
 for(const row of proof.rows){await fs.writeFile(out+'/'+row.id+'.png',Buffer.from(row.png,'base64'));delete row.png;}
 await fs.writeFile(out+'/expedition-proof.json',JSON.stringify(proof,null,2));await p.close();
 console.log('PASS V900 constellation: native mission receipt, three viewports, demo isolation, session survival, verified persistence and ten input-only contracts');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
