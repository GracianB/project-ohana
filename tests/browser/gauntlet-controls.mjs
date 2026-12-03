// Reads actual warnings and uses ordinary controls; never writes gameplay state.
import assert from 'node:assert/strict';
import {advanceTerrainControls} from './authored-terrain-controls.mjs';
import {selectFinalFighter} from './final-ritual-controls.mjs';
import {KEEPSAKE_ORDER} from '../../systems/keepsakes.js';
import {WORLD1_ROOMS} from '../../systems/world1-rooms.js';
// Physical descent is vital for Michi's final ghost: its hover remains
// airborne even over the center balcony, so grounded-only DOWN cannot work.
export function gauntletNeedsDescent(v,p){
 if(!p)return false;
 return !!(v?.phase==='released'&&v.object&&p.y+p.h/2<v.object.y-125)||
  !!(p.grounded&&p.y<1000);
}
// The real final-room balcony spans the relic. Walking to its edge and
// descending is a playable route even when a flight-form lands on a ledge.
// Keep the detour until BELOW the terrace, or the pilot loops onto its roof.
export function gauntletRelicApproach(v,p,room=WORLD1_ROOMS['w1-final']){
 const relic=v?.object;
 if(v?.phase!=='released'||!relic||!p)return relic?.x??null;
 const feet=p.y+p.h;
 const bridge=(room?.plats||[]).find(([x,y,w,h])=>
  h<=24&&relic.x>=x&&relic.x<=x+w&&y<relic.y-110);
 if(!bridge||feet>=bridge[1]+bridge[3]+55)return relic.x;
 const [x,,w]=bridge,center=p.x+p.w/2;
 const left=x-Math.max(75,p.w/2+22),right=x+w+Math.max(75,p.w/2+22);
 return Math.abs(center-left)<Math.abs(center-right)?left:right;
}
export async function playGauntlet(page,{onBeat=()=>{},state:readState,step:advance,films,onDeath}={}){
 const state=readState||(()=>page.evaluate(()=>window.__OHANA_E2E.state()));
 const step=advance||(async n=>{await advanceTerrainControls(page,n);await page.clock.runFor(16);return state();});
 const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k),press=k=>page.keyboard.press(k);
 let s=await state(),deaths=0;const rescued=new Set(),seen=new Set(),duels=new Set(),fighterChoices=[],signatures=new Map(),guardianPoses=new Map();
 for(let i=0;i<16000;i++){
  if(films){await films();s=await state();}
  const supreme=page.locator('#supreme-cinema[aria-hidden="false"]');
  if(await supreme.count()){const duration=await supreme.evaluate(el=>Number(el.dataset.duration)||16000);await page.clock.runFor(duration+1000);s=await state();continue;}
  if(await page.locator('#evo-stage.show .evo-skip').count()){await page.locator('#evo-stage .evo-skip').click();await page.clock.runFor(500);s=await state();continue;}
  if(s.world1Cine==='keepsakeRescue'){
   const caption=await page.locator('#world1-cine-controls p').textContent();
   const next=KEEPSAKE_ORDER.find(id=>!s.gauntlet?.found.includes(id));
   assert.match(caption,next?/Siguiente espejo/u:/enfrenta a Quimera/u);
  }
  if(s.world1Cine){assert.equal(await supreme.count(),0,'one cinema owner');seen.add(s.world1Cine);await press('Enter');s=await step(100);continue;}
  if(s.hp<=0){assert.ok(++deaths<=30,'gauntlet natural retry limit');if(onDeath)await onDeath();else await page.evaluate(()=>window.__OHANA_E2E.respawn());s=await step(90);continue;}
  const v=s.gauntlet,p=s.player;
  if(v?.phase==='choosing'){
   assert.equal(v.hero,'quimera','only Quimera permits free fighter selection');
   const fighter='kilo';await selectFinalFighter(page,fighter);fighterChoices.push({guardian:v.hero,fighter});s=await step(55);continue;
  }
  if(v?.phase==='summoning'){s=await step(55);continue;}
  if(v?.phase==='gathering'){
   const tokens=await page.evaluate(async hero=>(await import('/systems/final-ritual.js')).ritualTokenPositions(hero),v.hero);
   const token=tokens.find(token=>!v.resonances?.[v.hero]?.includes(token.index));
   if(!token){await press('e');s=await step(2);continue;}
   const dx=token.x-p.x-p.w/2;if(Math.abs(dx)>8)await down(dx>0?'d':'a');
   s=await step(Math.abs(dx)>80?10:2);await up('d');await up('a');continue;
  }
  if(v?.phase==='complete'){assert.equal(v.found.length,10);return{deaths,rescued:[...v.found],duels:[...duels],fighterChoices,signatures:[...signatures],
   guardianPoses:Object.fromEntries([...guardianPoses].map(([hero,poses])=>[hero,[...poses]])),cinematics:[...seen]};}
  if(!v||v.phase==='dormant'&&p.x+p.w/2<6800){await down('d');s=await step(24);await up('d');if(i%150===0)await onBeat(s);continue;}
  for(const h of v.found)rescued.add(h);
  const b=v.guardian;let target;
  if(v.phase==='released')target=gauntletRelicApproach(v,p);
  else if(v.phase!=='fight'){s=await step(30);continue;}
  else{
   assert.ok(s.hero===v.hero||v.hero==='yomi'&&s.hero==='ia','the memory owner fights their own guardian');
   duels.add(v.hero);
   if(b?.stage===2&&b.technique?.variant===3)signatures.set(v.hero,b.technique.name);
   if(b?.pose){
    if(!guardianPoses.has(v.hero))guardianPoses.set(v.hero,new Set());
    guardianPoses.get(v.hero).add(b.pose);
   }
   const side=p.x+p.w/2<b.x+b.w/2?-1:1;
   target=b.x+b.w/2+side*(b.phase==='rest'?95:310);
   if(b.phase==='warn'&&['lightning','geysers'].includes(b.pattern)&&b.marks?.length){const x=p.x+p.w/2;const near=b.marks.find(xx=>Math.abs(xx-x)<(b.columnWidth||38)/2+55);if(near!=null)target=near+(x<=near?-1:1)*((b.columnWidth||38)/2+85);}
   const gap=Math.abs(p.x+p.w/2-b.x-b.w/2);
   if(gap<650){await press('j');if(i%20===0)await press('u');}
   if(b.phase==='rest'&&gap<270){await press('h');if(i%9===0)await press('l');if(s.hero!=='kilo'||s.kiloCombo?.ready)await press('i');if(s.finisherCharge>=100)await press('p');}
   if(b.phase==='warn'&&b.clock<23&&p.grounded&&!['lightning','geysers'].includes(b.pattern))await down('w');
   if(b.phase==='attack'&&b.pattern==='quake'&&b.clock<28&&b.clock>17&&p.grounded)await down('w');
  }
  if(gauntletNeedsDescent(v,p))await down('s');
  const dx=target-p.x-p.w/2;if(Math.abs(dx)>25)await down(dx>0?'d':'a');
  s=await step(10);await up('d');await up('a');await up('w');await up('s');
  assert.equal(s.runtimeFaults,0,JSON.stringify(s));
  if(i%150===0){console.log('GAUNTLET',JSON.stringify({i,hero:v.hero,phase:v.phase,hp:s.hp,boss:b?.hp,bossPhase:b?.phase,x:Math.round(p.x),y:Math.round(p.y),found:v.found.length,deaths}));await onBeat(s);}
 }
 throw Error('Gauntlet did not complete: '+JSON.stringify(s.gauntlet));
}
