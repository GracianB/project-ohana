import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
const out='test-results/home/ocean-journal';
try{
 await fs.mkdir(out,{recursive:true});
 browser=await chromium.launch(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{});
 for(const [width,height] of [[1440,900],[390,844],[320,568]]){
  const c=await browser.newContext({viewport:{width,height},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'});
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto('http://127.0.0.1:'+server.address().port+'/?e2e=1');
  await p.locator('.atlas-welcome .oi-enter').click();
  const button=p.locator('.atlas-ocean-journal');
  assert.equal(await button.isVisible(),false);
  await p.locator('.char-card[data-id="nacar"]').click();
  await button.click();
  const dialog=p.locator('#atlas-ocean-journal-dialog');
  assert.equal(await dialog.isVisible(),true);
  assert.match(await dialog.innerText(),/Perlas · 0\/5/);
  assert.match(await dialog.innerText(),/Tras vencer a Anémona/);
  assert.match(await dialog.innerText(),/Aún no tienes una partida/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('ohana')),null);
  await dialog.getByRole('button',{name:'Cerrar bitácora'}).click();
  assert.equal(await dialog.isVisible(),false);
  // Explicit saved-progress fixture, not a claim of earned browser progression.
  const snapshot={v:3,id:'nacar',roomId:'w1-nacar',evo:2,hp:50,xp:180,
   world1Stations:{'w1-nacar':[0,1]},secrets:{'w1-nacar':['w1-nacar-discovery-bell','w1-nacar-discovery-course-kelp','w1-nacar-discovery-course-kelp-gold']},nacarTimes:{kelp:600}};
  await p.evaluate(s=>localStorage.setItem('ohana',JSON.stringify(s)),snapshot);
  const before=await p.evaluate(()=>localStorage.getItem('ohana'));
  await button.click();
  assert.match(await dialog.innerText(),/Perlas · 2\/5/);
  assert.match(await dialog.innerText(),/Ecos · 1\/7/);
  assert.match(await dialog.innerText(),/Oro · 10,0 s/);
  assert.match(await dialog.innerText(),/Tras vencer a Anémona/);
  assert.equal(await p.evaluate(()=>localStorage.getItem('ohana')),before);
  const layout=await dialog.evaluate(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom,scrollWidth:e.scrollWidth,clientWidth:e.clientWidth};});
  assert.ok(layout.left>=0&&layout.right<=width+1&&layout.top>=0&&layout.bottom<=height+1,JSON.stringify(layout));
  assert.ok(layout.scrollWidth<=layout.clientWidth+1,'journal horizontal overflow');
  await p.screenshot({path:out+'/'+width+'x'+height+'.png'});
  await dialog.getByRole('button',{name:'Cerrar bitácora'}).click();
  assert.equal(await p.locator('#hoku-atlas').getAttribute('data-hero'),'nacar');
  assert.deepEqual(errors,[]);await c.close();
 }
 console.log('Ocean journal: fresh and saved fixtures, three viewport checks, read-only state');
}finally{
 await browser?.close();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));
}
