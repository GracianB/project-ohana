// ohana-845 · Sala Viva: las 12 salas, fondo continuo sin paneles por zona.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {SALA_HEROES, SALA_T_SCALE, salaHeroFor, salaProgress, salaView} from '../worlds/sala-viva.js';

function fakeCtx(){
  const calls = {ops:0, grad:0, save:0, restore:0};
  const grad = {addColorStop(){}};
  const ctx = new Proxy({}, {get(_, k){
    if(k === 'createLinearGradient' || k === 'createRadialGradient') return () => {calls.grad++; return grad;};
    if(k === 'save') return () => calls.save++;
    if(k === 'restore') return () => calls.restore++;
    if(typeof k === 'string') return (...a) => {calls.ops++; if(a.some(x => typeof x === 'number' && !Number.isFinite(x))) throw new Error('NaN en ' + k);};
    return undefined;
  }, set(){ return true; }});
  return {ctx, calls};
}
const view = (over = {}) => ({cam:{x:2399,y:120}, W:1280, H:720, t:600, reduced:false,
  player:{x:2600,y:900,vx:6,vy:0}, progress:0.55, seals:2,
  enemies:Array.from({length:8},(_,i)=>({x:2400+i*90,y:880})),
  boss:{x:3200,y:820,hp:40,maxHp:100},
  windColumns:[{x:2500,y:600,w:90,h:420}], windBridge:{x:2700,y:980,w:420,h:18}, bridgeOn:true, ...over});

test('845 despachador: hero de sala, IA junto a Yomi, progress continuo', () => {
  assert.equal(SALA_HEROES.length, 12);
  assert.equal(salaHeroFor('kilo','kilo'), 'kilo');
  assert.equal(salaHeroFor('yomi','ia'), 'ia');
  assert.equal(salaHeroFor('yomi','yomi'), 'yomi');
  assert.equal(salaHeroFor(null,'kilo'), null);
  const g = {worldW:10000, player:{x:5000}, world1:{stations:[{done:true},{done:true},{done:false},{done:false}]}};
  assert.ok(Math.abs(salaProgress(g) - (0.65*0.5 + 0.35*0.5)) < 1e-9);
  assert.equal(salaView(g, 10, 800, 450, true).seals, 2);
  for(const h of SALA_HEROES) assert.ok(SALA_T_SCALE[h] > 0, h);
});

for(const hero of SALA_HEROES){
  test('845 sala ' + hero + ': contrato, presupuesto y continuidad', async () => {
    const m = await import('../worlds/salas/' + hero + '.js');
    assert.equal(m.SALA.hero, hero);
    const src = fs.readFileSync(new URL('../worlds/salas/' + hero + '.js', import.meta.url), 'utf8');
    assert.ok(!/Math\.random|shadowBlur/.test(src.replace(/\/\/[^\n]*/g,'')), hero + ' sin azar ni shadowBlur');
    for(const camX of [0, 2399, 2401, 7200, 14400]){
      const {ctx, calls} = fakeCtx();
      const v = view({cam:{x:camX,y:120}, t:600 * SALA_T_SCALE[hero]});
      m.drawSala(ctx, v); m.drawSalaForeground(ctx, v);
      assert.ok(calls.ops <= 800, hero + ' ops metodo ' + calls.ops + ' cam ' + camX);
      assert.ok(calls.grad <= 2, hero + ' gradientes ' + calls.grad);
      assert.equal(calls.save, calls.restore, hero + ' save/restore');
    }
    // reduced congela: mismo dibujo con otro t
    const a = fakeCtx(), b = fakeCtx();
    m.drawSala(a.ctx, view({reduced:true, t:0}));
    m.drawSala(b.ctx, view({reduced:true, t:99999}));
    assert.equal(a.calls.ops, b.calls.ops, hero + ' reduced determinista');
  });
}

test('845 Kilo: fuera paneles por zona, la sala manda en game.js', () => {
  const game = fs.readFileSync(new URL('../game.js', import.meta.url), 'utf8');
  assert.match(game, /drawSalaViva\(ctx,salaHero,salaV\)/);
  assert.match(game, /drawSalaVivaForeground/);
  const kilo = fs.readFileSync(new URL('../worlds/salas/kilo.js', import.meta.url), 'utf8');
  assert.ok(!/2400|4800|7200/.test(kilo.replace(/\/\/[^\n]*/g,'')), 'sin fronteras de panel');
});
