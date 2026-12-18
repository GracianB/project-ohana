import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { reconcile,classify,parseMergeTree } from '../tools/home-reconcile.mjs';

const blob=sha=>({sha,mode:'100644',type:'blob'});
const map=rows=>new Map(rows.map(([p,s])=>[p,blob(s)]));
test('classify preserves additions, deletion, identical changes and divergent overlaps',()=>{
 const base=map([['x','1'],['y','1'],['z','1'],['gone','1']]);
 const main=map([['x','2'],['y','2'],['z','1'],['a','4']]);
 const preview=map([['x','3'],['y','2'],['z','2'],['gone','1'],['b','5']]);
 const r=classify(base,main,preview);
 assert.deepEqual(r.overlap.map(v=>v.path),['x']);
 assert.deepEqual(r.sameChange.map(v=>v.path),['y']);
 assert.deepEqual(r.mainOnly.map(v=>v.path),['a','gone']);
 assert.deepEqual(r.previewOnly.map(v=>v.path),['b','z']);
});
test('mode-only modifications are not lost',()=>{
 const b=map([['run','same']]),p=map([['run','same']]);
 const m=new Map([['run',{...blob('same'),mode:'100755'}]]);
 assert.equal(classify(b,m,p).mainOnly.length,1);
});
function fixture(t,conflict){
 const root=mkdtempSync(join(tmpdir(),'ohana-merge-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
 git('init','-q','-b','main');git('config','user.name','Test');git('config','user.email','test@example.invalid');
 const put=(p,s)=>writeFileSync(join(root,p),s);
 put('shared.txt','base\n');put('sw.js','const VERSION = "ohana-802";\n');git('add','.');git('commit','-qm','base');git('branch','preview');
 put('main.txt','main\n');if(conflict)put('shared.txt','main\n');git('add','.');git('commit','-qm','main');
 git('switch','-q','preview');put('preview.txt','preview\n');put('sw.js','const VERSION = "ohana-823";\n');if(conflict)put('shared.txt','preview\n');git('add','.');git('commit','-qm','preview');git('switch','-q','main');
 return {root,git};
}
test('actual clean Git merge produces both independent files and no checkout mutation',t=>{
 const {root,git}=fixture(t,false),head=git('rev-parse','HEAD');const report=reconcile(root,'main','preview');
 assert.equal(report.merge.status,'clean');assert.equal(report.suggestedVersion,'ohana-824');assert.equal(report.accepted,false);
 assert.equal(git('show',report.merge.tree+':main.txt'),'main');assert.equal(git('show',report.merge.tree+':preview.txt'),'preview');
 assert.equal(git('rev-parse','HEAD'),head);assert.equal(git('status','--porcelain'),'');
});
test('actual conflicted Git merge reports precise paths without changing refs or index',t=>{
 const {root,git}=fixture(t,true),head=git('rev-parse','HEAD');const report=reconcile(root,'main','preview');
 assert.equal(report.merge.status,'conflict');assert.deepEqual(report.merge.conflictPaths,['shared.txt']);assert.equal(report.accepted,false);
 assert.equal(git('rev-parse','HEAD'),head);assert.equal(git('status','--porcelain'),'');assert.equal(git('show','HEAD:shared.txt'),'main');
});
test('reject malformed conflict evidence and option-like revisions',t=>{
 const {root}=fixture(t,false);assert.throws(()=>parseMergeTree('garbage',1),/Invalid/);assert.throws(()=>reconcile(root,'--help','preview'),/Invalid revision/);
});
