// Family Bonds, played for real: a resonant companion answers Michi's
// reflection, then returning to Kilo's room the world greets the companion
// who answered there. Seeded saves follow the v503 compatibility-fixture
// pattern (legitimately sealed historical saves); every interaction after
// entry uses real keyboard controls (U duet, E interact, held D to walk).
// Engine: OHANA_BROWSER=chromium|firefox|webkit (default chromium).
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium, firefox, webkit} from 'playwright';
import {startServer} from './server.mjs';

const ENGINES = {chromium, firefox, webkit};
const engineName = process.env.OHANA_BROWSER || 'chromium';
assert.ok(ENGINES[engineName], `unknown OHANA_BROWSER=${engineName}`);
const OUT = 'test-results/family-bonds';
await fs.mkdir(OUT, {recursive: true});

const server = await startServer(0);
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
const state = page => page.evaluate(() => window.__OHANA_E2E.state());
// Advance through the mocked clock so rAF frames actually render (the
// synchronous E2E.step would move logic only and leave a black canvas).
const step = (page, n) => page.clock.runFor(n * 16);

// Offline sandbox: font CDNs never answer, and Playwright screenshots wait
// for them. Abort those two hosts in the harness only; the game falls back
// to its bundled/system fonts exactly as it would offline.
async function blockFontCDN(routeHost) {
  await routeHost.route('**fonts.googleapis.com**', r => r.abort());
  await routeHost.route('**fonts.gstatic.com**', r => r.abort());
}

async function shot(page, path) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await page.screenshot({path, animations: 'disabled', timeout: 20000});
      return;
    } catch (error) {
      if (attempt === 2) throw error;
    }
  }
}

async function settle(page) {
  for (let i = 0; i < 30; i++) {
    if (await page.locator('#evo-stage.show .evo-skip').count()) {
      await page.locator('#evo-stage .evo-skip').click();
      await step(page, 120);
      continue;
    }
    if (!(await state(page)).world1Cine) break;
    await page.keyboard.press('Enter');
    await step(page, 100);
  }
  await page.locator('#game').focus().catch(() => {});
}

