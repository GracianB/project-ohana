// The input is the actual save just earned by v801, not fabricated receipts.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {chromium} from 'playwright';import {startServer} from './server.mjs';
import {buildNacarRoom,nacarMemoryPlacements} from '../../systems/nacar-room.js';
import {createOceanNavigator} from './ocean-memory-navigation.mjs';
const room=buildNacarRoom(),items=nacarMemoryPlacements(room),nav=createOceanNavigator(room);
const out='test-results/nacar-album',server=await startServer(0);let browser,page;
await fs.mkdir(out,{recursive:true});
try{
 const earned=JSON.parse(await fs.readFile('test-results/v801/earned-ocean-storage.json','utf8')),origin='http://127.0.0.1:'+server.address().port;
 for(const o of earned.origins)o.origin=origin;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||chromium.executablePath()});
 const ctx=await browser.newContext({storageState:earned,viewport:{width:1440,height:900},reducedMotion:'reduce'});page=await ctx.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const state=()=>page.evaluate(()=>window.__OHANA_E2E.state());
 const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ohana-w1-collect-v1')||'{}').rooms);
 const step=n=>page.evaluate(n=>window.__OHANA_E2E.step(n),n);
 async function film(){
  for(let i=0;i<20&&(await state()).world1Cine;i++)await step(300);
  await page.locator('#game').focus();
 }
 async function keys(names,n){
  for(const k of names)await page.keyboard.down(k);
  try{return await step(n);}finally{for(const k of names)await page.keyboard.up(k);}
 }
 await page.goto(origin+'/?e2e=1');await page.waitForFunction(()=>window.__OHANA_E2E);
 await page.evaluate(()=>window.__OHANA_E2E.manualClock());await page.locator('.atlas-resume').click();await film();
 const initial=await read(),initialState=await state();
 assert.equal(initialState.hero,'nacar');assert.equal(initialState.world1.sealed,true);assert.equal(initialState.evo,4);
 const original=structuredClone(initial);delete original.nacar;
 const point=s=>({x:s.player.x+s.player.w/2,y:s.player.y+s.player.h/2});
 let target=null,waypoint=null,attempts=0,steps=0,prev=(await read()).nacar.found.length,trail=[];
 const report={initial:prev,earned:[],steps:0};
 for(let i=0;i<18000;i++){
  const found=(await read()).nacar.found,s=await state(),p=point(s);
  assert.equal(s.roomId,'w1-nacar');assert.ok(s.hp>0,'native collection death');assert.equal(s.runtimeFaults,0);
  if(found.length===100)break;
  if(found.length>prev){report.earned.push(...found.filter(id=>!initial.nacar.found.includes(id)&&!report.earned.includes(id)));prev=found.length;if(prev%10===0)console.log('NACAR SHELLS',prev);}
  if(!target||found.includes(target.id)){
   target=items.filter(m=>!found.includes(m.id)).sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y))[0];
   trail=nav.path(p,target)||[];assert.ok(trail.length,'route to shell '+target.id);waypoint=trail.shift();attempts=0;
  }
  if(Math.hypot(waypoint.x-p.x,waypoint.y-p.y)<22&&trail.length){waypoint=trail.shift();attempts=0;}
  if(++attempts>160){
   throw Error('swim waypoint stalled '+JSON.stringify({target,waypoint,player:s.player,found:found.length}));
  }
  const dx=waypoint.x-p.x,dy=waypoint.y-p.y,held=[];
  if(Math.abs(dx)>12)held.push(dx>0?'d':'a');if(Math.abs(dy)>12)held.push(dy>0?'s':' ');
  const n=Math.hypot(dx,dy)<65?2:Math.min(10,Math.max(3,Math.floor(Math.hypot(dx,dy)/12)));
  await keys(held,n);steps+=n;
 }
 const complete=await read();assert.deepEqual(complete.nacar.found,Array.from({length:100},(_,i)=>i));assert.equal(complete.nacar.relic,true);
 const other=structuredClone(complete);delete other.nacar;assert.deepEqual(other,original,'no mutation to other albums');
 assert.equal((await state()).world1.sealed,true);
 // The last physical pickup starts the normal reward; verify actual art/HUD.
 assert.equal(await page.evaluate(()=>document.body.classList.contains('relic-cinema')),true);
 await step(120);await page.screenshot({path:out+'/earned-celebration.png'});
 await page.keyboard.press('Escape');await step(2);
 assert.equal(await page.evaluate(()=>document.body.classList.contains('relic-cinema')),false);
 await page.keyboard.press('b');await step(2);assert.match(await page.locator('#world1-album .album-count').innerText(),/100\/100/);
 await page.locator('[data-memory-replay]').click();await step(120);
 assert.equal(await page.evaluate(()=>document.body.classList.contains('relic-cinema')),true);
 await page.setViewportSize({width:390,height:844});await step(2);await page.screenshot({path:out+'/replay-mobile.png'});
 await page.locator('#game').click();await step(2);assert.equal(await page.evaluate(()=>document.body.classList.contains('relic-cinema')),false);
 await page.reload();await page.waitForFunction(()=>window.__OHANA_E2E);assert.deepEqual(await read(),complete);
 assert.deepEqual(errors,[]);await fs.writeFile(out+'/proof.json',JSON.stringify({...report,steps,total:100,reload:true,otherAlbumsUnchanged:true,errors},null,2));
 console.log('PASS 100 physically earned ocean shells, real celebration, replay, mobile dismissal and unchanged reload');
}catch(error){if(page){await page.screenshot({path:out+'/failure.png'}).catch(()=>{});await fs.writeFile(out+'/failure.json',JSON.stringify({error:String(error),state:await page.evaluate(()=>window.__OHANA_E2E.state()).catch(()=>null)},null,2));}throw error;}
finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
