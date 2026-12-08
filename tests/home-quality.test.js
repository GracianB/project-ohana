import test from 'node:test';
import assert from 'node:assert/strict';
import {LANES,runLane,validatePlan,executeTask} from '../tools/home-quality.mjs';

const plan=[
 {id:'first',args:['first.mjs'],minutes:1,requires:[]},
 {id:'dependent',args:['dependent.mjs'],minutes:1,requires:['first']},
 {id:'independent',args:['independent.mjs'],minutes:1,requires:[]}
];

test('HOME plans contain unique ids and preceding dependencies',()=>{
 for(const lane of Object.values(LANES))validatePlan(lane);
 assert.throws(()=>validatePlan([plan[0],plan[0]]),/duplicate/);
 assert.throws(()=>validatePlan([plan[1]]),/prerequisite/);
 assert.throws(()=>validatePlan([{id:'bad',minutes:0}]),/timeout/);
});

test('HOME continues independent checks but blocks a failed prerequisite',()=>{
 const called=[],snapshots=[];
 const result=runLane(plan,{execute:t=>{called.push(t.id);return {status:t.id==='first'?1:0};},now:()=>0,onResult:r=>snapshots.push(r)});
 assert.deepEqual(called,['first','independent']);
 assert.deepEqual(result.results.map(r=>r.status),['fail','blocked','pass']);
 assert.deepEqual(result.results[1].blockedBy,['first']);
 assert.equal(result.status,'fail');
 assert.deepEqual(snapshots.map(s=>s.length),[1,2,3]);
});

test('HOME rejects a timeout, thrown error or terminated subprocess',()=>{
 for(const execute of [()=>({status:null,signal:'SIGTERM'}),()=>({status:0,error:{code:'ETIMEDOUT'}}),()=>{throw Error('missing fixture');}]){
  const result=runLane([plan[0]],{execute});
  assert.equal(result.status,'fail');
 }
});

test('HOME green requires every planned task to return a real zero exit',()=>{
 const result=runLane(plan,{execute:()=>({status:0})});
 assert.equal(result.status,'pass');
 assert.ok(result.results.every(r=>r.status==='pass'));
 assert.equal(runLane([],{execute:()=>({status:0})}).status,'fail');
});

test('HOME missing script fails rather than reporting a skipped success',()=>{
 assert.throws(()=>executeTask({id:'missing',args:['tests/definitely-not-a-home-test.mjs'],minutes:1}),/Missing test/);
});
