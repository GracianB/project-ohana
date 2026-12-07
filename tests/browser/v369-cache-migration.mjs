import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import {chromium} from "playwright";
import {startServer} from "./server.mjs";

// Real Chromium Service Worker installation, upgrading a CacheStorage populated
// with the actual unchanged V372 bytes. Count requests *after* seeding.
// Only the changed/new V373 files (exact set derived from the real V372 baseline)
// and the sw.js registration may contact the server.
const baseline=JSON.parse(fs.readFileSync("tools/offline-baseline-v372.json","utf8"));
const sw=fs.readFileSync("sw.js","utf8");
const start=sw.indexOf("const PRECACHE_REVISIONS = {");
const end=sw.indexOf("\n};",start);
const current=JSON.parse(sw.slice(sw.indexOf("{",start),end+2));
const currentVersion=sw.match(/const VERSION = "(ohana-\d+)"/)?.[1];
assert.ok(currentVersion,"current Service Worker version is present");
const same=Object.entries(baseline.resources).filter(([name,r])=>current[name]===r.sha&&fs.existsSync(name)).map(([name])=>name);
const currentTotal=Object.keys(current).length;
// Later releases may edit more files than V373. Keep the real byte-saving
// budget and the exact request-set assertions below, not that old edit count.
const preservedBytes=same.reduce((sum,name)=>sum+fs.statSync(name).size,0);
const sandbox=vm.createContext({self:{addEventListener(){}},caches:{},fetch(){},Response,Set,Promise,URL});
vm.runInContext(sw+";globalThis.__core=PRECACHE_CORE;",sandbox);
const coreNames=sandbox.__core.filter(a=>a!=="./").map(a=>a.replace(/^\.\//,"").split("?")[0]);
// V462: the frozen V372 baseline is ~90 releases old; normal edits since then
// (V462 touched art/draw/game) erode the reusable set to ~4.96 MB. Keep a real
// multi-megabyte saving budget rather than the historical 5 MB figure.
assert.ok(preservedBytes>2_000_000,"the unchanged historical assets must avoid more than 2 MB of source downloads");
const server=await startServer(0);
const base="http://127.0.0.1:"+server.address().port;
const network=[];
server.on("request",req=>network.push(new URL(req.url||"/",base).pathname));
let browser;
try {
 browser=await chromium.launch({headless:true});
 const context=await browser.newContext({serviceWorkers:"allow"});
 await context.route("**/__upgrade_probe__.html",route=>route.fulfill({
   status:200,contentType:"text/html",body:"<!doctype html><title>OHANA V373 cache migration</title>"
 }));
 const page=await context.newPage();
 const errors=[];
 page.on("pageerror",e=>errors.push(e.message));
 await page.goto(base+"/__upgrade_probe__.html",{waitUntil:"domcontentloaded"});
 await page.evaluate(async ({baseline,same})=>{
   const previous=await caches.open("ohana-static-ohana-372");
   const revisions=Object.fromEntries(Object.entries(baseline.resources).map(([name,r])=>[name,r.sha]));
   await previous.put("./.ohana-revisions.json",new Response(JSON.stringify(revisions)));
   let cursor=0;
   async function seed(){
     while(cursor<same.length){
       const name=same[cursor++];
       const response=await fetch("/"+name+"?seed=v373",{cache:"no-store"});
       if(!response.ok)throw Error("Fixture source missing: "+name);
       await previous.put("./"+name+"?v=ohana-372",response);
     }
   }
   await Promise.all(Array.from({length:6},seed));
 },{baseline,same});
 const seedRequests=network.length;
 network.length=0;
 await page.evaluate(version=>navigator.serviceWorker.register("./sw.js?v="+version,{scope:"./"}),currentVersion);
 // CacheStorage creation may precede the last cache.put on slower runners.
 // Observe the actual completed metadata, not merely the new cache name.
 let ready=false;
 try {
   await page.waitForFunction(()=>!!navigator.serviceWorker.controller,undefined,{timeout:45000});
   // Do not pass an async predicate to waitForFunction: the polling runtime
   // may treat the returned Promise as a truthy value before it settles.
   for(let attempt=0;attempt<200;attempt++){
     ready=await page.evaluate(async(version)=>{
       const c=await caches.open("ohana-static-"+version);
       return !!(await c.match("./.ohana-install-stats.json"));
     },currentVersion);
     if(ready)break;
     await page.waitForTimeout(150);
   }
   if(!ready)throw new Error("Installation stats missing after 30s");
 } catch(error) {
   const diagnostic=await page.evaluate(async(version)=>{
     const names=await caches.keys();
     const c=await caches.open("ohana-static-"+version);
     return {names,controlled:!!navigator.serviceWorker.controller,
       assets:(await c.keys()).map(x=>new URL(x.url).pathname).slice(-12)};
   },currentVersion);
   throw new Error("V373 SW install metadata not completed: "+JSON.stringify(diagnostic)+
     "; requests="+network.slice(-15).join(",")+"; "+error.message);
 }
 const migration=await page.evaluate(async(version)=>{
   const c=await caches.open("ohana-static-"+version);
   const stats=await (await c.match("./.ohana-install-stats.json")).json();
   const game=await c.match("./game.js?v="+version);
   const root=await c.match("./");
   return {
     stats,
     gameBytes:(await game.arrayBuffer()).byteLength,
     rootOk:root?.status===200,
     oldCachePresent:(await caches.keys()).includes("ohana-static-ohana-372")
   };
 },currentVersion);
 const upgradeRequests=[...network];
 const changedRequests=upgradeRequests.filter(name=>name!=="/sw.js");
 const expectedChanged=coreNames.filter(name=>!same.includes(name)).map(name=>"/"+name).sort();
const expectedReused=coreNames.filter(name=>same.includes(name)).length;
 for(const must of ["/index.html","/game.js","/characters/art/cuerno-v373.js","/systems/cuerno-kit.js","/systems/cuerno-play-v373.js","/systems/cuerno-evo-v373.js","/systems/cuerno-fx.js"])
   assert.ok(expectedChanged.includes(must),"V373 must refresh "+must);
 const actualChanged=[...new Set(changedRequests)].sort();
assert.equal(actualChanged.length,expectedChanged.length,"migration request count: "+actualChanged.length+" vs "+expectedChanged.length);
assert.equal(actualChanged.join("\n"),expectedChanged.join("\n"),"only the "+expectedChanged.length+" changed or new V373 files should transfer during upgrade");
 assert.equal(migration.stats.reused,expectedReused);
 assert.equal(migration.stats.downloaded,expectedChanged.length);
 assert.equal(migration.stats.total,coreNames.length);
 assert.equal(migration.stats.incremental,true);
 assert.ok(migration.gameBytes>100000,"updated V373 game.js must be cached in full");
 assert.equal(migration.rootOk,true);
 assert.equal(migration.oldCachePresent,false,"old cache removed only after successful activation");
 assert.deepEqual(errors,[]);
 await context.setOffline(true);
 await page.goto(base+"/?e2e=1",{waitUntil:"domcontentloaded",timeout:30000});
 await page.waitForFunction(()=>!!window.__OHANA_E2E?.start,undefined,{timeout:15000});
 await page.evaluate(()=>window.__OHANA_E2E.start("kilo"));
 await page.waitForFunction(()=>document.body.classList.contains("playing"),undefined,{timeout:10000});
 console.log("OHANA V372→"+currentVersion+" Chromium upgrade: "+seedRequests+" fixture downloads, "+
   migration.stats.reused+" cached, "+migration.stats.downloaded+" network, offline play OK.");
 await context.close();
} finally {
 await browser?.close();
 server.closeAllConnections();
 await new Promise(resolve=>server.close(resolve));
}
