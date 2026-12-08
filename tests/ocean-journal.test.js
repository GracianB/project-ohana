import test from 'node:test';
import assert from 'node:assert/strict';
import {oceanJournal,oceanTime} from '../systems/ocean-journal.js';
import {packSave,unpackSave} from '../systems/save.js';
const key=id=>'w1-nacar-discovery-'+id;
test('fresh expedition is truthful, no locked rewards or fabricated records',()=>{
 const j=oceanJournal(null);
 assert.deepEqual(j.counts,{pearls:0,echoes:0,routes:0,gold:0,shortcuts:0,refuges:0});
 assert.equal(j.pearls.length,5);assert.equal(j.echoes.length,7);assert.equal(j.routes.length,3);
 assert.equal(j.routes.find(r=>r.id==='dawn').available,false);
 assert.equal(j.echoes.find(e=>e.id==='log').name,'Eco oculto');
 assert.equal(j.echoes.find(e=>e.id==='bell').line,null);
});
test('journal derives progression, hints and times from an actual saved snapshot',()=>{
 const g={roomId:'w1-nacar',player:{id:'nacar',evo:2,health:60,xp:240},secrets:{'w1-nacar':[key('bell'),key('log'),key('course-kelp'),key('course-kelp-gold'),key('refuge-west')]},world1Stations:{'w1-nacar':[0,1,1,99]},nacarTimes:{kelp:600,spire:500}};
 const saved=unpackSave(packSave(g)),before=JSON.stringify(saved),j=oceanJournal(saved);
 assert.equal(j.counts.pearls,2);assert.equal(j.counts.echoes,2);assert.equal(j.counts.refuges,1);
 assert.equal(j.counts.routes,1);assert.equal(j.counts.gold,1);
 assert.equal(j.routes.find(r=>r.id==='kelp').best,600);
 assert.equal(j.routes.find(r=>r.id==='spire').best,null,'time without completion cannot grant a route');
 assert.match(j.echoes.find(e=>e.id==='bell').line,/campana/i);
 assert.equal(j.echoes.find(e=>e.id==='lantern').available,true);
 assert.equal(JSON.stringify(saved),before,'journal cannot mutate save');
});
test('victory unlocks the final route without adding campaign seals',()=>{
 const save={id:'nacar',secrets:{'w1-nacar':['w1-nacar-home',key('lantern'),key('course-spire'),key('route-tide')]},nacarTimes:{dawn:450},world1Seals:[]};
 const j=oceanJournal(save);assert.equal(j.sealed,true);
 assert.equal(j.routes.find(r=>r.id==='dawn').available,true);
 assert.equal(j.routes.find(r=>r.id==='dawn').completed,false);
 assert.equal(j.counts.shortcuts,3);
 assert.deepEqual(save.world1Seals,[]);
});
test('invalid times and unrelated keys are never displayed as records',()=>{
 for(const t of [NaN,Infinity,-1,0,1800,'200',3.4]){
  const j=oceanJournal({secrets:{'w1-nacar':[key('course-kelp')]},nacarTimes:{kelp:t}});
  assert.equal(j.routes[0].best,null);
 }
 assert.equal(oceanTime(600),'10,0 s');assert.equal(oceanTime(-1),'Sin marca');
 assert.equal(oceanJournal({secrets:{'w1-nacar':true},world1Stations:{'w1-nacar':{0:0}}}).counts.pearls,0);
});
