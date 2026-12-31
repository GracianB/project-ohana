import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, copyFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { spawnSync } from "node:child_process";

const paths = ["index.html","sw.js","game.js","systems/online-coop.js","systems/coop-v108-direct.js","systems/coop-v109-recovery.js"];
const original = '<a id="btn-coop" class="cta ghost" href="https://gracianb.github.io/project-ohana-multiplayer/multiplayer.html" title="El mismo OHANA original, ahora con dos jugadores">';
const transformed = "<a class='cta ghost' href='https://gracianb.github.io/project-ohana-multiplayer/multiplayer' id='btn-coop' title='El mismo OHANA original, ahora con dos jugadores'>";
const mock = `
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
globalThis.fetch = async (input) => {
 const path = new URL(input).pathname.slice(1);
 const mode = process.env.OHANA_DIAGNOSTIC_FIXTURE;
 if (mode === "http-error" && path === "game.js") return new Response("unavailable",{status:503});
 let bytes = await readFile(resolve(process.cwd(), path));
 if (mode === "html-diff" && path === "index.html") bytes = Buffer.from("<html>different</html>");
 if (mode === "code-diff" && path === "game.js") bytes = Buffer.from("different");
 if (mode === "known-transform" && path === "index.html") bytes = Buffer.from(${JSON.stringify(transformed)});
 return new Response(bytes);
};
`;

function run(mode) {
 const root = mkdtempSync(join(tmpdir(),"ohana-deploy-diagnostic-"));
 try {
  mkdirSync(join(root,"tools"));
  copyFileSync(new URL("../tools/check-live-deployment.mjs", import.meta.url),join(root,"tools/check-live-deployment.mjs"));
  for (const path of paths) {
   const dest = join(root,path);
   mkdirSync(dirname(dest),{recursive:true});
   writeFileSync(dest,path === "index.html" ? original : path);
  }
  const preload = "data:text/javascript;base64," + Buffer.from(mock).toString("base64");
  const child = spawnSync(process.execPath,["--import",preload,"tools/check-live-deployment.mjs","https://project-ohana-multiplayer.netlify.app/"],{
   cwd:root,env:{...process.env,OHANA_DIAGNOSTIC_FIXTURE:mode},encoding:"utf8",timeout:15000
  });
  assert.ifError(child.error);
  return {status:child.status,output:child.stdout+"\n"+child.stderr};
 } finally { rmSync(root,{recursive:true,force:true}); }
}

test("deployment diagnostic accepts exact bytes",()=>{
 const result=run("exact"); assert.equal(result.status,0,result.output); assert.match(result.output,/DEPLOYMENT_MATCH:/);
});
test("deployment diagnostic accepts only the known Netlify transformation",()=>{
 const result=run("known-transform"); assert.equal(result.status,0,result.output); assert.match(result.output,/DEPLOYMENT_MATCH:/);
});
test("deployment diagnostic fails an unverified HTML mismatch",()=>{
 const result=run("html-diff"); assert.equal(result.status,1,result.output); assert.match(result.output,/DEPLOYMENT_CODE_MATCH_HTML_DIFF:/);
});
test("deployment diagnostic fails a code mismatch or HTTP error",()=>{
 for(const mode of ["code-diff","http-error"]){
  const result=run(mode); assert.equal(result.status,1,result.output); assert.match(result.output,/DEPLOYMENT_MISMATCH:/);
 }
});
