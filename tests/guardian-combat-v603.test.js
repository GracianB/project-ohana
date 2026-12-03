import test from'node:test';import assert from'node:assert/strict';
import{gauntletPresentation,updateFinalGauntlet,updateGauntletGuardian,resolveGuardianProjectileContact}from'../systems/final-gauntlet.js';import{damageEnemy}from'../systems/mutations.js';import{KEEPSAKES,KEEPSAKE_ORDER}from'../systems/keepsakes.js';import{guardianRhythm}from'../systems/guardian-techniques.js';import{combatDifficulty}from'../systems/combat-difficulty.js';
function fixture(hero='kilo',difficulty='normal'){
 const old=globalThis.localStorage;globalThis.localStorage={getItem:k=>k==='ohana-difficulty'?difficulty:null};
 const g={roomId:'w1-final',world1Seals:[...KEEPSAKE_ORDER],keepsakeStorage:{getItem:()=>JSON.stringify(KEEPSAKE_ORDER.slice(0,KEEPSAKE_ORDER.indexOf(hero)))},player:{x:8600,y:1074,w:50,h:60,vx:0,grounded:true},projectiles:[],enemies:[]};updateFinalGauntlet(g);const e=g.finalGauntlet.guardian,b=e[KEEPSAKES[hero].key];
 return{g,e,b,tick:()=>updateGauntletGuardian(e,g,()=>{}),restore:()=>{globalThis.localStorage=old;}};
}
function until(f,predicate,limit=1500){for(let n=0;n<limit;n++){if(predicate())return;f.tick();}assert.fail('state transition timeout');}
test('V603: easy, normal and hard change guardian health, warning and recovery independently',()=>{
 const out=[];for(const difficulty of ['easy','normal','hard']){const f=fixture('kilo',difficulty);try{until(f,()=>f.b.phase==='warn');out.push({hp:f.e.max,warn:f.b.clock,...guardianRhythm(combatDifficulty(difficulty))});}finally{f.restore();}}
 assert.ok(out[0].hp<out[1].hp&&out[1].hp<out[2].hp);assert.ok(out[0].warn>out[1].warn&&out[1].warn>out[2].warn);assert.ok(out[0].rest>out[1].rest&&out[1].rest>out[2].rest);
});
test('V603: spending an opening closes armour and starts a full readable warning',()=>{
 const f=fixture();try{until(f,()=>f.b.phase==='rest');const hp=f.e.hp;damageEnemy(f.e,100000);assert.ok(f.e.hp<hp);assert.equal(f.e.damageWindowRemaining,0);f.tick();assert.equal(f.b.phase,'warn');assert.equal(f.b.clock,60);assert.equal(f.e.damageTakenScale,0);const after=f.e.hp;damageEnemy(f.e,100000);assert.equal(f.e.hp,after);}finally{f.restore();}
});
test('V603: every guardian commits three distinct techniques without tracking during warnings',()=>{
 for(const hero of KEEPSAKE_ORDER){const f=fixture(hero);try{const names=new Set();for(let round=0;round<3;round++){until(f,()=>f.b.phase==='warn');names.add(f.b.technique.name);const frozen=JSON.stringify({target:f.b.target,marks:f.b.marks,beams:f.b.beamYs,path:f.b.chargePath});f.g.player.x+=120;f.g.player.y-=50;for(let k=0;k<20;k++)f.tick();assert.equal(JSON.stringify({target:f.b.target,marks:f.b.marks,beams:f.b.beamYs,path:f.b.chargePath}),frozen,'no tracking after commitment: '+hero);until(f,()=>f.b.phase==='attack');until(f,()=>f.b.phase==='rest');}assert.equal(names.size,3,hero+' has three authored moves');}finally{f.restore();}}
});
test('V603: charge corridor predicts the real final position, including arena limits',()=>{
 const f=fixture('cuerno');try{until(f,()=>f.b.phase==='warn');const path={...f.b.chargePath};until(f,()=>f.b.phase==='attack');until(f,()=>f.b.phase==='rest');assert.ok(Math.abs(f.e.x+f.e.w/2-path.to)<.01);}finally{f.restore();}
});
test('V603: distant camping draws the guardian closer only before warning commitment',()=>{
 const f=fixture();try{until(f,()=>f.b.phase==='rest');const from=f.e.x;for(let i=0;i<25;i++)f.tick();assert.ok(f.e.x<from);until(f,()=>f.b.phase==='warn');const x=f.e.x;f.g.player.x+=1500;for(let i=0;i<20;i++)f.tick();assert.equal(f.e.x,x);}finally{f.restore();}
});
test('Tambor solo walks, braces, lands on its second wave and lowers its guard',()=>{
 const f=fixture();
 try{
  f.g.finalRitualEnabled=true;
  const beats=[];f.g.onGauntletBeat=beat=>beats.push(beat);
  const floor=f.e.y;
  until(f,()=>f.b.pose==='guard');
  until(f,()=>f.b.pose==='step');
  f.g.player.x=f.e.x-180;
  f.tick();
  assert.equal(f.b.pose,'rest');
  f.b.turn=2;
  until(f,()=>f.b.phase==='warn');
  assert.equal(f.b.attack,2);
  until(f,()=>f.b.pose==='attack');
  until(f,()=>f.b.pose==='jump');
  assert.ok(f.e.y<floor);
  assert.match(gauntletPresentation(f.g).status,/ATERRIZAR/);
  const projectileCount=f.g.projectiles.length;
  until(f,()=>f.b.pose==='impact');
  assert.equal(f.e.y,floor);
  assert.equal(f.g.projectiles.length,projectileCount+2);
  assert.equal(beats.filter(x=>x==='landing').length,1);
  until(f,()=>f.b.pose==='guard');
  assert.equal(f.e.damageTakenScale,0);
  until(f,()=>f.b.pose==='rest');
  assert.equal(f.e.damageTakenScale,1);
  f.e.hp=Math.floor(f.e.max*.45);
  until(f,()=>f.b.pose==='summon');
  assert.equal(f.b.technique.name,'Compás partido');
  assert.match(gauntletPresentation(f.g).status,/INVOCA/);
 }finally{f.restore();}
});
test('Aracne takes a recoil hop and plants for the committed second volley',()=>{
 const f=fixture('stitcho');
 try{
  f.g.finalRitualEnabled=true;
  const floor=f.e.y;
  until(f,()=>f.b.pose==='step');
  f.e.hp=Math.floor(f.e.max*.45);
  until(f,()=>f.b.pose==='summon');
  const target={...f.b.target};
  until(f,()=>f.b.pose==='attack');
  assert.equal(f.g.projectiles.length,2);
  until(f,()=>f.b.pose==='jump');
  assert.ok(f.e.y<floor);
  until(f,()=>f.b.pose==='aim');
  assert.equal(f.e.y,floor);
  assert.deepEqual(f.b.target,target);
  until(f,()=>f.g.projectiles.length>2);
  assert.equal(f.g.projectiles.length,6);
  until(f,()=>f.b.pose==='guard');
  assert.equal(f.e.damageTakenScale,0);
  f.g.player.x=f.e.x-180;
  until(f,()=>f.b.pose==='rest');
  assert.equal(f.e.damageTakenScale,1);
 }finally{f.restore();}
});
test('Titán discharges the exterior columns, takes flight and lands before the central mark',()=>{
 const f=fixture('chispin');
 try{
  f.g.finalRitualEnabled=true;
  const floor=f.e.y;
  until(f,()=>f.b.pose==='glide');
  f.e.hp=Math.floor(f.e.max*.45);
  until(f,()=>f.b.phase==='warn');
  assert.match(gauntletPresentation(f.g).status,/EXTERIORES/);
  const marks=[...f.b.marks];
  until(f,()=>f.b.pose==='strike');
  assert.equal(f.g.projectiles.length,2);
  until(f,()=>f.b.pose==='flight');
  assert.ok(f.e.y<floor);
  until(f,()=>f.b.pose==='land');
  assert.equal(f.e.y,floor);
  until(f,()=>f.b.pose==='summon');
  assert.match(gauntletPresentation(f.g).status,/CENTRAL/);
  assert.deepEqual(f.b.marks,marks);
  until(f,()=>f.g.projectiles.length===3);
  assert.equal(f.g.projectiles[2].x+f.g.projectiles[2].w/2,f.b.target.x);
  assert.equal(f.e.damageTakenScale,0);
  f.g.player.x=f.e.x-180;
  until(f,()=>f.b.pose==='rest');
  assert.equal(f.e.damageTakenScale,1);
 }finally{f.restore();}
});
test('León del Eclipse commits both fans and lands before the second warning',()=>{
 const f=fixture('cat');
 try{
  f.g.finalRitualEnabled=true;
  const floor=f.e.y;
  until(f,()=>f.b.pose==='prowl');
  f.e.hp=Math.floor(f.e.max*.45);
  until(f,()=>f.b.pose==='invoke');
  const mark={...f.b.target};
  until(f,()=>f.b.pose==='swipe');
  const first=f.g.projectiles.length;
  assert.ok(first>1);
  until(f,()=>f.b.pose==='leap');
  assert.ok(f.e.y<floor);
  f.g.player.x+=100;
  until(f,()=>f.b.pose==='windup');
  assert.equal(f.e.y,floor);
  assert.match(gauntletPresentation(f.g).status,/SEGUNDO ABANICO/);
  assert.deepEqual(f.b.target,mark);
  until(f,()=>f.b.pose==='returnSwipe');
  assert.ok(f.g.projectiles.length>first);
  assert.equal(f.e.damageTakenScale,0);
  f.g.player.x=f.e.x-180;
  until(f,()=>f.b.pose==='rest');
  assert.equal(f.e.damageTakenScale,1);
 }finally{f.restore();}
});
test('all six remaining guardians tie illustrated poses to real movement, attack and openings',()=>{
 const expected={
  cuerno:['brace','trot','lowerAntlers','feint','gallop','kneel'],
  dragon:['foldWings','stride','inhale','breatheFire','bank','cool'],
  dino:['shellGuard','stomp','brace','jump','land','exposeShell'],
  frita:['clawGuard','scuttle','liftClaws','vent','closeClaws','restClaws'],
  pizza:['peelGuard','shuffle','readyPeel','sweep','reload','leanOnPeel'],
  yomi:['sealBook','drift','openBook','project','turnPage','bow']
 };
 for(const [hero,[guard,walk,warn,first,second,rest]] of Object.entries(expected)){
  const f=fixture(hero);
  try{
   f.g.finalRitualEnabled=true;
   const floor=f.e.y,startX=f.e.x;
   f.tick();
   assert.equal(f.b.pose,guard,hero);
   assert.equal(f.b.guardClosed,true,hero);
   until(f,()=>f.b.pose===walk);
   assert.notEqual(f.e.x,startX,hero);
   f.e.hp=Math.floor(f.e.max*.45);
   until(f,()=>f.b.pose===warn);
   assert.equal(f.b.attack,3,hero);
   const target={...f.b.target};
   f.g.player.x+=90;
   until(f,()=>f.b.pose===first);
   assert.equal(f.b.phase,'attack',hero);
   assert.equal(f.e.damageTakenScale,0,hero);
   until(f,()=>f.b.pose===second);
   assert.deepEqual(f.b.target,target,hero);
   if(hero==='dragon'){f.tick();assert.ok(f.e.y<floor);}
   if(hero==='dino')assert.equal(f.e.y,floor);
   f.g.player.x=f.e.x-180;
   until(f,()=>f.b.pose===rest);
   assert.equal(f.e.damageTakenScale,1,hero);
  }finally{f.restore();}
 }
});
test('V603: beams remain visible and dangerous for their duration through an invulnerable graze',()=>{
 for(const kind of ['prism','lightning','geysers','ember']){const p={invuln:20,health:100},pr={gauntlet:kind,life:28,dmg:25};const hurt=n=>{p.health-=n;p.invuln=50;};assert.equal(resolveGuardianProjectileContact(pr,p,hurt),true);assert.equal(pr.life,28);assert.equal(p.health,100);p.invuln=0;resolveGuardianProjectileContact(pr,p,hurt);assert.equal(p.health,75);assert.equal(pr.life,28);resolveGuardianProjectileContact(pr,p,hurt);assert.equal(p.health,75,'no repeated damage through immunity');}
 const pr={gauntlet:'orb',life:100,dmg:20};resolveGuardianProjectileContact(pr,{invuln:3},()=>assert.fail());assert.equal(pr.life,0);assert.equal(resolveGuardianProjectileContact({life:20},{invuln:0},()=>assert.fail()),false,'legacy contact remains owned by the game');
});

