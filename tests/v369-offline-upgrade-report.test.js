import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {execFileSync} from "node:child_process";

test("V369 verified historical upgrade computes accurate SHA diff and source-byte savings",()=>{
 const stdout=execFileSync(process.execPath,["tools/offline-upgrade-report.mjs"],{encoding:"utf8"});
 const report=JSON.parse(fs.readFileSync("test-results/performance/v369-offline-upgrade.json","utf8"));
 const baseline=JSON.parse(fs.readFileSync("tools/offline-baseline-v372.json","utf8"));
 const sw=fs.readFileSync("sw.js","utf8");
 const st=sw.indexOf("const PRECACHE_REVISIONS = {");
 const revs=JSON.parse(sw.slice(sw.indexOf("{",st),sw.indexOf("\n};",st)+2));
 const version=sw.match(/const VERSION = "(ohana-\d+)"/)?.[1];
 assert.ok(version,"current offline version is present");
 const total=Object.keys(revs).length;
 const reused=Object.keys(revs).filter(k=>baseline.resources[k]?.sha===revs[k]).length;
 assert.match(stdout,new RegExp("OHANA ohana-372 → "+version+": "+reused+"\\/"+total+" assets unchanged"));
 assert.equal(report.sourceVersion,"ohana-372");
 assert.equal(report.targetVersion,version);
 assert.equal(report.total,total);
 assert.equal(report.reused,reused);
 assert.equal(report.downloaded,total-reused);
 // Current releases may change more than V373 did. Exact counts above and
 // the byte savings below validate reuse without freezing the old edit count.
 assert.equal(report.reusePct,Number((100*reused/total).toFixed(2)));
 assert.ok(report.changed.some(v=>v.path==="index.html"));
 const added=report.changed.filter(v=>v.kind==="new").map(v=>v.path);
 for(const must of ["systems/cuerno-fx.js","systems/cuerno-kit.js","systems/cuerno-play-v373.js","systems/cuerno-evo-v373.js","characters/art/cuerno-v373.js"])assert.ok(added.includes(must),must);
 assert.deepEqual(added.sort(),Object.keys(revs).filter(k=>!baseline.resources[k]).sort());
 // Dead assets pruned in chore/audit-debt-806 plus inherited hero-art
 // filenames renamed to Kilo/Stitcho/Chispín are the only removals.
 assert.deepEqual(report.removed.map(v=>v.path).sort(),[
  "assets/sprites/boss-queen.png",
  "assets/sprites/forms/kilo-4.png",
  "assets/sprites/forms/pizza-4.png",
  "characters/art/_template.js",
  "characters/art/lilo.js",
  "characters/art/pikachu.js",
  "characters/art/stitch.js"].sort());
 // Floor, not a frozen edit count: hero art rewrites (Pizza/Frita) legitimately
 // re-download their own files; the identity check below proves the accounting.
 assert.ok(report.avoidedSourceBytes>2_000_000);
 assert.equal(report.avoidedSourceBytes+report.changedSourceBytes,report.currentFullSourceBytes);
 const manifest=JSON.parse(fs.readFileSync("tools/offline-baseline-v372.json","utf8"));
 assert.equal(report.priorFullSourceBytes,Object.values(manifest.resources).reduce((sum,item)=>sum+item.bytes,0));
});

test("V369 upgrade never sends analytics and still preserves every offline asset",()=>{
 const sw=fs.readFileSync("sw.js","utf8");
 assert.match(sw,/const INSTALL_STATS = "\.\/\.ohana-install-stats\.json"/);
 assert.match(sw,/const MAX_INSTALL_FETCHES = 6/);
 assert.match(sw,/old\.manifest\[path\]!==digest/);
 assert.match(sw,/response=await fetch\(asset,\{cache:"reload"\}\)/);
 assert.match(sw,/reused,downloaded,total:work\.length/);
 assert.doesNotMatch(sw,/sendBeacon\(|navigator\.analytics|google-analytics|\.netlify\/functions\/metrics/);
 const entries=sw.slice(sw.indexOf("const PRECACHE = ["),sw.indexOf("];",sw.indexOf("const PRECACHE = [")));
 const revs=JSON.parse(sw.slice(sw.indexOf("{",sw.indexOf("const PRECACHE_REVISIONS = {")),sw.indexOf("\n};",sw.indexOf("const PRECACHE_REVISIONS = {"))+2));
 assert.equal([...entries.matchAll(/"\.\//g)].length,Object.keys(revs).length+1);
 assert.ok(Object.keys(revs).length>=209);
});
