import { chromium } from 'playwright';
import { startServer } from './server.mjs';
import assert from 'node:assert/strict';

const server = await startServer(0);
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_BIN || '/usr/bin/chromium' });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`, { waitUntil: 'networkidle' });
  await page.locator('.atlas-welcome .oi-enter').waitFor({ state: 'visible' });
  await page.locator('.atlas-welcome .oi-enter').click();
  await page.locator('#hoku-atlas').waitFor({ state: 'visible' });
  const stage = page.locator('#atlas-stage');
  await stage.waitFor({ state: 'visible' });
  await page.waitForFunction(() => {
    const canvas = document.querySelector('#atlas-stage');
    return canvas?.width > 0 && canvas?.height > 0 && canvas.dataset.paintedHero === 'kilo';
  });
  const hash = () => stage.evaluate(canvas => {
    const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
    let h = 2166136261;
    for (let i = 0; i < pixels.length; i++) h = Math.imul(h ^ pixels[i], 16777619);
    return h >>> 0;
  });
  const before = await hash();
  await page.waitForTimeout(450);
  const after = await hash();
  assert.notEqual(after, before, 'the selected hero stage should render different pixels across frames within 450 ms');
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ result: 'PASS', browser: 'Chromium (Playwright)', surface: 'Hoku Atlas selected-hero stage', frameWindowMs: 450, changedPixelHash: true, errors }));
} finally {
  await browser.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