test('V603: a guardian waits to enter the phone camera before starting its opening',()=>{
 const f=fixture();try{f.g.cam={x:8400,y:457};f.g.viewW=390;for(let k=0;k<300;k++)f.tick();assert.equal(f.b.phase,'idle');assert.equal(f.g.projectiles.length,0);f.g.cam.x=9100;until(f,()=>f.b.phase==='rest');assert.ok(f.e.damageWindowRemaining>0);}finally{f.restore();}
});

test('every solo guardian has a committed second-phase signature with active attacks',()=>{
 const names=new Set();
 for(const difficulty of ['easy','normal','hard'])for(const hero of KEEPSAKE_ORDER){
  const f=fixture(hero,difficulty);
  try{
   f.g.finalRitualEnabled=true;
   until(f,()=>f.b.phase==='rest');
   f.e.hp=Math.floor(f.e.max*.45);
   until(f,()=>f.b.phase==='warn');
   assert.equal(f.b.stage,2,hero);assert.equal(f.b.attack,3,hero);names.add(f.b.technique.name);
   const frozen=JSON.stringify([f.b.target,f.b.marks,f.b.chargePath,f.b.beamYs]);
   f.g.player.x+=90;
   for(let i=0;i<20;i++)f.tick();
   assert.equal(JSON.stringify([f.b.target,f.b.marks,f.b.chargePath,f.b.beamYs]),frozen,hero);
   until(f,()=>f.b.phase==='attack');
   assert.ok(f.g.projectiles.length>0,hero);
   if(hero==='cuerno'){
    const {from,to}=f.b.chargePath;
    for(let i=0;i<15;i++)f.tick();
    assert.equal(f.e.x+f.e.w/2,from,'the fake-out does not move before the second warning');
    until(f,()=>f.b.phase==='rest');
    assert.ok(Math.abs(f.e.x+f.e.w/2-to)<1e-8,'the short charge respects the committed corridor');
   }else until(f,()=>f.b.phase==='rest');
   until(f,()=>f.b.phase==='warn');assert.ok(f.b.attack<3,'the signature alternates with the normal moves');
  }finally{f.restore();}
 }
 assert.equal(names.size,10);
});

test('solo guardian cues fire once per warning, first strike, follow-up and opening',()=>{
 const f=fixture('dino');
 try{
  const cues=[];
  f.g.finalRitualEnabled=true;
  f.g.onGauntletBeat=(beat,hero,signature)=>cues.push({beat,hero,signature});
  until(f,()=>f.b.phase==='rest');
  f.e.hp=Math.floor(f.e.max*.44);
  until(f,()=>f.b.phase==='attack');
  until(f,()=>f.b.phase==='rest');
  const combat=cues.filter(c=>c.beat!=='footstep');
  assert.deepEqual(combat.map(c=>c.beat),['opening','warn','strike','followup','landing','opening']);
  assert.ok(cues.some(c=>c.beat==='footstep'));
  assert.ok(cues.every(c=>c.hero==='dino'));
  assert.equal(combat[1].signature,true);
 }finally{f.restore();}
});
