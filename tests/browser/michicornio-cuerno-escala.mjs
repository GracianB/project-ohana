import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';
const server=await startServer(0);let browser;
try{
 browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_BIN?{executablePath:process.env.CHROMIUM_BIN}:{})});
 const page=await browser.newPage({viewport:{width:900,height:700}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`http://127.0.0.1:${server.address().port}/index.html`);
 const audit=await page.evaluate(async()=>{
  const {default:art}=await import('/characters/art/cat.js');
  const {MICHI_CORE_TARGET,MICHI_SCALE}=await import('/characters/visual-size.js');
  const {R}=await import('/characters/rig.js');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=420;
  const ctx=canvas.getContext('2d');
  const near=(d,i,r,g,b,tol=60)=>Math.abs(d[i]-r)<tol&&Math.abs(d[i+1]-g)<tol&&Math.abs(d[i+2]-b)<tol;
  const render=(form,scale,extra={})=>{
   ctx.reset();ctx.save();ctx.translate(210,330);ctx.scale(scale,scale);
   art.draw(ctx,{form,state:'idle',t:0,reduceMotion:true,look:{x:1,y:0},...extra},R);ctx.restore();
   const d=ctx.getImageData(0,0,420,420).data;
   let top=420,bottom=0,left=420,right=0,coreTop=420;
   for(let y=0;y<420;y++)for(let x=0;x<420;x++){const a=d[(y*420+x)*4+3];
    if(a>8){top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);}
    if(a>60)coreTop=Math.min(coreTop,y);} // core excludes the faint pearl halo
   let ivory=0,gold=0;const bandH=Math.max(6,(330-top)*.25);
   for(let y=top;y<top+bandH;y++)for(let x=210-(right-left)*.18;x<210+(right-left)*.18;x++){
    const i=(y*420+Math.round(x))*4;if(d[i+3]<8)continue;
    if(near(d,i,255,240,198))ivory++;if(near(d,i,232,195,122))gold++;}
   return{top,bottom,left,right,corePx:330-coreTop,height:bottom-top+1,width:right-left+1,ivory,gold,url:canvas.toDataURL()};
  };
  const forms=[];
  for(let f=0;f<5;f++){
   const full=render(f,MICHI_SCALE[f]);
   const again=render(f,MICHI_SCALE[f]);
   const mini=render(f,MICHI_SCALE[f]*40/MICHI_CORE_TARGET[f],{hornMini:true});
   forms.push({f,target:MICHI_CORE_TARGET[f],...full,url:undefined,
    deterministic:full.url===again.url,miniIvory:mini.ivory,miniGold:mini.gold});
  }
  return forms;
 });
 console.log('Michicornio core/envelope:',JSON.stringify(audit));
 for(const row of audit){
  assert.ok(Math.abs(row.corePx-row.target)<=Math.max(4,row.target*.06),
   `F${row.f} core medido ${row.corePx}px vs objetivo ${row.target}px: ajustar MICHI_ART_CORE[${row.f}]`);
  assert.ok(row.height<=row.target*1.35+6,`F${row.f} envelope ${row.height}px > 1.35x core`);
  assert.ok(row.ivory>2&&row.gold>0,`F${row.f} cuerno no detectado (marfil ${row.ivory}, dorado ${row.gold})`);
  assert.ok(row.miniIvory>0,`F${row.f} cuerno ilegible a 40px`);
  assert.ok(row.deterministic,`F${row.f} render reducido no determinista`);
 }
 for(let f=1;f<5;f++)assert.ok(audit[f].corePx>audit[f-1].corePx,
  `core no monótono F${f-1}->F${f}: ${audit[f-1].corePx}->${audit[f].corePx}`);
 assert.deepEqual(errors,[]);
 console.log('PASS: cuerno presente en 5 formas, core monótono medido, miniatura legible, determinista');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
