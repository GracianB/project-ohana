import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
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

test('seed positions sit above real, reachable Jungle ledges', () => {
  const room=WORLD1_ROOMS['w1-stitcho'];
  const g=makeGame('stitcho','jungle');
  enterJungleLiving(g);
  assert.equal(room.width,14400);
  for(const seed of g.jungleLiving.seeds){
    assert.ok(seed.x>0&&seed.x<room.width,seed.id+' must stay inside Jungle');
    const platform=room.plats.find(([x,y,w])=>seed.x>=x&&seed.x<=x+w&&y>=seed.y&&y-seed.y<=80);
    assert.ok(platform,seed.id+' must sit above a real ledge instead of empty air');
  }
});

test('old saves with an unexpected jungle payload do not break discovery or rewards', () => {
  const g=makeGame('stitcho','jungle');
  g.secrets={jungle:{legacy:true}};
  assert.doesNotThrow(()=>enterJungleLiving(g));
  const seed=g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-b');
  g.player.x=seed.x;g.player.y=seed.y;seed.revealed=true;
  assert.equal(interactJungleLiving(g),true);
  assert.ok(Array.isArray(g.secrets.jungle));
  assert.ok(g.secrets.jungle.includes('jungle-seed-b'));
});

test('reloading a saved jungle does not grant the same seed reward twice', () => {
  const g=makeGame('stitcho','jungle');
  enterJungleLiving(g);
  const seed=g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-b');
  g.player.x=seed.x;g.player.y=seed.y;seed.revealed=true;
  assert.equal(interactJungleLiving(g),true);
  const score=g.score,xp=g.player.xp,saved=g.secrets.jungle.slice();
  enterJungleLiving(g);
  assert.equal(g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-b').found,true);
  assert.equal(interactJungleLiving(g),false);
  assert.equal(g.score,score);
  assert.equal(g.player.xp,xp);
  assert.deepEqual(g.secrets.jungle,saved);
});

test('a dead hero cannot reveal, collect or double reward a seed', () => {
  const g=makeGame('stitcho','jungle');
  enterJungleLiving(g);
  const seed=g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-b');
  g.player.dead=true;g.player.x=seed.x;g.player.y=seed.y;seed.revealed=true;
  updateJungleLiving(g);
  assert.equal(g.score,0);
  assert.equal(g.player.xp,0);
  assert.equal(interactJungleLiving(g),false);
  assert.equal(jungleLivingAbility(g,g.player,0),false);
  assert.equal(jungleLivingPrompt(g),'');
});

test('reduceMotion suppresses seed flashes, pulses and decorative bursts', () => {
  const g=makeGame('stitcho','jungle');
  g.reduceMotion=true;
  enterJungleLiving(g);
  const seed=g.jungleLiving.seeds.find(s=>s.id==='jungle-seed-b');
  g.player.x=seed.x;g.player.y=seed.y;
  assert.equal(jungleLivingAbility(g,g.player,0),true);
  assert.equal(seed.pulse,0);
  assert.equal(g.jungleLiving.burst.length,0);
  const canopy=g.jungleLiving.seeds[0];
  g.player.x=canopy.x-10;g.player.y=canopy.y-10;g.player.vx=7;
  for(let i=0;i<10;i++) updateJungleLiving(g);
  assert.equal(g.jungleLiving.burst.length,0);
});
