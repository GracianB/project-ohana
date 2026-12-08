import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, devices } from 'playwright';
import { ROSTER } from '../../characters/roster.js';
const FAMILY_SIZE=12;
assert.equal(ROSTER.length,FAMILY_SIZE,'V803 roster contract');
const FAMILY_IDS=ROSTER.map(hero=>hero.id).sort();
import { startServer } from './server.mjs';
import { FIRST_CONTENTFUL_PAINT_MS, SIMULATION_STEP_BUDGET_MS } from '../../tools/performance-budgets.mjs';

const server = await startServer(0);
const base = 'http://127.0.0.1:'+server.address().port+'/';

async function auditPage(page, label) {
  const errors = [];
  page.on('pageerror', (e) => errors.push('pageerror: ' + (e.stack || e.message)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  page.on('requestfailed', (request) => errors.push('requestfailed: ' + request.url() + ' · ' + (request.failure()?.errorText || 'unknown')));
  page.on('response', (response) => { if (response.status() >= 400 && response.url().startsWith(base)) errors.push('response: ' + response.status() + ' ' + response.url()); });
  await page.goto(base + '?e2e=1', { waitUntil:'networkidle' });
  // Retain the archived family-film audit through its voluntary entry.
  await page.locator('[data-welcome="story"]').click();
  const titleIntroState = await page.evaluate(() => {
    const el = document.querySelector('#ohana-intro');
    const style = el ? getComputedStyle(el) : null;
    return {
      active: !!el?.classList.contains('show'),
      visible: !!style && style.display !== 'none' && style.visibility !== 'hidden',
      complete: document.body.classList.contains('intro-complete')
    };
  });
  assert.ok(titleIntroState.active && titleIntroState.visible, label + ': V45 comic family welcome no aparece');
  await page.waitForTimeout(1350);
  const heldOpening = await page.evaluate(() => ({
    complete:document.body.classList.contains('intro-complete'),
    mode:document.querySelector('#ohana-intro')?.dataset.openingMode || '',
    cast:Number(document.querySelector('#ohana-intro')?.dataset.v45Cast || 0),
    ready:document.querySelector('#ohana-intro')?.classList.contains('ready') || false
  }));
  assert.equal(heldOpening.complete, false, label + ': V45 avanza al carrusel sin acción del usuario');
  assert.equal(heldOpening.mode, 'family-welcome', label + ': modo de apertura V45 incorrecto');
  assert.equal(heldOpening.cast, FAMILY_SIZE, label + ': bienvenida no contiene los doce héroes');
  assert.equal(heldOpening.ready, true, label + ': CTA de entrada no se activa');
  // Real-browser opening audit: silhouettes must use measured art, all ten
  // must remain on-screen on the shared foreground promenade.
  const castAudit=await page.evaluate(()=>({
    width:innerWidth,
    fit:document.querySelector('#ohana-intro')?.dataset.openingFit,
    measured:Number(document.querySelector('#ohana-intro')?.dataset.openingMeasured||0),
    cast:window.__OHANA_WELCOME_CAST_AUDIT||[]
  }));
  assert.equal(castAudit.fit,'measured-silhouettes',label+': portada still uses obsolete generic hero scale');
  assert.equal(castAudit.cast.length,FAMILY_SIZE,label+': opening cast audit missing heroes');
  assert.deepEqual(castAudit.cast.map(hero=>hero.id).sort(),FAMILY_IDS,label+': opening cast identity mismatch');
  assert.ok(castAudit.measured>=FAMILY_SIZE-2,label+': visual calibration could not inspect most characters');
  const featuredCast=castAudit.cast.filter(hero=>hero.visible);
  assert.equal(featuredCast.length,FAMILY_SIZE,'V619 keeps the whole family visible around the featured story pair');
  assert.ok(featuredCast.every(hero=>hero.x-hero.paintedWidth/2>=-2&&hero.x+hero.paintedWidth/2<=castAudit.width+2),
    label+': character off the welcome stage');
  assert.ok(featuredCast.every(hero=>Number.isFinite(hero.paintedHeight)&&
    hero.paintedHeight>=hero.targetHeight*.33&&hero.paintedHeight<=hero.targetHeight*1.02),
    label+': visual character size remains disproportionate '+JSON.stringify(castAudit.cast));
  assert.equal(await page.locator('#ohana-intro').getAttribute('data-opening-staging'),'storybook-spotlight');
  assert.ok(castAudit.cast.every(hero=>hero.foot>0),'every actor has a grounded stage anchor');
  // V344 real browser: the Dragon micro-film must be a deterministic,
  // independently importable performance, not a frozen painted baby sprite.
  const dragonFilm=await page.evaluate(async()=>{
    const {dragonWelcomeBeat}=await import('/systems/intro-dragon-stage.js?e2e=v344');
    return {
      phases:[0.5,2.76,3.52,3.86,4.4].map(t=>dragonWelcomeBeat(t).phase),
      hasStageHook:typeof window.__OHANA_WELCOME_SET_FRAME==='function',
      livePhase:document.querySelector('#ohana-intro')?.dataset.dragonWelcomePhase||'',
      stageAlive:!!document.querySelector('#ohana-intro canvas')
    };
  });
  assert.deepEqual(dragonFilm.phases,['idle','inhale','sneeze','recoil','proud'],
    label+': Dragon acting director missing phases');
  assert.ok(dragonFilm.hasStageHook&&dragonFilm.stageAlive,
    label+': Dragon animated frame is not rendered in the actual intro Canvas');
  assert.ok(['idle','inhale','sneeze','recoil','proud'].includes(dragonFilm.livePhase));
  // V363: Michi's five real bodies stay alive even when the cat is not
  // directing her own scene. Real paws, tail roots and F4 feather shoulders.
  const michiFamily=await page.evaluate(async()=>{
    const {michiWelcomeBeat}=await import('/systems/intro-michi-stage.js?e2e=v363');
    const times=[1.0,2.08,6.0,8.45,12.2],keys=['melody','spark','chase','yomi','dino'];
    const beats=times.map(t=>michiWelcomeBeat(t)),el=document.querySelector('#ohana-intro');
    return {strength:beats.map((b,i)=>b[keys[i]]),
      quiet:beats.every(b=>b.phase==='idle'),
      reduced:michiWelcomeBeat(6,true).chase,
      canvas:!!el?.querySelector('canvas'),
      reaction:el?.dataset.michiFamilyReaction||''};
  });
  assert.ok(michiFamily.canvas&&michiFamily.quiet);
  assert.ok(michiFamily.strength.every(x=>x>.60),label+': Michi remains frozen after her own five beats');
  assert.equal(michiFamily.reduced,0);
  assert.ok(['rest','melody','spark','chase','yomi','dino'].includes(michiFamily.reaction));
  // V354: a living Dragon keeps acting after the introductory sneeze.
  const dragonFamily=await page.evaluate(async()=>{
    const {dragonWelcomeBeat}=await import('/systems/intro-dragon-stage.js?e2e=v354');
    const beats=[5.7,8.49,12.20].map(t=>dragonWelcomeBeat(t));
    return {names:['chase','ghost','dino'],strength:beats.map((b,i)=>b[['chase','ghost','dino'][i]]),
      quiet:beats.every(b=>b.phase==='idle'),
      reduced:dragonWelcomeBeat(8.49,true).ghost,
      live:document.querySelector('#ohana-intro')?.dataset.dragonFamilyReaction,
      original:document.querySelector('#ohana-intro')?.dataset.dragonWelcomeMotion};
  });
  assert.ok(dragonFamily.quiet, label+': family reactions must not overwrite the sneeze director');
  assert.ok(dragonFamily.strength.every(v=>v>.65),
    label+': Dragon must react separately to chase, ghost and Dino');
  assert.equal(dragonFamily.reduced,0);
  assert.ok(['rest','chase','ghost','dino'].includes(dragonFamily.live));
  assert.equal(dragonFamily.original,'full');
  // Dino's authored stage performance is independent of Dragon V344.
  const dinoFilm=await page.evaluate(async()=>{
    const {dinoWelcomeBeat}=await import('/systems/intro-dino-stage.js?e2e=v345');
    return {
      phases:[.7,10.8,11.4,11.8,12.19,12.79].map(t=>dinoWelcomeBeat(t).phase),
      livePhase:document.querySelector('#ohana-intro')?.dataset.dinoWelcomePhase||'',
      stageAlive:!!document.querySelector('#ohana-intro canvas')
    };
  });
  assert.deepEqual(dinoFilm.phases,
    ['idle','curious','brace','stomp','startled','delighted'],
    label+": Dino acting phases are not connected to the actual intro");
  assert.ok(dinoFilm.stageAlive&&
    ['idle','curious','brace','stomp','startled','delighted'].includes(dinoFilm.livePhase),
    label+': Dino animation must stay visible on the live welcome canvas');
  // V355 Dino's body breathes and interacts between its original stomp scenes.
  const dinoFamily=await page.evaluate(async()=>{
    const {dinoWelcomeBeat}=await import('/systems/intro-dino-stage.js?e2e=v355');
    const times=[.90,3.64,5.83], keys=['melody','dragon','chase'];
    const beats=times.map(t=>dinoWelcomeBeat(t));
    const el=document.querySelector('#ohana-intro');
    return {strength:beats.map((b,i)=>b[keys[i]]),
      quiet:beats.every(b=>b.phase==='idle'),still:dinoWelcomeBeat(.9,true).melody,
      stage:!!el?.querySelector('canvas'),reaction:el?.dataset.dinoFamilyReaction};
  });
  assert.ok(dinoFamily.stage&&dinoFamily.quiet);
  assert.ok(dinoFamily.strength.every(x=>x>.6),label+': Dino family interactions not directed');
  assert.equal(dinoFamily.still,0);
  assert.ok(['melody','dragon','chase','rest'].includes(dinoFamily.reaction));
  // V346: Frita is individually animated during the existing potato chase.
  const fritaFilm=await page.evaluate(async()=>{
    const {fritaWelcomeBeat}=await import('/systems/intro-frita-stage.js?e2e=v346');
    return {
      phases:[.7,4.55,5.16,5.77,6.23,6.75].map(t=>fritaWelcomeBeat(t).phase),
      livePhase:document.querySelector('#ohana-intro')?.dataset.fritaWelcomePhase||'',
      stageAlive:!!document.querySelector('#ohana-intro canvas')
    };
  });
  assert.deepEqual(fritaFilm.phases,
    ['idle','ready','dash','reach','wobble','triumph'],
    label+': Frita stage director must expose five clearly separate moments');
  assert.ok(fritaFilm.stageAlive&&
    ['idle','ready','dash','reach','wobble','triumph'].includes(fritaFilm.livePhase),
    label+': Frita performance must render inside the actual welcome canvas');
  // V356: actual fry anatomy reacts while idle, without free-floating salt.
  const fritaFamily=await page.evaluate(async()=>{
    const {fritaWelcomeBeat}=await import('/systems/intro-frita-stage.js?e2e=v356');
    const times=[.89,3.67,8.43],keys=['music','fire','spirit'];
    const beats=times.map(t=>fritaWelcomeBeat(t));
    const el=document.querySelector('#ohana-intro');
    return {strength:beats.map((b,i)=>b[keys[i]]),
      quiet:beats.every(b=>b.phase==='idle'),
      still:fritaWelcomeBeat(.89,true).music,
      connected:!!el?.querySelector('canvas'),
      current:el?.dataset.fritaFamilyReaction||''};
  });
  assert.ok(fritaFamily.quiet&&fritaFamily.connected);
  assert.ok(fritaFamily.strength.every(x=>x>.65),label+': Frita family scenes are lost');
  assert.equal(fritaFamily.still,0);
  assert.ok(['rest','music','fire','spirit'].includes(fritaFamily.current));
  // V347: verify independent Pizza acting alongside Frita's existing chase.
  const pizzaFilm=await page.evaluate(async()=>{
    const {pizzaWelcomeBeat}=await import('/systems/intro-pizza-stage.js?e2e=v347');
    return {
      phases:[.7,4.58,5.18,5.8,6.3,6.78].map(t=>pizzaWelcomeBeat(t).phase),
      livePhase:document.querySelector('#ohana-intro')?.dataset.pizzaWelcomePhase||'',
      stageAlive:!!document.querySelector('#ohana-intro canvas')
    };
  });
  assert.deepEqual(pizzaFilm.phases,
    ['idle','sniff','spring','stretch','catch','flourish'],
    label+': Pizza stage director must show five distinct moments');
  assert.ok(pizzaFilm.stageAlive&&
    ['idle','sniff','spring','stretch','catch','flourish'].includes(pizzaFilm.livePhase),
    label+': Pizza director must remain rendered within the live welcome canvas');
  // V357: the same connected Pizza slice responds to the rest of Hoku.
  const pizzaFamily=await page.evaluate(async()=>{
    const {pizzaWelcomeBeat}=await import('/systems/intro-pizza-stage.js?e2e=v357');
    const times=[.95,2.48,12.19],keys=['melody','spark','dino'];
    const beats=times.map(t=>pizzaWelcomeBeat(t));
    const el=document.querySelector('#ohana-intro');
    return {strength:beats.map((b,i)=>b[keys[i]]),
      quiet:beats.every(b=>b.phase==='idle'),still:pizzaWelcomeBeat(.95,true).melody,
      canvas:!!el?.querySelector('canvas'),reaction:el?.dataset.pizzaFamilyReaction};
  });
  assert.ok(pizzaFamily.quiet&&pizzaFamily.canvas);
  assert.ok(pizzaFamily.strength.every(v=>v>.65),label+': Pizza dough reacts outside food chase');
  assert.equal(pizzaFamily.still,0);
  assert.ok(['melody','spark','dino','rest'].includes(pizzaFamily.reaction));
  // V348: Yomi must never disappear from the stage while delivering
  // five distinct lantern moments inside the original Canvas renderer.
  const yomiFilm=await page.evaluate(async()=>{
    const {yomiWelcomeBeat}=await import('/systems/intro-yomi-stage.js?e2e=v348');
    const el=document.querySelector('#ohana-intro');
    return {
      phases:[.7,7.49,7.85,8.23,8.62,9.05].map(t=>yomiWelcomeBeat(t).phase),
      livePhase:el?.dataset.yomiWelcomePhase||'',
      alwaysVisible:el?.dataset.yomiWelcomeAlwaysVisible,
      stageAlive:!!el?.querySelector('canvas')
    };
  });
  assert.deepEqual(yomiFilm.phases,
    ['idle','listen','gather','reveal','startle','bow'],
    label+': Yomi must act with five distinct lantern beats');
  assert.equal(yomiFilm.alwaysVisible,'true',label+': Yomi unexpectedly invisible on stage');
  assert.ok(yomiFilm.stageAlive&&
    ['idle','listen','gather','reveal','startle','bow'].includes(yomiFilm.livePhase),
    label+': Yomi acting director disconnected from intro Canvas');
  // V358: the real paper-lantern body also acts while other stars play.
  const yomiFamily=await page.evaluate(async()=>{
    const {yomiWelcomeBeat}=await import('/systems/intro-yomi-stage.js?e2e=v358');
    const times=[1.02,2.16,12.20],keys=['melody','spark','dino'];
    const beats=times.map(t=>yomiWelcomeBeat(t));
    const el=document.querySelector('#ohana-intro');
    return {strength:beats.map((b,i)=>b[keys[i]]),
      quiet:beats.every(b=>b.phase==='idle'),
      reduced:yomiWelcomeBeat(2.16,true).spark,
      stage:!!el?.querySelector('canvas'),
      reaction:el?.dataset.yomiFamilyReaction||'',
      visible:el?.dataset.yomiWelcomeAlwaysVisible};
  });
  assert.ok(yomiFamily.quiet&&yomiFamily.stage);
  assert.ok(yomiFamily.strength.every(x=>x>.62),label+': Yomi lacks living lantern reactions');
  assert.equal(yomiFamily.reduced,0);
  assert.equal(yomiFamily.visible,'true');
  assert.ok(['rest','melody','spark','dino'].includes(yomiFamily.reaction));
  // V349: Cuerno evolves from living horn (no imaginary legs) to four-hoof
  // foal and winged guardian. Intro phase read from real rendered stage.
  const cuernoFilm=await page.evaluate(async()=>{
    const {cuernoWelcomeBeat}=await import('/systems/intro-cuerno-stage.js?e2e=v349');
    const el=document.querySelector('#ohana-intro');
    return {
      phases:[.5,9.44,9.81,10.13,10.46,10.84].map(t=>cuernoWelcomeBeat(t).phase),
      livePhase:el?.dataset.cuernoWelcomePhase||'',
      stageAlive:!!el?.querySelector('canvas')
    };
  });
  assert.deepEqual(cuernoFilm.phases,
    ['idle','wonder','tiptoe','aurora','surprise','bow'],
    label+': Cuerno needs five unique character beats');
  assert.ok(cuernoFilm.stageAlive&&
    ['idle','wonder','tiptoe','aurora','surprise','bow'].includes(cuernoFilm.livePhase),
    label+': Cuerno scene must render in the real welcome Canvas');
  // V359: a sentient horn NEVER grows limbs; adults keep four original hooves.
  const cuernoFamily=await page.evaluate(async()=>{
    const {cuernoWelcomeBeat}=await import('/systems/intro-cuerno-stage.js?e2e=v359');
    const times=[1.15,3.8,8.50],keys=['melody','dragon','yomi'];
    const frames=times.map(t=>cuernoWelcomeBeat(t));
    const el=document.querySelector('#ohana-intro');
    return {strength:frames.map((b,i)=>b[keys[i]]),
      quiet:frames.every(b=>b.phase==='idle'),
      still:cuernoWelcomeBeat(3.8,true).dragon,
      visible:!!el?.querySelector('canvas'),
      family:el?.dataset.cuernoFamilyReaction||''};
  });
  assert.ok(cuernoFamily.visible&&cuernoFamily.quiet);
  assert.ok(cuernoFamily.strength.every(x=>x>.65),
    label+': Cuerno needs the connected anatomy during the quiet scenes');
  assert.equal(cuernoFamily.still,0);
  assert.ok(['rest','melody','dragon','yomi'].includes(cuernoFamily.family));
  // V350: Kilo acts with the real hand-held ukulele, not a pollen-only sprite.
  const kiloFilm=await page.evaluate(async()=>{
    const {kiloWelcomeBeat}=await import('/systems/intro-kilo-stage.js?e2e=v350');
    const el=document.querySelector('#ohana-intro');
    return {
      phases:[.03,.33,.71,1.09,1.47,1.87].map(t=>kiloWelcomeBeat(t).phase),
      livePhase:el?.dataset.kiloWelcomePhase||'',
      stageAlive:!!el?.querySelector('canvas')
    };
  });
  assert.deepEqual(kiloFilm.phases,
    ['idle','listen','strum','bloom','surprise','finale'],
    label+': Kilo must play five distinct musical and flower scenes');
  assert.ok(kiloFilm.stageAlive&&
    ['idle','listen','strum','bloom','surprise','finale'].includes(kiloFilm.livePhase),
    label+': Kilo living rig not shown on the actual intro Canvas');
  // V360: Kilo's actual IK hands, five outfits and breathing belly respond
  // to family activity throughout the entire film, without a combat cast.
  const kiloFamily=await page.evaluate(async()=>{
    const {kiloWelcomeBeat}=await import('/systems/intro-kilo-stage.js?e2e=v360');
    const times=[3.67,5.72,8.45,12.2],keys=['dragon','chase','yomi','dino'];
    const beats=times.map(t=>kiloWelcomeBeat(t));
    const root=document.querySelector('#ohana-intro');
    return {strength:beats.map((b,i)=>b[keys[i]]),
      quiet:beats.every(b=>b.phase==='idle'),
      still:kiloWelcomeBeat(8.45,true).yomi,
      canvas:!!root?.querySelector('canvas'),family:root?.dataset.kiloFamilyReaction||'',
      motion:root?.dataset.kiloWelcomeMotion||''};
  });
  assert.ok(kiloFamily.quiet&&kiloFamily.canvas,label+': original Kilo stage missing');
  assert.ok(kiloFamily.strength.every(x=>x>.75),label+': Kilo stops interacting after musical intro');
  assert.equal(kiloFamily.still,0);
  assert.ok(['rest','dragon','chase','yomi','dino'].includes(kiloFamily.family));
  assert.equal(kiloFamily.motion,'full');
  // V351: five independently acted Stitcho frames in the ten-hero Canvas.
  const stitchoFilm=await page.evaluate(async()=>{
    const {stitchoWelcomeBeat}=await import('/systems/intro-stitcho-stage.js?e2e=v351');
    const el=document.querySelector('#ohana-intro');
    return {
      phases:[0,.42,.86,1.27,1.97,2.68].map(t=>stitchoWelcomeBeat(t).phase),
      livePhase:el?.dataset.stitchoWelcomePhase||'',
      stageAlive:!!el?.querySelector('canvas'),
      motion:el?.dataset.stitchoWelcomeMotion||''
    };
  });
  assert.deepEqual(stitchoFilm.phases,['idle','scout','taunt','curl','shock','swagger'],
    label+': Stitcho must perform five connected anatomical acts, not default attack');
  assert.ok(stitchoFilm.stageAlive&&
    ['idle','scout','taunt','curl','shock','swagger'].includes(stitchoFilm.livePhase),
    label+": Stitcho's original Canvas figure is disconnected from the intro");
  assert.equal(stitchoFilm.motion,'full',label+': unexpected reduced-motion Stitcho stage');
  // V361: alien egg, real shoulder roots and antennae react for fourteen seconds.
  const stitchoFamily=await page.evaluate(async()=>{
    const {stitchoWelcomeBeat}=await import('/systems/intro-stitcho-stage.js?e2e=v361');
    const at=[3.70,5.72,8.45,12.2],keys=['dragon','chase','yomi','dino'];
    const beats=at.map(t=>stitchoWelcomeBeat(t)),root=document.querySelector('#ohana-intro');
    return {strength:beats.map((b,i)=>b[keys[i]]),quiet:beats.every(b=>b.phase==='idle'),
      still:stitchoWelcomeBeat(3.7,true).dragon,
      canvas:!!root?.querySelector('canvas'),
      reaction:root?.dataset.stitchoFamilyReaction||'',
      motion:root?.dataset.stitchoWelcomeMotion||''};
  });
  assert.ok(stitchoFamily.canvas&&stitchoFamily.quiet);
  assert.ok(stitchoFamily.strength.every(x=>x>.72),label+': Stitcho disappears after the prank');
  assert.equal(stitchoFamily.still,0);
  assert.ok(['rest','dragon','chase','yomi','dino'].includes(stitchoFamily.reaction));
  assert.equal(stitchoFamily.motion,'full');
  // V352: Chispin's five independent gestures use its original live body.
  const chispinFilm=await page.evaluate(async()=>{
    const {chispinWelcomeBeat}=await import('/systems/intro-chispin-stage.js?e2e=v352');
    const el=document.querySelector('#ohana-intro');
    return {
      phases:[.01,.42,.90,1.72,2.35,2.97].map(t=>chispinWelcomeBeat(t).phase),
      livePhase:el?.dataset.chispinWelcomePhase||'',
      motion:el?.dataset.chispinWelcomeMotion||'',
      stageAlive:!!el?.querySelector('canvas')
    };
  });
  assert.deepEqual(chispinFilm.phases,['idle','sniff','prank','charge','hiccup','cloud'],
    label+': Chispin needs five living forms and mini-storm gestures');
  assert.ok(chispinFilm.stageAlive&&
    ['idle','sniff','prank','charge','hiccup','cloud'].includes(chispinFilm.livePhase),
    label+': Chispin original spring rig is disconnected from actual welcome');
  assert.equal(chispinFilm.motion,'full',label+': Chispin unexpectedly reduced-motion');
  // V362: the original ear/gill and spring-tail rig remains alive in idle slots.
  const chispinFamily=await page.evaluate(async()=>{
    const {chispinWelcomeBeat}=await import('/systems/intro-chispin-stage.js?e2e=v362');
    const at=[3.72,5.75,8.5,12.2],keys=['dragon','chase','yomi','dino'];
    const beats=at.map(t=>chispinWelcomeBeat(t)),root=document.querySelector('#ohana-intro');
    return {strength:beats.map((b,i)=>b[keys[i]]),
      quiet:beats.every(b=>b.phase==='idle'),
      reduced:chispinWelcomeBeat(3.72,true).dragon,
      painted:!!root?.querySelector('canvas'),
      reaction:root?.dataset.chispinFamilyReaction||''};
  });
  assert.ok(chispinFamily.painted&&chispinFamily.quiet);
  assert.ok(chispinFamily.strength.every(v=>v>.72),
    label+': original Chispin spring tail does not react during other acts');
  assert.equal(chispinFamily.reduced,0);
  assert.ok(['rest','dragon','chase','yomi','dino'].includes(chispinFamily.reaction));
  // V353 Michi judges everyone with authentic kitten/cloud/moon/guardian poses.
  const michiFilm=await page.evaluate(async()=>{
    const {michiWelcomeBeat}=await import('/systems/intro-michi-stage.js?e2e=v353');
    const el=document.querySelector('#ohana-intro');
    return {
      phases:[.1,3.32,3.78,4.2,4.65,5.14].map(t=>michiWelcomeBeat(t).phase),
      livePhase:el?.dataset.michiWelcomePhase||'',
      motion:el?.dataset.michiWelcomeMotion||'',
      stageAlive:!!el?.querySelector('canvas')
    };
  });
  assert.deepEqual(michiFilm.phases,['idle','inspect','sideeye','groom','flick','purr'],
    label+': Michi must inspect, judge, groom, flick and purr');
  assert.ok(michiFilm.stageAlive&&
    ['idle','inspect','sideeye','groom','flick','purr'].includes(michiFilm.livePhase),
    label+': Michi original cat rig disconnected from welcome Canvas');
  assert.equal(michiFilm.motion,'full',label+': Michi unexpectedly reduced-motion');
  const gameSource = await page.evaluate(async () => {
    const response = await fetch('/game.js?v=ohana-230', { cache:'no-store' });
    return { ok: response.ok, status: response.status, source: await response.text() };
  });
  assert.equal(gameSource.ok, true, label + ': game.js no servido por el servidor');
  assert.equal(gameSource.status, 200, label + ': game.js HTTP inválido');
  assert.match(gameSource.source, /CombatFX,\s*combatTier/, label + ': game.js servido no contiene combatTier');
  await page.locator('#ohana-intro .oi-enter').click();
  await page.locator('#ohana-intro').waitFor({ state:'detached', timeout:2500 }).catch(() => {});
  await page.waitForSelector('#atlas-next', { state:'visible', timeout:2500 });
  const titleLayout = await page.evaluate(() => {
    const rect = (selector) => {
      const r = document.querySelector(selector)?.getBoundingClientRect();
      return r ? { left:r.left, top:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height } : null;
    };
    const cards = [...document.querySelectorAll('#chars-grid .char-card')];
    const visibleCards = cards.filter((card) => {
      const box = card.getBoundingClientRect();
      const style = getComputedStyle(card);
      return style.display !== 'none' && style.visibility !== 'hidden' && box.width > 2 && box.height > 2;
    });
    const selected = rect('#chars-grid .char-card.selected');
    const title = rect('.atlas-header');
    const hero = rect('.atlas-stage-wrap');
    const controls = rect('.atlas-confirm');
    const dossier = rect('.atlas-choice');
    const camp = rect('#hoku-atlas');
    const menu = rect('#char-select');
    const center = (box) => box ? box.left + box.width / 2 : NaN;
    return {
      visibleCards: visibleCards.map((card) => card.dataset.id),
      selected, title, hero, controls, dossier, menu, camp,
      selectedCenter: center(selected),
      titleCenter: center(title),
      viewport: { width: innerWidth, height: innerHeight },
      scrollWidth: document.documentElement.scrollWidth,
      scrollHeight: document.documentElement.scrollHeight,
      introComplete: document.body.classList.contains('intro-complete'),
      atriumOn: document.querySelector('#char-select')?.classList.contains('atrium-on') || false
    };
  });
  assert.equal(titleLayout.introComplete, true, label + ': intro no entrega el menú');
  assert.deepEqual(titleLayout.visibleCards.sort(),FAMILY_IDS,label+': selector must contain all twelve heroes');
  assert.ok(titleLayout.selected.left >= -2 && titleLayout.selected.right <= titleLayout.viewport.width + 2, label + ': personaje seleccionado fuera del panel');
  assert.ok(titleLayout.title.left >= -2 && titleLayout.title.right <= titleLayout.viewport.width + 2, label + ': cabecera fuera del viewport');
  assert.ok(titleLayout.title.top < titleLayout.hero.top + titleLayout.hero.height * 0.35, label + ': título cae dentro del carrusel');
  assert.ok(titleLayout.controls.top > titleLayout.title.bottom, label + ': controles invaden la cabecera');
  if (titleLayout.camp) assert.ok(titleLayout.hero.top >= titleLayout.camp.top && titleLayout.hero.bottom <= titleLayout.camp.bottom+2,label+': casting rails must sit inside the new stage');
  // On narrow screens the choice panel deliberately scrolls beneath a sticky confirmation.
  if(titleLayout.viewport.width>640)assert.ok(titleLayout.dossier.bottom <= titleLayout.controls.top + 12, label + ': dossier invade los controles');
  assert.ok(titleLayout.scrollWidth <= titleLayout.viewport.width + 2, label + ': portada desborda horizontalmente');
  // V100 Especial: all ten portraits are visible whether Atrium exists or not.
  // while using filter-free Canvas and a low-frequency effects layer.
  if (label === 'desktop' && titleLayout.atriumOn) {
    await page.waitForTimeout(600);
    const atriumAudit=await page.evaluate(()=>{
      const all=[...document.querySelectorAll('#chars-grid .char-card')];
      const live=all.filter(el=>getComputedStyle(el).display!=='none');
      const accessible=all.filter(el=>el.getAttribute('aria-hidden')==='false');
      const rendered=live.filter(el=>{
        const cv=el.querySelector('canvas');
        return cv && cv.width>1 && cv.height>1;
      });
      const selected=document.querySelector('#chars-grid .char-card.selected');
      const cv=selected?.querySelector('canvas');
      return {live:live.length,accessible:accessible.length,rendered:rendered.length,
        filter:selected?getComputedStyle(selected).filter:'',
        canvasFilter:cv?getComputedStyle(cv).filter:''};
    });
    assert.deepEqual([atriumAudit.live,atriumAudit.accessible,atriumAudit.rendered],
      [FAMILY_SIZE,FAMILY_SIZE,FAMILY_SIZE], label+': Atrium twelve-hero rendering mismatch '+JSON.stringify(atriumAudit));
    assert.equal(atriumAudit.filter,'none',label+': Atrium legacy filter still active');
    assert.equal(atriumAudit.canvasFilter,'none',label+': Atrium Canvas filter still active');
  }
  // V81: real browser stress test. Cycle every hero and verify GPU backing
  // stores, computed CSS and ARIA stay in sync after fast navigation.
  if (label === 'desktop') {
    for (let turn=0;turn<FAMILY_SIZE;turn++) await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(200);
    const carouselAudit=await page.evaluate(()=>{
      const all=[...document.querySelectorAll('#chars-grid .char-card')];
      const displayed=all.filter(card=>{
        const st=getComputedStyle(card);
        return st.display!=='none'&&st.visibility!=='hidden';
      });
      const accessible=all.filter(card=>card.getAttribute('aria-hidden')==='false');
      const offscreen=all.filter(card=>card.getAttribute('aria-hidden')==='true');
      const oversized=offscreen.filter(card=>{
        const cv=card.querySelector('canvas');
        return cv&&(cv.width>1||cv.height>1);
      });
      const selected=document.querySelector('#chars-grid .char-card.selected');
      const cv=selected?.querySelector('canvas');
      return {
        displayed:displayed.length,accessible:accessible.length,
        offscreenBuffers:oversized.length,
        selected:selected?.dataset.id,
        selectedPixels:cv?.width*cv?.height||0,
        canvasFilter:cv?getComputedStyle(cv).filter:'',
        cardFilter:selected?getComputedStyle(selected).filter:'',
        staticBackdrop:(()=>{const fx=document.querySelector('#title-fx');return fx ? fx.getClientRects().length===0 : true})()
      };
    });
    assert.deepEqual(
      [carouselAudit.displayed,carouselAudit.accessible,carouselAudit.offscreenBuffers],
      [FAMILY_SIZE,FAMILY_SIZE,0],label+': twelve-hero render/ARIA/GPU mismatch: '+JSON.stringify(carouselAudit));
    assert.equal(carouselAudit.selected,'kilo',label+': carousel does not wrap back to Kilo');
    assert.ok(carouselAudit.selectedPixels>1000,label+': selected portrait lost backing canvas');
    assert.equal(carouselAudit.canvasFilter,'none',label+': legacy CSS reenabled costly Canvas filter');
    assert.equal(carouselAudit.cardFilter,'none',label+': legacy CSS reenabled costly card filter');
    assert.equal(carouselAudit.staticBackdrop,true,label+': fondo Canvas sigue consumiendo GPU');
  }
  // V100.2: a real visitor can open, read and close all ten album chapters.
  await page.locator('[data-atlas-action="album"]').click();
  assert.equal(await page.locator('#festival-album').getAttribute('aria-hidden'), 'false', label + ': album inaccessible');
  assert.equal(await page.locator('#festival-album .festival-chapter').count(), 10, label + ': ten-world album missing');
  assert.equal(await page.locator('#festival-album li').count(), 100, label + ': a hundred discoveries not rendered');
  // V101: ten navigable worlds, but only one chapter in view. Nothing is lost.
  assert.equal(await page.locator('#festival-album [data-festival-chapter]').count(),10,label + ': chapter navigation missing');
  assert.equal(await page.locator('#festival-album .festival-chapter.active').count(),1,label + ': chapter layout not focused');
  await page.locator('#festival-album [data-festival-chapter="beach"]').click();
  assert.equal(await page.locator('#festival-album [data-festival-chapter="beach"]').getAttribute('aria-pressed'),'true',label + ': chapter click ignored');
  assert.equal(await page.locator('#festival-album [data-festival-room="beach"]').getAttribute('aria-hidden'),'false',label + ': active chapter inaccessible');
  assert.equal(await page.locator('#festival-album [data-festival-room="hub"]').getAttribute('aria-hidden'),'true',label + ': inactive chapter still read');
  await page.locator('#festival-album .festival-close').click();
  await page.evaluate(async()=>{const {FestivalMoment}=await import('./systems/v101-milestones.js');FestivalMoment.show('hub',{replay:true});});
  await page.locator('#festival-milestone.show').waitFor({state:'visible',timeout:1200});
  assert.match(await page.locator('#festival-milestone .festival-milestone-name').innerText(),/EL CLARO FLORECE/,label + ': unique world celebration not rendered');
  await page.locator('#festival-milestone .festival-milestone-close').click();
  assert.equal(await page.locator('#festival-milestone').getAttribute('aria-hidden'),'true',label + ': world celebration does not close');
  assert.equal(await page.locator('#festival-album').getAttribute('aria-hidden'), 'true', label + ': album does not close');
  const moduleProbe = await page.evaluate(async () => {
    const paths = [
      '/characters/rig.js',
      '/characters/draw.js',
      '/characters/art/index.js',
      '/characters/art/kilo.js',
      '/characters/art/stitcho.js',
      '/characters/art/chispin.js',
      '/characters/art/cat.js',
      '/characters/art/dragon.js',
      '/characters/art/dino.js',
      '/characters/art/frita.js',
      '/characters/art/pizza.js',
      '/characters/art/yomi.js',
      '/characters/art/cuerno.js',
      '/characters/sprites.js',
      '/characters/look.js',
      '/systems/abilities.js',
      '/systems/hero-mastery.js',
      '/engine/input.js'
    ];
    const results = [];
    for (const path of paths) {
      try {
        await import(path + '?probe=1');
        results.push({ path, ok: true });
      } catch (error) {
        let parse = null;
        try {
          const response = await fetch(path + '?source-probe=1', { cache: 'no-store' });
          const source = await response.text();
          const normalized = source
            .replace(/^import[^;]+;\\s*$/gm, '')
            .replace(/\\bexport\\s+(?=(const|let|var|function|class))/g, '');
          new Function(normalized);
        } catch (parseError) {
          parse = { message: parseError?.message || String(parseError), stack: parseError?.stack || '' };
        }
        results.push({ path, ok: false, message: error?.message || String(error), stack: error?.stack || '', parse });
      }
    }
    return results;
  });
  const failedModules = moduleProbe.filter((item) => !item.ok);
  if (failedModules.length) {
    throw new Error(label + ': module probe failed\n' + failedModules.map((item) => item.path + ' · ' + item.message + '\n' + item.stack).join('\n'));
  }
  const sw = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return { supported:false };
    const reg = await navigator.serviceWorker.ready;
    return { supported:true, active:!!reg.active, scope:reg.scope };
  });
  assert.ok(sw.supported, label + ': Service Worker no soportado');
  assert.ok(sw.active, label + ': Service Worker no activo');
  assert.ok(sw.scope.endsWith('/'), label + ': scope PWA incorrecto');
  await page.waitForTimeout(700);
  for(let step=0;step<3;step++)await page.locator('#atlas-next').click();
  // The public game now starts in World 1. This historical end-to-end suite
  // explicitly audits the original Claro/Festival/Mundo 2 mechanics; use the
  // E2E-only legacy entry rather than silently changing public progression.
  const legacyStart=await page.evaluate(()=>window.__OHANA_E2E.start('kilo'));
  assert.equal(legacyStart.roomId,'hub',label+': legacy Claro must be entered only by test harness');
  await page.waitForTimeout(800);
  if (errors.length) throw new Error(label + ': runtime errors before visual audit\n' + errors.join('\n'));

  // V100.2: a playable collectible must affect the actual world and album.
  const foundMoment = await page.evaluate(async () => {
    const { Festival } = await import('/systems/v1002-festival.js');
    const before = Festival.snapshot();
    const first = before.items[0];
    if (!first) throw new Error('festival not initialized on entering Claro');
    const api = window.__OHANA_E2E;
    api.setInvulnerable(200);
    api.setPlayer(first.x-16,first.y-22);
    api.step(8);
    const after = Festival.snapshot();
    const { LivingMemories } = await import('/systems/v102-living-memories.js');
    const living=LivingMemories.snapshot(Festival.tickN);
    return {before:before.found,after:after.found,remainingBefore:before.remaining,remainingAfter:after.remaining,toast:document.getElementById('festival-toast')?.classList.contains('show'),living:living.active,sceneCount:living.total};
  });
  assert.equal(foundMoment.after,foundMoment.before+1,label+': collectible not picked up '+JSON.stringify(foundMoment));
  assert.ok(foundMoment.sceneCount>=1 && foundMoment.living.some(id=>id.startsWith('hub-')),label+': V102 first original-world pickup has no authored animation '+JSON.stringify(foundMoment));
  assert.equal(foundMoment.remainingAfter,foundMoment.remainingBefore-1,label+': collectible not removed');
  assert.equal(foundMoment.toast,true,label+': collection reward not displayed');

  // V106 museum: only previously earned memories are replayable.
  await page.locator('#play-options summary').click();await page.locator('[data-play-action="btn-festival"]').click();
  const museumEntry=page.locator('#festival-album [data-festival-memory="hub-0"]');
  assert.equal(await museumEntry.count(),1,label+': earned memory lacks museum entry');
  const lockedId=await page.evaluate(async()=>{const {Festival,FESTIVAL_CATALOG}=await import('/systems/v1002-festival.js');return FESTIVAL_CATALOG.find(m=>!Festival.claimed.has(m.id))?.id;});
  assert.ok(lockedId,label+': expected an undiscovered memory');
  assert.equal(await page.locator('#festival-album [data-festival-memory="'+lockedId+'"]').count(),0,label+': locked memory can be replayed');
  await museumEntry.click();
  assert.equal(await page.locator('#festival-album .festival-memory-preview').evaluate(el=>el.hidden),false,label+': museum preview not open');
  const portraitPixels=await page.locator('#festival-album .festival-memory-preview canvas').evaluate(el=>{
    const data=el.getContext('2d').getImageData(0,0,el.width,el.height).data;
    let drawn=0;for(let i=3;i<data.length;i+=4)if(data[i])drawn++;
    return drawn;
  });
  assert.ok(portraitPixels>100,label+': museum did not paint original Canvas image');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#festival-album .festival-memory-preview').evaluate(el=>el.hidden),true,label+': museum Escape did not return to album');
  assert.equal(await page.locator('#festival-album').getAttribute('aria-hidden'),'false',label+': museum Escape closed entire album');
  await page.locator('#festival-album .festival-close').click();

  // V104 modules must load in the browser; Lab/Ridge scene drawing must be
  // finite and static under reduced-motion without moving the real game.
  const v104Probe=await page.evaluate(async()=>{
    const { V104_MOMENTS,V104Memories }=await import('/systems/v104-living-stories.js');
    const { FESTIVAL_CATALOG }=await import('/systems/v1002-festival.js');
    const examples=[{id:'lab-0',x:320,y:240},{id:'ridge-9',x:600,y:240}];
    const ids=[];
    for(let i=0;i<examples.length;i++){
      const scene=V104Memories.collect(examples[i],i*20);
      ids.push(scene?.id||'');
    }
    const snap=V104Memories.snapshot(20);
    V104Memories.clear();
    return {count:V104_MOMENTS.length,ids,snapshot:snap,valid:V104_MOMENTS.every(m=>FESTIVAL_CATALOG.some(x=>x.id===m.id))};
  });
  assert.equal(v104Probe.count,20,label+': V104 memories missing');
  assert.deepEqual(v104Probe.ids,['lab-0','ridge-9'],label+': V104 events not authored');
  assert.equal(v104Probe.valid,true,label+': V104 alters original collection');
  assert.deepEqual(v104Probe.snapshot.active,['ridge-9'],label+': V104 leaked events across worlds');
  // V105 · authored Orbita/Arrecife sprites also paint actual pixels.
  const v105Probe=await page.evaluate(async()=>{
    const {V105_MOMENTS,V105Memories}=await import('/systems/v105-living-stories.js');
    const {FESTIVAL_CATALOG}=await import('/systems/v1002-festival.js');
    const layer=document.createElement('canvas');layer.width=160;layer.height=160;
    const ctx=layer.getContext('2d');
    const paint=(id,t,reduced)=>{
      ctx.clearRect(0,0,160,160);
      V105Memories.collect({id,x:80,y:90},t-20);
      V105Memories.draw(ctx,{x:0,y:0},t,{room:id.split('-')[0],reduceMotion:reduced,w:160,h:160});
      const rgba=ctx.getImageData(0,0,160,160).data;
      let pixels=0;for(let p=3;p<rgba.length;p+=4)if(rgba[p])pixels++;
      return pixels;
    };
    const spacePixels=paint('space-0',20,false);
    const reefPixels=paint('reef-9',50,true);
    const recent=V105Memories.snapshot(50).active;
    V105Memories.clear();
    return {count:V105_MOMENTS.length,spacePixels,reefPixels,recent,valid:V105_MOMENTS.every(x=>FESTIVAL_CATALOG.some(y=>y.id===x.id))};
  });
  assert.equal(v105Probe.count,20,label+': V105 visual catalog incomplete');
  assert.ok(v105Probe.spacePixels>100 && v105Probe.reefPixels>100,label+': V105 pixels missing '+JSON.stringify(v105Probe));
  assert.equal(v105Probe.valid,true,label+': V105 must reuse real festival objects');
  assert.deepEqual(v105Probe.recent,['reef-9'],label+': V105 scene leaked across rooms');
  if (label === 'desktop') {
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(1350);
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(140);
    const heldJump = await page.evaluate(() => window.__OHANA_E2E?.state());
    assert.equal(heldJump?.input?.right, true, 'V46: ArrowUp cancela ArrowRight mantenido');
    assert.equal(heldJump?.input?.axisX, 1, 'V46: intención horizontal se pierde al saltar');
    assert.equal(heldJump?.input?.jump, true, 'V46: salto físico no queda activo');
    assert.ok((heldJump?.player?.vx || 0) > 0, 'V46: el personaje pierde velocidad horizontal durante el salto');
    await page.keyboard.up('ArrowUp');
    await page.waitForTimeout(120);
    const afterJumpRelease = await page.evaluate(() => window.__OHANA_E2E?.state());
    assert.equal(afterJumpRelease?.input?.right, true, 'V46: soltar salto también suelta la dirección');
    assert.equal(afterJumpRelease?.input?.axisX, 1, 'V46: dirección mantenida no se recupera tras soltar salto');
    await page.keyboard.up('ArrowRight');
    await page.waitForTimeout(80);
    const releasedDirection = await page.evaluate(() => window.__OHANA_E2E?.state());
    assert.equal(releasedDirection?.input?.right, false, 'V46: ArrowRight queda atascado tras keyup');
    assert.equal(releasedDirection?.input?.axisX, 0, 'V46: axisX no vuelve a cero tras keyup');
  }

  const gameplay = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    if (!api) throw new Error('E2E gameplay API ausente');

    const messageSnapshot = () => {
      const nodes = [...document.querySelectorAll('#notification-container .game-notification')];
      return {
        count: nodes.length,
        classes: nodes.map((node) => node.className),
        title: nodes[0]?.querySelector('h2')?.textContent || '',
        text: nodes[0]?.querySelector('p')?.textContent || '',
        objective: document.querySelector('#notification-container .game-notification.objective')?.textContent || '',
      };
    };

    const snapshots = [];
    snapshots.push({ state: api.state(), message: messageSnapshot() });

    const beforeRoomMessages = messageSnapshot();
    if (beforeRoomMessages.count > 1) {
      throw new Error('E2E: más de un mensaje simultáneo al iniciar');
    }

    const castStart = api.cast(0);
    snapshots.push(castStart);
    const castAfter = api.step(8);
    snapshots.push(castAfter);

    const dashBefore = api.state();
    api.dash();
    const dashAfter = api.step(4);
    snapshots.push({ dashBefore, dashAfter });

    const evolved = api.setXp(55);
    snapshots.push({ evolved, message: messageSnapshot() });
    if (evolved.evo < 1) throw new Error('E2E: la evolución 0→1 no se produjo al alcanzar XP');

    const lab = api.loadRoom('lab');
    const labMessage = messageSnapshot();
    snapshots.push({ lab, message: labMessage });
    if (lab.roomId !== 'lab') throw new Error('E2E: no pudo entrar en Lab');
    if (labMessage.count !== 1) throw new Error('E2E: entrar en Lab debe mostrar exactamente un mensaje');
    if (!/Lab/i.test(labMessage.title) || !labMessage.text) {
      throw new Error('E2E: mensaje de sala incompleto: ' + JSON.stringify(labMessage));
    }

    const speciesStart = api.step(1);
    snapshots.push({ speciesStart });
    if (!Array.isArray(speciesStart.enemyAI) || !speciesStart.enemyAI.length ||
        speciesStart.enemyAI.some((enemy) => !enemy.family || !enemy.signature || !enemy.variant || !enemy.speciesMode)) {
      throw new Error('E2E V42: identidad de especie incompleta · ' + JSON.stringify(speciesStart.enemyAI));
    }
    if (!speciesStart.enemyAI.some((enemy) => enemy.relation && enemy.relation !== 'NONE')) {
      throw new Error('E2E V42: no emerge ninguna relación entre especies · ' + JSON.stringify(speciesStart.enemyAI));
    }

    const rainStart = api.forceRain();
    const rainAfter = api.step(36);
    snapshots.push({ rainStart, rainAfter });
    if (!rainAfter.rain) throw new Error('E2E: la lluvia radiactiva no arrancó');
    if (rainAfter.enemyDirector?.ecology !== 'circuit' || rainAfter.enemyDirector?.formation !== 'CIRCUIT') {
      throw new Error('E2E V41: ecología de Lab incorrecta · ' + JSON.stringify(rainAfter.enemyDirector));
    }
    if (!Array.isArray(rainAfter.enemyAI) || !rainAfter.enemyAI.length || rainAfter.enemyAI.some((enemy) => enemy.biome !== 'circuit' || enemy.formation !== 'CIRCUIT')) {
      throw new Error('E2E V41: enemigos de Lab sin identidad ecológica · ' + JSON.stringify(rainAfter.enemyAI));
    }

    const finalForm = api.setEvo(4);
    snapshots.push({ finalForm, message: messageSnapshot() });
    if (finalForm.evo !== 4) throw new Error('E2E: no pudo alcanzar forma final');

    const bossRoom = api.loadRoom('boss');
    const bossMessage = messageSnapshot();
    snapshots.push({ bossRoom, message: bossMessage });
    if (bossMessage.count !== 1) throw new Error('E2E: entrada al boss debe mostrar un único mensaje');
    if (!/REINA DEL NIDO/i.test(bossMessage.title)) {
      throw new Error('E2E: título del mensaje de boss incorrecto: ' + bossMessage.title);
    }
    if (bossRoom.roomId !== 'boss' || !bossRoom.boss) throw new Error('E2E: no pudo entrar al Nido');

    api.setInvulnerable(600);
    api.step(90);

    let boss = api.state().boss;
    if (!boss) throw new Error('E2E: boss ausente tras entrar al Nido');

    api.setPlayer(boss.x - 42, boss.y + 8);
    boss = api.state().boss;
    const hpBeforeHit = boss.hp;
    const hitFixtureHp=Math.floor(boss.max*.8);
    api.setBossHp(hitFixtureHp);
    api.setPlayer(boss.x - 42, boss.y + 8);
    api.attack();
    const combatAfter = api.step(4);
    snapshots.push({ hpBeforeHit, combatAfter });

    if (!combatAfter.boss || !(combatAfter.boss.hp < hitFixtureHp) || combatAfter.boss.hp <= 0) {
      throw new Error('E2E: el ataque real no dañó a la Reina del Nido sin matarla');
    }

    api.setBossHp(Math.floor(boss.max*.6));
    const phaseTwo = api.step(1);
    snapshots.push({ phaseTwo });
    if (!phaseTwo.boss || phaseTwo.boss.phase !== 2) {
      throw new Error('E2E: transición fase1→fase2 inválida · ' + JSON.stringify(phaseTwo.boss));
    }

    api.setBossHp(Math.floor(boss.max*.25));
    const phaseAfter = api.step(12);
    snapshots.push({ phaseAfter });
    if (!phaseAfter.boss || phaseAfter.boss.phase < 3 || phaseAfter.boss.dying) {
      throw new Error('E2E: fase3 inválida · ' + JSON.stringify(phaseAfter.boss));
    }

    return snapshots;
  });

  if (errors.length) throw new Error(label + ': runtime errors during gameplay audit\n' + errors.join('\n'));

  const messageLayout = await page.evaluate(() => {
    const node = document.querySelector('#notification-container .game-notification');
    const box = node?.getBoundingClientRect();
    const boss = document.querySelector('#boss-wrap');
    const ability = document.querySelector('#ability-bar');
    const touch = document.querySelector('#touch');
    const intersects = (a, b) => !!a && !!b &&
      a.left < b.right && a.right > b.left &&
      a.top < b.bottom && a.bottom > b.top;
    return {
      messageCount: document.querySelectorAll('#notification-container .game-notification').length,
      bossOverlap: intersects(box, boss?.getBoundingClientRect()),
      abilityOverlap: intersects(box, ability?.getBoundingClientRect()),
      touchOverlap: intersects(box, touch?.getBoundingClientRect()),
    };
  });

  assert.ok(messageLayout.messageCount <= 1, label + ': más de un mensaje visual simultáneo');
  assert.equal(messageLayout.bossOverlap, false, label + ': mensaje solapa la barra del boss');
  assert.equal(messageLayout.abilityOverlap, false, label + ': mensaje solapa habilidades');
  if (label === 'mobile') {
    assert.equal(messageLayout.touchOverlap, false, label + ': mensaje solapa controles táctiles');
  }

  const audit = await page.evaluate(async () => {
    const [{ ROSTER }, { ROOMS }, { ABILITY_DEFS }] = await Promise.all([
      import('/characters/roster.js?e2e=1'),
      import('/systems/map.js?e2e=1'),
      import('/systems/abilities.js?e2e=1'),
    ]);
    const canvas = document.querySelector('#game');
    const ctx = canvas?.getContext('2d');
    const data = ctx ? ctx.getImageData(0, 0, canvas.width, canvas.height).data : null;
    let nonZero = 0, sum = 0;
    if (data) for (let i = 0; i < data.length; i += 32) { const v = data[i] + data[i+1] + data[i+2] + data[i+3]; sum += v; if (v > 12) nonZero++; }
    const route = (() => { const seen = new Set(['hub']), q = ['hub']; while (q.length) { const id = q.shift(); for (const d of Object.values(ROOMS[id].doors || {})) if (d && !seen.has(d)) { seen.add(d); q.push(d); } } return [...seen]; })();
    const resources = performance.getEntriesByType('resource');
    const productionResources = resources.filter((r) => {
      try { return !new URL(r.name).searchParams.has('e2e'); }
      catch (_) { return true; }
    });
    const js = productionResources.filter((r) => r.name.includes('.js')).reduce((n,r) => n + (r.transferSize || 0), 0);
    const css = productionResources.filter((r) => r.name.includes('.css')).reduce((n,r) => n + (r.transferSize || 0), 0);
    const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
    const buttons = [...document.querySelectorAll('button')].map((b) => ({ name: b.getAttribute('aria-label') || b.textContent.trim() || b.getAttribute('title') || '', disabled: b.disabled }));
    const dialogs = [...document.querySelectorAll('[role="dialog"]')].map((d) => ({ labelled: !!d.getAttribute('aria-label') || !!d.getAttribute('aria-labelledby'), modal: d.getAttribute('aria-modal') === 'true' }));
    const bars = [...document.querySelectorAll('[role="progressbar"]')].map((b) => ({
      value:Number(b.getAttribute("aria-valuenow")),
      min:Number(b.getAttribute("aria-valuemin")||0),
      max:Number(b.getAttribute("aria-valuemax")||100)
    }));
    return { chars:ROSTER.length, forms:ROSTER.reduce((n,p)=>n+p.forms.length,0), powers:ROSTER.reduce((n,p)=>n+p.forms.length*p.abilities.length,0), abilityDefs:Object.keys(ABILITY_DEFS).length, rooms:Object.keys(ROOMS).length, route, nonZero, sum, js, css, fcp, title:document.title, buttons, dialogs, bars, canvasLabel:canvas?.getAttribute('aria-label') || '' };
  });

  assert.equal(audit.chars, FAMILY_SIZE, label + ': personajes');
  assert.equal(audit.forms, FAMILY_SIZE*5, label + ': formas');
  assert.equal(audit.powers, FAMILY_SIZE*5*3, label + ': matriz poderes/formas');
  // IA intentionally shares Yomi's three base ability IDs.
  assert.equal(audit.abilityDefs, 33, label + ': definiciones de poder');
  assert.equal(audit.rooms, 10, label + ': salas');
  assert.equal(audit.route.length, 10, label + ': recorrido de salas');
  assert.ok(audit.nonZero > 100, label + ': Canvas vacío');
  assert.ok(audit.sum > 10000, label + ': Canvas sin señal visual');
  assert.ok(audit.fcp < FIRST_CONTENTFUL_PAINT_MS, label + ': FCP > ' + FIRST_CONTENTFUL_PAINT_MS + ' ms');
  assert.ok(gameplay.length >= 10, label + ': secuencia de gameplay incompleta');
  assert.match(audit.title, /PROJECT OHANA/i);
  assert.ok(audit.canvasLabel.length > 0, label + ': Canvas sin aria-label');
  assert.ok(audit.buttons.every((b) => b.name.length > 0), label + ': botón sin nombre accesible');
  assert.ok(audit.dialogs.every((d) => d.labelled && d.modal), label + ': diálogo sin etiquetado/modal accesible');
  assert.ok(audit.bars.every(({value,min,max})=>[value,min,max].every(Number.isFinite)&&
    max>min&&value>=min&&value<=max),label+': progressbar fuera de rango');
  await page.screenshot({ path:'test-results/ohana-' + label + '.png', fullPage:false, timeout:10000 });
  if (errors.length) throw new Error(label + ': ' + errors.join('\n'));

  const deterministic = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    const run = () => {
      // Deterministic GAMEPLAY should not depend on an accumulated profile
      // from a prior seeded replay. Bond persistence is tested separately.
      localStorage.removeItem("ohana-u-bonds-v2");
      localStorage.removeItem("ohana-room-albums-v1");
      // V453's personal hundred-item album also persists outside the room album.
      // Match the same save profile across both deterministic seeded replays.
      localStorage.removeItem("ohana-hero-100-v1:kilo");
      api.setSeed(123456789);
      api.start('kilo');
      api.setXp(55);
      api.setEvo(2);
      api.cast(1);
      api.dash();
      api.step(36);
      return api.state();
    };
    return { first: run(), second: run() };
  });
  assert.deepEqual(deterministic.first, deterministic.second, label + ': gameplay no determinista con semilla idéntica');

  const fault = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    api.start('kilo');
    return api.injectFault('nan');
  });
  assert.ok(Number.isFinite(fault.score), label + ': score no recuperado tras NaN');
  assert.ok(Number.isFinite(fault.hp) && Number.isFinite(fault.xp), label + ': estado crítico no recuperado tras NaN');
  assert.ok(fault.projectiles <= 128, label + ': colección no acotada tras inyección');

  if (errors.length) throw new Error(label + ': ' + errors.join('\n'));
}

