import {advanceExpeditionControls} from './expedition-controls-v2.mjs';
import {advanceTerrainControls} from './authored-terrain-controls.mjs';
import {michiNextPassage,michiZoneAtArrival,michiShouldDescendToArch,MICHI_FAROL_ZONES} from './michi-campaign-route.mjs';
// Direct chapter entry is the access fixture. All forms, objectives and boss
// wins in these pilots use physical input, with no position/HP/XP/win setters.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {chromium} from 'playwright';import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
try{
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 await fs.mkdir('test-results/v507',{recursive:true});
 for(const hero of (process.env.OHANA_PILOT_HERO?[process.env.OHANA_PILOT_HERO]:['cat','cuerno','dragon'])){
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.clock.install({time:new Date('2026-10-25T12:00:00Z')});await page.clock.pauseAt(new Date('2026-10-25T12:00:01Z'));
 await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`);
 const stations=await page.evaluate(async hero=>{localStorage.clear();const e=window.__OHANA_E2E;e.setSeed(73);e.startWorld1(hero);e.loadRoom('w1-'+hero);return (await import('/systems/world1-rooms.js')).WORLD1_ROOMS['w1-'+hero].seal.stations;},hero);
 const step=async n=>{await advanceTerrainControls(page,n);await page.clock.runFor(16);return page.evaluate(()=>window.__OHANA_E2E.state());};
 // V648+ Michi has seven floors and genuine interconnecting arches, not a
 // linear corridor. The other chapter pilots retain their existing input.
 const sanctuary=hero==='cat'?await page.evaluate(async()=>
  (await import('/systems/world1-rooms.js')).WORLD1_ROOMS['w1-cat']):null;
 const catExpedition=hero==='cat'?sanctuary.expedition?.nodes||[]:[];
 let michiZone='court',lastMichiSample=null,unchangedMichiSamples=0;
 let s=await step(600),deaths=0,resumed=false,attacks=0,thermal=false;const forms=new Set([s.evo]),patterns=new Set();
 await page.locator('#game').focus();
 for(let i=0;i<2500&&!s.world1.sealed;i++){
  if(s.hp<=0){
   const failedAttempt=++deaths;
   const context={hero,attempt:failedAttempt,x:Math.round(s.player.x),y:Math.round(s.player.y),
    evo:s.evo,done:s.world1.done,room:s.roomId,hp:s.hp,
    runtimeFaults:s.runtimeFaults,fault:s.lastRuntimeFault};
   await fs.writeFile('test-results/v507/'+hero+'-death-'+failedAttempt+'.json',
    JSON.stringify(context,null,2)+'\n');
   await page.screenshot({path:'test-results/v507/'+hero+'-death-'+failedAttempt+'.png'});
   assert.ok(failedAttempt<=8,'too many natural deaths in '+hero+': '+JSON.stringify(context));
   await page.evaluate(()=>window.__OHANA_E2E.respawn());s=await step(600);
   if(hero==='cat'){
    // Real checkpoint respawns may return to a different sanctuary floor.
    // The route tracker must follow the saved position, never grant progress.
    const foot=s.player.y+s.player.h,center=s.player.x+s.player.w/2;
    const restored=sanctuary.michiSanctuary.zones.filter(z=>center>=z.x&&center<z.x+z.w)
     .sort((a,b)=>Math.abs(a.floor-foot)-Math.abs(b.floor-foot))[0];
    if(restored)michiZone=restored.id;
   }
  }
  if(await page.locator('#evo-stage.show .evo-skip').count()){await page.locator('#evo-stage .evo-skip').click();await page.clock.runFor(400);await page.locator('#game').focus();}
  forms.add(s.evo);
  const data=await page.evaluate(()=>window.__OHANA_E2E.nextChapterState()),foes=await page.evaluate(()=>window.__OHANA_E2E.roomCast()),boss=foes.find(e=>hero==='cat'?e.michiBoss:e.chapterBoss),b=hero==='cat'?boss?.michiBoss:boss?.chapterBoss;
  thermal||=data.thermalFrames>0;
  if(b){attacks=Math.max(attacks,b.attacksExecuted||0);if(b.phase==='warn')patterns.add(b.attack);}
  const act2=hero==='cat'?null:await advanceExpeditionControls(page,s,hero,step);
  if(act2){s=act2;continue;}
  const p=s.player,stage=s.world1.done,station=stations[stage];
  const michiDefeated=hero==='cat'&&!station
   ?await page.evaluate(()=>window.__OHANA_E2E.michiSanctuaryState().guardianDefeated):false;
  const michiBoss=hero==='cat'?boss:null;
  const expedition=hero==='cat'?await page.evaluate(()=>window.__OHANA_E2E.expeditionState()):null;
  const node=hero==='cat'&&!station&&michiDefeated
   ?catExpedition.find(n=>!expedition?.done?.includes(n.id)):null;
  const near=foes.filter(e=>e.hp>0&&Math.hypot(e.x+e.w/2-p.x-p.w/2,e.y+e.h/2-p.y-p.h/2)<430).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
  let target=hero==='cuerno'&&!data.mirror?1000:station?station.x:(boss?.x||8750)-210;
  if(hero==='cat'&&!station&&!michiDefeated)target=(michiBoss?.x||8750)-140;
  if(node)target=node.x;
  if(!station&&b?.phase==='warn'&&(b.attack===0||b.attack===3))target=p.x<boss.x?Math.max(8290,boss.x-380):Math.min(9240,boss.x+380);
  let michiPassage=null,catNodeJump=false;
  if(hero==='cat'){
   const destination=station?MICHI_FAROL_ZONES[stage]:!michiDefeated?'arena'
    :node?(node.x>6000?'canopy':'court'):'court';
   michiPassage=michiNextPassage(sanctuary,michiZone,destination,
    stage,s.world1.sealed,expedition?.done?.length||0);
   assert.ok(michiZone===destination||michiPassage,
    'Michi passage must be earned: '+michiZone+' → '+destination);
   if(michiPassage?.walkThrough){
    const center=p.x+p.w/2,foot=p.y+p.h;
    const garden=await page.evaluate(()=>window.__OHANA_E2E.michiSanctuaryState());
    const bridge=sanctuary.michiSanctuary.garden.mechanisms.find(q=>q.kind==='bridge');
    const needsBridge=bridge&&michiPassage.id==='court-maze'&&!garden.gardenSecrets.includes('w1-cat-garden-rain');
    const arrival=michiZoneAtArrival(sanctuary,michiPassage);
    target=needsBridge?bridge.x:michiPassage.toX;
    if(needsBridge&&Math.abs(center-target)<55&&Math.abs(foot-bridge.floor)<80){
     await page.keyboard.press('e');s=await step(12);continue;
    }
    if(!needsBridge&&Math.abs(center-target)<100&&garden.zone===arrival){
     michiZone=arrival;continue;
    }
    if(!needsBridge&&p.grounded&&Math.abs(center-target)>100)catNodeJump=true;
   }else if(michiPassage){
    target=michiPassage.x;
    if(michiShouldDescendToArch(p,michiPassage)){
     await page.keyboard.up('w');await page.keyboard.down('s');
     s=await step(16);await page.keyboard.up('s');continue;
    }
    const center=p.x+p.w/2,foot=p.y+p.h;
    if(Math.abs(center-michiPassage.x)<55&&Math.abs(foot-michiPassage.floor)<80){
     await page.keyboard.up('d');await page.keyboard.up('a');
     await page.keyboard.up('w');await page.keyboard.up('s');
     await page.keyboard.press('e');const arrived=await step(4),rp=arrived.player;
     if(Math.abs(rp.x+rp.w/2-michiPassage.toX)<120&&
        Math.abs(rp.y+rp.h-michiPassage.toFloor)<100){
      michiZone=michiZoneAtArrival(sanctuary,michiPassage);
      s=arrived;continue;
     }
    }
    if(Math.abs(center-michiPassage.x)<95&&foot>michiPassage.floor+70&&
       (p.grounded||p.vy>=0&&p.jumps<p.maxJumps))catNodeJump=true;
   }else if(node){
    const dy=node.y-(p.y+p.h/2),ndx=node.x-p.x-p.w/2;
    catNodeJump=(dy< -35&&Math.abs(ndx)<350&&(p.grounded||p.vy>=0&&p.jumps<p.maxJumps))||
     (p.grounded&&Math.abs(ndx)<100);
   }
  }
  const dx=target-p.x-p.w/2;let jumpHeld=false;
  if(Math.abs(dx)>24)await page.keyboard.down(dx>0?'d':'a');
  if(hero==='cuerno'&&!data.mirror&&Math.abs(dx)<200)await page.keyboard.press('j');
  if(hero==='dragon'&&station&&Math.abs(dx)<240){await page.keyboard.press('j');await page.keyboard.press('h');}
  if(catNodeJump){await page.keyboard.down('w');jumpHeld=true;}
  if(hero==='cat'&&station&&!michiPassage&&Math.abs(dx)<300&&(p.grounded||p.vy>=0&&p.jumps<p.maxJumps&&p.y+p.h>station.y+45)){await page.keyboard.down('w');jumpHeld=true;}
  if(hero==='dragon'&&!thermal&&s.evo>=1&&Math.abs(p.x+p.w/2-3050)<120){await page.keyboard.down('w');jumpHeld=true;}
  if(near&&(!(near.chapterBoss||near.michiBoss)||b?.phase==='rest')){
   await page.keyboard.press('h');await page.keyboard.press('j');
   if(s.evo>=1&&i%18===0&&hero!=='dragon')await page.keyboard.press('k');
   if(s.evo>=2&&i%12===0)await page.keyboard.press('l');
   if(i%10===0)await page.keyboard.press('u');
   if(s.evo>=3&&i%15===0)await page.keyboard.press('i');
   if(s.evo===4&&s.finisherCharge>=100)await page.keyboard.press('p');
  }
  if(b?.phase==='warn'&&!station&&i%3===0&&(hero!=='cat'||b.attack===0)){await page.keyboard.down('w');jumpHeld=true;}
  // Evo-4 Michi sustains lift, so she can orbit above an echo or the guardian
  // forever. Hold the real DOWN key (S) during an actual step until her body is
  // level with the target; this is the same physical input a player would use.
  const aboveMichiEcho=hero==='cat'&&node&&!michiPassage&&p.y+p.h/2<node.y-20&&Math.abs(dx)<180;
  const aboveMichiBoss=hero==='cat'&&!station&&!michiPassage&&!michiDefeated&&michiBoss&&p.y+p.h/2<michiBoss.y+michiBoss.h/2-150;
  const descendMichi=aboveMichiEcho||aboveMichiBoss;
  if(descendMichi&&jumpHeld){await page.keyboard.up('w');jumpHeld=false;}
  if(descendMichi||(p.grounded&&p.y<1000&&hero!=='cat'))await page.keyboard.down('s');else await page.keyboard.up('s');
  if(b?.phase==='warn'&&b.clock>=30&&!station)await page.screenshot({path:`test-results/v507/${hero}-boss-warning-${b.attack}.png`});
  // Evo-4 Michi has no ground friction in the air; long batches coast past an
  // echo (collection needs an airborne center within 65px). Cap airborne
  // batches and shrink them as the target approaches.
  const catAirBatch=hero==='cat'&&!p.grounded?Math.min(8,Math.max(2,Math.ceil(Math.abs(dx)/20))):null;
  s=await step(catAirBatch??(Math.abs(dx)>24?Math.min(14,Math.max(1,Math.floor(Math.abs(dx)/7))):20));await page.keyboard.up('d');await page.keyboard.up('a');if(descendMichi)await page.keyboard.up('s');if(jumpHeld){await page.keyboard.up('w');s=await step(1);}
  if(!resumed&&s.world1.done===2){await page.evaluate(()=>{localStorage.setItem('ohana-resume','1');window.__OHANA_E2E.startWorld1('kilo');});s=await step(600);assert.equal(s.hero,hero);assert.equal(s.world1.done,2);resumed=true;await page.locator('#game').focus();
   if(hero==='cat'){
    const foot=s.player.y+s.player.h,center=s.player.x+s.player.w/2;
    const restored=sanctuary.michiSanctuary.zones.filter(z=>center>=z.x&&center<z.x+z.w)
     .sort((a,b)=>Math.abs(a.floor-foot)-Math.abs(b.floor-foot))[0];
    if(restored)michiZone=restored.id;
   }
  }
  if(i%100===0){
   if(hero==='cat'){
    const sample=JSON.stringify({x:Math.round(s.player.x),y:Math.round(s.player.y),done:s.world1.done,zone:michiZone,boss:boss?.hp,echoes:expedition?.done?.length});
    unchangedMichiSamples=sample===lastMichiSample?unchangedMichiSamples+1:0;lastMichiSample=sample;
    assert.ok(unchangedMichiSamples<3,'Michi route stalled: '+sample);
   }
   console.log('PILOT',JSON.stringify({hero,i,x:s.player.x,y:s.player.y,hp:s.hp,xp:s.xp,evo:s.evo,done:s.world1.done,boss:boss?.hp,phase:b?.phase,attacks,thermal}));await page.screenshot({path:`test-results/v507/${hero}-debug.png`});}
 }
 assert.equal(s.world1.sealed,true,hero+' must earn its seal');assert.equal(resumed,true);assert.deepEqual([...forms].sort(),[0,1,2,3,4]);assert.ok(attacks>=4);assert.ok(patterns.size>=2,'adaptive boss must execute distinct warnings');assert.ok([...patterns].every(n=>[0,1,2,3].includes(n))); /* V2 counter-patterns; full native cycle is unit-tested. */
 const data=await page.evaluate(()=>window.__OHANA_E2E.nextChapterState());
 if(hero==='cat'){
  const earned=await page.evaluate(()=>window.__OHANA_E2E.michiSanctuaryState());
  assert.equal(earned.guardianDefeated,true,'authentic Michi lantern guardian');
  assert.equal(s.world1.done,5,'five earned lanterns replace five legacy bridges');
  assert.equal((await page.evaluate(()=>window.__OHANA_E2E.expeditionState()))?.done?.length,3,'three earned home echoes');
 }if(hero==='cuerno')assert.equal(data.mirror,true);if(hero==='dragon')assert.equal(thermal,true);
 for(let n=0;n<12&&s.world1Cine;n++){await page.keyboard.press('Enter');s=await step(120);}
 await page.locator('#game').focus();for(let n=0;n<100&&s.roomId==='w1-'+hero;n++){await page.keyboard.down('d');s=await step(20);}await page.keyboard.up('d');
 const next={cat:'cuerno',cuerno:'dragon',dragon:'dino'}[hero];assert.equal(s.roomId,'w1-'+next);assert.equal(s.hero,next);assert.equal(s.evo,0);assert.deepEqual(errors,[]);
 await fs.writeFile(`test-results/v507/${hero}-pilot.json`,JSON.stringify({deaths,forms:[...forms],resumed,attacks,patterns:[...patterns],thermal,next:s.roomId,nextEvo:s.evo},null,2));
 console.log('PHYSICAL CHAPTER PASS '+hero);await page.close();
 }
}finally{await browser?.close();await new Promise(r=>server.close(r));}
