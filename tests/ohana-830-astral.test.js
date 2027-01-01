import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createAstralExpedition,createAstralGuide,astralInput,createAstralPassportVerifier,saveAstralPassport,loadAstralPassport,ASTRAL_PASSPORT_KEY} from '../systems/astral-odyssey.js';
import {advanceBattleLab} from '../systems/quimera-observatory-battle.js';
const read=p=>fs.readFileSync(new URL(p,import.meta.url),'utf8');
const battleView=read('../systems/quimera-observatory-battle-view.js');
const atlas=read('../systems/hoku-atlas.js');
const index=read('../index.html'),sw=read('../sw.js');
const pkg=JSON.parse(read('../package.json'));

test('ohana-830: el botón Astral abre la constelación, no la batalla libre',()=>{
 assert.match(atlas,/Astral Odyssey · 10 misiones · ★/);
 assert.doesNotMatch(atlas,/V900 · Astral Odyssey · nueva expedición/);
 assert.match(atlas,/onAstralStar:persistAstral/);
 assert.match(atlas,/querySelectorAll\('\[data-atlas-dialog="battle-lab"\]'\)/);
 assert.match(battleView,/mountBattleLab\(root,dialog,\{onPractice,expedition=null,astralOpen=false,onAstralStar\}/);
 assert.match(battleView,/mountAstralMap\(\$\('astral-map'\),expedition,/);
 for(const id of ['battle-astral-map','battle-goals','battle-duel','battle-clock','battle-rematch','battle-next'])
  assert.match(battleView,new RegExp('id="'+id+'"'),id);
 assert.match(battleView,/expedition\.observe\(run\)/);
 assert.match(battleView,/expedition\.begin\(missionId/);
 assert.match(battleView,/latched\.add\(k\)/); // tap rápido sobrevive hasta el tick
 assert.equal(pkg.scripts['test:browser:astral'],'node tests/browser/v900-astral-odyssey.mjs');
 assert.match(sw,/const VERSION = "ohana-838";/);
 assert.doesNotMatch(index,/ohana-830/);
 assert.equal((index.match(/\?v=ohana-838/g)||[]).length,37);
});

test('ohana-830: la estrella se guarda y se restaura verificada, nunca de confianza',()=>{
 assert.equal(ASTRAL_PASSPORT_KEY,'ohana-astral-passport-v1');
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const e=createAstralExpedition(),guide=createAstralGuide('tide-1');let route;
 do{route=guide.step(600);}while(!route.done);
 assert.ok(route.found);
 const run=e.begin('tide-1');let won;
 for(const mask of route.masks){advanceBattleLab(run,astralInput(mask));won=e.observe(run)||won;}
 assert.ok(won.new);
 assert.equal(saveAstralPassport(e,storage),true);
 assert.ok(store.has(ASTRAL_PASSPORT_KEY));
 const verifier=createAstralPassportVerifier(loadAstralPassport(storage));let r;
 do{r=verifier.step(600);}while(!r.done);
 const restored=createAstralExpedition();
 assert.equal(restored.restoreVerified(r.token),1);
 assert.equal(restored.summary().completed,1);
 assert.equal(restored.available('tide-2'),true);
 assert.equal(restored.status('tide-1').receipt.origin,'passport');
 // Guardar tras restaurar es estable (tapes repobladas por la prueba).
 assert.equal(saveAstralPassport(restored,storage),true);
 assert.deepEqual(JSON.parse(store.get(ASTRAL_PASSPORT_KEY)).missions.map(m=>m.id),['tide-1']);
 // Manipulado: no verifica y no otorga nada.
 store.set(ASTRAL_PASSPORT_KEY,JSON.stringify({v:1,engine:'astral-v900-1',missions:[{id:'zenith',masks:[0]}]}));
 assert.throws(()=>{const v=createAstralPassportVerifier(loadAstralPassport(storage));let z;do{z=v.step(600);}while(!z.done);});
 // Storage que falla (privado/cuota): guardar devuelve false, no explota.
 assert.equal(saveAstralPassport(e,{setItem(){throw Error('quota');}}),false);
 assert.equal(loadAstralPassport({getItem(){throw Error('denied');}}),null);
});
