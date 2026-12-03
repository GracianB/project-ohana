// Isolated optional-route fixture. Teleporting sets up the approach only.
// The memory, opening, landing and reload all use the game entry points.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
import {advanceTerrainControls} from './authored-terrain-controls.mjs';

const server=await startServer(0);
const origin=`http://127.0.0.1:${server.address().port}/`;
const root=new URL('../../',import.meta.url);
const browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
try{
 const page=await browser.newPage({viewport:{width:1160,height:740},serviceWorkers:'block'}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route(origin+'**',async route=>{
  const path=new URL(route.request().url()).pathname;
  await route.fulfill({path:fileURLToPath(new URL(path==='/'?'index.html':'.'+path,root))});
 });
 await page.goto(origin+'?e2e=1');
 await page.waitForFunction(()=>window.__OHANA_E2E);
 await page.clock.install();
 await page.clock.pauseAt(new Date(Date.now()+1000));
 const read=()=>page.evaluate(()=>window.__OHANA_E2E.state());
 const step=async frames=>{await advanceTerrainControls(page,frames);await page.clock.runFor(16);return read();};
 await page.evaluate(()=>window.__OHANA_E2E.startWorld1('kilo'));
 let state=await step(600);
 for(let i=0;i<20&&state.world1Cine;i++){await page.keyboard.press('Enter');state=await step(100);}
 const position=(x,feet)=>page.evaluate(([x,feet])=>{
  const e=window.__OHANA_E2E,p=e.state().player;
  return e.setPlayer(x-p.w/2,feet-p.h);
 },[x,feet]);
 await position(5980,1134);state=await step(10);
 await page.keyboard.press('e');state=await step(2);
 const found=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('ohana'))?.secrets?.['w1-kilo']);
 assert.ok((await found())?.includes('w1-kilo-a1-pool'));
 assert.equal(state.world1.done,0,'the optional route cannot award chapter notes');
 await position(6084,970);
 for(let i=0;i<20;i++){
  state=await step(4);
  if(state.player.grounded&&Math.abs(state.player.y+state.player.h-1050)<3)break;
 }
 assert.equal(state.player.grounded,true);
 assert.ok(Math.abs(state.player.y+state.player.h-1050)<3,'normal gravity lands on the real lower lily');
 await fs.mkdir('test-results/v606',{recursive:true});
 await page.screenshot({path:'test-results/v606/kilo-a1-nenufares.png'});
 await page.reload({waitUntil:'domcontentloaded'});
 assert.ok((await found())?.includes('w1-kilo-a1-pool'),'the memory survives a real reload');
 assert.deepEqual(errors,[]);
 console.log('PASS the pool memory creates a solid lily and remains saved after reload');
}finally{
 await browser.close();
 server.closeAllConnections();
 await new Promise(resolve=>server.close(resolve));
}
