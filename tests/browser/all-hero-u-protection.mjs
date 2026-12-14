import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {startServer} from './server.mjs';

const server=await startServer(0);
let browser;
try{
 browser=await chromium.launch({headless:true});
 const page=await browser.newPage();
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/u-protection-preview',r=>r.fulfill({
  contentType:'text/html',body:'<canvas width="1000" height="600"></canvas>'
 }));
 await page.goto('http://127.0.0.1:'+server.address().port+'/u-protection-preview');
 const [result,rosterIds]=await Promise.all([
  page.evaluate(async()=>{
   const {ROSTER}=await import('/characters/roster.js');
   const {ART}=await import('/characters/art/index.js');
   const {drawCharacter}=await import('/characters/draw.js');
   const {useAbility,updateAbilityFx,clearAbilityFx}=await import('/systems/abilities.js');
   const ctx=document.querySelector('canvas').getContext('2d'),out=[];
   for(const def of ROSTER){
    const p={...def,...def.forms[4],evo:4,x:200,y:200,facing:1,vx:0,vy:0,grounded:true,health:100,maxHealth:200,cds:{},cdDur:{},xp:0};
    const g={player:p,roomId:'hub',enemies:[],projectiles:[],ghosts:[],platforms:[],worldW:1600,worldH:900,cam:{x:0,y:0},t:100,score:0,fx:{emit(){}},nums:{add(){}}};
    clearAbilityFx();
    if(!useAbility(g,3))throw Error('U failed '+def.id);
    for(let i=0;i<5;i++){g.t++;updateAbilityFx(g);}
    const art=ART[def.id],original=art.draw;
    let state='';
    art.draw=(c,pose,R)=>{state=pose.state;original(c,pose,R);};
    try{drawCharacter(ctx,p,{x:0,y:0},g.t);out.push({id:def.id,state});}
    finally{art.draw=original;}
    clearAbilityFx();
   }
   return out;
  }),
  page.evaluate(async()=>(await import('/characters/roster.js')).ROSTER.map(def=>def.id))
 ]);
 assert.equal(rosterIds.length,12,'the canonical hero roster contains twelve characters');
 assert.equal(result.length,12,'every canonical hero must receive a real U cast');
 assert.deepEqual(result.map(hero=>hero.id),rosterIds,'the U audit must cover every canonical hero');
 for(const hero of result)assert.notEqual(hero.state,'hurt',hero.id+' actual U renderer must not recoil as if damaged');
 assert.deepEqual(errors,[]);
 console.log('PASS: all twelve canonical U casts render without false hurt.');
}finally{
 await browser?.close();
 server.closeAllConnections();
 await new Promise(r=>server.close(r));
}
