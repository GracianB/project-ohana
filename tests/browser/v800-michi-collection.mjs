// Continues the actual saved keyboard journey, never grants album items or echoes.
import assert from'node:assert/strict';import fs from'node:fs/promises';import{chromium}from'playwright';import{startServer}from'./server.mjs';import{collectMichiOnPage}from'./michi-collection-controls.mjs';
const server=await startServer(0),browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{}),out='test-results/v800';
try{
 const saved=JSON.parse(await fs.readFile(process.env.OHANA_MICHI_COLLECTION_RESUME||out+'/earned-boss-storage.json','utf8')),page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.addInitScript(items=>{if(localStorage.getItem('ohana'))return;for(const it of items)localStorage.setItem(it.name,it.value);},saved.origins[0].localStorage);
 await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`);await page.waitForFunction(()=>window.__OHANA_E2E);await page.evaluate(()=>window.__OHANA_E2E.manualClock());await page.locator('.atlas-resume').click();
 const {w,scenes}=await collectMichiOnPage(page,{out,resumeCanopy:!!process.env.OHANA_MICHI_COLLECTION_RESUME,verifyReloadExit:true});

 await fs.writeFile(out+'/collection.json',JSON.stringify({count:w.album.found.length,relic:w.album.relic,sealed:true,scenes:[...scenes],errors},null,2));assert.deepEqual(errors,[]);console.log('PASS native hundred memories, echoes, seal, ceremony and Continue');
}finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
