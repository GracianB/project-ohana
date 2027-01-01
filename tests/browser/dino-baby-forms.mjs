// ohana-839 · Medición real bebé Dino: bbox alfa f0 70-74 (cresta crema),
// ancho, contraste mediano de borde vs verdes del capítulo, idle vivo y
// silueta 32px gris distinguible por forma. Hitbox intacta.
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
  const {drawCharacter}=await import('/characters/draw.js');
  const {ROSTER}=await import('/characters/roster.js');
  const render=(evo,t=0)=>{
   const canvas=document.createElement('canvas');canvas.width=canvas.height=700;
   const ctx=canvas.getContext('2d');
   const f=ROSTER.find(r=>r.id==='dino').forms[evo];
   const p={id:'dino',evo,x:350-f.w/2,y:450-f.h,w:f.w,h:f.h,color:f.color,vx:0,vy:0,grounded:true,facing:1,melee:0,invuln:0,speed:f.speed};
   const before=[p.x,p.y,p.w,p.h];
   drawCharacter(ctx,p,{x:0,y:0},t);
   const after=[p.x,p.y,p.w,p.h];
   const d=ctx.getImageData(0,0,700,700).data;
   let top=700,bottom=0,left=700,right=0,alpha=0;
   const edge=[];
   const A=(x,y)=>d[(y*700+x)*4+3];
   for(let y=1;y<699;y++)for(let x=1;x<699;x++)if(A(x,y)>150){
    top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);alpha++;
    if(A(x-1,y)<=150||A(x+1,y)<=150||A(x,y-1)<=150||A(x,y+1)<=150){
     const i=(y*700+x)*4;edge.push([d[i],d[i+1],d[i+2]]);
    }
   }
   // miniatura 32px gris: firma de silueta (celdas ocupadas)
   const cells=new Set();
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++)if(A(x,y)>150)
    cells.add(Math.floor((x-left)/Math.max(1,right-left)*32)+':'+Math.floor((y-top)/Math.max(1,bottom-top)*32));
   return {height:bottom-top+1,width:right-left+1,alpha,before,after,edge,cells:[...cells]};
  };
  const forms=[0,1,2,3,4].map(evo=>render(evo,40));
  const f0t0=render(0,0);
  const idle=[0,60,120].map(t=>render(0,t).alpha);
  const lum=([r,g,b])=>{const c=[r,g,b].map(v=>{v/=255;return v<=0.03928?v/12.92:((v+0.055)/1.055)**2.4});
   return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2];};
  const medianEdgeContrast=(bg)=>{
   const L=lum(bg);
   const ratios=f0t0.edge.map(px=>{const l=lum(px);const[hi,lo]=[l,L].sort((a,b)=>b-a);return (hi+0.05)/(lo+0.05);})
    .sort((a,b)=>a-b);
   return ratios[Math.floor(ratios.length/2)];
  };
  const strip=({edge,cells,...rest})=>rest;
  return {forms:forms.map(strip),f0t0:strip(f0t0),idle,
   edgeVsLight:medianEdgeContrast([0xb8,0xef,0x6b]),
   edgeVsDark:medianEdgeContrast([0x6f,0xd3,0x8b]),
   cells:forms.map(f=>f.cells)};
 });
 console.log('Dino baby/forms:',JSON.stringify({...audit,cells:audit.cells.map(c=>c.length)}));
 for(const t of ['f0t0'])assert.ok(audit[t].height>=70&&audit[t].height<=74,`bbox f0 t0 ${audit[t].height}px fuera de 70-74`);
 assert.ok(audit.forms[0].height>=70&&audit.forms[0].height<=74,`bbox f0 t40 ${audit.forms[0].height}px fuera de 70-74`);
 assert.ok(audit.forms[0].width>=46&&audit.forms[0].width<=96,`ancho f0 ${audit.forms[0].width}px`);
 for(let f=1;f<5;f++)assert.ok(audit.forms[f].height>audit.forms[f-1].height,
  `bbox crece F${f-1}->F${f}: ${audit.forms[f-1].height}->${audit.forms[f].height}`);
 for(const row of audit.forms)assert.deepEqual(row.before,row.after,'hitbox intacta');
 assert.ok(audit.edgeVsLight>=3,`borde mediano vs #b8ef6b ${audit.edgeVsLight.toFixed(2)} <3`);
 assert.ok(audit.edgeVsDark>=3,`borde mediano vs #6fd38b ${audit.edgeVsDark.toFixed(2)} <3`);
 assert.ok(new Set(audit.idle).size>1,'idle bebé se mueve (olisqueo/pisotón)');
 // 32px gris: siluetas de formas vecinas no idénticas (IoU < 0,92)
 for(let f=1;f<5;f++){
  const a=new Set(audit.cells[f-1]),b=new Set(audit.cells[f]);
  const inter=[...a].filter(c=>b.has(c)).length,union=new Set([...a,...b]).size;
  assert.ok(inter/union<0.92,`silueta 32px F${f-1}/F${f} IoU ${(inter/union).toFixed(2)}`);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: bebé cresta/panza medidos, borde >=3:1, formas monótonas, silueta 32px distinta');
}finally{await browser?.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
