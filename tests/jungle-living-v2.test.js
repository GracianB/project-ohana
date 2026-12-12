import test from 'node:test';
import assert from 'node:assert/strict';
import {enterJungleLiving,updateJungleLiving,interactJungleLiving,jungleLivingPrompt,jungleLivingAbility,jungleLivingSnapshot} from '../systems/jungle-living.js';

function makeGame(hero='kilo', room='jungle'){
  return {
    roomId: room,
    player: {id:hero,x:900,y:1000,w:48,h:64,vx:0,vy:0,health:80,maxHealth:100,xp:0,dead:false},
    secrets: {},
    score: 0,
    nums: {add(){}},
    reduceMotion: false,
    save(){ this._saved=(this._saved||0)+1; },
  };
}

test('enterJungleLiving creates state only in jungle and restores found secrets', () => {
  const g = makeGame('stitcho','jungle');
  g.secrets.jungle=['jungle-seed-a'];
  enterJungleLiving(g);
  assert.ok(g.jungleLiving);
  assert.equal(g.jungleLiving.seeds.length,3);
  assert.equal(g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-a').found, true);
  assert.equal(g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-b').found, false);
  const g2 = makeGame('stitcho','hub');
  enterJungleLiving(g2);
  assert.equal(g2.jungleLiving, null);
});

test('jungle creatures react to movement (moths scatter) but state stays decorative/local', () => {
  const g = makeGame('kilo','jungle');
  enterJungleLiving(g);
  const before = JSON.stringify({secrets:g.secrets,score:g.score,xp:g.player.xp});
  const moth = g.jungleLiving.moths[0];
  // place player near moth and moving fast
  g.player.x = moth.x - 20; g.player.y = moth.y - 20; g.player.vx = 7; g.player.vy = 0;
  const x0 = moth.x, y0 = moth.y;
  for(let i=0;i<10;i++) updateJungleLiving(g);
  assert.ok(Math.hypot(moth.x-x0, moth.y-y0) > 0.1, 'moth should move/react');
  // no gameplay state mutated by mere movement
  assert.equal(JSON.stringify({secrets:g.secrets,score:g.score,xp:g.player.xp}), before);
});

test('stitcho ability reveals/claims a nearby jungle seed and grants bounded reward once', () => {
  const g = makeGame('stitcho','jungle');
  enterJungleLiving(g);
  const seed = g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-b');
  g.player.x = seed.x - 30; g.player.y = seed.y - 40;
  const used = jungleLivingAbility(g, g.player, 0);
  assert.equal(used, true);
  assert.equal(seed.found, true);
  assert.deepEqual(g.secrets.jungle.includes('jungle-seed-b'), true);
  assert.equal(g.score, 75);
  assert.equal(g.player.xp, 8);
  assert.equal(g.player.health, 82);
  assert.ok(g._saved >= 1);
  // second attempt should not double reward
  const score2=g.score, xp2=g.player.xp;
  const used2 = jungleLivingAbility(g, g.player, 0);
  assert.equal(used2, false);
  assert.equal(g.score, score2);
  assert.equal(g.player.xp, xp2);
});

test('non-stitcho hero can collect by interaction; prompt differs by hero', () => {
  const g = makeGame('kilo','jungle');
  enterJungleLiving(g);
  const seed = g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-c');
  g.player.x = seed.x - 10; g.player.y = seed.y - 10;
  const prompt = jungleLivingPrompt(g);
  assert.match(prompt, /helechos/);
  const ok = interactJungleLiving(g);
  assert.equal(ok, true);
  assert.equal(seed.found, true);
  assert.ok(g.secrets.jungle.includes('jungle-seed-c'));

  const gs = makeGame('stitcho','jungle');
  enterJungleLiving(gs);
  const seed2 = gs.jungleLiving.seeds.find(s=>s.id==='jungle-seed-c');
  gs.player.x = seed2.x - 10; gs.player.y = seed2.y - 10;
  assert.match(jungleLivingPrompt(gs), /Stitcho/);
});

test('all three seeds awaken jungle (emergent bonus) with single reward', () => {
  const g = makeGame('stitcho','jungle');
  enterJungleLiving(g);
  // collect all
  for(const id of ['jungle-seed-a','jungle-seed-b','jungle-seed-c']){
    const seed=g.jungleLiving.seeds.find(s=>s.id===id);
    g.player.x=seed.x; g.player.y=seed.y; seed.revealed=true;
    interactJungleLiving(g);
  }
  assert.equal(g.jungleLiving.awakened, true);
  assert.ok(g.secrets.jungle.includes('jungle-awakened'));
  // base 75*3 + 150 bonus
  assert.equal(g.score, 75*3 + 150);
  const snap = jungleLivingSnapshot(g);
  assert.equal(snap.awakened, true);
  assert.equal(snap.seeds.filter(s=>s.found).length, 3);
});

test('reduceMotion still updates logic but does not require animation; snapshot is safe', () => {
  const g = makeGame('kilo','jungle');
  g.reduceMotion = true;
  enterJungleLiving(g);
  g.player.vx = 6;
  for(let i=0;i<5;i++) updateJungleLiving(g);
  const snap = jungleLivingSnapshot(g);
  assert.equal(snap.room, 'jungle');
  assert.equal(snap.moths, 6);
  assert.equal(snap.frogs, 3);
});


function centerOn(g,seed){
  g.player.x=seed.x-g.player.w/2;
  g.player.y=seed.y-g.player.h/2;
}
test('fern and vine proximity never grants rewards without interaction',()=>{
  const g=makeGame('stitcho');enterJungleLiving(g);
  for(const seed of g.jungleLiving.seeds.filter(s=>s.kind!=='canopy')){
    centerOn(g,seed);
    for(let i=0;i<120;i++)updateJungleLiving(g);
    assert.equal(seed.found,false);
    assert.equal(g.score,0);
    assert.equal(g.player.xp,0);
    assert.equal(g._saved,undefined);
  }
});
test('canopy observation reveals before collection and rewards only once',()=>{
  const g=makeGame();enterJungleLiving(g);
  const seed=g.jungleLiving.seeds[0];centerOn(g,seed);
  assert.equal(interactJungleLiving(g),true);
  assert.equal(seed.revealed,true);
  assert.equal(seed.found,false);
  assert.equal(g.score,0);
  updateJungleLiving(g);
  assert.equal(seed.found,true);
  assert.equal(g.score,75);
  for(let i=0;i<120;i++)updateJungleLiving(g);
  assert.equal(g.score,75);
  enterJungleLiving(g);updateJungleLiving(g);
  assert.equal(g.score,75);
  assert.equal(g._saved,1);
});
test('dead players and stale room state cannot claim jungle seeds',()=>{
  const g=makeGame('stitcho');enterJungleLiving(g);
  const seed=g.jungleLiving.seeds[0];centerOn(g,seed);
  seed.revealed=true;g.player.dead=true;g.player.vx=8;
  updateJungleLiving(g);
  assert.equal(interactJungleLiving(g),false);
  assert.equal(jungleLivingAbility(g,g.player,0),false);
  assert.equal(g.score,0);
  g.player.dead=false;g.roomId='hub';
  assert.equal(interactJungleLiving(g),false);
  assert.equal(jungleLivingAbility(g,g.player,0),false);
  assert.equal(jungleLivingPrompt(g),'');
  assert.equal(g.score,0);
});


test('stale player references cannot trigger Stitcho discovery',()=>{
  const g=makeGame('stitcho');enterJungleLiving(g);
  centerOn(g,g.jungleLiving.seeds[1]);
  const stale={...g.player};
  assert.equal(jungleLivingAbility(g,stale,0),false);
  assert.equal(g.score,0);
  assert.equal(g._saved,undefined);
  assert.equal(jungleLivingAbility(g,g.player,0),true);
  assert.equal(g.score,75);
});
test('completed jungle survives room reentry without duplicate bonus',()=>{
  const g=makeGame('stitcho');enterJungleLiving(g);
  for(const seed of g.jungleLiving.seeds){
    centerOn(g,seed);
    if(seed.kind==='canopy'){interactJungleLiving(g);updateJungleLiving(g);}
    else assert.equal(interactJungleLiving(g),true);
  }
  assert.equal(g.score,375);
  assert.equal(g.player.xp,39);
  assert.equal(g._saved,3);
  g.roomId='hub';enterJungleLiving(g);
  g.roomId='jungle';enterJungleLiving(g);
  assert.equal(jungleLivingSnapshot(g).awakened,true);
  for(const seed of g.jungleLiving.seeds){
    centerOn(g,seed);updateJungleLiving(g);
    assert.equal(interactJungleLiving(g),false);
    assert.equal(jungleLivingAbility(g,g.player,0),false);
  }
  assert.equal(g.score,375);
  assert.equal(g.player.xp,39);
  assert.equal(g._saved,3);
});
test('invalid ability index and other heroes cannot claim remotely',()=>{
  const g=makeGame('stitcho');enterJungleLiving(g);
  centerOn(g,g.jungleLiving.seeds[1]);
  assert.equal(jungleLivingAbility(g,g.player,2),false);
  g.player.id='kilo';
  assert.equal(jungleLivingAbility(g,g.player,0),false);
  assert.equal(g.score,0);
});

test('fast canopy discovery cannot collect in the same update',()=>{
  const g=makeGame();enterJungleLiving(g);
  const seed=g.jungleLiving.seeds[0];centerOn(g,seed);g.player.vx=8;
  updateJungleLiving(g);
  assert.equal(seed.revealed,true);assert.equal(seed.found,false);assert.equal(g.score,0);
  updateJungleLiving(g);
  assert.equal(seed.found,true);assert.equal(g.score,75);
  for(let i=0;i<60;i++)updateJungleLiving(g);
  assert.equal(g.jungleLiving.burst.length,0);
  assert.equal(g._saved,1);
});
test('reduced motion preserves canopy discovery without decorative bursts',()=>{
  const g=makeGame();g.reduceMotion=true;enterJungleLiving(g);
  const seed=g.jungleLiving.seeds[0];centerOn(g,seed);g.player.vx=8;
  updateJungleLiving(g);assert.equal(seed.revealed,true);
  assert.equal(g.jungleLiving.burst.length,0);
  updateJungleLiving(g);assert.equal(g.score,75);
  g.roomId='hub';assert.equal(jungleLivingSnapshot(g),null);
});
