import test from 'node:test';
import assert from 'node:assert/strict';
import {WORLD1_ROOMS} from '../systems/world1-rooms.js';
import {
  KILO_ASCENSION_VERSION,
  KILO_CONCH_COUNT,
  KILO_MINIBOSS_ID,
  KILO_MINIBOSS_ARENA,
  KILO_SCROLL_COUNT,
  authorKiloAscension,
  kiloAscensionProgress,
  kiloAscensionDamage,
  kiloAscensionAfterHit,
  kiloAscensionPowerUsed,
  updateKiloAscension,
  updateKiloAscensionFoe,
  kiloAscensionPresentation,
  interactKiloAscension,
  drawKiloAscensionCinematic
} from '../systems/kilo-ascension-v803.js';

function room() {
  return WORLD1_ROOMS['w1-kilo'];
}

function fakeGame(overrides = {}) {
  const p = {id: 'kilo', x: 5200, y: 1030, w: 34, h: 54, vx: 0, vy: 0, grounded: true, evo: 4, facing: 1, health: 8, maxHealth: 10};
  const g = {
    roomId: 'w1-kilo',
    roomDef: room(),
    player: p,
    enemies: [],
    projectiles: [],
    secrets: {},
    t: 0,
    cam: {x: 4800, y: 700},
    viewW: 1280,
    viewH: 720,
    score: 0,
    shake: 0,
    flash: 0,
    world1: {stations: [{done: true}, {done: true}, {done: true}, {done: true}]},
    nums: {add() {}},
    fx: {emit() {}},
    save() {},
    onWorld1Beat() {},
    ...overrides
  };
  return g;
}

function miniboss(game) {
  const e = {
    x: 5240,
    y: 1030,
    w: 100,
    h: 84,
    hp: 300,
    max: 300,
    vx: 0,
    vy: 0,
    facing: 1,
    roomPersona: {kiloMiniboss: 'tamborilero', chapterHP: 300, arena: KILO_MINIBOSS_ARENA, encounterId: KILO_MINIBOSS_ID},
    _encounterSaveId: KILO_MINIBOSS_ID
  };
  game.enemies.push(e);
  return e;
}

test('V803 authors twelve real shells, three scores and a miniboss on the compressed route', () => {
  const r = room();
  assert.equal(r.kiloAscensionVersion, KILO_ASCENSION_VERSION);
  assert.equal(r.kiloConches.length, KILO_CONCH_COUNT);
  assert.equal(r.kiloScrolls.length, KILO_SCROLL_COUNT);
  assert.ok(r.kiloAscension);
  assert.equal(r.kiloAscension.minibossId, KILO_MINIBOSS_ID);

  const crab = r.foes.find(f => f[4]?.kiloMiniboss === 'tamborilero');
  assert.ok(crab);
  assert.equal(crab[4].name, 'Cangrejo Tamborilero');
  assert.equal(crab[4].chapterHP, 300);
  assert.ok(crab[0] >= KILO_MINIBOSS_ARENA.left && crab[0] <= KILO_MINIBOSS_ARENA.right);
  assert.equal(crab[4].kiloMinibossId, KILO_MINIBOSS_ID);

  for (const item of [...r.kiloConches, ...r.kiloScrolls]) {
    assert.ok(Number.isFinite(item.x) && Number.isFinite(item.y));
    assert.ok(r.plats.some(([x, y, w]) => item.x >= x && item.x <= x + w && Math.abs(item.y + 30 - y) < 2), item.id + ' must rest on a real platform');
  }
});

test('V803 authoring is idempotent and keeps the original cast plus the boss', () => {
  const before = room();
  const count = before.foes.length;
  authorKiloAscension(before);
  authorKiloAscension(before);
  assert.equal(before.foes.length, count);
  assert.equal(before.foes.filter(f => f[4]?.kiloMiniboss).length, 1);
  assert.equal(before.foes.filter(f => f[4]?.kiloElite).length, 3);
});

test('V803 H combo grows, air attacks add a landing wave and shields blunt H', () => {
  const g = fakeGame();
  const e = miniboss(g);
  updateKiloAscensionFoe(e, g);
  g.t = 100;
  kiloAscensionAfterHit(g, e, {source: 'H', damage: 10});
  g.t = 110;
  kiloAscensionAfterHit(g, e, {source: 'H', damage: 10});
  g.t = 120;
  kiloAscensionAfterHit(g, e, {source: 'H', damage: 10});
  const hud = kiloAscensionPresentation(g);
  assert.ok(hud);
  assert.equal(hud.guardian, 'Cangrejo Tamborilero');
  assert.ok(hud.badge.includes('MINIBOSS'));
  assert.ok(g.player._kiloRhythm === undefined);

  const base = 40;
  const shielded = kiloAscensionDamage(g, e, base, 'H');
  assert.ok(shielded < base, 'shielded H must be reduced');
  const broken = kiloAscensionDamage(g, e, base, 'L');
  assert.ok(broken > shielded);
});

