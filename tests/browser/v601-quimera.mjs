// Art/viewport fixtures only. The separate clean campaign earns the victory.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import{chromium}from'playwright';import{startServer}from'./server.mjs';
const server=await startServer(0);let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium'});const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await fs.mkdir('test-results/v601',{recursive:true});await page.goto(`http://127.0.0.1:${server.address().port}/previews/quimera-design.html`);await page.waitForFunction(()=>window.previewReady);
const sheet=await page.evaluate(async()=>{
 const {drawQuimeraCreature}=await import('/systems/quimera-art.js');
 const atlas=new Image();
 atlas.src='/assets/sprites/guardians/quimera-head-ohana.webp';
 await atlas.decode();
 if(atlas.naturalWidth!==4*atlas.naturalHeight)throw Error('Quimera needs four facial poses');
 const canvas=document.createElement('canvas');
 canvas.width=1280;canvas.height=330;
 const c=canvas.getContext('2d'),faces=new Set(),modes=['idle','warn','rest','attack'];
 const labels=['I · Cautiverio','II · Despertar','III · Desgarro','IV · Último eco'];
 const drawImage=c.drawImage.bind(c);
 c.drawImage=(image,...args)=>{
  if(image.src===atlas.src)faces.add(args[0]/atlas.naturalHeight);
  drawImage(image,...args);
 };
 for(let i=0;i<4;i++){
  const x=i*320,phase=i+1,mode=modes[i];
  c.fillStyle=i%2?'#20364b':'#182c43';c.fillRect(x,0,320,330);
  c.save();c.translate(x+160,283);c.scale(.56,.56);
  drawQuimeraCreature(c,{x:-115,y:-290,h:290,w:230,phase,hp:100,_fusion:{mode,attack:'rayos',clock:28,warnMax:70}},undefined,90,true);
  c.restore();
  c.fillStyle='#ffedcd';c.font='700 18px sans-serif';c.textAlign='center';c.fillText(labels[i],x+160,309);
 }
 if(faces.size!==4)throw Error('Combat modes must select all four new facial drawings');
 return canvas.toDataURL().split(',')[1];
});
await fs.writeFile('test-results/v601/quimera-cuatro-fases.png',Buffer.from(sheet,'base64'));
for(const phase of ['1','2','3','4'])for(const pose of ['rest','warn','attack','hurt','dead']){await page.selectOption('#phase',phase);await page.selectOption('#pose',pose);await page.waitForTimeout(50);await page.screenshot({path:`test-results/v601/quimera-${phase}-${pose}.png`});}
await page.setViewportSize({width:390,height:844});await page.selectOption('#pose','rest');await page.locator('#reduce').check();await page.waitForTimeout(80);const pixels=()=>page.locator('canvas').evaluate(c=>c.toDataURL());const a=await pixels();await page.waitForTimeout(100);assert.equal(await pixels(),a);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.screenshot({path:'test-results/v601/quimera-mobile.png'});assert.deepEqual(errors,[]);console.log('PASS 20 Quimera art states, mobile framing and reduced motion');
}finally{await browser?.close();server.closeAllConnections();server.close();}
