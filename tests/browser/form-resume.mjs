// Browser regression (rescue of PR #450, adapted to main's Michicornio
// identity and title picker): chosen start form, saved chapter recovery,
// owned-form Continue and in-game swap without XP loss.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium'});
const base='http://127.0.0.1:'+server.address().port+'/?e2e=1';
try{
  const context=await browser.newContext({viewport:{width:1280,height:900},serviceWorkers:'block'});
  const page=await context.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base,{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ohanaBoot==='ready');
  await page.evaluate(()=>{
    localStorage.setItem('ohana-w1-seals-v1',JSON.stringify(['kilo','stitcho','chispin','cat']));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ohanaBoot==='ready');
  await page.keyboard.press('Escape');
  await page.locator('.char-card[data-id="cat"]').click();
  await page.waitForFunction(()=>!document.getElementById('cat-form-picker')?.hidden);
  assert.equal(await page.locator('#cat-form-buttons [data-cat-form]').count(),5);
  await page.locator('#cat-form-buttons [data-cat-form="0"]').click();
  assert.match(await page.locator('#selected-hero-form').textContent(),/Cachorro Rebelde/);
  await page.locator('#btn-new').click();
  await page.waitForFunction(()=>window.__OHANA_E2E?.state().running===true);
  const baby=await page.evaluate(()=>window.__OHANA_E2E.state());
  assert.equal(baby.hero,'cat');assert.equal(baby.evo,0,'the saved seal must not force form 5 on a new run');

  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ohanaBoot==='ready');
  await page.keyboard.press('Escape');
  await page.evaluate(()=>{
    const save=JSON.parse(localStorage.getItem('ohana'));
    if(!save)throw new Error('The game did not create its checkpoint');
    Object.assign(save,{id:'cat',roomId:'w1-cat',evo:2,xp:160});
    delete save.maxEvo;
    localStorage.setItem('ohana',JSON.stringify(save));
    localStorage.removeItem('ohana.tmp');
  });
  await page.locator('#btn-continue').click();
  await page.waitForFunction(()=>window.__OHANA_E2E?.state().running===true);
  const restored=await page.evaluate(()=>window.__OHANA_E2E.state());
  assert.equal(restored.hero,'cat');
  assert.equal(restored.roomId,'w1-cat');
  assert.equal(restored.evo,2,'Continue must preserve the saved form instead of forcing form 5');
  assert.equal(restored.xp,160);

  // Owned-form Continue: pick form 1 in the title picker, resume same chapter/XP.
  await page.reload({waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>document.documentElement.dataset.ohanaBoot==='ready');
  await page.keyboard.press('Escape');
  await page.locator('.char-card[data-id="cat"]').click();
  await page.waitForFunction(()=>!document.getElementById('cat-form-picker')?.hidden);
  assert.equal(await page.locator('#cat-form-buttons [data-cat-form="2"]').getAttribute('data-resume-unlocked'),'true');
  assert.equal(await page.locator('#cat-form-buttons [data-cat-form="3"]').getAttribute('data-resume-unlocked'),'false');
  await page.locator('#cat-form-buttons [data-cat-form="1"]').click();
  assert.match(await page.locator('#btn-continue').textContent(),/Alas de Asfalto/);
  await page.locator('#btn-continue').click();
  await page.waitForFunction(()=>window.__OHANA_E2E?.state().running===true);
  const equipped=await page.evaluate(()=>window.__OHANA_E2E.state());
  assert.equal(equipped.hero,'cat');assert.equal(equipped.roomId,'w1-cat');
  assert.equal(equipped.evo,1,'chosen owned form must be equipped when continuing');
  assert.equal(equipped.xp,160,'changing equipped form cannot erase earned XP');
  await page.evaluate(()=>window.__OHANA_E2E.step(90));
  const afterTicks=await page.evaluate(()=>window.__OHANA_E2E.state());
  assert.equal(afterTicks.evo,1,'already-earned XP must not force an equipped older form to upgrade');
  assert.equal(afterTicks.xp,160);
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('ohana')).maxEvo),2);
  assert.equal(await page.locator('#owned-form-toggle').isVisible(),true);
  await page.locator('#owned-form-toggle').click();
  await page.locator('#owned-form-choices [data-owned-form="2"]').click();
  const reEquipped=await page.evaluate(()=>window.__OHANA_E2E.state());
  assert.equal(reEquipped.evo,2,'in-game switch restores the already owned form');
  assert.equal(reEquipped.xp,160);
  assert.equal(await page.locator('#owned-form-choices [data-owned-form="3"]').isDisabled(),true);

  assert.deepEqual(errors,[],'no uncaught browser errors');
  console.log('PASS form-resume: continue, owned form choice, in-game swap and XP persistence');
  await context.close();
}finally{
  await browser.close();
  server.closeAllConnections();
  await new Promise(resolve=>server.close(resolve));
}
