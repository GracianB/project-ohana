// Session-only mastery records. A scenario and seed jointly identify a
// practice variant. Circuit rounds and demonstrations have separate accounting.
import {FUSION_PHASE_ATTACKS,FUSION_SPECIALS} from './fusion-boss.js';
const ids=new Set([...Object.entries(FUSION_PHASE_ATTACKS).flatMap(([phase,attacks])=>attacks.map(id=>phase+'-'+id)),...Object.keys(FUSION_SPECIALS).map(p=>'special-'+p)]);
export const PRACTICE_VARIANTS=Object.freeze([
 {seed:638,name:'Clásica · eclipse original'},
 {seed:0,name:'Bruma · semilla 0'},
 {seed:20261208,name:'Aurora · semilla 20261208'},
 {seed:0xffffffff,name:'Estelar · semilla máxima'}
].map(Object.freeze));
const seeds=new Set(PRACTICE_VARIANTS.map(v=>v.seed));
const key=(id,seed)=>seed+':'+id;
const better=(a,b)=>a.hits<b.hits||a.hits===b.hits&&a.damage<b.damage;
export function createPracticeRecords(){
 const entries=new Map(),seen=new WeakSet();
 return {
  record(run,tape){
   if(!run||typeof run!=='object'||seen.has(run)||!run.finished||run.timedOut||
      !ids.has(run.scenario?.id)||!seeds.has(run.seed)||!tape||tape.id!==run.scenario.id||tape.seed!==run.seed||
      !Array.isArray(tape.masks)||tape.masks.length!==run.ticks||
      !Number.isInteger(run.hits)||run.hits<0||!Number.isFinite(run.damage)||run.damage<0)return false;
   seen.add(run);
   const k=key(run.scenario.id,run.seed),old=entries.get(k),entry=Object.freeze({hits:run.hits,damage:run.damage,ticks:run.ticks,tape});
   const best=!old||better(entry,old.best)?entry:old.best;
   entries.set(k,Object.freeze({id:run.scenario.id,seed:run.seed,attempts:(old?.attempts||0)+1,best,last:entry}));
   return true;
  },
  read(id,seed){return entries.get(key(id,seed))||null;},
  summary(seed){
   const all=[...entries.values()],selected=all.filter(e=>e.seed===seed);
   return {played:selected.length,clean:selected.filter(e=>e.best.hits===0).length,total:ids.size,
    allPlayed:all.length,allClean:all.filter(e=>e.best.hits===0).length,allTotal:ids.size*seeds.size};
  }
 };
}
