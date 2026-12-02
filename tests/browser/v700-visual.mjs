import assert from'node:assert/strict';import fs from'node:fs/promises';import{chromium}from'playwright';import{startServer}from'./server.mjs';
const server=await startServer(0),browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium'}),dir='test-results/v700';
try{
 await fs.mkdir(dir,{recursive:true});const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(`http://127.0.0.1:${server.address().port}/gallery.html`);
 const report=await page.evaluate(async()=>{
  const {drawQuimeraCreature}=await import('/systems/quimera-art.js'),{drawQuimeraSanctum}=await import('/systems/quimera-regalia.js'),{drawLivingEclipse}=await import('/systems/quimera-eclipse.js'),{drawQuimeraArena,updateQuimeraArena}=await import('/systems/quimera-arena.js'),{drawQuimeraStars,drawQuimeraMinion}=await import('/systems/quimera-pressure.js'),{createFusionBoss,FUSION_ATTACKS,drawFusionBoss,drawFusionAttackTelegraphs}=await import('/systems/fusion-boss.js'),{playWorld1Cine,drawWorld1Cine}=await import('/systems/world1-cine.js');
  const canvas=document.createElement('canvas');canvas.width=640;canvas.height=700;const c=canvas.getContext('2d'),alphaChecks=[],purity=[],stable=[];
  const boss=createFusionBoss();boss.x=180;boss.y=350;Object.assign(boss._fusion,{mode:'warn',attack:'rayos',clock:30,warnMax:78,target:{x:100,y:400},marks:[110,310,510],pressure:{stars:[{id:1,x:100,y:600,life:100,age:40}],minions:[]}});
  const g={roomId:'w1-final',boss,player:{x:80,y:580,w:32,h:48},platforms:[],secrets:{}};updateQuimeraArena(g);
  const painters=[()=>drawQuimeraCreature(c,boss,{},100),()=>drawQuimeraSanctum(c,{x:320,y:250,width:640,height:700,boss,player:g.player}),()=>drawLivingEclipse(c,{x:320,y:250,radius:180,boss,player:g.player}),()=>drawQuimeraArena(c,g,{},100),()=>drawQuimeraStars(c,g,{},100),()=>drawQuimeraMinion(c,{kind:'eclipse-hunter',x:100,y:500,w:38,h:42,hp:50,max:50,facing:-1,mode:'wind',clock:20,target:{x:350,y:600},leapWarn:true},{},100),()=>drawFusionAttackTelegraphs(c,boss,{},100)];
  for(const paint of painters){c.clearRect(0,0,640,700);c.globalAlpha=0;const before=JSON.stringify(g);paint();alphaChecks.push(c.getImageData(0,0,640,700).data.every(v=>v===0));purity.push(before===JSON.stringify(g));c.globalAlpha=1;}
  const sheet=document.createElement('canvas');sheet.width=1600;sheet.height=1040;const sc=sheet.getContext('2d');
  for(let phase=1;phase<=4;phase++)for(const [row,mode]of['rest','warn'].entries()){
   boss.phase=phase;boss.hp=100;Object.assign(boss._fusion,{mode,attack:'aliento'});const tile=document.createElement('canvas');tile.width=400;tile.height=520;const tc=tile.getContext('2d');tc.translate(200,445);tc.scale(.88,.88);const actor={...boss,x:-115,y:-290};drawQuimeraCreature(tc,actor,{},90,true);const a=tile.toDataURL();tc.save();tc.resetTransform();tc.clearRect(0,0,tile.width,tile.height);tc.restore();drawQuimeraCreature(tc,actor,{},990,true);stable.push(a===tile.toDataURL());sc.fillStyle=phase%2?'#10192a':'#1a2235';sc.fillRect((phase-1)*400,row*520,400,520);sc.drawImage(tile,(phase-1)*400,row*520);sc.fillStyle='#d9d5b8';sc.font='18px sans-serif';sc.fillText('FASE '+phase+' · '+mode,(phase-1)*400+20,row*520+30);
  }
  for(const name of ['sala-de-espejos','bahia-del-reencuentro']){
   const img=new Image();img.src='/assets/cinema/'+name+'.webp';await img.decode();
   if(img.naturalWidth<1200)throw Error('Missing cinema plate: '+name);
  }
  const reunion={};
  for(const [width,height] of [[390,844],[1280,900]]){
   const tile=document.createElement('canvas');tile.width=width;tile.height=height;
   const ctx=tile.getContext('2d'),scene={player:{id:'ia',evo:4},reduceMotion:true};
   playWorld1Cine(scene,'ending');
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
   scene.world1Cine.i=2;scene.world1Cine.t=100;
   const shot=scene.world1Cine.shots[2];
   assertCast(shot.heroes);
   drawWorld1Cine(ctx,scene,width,height,70);
   reunion[width]=tile.toDataURL().split(',')[1];
  }
  function assertCast(heroes){
   if(new Set(heroes).size!==12||!heroes.includes('nacar')||!heroes.includes('ia'))throw Error('Reunion cast is incomplete');
  }
  await document.fonts.ready;
  const arrivals=[];
  for(const hero of ['stitcho','chispin','cuerno','dragon','dino','frita','pizza','yomi','ia']){
   const roomHero=hero==='ia'?'yomi':hero;
   const scene={player:{id:hero,evo:0},reduceMotion:true};
   playWorld1Cine(scene,'roomEnter',roomHero);
   const shots=scene.world1Cine.shots;
   if(shots.length!==2||shots.some(shot=>shot.heroes[0]!==hero))throw Error('Invalid arrival cast or shot count: '+hero);
   c.reset();scene.world1Cine.t=50;drawWorld1Cine(c,scene,640,700,70);
   const first=c.getImageData(0,0,640,700).data;
   c.reset();scene.world1Cine.t=90;drawWorld1Cine(c,scene,640,700,900);
   const second=c.getImageData(0,0,640,700).data;
   let changed=0,minX=640,minY=700,maxX=0,maxY=0;
   for(let i=0;i<first.length;i+=4)if(first.slice(i,i+4).some((v,j)=>v!==second[i+j])){
    const x=(i/4)%640,y=Math.floor(i/4/640);changed++;minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
   }
   if(changed)throw Error('Reduced motion shifted '+hero+': '+JSON.stringify({changed,minX,minY,maxX,maxY}));
   arrivals.push(hero);
  }
  const scenes=[];for(const reduce of[false,true])for(const id of['bossIntro','bossDefeat','ending']){const scene={player:{id:'kilo',evo:4},reduceMotion:reduce};playWorld1Cine(scene,id);for(let i=0;i<scene.world1Cine.shots.length;i++){scene.world1Cine.i=i;for(const progress of[.1,.5,.9]){scene.world1Cine.t=scene.world1Cine.shots[i].dur*progress;drawWorld1Cine(c,scene,640,700,70);scenes.push({id,i,reduce,progress});}}}
  const attacks=[];for(const attack of Object.keys(FUSION_ATTACKS)){boss._fusion.mode='warn';boss._fusion.attack=attack;boss._fusion.marks=['red'].includes(attack)?[{x:300,y:400}]:[110,310,510];drawFusionAttackTelegraphs(c,boss,{},100);drawFusionBoss(c,boss,{},100);attacks.push(attack);}
  return{alphaChecks,purity,stable,scenes:scenes.length,attacks,arrivals,reunion,image:sheet.toDataURL().split(',')[1]};
 });
 assert.ok(report.alphaChecks.every(Boolean),JSON.stringify(report.alphaChecks));assert.ok(report.purity.every(Boolean));assert.ok(report.stable.every(Boolean));assert.equal(report.attacks.length,10);assert.equal(report.arrivals.length,9);await fs.writeFile(`${dir}/four-phases.png`,Buffer.from(report.image,'base64'));delete report.image;
 for(const [width,image] of Object.entries(report.reunion))await fs.writeFile(`${dir}/reencuentro-${width}.png`,Buffer.from(image,'base64'));delete report.reunion;
 await page.goto(`http://127.0.0.1:${server.address().port}/previews/quimera-design.html?phase=4&pose=warn&attack=aliento&reduce=1`);await page.waitForFunction(()=>window.previewReady);assert.equal(await page.locator('#phase').inputValue(),'4');assert.equal(await page.locator('#pose').inputValue(),'warn');assert.ok(await page.locator('#reduce').isChecked());await page.reload();await page.waitForFunction(()=>window.previewReady);assert.equal(await page.locator('#phase').inputValue(),'4');assert.equal(await page.locator('#attack').inputValue(),'aliento');await page.screenshot({path:`${dir}/studio-phase4.png`});assert.deepEqual(errors,[]);await fs.writeFile(`${dir}/visual-validation.json`,JSON.stringify({...report,errors},null,2));console.log('PASS V700: all layer fades and purity, reduced motion, 10 attacks, all final films and reproducible studio links');
}finally{await browser.close();server.closeAllConnections();server.close();}
