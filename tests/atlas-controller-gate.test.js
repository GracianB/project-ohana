import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasControllerGate} from '../systems/hoku-atlas-model.js';
const pad=(pressed=[],axes=[0,0],index=0)=>({connected:true,index,id:'fixture',axes,buttons:Array.from({length:16},(_,i)=>({pressed:pressed.includes(i)}))});
const quiet=x=>assert.deepEqual([x.move,x.confirm,x.back],[0,false,false]);
test('held confirm on connection or screen transfer cannot start adventure',()=>{
 const welcome={},atlas={};let p=null;
 const sample=(buttons,scope=welcome)=>{const a=atlasControllerGate(pad(buttons),scope,p);p=a.state;return a;};
 quiet(sample([0]));quiet(sample([0]));quiet(sample([]));
 assert.equal(sample([0]).confirm,true);quiet(sample([0],atlas));quiet(sample([0],atlas));
 quiet(sample([],atlas));assert.equal(sample([0],atlas).confirm,true);
});
test('modal scope requires neutral and cancel wins over concurrent commands',()=>{
 const menu={},dialog={};let a=atlasControllerGate(pad(),menu);
 a=atlasControllerGate(pad([0]),menu,a.state);assert.equal(a.confirm,true);
 a=atlasControllerGate(pad([0]),dialog,a.state);quiet(a);
 a=atlasControllerGate(pad(),dialog,a.state);
 a=atlasControllerGate(pad([0,1,15]),dialog,a.state);assert.deepEqual([a.move,a.confirm,a.back],[0,false,true]);
 a=atlasControllerGate(pad([1]),menu,a.state);quiet(a);
});
test('disconnect and controller identity change clear previous authority',()=>{
 const root={};let a=atlasControllerGate(pad(),root);
 a=atlasControllerGate(null,root,a.state);assert.equal(a.state,null);
 a=atlasControllerGate(pad([0]),root,a.state);quiet(a);
 a=atlasControllerGate(pad(),root,a.state);
 a=atlasControllerGate(pad([0],[],1),root,a.state);quiet(a);
 a=atlasControllerGate(pad(),root,a.state);quiet(a);
});
test('axis and d-pad commands use edges, not repeated holds',()=>{
 const root={};let a=atlasControllerGate(pad(),root);
 a=atlasControllerGate(pad([],[.8,0]),root,a.state);assert.equal(a.move,1);
 a=atlasControllerGate(pad([],[.8,0]),root,a.state);quiet(a);
 a=atlasControllerGate(pad([],[.4,0]),root,a.state);quiet(a);
 a=atlasControllerGate(pad([14]),root,a.state);assert.equal(a.move,-1);
});
