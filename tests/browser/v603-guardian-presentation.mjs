// Render the live boss HUD on real game canvases. Starting seals come from the
// earned backup; the position fixture advances directly to the first duel.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
import {KEEPSAKE_ORDER,KEEPSAKES} from '../../systems/keepsakes.js';
import {fileURLToPath} from 'node:url';

const server=await startServer(0),base=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',args:['--no-proxy-server']});
try{
 const saved=JSON.parse(await fs.readFile('test-results/v600/earned-campaign-storage.json','utf8')),report=[];
 for(const origin of saved.origins){
  origin.origin=new URL(base).origin;
  origin.localStorage=origin.localStorage.filter(item=>!['ohana-keepsakes-v1','ohana-final-resonances-v1','ohana-resume'].includes(item.name));
  for(const item of origin.localStorage)if(item.name==='ohana'||item.name==='ohana.tmp'){
   const profile=JSON.parse(item.value);
   profile.keepsakes=[];profile.world1Won=false;
   if(profile.secrets)delete profile.secrets['w1-final'];
   item.value=JSON.stringify(profile);
  }
 }
 await fs.mkdir('test-results/v603',{recursive:true});
 const cases=[['desktop',1440,900],['phone',390,844],['phone-small',320,640],['landscape',844,390]];
 if(process.env.OHANA_WIDE_GUARDIANS==='1')for(const hero of KEEPSAKE_ORDER.slice(1))cases.push(['phone-'+hero,320,640,hero]);
 for(const [name,width,height,hero='kilo'] of cases){
  const mobile=name!=='desktop';
  const storageState=structuredClone(saved);
  if(hero!=='kilo')storageState.origins[0].localStorage.push({name:'ohana-keepsakes-v1',value:JSON.stringify(KEEPSAKE_ORDER.slice(0,KEEPSAKE_ORDER.indexOf(hero)))});
  const context=await browser.newContext({viewport:{width,height},storageState,hasTouch:mobile,isMobile:mobile,serviceWorkers:'block'});
  const root=new URL('../../',import.meta.url);
  await context.route(base+'**',async route=>{
   const path=new URL(route.request().url()).pathname;
   await route.fulfill({path:fileURLToPath(new URL(path==='/'?'index.html':'.'+path,root))});
  });
  const page=await context.newPage(),errors=[],failedRequests=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('requestfailed',request=>failedRequests.push([request.url(),request.failure()?.errorText]));
  await page.addInitScript(()=>{
   const prototype=CanvasRenderingContext2D.prototype,roundRect=prototype.roundRect,stroke=prototype.stroke,drawImage=prototype.drawImage;
   window.__guardianPaint=null;window.__guardianWorld=null;
   prototype.drawImage=function(...args){
    if(this.canvas.id==='game'&&args[0]?.src?.endsWith('-ohana.webp')){
     const m=this.getTransform();
     const [image,sx,,,,x,y,w,h]=args;
     const point=m.transformPoint({x:x+w/2,y:y+h/2});
     window.__paintedGuardian={center:point.x/devicePixelRatio,frame:sx/image.naturalHeight};
    }
    return drawImage.apply(this,args);
   };
   prototype.stroke=function(...args){
    if(this.canvas.id==='game'&&this.strokeStyle==='#f8edc2'&&this.lineWidth===2){
     const m=this.getTransform();
     window.__guardianWorld={scale:m.a,dx:m.e};
    }
    return stroke.apply(this,args);
   };
   prototype.roundRect=function(...args){
    if(this.canvas.id==='game'&&typeof this.fillStyle==='string'&&(this.fillStyle==='#102234ed'||this.fillStyle.includes('16, 34, 52'))){
     const m=this.getTransform();
     window.__guardianPaint={scale:[m.a,m.d],translation:[m.e,m.f],rect:args.slice(0,4)};
    }
    return roundRect.apply(this,args);
   };
  });
  await page.goto(base+'?e2e=1',{waitUntil:'commit'});
  try{await page.waitForFunction(()=>!!window.__OHANA_E2E,undefined,{timeout:60000});}
  catch(error){throw new Error('Game did not boot in '+name+' '+JSON.stringify({errors,failedRequests}),{cause:error});}
  await page.clock.install();await page.clock.pauseAt(new Date(Date.now()+1000));
  const read=()=>page.evaluate(()=>window.__OHANA_E2E.state());
  const tick=async n=>{
   await page.evaluate(n=>window.__OHANA_E2E.step(n),n);
   await page.clock.runFor(16);
   return read();
  };
  await page.evaluate(()=>{const e=window.__OHANA_E2E;e.startWorld1('kilo');e.loadRoom('w1-final');});
  let s=await tick(30);
  for(let i=0;i<30&&s.gauntlet?.phase!=='gathering';i++){
   if(s.world1Cine)await page.keyboard.press('Enter');
   s=await tick(60);
  }
  assert.equal(s.gauntlet?.phase,'gathering');
  const tokens=await page.evaluate(async hero=>(await import('/systems/final-ritual.js')).ritualTokenPositions(hero),hero);
  for(const token of tokens){
   await page.evaluate(x=>{const e=window.__OHANA_E2E,p=e.state().player;e.setPlayer(x-p.w/2,1134-p.h);},token.x);
   s=await tick(3);
  }
  for(let i=0;i<30&&s.gauntlet?.phase!=='fight';i++){
   if(s.world1Cine)await page.keyboard.press('Enter');
   s=await tick(60);
  }
  assert.equal(s.gauntlet?.phase,'fight');
  await page.evaluate(()=>{
   const e=window.__OHANA_E2E,s=e.state();
   e.setPlayer(s.gauntlet.guardian.x-140,1134-s.player.h);
  });
  for(let i=0;i<40&&s.gauntlet.guardian.phase!=='warn';i++)s=await tick(10);
  assert.equal(s.gauntlet.guardian.phase,'warn');
  for(let i=0;i<6;i++){
   await page.clock.runFor(90);
   if(/AVISO/.test(await page.locator('#world1-guardian-a11y').textContent()))break;
  }
  const layout=await page.evaluate(()=>{
   const a11y=document.getElementById('world1-guardian-a11y')?.textContent;
   const buttons=[...document.querySelectorAll('#touch button')].map(button=>button.getBoundingClientRect())
    .filter(r=>r.width>0&&r.height>0).map(r=>[r.x,r.y,r.width,r.height]);
   return {paint:window.__guardianPaint,world:window.__guardianWorld,sprite:window.__paintedGuardian,a11y,buttons,objective:!!document.querySelector('.game-notification[data-persistent="1"]'),viewport:[innerWidth,innerHeight],noticeTop:parseFloat(document.body.style.getPropertyValue('--guardian-notice-top'))};
  });
  assert.equal(s.runtimeFaults,0,JSON.stringify({error:s.lastRuntimeFault,errors,layout}));
  assert.ok(layout.a11y.includes(KEEPSAKES[hero].guardian),JSON.stringify(layout));
  assert.match(layout.a11y,/AVISO/);
  assert.ok(layout.sprite,'the live guardian draws the redrawn enemy');
  assert.ok(layout.paint,JSON.stringify(layout));
  const [x,y,w,h]=layout.paint.rect;
  assert.ok(x>=0&&y>=0&&x+w<=width+.5&&y+h<=height+.5,JSON.stringify(layout));
  assert.deepEqual(layout.paint.translation,[0,0]);
  assert.equal(layout.objective,false,'the guardian card owns the current objective');
  if(width<700){
   const sprite=layout.sprite;
   assert.ok(sprite.center>35&&sprite.center<width-35,JSON.stringify(sprite));
   if(hero==='kilo'){
    assert.ok(layout.world,'the fight rendered in world space');
    const dpr=layout.paint.scale[0],project=worldX=>(layout.world.scale*(worldX-s.camera.x)+layout.world.dx)/dpr;
    const playerX=project(s.player.x+s.player.w/2),guardianX=project(s.gauntlet.guardian.x+s.gauntlet.guardian.w/2);
    assert.ok(playerX>12&&playerX<width-12&&guardianX>12&&guardianX<width-12,JSON.stringify({name,playerX,guardianX}));
   }
  }
  assert.ok(layout.noticeTop>=y+h+8);
  assert.ok(layout.buttons.every(([bx,by,bw,bh])=>bx>=x+w||bx+bw<=x||by>=y+h||by+bh<=y),JSON.stringify(layout));
  assert.deepEqual(errors,[]);
  const warning=s.gauntlet.guardian.technique.name;
  await page.screenshot({path:`test-results/v603/guardian-${name}.png`});
  if(name==='desktop'){
   await page.evaluate(()=>{
    const e=window.__OHANA_E2E,s=e.state();
    e.setPlayer(s.gauntlet.guardian.x-548,1134-s.player.h);
   });
   const seen=new Set();
   const shots={jump:'salto',guard:'guardia',summon:'invocacion',impact:'aterrizaje'};
   for(let i=0;i<165&&!(seen.has('jump')&&seen.has('impact'));i++){
    s=await tick(5);
    const pose=s.gauntlet?.guardian?.pose;
    if(!pose)continue;
    if(!seen.has(pose)&&shots[pose]){
     await page.screenshot({path:`test-results/v603/tambor-${shots[pose]}.png`});
    }
    seen.add(pose);
   }
   assert.ok(['step','guard','summon','jump','impact'].every(pose=>seen.has(pose)),JSON.stringify([...seen]));
   assert.equal(s.runtimeFaults,0);
   assert.deepEqual(errors,[]);
  }
  let touchDash=false;
  if(mobile&&hero==='kilo'){
   const dash=page.locator('#touch .touch-btn[data-k="shift"]');
   assert.ok(await dash.isVisible(),'dashboard must leave a reachable dash control');
   const before=await read();
   await dash.tap();
   const after=await tick(8);
   assert.ok(Math.abs(after.player.x-before.player.x)>10,JSON.stringify({name,before:before.player,after:after.player}));
   assert.equal(after.runtimeFaults,0);
   touchDash=true;
  }
  report.push({name,hero,warning,touchDash,...layout});
  await context.close();
 }
 await fs.writeFile('test-results/v603/guardian-presentation.json',JSON.stringify(report,null,2));
 console.log('PASS actual warnings and guardian HUD without input overlap in '+report.length+' viewport/guardian combinations');
}finally{await browser.close();server.closeAllConnections();server.close();}
