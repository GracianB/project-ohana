import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MICHI_CORE_TARGET,MICHI_ART_CORE,MICHI_SCALE,HERO_HEIGHT_TARGET,OPTICAL_SCALE,heroHeightTarget} from "../characters/visual-size.js";
import {MICHI_HORN_PX,MICHI_PEARL_ACCENT} from "../characters/michi-horn.js";
import {MICHI_NEON} from "../characters/michi-details.js";
import {michiActing} from "../characters/michi-acting.js";
import {poseFingerprint} from "../characters/draw.js";
import {ROSTER} from "../characters/roster.js";
const src=p=>readFileSync(new URL("../"+p,import.meta.url),"utf8");

test("ohana-836 Michicornio core crece monótono [62,74,86,100,116] y el selector promete lo mismo",()=>{
 assert.deepEqual([...MICHI_CORE_TARGET],[62,74,86,100,116]);
 for(let f=1;f<5;f++){const step=MICHI_CORE_TARGET[f]/MICHI_CORE_TARGET[f-1];
  assert.ok(step>1.10&&step<1.25,`paso F${f-1}->F${f}: x${step.toFixed(3)}`);}
 assert.equal(HERO_HEIGHT_TARGET.cat,MICHI_CORE_TARGET);
 for(let f=0;f<5;f++)assert.equal(heroHeightTarget("cat",f),MICHI_CORE_TARGET[f]);
});

test("ohana-836 una sola fuente de escala: sin óptica cat, sin MICHI_VISUAL_H, sin .62/.55 internos",()=>{
 assert.ok(!OPTICAL_SCALE.cat,"OPTICAL_SCALE no debe parchear a Michi");
 for(const f of["characters/art/cat.js","characters/draw.js","systems/title.js","systems/family-camp.js"])
  assert.doesNotMatch(src(f),/MICHI_VISUAL_H/,f);
 assert.doesNotMatch(src("characters/michi-rebel.js"),/form===[24]\)c\.scale/);
 assert.doesNotMatch(src("characters/michi-aura.js"),/H\*=\.7/);
 assert.match(src("characters/draw.js"),/MICHI_SCALE\[evo\]/);
 // C1: el burst de evolución multiplica también la escala del rig.
 assert.match(src("characters/draw.js"),/michiRig \? MICHI_SCALE\[evo\] \* \(p\.visualScale \|\| 1\) \* burstScale/);
 assert.match(src("characters/draw.js"),/pose\.michiScale = MICHI_SCALE\[evo\] \* \(p\.visualScale \|\| 1\) \* burstScale/);
});

test("ohana-836 C2: hornMini invalida la caché de sprite, michiScale continuo no",()=>{
 const base={state:"idle",form:2,t:0};
 assert.notEqual(poseFingerprint({...base,hornMini:true}),poseFingerprint({...base,hornMini:false}));
 assert.equal(poseFingerprint({...base,michiScale:.7}),poseFingerprint({...base,michiScale:1.3}));
});

test("ohana-836 el cuerno crece 11->25px y su proporción del core sube 18%->22%",()=>{
 assert.deepEqual([...MICHI_HORN_PX],[11,14,17,21,25]);
 for(let f=0;f<5;f++){const r=MICHI_HORN_PX[f]/MICHI_CORE_TARGET[f];
  assert.ok(r>.17&&r<.23,`F${f} cuerno/core=${r.toFixed(3)}`);
  assert.ok(Math.abs(MICHI_SCALE[f]*MICHI_ART_CORE[f]-MICHI_CORE_TARGET[f])<.01);}
 // Perla: acento de forma, F2 dorado (luto del ónice, sin neón).
 assert.equal(MICHI_PEARL_ACCENT[2],"#e8c37a");
 for(const f of[0,1,3,4])assert.equal(MICHI_PEARL_ACCENT[f],MICHI_NEON[f]);
});

test("ohana-836 hitboxes intactas: el cuerno es identidad, no cuerpo",()=>{
 const cat=ROSTER.find(r=>r.id==="cat");
 assert.deepEqual(cat.forms.map(f=>f.w),[22,28,18,36,40]);
 assert.deepEqual(cat.forms.map(f=>f.h),[22,26,18,34,42]);
});

test("ohana-836 las cinco formas dibujan cuerno (cara F0/F1/F3/F4, coronilla F2)",()=>{
 const rebel=src("characters/michi-rebel.js");
 for(const f of[0,1,3,4])assert.match(rebel,new RegExp(`horn:hornFor\\(p,${f},`),`F${f} sin cuerno`);
 assert.match(rebel,/drawMichiHorn\(a,\{\.\.\.HORN\[2\]/,"F2 sin cuerno");
 assert.match(src("characters/michi-face.js"),/drawMichiHorn/);
});

test("ohana-836 parpadeo con reloj determinista y flourish rotativo, congelados en reduceMotion",()=>{
 for(let f=0;f<5;f++){
  let blinks=0;for(let t=0;t<480;t++)if(michiActing({state:"idle",t},f).blink)blinks++;
  assert.ok(blinks>=6&&blinks<=18,`F${f} ticks de parpadeo/480: ${blinks}`);
  const kinds=new Set();for(let k=0;k<4;k++)kinds.add(michiActing({state:"idle",t:k*480},f).flourishKind);
  assert.equal(kinds.size,4,`F${f} flourish rota por las 4 variantes`);
  const still=michiActing({state:"idle",t:123,reduceMotion:true},f);
  assert.equal(still.blink,false);assert.equal(still.gesture,0);
 }
});
