// Final access, initial balcony position and phase/HP are fixtures. Movement,
// platform landings, killing blow and film controls use production input.
import assert from'node:assert/strict';import fs from'node:fs/promises';import{chromium}from'playwright';import{startServer}from'./server.mjs';import{selectFinalFighter}from'./final-ritual-controls.mjs';
const server=await startServer(0),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium'}),dir='test-results/v700';
try{
 await fs.mkdir(dir,{recursive:true});const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`http://127.0.0.1:${server.address().port}/?e2e=1`);await page.locator('.oi-enter').click();
 await page.evaluate(async()=>{localStorage.clear();const{WORLD1_ORDER}=await import('/systems/world1-rooms.js');localStorage.setItem('ohana-w1-seals-v1',JSON.stringify(WORLD1_ORDER));localStorage.setItem('ohana-keepsakes-v1',JSON.stringify(WORLD1_ORDER));const e=window.__OHANA_E2E;e.startWorld1('kilo');e.manualClock(true);e.loadRoom('w1-final');e.setPlayer(7300,1000);e.step(5);});
 let sawIA=false;
 for(let i=0;i<25;i++){if(await page.locator('#final-hero-choice .fr-hero[data-hero="ia"]').count())sawIA=true;await selectFinalFighter(page,'kilo');await page.keyboard.press('Enter');const s=await page.evaluate(()=>{const e=window.__OHANA_E2E;e.setInvulnerable(600);return e.step(100);});if(s.boss&&!s.world1Cine&&!s.pendingWorld1Cine)break;}
 assert.ok(sawIA,'IA is available in the final fighter selector');
 const routes=await page.evaluate(async()=>{const{QUIMERA_ROUTES}=await import('/systems/quimera-arena.js');return QUIMERA_ROUTES.filter(p=>p.quimeraRoute.startsWith('sky-0'));});
 await page.evaluate(p=>{const e=window.__OHANA_E2E,s=e.state();e.setInvulnerable(600);e.setPlayer(p.x+20,p.y-s.player.h);e.step(4);},routes[0]);
 const landed=new Set();let state;await page.keyboard.down('d');try{for(let i=0;i<300;i++){state=await page.evaluate(()=>window.__OHANA_E2E.state());const p=state.player,under=routes.find(v=>p.x+p.w>v.x&&p.x<v.x+v.w&&Math.abs(p.y+p.h-v.y)<4);if(p.grounded&&under){landed.add(under.quimeraRoute);if(under.x+under.w-(p.x+p.w)<55)await page.keyboard.press('w');}state=await page.evaluate(()=>window.__OHANA_E2E.step(2));if(state.player.x>routes.at(-1).x+25)break;}}finally{await page.keyboard.up('d');}
 assert.ok(landed.size>=4,JSON.stringify({landed:[...landed],player:state.player}));assert.ok(state.player.x>routes.at(-1).x+25);assert.equal(state.runtimeFaults,0);assert.ok(!(await page.locator('body').innerText()).includes('A/D para avanzar y retroceder'));await page.screenshot({path:`${dir}/native-upper-route.png`});
 // Reach phase four via HP fixture, then finish with a real H hit.
 await page.evaluate(()=>{const e=window.__OHANA_E2E;e.setInvulnerable(600);e.setBossHp(400);e.step(440);});
 let killed=false;for(let i=0;i<20;i++){
  state=await page.evaluate(()=>{const e=window.__OHANA_E2E;e.setInvulnerable(600);return e.step(10);});if(state.boss?.vulnerable){await page.evaluate(()=>{const e=window.__OHANA_E2E,s=e.state();e.setBossHp(3);e.setPlayer(s.boss.x-s.player.w-16,1134-s.player.h);});await page.keyboard.press('d');await page.keyboard.press('h');state=await page.evaluate(()=>window.__OHANA_E2E.step(28));if(state.boss?.hp<=0||state.world1Cine==='bossDefeat'){killed=true;break;}}
 }
 assert.ok(killed,'native H delivers the final blow');state=await page.evaluate(()=>window.__OHANA_E2E.step(240));const seen=new Set();for(let i=0;i<35;i++){state=await page.evaluate(()=>window.__OHANA_E2E.step(45));if(state.world1Cine)seen.add(state.world1Cine);if(state.world1Cine==='ending'&&(await page.locator('#world1-cine-controls').getAttribute('data-scene'))==='ending::2')await page.screenshot({path:`${dir}/reencuentro-movil.png`});if(seen.has('ending')&&!state.world1Cine)break;await page.keyboard.press('Enter');}
 assert.ok(seen.has('bossDefeat'));assert.ok(seen.has('ending'));assert.equal(state.runtimeFaults,0);assert.deepEqual(errors,[]);await page.screenshot({path:`${dir}/native-ending.png`});
 const key='ohana-family-memory-v500';
 const earned=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 const finalButton=page.getByRole('button',{name:/Un lugar para ti/});
 await finalButton.tap();
 assert.deepEqual((await earned()).lights,[],'the native victory created the memory before any star is clicked');
 const stars=page.getByRole('navigation',{name:'Voces de la familia',exact:true}).getByRole('button');
 assert.equal(await stars.count(),12);
 for(const star of await stars.all())await star.tap();
 assert.match(await page.locator('.constellation-progress').textContent(),/12 \/ 12/);
 assert.equal(new Set((await earned()).lights).size,12);
 await page.screenshot({path:`${dir}/native-twelve-lights.png`});
 await page.reload();
 await page.locator('#ohana-intro.ready .oi-enter').tap();
 await page.locator('[data-atlas-dialog="settings"]').tap();
 await page.locator('#atlas-memory').tap();
 await page.locator('#family-constellation.open').waitFor();
 assert.match(await page.locator('.constellation-progress').textContent(),/12 \/ 12/);
 assert.deepEqual(errors,[]);
 await fs.writeFile(`${dir}/route-ending-validation.json`,JSON.stringify({landed:[...landed],nativeKillingBlow:killed,scenes:[...seen],savedLights:(await earned()).lights,runtimeFaults:state.runtimeFaults,errors,scope:'Final access, initial balcony position and phase/HP fixtures; native movement, H killing blow, ending films, twelve lights and reload.'},null,2));
 console.log('PASS V700: upper route, native H killing blow, ending films and twelve persisted constellation lights');
}finally{await browser.close();server.closeAllConnections();server.close();}