try {
  browser = await ENGINES[engineName].launch(process.env.CHROMIUM_BIN && engineName === 'chromium' ? {executablePath: process.env.CHROMIUM_BIN} : {});

  // Act I — Michi: choose resonant companions and play the encounter live.
  {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await blockFontCDN(page);
    await page.clock.install({time: new Date('2026-10-27T12:00:00Z')});
    await page.clock.pauseAt(new Date('2026-10-27T12:00:01Z'));
    await page.goto(`${base}/?e2e=1`, {waitUntil: 'load'});
    await page.evaluate(() => {
      const e = window.__OHANA_E2E;
      e.startWorld1('cat');
      const save = JSON.parse(localStorage.getItem('ohana'));
      Object.assign(save, {id: 'cat', roomId: 'w1-cat', evo: 4, xp: 420, world1Seals: ['cat'], secrets: {'w1-cat': []}});
      localStorage.setItem('ohana', JSON.stringify(save));
      localStorage.removeItem('ohana.tmp');
      localStorage.setItem('ohana-resume', '1');
      e.startWorld1('cat');
      e.step(600);
    });
    await settle(page);
    let s = await state(page);
    assert.equal(s.hero, 'cat');
    assert.equal(s.world1.sealed, true);
    assert.equal(s.family.done, false, 'seeded return starts the encounter unplayed');
    assert.equal(s.family.step, 0);
    assert.ok(s.family.target, 'encounter target is exposed for navigation');

    const standAtTarget = async () => {
      const now = await state(page);
      await page.evaluate(([x, y]) => window.__OHANA_E2E.setPlayer(x, y),
        [now.family.target.x - now.player.w / 2, now.family.target.y - now.player.h]);
      await step(page, 20);
    };
    await standAtTarget();
    const invite = async ally => {
      await page.evaluate(a => window.__OHANA_E2E.selectUPartner('cat', a), ally);
      let now;
      for (let attempt = 0; attempt < 3; attempt++) {
        await page.keyboard.press('u');
        await step(page, 20);
        now = await state(page);
        if (now.assist === ally) break;
        await step(page, 400); // cooldown + guest lifetime, waited out as a player would
      }
      return now;
    };
    s = await invite('yomi');
    assert.equal(s.assist, 'yomi', `U summons the chosen companion Yomi (uPartner=${s.uPartner}, familyDuet=${JSON.stringify(s.familyDuet)})`);
    await page.keyboard.press('e');
    await step(page, 10);
    s = await state(page);
    assert.equal(s.family.step, 1, 'Yomi\u2019s resonant L (maw) completes the first gesture');
    await shot(page, `${OUT}/${engineName}-cat-step1.png`);

    await step(page, 700); // supreme cooldown + guest lifetime, waited out before inviting Nácar
    s = await invite('nacar');
    assert.equal(s.assist, 'nacar', `the authored companion answers the second gesture (uPartner=${s.uPartner}, familyDuet=${JSON.stringify(s.familyDuet)})`);
    await page.keyboard.press('e');
    await step(page, 60);
    s = await state(page);
    assert.equal(s.family.done, true);
    assert.equal(s.family.partner, 'nacar', 'the final answerer is the companion who is remembered');
    assert.match(s.objective?.action || '', /Nácar respondió aquí/, 'the Act II objective carries the family answer inside it');
    const memory = await page.evaluate(() => JSON.parse(localStorage.getItem('ohana-family-memory-v500') || 'null'));
    assert.equal(memory?.partners?.['family-reflection'], 'nacar', 'the answer persists in family memory');
    assert.ok((memory?.lights || []).includes('cat'), 'the constellation light persists with it');
    await shot(page, `${OUT}/${engineName}-cat-complete.png`);
    assert.deepEqual(errors, [], `cat act page errors: ${errors.join(' | ')}`);
    console.log(`PASS family-bonds cat encounter (${engineName}): resonant Yomi, authored Nácar, memory persisted`);
    await page.close();
  }

  // Act II — Kilo: return to a room that remembers who answered.
  {
    const context = await browser.newContext({viewport: {width: 1280, height: 900}});
    await context.addInitScript(() => {
      localStorage.setItem('ohana', JSON.stringify({
        v: 3, id: 'kilo', evo: 4, xp: 420, roomId: 'w1-kilo', visited: {'w1-kilo': true}, hp: 100,
        world1Seals: ['kilo'], secrets: {'w1-kilo': ['family:family-echo']}
      }));
      localStorage.setItem('ohana-family-memory-v500', JSON.stringify({
        v: 1, world: 1, hero: 'kilo', lights: ['kilo'], partners: {'family-echo': 'chispin'}
      }));
      localStorage.setItem('ohana-resume', '1');
    });
    await blockFontCDN(context);
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.clock.install({time: new Date('2026-10-27T12:00:00Z')});
    await page.clock.pauseAt(new Date('2026-10-27T12:00:01Z'));
    await page.goto(`${base}/?e2e=1`, {waitUntil: 'load'});
    await page.evaluate(() => {
      const e = window.__OHANA_E2E;
      e.startWorld1('kilo');
    });
    await step(page, 10);
    await shot(page, `${OUT}/${engineName}-kilo-return-entry.png`);
    await settle(page);
    let s = await state(page);
    assert.equal(s.hero, 'kilo');
    assert.equal(s.family.done, true);
    assert.equal(s.family.partner, 'chispin', 'the room remembers who answered before');
    assert.match(s.objective?.action || '', /Chispín respondió contigo/, 'the world greets the returning player by companion name');
    assert.equal(s.objective?.label, 'La nota bajo la arena');

    const x0 = s.player.x;
    await page.keyboard.down('d');
    for (let i = 0; i < 8; i++) await step(page, 15);
    await page.keyboard.up('d');
    s = await state(page);
    assert.ok(s.player.x > x0 + 40, `real held D walks Kilo east (${x0} -> ${s.player.x})`);
    await shot(page, `${OUT}/${engineName}-kilo-return.png`);
    assert.deepEqual(errors, [], `kilo act page errors: ${errors.join(' | ')}`);
    console.log(`PASS family-bonds kilo return (${engineName}): remembered Chispín, objective greeted, walked east with real keys`);
    await context.close();
  }
  console.log(`PASS family-bonds-return (${engineName})`);
} finally {
  await browser?.close();
  server.closeAllConnections?.();
  await new Promise(r => server.close(r));
}
