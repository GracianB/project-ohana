// V638 REBORN · session-only training circuits. No storage or campaign effects.
import {FUSION_PHASE_ATTACKS,FUSION_SPECIALS} from './fusion-boss.js';
const ordinary=Object.entries(FUSION_PHASE_ATTACKS).flatMap(([phase,ids])=>ids.map(id=>phase+'-'+id));
const specials=Object.keys(FUSION_SPECIALS).map(phase=>'special-'+phase);
const phaseRoute=phase=>Object.freeze([...(phase>1?['special-'+phase]:[]),...FUSION_PHASE_ATTACKS[phase].map(id=>phase+'-'+id)]);
export const QUIMERA_CIRCUITS=Object.freeze([
 ...[1,2,3,4].map(phase=>Object.freeze({id:'phase-'+phase,name:['','I · Despertar','II · Transformación','III · Ruptura','IV · Eclipse'][phase],route:phaseRoute(phase)})),
 Object.freeze({id:'specials',name:'Tríada del eclipse',route:Object.freeze(specials)}),
 Object.freeze({id:'marathon',name:'Las 29 voces · maratón',route:Object.freeze([1,2,3,4].flatMap(phase=>phaseRoute(phase)))})
]);
const unique=new Set([...ordinary,...specials]);
const settled=new WeakMap();
function roundSeed(seed,index){return (seed+Math.imul(index+1,0x9e3779b9))>>>0;}
export function createCircuit(id,{seed=638}={}){
 const def=QUIMERA_CIRCUITS.find(c=>c.id===id);
 if(!def||!Number.isInteger(seed)||seed<0||seed>0xffffffff)throw new RangeError('Invalid training circuit');
 const circuit={def,seed,index:0,rounds:[]};
 settled.set(circuit,new WeakSet());
 return circuit;
}
export function circuitRound(circuit){
 const id=circuit.def.route[circuit.index];
 return id?{id,seed:roundSeed(circuit.seed,circuit.index),number:circuit.index+1,total:circuit.def.route.length}:null;
}
// The UI calls this only for an actual completed live rehearsal, never replay.
// This is an in-memory training score, not a cryptographic anti-cheat system.
export function finishCircuitRound(circuit,run){
 const next=circuitRound(circuit),seen=settled.get(circuit);
 if(!next||!seen||!run||typeof run!=='object'||seen.has(run)||!run.finished||run.timedOut||
    run.scenario?.id!==next.id||run.seed!==next.seed||!unique.has(next.id)||
    !Number.isInteger(run.ticks)||run.ticks<2||run.ticks>900||
    !Array.isArray(run.inputs)||run.inputs.length!==run.ticks||
    !Number.isInteger(run.hits)||run.hits<0||run.hits>run.ticks||
    !Number.isFinite(run.damage)||run.damage<0)return false;
 seen.add(run);
 circuit.rounds.push(Object.freeze({id:next.id,seed:next.seed,hits:run.hits,damage:run.damage,ticks:run.ticks,clean:run.hits===0}));
 circuit.index++;
 return true;
}
export function circuitSummary(circuit){
 const rounds=circuit.rounds,completed=rounds.length,total=circuit.def.route.length;
 const clean=rounds.filter(r=>r.clean).length,hits=rounds.reduce((n,r)=>n+r.hits,0),damage=rounds.reduce((n,r)=>n+r.damage,0),ticks=rounds.reduce((n,r)=>n+r.ticks,0);
 const done=completed===total;
 // No pressure for speed: the objective is reading the attacks, not rushing.
 const medal=!done?null:clean===total?'constellation':clean>=Math.ceil(total*.75)?'aurora':'explorer';
 return {id:circuit.def.id,completed,total,clean,hits,damage,ticks,done,medal};
}
