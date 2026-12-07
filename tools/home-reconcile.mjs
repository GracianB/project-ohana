import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// Read-only with respect to refs, index and working tree. merge-tree may create
// local Git objects; it never creates a branch, commit or deployment.
function git(cwd,args,allowed=[0]) {
 const r=spawnSync('git',args,{cwd,encoding:'utf8',maxBuffer:32*1024*1024,timeout:120_000});
 if(r.error||!allowed.includes(r.status))throw Error('git '+args[0]+' failed ('+r.status+'): '+(r.error?.message||r.stderr.trim()));
 return r;
}
function commit(cwd,ref){
 if(typeof ref!=='string'||!ref||ref.startsWith('-'))throw Error('Invalid revision');
 const sha=git(cwd,['rev-parse','--verify','--end-of-options',ref+'^{commit}']).stdout.trim();
 if(!/^[a-f0-9]{40,64}$/.test(sha))throw Error('Invalid commit SHA');
 return sha;
}
function entries(cwd,ref){
 const out=git(cwd,['ls-tree','-r','-z',ref]).stdout;
 const map=new Map();
 for(const row of out.split('\0').filter(Boolean)){
  const tab=row.indexOf('\t');
  const [mode,type,sha]=row.slice(0,tab).split(' ');
  map.set(row.slice(tab+1),{mode,type,sha});
 }
 return map;
}
const same=(a,b)=>a?.sha===b?.sha&&a?.mode===b?.mode&&a?.type===b?.type;
export function classify(base,main,preview){
 const paths=[...new Set([...base.keys(),...main.keys(),...preview.keys()])].sort();
 const result={mainOnly:[],previewOnly:[],sameChange:[],overlap:[]};
 for(const path of paths){
  const b=base.get(path),m=main.get(path),p=preview.get(path),lm=!same(b,m),rp=!same(b,p);
  if(!lm&&!rp)continue;
  const group=lm&&rp?(same(m,p)?'sameChange':'overlap'):lm?'mainOnly':'previewOnly';
  result[group].push({path,base:b?.sha??null,main:m?.sha??null,preview:p?.sha??null});
 }
 return result;
}
function release(cwd,ref){
 const r=git(cwd,['show',ref+':sw.js'],[0,128]);
 return r.status===0?r.stdout.match(/const VERSION\s*=\s*["'](ohana-\d+)["']/)?.[1]??null:null;
}
export function parseMergeTree(stdout,status){
 const parts=stdout.split('\0');
 const tree=parts.shift()?.trim();
 if(!/^[a-f0-9]{40,64}$/.test(tree||''))throw Error('Invalid merge-tree object');
 const conflicts=[];
 if(status===1){
  while(parts.length&&parts[0]!=='')conflicts.push(parts.shift());
  if(!conflicts.length)throw Error('Merge reported conflicts without a path list');
 }
 return {tree,conflicts:[...new Set(conflicts)].sort()};
}
export function reconcile(cwd,mainRef,previewRef){
 const main=commit(cwd,mainRef),preview=commit(cwd,previewRef);
 const bases=git(cwd,['merge-base','--all',main,preview]).stdout.trim().split(/\s+/).filter(Boolean);
 if(bases.length!==1)throw Error('Expected exactly one common ancestor; manual analysis required');
 const base=bases[0],groups=classify(entries(cwd,base),entries(cwd,main),entries(cwd,preview));
 const result=git(cwd,['merge-tree','--write-tree','--name-only','-z',main,preview],[0,1]);
 const merge=parseMergeTree(result.stdout,result.status);
 const releases={base:release(cwd,base),main:release(cwd,main),preview:release(cwd,preview)};
 const numbers=Object.values(releases).map(v=>Number(v?.split('-')[1])).filter(Number.isFinite);
 const candidate= numbers.length?'ohana-'+(Math.max(...numbers)+1):null;
 const conflictSet=new Set(merge.conflicts);
 const autoMergeableOverlap=groups.overlap.filter(row=>!conflictSet.has(row.path)).map(row=>row.path);
 return {schema:1,base,main,preview,releases,suggestedVersion:candidate,counts:Object.fromEntries(Object.entries(groups).map(([k,v])=>[k,v.length])),groups,merge:{status:result.status===0?'clean':'conflict',tree:merge.tree,conflictPaths:merge.conflicts,autoMergeableOverlap},accepted:false,limitations:'A clean Git merge does not certify runtime compatibility, saves, assets, offline cache or deployment. Suggested version must be checked against other branches before use.'};
}
function cli(){
 const [main,preview,output='test-results/home/reconciliation.json']=process.argv.slice(2);
 if(!main||!preview){console.error('Usage: node tools/home-reconcile.mjs MAIN PREVIEW [output.json]');process.exitCode=2;return;}
 try{
  const report=reconcile(process.cwd(),main,preview);
  mkdirSync(dirname(resolve(output)),{recursive:true});writeFileSync(output,JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({base:report.base,main:report.main,preview:report.preview,counts:report.counts,merge:report.merge,releases:report.releases,suggestedVersion:report.suggestedVersion},null,2));
  if(report.merge.status!=='clean')process.exitCode=1;
 }catch(error){console.error(error.message);process.exitCode=2;}
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)cli();
