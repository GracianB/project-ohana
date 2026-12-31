// One clean save, one page, physical controls from Kilo to the ending.
// No loadRoom, setPlayer, setEvo, setInvulnerable or seal/XP/win mutation.
// OHANA_CAMPAIGN_RESUME=1 restores the previous run's last earned chapter save.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';
import {chromium} from 'playwright';import {startServer} from './server.mjs';
import {advanceTerrainControls} from './authored-terrain-controls.mjs';
import {advanceKiloEncounterControls} from './kilo-encounter-controls-v606.mjs';
import {michiNextPassage,michiZoneAtArrival,michiShouldDescendToArch,michiShouldDescendForWalkThrough,michiShouldDescendToEcho,MICHI_FAROL_ZONES} from './michi-campaign-route.mjs';
import {playGauntlet} from './gauntlet-controls.mjs';
const server=await startServer(0);let browser;
try{
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[],journal=[];
 const resume=process.env.OHANA_CAMPAIGN_RESUME==='1';
 if(resume){
  const progress=JSON.parse(await fs.readFile('test-results/v600/campaign-progress.json','utf8'));
  const storage=JSON.parse(await fs.readFile('test-results/v600/campaign-checkpoint-storage.json','utf8'));
  journal.push(...progress.journal);
  const items=storage.origins[0]?.localStorage;
  assert.ok(items?.some(item=>item.name==='ohana'),'resume requires an earned campaign checkpoint');
  await page.addInitScript(items=>{for(const item of items)localStorage.setItem(item.name,item.value);},items);
 }
 page.on('pageerror',e=>errors.push(e.message));await fs.mkdir('test-results/v600',{recursive:true});
 await page.clock.install({time:new Date('2026-10-25T12:00:00Z')});await page.clock.pauseAt(new Date('2026-10-25T12:00:01Z'));
 await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`);
 await page.evaluate(resume=>{if(resume)localStorage.setItem('ohana-resume','1');else localStorage.clear();localStorage.setItem('ohana-difficulty','normal');const e=window.__OHANA_E2E;e.setSeed(73);e.startWorld1('kilo');},resume);
 const state=()=>page.evaluate(()=>window.__OHANA_E2E.state());
 const step=async n=>{await advanceTerrainControls(page,n);await page.clock.runFor(16);return state();};
 const press=k=>page.keyboard.press(k),hold=k=>page.keyboard.down(k),release=k=>page.keyboard.up(k);
 async function films(){
  for(let i=0;i<24;i++){
   if(await page.locator('#evo-stage.show .evo-skip').count()){await page.locator('#evo-stage .evo-skip').click();await page.clock.runFor(400);continue;}
   const s=await state();if(!s.world1Cine)break;if(['bossDefeat','ending'].includes(s.world1Cine)){assert.notEqual(await page.locator('#win-cinema').getAttribute('aria-hidden'),'false','reunion cannot overlap world1 film');assert.equal(await page.locator('#evo-stage.show').count(),0);}await press('Enter');await step(100);
  }await page.locator('#game').focus();
 }
 let s=await step(600);await films();s=await state();
 const order=await page.evaluate(async()=>(await import('/systems/world1-rooms.js')).WORLD1_ORDER);
 for(const [chapter,hero] of [...order.entries()].slice(journal.length)){
  assert.equal(s.roomId,'w1-'+hero);assert.equal(s.hero,hero);assert.equal(s.evo,0,'each new chapter starts baby');
  const expeditionNodes=await page.evaluate(async hero=>(await import('/systems/world1-rooms.js')).WORLD1_ROOMS['w1-'+hero].expedition?.nodes||[],hero);
  const allStations=await page.evaluate(async hero=>(await import('/systems/world1-rooms.js')).WORLD1_ROOMS['w1-'+hero].seal.stations,hero);
  const stations=hero==='pizza'?allStations.filter(q=>q.kind==='guest'):allStations;
  // Traverse level trails on foot and use the arches between floors.
  const michiRoom=hero==='cat'?await page.evaluate(async()=>{
   return (await import('/systems/world1-rooms.js')).WORLD1_ROOMS['w1-cat'];
  }):null;
  let michiZone='court',lastMichiSample=null;
  const forms=new Set([0]);let deaths=0,iterations=0,minHp=s.hp,railRun=false;
  for(let i=0;i<7000&&!s.world1.sealed;i++){
   iterations=i;
   if(s.hp<=0){
    const attempt=++deaths, p=s.player||{};
    const hazard=await page.evaluate(async()=>{
     const id=window.__OHANA_E2E.state().roomId;
     const room=(await import('/systems/world1-rooms.js')).WORLD1_ROOMS[id];
     const player=window.__OHANA_E2E.state().player;
     if(!room||!player)return null;
     return (room.hazards||[]).filter(h=>h.type==='death').map(h=>({
      id:h.id,x:h.x,w:h.w,distance:Math.round(h.x-(player.x+player.w))
     })).sort((a,b)=>Math.abs(a.distance)-Math.abs(b.distance))[0]||null;
    });
    const evidence={hero,iteration:i,attempt,room:s.roomId,evo:s.evo,
     x:Math.round(p.x),y:Math.round(p.y),vx:p.vx,vy:p.vy,
     jumps:p.jumps,maxJumps:p.maxJumps,grounded:p.grounded,
     xp:s.xp,hp:s.hp,done:s.world1?.done,nearestLethalGap:hazard,
     lastRuntimeFault:s.lastRuntimeFault};
    await fs.writeFile('test-results/v600/death-'+hero+'-'+attempt+'.json',
     JSON.stringify(evidence,null,2)+'\\n');
    if(attempt<=2||attempt===8||attempt===12||attempt===13)
     await page.screenshot({path:'test-results/v600/death-'+hero+'-'+attempt+'.png'});
    assert.ok(attempt<=12,'natural retries exhausted '+JSON.stringify(evidence));
    await page.evaluate(()=>window.__OHANA_E2E.respawn());await films();s=await step(90);
    if(hero==='cat'){
     const p=s.player,foot=p.y+p.h,center=p.x+p.w/2;
     const restored=michiRoom.michiSanctuary.zones.filter(z=>center>=z.x&&center<z.x+z.w)
       .sort((a,b)=>Math.abs(a.floor-foot)-Math.abs(b.floor-foot))[0];
     if(restored&&Math.abs(restored.floor-foot)<105)michiZone=restored.id;
    }
   }
   await films();s=await state();forms.add(s.evo);minHp=Math.min(minHp,s.hp);
   if(hero==='kilo'){
    // Same physical controller as the isolated V606 journey. Stay on this page,
    // preserve the earned inventory, and play the complete opening chapter.
    s=await advanceKiloEncounterControls(page,s,step,i);
    forms.add(s.evo);minHp=Math.min(minHp,s.hp);
    assert.equal(s.runtimeFaults,0);assert.ok(s.evo<=s.world1.done,'Kilo grows only after its current instrument');
    if(i%150===0){await fs.writeFile('test-results/v600/campaign-debug.json',JSON.stringify({s,expedition:null,node:null}));await page.screenshot({path:'test-results/v600/campaign-current.png'});console.log('CAMPAIGN',JSON.stringify({hero,i,x:Math.round(s.player.x),hp:s.hp,done:s.world1.done,evo:s.evo,expedition:0,y:Math.round(s.player.y)}));}
    continue;
   }
   const data=await page.evaluate(()=>({next:window.__OHANA_E2E.nextChapterState(),workshop:window.__OHANA_E2E.stitchoChapterState(),fryer:window.__OHANA_E2E.fryerAstralState(),pizza:window.__OHANA_E2E.pizzaChapterState()}));
   const foes=await page.evaluate(()=>window.__OHANA_E2E.roomCast()),boss=foes.find(e=>e.chapterBoss||e.guardian||e.stitchoBoss||e.chispinBoss),b=boss&&(boss.chapterBoss||boss.guardian||boss.stitchoBoss||boss.chispinBoss);
   const p=s.player,station=stations[s.world1.done];
   const michiState=hero==='cat'?await page.evaluate(()=>window.__OHANA_E2E.michiSanctuaryState()):null;
   if(hero==='cat'&&michiState?.zone)michiZone=michiState.zone;
   const michiDefeated=hero==='cat'&&!station?!!michiState?.guardianDefeated:false;
   const michiBoss=hero==='cat'?foes.find(e=>e.michiBoss):null;
   const near=foes.filter(e=>e.hp>0&&Math.hypot(e.x+e.w/2-p.x-p.w/2,e.y+e.h/2-p.y-p.h/2)<430).sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
   let target=station?station.x:(boss?.x||8750)-210,jump=false;
   if(hero==='cat'&&!station&&!michiDefeated)target=(michiBoss?.x||8750)-140;
   if(hero==='stitcho'){
    if(s.world1.done===1&&!data.workshop.railDone){
     if(p.x+p.w/2>3340)railRun=false;
     if(!railRun&&Math.abs(p.x+p.w/2-2940)<30&&p.grounded)railRun=true;
     target=railRun?3380:2940;
    }
    else if(station)target=data.workshop.carry!=null?station.target.x:station.x;
   }
   if(hero==='cuerno'&&!data.next.mirror)target=1000;
   if(hero==='pizza'&&station)target=data.pizza.carry==='pizza'?station.x:data.pizza.ovens.at(-1);
   if(hero==='frita'&&station&&data.fryer.launched===station.id&&!p.grounded)target=station.prize.x;
   if(hero==='yomi'&&station&&data.fryer.stations.find(q=>q.id===station.id)?.state!=='live')target=station.x-145;
   if(!station&&b?.phase==='warn'&&(b.attack===0||b.attack===3))target=p.x<boss.x?Math.max(8290,boss.x-380):Math.min(9240,boss.x+380);
   const expedition=await page.evaluate(()=>window.__OHANA_E2E.expeditionState?.());
   const inAct2=!station&&(!boss||boss.hp<=0)&&expeditionNodes.length>0
     &&(hero!=='cat'||michiDefeated);
   const node=inAct2?expeditionNodes.find(n=>!expedition?.done.includes(n.id)):null;
   if(node){
    target=node.kind==='supper'&&expedition?.carry!==node.id?node.x-700:node.x;
    if(node.kind==='nest'&&p.y+p.h/2>node.y+90)target=node.x-190;
    if(node.kind==='spice'&&p.grounded&&p.x+p.w/2<node.x-150)target=node.x-230;
    const dy=node.y-(p.y+p.h/2),ndx=node.x-p.x-p.w/2;
    if(hero==='kilo'){
     if(s.kiloFlight?.mode!=='solar')await press('k');
     if(Math.abs(dy)>20)await hold(dy>0?'s':'w');
     if(Math.abs(ndx)<150&&Math.abs(dy)<130)await press('j');
    }else{
     if(['moon','spice'].includes(node.kind)&&p.grounded&&Math.abs(ndx)<100)jump=true;
     if(dy< -35&&Math.abs(ndx)<350&&(p.grounded||p.vy>=0&&p.jumps<p.maxJumps))jump=true;
     if(['cell','conductor','nest','archive'].includes(node.kind)&&Math.abs(ndx)<150&&Math.abs(dy)<130)await press('j');
     if(node.kind==='plate'&&Math.abs(ndx)<140){if(p.grounded)jump=true;else if(p.vy>0)await press('k');}
    }
   }
   let michiPassage=null;
   if(hero==='cat'){
    const destination=station?MICHI_FAROL_ZONES[s.world1.done]
      :!michiDefeated?'arena':node?(node.x>6000?'canopy':'court'):'court';
    michiPassage=michiNextPassage(michiRoom,michiZone,destination,
      s.world1.done,s.world1.sealed,expedition?.done.length||0);
    assert.ok(michiZone===destination||michiPassage,
      'Missing legal Michi passage '+michiZone+' → '+destination);
    if(michiPassage?.walkThrough){
     const center=p.x+p.w/2,foot=p.y+p.h;
     const garden=await page.evaluate(()=>window.__OHANA_E2E.michiSanctuaryState());
     const bridge=michiRoom.michiSanctuary.garden.mechanisms.find(q=>q.kind==='bridge');
     const needsBridge=bridge&&michiPassage.id==='court-maze'&&!garden.gardenSecrets.includes('w1-cat-garden-rain');
     const arrival=michiZoneAtArrival(michiRoom,michiPassage);
     target=needsBridge?bridge.x:michiPassage.toX;
     if(michiShouldDescendForWalkThrough(p,michiPassage,target,needsBridge?bridge.floor:michiPassage.toFloor)){
      // The canopy terrace blocks the lower court-to-maze corridor from its side.
      // Use Michi's real DOWN control to clear it before walking through.
      await release('w');await hold('s');s=await step(16);await release('s');
      continue;
     }
     if(needsBridge&&Math.abs(center-target)<55&&Math.abs(foot-bridge.floor)<80){
      await press('e');s=await step(12);continue;
     }
     if(!needsBridge&&Math.abs(center-target)<100&&garden.zone===arrival){
      michiZone=arrival;continue;
     }
     if(!needsBridge&&p.grounded&&Math.abs(center-target)>100)jump=true;
    }else if(michiPassage){
     target=michiPassage.x;jump=false;
     const center=p.x+p.w/2,foot=p.y+p.h;
     if(michiShouldDescendToArch(p,michiPassage)){
      // Drop from the actual one-way terrace using the real player DOWN key;
      // running toward a doorway while standing above it cannot activate E.
      await release('w');await hold('s');s=await step(16);await release('s');
      continue;
     }
     if(Math.abs(center-michiPassage.x)<55&&Math.abs(foot-michiPassage.floor)<80){
      await release('d');await release('a');await release('w');await release('s');
      await press('e');const arrived=await step(4),rp=arrived.player;
      if(Math.abs(rp.x+rp.w/2-michiPassage.toX)<120&&
         Math.abs(rp.y+rp.h-michiPassage.toFloor)<100){
       michiZone=michiZoneAtArrival(michiRoom,michiPassage);
       s=arrived;continue;
      }
     }
     if(Math.abs(center-michiPassage.x)<95&&foot>michiPassage.floor+70&&
       (p.grounded||p.vy>=0&&p.jumps<p.maxJumps))jump=true;
    }
   }
   const dx=target-p.x-p.w/2;
   if(Math.abs(dx)>24)await hold(dx>0?'d':'a');
   if(hero==='stitcho'&&s.world1.done===1&&!data.workshop.railDone&&railRun&&p.grounded&&p.x+p.w/2>=2910&&p.x+p.w/2<3000)await press('k');
   if(hero==='cuerno'&&!data.next.mirror&&Math.abs(dx)<200)await press('j');
   if(hero==='dragon'&&station&&Math.abs(dx)<240)await press('j');
   if(hero==='cat'&&station&&!michiPassage&&Math.abs(dx)<300&&(p.grounded||p.vy>=0&&p.jumps<p.maxJumps&&p.y+p.h>station.y+45))jump=true;
   if(hero==='dino'&&station){
    if(Math.abs(dx)<180&&(p.grounded?station.y-p.y-p.h<station.dropHeight+10:p.vy>=0&&p.jumps<p.maxJumps&&station.y-(data.next.dinoPeak??station.y)<station.dropHeight+20))jump=true;
    if(s.evo>=1&&Math.abs(dx)<55&&!p.grounded&&p.vy>0&&station.y-(data.next.dinoPeak??station.y)>=station.dropHeight+10)await press('k');
   }
   if(hero==='frita'&&station&&data.fryer.launched===station.id&&!p.grounded)await press('j');
   if(hero==='yomi'&&station&&Math.abs(p.x+p.w/2-station.x)<220&&data.fryer.stations.find(q=>q.id===station.id)?.state==='live')await press('j');
   if(hero==='chispin'){
    const gate=[2860,4460,6260].find(x=>Math.abs(p.x+p.w/2-x)<230);
    if(gate!=null){await press('j');if(s.evo>=1&&p.x+p.w/2<gate&&Math.abs(p.x+p.w/2-gate)<125)await press('k');}
   }
   const nearBoss=near&&(near.chapterBoss||near.guardian||near.stitchoBoss||near.chispinBoss);
   if(near&&(!nearBoss||b?.phase==='rest')){
    await press('h');await press('j');
    if(!node&&s.evo>=1&&i%18===0&&!['dragon','kilo','stitcho'].includes(hero)&&(hero!=='dino'&&hero!=='frita'||!station))await press('k');
    if(!node&&s.evo>=2&&i%12===0)await press('l');if(!node&&i%10===0)await press('u');
    if(!node&&s.evo>=3&&i%15===0)await press('i');if(!node&&s.evo===4&&s.finisherCharge>=100)await press('p');
   }
   if(!station&&b?.phase==='warn'&&i%3===0&&(hero!=='cat'||b.attack===0))jump=true;
   // Mirror case: hovering below an airborne echo needs real ascent (W),
   // not another descent — otherwise she parks under the node forever.
   if(hero==='cat'&&node&&!michiPassage&&(p.y+p.h/2)>node.y+65)jump=true;
   // Evo-4 Michi sustains lift, so she can orbit above an echo or the guardian
   // forever. Hold the real DOWN key (S) during an actual step, never a
   // side-channel simulation, until her body is level with the target.
   const aboveMichiEcho=hero==='cat'&&node&&!michiPassage&&michiShouldDescendToEcho(p,node,target);
   const aboveMichiBoss=hero==='cat'&&!station&&!michiPassage&&!michiDefeated&&michiBoss&&p.y+p.h/2<michiBoss.y+michiBoss.h/2-150;
   const descendMichi=aboveMichiEcho||aboveMichiBoss;
   if(descendMichi){jump=false;await release('w');}
   if(jump)await hold('w');
   if(descendMichi||(!node&&p.grounded&&p.y<1000&&hero!=='cat'))await hold('s');else await release('s');
   // Evo-4 Michi has no ground friction in the air; long batches coast past an
   // echo (collection needs an airborne center within 65px). Cap airborne
   // batches and shrink them as the target approaches.
   const catAirBatch=hero==='cat'&&!p.grounded?Math.min(8,Math.max(2,Math.ceil(Math.abs(dx)/20))):null;
   s=await step(catAirBatch??(node&&jump?16:Math.abs(dx)>24?Math.min(14,Math.max(1,Math.floor(Math.abs(dx)/7))):20));
   await release('d');await release('a');if(descendMichi)await release('s');if(node&&hero==='kilo'){await release('w');await release('s');}if(jump){await release('w');s=await step(1);}
   assert.equal(s.runtimeFaults,0,
     'First runtime exception '+JSON.stringify({hero,iteration:i,room:s.roomId,
       x:Math.round(s.player.x),evo:s.evo,phase:s.world1Cine,
       fault:s.lastRuntimeFault}));
   if(i%150===0){
    const sample=JSON.stringify({x:Math.round(s.player.x),y:Math.round(s.player.y),done:s.world1.done,expedition:expedition?.done.length,boss:boss?.hp});
    if(hero==='cat'){assert.notEqual(sample,lastMichiSample,'Michi pilot stalled: '+sample);lastMichiSample=sample;}
    const michiRoute=hero==='cat'?{logicalZone:michiZone,physicalZone:michiState?.zone,passage:michiPassage?.id,target:Math.round(target)}:null;
    await fs.writeFile('test-results/v600/campaign-debug.json',JSON.stringify({s,expedition,node,michiRoute}));await page.screenshot({path:'test-results/v600/campaign-current.png'});
   }
   if(i%150===0)console.log('CAMPAIGN',JSON.stringify({hero,i,x:Math.round(s.player.x),hp:s.hp,done:s.world1.done,evo:s.evo,boss:boss?.hp,expedition:expedition?.done.length,target:node?.id,y:Math.round(s.player.y)}));
  }
  assert.equal(s.world1.sealed,true,hero+' earned seal');assert.equal(s.world1.expedition?.done??0,expeditionNodes.length,'all authored Act II discoveries');if(hero==='kilo')assert.equal(s.world1.expedition,null,'Kilo instruments replace the generic Act II errands');assert.deepEqual([...forms].sort(),[0,1,2,3,4]);
  assert.deepEqual(s.world1Seals,order.slice(0,chapter+1),'one continuous earned seal inventory');
  journal.push({hero,deaths,forms:[...forms],minHp,iterations,sealCount:s.world1Seals.length,discoveries:s.world1.expedition?.done??0});
  await page.screenshot({path:`test-results/v600/campaign-${hero}-sealed.png`});await films();
  if(hero==='cat'){
   for(let i=0;i<380;i++){
    const {zone}=await page.evaluate(()=>window.__OHANA_E2E.michiSanctuaryState());
    if(zone==='return')break;
    if(zone)michiZone=zone;
    const passage=michiNextPassage(michiRoom,michiZone,'return',5,true,3);
    assert.ok(passage,'Michi must have a physical route to the final boat');
    const x=passage.walkThrough?passage.toX:passage.x;
    const p=s.player,dx=x-p.x-p.w/2,foot=p.y+p.h;
    const climb=foot>passage.floor+65&&(p.grounded||p.vy>=0&&p.jumps<p.maxJumps);
    const keys=Math.abs(dx)>34?[dx>0?'d':'a']:[];
    if(climb||passage.walkThrough&&p.grounded&&Math.abs(dx)>110)keys.push('w');
    if(Math.abs(dx)<60&&foot<passage.floor-55)keys.push('s');
    if(!passage.walkThrough&&Math.abs(dx)<49&&Math.abs(foot-passage.floor)<65)await press('e');
    for(const key of keys)await hold(key);
    s=await step(12);
    for(const key of keys)await release(key);
   }
   assert.equal(await page.evaluate(()=>window.__OHANA_E2E.michiSanctuaryState().zone),'return');
   await films();s=await state();
  }
  for(let n=0;n<160&&s.roomId==='w1-'+hero;n++){await hold('d');s=await step(20);}await release('d');
  assert.notEqual(s.roomId,'w1-'+hero,'earned east exit crosses physically');await films();s=await state();
  await fs.writeFile('test-results/v600/campaign-progress.json',JSON.stringify({journal,current:s.roomId},null,2));
  await page.context().storageState({path:'test-results/v600/campaign-checkpoint-storage.json'});
 }
 // The doorway preserves the last fighter. When the ritual runs, the first
 // mirror takes control of its own fighter before the deliberate Quimera choice.
 assert.equal(s.roomId,'w1-final');
 if(s.gauntlet?.phase==='gathering'){
  assert.equal(s.gauntlet.hero,order[0]);
  assert.equal(s.hero,order[0],'the first active mirror assigns its own fighter');
 }else assert.equal(s.hero,order.at(-1),'entry preserves the last fighter until the ritual activates');
 assert.equal(s.evo,4);
 const gauntlet=await playGauntlet(page);s=await state();
 assert.equal(s.gauntlet.found.length,10);
 assert.ok(gauntlet.fighterChoices.some(choice=>choice.guardian==='quimera'&&choice.fighter==='kilo'),
  'Kilo must be selected through the authored final ritual, not forced on room entry');
 assert.equal(s.hero,'kilo','the selected Quimera fighter is now the active hero');
 journal.push({gauntlet});
 let deaths=0;const phases=new Set(),filmsSeen=new Set(),hudPhases=new Set();
 await fs.mkdir('test-results/v494',{recursive:true});
 for(let i=0;i<11000&&!s.world1Won;i++){
  if(s.world1Cine){filmsSeen.add(s.world1Cine);await films();s=await state();}
  if(s.hp<=0){assert.ok(++deaths<=35,'final boss retry limit');await page.evaluate(()=>window.__OHANA_E2E.respawn());await films();s=await state();}
  if(!s.boss){await hold('d');s=await step(24);await release('d');continue;}
  phases.add(s.boss.phase);
  if(!hudPhases.has(s.boss.phase)&&s.boss.hp>0){
   // The Quimera draws its own Canvas arena HUD. The old Nest Queen
   // boss-wrap must be hidden. Verify real screen-reader phase text too.
   const oldRibbonHidden=await page.locator('#boss-wrap').evaluate(el=>el.classList.contains('hidden'));
   assert.equal(oldRibbonHidden,true,'legacy Nest Queen HUD must not overlap Quimera');
   const accessible=await page.locator('#world1-quimera-a11y').textContent();
   assert.match(accessible,new RegExp('Fase '+s.boss.phase+' de 4'),'accessible Quimera phase');
   await page.screenshot({path:'test-results/v494/quimera-hud-phase-'+s.boss.phase+'.png'});
   hudPhases.add(s.boss.phase);
  }
  const p=s.player,gap=s.boss.x-p.x-p.w/2,dist=Math.abs(gap);
  if(s.boss.hp<=0){s=await step(30);continue;}
  if(dist<540)await press('j');if(dist<400&&i%20===0)await press('u');
  if(s.hp<s.maxHealth*.92&&dist<480)await press('l');
  if(s.kiloFlight?.mode)await press('k');
  const target=s.boss.vulnerable?65:250;
  if(dist>target+25)await hold(gap>0?'d':'a');else if(dist<target-30)await hold(gap>0?'a':'d');
  if(s.boss.vulnerable){await press('h');if(s.kiloCombo?.ready)await press('i');if(s.finisherCharge>=100)await press('p');}
  if(p.grounded&&!s.boss.vulnerable&&i%3===0)await hold('w');
  s=await step(12);await release('d');await release('a');await release('w');
  if(i%200===0)console.log('QUIMERA',JSON.stringify({i,hp:s.hp,boss:s.boss?.hp,phase:s.boss?.phase,deaths}));
 }
 assert.equal(s.world1Won,true,'ordinary combat wins the full campaign');
 assert.deepEqual([...phases].sort(),[1,2,3,4]);
 assert.deepEqual([...hudPhases].sort(),[1,2,3,4],'four actual HUD screenshots from all phases');
 for(let i=0;i<120;i++){s=await state();if(s.world1Cine)filmsSeen.add(s.world1Cine);if(filmsSeen.has('ending')&&!s.world1Cine)break;await step(60);}
 assert.ok(filmsSeen.has('bossDefeat'));assert.ok(filmsSeen.has('ending'));
 assert.deepEqual(errors,[]);
 // Let the final reunion actually paint and finish; a won flag alone does not
 // prove that the results or the return to selection can be used.
 await page.clock.runFor(16000);
 assert.equal(await page.locator('#win-cinema').getAttribute('aria-hidden'),'false');
 assert.equal((await state()).world1Cine,null,'world story relinquishes the screen before reunion');
 assert.equal(await page.locator('#world1-cine-controls').isVisible(),false,'no old story controls over reunion');
 assert.equal(await page.locator('#win-cinema').evaluate(el=>el.classList.contains('cinema-complete')),true);
 assert.equal(await page.locator('#win-continue').isVisible(),true);
 await page.screenshot({path:'test-results/v600/campaign-ending.png'});
 await page.locator('#win-roster').click();await page.clock.runFor(100);
 assert.equal(await page.locator('#char-select').isVisible(),true);
 assert.equal((await state()).world1Seals.length,10);
 await page.screenshot({path:'test-results/v600/campaign-return-selection.png'});
 const earnedGuardian=await page.evaluate(async()=>{const {saveStore}=await import('/systems/save.js');return saveStore.read()?.clearedEncounters?.['w1-cat']?.includes('w1-cat-astral-v1')===true;});
 assert.ok(earnedGuardian,'actual Michi guardian encounter must be recorded before revisits');
 // Starting a different hero must retain discoveries independently of the
 // last active-hero save, not merely within this one continuous page.
 for(const hero of order){
  await page.evaluate(hero=>{localStorage.removeItem('ohana-resume');window.__OHANA_E2E.startWorld1(hero);},hero);
  const revisit=await state(),expedition=await page.evaluate(()=>window.__OHANA_E2E.expeditionState());
  if(hero==='kilo'){
   assert.equal(expedition,null,'Kilo has no generic expedition to restore');
   assert.equal(revisit.world1.done,4,'all four earned instruments survive selecting another chapter');
   assert.equal(revisit.world1.sealed,true);assert.ok(revisit.world1Seals.includes('kilo'));
  }else assert.equal(expedition.done.length,3,hero+' discoveries survive chapter selection');
  if(hero==='cat')assert.equal(await page.evaluate(()=>window.__OHANA_E2E.michiSanctuaryState().guardianDefeated),true,'earned sanctuary guardian survives switching chapters');
  assert.equal(await page.evaluate(async()=>{const {saveStore}=await import('/systems/save.js');return saveStore.read()?.clearedEncounters?.['w1-cat']?.includes('w1-cat-astral-v1')===true;}),true,'chapter selection must not erase the earned guardian record');
 }
 await page.context().storageState({path:'test-results/v600/earned-campaign-storage.json'});
 await fs.writeFile('test-results/v600/full-campaign.json',JSON.stringify({difficulty:'normal',journal,finalDeaths:deaths,phases:[...phases],films:[...filmsSeen],won:true,combatReport:s.combatReport,errors},null,2));
 console.log('PASS continuous Normal campaign: ten earned chapters, four Quimera phases and ending');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
