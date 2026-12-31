import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
try{
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  window.__testPad={connected:true,index:0,id:'OHANA fixture',axes:[0,0],buttons:Array.from({length:16},(_,i)=>({pressed:i===0}))};
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[window.__testPad]});
 });
 await page.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');
 await page.locator('.atlas-welcome .oi-enter').waitFor();
 const sample=async pressed=>{await page.evaluate(keys=>{window.__testPad.buttons=Array.from({length:16},(_,i)=>({pressed:keys.includes(i)}));},pressed);await page.waitForTimeout(220);};
 await page.waitForTimeout(400);
 assert.equal(await page.locator('.atlas-welcome').count(),1,'connected held A must not skip welcome');
 await sample([]);await sample([0]);
 await page.locator('#hoku-atlas').waitFor({state:'visible'});
 await page.waitForTimeout(400);assert.equal(await page.locator('#hoku-atlas').getAttribute('data-step'),'0');
 assert.equal(await page.evaluate(()=>document.body.classList.contains('playing')),false);
 await sample([]);
 await page.locator('[data-atlas-dialog="online"]').focus();await sample([0]);
 const dialog=page.locator('#atlas-online-dialog');await dialog.waitFor({state:'visible'});
 await sample([0]);assert.equal(await dialog.isVisible(),true);
 await sample([]);await sample([1,0]);assert.equal(await dialog.isVisible(),false);
 await sample([]);
 // Navigate native form controls: the locked forms must not be focus targets.
 await page.locator('.char-card[data-id="kilo"]').click();
 await page.locator('[data-atlas-step="2"]').click();
 await page.locator('[data-atlas-form="0"]').focus();await sample([15]);
 assert.equal(await page.evaluate(()=>document.activeElement?.dataset.atlasForm||null),null);
 assert.equal(await page.locator('#hoku-atlas').getAttribute('data-form'),'0');
 // Reconnect while holding A, with the actual begin button focused.
 await sample([]);await page.locator('#atlas-next').focus();
 await page.evaluate(()=>{window.__testPad.connected=false;});await page.waitForTimeout(220);
 await page.evaluate(()=>{window.__testPad.connected=true;window.__testPad.buttons[0].pressed=true;});
 await page.waitForTimeout(400);
 assert.equal(await page.evaluate(()=>document.body.classList.contains('playing')),false);
 await sample([]);await sample([0]);
 await page.waitForFunction(()=>document.body.classList.contains('playing'));
 assert.equal(await page.evaluate(()=>window.__OHANA_E2E.state().hero),'kilo');
 assert.deepEqual(errors,[]);
 await fs.mkdir('test-results/home/controller',{recursive:true});
 await fs.writeFile('test-results/home/controller/report.json',JSON.stringify({scope:'synthetic browser Gamepad API, real Atlas controls',heldWelcome:true,modalCancel:true,lockedForms:true,reconnect:true,actualStart:true,errors},null,2));
 console.log('PASS Atlas controller: neutral rearming, modal isolation, locked forms and real start');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
