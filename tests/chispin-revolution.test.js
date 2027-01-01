import test from "node:test";
import assert from "node:assert/strict";
import { CHISPIN_KEY_UNLOCK_EVO, chispinKeyUnlocked, overloadSlotUnlocked,
  nextOverload, OVERLOAD_WINDOW_MS, applyChispaMark, markStacksAt,
  stormMarkMultiplier, consumeChispaMark, overloadDetonationDamage,
  overloadDetonationPlan, overloadPayoff, overloadHud }
  from "../characters/chispin-revolution.js";

test("desbloqueos reales: bebé H+J+U, K evo1, L evo2, I evo3, P evo4", () => {
  assert.deepEqual(CHISPIN_KEY_UNLOCK_EVO, { H:0, J:0, U:0, K:1, L:2, I:3, P:4 });
  for (const k of ["H","J","U"]) assert.equal(chispinKeyUnlocked(k,0), true, k);
  assert.equal(chispinKeyUnlocked("K",0), false); assert.equal(chispinKeyUnlocked("K",1), true);
  assert.equal(chispinKeyUnlocked("L",1), false); assert.equal(chispinKeyUnlocked("L",2), true);
  assert.equal(chispinKeyUnlocked("I",3), true);  assert.equal(chispinKeyUnlocked("P",4), true);
  assert.equal(overloadSlotUnlocked(2,1), false);
});

test("Sobrecarga: alternar carga, tercera potencia (J-K-J ya en evo 1)", () => {
  let s = nextOverload({},0,1000,1); assert.equal(s.count,1);
  s = nextOverload(s,1,2000,1); assert.equal(s.count,2); assert.equal(s.empowered,false);
  s = nextOverload(s,0,3000,1);
  assert.equal(s.empowered,true); assert.equal(s.count,3);
  assert.deepEqual(s.sequence,[]); assert.ok(s.line);
  assert.equal(s.payoff.kind,"chain");
  // J-K-L en evo 2 cierra con tormenta potenciada
  let l = nextOverload(nextOverload(nextOverload({},0,0,2),1,900,2),2,4600,2);
  assert.equal(l.empowered,true); assert.equal(l.payoff.kind,"storm");
});

test("Sobrecarga: repetir descarga una; ventana 5 s caduca y reinicia", () => {
  let s = nextOverload({},0,0,2); s = nextOverload(s,1,500,2);
  s = nextOverload(s,1,900,2); assert.equal(s.count,1); assert.equal(s.discharged,true);
  assert.deepEqual(s.sequence,[0]);
  s = nextOverload(s,0,1200,2); assert.equal(s.count,0); // J tras J: a cero
  // borde exacto de ventana: 5000 ms aún fresco, 5001 reinicia
  let w = nextOverload({},0,1000,2);
  assert.equal(nextOverload(w,1,1000+OVERLOAD_WINDOW_MS,2).count,2);
  const late = nextOverload(w,1,1000+OVERLOAD_WINDOW_MS+1,2);
  assert.equal(late.count,1); assert.deepEqual(late.sequence,[1]);
  // bebé: solo J, nunca completa; L bloqueada no carga ni refresca
  let b = nextOverload({},0,0,0); b = nextOverload(b,0,400,0);
  assert.equal(b.count,0); assert.equal(b.empowered,false);
  const locked = nextOverload(nextOverload({},0,0,1),2,4000,1);
  assert.equal(locked.rejected,"locked"); assert.equal(locked.count,1);
  assert.equal(locked.at,0);
});

test("marca: J +1, K cruzando sube sin crear, J potenciada +2, cap 3", () => {
  let m = applyChispaMark(null,"chain",100);
  assert.deepEqual(m,{stacks:1,until:280});
  m = applyChispaMark(m,"blink-cross",150);
  assert.deepEqual(m,{stacks:2,until:330});
  assert.deepEqual(applyChispaMark(null,"blink-cross",0),{stacks:0,until:0});
  m = applyChispaMark(m,"chain-empowered",200);
  assert.deepEqual(m,{stacks:3,until:440}); // cap 3, 240f
  assert.equal(markStacksAt(m,439),3); assert.equal(markStacksAt(m,440),0);
  // refresco nunca acorta
  assert.equal(applyChispaMark({stacks:1,until:900},"chain",100).until,900);
});

test("L consume ×1,15/1,30/1,45; primer impacto potenciado conserva", () => {
  assert.equal(stormMarkMultiplier(0),1);
  assert.equal(stormMarkMultiplier(1),1.15);
  assert.equal(stormMarkMultiplier(2),1.30);
  assert.equal(stormMarkMultiplier(3),1.45);
  const hit = consumeChispaMark({stacks:3,until:500},100);
  assert.equal(hit.multiplier,1.45); assert.equal(hit.consumed,true);
  assert.deepEqual(hit.mark,{stacks:0,until:0});
  const kept = consumeChispaMark({stacks:2,until:500},100,{keep:true});
  assert.equal(kept.multiplier,1.30); assert.equal(kept.consumed,false);
  assert.deepEqual(kept.mark,{stacks:2,until:500});
  assert.equal(consumeChispaMark({stacks:3,until:50},100).multiplier,1); // caducada
});

test("detonación 12+4·evo sobre marcados vivos, conservan 1 stack", () => {
  assert.deepEqual([0,1,2,3,4].map(overloadDetonationDamage),[12,16,20,24,28]);
  const foes = [
    {hp:50,_chispaMarkUntil:900,_chispaMarkStacks:3},
    {hp:50,_chispaMarkUntil:900},                              // legacy = 1
    {hp:50,_chispaMarkUntil:50,_chispaMarkStacks:2},           // caducada
    {hp:0,_chispaMarkUntil:900,_chispaMarkStacks:2},           // muerto
    {hp:50,_chispaMarkUntil:900,_chispaMarkStacks:0},          // consumida
  ];
  const plan = overloadDetonationPlan(foes,100,2);
  assert.equal(plan.length,2);
  assert.deepEqual(plan.map(p=>[p.damage,p.stacksBefore,p.stacksAfter]),
    [[20,3,1],[20,1,1]]);
});

test("payoff por tercera tecla y HUD permanente desde bebé", () => {
  assert.equal(overloadPayoff(0).extraTargets,1);
  assert.equal(overloadPayoff(1).distMul,1.35);
  assert.equal(overloadPayoff(1).refundChainCd,0.4);
  assert.equal(overloadPayoff(2).extraBolts,1);
  const baby = overloadHud({},0,0,0);
  assert.equal(baby.visible,true); assert.equal(baby.pips,"○○○");
  assert.equal(baby.slots[1].unlocked,false); assert.equal(baby.slots[2].needEvo,2);
  const mid = overloadHud({sequence:[0,1],at:1000},3500,2,4);
  assert.equal(mid.count,2); assert.equal(mid.ready,true); assert.equal(mid.pips,"⚡⚡○");
  assert.equal(mid.windowPct,0.5); assert.equal(mid.markedCount,4);
  assert.match(mid.ariaLabel,/2 de 3 cargas/); assert.match(mid.ariaLabel,/4 enemigos marcados/);
  assert.equal(overloadHud({sequence:[0,1],at:0},6001,2,0).count,0); // ventana muerta
});
