import {advanceExpeditionControls} from './expedition-controls-v2.mjs';
import {advanceTerrainControls} from './authored-terrain-controls.mjs';
// Direct chapter entry is the access fixture. All forms, objectives and boss
// wins in these pilots use physical input, with no position/HP/XP/win setters.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {chromium} from 'playwright';import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
try{
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 await fs.mkdir('test-results/v510',{recursive:true});
 for(const hero of (process.env.OHANA_PILOT_HERO?[process.env.OHANA_PILOT_HERO]:['frita','yomi','ia'])){
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`,{waitUntil:'commit',timeout:60000});
 await page.waitForFunction(()=>!!window.__OHANA_E2E,null,{polling:100,timeout:60000});
 await page.clock.install({time:new Date('2026-10-25T12:00:00Z')});await page.clock.pauseAt(new Date('2026-10-25T12:00:01Z'));
 const room=hero==='ia'?'w1-yomi':'w1-'+hero;
 const allStations=await page.evaluate(async ({hero,room})=>{localStorage.clear();const e=window.__OHANA_E2E;e.setSeed(73);e.startWorld1(hero);e.loadRoom(room);return (await import('/systems/world1-rooms.js')).WORLD1_ROOMS[room].seal.stations;},{hero,room});
 const stations=allStations;
 const step=async n=>{await advanceTerrainControls(page,n);await page.clock.runFor(16);return page.evaluate(()=>window.__OHANA_E2E.state());};
 let s=await step(600),deaths=0,resumed=false,attacks=0,mechanicVerified=false,finisherUsed=false;const forms=new Set([s.evo]),patterns=new Set();
 await page.locator('#game').focus();
 for(const foe of await page.evaluate(()=>window.__OHANA_E2E.roomCast()))assert.ok(foe.y+foe.h<=1134.1,'no enemy spawned through the floor');
 for(let i=0;i<2500&&!s.world1.sealed;i++){
  if(s.hp<=0){assert.ok(++deaths<=8,'too many natural deaths in '+hero);await page.evaluate(()=>window.__OHANA_E2E.respawn());s=await step(600);}
  if(await page.locator('#evo-stage.show .evo-skip').count()){await page.locator('#evo-stage .evo-skip').click();await page.clock.runFor(400);await page.locator('#game').focus();}
  forms.add(s.evo);
  const data=await page.evaluate(()=>window.__OHANA_E2E.fryerAstralState()),foes=await page.evaluate(()=>window.__OHANA_E2E.roomCast()),boss=foes.find(e=>e.chapterBoss),b=boss?.chapterBoss;
  mechanicVerified||=hero==='frita'?data.corrections>0:data.extensions>0;
  if(b){attacks=Math.max(attacks,b.attacksExecuted||0);if(b.phase==='warn')patterns.add(b.attack);}
  const act2=await advanceExpeditionControls(page,s,hero==='ia'?'yomi':hero,step);if(act2){s=act2;continue;}
  const p=s.player,stage=s.world1.done,station=stations[stage],near=foes.filter(e=>e.hp>0&&Math.hypot(e.x+e.w/2-p.x-p.w/2,e.y+e.h/2-p.y-p.h/2)<430).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  let target=station?(hero==='frita'&&data.launched===station.id&&!p.grounded?station.prize.x:station.x):(boss?.x||8750)-210;
  if(hero!=='frita'&&station&&data.stations.find(q=>q.id===station.id)?.state!=='live')target=station.x-145;
  if(!station&&b?.phase==='warn'&&(b.attack===0||b.attack===3))target=p.x<boss.x?Math.max(8290,boss.x-380):Math.min(9240,boss.x+380);
  const dx=target-p.x-p.w/2;let jumpHeld=false;
  if(Math.abs(dx)>24)await page.keyboard.down(dx>0?'d':'a');
  if(hero==='frita'&&station&&data.launched===station.id&&!p.grounded)await page.keyboard.press('j');
  if(hero!=='frita'&&station&&Math.abs(p.x+p.w/2-station.x)<220&&data.stations.find(q=>q.id===station.id)?.state==='live')await page.keyboard.press('j');
  if(near&&(!near.chapterBoss||b?.phase==='rest')){
   await page.keyboard.press('h');await page.keyboard.press('j');
   if(s.evo>=1&&i%18===0&&(hero!=='frita'||!station))await page.keyboard.press('k');
   if(s.evo>=2&&i%12===0)await page.keyboard.press('l');
   if(i%10===0)await page.keyboard.press('u');
   if(s.evo>=3&&i%15===0)await page.keyboard.press('i');
   if(s.evo===4&&s.finisherCharge>=100)await page.keyboard.press('p');
  }
  if(b?.phase==='warn'&&!station&&i%3===0){await page.keyboard.down('w');jumpHeld=true;}
  if(p.grounded&&p.y<1000)await page.keyboard.down('s');else await page.keyboard.up('s');
  if(b?.phase==='warn'&&!station)await page.screenshot({path:`test-results/v510/${hero}-boss-warning-${b.attack}.png`});
  s=await step(Math.abs(dx)>24?Math.min(14,Math.max(1,Math.floor(Math.abs(dx)/7))):20);await page.keyboard.up('d');await page.keyboard.up('a');if(jumpHeld){await page.keyboard.up('w');s=await step(1);}
  finisherUsed||=s.lastAbilitySlot===5;
  if(!resumed&&s.world1.done===2){await page.evaluate(()=>{localStorage.setItem('ohana-resume','1');window.__OHANA_E2E.startWorld1('kilo');});s=await step(600);assert.equal(s.hero,hero);assert.equal(s.world1.done,2);resumed=true;await page.locator('#game').focus();}
  if(i%100===0){console.log('PILOT',JSON.stringify({hero,i,x:s.player.x,y:s.player.y,hp:s.hp,xp:s.xp,evo:s.evo,done:s.world1.done,boss:boss?.hp,phase:b?.phase,attacks}));await page.screenshot({path:`test-results/v510/${hero}-debug.png`});}
 }
 assert.equal(s.world1.sealed,true,hero+' must earn its seal');assert.equal(resumed,true);assert.deepEqual([...forms].sort(),[0,1,2,3,4]);assert.ok(attacks>=4);assert.ok(patterns.size>=2,'adaptive boss must execute distinct warnings');assert.ok([...patterns].every(n=>[0,1,2,3].includes(n))); /* V2 counter-patterns; full native cycle is unit-tested. */
 assert.equal(mechanicVerified,true,hero+' specialty must have been used with real input');
 if(hero==='ia')assert.equal(finisherUsed,true,'IA uses its own P during the native chapter run');
 await page.screenshot({path:`test-results/v510/${hero}-complete.png`});
 const mobile=await browser.newContext({storageState:await page.context().storageState(),viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce',serviceWorkers:'block'}),phone=await mobile.newPage();
 phone.on('pageerror',e=>errors.push(e.message));
 await phone.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`,{waitUntil:'commit',timeout:60000});
 await phone.waitForFunction(()=>!!window.__OHANA_E2E,null,{polling:100,timeout:60000});
 await phone.clock.install({time:new Date('2026-10-25T12:00:00Z')});await phone.clock.pauseAt(new Date('2026-10-25T12:00:01Z'));
 await phone.evaluate(hero=>{localStorage.setItem('ohana-resume','1');const e=window.__OHANA_E2E;e.startWorld1(hero);e.step(600);},hero);
 if(hero==='ia'){
  const restored=await phone.evaluate(async()=>{
   const {IA_OBSERVATORY_SEAL}=await import('/systems/final-ritual.js');
   const profile=JSON.parse(localStorage.getItem('ohana')||'null');
   return {fighter:window.__OHANA_E2E.state().hero,takesLastRematch:profile?.secrets?.['w1-yomi']?.includes(IA_OBSERVATORY_SEAL)};
  });
  assert.deepEqual(restored,{fighter:'ia',takesLastRematch:true},'winning the Observatorio as IA records the final rematch fighter through a fresh browser context');
 }
 if(!await phone.locator('.touch-btn[data-k="j"]').isVisible())await phone.locator('#touch-power-toggle').tap();
 await phone.locator('.touch-btn[data-k="j"]').tap();await phone.evaluate(()=>window.__OHANA_E2E.step(1));assert.equal((await phone.evaluate(()=>window.__OHANA_E2E.state())).lastAbilitySlot,0);
 await phone.clock.runFor(32);await phone.screenshot({path:`test-results/v510/${hero}-mobile.png`});
 if(hero==='ia'){
  await phone.evaluate(async()=>{
   const {KEEPSAKE_ORDER,KEEPSAKE_SAVE_KEY}=await import('/systems/keepsakes.js');
   localStorage.setItem('ohana-w1-seals-v1',JSON.stringify(KEEPSAKE_ORDER));
   localStorage.setItem(KEEPSAKE_SAVE_KEY,JSON.stringify(KEEPSAKE_ORDER.slice(0,-1)));
   localStorage.removeItem('ohana-resume');
   const e=window.__OHANA_E2E;
   e.startWorld1('kilo');e.loadRoom('w1-final');e.step(100);
  });
  let last;
  for(let shot=0;shot<20;shot++){
   last=await phone.evaluate(()=>window.__OHANA_E2E.state());
   if(last.gauntlet?.phase==='gathering')break;
   await phone.keyboard.press('Enter');
   await phone.evaluate(()=>window.__OHANA_E2E.step(100));
  }
  assert.equal(last.gauntlet?.found.length,9,'fixture starts immediately before the tenth duel');
  assert.equal(last.gauntlet?.hero,'yomi');
  assert.equal(last.hero,'ia','starting with a different fighter preserves IA as the Observatorio rematch fighter');
  assert.equal(await phone.locator('#final-hero-choice').count(),0);
 }
 await mobile.close();
 for(let n=0;n<12&&s.world1Cine;n++){await page.keyboard.press('Enter');s=await step(120);}
 await page.locator('#game').focus();for(let n=0;n<100&&s.roomId===room;n++){await page.keyboard.down('d');s=await step(20);}await page.keyboard.up('d');
 if(hero==='frita'){assert.equal(s.roomId,'w1-pizza');assert.equal(s.hero,'pizza');assert.equal(s.evo,0);}else{assert.equal(s.roomId,'w1-yomi','isolated Yomi pilot cannot bypass the other nine seals');assert.equal(s.boss,null,'final boss remains inaccessible');assert.equal(s.world1Won,false);assert.deepEqual(s.world1Seals,['yomi']);}assert.deepEqual(errors,[]);
 await fs.writeFile(`test-results/v510/${hero}-pilot.json`,JSON.stringify({deaths,forms:[...forms],resumed,attacks,patterns:[...patterns],mechanicVerified,finisherUsed,mobileJ:true,...(hero==='ia'?{iaRematchSurvivesReload:true}:{}),next:s.roomId,nextEvo:s.evo},null,2));
 console.log('PHYSICAL CHAPTER PASS '+hero);await page.close();
 }
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
