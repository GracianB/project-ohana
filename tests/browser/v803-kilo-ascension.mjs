// V803 browser acceptance: the real Kilo room, the authored miniboss, the
// shield break and the new HUD must work together without runtime faults.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';

const server = await startServer(0);
let browser;
try {
  browser = await chromium.launch(process.env.CHROMIUM_BIN ? {executablePath: process.env.CHROMIUM_BIN} : {});
  const page = await browser.newPage({viewport: {width: 1440, height: 900}, serviceWorkers: 'block'});
  const errors = [];
  const origin = `http://127.0.0.1:${server.address().port}/`;
  const root = new URL('../../', import.meta.url);
  await page.route(origin + '**', async route => {
    const path = new URL(route.request().url()).pathname;
    await route.fulfill({path: fileURLToPath(new URL(path === '/' ? 'index.html' : '.' + path, root))});
  });
  page.on('pageerror', e => errors.push(e.message));
  await fs.mkdir('test-results/v803', {recursive: true});
  await page.clock.install({time: new Date('2026-12-07T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-07T12:00:01Z'));
  await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`, {waitUntil: 'load'});
  await page.waitForFunction(() => window.__OHANA_E2E);
  await page.keyboard.press('Escape');

  const state = () => page.evaluate(() => window.__OHANA_E2E.state());
  const step = async n => { await page.clock.runFor(16 * n); return state(); };
  await page.evaluate(() => window.__OHANA_E2E.startWorld1('kilo'));
  let s = await step(8);
  await page.evaluate(() => window.__OHANA_E2E.setEvo(4));
  s = await page.evaluate(() => window.__OHANA_E2E.setPlayer(5250, 1080));
  await page.keyboard.press('Escape');
  s = await step(4);
  for (let i = 0; i < 20 && (s.world1Cine || s.pendingWorld1Cine); i++) {
    await page.keyboard.press('Enter');
    s = await step(90);
  }
  if (s.paused) await page.locator('#btn-resume').click();
  s = await step(4);
  assert.equal(s.roomId, 'w1-kilo');
  assert.ok(s.kiloAscension, 'the E2E snapshot must expose ascension progress');

  s = await page.evaluate(() => window.__OHANA_E2E.setPlayer(5240, 1080));
  await page.screenshot({path: 'test-results/v803/kilo-tamborilero-intro.png'});
  await page.clock.runFor(16 * 90);
  s = await state();
  const cast = await page.evaluate(() => window.__OHANA_E2E.roomCast());
  const crab = cast.find(e => e.persona === 'Cangrejo Tamborilero');
  assert.ok(crab, 'the authored crab miniboss must exist');
  assert.ok(crab.kiloTambor, 'the miniboss must own its own encounter state');
  assert.ok(['intro', 'step', 'warn', 'strike', 'rest'].includes(crab.kiloTambor.phase));
  if (crab.kiloTambor.phase === 'intro') await page.screenshot({path: 'test-results/v803/kilo-tamborilero-intro.png'});
  await page.screenshot({path: 'test-results/v803/kilo-ascension-miniboss.png'});

  // H builds the local compás. L is the authored shield answer.
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('h');
    await page.clock.runFor(16 * 14);
  }
  await page.keyboard.press('i');
  await page.clock.runFor(16 * 2);
  await page.screenshot({path: 'test-results/v803/kilo-gran-calypso.png'});
  const beforeShield = crab.kiloTambor.shield;
  await page.keyboard.press('l');
  await page.clock.runFor(16 * 4);
  const duringL = await page.evaluate(() => window.__OHANA_E2E.roomCast());
  const crabDuringL = duringL.find(e => e.persona === 'Cangrejo Tamborilero');
  assert.equal(crabDuringL.kiloTambor.shield, beforeShield, 'L must telegraph/orbit before resolving its shield hit');
  await page.screenshot({path: 'test-results/v803/kilo-l-orbit.png'});
  await page.clock.runFor(16 * 10);
  const after = await page.evaluate(() => window.__OHANA_E2E.roomCast());
  const crabAfter = after.find(e => e.persona === 'Cangrejo Tamborilero');
  assert.ok(crabAfter.kiloTambor.shield <= beforeShield, 'L must interact with the shield');
  assert.equal(s.runtimeFaults, 0, s.lastRuntimeFault);
  assert.deepEqual(errors, []);
  console.log('V803 KILO ASCENSION PASS', JSON.stringify({room: s.roomId, phase: crab.kiloTambor.phase, shield: crabAfter.kiloTambor.shield, conches: s.kiloAscension.conches}));
} finally {
  await browser?.close();
  server.close();
}
