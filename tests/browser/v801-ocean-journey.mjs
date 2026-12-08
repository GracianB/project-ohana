// Earns the marine objectives with native keys and production swimming physics.
import assert from'node:assert/strict';import fs from'node:fs/promises';import{chromium}from'playwright';import{startServer}from'./server.mjs';
const server=await startServer(0),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||chromium.executablePath()}),out='test-results/v801';
try{await fs.mkdir(out,{recursive:true});const p=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`);await p.waitForFunction(()=>window.__OHANA_E2E);await p.evaluate(()=>{const e=window.__OHANA_E2E;e.manualClock();e.startWorld1('nacar');});
 const state=()=>p.evaluate(()=>window.__OHANA_E2E.state());
 const faultLog=[];p.on('console',m=>{if(m.text().includes('[OHANA runtime fault]')){const message=m.text();if(faultLog.length<16&&!faultLog.includes(message))faultLog.push(message);}});
 const step=async n=>{const s=await p.evaluate(n=>window.__OHANA_E2E.step(n),n);if(s.runtimeFaults){const report={state:s,console:faultLog,errors};await fs.writeFile(out+'/runtime-fault.json',JSON.stringify(report,null,2));await p.screenshot({path:out+'/runtime-fault.png'});throw Error('Native ocean runtime fault: '+s.lastRuntimeFault);}return s;};
 const key=async(k,n=1)=>{await p.keyboard.down(k);try{return await step(n);}finally{await p.keyboard.up(k);}};
 async function film(){for(let i=0;i<20;i++){if(await p.locator('#evo-stage.show .evo-skip').count()){await p.locator('#evo-stage .evo-skip').click();await p.waitForTimeout(150);continue;}if(!(await state()).world1Cine)break;await step(300);}await p.locator('#game').focus();}
 async function swim(x,y){for(let i=0;i<550;i++){await film();const s=await state(),a=s.player;assert.ok(s.hp>0,'native swimming death');const dx=x-a.x-a.w/2,dy=y-a.y-a.h/2;if(Math.abs(dx)<25&&Math.abs(dy)<25){await key(dx>0?'a':'d',1);return;}const ks=[];if(Math.abs(dx)>12)ks.push(dx>0?'d':'a');if(Math.abs(dy)>12)ks.push(dy>0?'s':' ');for(const k of ks)await p.keyboard.down(k);await step(Math.abs(dx)<80&&Math.abs(dy)<80?2:8);for(const k of ks)await p.keyboard.up(k);if(i%12===0){await key('j');await key('k');await key('l');}}throw Error('swim stalled '+JSON.stringify({target:[x,y],state:await state()}));}
 await film();assert.equal((await state()).roomId,'w1-nacar');await p.screenshot({path:out+'/ocean-entry.png'});
 const stations=await p.evaluate(async()=>(await import('/systems/world1-rooms.js')).WORLD1_ROOMS['w1-nacar'].seal.stations);
 for(const s of stations){await swim((await state()).player.x,300);await swim(s.x,300);await swim(s.x,s.y);for(let i=0;i<80;i++){await key('e');await step(3);if((await state()).world1.done>s.id)break;await swim(s.x,s.y);}assert.equal((await state()).world1.done,s.id+1);await film();console.log('PEARL',s.id+1,(await state()).evo);await p.screenshot({path:out+'/ocean-pearl-'+s.id+'.png'});}
 await swim(8650,300);await swim(9100,1100);const patterns=new Set();let defeated=false;
 for(let i=0;i<550;i++){await film();const s=await state();assert.ok(s.hp>0,'native guardian fight death');const boss=(await p.evaluate(()=>window.__OHANA_E2E.roomCast())).find(e=>e.nacarBoss);if(!boss||boss.hp<=0){defeated=true;break;}patterns.add(boss.nacarBoss.attack);if(i%20===0)console.log('ANEMONE',JSON.stringify({hp:boss.hp,playerHP:s.hp,phase:boss.nacarBoss.phase,clock:boss.nacarBoss.clock,active:boss.nacarBoss.active,budget:boss.damageWindowRemaining,invuln:boss.invuln,damageTakenScale:boss.damageTakenScale,player:s.player,paused:s.paused,film:s.world1Cine,faults:s.runtimeFaults,lastFault:s.lastRuntimeFault}));
  const dx=boss.x+boss.w/2-s.player.x-s.player.w/2,dy=boss.y+boss.h*.45-s.player.y-s.player.h/2;
  // Stay within authored combat range in both axes rather than swimming upward indefinitely.
  const keys=[];if(Math.abs(dx)>110)keys.push(dx>0?'d':'a');if(Math.abs(dy)>65)keys.push(dy>0?'s':' ');
  // Shorter corrections near the stationary core avoid overshooting it and
  // casting away from it. Face the actual target before the directional J.
  for(const k of keys)await p.keyboard.down(k);try{await step(Math.abs(dx)<250?4:12);}finally{for(const k of keys)await p.keyboard.up(k);}
  const now=await state(),cx=boss.x+boss.w/2-now.player.x-now.player.w/2,cy=boss.y+boss.h*.45-now.player.y-now.player.h/2;
  if(Math.abs(cx)<340&&Math.abs(cy)<220){
   await key(cx>=0?'d':'a',1);
   await key('j');await key('l');await key('k');if(boss.nacarBoss.phase==='rest'){await key('i');await key('h');}
  }
  const proof=await state();assert.equal(proof.runtimeFaults,0,'marine combat runtime fault: '+proof.lastRuntimeFault);}
 // Projectile impacts can set HP to zero after updateEnemies and its
 // defeat ledger. Hitstop can then delay the next real simulation tick.
 // Do not call a defeat hook or synthesize the seal: advance ordinary time.
 if(defeated){
  for(let i=0;i<30&&!(await state()).world1.sealed;i++){await step(12);await film();}
  console.log('ANEMONE SETTLEMENT',JSON.stringify({sealed:(await state()).world1.sealed,remaining:(await p.evaluate(()=>window.__OHANA_E2E.roomCast())).filter(e=>e.nacarBoss).map(e=>e.hp)}));
 }
 // Preserve the actual failure frame and full encounter state before the hard
 // assertion; this makes future native-route regressions diagnosable.
 if(!(await state()).world1.sealed){await fs.writeFile(out+'/guardian-stalled.json',JSON.stringify({state:await state(),boss:(await p.evaluate(()=>window.__OHANA_E2E.roomCast())).find(e=>e.nacarBoss),patterns:[...patterns]},null,2));await p.screenshot({path:out+'/guardian-stalled.png'});}
 await film();assert.equal((await state()).world1.sealed,true,'native guardian defeat required: '+JSON.stringify({state:await state(),boss:(await p.evaluate(()=>window.__OHANA_E2E.roomCast())).find(e=>e.nacarBoss)}));assert.deepEqual(errors,[]);assert.ok(defeated,'native combat must observe a zero-HP or removed guardian');assert.equal((await p.evaluate(()=>window.__OHANA_E2E.roomCast())).some(e=>e.nacarBoss),false,'guardian must be removed by ordinary enemy death processing');if(process.env.OHANA_TEST_DAWN==='1'){
 const route=await p.evaluate(async()=>(await import('/systems/nacar-room.js')).buildNacarRoom().swimRoutes.find(r=>r.id==='dawn'));
 await swim(route.x,route.y);await key('e');
 for(const point of route.rings)await swim(...point);
 assert.ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('ohana')).nacarTimes?.dawn>0));
 console.log('PASS post-victory course and saved record');
 }await p.context().storageState({path:out+'/earned-ocean-storage.json'});await p.screenshot({path:out+'/ocean-victory.png'});await p.reload();await p.waitForFunction(()=>window.__OHANA_E2E);await p.evaluate(()=>window.__OHANA_E2E.manualClock());await p.locator('.atlas-resume').click();await film();assert.equal((await state()).world1.sealed,true);assert.equal((await state()).hero,'nacar');if(process.env.OHANA_TEST_DAWN==='1')assert.ok(await p.evaluate(()=>JSON.parse(localStorage.getItem('ohana')).nacarTimes?.dawn>0));await fs.writeFile(out+'/ocean-journey.json',JSON.stringify({state:await state(),patterns:[...patterns],errors},null,2));console.log('PASS native five pearls, marine guardian and saved completion');
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