try {
  await fs.mkdir('test-results', { recursive:true });
  const desktop = await chromium.launch({ headless:true, ...(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {}) });
  const page = await desktop.newPage({ viewport:{width:1280,height:720}, deviceScaleFactor:1 });
  await auditPage(page, 'desktop');

  // La auditoría de gameplay manipula deliberadamente el estado. Reiniciamos
  // antes de comprobar pausa/entrada normal para no mezclar ambos escenarios.
  await page.reload({ waitUntil:'networkidle' });
  await page.waitForTimeout(1350);
  const reloadOpening = page.locator('#ohana-intro .oi-enter');
  if (await reloadOpening.count()) {
    await reloadOpening.click();
    await page.locator('#ohana-intro').waitFor({ state:'detached', timeout:2500 }).catch(() => {});
  }
  await page.waitForSelector('#atlas-next', { state:'visible', timeout:2500 });
  for(let step=0;step<3;step++)await page.locator('#atlas-next').click();
  await page.waitForTimeout(500);

  assert.notEqual(await page.locator('#hud').getAttribute('aria-hidden'), 'true', 'desktop: HUD no aparece');
  const secondaryErrors = [];
  page.on('pageerror', (error) => secondaryErrors.push('pageerror: ' + (error.stack || error.message)));
  page.on('console', (message) => { if (message.type() === 'error') secondaryErrors.push('console: ' + message.text()); });
  page.on('requestfailed', (request) => secondaryErrors.push('requestfailed: ' + request.url() + ' · ' + (request.failure()?.errorText || 'unknown')));
  await page.locator('#game').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await page.keyboard.press('KeyJ');

  // V34.1 — Pizza L real. L se desbloquea en forma 3 (evo 2).
  await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    api.start('pizza');
    api.setEvo(2);
  });
  await page.locator('#game').focus();
  await page.keyboard.press('l');
  await page.waitForTimeout(80);

  const pizzaL = await page.evaluate(() => window.__OHANA_E2E.state());

  assert.equal(
    pizzaL.lastAbilityId,
    'oven',
    'desktop: Pizza L no dispara oven'
  );

  assert.equal(
    pizzaL.lastAbilitySlot,
    2,
    'desktop: Pizza L no usa slot 2'
  );

  // V47B — U nunca debe lanzar lateralmente al héroe sin input.
  const supremeDrift = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    const out = {};
    for (const id of ['chispin','frita']) {
      api.start(id);
      api.setEvo(4);
      api.setPlayer(620, 900);
      api.setPlayerVelocity(0, 0);
      api.resetInput();
      api.cast(3);
      out[id] = api.step(4);
    }
    return out;
  });
  for (const id of ['chispin','frita']) {
    assert.ok(Math.abs(supremeDrift[id].player?.vx || 0) < 0.05, 'V47B: ' + id + ' sale corriendo al pulsar U');
  }

  await page.waitForFunction(() => !document.querySelector('#supreme-cinema') || document.querySelector('#supreme-cinema')?.dataset.state === 'idle',null,{timeout:8500});
  const kiloDuets=await page.evaluate(()=>{
    const api=window.__OHANA_E2E;
    return [0,1,2,3,4].map(evo=>{
      api.start('kilo');api.setEvo(evo);api.setPlayer(320,900);api.resetInput();
      api.cast(3);api.setPlayerVelocity(2,0);const state=api.step(36);
      return {evo,duet:state.kiloDuet,moved:state.player.x!==320,
        overlay:!!document.querySelector('#supreme-cinema.show')};
    });
  });
  for(const item of kiloDuets){
    assert.equal(item.duet?.evo,item.evo,'V301: wrong duet evolution');
    assert.ok(item.duet?.age>=30,'V301: real game did not advance in-world duet');
    assert.equal(item.overlay,false,'V301: Kilo opened fullscreen U');
    assert.equal(item.moved,true,'V301: U prevented player movement');
  }
  const stitchoDuets=await page.evaluate(()=>{
    const api=window.__OHANA_E2E;
    return [0,1,2,3,4].map(evo=>{
      api.start('stitcho');api.setEvo(evo);api.setPlayer(320,900);api.resetInput();api.cast(3);api.setPlayerVelocity(2,0);
      const state=api.step(44);return {evo,duet:state.stitchoDuet,moved:state.player.x!==320,overlay:!!document.querySelector('#supreme-cinema.show')};
    });
  });
  for(const item of stitchoDuets){assert.equal(item.duet?.evo,item.evo);assert.ok(item.duet.age>=40);assert.equal(item.moved,true);assert.equal(item.overlay,false);}
  const chispinDuets=await page.evaluate(()=>{
    const api=window.__OHANA_E2E;
    return [0,1,2,3,4].map(evo=>{
      api.start('chispin');api.setEvo(evo);api.setPlayer(320,900);api.resetInput();api.cast(3);api.setPlayerVelocity(2,0);
      const state=api.step(44);return {evo,duet:state.chispinDuet,moved:state.player.x!==320,overlay:!!document.querySelector('#supreme-cinema.show')};
    });
  });
  for(const item of chispinDuets){assert.equal(item.duet?.evo,item.evo);assert.ok(item.duet.age>=40);assert.equal(item.moved,true);assert.equal(item.overlay,false);}
  const michiDuets=await page.evaluate(()=>{
    const api=window.__OHANA_E2E;
    return [0,1,2,3,4].map(evo=>{
      api.start('cat');api.setEvo(evo);api.setPlayer(320,900);api.resetInput();api.cast(3);api.setPlayerVelocity(2,0);
      const state=api.step(44);return {evo,duet:state.michiDuet,moved:state.player.x!==320,overlay:!!document.querySelector('#supreme-cinema.show')};
    });
  });
  for(const item of michiDuets){assert.equal(item.duet?.evo,item.evo);assert.ok(item.duet.age>=40);assert.equal(item.moved,true);assert.equal(item.overlay,false);}
  // V367: the gallery deliberately steps through six full-film storyboards
  // in a single synchronous evaluate. Preload *only for this gallery audit*;
  // ordinary first paint still defers the heavyweight supreme cinema.
  await page.evaluate(async()=>{await import('/systems/supreme-cinema.js');});
  const supremeStories = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    const ids = ['dragon','dino','frita','pizza','yomi','cuerno'];
    return ids.map((id) => {
      api.start(id);
      api.setEvo(4);
      api.resetInput();
      api.cast(3);
      const world=api.state();
      const inWorld=!!world.familyDuet && world.familyDuet.hero===id && document.querySelector('#supreme-cinema.show')?.dataset.activeId!==id;
      // Exercise the archived full-screen storyboards independently. Actual U
      // now plays without an overlay, but their authored art remains audited.
      dispatchEvent(new CustomEvent('ohana-supreme',{detail:{id,evo:4,hero:id,name:'U · galería',assist:({dragon:'dino',dino:'frita',frita:'pizza',pizza:'yomi',yomi:'cuerno',cuerno:'kilo'})[id],dreamTargets:0}}));
      const el = document.querySelector('#supreme-cinema');
      return {
        id,inWorld,
        active:el?.dataset.activeId || '',
        mode:el?.dataset.mode || '',
        story:el?.dataset.story || '',
        camera:el?.dataset.camera || '',
        beat:el?.dataset.beat || '',
        duration:Number(el?.dataset.duration || 0)
      };
    });
  });
  for(const item of supremeStories)assert.equal(item.inWorld,true,'V305-V310: U de '+item.id+' no aparece en el mundo');
  assert.equal(new Set(supremeStories.map((x) => x.story)).size, supremeStories.length, 'La galería mantiene seis storyboards U independientes');
  assert.equal(new Set(supremeStories.map((x) => x.camera)).size, supremeStories.length, 'Las U pendientes conservan cámara propia');
  for (const item of supremeStories) {
    assert.equal(item.active, item.id, 'V48: storyboard asignado a héroe incorrecto · ' + JSON.stringify(item));
    assert.equal(item.mode, 'storyboard', 'V48: U sigue usando hero-short · ' + JSON.stringify(item));
    assert.ok(item.story && item.camera && item.beat.includes('→'), 'V48: storyboard incompleto · ' + JSON.stringify(item));
    assert.ok(item.duration >= 4800 && item.duration <= 6500, 'V86: la U no permite leer los actos · ' + JSON.stringify(item));
  }
  await page.waitForFunction(() => document.querySelector('#supreme-cinema')?.dataset.state === 'idle', null, { timeout: 8500 });

  // V39 — Dragón: agota sus saltos normales y obtiene una Batida de Alas real.
  await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    api.start('dragon');
    api.setEvo(4);
    api.setPlayer(520, 120);
    api.setPlayerVelocity(0, 2);
    api.exhaustPlayerJumps();
    api.resetInput();
  });
  await page.locator('#game').focus();
  await page.keyboard.down('Space');
  const dragonMastery = await page.evaluate(() => window.__OHANA_E2E.step(1));
  await page.keyboard.up('Space');
  await page.evaluate(() => window.__OHANA_E2E.step(1));
  assert.equal(dragonMastery.mastery?.id, 'wingbeat', 'desktop: Dragón no expone Batida de Alas');
  assert.ok(dragonMastery.mastery?.wingUsed >= 1, 'desktop: Dragón no consigue una batida extra tras agotar saltos');
  assert.equal(dragonMastery.mastery?.move, 'wingbeat', 'desktop: la batida extra no deja señal de maestría');
  assert.ok(dragonMastery.player?.vy < 0, 'desktop: la Batida de Alas no impulsa a Dragón');

  // V39 — Chispín: una nube de Cloudstep entra en la física solo para él.
  const chispinSetup = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    api.start('chispin');
    api.setEvo(2);
    api.loadRoom('hub');
    api.setInvulnerable(600);
    api.resetInput();
    const state = api.state();
    if (state.input.left || state.input.right || state.input.jump || state.input.down) {
      throw new Error('Cloudstep: input residual ' + JSON.stringify(state.input));
    }
    const cloud = state.masteryPlatforms.find((p) => p.mastery === 'cloudstep');
    if (!cloud) throw new Error('Cloudstep: no hay nube en hub');
    const startX = cloud.x + Math.min(28, cloud.w * 0.2);
    api.setPlayer(startX, cloud.y - 132);
    api.setPlayerVelocity(0, 0);
    const neutral = api.step(6);
    if (Math.abs(neutral.player.x - startX) > 0.5) {
      throw new Error('V39: deriva horizontal sin input · ' + JSON.stringify({ startX, player:neutral.player, input:neutral.input, debug:neutral.debug }));
    }
    api.setPlayer(startX, cloud.y - 96);
    api.setPlayerVelocity(0, 7);
    return { cloud };
  });
  const chispinCloud = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    let state = api.state();
    for (let i = 0; i < 48 && !state.mastery?.cloud; i++) state = api.step(1);
    return state;
  });
  assert.equal(chispinCloud.mastery?.id, 'cloudstep', 'desktop: Chispín no expone Cloudstep');
  assert.equal(
    chispinCloud.mastery?.cloud,
    true,
    'desktop: Chispín no aterriza sobre la nube de Cloudstep · ' + JSON.stringify({ player:chispinCloud.player, cloud:chispinSetup.cloud, mastery:chispinCloud.mastery, input:chispinCloud.input })
  );
  assert.equal(chispinCloud.player?.grounded, true, 'desktop: nube Cloudstep no sostiene al jugador');
  assert.ok(
    Math.abs((chispinCloud.player.y + 36) - chispinSetup.cloud.y) < 12,
    'desktop: Chispín atraviesa la nube · ' + JSON.stringify({ player:chispinCloud.player, cloud:chispinSetup.cloud })
  );

  // V40 — caída física Beach → Reef. El hueco tiene prioridad sobre floor rescue.
  const beachDrop = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    api.start('kilo');
    api.loadRoom('beach');
    api.resetInput();
    {const h=api.checkpointData().hazards[0];api.setPlayer(h.x+h.w/2,h.y+h.h*.4);}
    api.setPlayerVelocity(0, 8);
    let state = api.state();
    for (let i = 0; i < 36 && state.roomId === 'beach'; i++) state = api.step(1);
    return state;
  });
  assert.equal(beachDrop.roomId, 'reef', 'desktop: pozo Beach no transfiere realmente a Reef');

  // V85 — a real keyboard DOWN press must cross the thin hub platform and
  // land on the solid floor below, without old fall rescue snapping upward.
  const platformDropBefore = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    api.start('kilo');
    api.loadRoom('hub');
    api.resetInput();
    api.setPlayer(270, 790);
    api.setPlayerVelocity(0, 3);
    return api.step(58);
  });
  assert.ok(platformDropBefore.player?.grounded && platformDropBefore.player.y < 960,
    'desktop: V85 hero did not settle on the upper ledge');
  await page.locator('#game').focus();
  await page.keyboard.down('ArrowDown');
  const platformDropTrace = await page.evaluate(()=>{
    const api=window.__OHANA_E2E,samples=[];let state;
    for(let frame=1;frame<=40;frame++){
      state=api.step(1);
      if(frame<=8||frame%4===0){
        const p=state.player;
        samples.push({frame,y:p.y,vy:p.vy,grounded:p.grounded,held:p.dropHeld,platform:p.dropPlatform&&p.dropPlatform.y});
      }
    }
    return {state,samples};
  });
  const platformDropAfter=platformDropTrace.state;
  await page.keyboard.up('ArrowDown');
  console.log('V85_DROP_DATA',JSON.stringify({before:platformDropBefore.player,samples:platformDropTrace.samples,after:platformDropAfter.player,input:platformDropAfter.input}));
  assert.ok(platformDropAfter.player.y > platformDropBefore.player.y + 75,
    'desktop: V85 DOWN did not traverse the ledge / snapback detected');
  assert.equal(platformDropAfter.player.grounded, true,
    'desktop: V85 lower solid floor did not catch the descending hero');

  // V87 · Dragon sanctuary is playable without locking co-op doors.
  const dragonSanctuary=await page.evaluate(()=>{
    const api=window.__OHANA_E2E;
    api.start('dragon');api.setEvo(4);api.loadRoom('volcano');
    api.resetInput();api.setInvulnerable(600);
    api.step(12); // Clear entry animation before channeling.
    const steps=[],positions=[];
    for(const ember of api.state().dragonTrialEmbers){
      // Resolve the same terrain-anchored foci used by the live room.
      api.setPlayer(ember.x-32,ember.y-12);
      const state=api.step(37);
      steps.push(state.dragonTrial?.count||0);
      positions.push({ember:ember.title,position:state.player,charge:state.dragonTrial?.charge||0});
    }
    return {steps,positions,trial:api.state().dragonTrial};
  });
  assert.deepEqual(dragonSanctuary.steps,[1,2,3],
    'V87: dragon embers not collected in real engine · '+JSON.stringify(dragonSanctuary));
  assert.equal(dragonSanctuary.trial?.completed,true,
    'V87: three flames did not awaken the dragon sanctuary');

  // V40 — magma real en Caldera.
  const magmaDeath = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    api.start('kilo');
    api.setEvo(4);
    api.loadRoom('volcano');
    api.resetInput();
    {const h=api.checkpointData().hazards[0];api.setPlayer(h.x+h.w/2,h.y+h.h*.5);}
    api.setPlayerVelocity(0, 8);
    let state = api.state();
    for (let i = 0; i < 24 && state.hp > 0; i++) state = api.step(1);
    return state;
  });
  assert.equal(magmaDeath.roomId, 'volcano', 'desktop: magma cambia de sala inesperadamente');
  assert.equal(magmaDeath.hp, 0, 'desktop: pozo mortal de magma no mata');

  // V40 — Dragón obtiene una única salida heroica del mismo magma.
  const dragonPit = await page.evaluate(() => {
    const api = window.__OHANA_E2E;
    api.start('dragon');
    api.setEvo(4);
    api.loadRoom('volcano');
    api.resetInput();
    {const h=api.checkpointData().hazards[0];api.setPlayer(h.x+h.w/2,h.y+h.h*.5);}
    api.setPlayerVelocity(0, 8);
    let state = api.state();
    for (let i = 0; i < 48 && state.hp > 0 && !state.hazardEscape; i++) state = api.step(1);
    return state;
  });
  assert.ok(dragonPit.hp > 0, 'desktop: Dragón no sobrevive a su última batida en magma');
  assert.match(dragonPit.hazardEscape || '', /magma-pit/, 'desktop: rescate de Dragón no registra el hazard real');
  assert.ok(dragonPit.player?.vy < 0, 'desktop: última batida de Dragón no lo expulsa del pozo');

  // V40 — World Graph avanzado reemplaza la vieja cuadrícula.
  await page.locator('#play-options summary').click();await page.locator('[data-play-action="btn-map"]').click();
  await page.waitForTimeout(80);
  assert.equal(await page.locator('#map-overlay').getAttribute('aria-hidden'), 'false', 'desktop: mapa V40 no abre');
  assert.equal(await page.locator('#map-grid .world-map-v40').count(), 1, 'desktop: World Graph V40 ausente');
  assert.equal(await page.locator('#map-grid .wm-node').count(), 10, 'desktop: mapa V40 no contiene diez salas');
  assert.ok(await page.locator('#map-grid .wm-edge.wm-catapult').count() >= 1, 'desktop: mapa no muestra catapultas');
  assert.ok(await page.locator('#map-grid .wm-edge.wm-vortex').count() >= 1, 'desktop: mapa no muestra vórtices');
  assert.ok(await page.locator('#map-grid .wm-edge.wm-drop').count() >= 1, 'desktop: mapa no muestra caídas');
  assert.equal(await page.locator('#map-grid .wm-node.here').count(), 1, 'desktop: mapa no marca sala actual');
  await page.locator('#btn-close-map').click();
  await page.waitForTimeout(50);

  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert.equal(await page.locator('#pause-overlay').getAttribute('aria-hidden'), 'false', 'desktop: pausa');
  await page.locator('#btn-resume').click();
  await page.waitForTimeout(80);
  assert.equal(await page.locator('#pause-overlay').getAttribute('aria-hidden'), 'true', 'desktop: la pausa no se cierra al reanudar');
  assert.equal(await page.locator('#pause-overlay').evaluate((el) => el.classList.contains('open')), false, 'desktop: overlay de pausa sigue abierto al reanudar');

  await page.locator('#play-options summary').click();const helpButton = page.locator('[data-play-action="btn-help"]');
  await helpButton.click();
  await page.waitForTimeout(80);
  assert.equal(await page.locator('#help').getAttribute('aria-hidden'), 'false', 'desktop: ayuda');
  assert.equal(await page.evaluate(() => document.activeElement?.closest?.('#help')?.id || ''), 'help', 'desktop: foco no entra en ayuda');
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.closest?.('#help')?.id || ''), 'help', 'desktop: Tab escapa del diálogo');
  }
  await page.locator('#btn-close-help').click();
  await page.waitForTimeout(80);
  assert.equal(await page.locator('#help').getAttribute('aria-hidden'), 'true', 'desktop: ayuda no se cierra');
  assert.equal(await page.evaluate(() => document.activeElement?.closest('#play-options')?.id || ''), 'play-options', 'desktop: foco no vuelve al disparador');

  const reducedPage = page;
  await reducedPage.emulateMedia({ reducedMotion: 'reduce' });
  await reducedPage.reload({ waitUntil:'networkidle' });
  await reducedPage.waitForTimeout(1350);
  const reducedOpening = reducedPage.locator('#ohana-intro .oi-enter');
  if (await reducedOpening.count()) {
    await reducedOpening.click();
    await reducedPage.locator('#ohana-intro').waitFor({ state:'detached', timeout:2500 }).catch(() => {});
  }
  await reducedPage.waitForSelector('#atlas-next', { state:'visible', timeout:2500 });
  assert.equal(await reducedPage.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true, 'desktop: reduced motion no emulado');
  for(let step=0;step<3;step++)await reducedPage.locator('#atlas-next').click();
  await reducedPage.waitForTimeout(250);
  assert.notEqual(await reducedPage.locator('#hud').getAttribute('aria-hidden'), 'true', 'desktop: reduced motion no inicia');

  const perfMs = await reducedPage.evaluate(() => {
    const api = window.__OHANA_E2E;
    const start = performance.now();
    api.step(120);
    return performance.now() - start;
  });
  assert.ok(perfMs < SIMULATION_STEP_BUDGET_MS, 'desktop: presupuesto de simulación excedido · ' + perfMs.toFixed(1) + ' ms');
  const offlineErrorStart = secondaryErrors.length;
  const offlineRequestStart = secondaryErrors.filter((item) => item.startsWith('requestfailed:')).length;
  const offlineBoot = async () => page.evaluate(async () => {
    const paths = [
      '/game.js?v=ohana-230',
      '/style.css?v=ohana-230',
      '/assets/sprites/bodies/cuerno-idle.svg?v=ohana-230',
    ];
    const results = [];
    for (const path of paths) {
      const response = await fetch(path, { cache: 'no-store' });
      results.push({
        path,
        ok: response.ok,
        status: response.status,
        type: response.headers.get('content-type') || ''
      });
    }
    const sw = navigator.serviceWorker;
    return {
      controller: !!sw.controller,
      title: document.title,
      results,
      canvas: !!document.querySelector('#game')
    };
  });

  await page.context().setOffline(true);
  await page.reload({ waitUntil:'domcontentloaded' });
  await page.waitForTimeout(1350);
  await page.locator('#ohana-intro .oi-enter').click();
  await page.locator('#ohana-intro').waitFor({ state:'detached', timeout:2500 }).catch(() => {});
  await page.waitForSelector('#atlas-next', { state:'visible', timeout:2500 });
  const offline = await offlineBoot();
  assert.equal(offline.controller, true, 'desktop: SW no controla la recarga offline');
  assert.match(offline.title, /PROJECT OHANA/i, 'desktop: título offline ausente');
  assert.equal(offline.canvas, true, 'desktop: Canvas ausente offline');
  assert.ok(offline.results.every((item) => item.ok && item.status === 200), 'desktop: asset offline no servido: ' + JSON.stringify(offline.results));
  assert.equal(secondaryErrors.length, offlineErrorStart, 'desktop: errores durante arranque offline\\n' + secondaryErrors.slice(offlineErrorStart).join('\\n'));
  assert.equal(secondaryErrors.filter((item) => item.startsWith('requestfailed:')).length, offlineRequestStart, 'desktop: request fallida durante arranque offline');

  for(let step=0;step<3;step++)await page.locator('#atlas-next').click();
  await page.waitForTimeout(500);
  assert.notEqual(await page.locator('#hud').getAttribute('aria-hidden'), 'true', 'desktop: gameplay no arranca offline');
  const offlineGame = await page.evaluate(() => ({
    hook: !!window.__OHANA_E2E,
    canvasLabel: document.querySelector('#game')?.getAttribute('aria-label') || ''
  }));
  assert.equal(offlineGame.hook, true, 'desktop: E2E no arranca offline');
  assert.ok(offlineGame.canvasLabel.length > 0, 'desktop: Canvas sin etiqueta offline');

  await page.context().setOffline(false);
  await desktop.close();

  const mobile = await chromium.launch({ headless:true, ...(process.env.CHROMIUM_BIN ? {executablePath:process.env.CHROMIUM_BIN} : {}) });
  const mobilePage = await mobile.newPage({ ...devices['iPhone 13'], isMobile:true, hasTouch:true });
  await auditPage(mobilePage, 'mobile');
  assert.ok(await mobilePage.locator('#touch').isVisible(), 'mobile: controles táctiles');
  for(const hero of ['kilo','stitcho','chispin','cat']){
    await mobilePage.evaluate(id=>{const api=window.__OHANA_E2E;api.start(id);api.setEvo(0);api.resetInput();},hero);
    if(await mobilePage.locator('#touch-power-toggle').getAttribute('aria-expanded')!=='true')await mobilePage.locator('#touch-power-toggle').tap();
    assert.equal(await mobilePage.locator('.touch-btn[data-k="u"]').evaluate(el=>el.classList.contains('off')),false,'baby '+hero+' U must be available on touch');
    await mobilePage.locator('.touch-btn[data-k="u"]').tap();
    await mobilePage.waitForFunction(()=>window.__OHANA_E2E.state().lastAbilitySlot===3,null,{timeout:2500});
  }
  // The last baby may be standing beside a real interaction marker; checking
  // E blindly as 'always hidden' would reject a correctly actionable prompt.
  // Verify both directions: real E prompts reveal it, and informational
  // prompts never do. The marker check is synchronous to avoid RAF races.
  const interaction=await mobilePage.evaluate(()=>{
    const el=document.querySelector('.touch-btn[data-k="e"]'),prompt=document.querySelector('#prompt');
    const marker=!!prompt?.hasAttribute('data-touch-interact'),active=!!prompt?.classList.contains('show');
    const shown=getComputedStyle(el).display!=='none';
    prompt?.removeAttribute('data-touch-interact');
    const hiddenWithoutAction=getComputedStyle(el).display==='none';
    if(marker)prompt.setAttribute('data-touch-interact','');
    return{marker,active,shown,hiddenWithoutAction,promptText:prompt?.textContent?.trim().slice(0,80),body:document.body.className};
  });
  assert.equal(interaction.shown,interaction.active&&interaction.marker,'touch E visibility must follow actionable prompt: '+JSON.stringify(interaction));
  assert.equal(interaction.hiddenWithoutAction,true,'touch E must remain hidden for non-actionable notices: '+JSON.stringify(interaction));
  assert.equal(await mobilePage.locator('.touch-btn[data-k="e"]').isVisible(),interaction.shown,'Playwright-visible touch E must match real contextual action');
  await mobilePage.locator('.touch-btn[data-k="j"]').tap();
  await mobile.close();

  console.log('OHANA BROWSER AUDIT PASS');
} finally {
  server.close();
}
