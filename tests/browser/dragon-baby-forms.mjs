import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{})});
 const page=await browser.newPage({viewport:{width:900,height:900}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
 const audit=await page.evaluate(async()=>{
  const {ART}=await import('/characters/art/index.js');
  const {computePose,R}=await import('/characters/rig.js');
  const {heroHeightTarget,CANVAS_ANATOMY_HEIGHT}=await import('/characters/visual-size.js');
  const render=(evo,t=40,extra={})=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=700;
   const ctx=canvas.getContext('2d');
   const s=heroHeightTarget('dragon',evo)/CANVAS_ANATOMY_HEIGHT.dragon[evo];
   ctx.translate(350,450);ctx.scale(s,s);
   const p={id:'dragon',evo,x:0,y:0,w:20,h:22,vx:0,vy:0,grounded:true,facing:1,melee:0,speed:5,...extra};
   const pose={...computePose(p,t,{rng:()=>0.5}),reduceMotion:!!extra.reduceMotion};
   ART.dragon.draw(ctx,pose,R);
   const d=ctx.getImageData(0,0,700,700).data;
   let top=700,bottom=0,left=700,right=0,alpha=0;
   for(let y=0;y<700;y++)for(let x=0;x<700;x++)if(d[(y*700+x)*4+3]>150){
    top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);alpha++;}
   return {height:bottom-top+1,width:right-left+1,top,bottom,left,right,alpha,url:canvas.toDataURL()};
  };
  const forms=[0,1,2,3,4].map(evo=>({...render(evo),url:undefined}));
  const idle=[0,24,48,72].map(t=>render(0,t).alpha);
  const reducedA=render(0,0,{reduceMotion:true}),reducedB=render(0,60,{reduceMotion:true});
  const rest=render(0,40,{_poseOverride:'rest',_poseK:1});
  const taunt=render(0,40,{_poseOverride:'taunt',_poseK:0.5});
  return {forms,idle,reducedSame:reducedA.url===reducedB.url,
   rest:{height:rest.height,width:rest.width},taunt:{height:taunt.height,width:taunt.width}};
 });
 console.log('Dragon baby/forms:',JSON.stringify(audit));
 const f0=audit.forms[0];
 assert.ok(f0.height>=78&&f0.height<=92,`bbox bebé ${f0.height}px (ala firma, excepción <=92)`);
 assert.ok(f0.width>=60&&f0.width<=100,`ancho bebé ${f0.width}px`);
 for(let f=1;f<5;f++)assert.ok(audit.forms[f].height>audit.forms[f-1].height,
  `bbox crece F${f-1}->F${f}: ${audit.forms[f-1].height}->${audit.forms[f].height}`);
 assert.ok(new Set(audit.idle).size>1,'idle bebé se mueve (ala/cola/panza)');
 assert.ok(audit.reducedSame,'reduceMotion: silueta firma estática');
 assert.ok(audit.rest.height>0&&audit.taunt.height>0,'rest/taunt renderizan');
 assert.deepEqual(errors,[]);
 console.log('PASS: bebé masa/ala/contorno medidos, formas monótonas, idle vivo y reduced estático');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