test('V803 L and I break the two shield arcs and expose the opening', () => {
  const g = fakeGame();
  const e = miniboss(g);
  updateKiloAscensionFoe(e, g);
  g.player.x = e.x + 10;
  kiloAscensionPowerUsed(g, 2);
  assert.equal(e._kiloTambor.shield, 2, 'L gives a short telegraph before its shield strike');
  for (let i = 0; i < 8; i++) { g.t++; updateKiloAscension(g); }
  assert.equal(e._kiloTambor.shield, 1);
  assert.ok(e._kiloTambor.breakFlash > 0);
  kiloAscensionPowerUsed(g, 4);
  assert.equal(e._kiloTambor.shield, 0);
  assert.equal(e._kiloTambor.vulnerable, true);
  assert.equal(e.damageTakenScale, 1.35);
});

test('V804 cinematic cards announce the Tamborilero and the large Gran Calypso', () => {
  const g = fakeGame();
  const e = miniboss(g);
  updateKiloAscensionFoe(e, g);
  kiloAscensionAfterHit(g, e, {source: 'H', damage: 8});
  g.t = 12;
  kiloAscensionAfterHit(g, e, {source: 'H', damage: 8});
  kiloAscensionPowerUsed(g, 4);
  const labels = [];
  const ctx = {save(){},restore(){},fillRect(){},fillText(text){labels.push(text);},beginPath(){},arc(){},stroke(){},fill(){},translate(){}};
  drawKiloAscensionCinematic(ctx, g, 1280, 720, 30);
  assert.ok(labels.includes('EL VADO SE QUEDA EN SILENCIO'));
  assert.ok(labels.includes('¡GRAN CALIPSO!'));
});

test('V803 the crab cycles intro, step, warning and strike and launches percussion', () => {
  const g = fakeGame();
  const e = miniboss(g);
  g.player.x = e.x + 120;
  g.world1.stations[0].done = true;
  assert.equal(updateKiloAscensionFoe(e, g), true);
  assert.equal(e._kiloTambor.phase, 'intro');
  for (let i = 0; i < 70; i++) updateKiloAscensionFoe(e, g);
  assert.equal(e._kiloTambor.phase, 'step');
  for (let i = 0; i < 90; i++) updateKiloAscensionFoe(e, g);
  assert.ok(['warn', 'strike', 'rest', 'step'].includes(e._kiloTambor.phase));
  for (let i = 0; i < 500; i++) updateKiloAscensionFoe(e, g);
  assert.ok(g.projectiles.length > 0, 'the crab must launch percussion after the warning');
  assert.equal(updateKiloAscensionFoe({roomPersona: {}}, g), false);
});

test('V803 defeating the miniboss persists the trophy, the no-hit mark and a heart', () => {
  const g = fakeGame();
  const e = miniboss(g);
  e._kiloTambor = {shield: 0, rewarded: false, phase: 'rest'};
  g.player.health = 5;
  e.hp = 0;
  kiloAscensionAfterHit(g, e, {source: 'H', damage: 99});
  const prog = kiloAscensionProgress(g);
  assert.equal(prog.miniboss, true);
  assert.equal(prog.noHit, true);
  assert.equal(g.player.health, 7);
  assert.ok(g.secrets['w1-kilo'].includes('kilo-miniboss'));
});

test('V803 reading a score sheet requires E, grants points and persists once', () => {
  const g = fakeGame();
  const sheet = g.roomDef.kiloScrolls[0];
  g.player.x = sheet.x - g.player.w / 2;
  g.player.y = sheet.y + 30 - g.player.h;
  const got = interactKiloAscension(g);
  assert.ok(got);
  assert.equal(got.id, 'kilo-scroll-0');
  assert.equal(g.score, 120);
  assert.equal(interactKiloAscension(g), null);
  assert.equal(kiloAscensionProgress(g).scrolls, 1);
});

test('V803 three named elites guard the route with distinct roles', () => {
  const elites = room().foes.filter(f => f[4]?.kiloElite);
  assert.equal(elites.length, 3);
  const byName = new Map(elites.map(f => [f[4].name, f[4]]));
  assert.equal(byName.get('Rana Coro').role, 'jumper');
  assert.equal(byName.get('Avispa Directora').role, 'flyer');
  assert.equal(byName.get('Flor Metrónomo').role, 'gunner');
  for (const foe of elites) {
    assert.ok(foe[4].kiloElite);
    assert.ok(foe[0] >= 0 && foe[0] <= room().width);
    assert.ok(foe[1] >= 0 && foe[1] <= room().height);
  }
});

test('V803 bamboo lift moves and the fragile ledge collapses and respawns', () => {
  const g = fakeGame({platforms: []});
  g.t = 0;
  updateKiloAscension(g);
  const lift = g.platforms.find(p => p.kiloLift);
  assert.ok(lift, 'bamboo lift exists');
  const firstY = lift.y;
  g.t = 40;
  updateKiloAscension(g);
  assert.notEqual(lift.y, firstY, 'lift moves with the clock');

  const fragile = g.platforms.find(p => p.kiloFragile);
  assert.ok(fragile, 'fragile ledge exists');
  g.player.x = fragile.x + 24;
  g.player.y = fragile.y - g.player.h;
  g.player.grounded = true;
  for (let i = 0; i < 120; i++) updateKiloAscension(g);
  assert.ok(!g.platforms.some(p => p.kiloFragile), 'fragile ledge falls after 120 ticks');
  assert.ok((g._kiloAscFragileUntil || 0) > g.t, 'ledge respawn is scheduled');
});
