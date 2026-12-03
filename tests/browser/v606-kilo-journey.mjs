// Physical acceptance pilot for the authored Claro. No teleports, injected
// health, XP/forms, enemy replacement, seal writes or objective grants.
// OHANA_KILO_SMOKE=1 stops after the first genuinely played instrument.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
import {advanceTerrainControls} from './authored-terrain-controls.mjs';
import {advanceKiloEncounterControls} from './kilo-encounter-controls-v606.mjs';
const server=await startServer(0),mobile=process.env.OHANA_KILO_A1_MOBILE==='1';
const smoke=mobile&&process.env.OHANA_KILO_A1_FULL_MOBILE!=='1'||process.env.OHANA_KILO_SMOKE==='1';
const difficulty=process.env.OHANA_KILO_A1_DIFFICULTY||'normal';
const targetInstruments=smoke?1:4,art=mobile?'test-results/v606-mobile':difficulty==='hard'?'test-results/v606-hard':'test-results/v606';
let browser;
try{
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'}),errors=[];
 const origin=`http://127.0.0.1:${server.address().port}/`,root=new URL('../../',import.meta.url);
 await page.route(origin+'**',async route=>{
  const path=new URL(route.request().url()).pathname;
  await route.fulfill({path:fileURLToPath(new URL(path==='/'?'index.html':'.'+path,root))});
 });
 page.on('pageerror',e=>errors.push(e.message));await fs.mkdir(art,{recursive:true});
 await page.clock.install({time:new Date('2026-10-27T12:00:00Z')});await page.clock.pauseAt(new Date('2026-10-27T12:00:01Z'));
 await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`,{waitUntil:'load'});
 await page.waitForFunction(()=>window.__OHANA_E2E);await page.keyboard.press('Escape');
 await page.locator('[data-atlas-dialog="settings"]').click();await page.locator(`#difficulty [data-diff="${difficulty}"]`).click();await page.locator('#atlas-settings-dialog .atlas-dialog-close').click();
 const stations=await page.evaluate(async()=>{
  window.__OHANA_E2E.startWorld1('kilo');
  return (await import('/systems/world1-rooms.js')).WORLD1_ROOMS['w1-kilo'].seal.stations;
 });
 const state=()=>page.evaluate(()=>window.__OHANA_E2E.state());
 const step=async n=>{await advanceTerrainControls(page,n);await page.clock.runFor(16);return state();};
 const press=k=>page.keyboard.press(k),hold=k=>page.keyboard.down(k),release=k=>page.keyboard.up(k);
 const filmed=new Set();
 async function films(){
  for(let n=0;n<24;n++){
   if(await page.locator('#evo-stage.show .evo-skip').count()){await page.locator('#evo-stage .evo-skip').click();await page.clock.runFor(400);continue;}
   const s=await state();
   if(!s.world1Cine){if(s.pendingWorld1Cine){await step(10);continue;}break;}
   const id=s.world1Cine;
   if(s.roomId==='w1-kilo'&&['roomEnter','awaken'].includes(id)&&!filmed.has(id)){
    filmed.add(id);
    await page.screenshot({path:`${art}/kilo-a1-cinematica-${id}.png`});
   }
   await press('Enter');await step(100);
  }
  await page.locator('#game').focus();
 }
 let s=await step(20);await films();s=await state();assert.equal(s.roomId,'w1-kilo');assert.equal(s.evo,0);
 assert.ok(filmed.has('roomEnter'),'the prologue must hand off into the Claro welcome');
 assert.equal(stations.length,4);assert.ok(stations[3].x-stations[0].x>5500,'growth is spread through the real route');
 const milestones=[],forms=new Set([0]),guardianPhases=new Set(),guardianPatterns=new Set(),journal=[];
 let deaths=0,minimumHp=s.hp,minimumHealthRatio=s.hp/s.maxHealth,guardianAttacks=0,iterations=0,previousDone=0;
 const bossCaptures=new Set();
 const capture=async name=>{await page.clock.runFor(34);await page.screenshot({path:`${art}/${name}.png`});};
 await capture('kilo-v606-opening-route');
 for(let i=0;i<36&&Math.abs(s.player.x+s.player.w/2-354)>32;i++){
  const key=s.player.x+s.player.w/2<354?'d':'a';
  await hold(key);s=await step(6);await release(key);
 }
 assert.ok(Math.abs(s.player.x+s.player.w/2-354)<=36,'walk to the first garden memory');
 const beforeMemory={xp:s.xp,notes:s.world1.done,evo:s.evo};
 if(mobile)await page.locator('#touch [data-k="e"]').tap();
 else await press('e');
 s=await step(2);
 assert.deepEqual({xp:s.xp,notes:s.world1.done,evo:s.evo},beforeMemory);
 assert.match(await page.locator('.game-notification').allTextContents().then(items=>items.join(' ')),/Piedra de la bienvenida/);
 assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ohana'))?.secrets?.['w1-kilo']?.includes('w1-kilo-a1-stone')),true);
 await capture('kilo-a1-recuerdo-del-arroyo');
 for(let i=0;i<(smoke?1400:6000);i++){
  iterations=i;
  if(s.hp<=0){
   journal.push({event:'death',i,x:s.player.x,done:s.world1.done,evo:s.evo});
   assert.ok(++deaths<=12,'natural retry budget exhausted; inspect the recorded route');
   await page.evaluate(()=>window.__OHANA_E2E.respawn());s=await step(120);await films();s=await state();
  }
  if(s.world1Cine||await page.locator('#evo-stage.show').count()){await films();s=await state();}
  assert.equal(s.runtimeFaults,0,s.lastRuntimeFault);forms.add(s.evo);minimumHp=Math.min(minimumHp,s.hp);minimumHealthRatio=Math.min(minimumHealthRatio,s.hp/s.maxHealth);
  const cast=await page.evaluate(()=>window.__OHANA_E2E.roomCast()),boss=cast.find(e=>e.guardian&&e.hp>0),b=boss?.guardian,p=s.player;
  if(b){guardianPhases.add(b.phase);guardianAttacks=Math.max(guardianAttacks,b.attacksExecuted||0);if(b.phase==='strike')guardianPatterns.add(b.pattern);}
  const bossCapture=b?.phase==='warn'&&b.pattern===1?'charge-warning':b?.phase==='rest'?'rest':null;
  const expectedCue=bossCapture==='rest'?/APERTURA/:/AVISO/;
  const card=bossCapture&&!bossCaptures.has(bossCapture)?await page.locator('#world1-guardian-a11y').textContent():'';
  if(bossCapture&&expectedCue.test(card)){
   bossCaptures.add(bossCapture);
   // Capture the observed game without advancing time or preparing the boss.
   await page.screenshot({path:`${art}/kilo-v606-guardian-${bossCapture}.png`});
   assert.match(card,/Tambor del Claro/);
   const notice=await page.locator('#notification-container').evaluate(el=>({
    actual:parseFloat(getComputedStyle(el).top),expected:parseFloat(document.body.style.getPropertyValue('--guardian-notice-top'))
   }));
   assert.equal(notice.actual,notice.expected,'active notifications must clear the guardian HUD');
  }
  const near=cast.filter(e=>!e.miniBoss&&e.hp>0&&Math.hypot(e.x+e.w/2-(p.x+p.w/2),e.y+e.h/2-(p.y+p.h/2))<365).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  s=await advanceKiloEncounterControls(page,s,step,i);
  if(s.world1.done>previousDone){
   previousDone=s.world1.done;milestones.push({instrument:s.world1.done,x:Math.round(s.player.x),xp:s.xp,evo:s.evo,hp:s.hp,frame:s.platformDrop?.t,iteration:i});
   console.log('KILO V606 INSTRUMENT',JSON.stringify(milestones.at(-1)));await films();s=await state();forms.add(s.evo);
   const nearby=await page.evaluate(()=>{const e=window.__OHANA_E2E,s=e.state(),p=s.player;return e.roomCast().some(f=>f.hp>0&&Math.hypot(f.x+f.w/2-p.x-p.w/2,f.y+f.h/2-p.y-p.h/2)<500);});
   if(!nearby)s=await step(120); // Let earned text settle only in a genuinely clear area.
   await capture(`kilo-v606-instrument-${previousDone}`);
  }
  if(i%100===0){console.log('KILO V606 ROUTE',JSON.stringify({i,x:Math.round(s.player.x),y:Math.round(s.player.y),hp:s.hp,evo:s.evo,done:s.world1.done,xp:s.xp,nearest:near?.persona,foeHp:near?.hp,phase:b?.phase,bossHp:boss?.hp}));await capture('kilo-v606-current');await fs.writeFile(`${art}/kilo-v606-current.json`,JSON.stringify({s,cast,milestones,deaths},null,2));}
  assert.ok(s.evo<=s.world1.done,'XP alone must not bypass the current instrument');
  if(smoke&&s.world1.done>=targetInstruments)break;
  if(!smoke&&s.world1.sealed)break;
 }
 const finalCast=await page.evaluate(()=>window.__OHANA_E2E.roomCast());
 const result={mode:smoke?'first-instrument-smoke':'full-physical-chapter',difficulty,deaths,minimumHp,minimumHealthRatio,iterations,forms:[...forms],milestones,guardianPhases:[...guardianPhases],guardianPatterns:[...guardianPatterns],guardianAttacks,journal,final:{done:s.world1.done,evo:s.evo,hp:s.hp,x:s.player.x,sealed:s.world1.sealed,bossAlive:finalCast.some(e=>e.guardian&&e.hp>0)},errors};
 await fs.writeFile(`${art}/kilo-v606-${smoke?'smoke':'journey'}.json`,JSON.stringify(result,null,2));await capture(smoke?'kilo-v606-smoke-complete':'kilo-v606-journey-complete');
 assert.ok(s.world1.done>=targetInstruments,'physical pilot must earn its instrument targets');assert.deepEqual(errors,[]);
 if(!smoke){assert.equal(s.world1.sealed,true);assert.equal(s.evo,4);assert.deepEqual([...forms],[0,1,2,3,4]);assert.ok(guardianAttacks>=5);assert.ok([0,1,2].every(pattern=>guardianPatterns.has(pattern)));assert.equal(result.final.bossAlive,false);assert.ok(bossCaptures.has('charge-warning'));assert.ok(bossCaptures.has('rest'));await page.context().storageState({path:`${art}/earned-kilo-v606-storage.json`});}
 if(!smoke){
  await films();s=await state();
  assert.ok(filmed.has('awaken'),'the earned seal must play the Claro farewell');
  for(let n=0;n<100&&s.roomId==='w1-kilo';n++){await hold('d');s=await step(18);}
  await release('d');
  assert.equal(s.roomId,'w1-stitcho','earning the seal opens the real east exit');
  result.eastRoom=s.roomId;
  await fs.writeFile(`${art}/kilo-v606-journey.json`,JSON.stringify(result,null,2));
  const formSheet=await page.evaluate(async()=>{
   const {drawFamilyActor}=await import('/systems/family-actor.js');
   const {findRoster}=await import('/characters/roster.js');
   const img=document.createElement('canvas');
   img.width=1100;img.height=260;
   const c=img.getContext('2d'),forms=findRoster('kilo').forms;
   for(const [i,form] of forms.entries()){
    const x=i*220;
    c.fillStyle=['#48685c','#346e78','#3f7255','#39607a','#75516b'][i];
    c.fillRect(x,0,220,260);
    if(!drawFamilyActor(c,'kilo',x+110,205,1.45+i*.08,79,{form:i},true))throw Error('Missing Kilo form '+i);
    c.fillStyle='#fff3d4';c.font='700 18px sans-serif';c.textAlign='center';c.fillText(form.name,x+110,234);
   }
   return img.toDataURL().split(',')[1];
  });
  await fs.writeFile(`${art}/kilo-a1-cinco-formas.png`,Buffer.from(formSheet,'base64'));
 }
 console.log('PASS Kilo V606 '+result.mode+': physical controls only, '+milestones.length+' instruments, '+deaths+' natural deaths; this does not certify human difficulty balance');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
