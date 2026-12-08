// Real new-game intro and touch controls. Evolution XP uses the existing debug
// shortcut as a fixture; this does not claim the player earned four forms.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
try{
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>window.__OHANA_E2E);
 // Measure every authored story with the browser's real canvas font metrics.
 await page.evaluate(async()=>{
  const {buildWorld1Scene,world1CineTextLayout}=await import('/systems/world1-cine.js');
  const {WORLD1_ORDER}=await import('/systems/world1-rooms.js');
  const ctx=document.createElement('canvas').getContext('2d');
  const shots=['intro','bossIntro','bossDefeat','ending'].flatMap(id=>buildWorld1Scene(id));
  for(const hero of WORLD1_ORDER)shots.push(...buildWorld1Scene('roomEnter',hero),...buildWorld1Scene('awaken',hero));
  for(const [w,h] of [[320,740],[390,844],[844,390],[1440,900]])for(const shot of shots){
   const layout=world1CineTextLayout(ctx,shot,w,h);
   ctx.font='bold '+layout.titleSize+'px sans-serif';
   if(layout.titleLines.some(line=>ctx.measureText(line).width>layout.width+1)||layout.titleLines.length>2)throw Error('Title overflow: '+shot.title+' at '+w);
   if(layout.titleLines.join(' ')!==shot.title.trim())throw Error('Truncated title: '+shot.title);
   ctx.font=layout.bodySize+'px sans-serif';
   if(layout.lines.some(line=>ctx.measureText(line).width>layout.width+1))throw Error('Line overflow: '+shot.title);
   if(layout.lines.join(' ')!==shot.line.trim())throw Error('Truncated story: '+shot.title);
   if(layout.lines.length>(w<h?4:3))throw Error('Too many lines: '+shot.title);
  }
 });
 // Dragon has ordinary XP growth. Kilo intentionally requires four earned
 // instruments, so Ctrl+Z cannot bypass his authored growth gates.
 const start=await page.evaluate(()=>window.__OHANA_E2E.startWorld1('dragon'));
 assert.equal(start.roomId,'w1-dragon');assert.equal(start.world1Cine,'roomEnter');
 const button=page.locator('#world1-cine-next');
 await button.waitFor({state:'visible'});
 await page.waitForFunction(()=>document.querySelector('#world1-cine-next')?.getAttribute('aria-disabled')==='false');
 // Preserve the authored lesson rather than the obsolete plural spelling.
 const dragonLesson=await page.locator('#world1-cine-controls p').innerText();
 assert.match(dragonLesson,/\bbraseros?\b/i);
 assert.match(dragonLesson,/\b(?:brasa|cenizas|fuego)\b/i);
 const before=await page.evaluate(()=>window.__OHANA_E2E.state());
 await page.keyboard.press('j');await page.keyboard.down('d');
 await page.evaluate(()=>window.__OHANA_E2E.step(25));
 await page.keyboard.up('d');
 const frozen=await page.evaluate(()=>window.__OHANA_E2E.state());
 assert.equal(frozen.player.x,before.player.x);assert.equal(frozen.hp,before.hp);
 assert.equal(await page.locator('#hud').isVisible(),false,'story must not compete with HUD');
 await fs.mkdir('test-results/v501',{recursive:true});
 await page.screenshot({path:'test-results/v501/story-mobile.png'});
 for(let n=0;n<12&&(await page.evaluate(()=>window.__OHANA_E2E.state().world1Cine));n++){
  await page.waitForFunction(()=>document.querySelector('#world1-cine-next')?.getAttribute('aria-disabled')==='false');
  await button.tap();
 }
 await button.waitFor({state:'hidden'});
 assert.equal(await page.locator('#hud').isVisible(),true);
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'game');
 await page.keyboard.down('d');await page.evaluate(()=>window.__OHANA_E2E.step(20));await page.keyboard.up('d');
 assert.ok((await page.evaluate(()=>window.__OHANA_E2E.state().player.x))>before.player.x,'control returns after story');
 // Test the authored unlock message for each form using actual evolution code.
 for(const [evo,key,index] of [[1,'K',1],[2,'L',2],[3,'I',4],[4,'P',5]]){
  await page.locator('#game').focus();await page.keyboard.press('Control+z');
  await page.locator('#evo-stage.show .evo-skip').waitFor({state:'visible'});
  await page.locator('#evo-stage .evo-skip').click();
  await page.waitForFunction(()=>!document.querySelector('#evo-stage')?.classList.contains('show'));
  assert.equal(await page.evaluate(()=>window.__OHANA_E2E.state().evo),evo);
  const name=await page.locator('.ability-slot[data-index="'+index+'"] .name').innerText();
  const notice=await page.locator('#notification-container').innerText();
  assert.ok(notice.includes(key+' · '+name),notice);
  assert.ok(!notice.includes('U, supremo'));
 }

 const skip=page.locator('#world1-cine-skip');
 for(const [hero,opening,lesson,input] of [['stitcho',/nave descosida/i,/J.*plasma.*raíl.*K/i,'touch'],['chispin',/próximo trueno/i,/J corta los arcos.*K.*cruzarlos/i,'keyboard']]){
  const entry=await page.evaluate(id=>window.__OHANA_E2E.startWorld1(id),hero);
  assert.equal(entry.world1Cine,'roomEnter');
  assert.equal(entry.evo,0);
  await skip.waitFor({state:'visible'});
  await page.waitForFunction(()=>document.querySelector('#world1-cine-skip')?.getAttribute('aria-disabled')==='false');
  assert.match(await page.locator('#world1-cine-controls p').innerText(),opening);
  // The first click can reveal the current sentence rather than advance.
  const scene=page.locator('#world1-cine-controls');
  const openingKey=await scene.getAttribute('data-scene');
  for(let n=0;n<3&&(await scene.getAttribute('data-scene'))===openingKey;n++){
   await page.waitForFunction(()=>document.querySelector('#world1-cine-next')?.getAttribute('aria-disabled')==='false');
   const label=await button.innerText();
   await button.click();
   await page.waitForFunction(({key,label})=>{
    const root=document.querySelector('#world1-cine-controls');
    return root?.dataset.scene!==key||root.querySelector('#world1-cine-next')?.textContent!==label;
   },{key:openingKey,label});
  }
  await page.waitForFunction(key=>document.querySelector('#world1-cine-controls')?.dataset.scene!==key,openingKey);
  await page.waitForFunction(()=>document.querySelector('#world1-cine-next')?.getAttribute('aria-disabled')==='false');
  assert.match(await page.locator('#world1-cine-controls p').innerText(),lesson);
  assert.ok((await skip.boundingBox()).height>=44);
  if(input==='touch')await skip.tap();
  else {
   await button.focus();
   await page.keyboard.press('Tab');
   assert.equal(await page.evaluate(()=>document.activeElement?.id),'world1-cine-skip');
   await page.keyboard.press('Space');
  }
  await skip.waitFor({state:'hidden'});
  assert.equal(await page.evaluate(()=>window.__OHANA_E2E.state().world1Cine),null);
  assert.equal(await page.evaluate(()=>document.activeElement?.id),'game');
 }

 // The browser API is emulated here, with genuine simulation ticks handling button edges.
 await page.evaluate(()=>{
  const buttons=Array.from({length:16},()=>({pressed:false}));
  window.storyTestPad=buttons;
  buttons[1].pressed=true;
  Object.defineProperty(navigator,'getGamepads',{value:()=>[null,{connected:true,buttons,axes:[]}]});
  window.__OHANA_E2E.startWorld1('chispin');
 });
 await page.waitForFunction(()=>document.querySelector('#world1-cine-skip')?.getAttribute('aria-disabled')==='false');
 assert.equal(await page.evaluate(()=>window.__OHANA_E2E.state().world1Cine),'roomEnter','held Back does not dismiss an opening scene');
 await page.evaluate(()=>{
  window.storyTestPad[1].pressed=false;
  window.__OHANA_E2E.step(2);
  window.storyTestPad[1].pressed=true;
 });
 await skip.waitFor({state:'hidden'});
 assert.equal(await page.evaluate(()=>document.activeElement?.id),'game');
 assert.deepEqual(errors,[]);
 console.log('PASS V501 experience: chapter arrivals, touch and keyboard cinema controls, gamepad button edges, frozen gameplay, restored focus and K/L/I/P evolution notices.');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
