import assert from 'node:assert/strict';
import {ROSTER} from '../../characters/roster.js';
import {chromium,firefox,webkit} from 'playwright';
import {startServer} from './server.mjs';

const server=await startServer(0);
const engine=process.env.BROWSER_ENGINE||'chromium';
const failCanvas=process.env.CANVAS_FAULT!=='0';
const noMatchMedia=process.env.NO_MATCH_MEDIA==='1';
const reducedMotion=process.env.REDUCED_MOTION==='1';
const browser=await ({chromium,firefox,webkit}[engine]).launch(engine==='chromium'?{executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium'}:{});
try{
  const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:reducedMotion?'reduce':'no-preference'});
  await context.addInitScript(({failCanvas,noMatchMedia})=>{
    if(noMatchMedia)Object.defineProperty(window,'matchMedia',{configurable:true,value:undefined});
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      if(failCanvas&&this.classList.contains('atlas-welcome-sky'))return null;
      return getContext.call(this,type,...args);
    };
  },{failCanvas,noMatchMedia});
  const page=await context.newPage(),warnings=[];
  page.on('console',message=>{if(message.type()==='warning')warnings.push(message.text());});
  page.on('pageerror',error=>{throw error;});
  await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`);
  assert.equal(await page.locator('.startup-substatus').count(),0,'the secondary loading line must stay removed');
  assert.equal(await page.locator('.startup-dots,.startup-loading-dots').count(),0,'decorative loading dots must stay removed');
  await page.locator('.atlas-welcome .oi-enter').waitFor();
  if(failCanvas){
    await page.locator('.atlas-welcome.atlas-canvas-fallback').waitFor();
    assert.equal(await page.locator('.atlas-welcome-sky').evaluate(node=>getComputedStyle(node).visibility),'hidden');
    assert.match(await page.locator('.atlas-welcome').evaluate(node=>getComputedStyle(node,'::before').content),/""/);
  }else{
    await page.waitForFunction(()=>{const c=document.querySelector('.atlas-welcome-sky');return c?.width>0&&c?.height>0;});
    const first=await page.locator('.atlas-welcome-sky').evaluate(canvas=>canvas.toDataURL());
    await page.waitForTimeout(450);
    const second=await page.locator('.atlas-welcome-sky').evaluate(canvas=>canvas.toDataURL());
    if(reducedMotion)assert.equal(second,first,`${engine} should honor prefers-reduced-motion and keep the scene still`);
    else assert.notEqual(second,first,`${engine} welcome Canvas should animate instead of remaining frozen`);
  }
  await page.locator('.oi-enter').click();
  await page.locator('#hoku-atlas').waitFor();
  assert.equal(await page.locator('#chars-grid .char-card').count(),ROSTER.length);
  if(failCanvas)assert.ok(warnings.some(text=>text.includes('Canvas unavailable')),'expected a diagnostic warning for the fallback path');
  console.log(`PASS ${engine}: ${failCanvas?'Canvas failure CSS fallback':reducedMotion?'prefers-reduced-motion static scene':'welcome Canvas animation'}${noMatchMedia?' without matchMedia':''}; loading clutter is absent and character selection remains usable.`);
  await context.close();
}finally{
  await browser.close();
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
