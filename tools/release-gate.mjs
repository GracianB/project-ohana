import fs from "node:fs";
import { createHash } from "node:crypto";

function stripCRLF(buf){
  // Byte-safe CRLF->LF normalization (no UTF-8 decode). Keeps hashes stable across Windows/Linux checkouts.
  const out = Buffer.allocUnsafe(buf.length);
  let j = 0;
  for(let i=0;i<buf.length;i++){
    const b = buf[i];
    if(b===13 && i+1<buf.length && buf[i+1]===10) continue;
    out[j++] = b;
  }
  return out.subarray(0,j);
}
import { ROSTER } from "../characters/roster.js";
import { ROOMS } from "../systems/map.js";
import {
  EVOLUTION_STAGES,
  EVOLUTION_COMBAT_STAGES,
  EVOLUTION_SIGNATURES,
  EVOLUTION_FINAL_DESIGNS,
  evolutionProfile,
} from "../characters/evolution.js";

const read = (file) => fs.readFileSync(file, "utf8");
const errors = [];
const manifest = JSON.parse(read("manifest.json"));
const index = read("index.html");
const progress = read("PROGRESS.md");
const improvements = read("IMPROVEMENTS.md");
const readme = read("README.md");
const sw = read("sw.js");
const packageJson = JSON.parse(read("package.json"));

const activeCharacters = ROSTER.length;
const formsPerCharacter = activeCharacters ? Math.min(...ROSTER.map((character) => character.forms.length)) : 0;
const roomCount = Object.keys(ROOMS).length;

if (activeCharacters !== 12) errors.push("se esperan 12 personajes activos");
if (formsPerCharacter !== 5 || ROSTER.some((character) => character.forms.length !== 5)) errors.push("cada personaje debe tener 5 formas");
if (roomCount !== 10) errors.push("se esperan 10 salas");
if (EVOLUTION_STAGES.length !== 5 || EVOLUTION_COMBAT_STAGES.length !== 5) errors.push("la evolución debe tener 5 etapas");
if (EVOLUTION_SIGNATURES.length !== 60 || new Set(EVOLUTION_SIGNATURES).size !== 60) errors.push("se esperan 60 firmas de evolución únicas");
if (Object.keys(EVOLUTION_FINAL_DESIGNS).length !== 12) errors.push("se esperan 12 diseños finales");

const motifs = Object.values(EVOLUTION_FINAL_DESIGNS).map((design) => design.motif);
if (new Set(motifs).size !== motifs.length) errors.push("los motivos finales no son únicos");

const combatValues = ROSTER.flatMap((character) =>
  EVOLUTION_COMBAT_STAGES.map((stage) => evolutionProfile({ id: character.id, evo: stage.id }).combat.attack)
);
if (combatValues.some((value) => !Number.isFinite(value) || value <= 0)) errors.push("hay valores de combate de evolución no válidos");

for (const [content, label] of [
  [manifest.description || "", "manifest"],
  [progress, "PROGRESS"],
  [improvements, "IMPROVEMENTS"],
]) {
  // The same verified invariants may be written as "10 personajes" or
  // "10 héroes" and as "5 formas" per hero or "50 formas" overall.
  // Keep checking actual roster, forms and room counts above, not only prose.
  if (!new RegExp(activeCharacters + "\\s+(?:personajes|héroes)", "i").test(content)) errors.push(label + ": falta cifra de personajes");
  if (!new RegExp("(?:\\b" + formsPerCharacter + "|\\b" + (activeCharacters * formsPerCharacter) + ")\\s+formas", "i").test(content)) errors.push(label + ": falta cifra de formas");
  if (!new RegExp(roomCount + "\\s+salas", "i").test(content)) errors.push(label + ": falta cifra de salas");
}

for (const character of ROSTER) {
  const token = character.id === "cat" ? "Michi" : character.name;
  if (!readme.includes(token)) errors.push("README: falta héroe " + token);
}
if (!/(?:\b5\b|\bfive\b)\s+(?:formas|forms)\b/i.test(readme)) errors.push("README: falta cifra de formas");

const swVersion = sw.match(/const VERSION = "(ohana-\d+)"/)?.[1] || "";
const indexVersions = [...index.matchAll(/ohana-(\d+)/g)].map((match) => match[0]);
if (!swVersion) errors.push("sw.js: falta VERSION");
if (new Set(indexVersions).size !== 1 || indexVersions[0] !== swVersion) errors.push("index.html y sw.js no comparten una única versión");
if (swVersion && !progress.includes(swVersion)) errors.push("PROGRESS no refleja la caché actual");

const precacheStart = sw.indexOf("const PRECACHE = [");
const precacheEnd = sw.indexOf("];", precacheStart);
if (precacheStart < 0 || precacheEnd < 0) errors.push("sw.js: PRECACHE no es parseable");
const precacheBlock = precacheStart >= 0 && precacheEnd >= 0 ? sw.slice(precacheStart, precacheEnd) : "";
const precacheEntries = [...precacheBlock.matchAll(/"\.\/([^"]+)(?:\?v=" \+ VERSION)?"/g)]
  .map((match) => match[1])
  .filter(Boolean);
const duplicateEntries = precacheEntries.filter((value, i, all) => all.indexOf(value) !== i);
if (duplicateEntries.length) errors.push("PRECACHE contiene duplicados: " + [...new Set(duplicateEntries)].join(", "));


// V368: content-addressed reuse is safe only if the manifest matches actual
// committed file bytes. Fail the release before caching a stale module.
const revisionOpen=sw.indexOf("const PRECACHE_REVISIONS = {");
const revisionClose=sw.indexOf("\n};",revisionOpen);
let revisions={};
if(revisionOpen<0||revisionClose<0)errors.push("V368: manifest de huellas ausente");
else{
  try {
    revisions=JSON.parse(sw.slice(sw.indexOf("{",revisionOpen),revisionClose+2));
  } catch(error){errors.push("V368: manifest de huellas no parseable: "+error.message);}
}
const assetNames=[...new Set(precacheEntries.filter(name=>name!==".").map(name=>name.split(/[?#]/,1)[0]))];
for(const path of assetNames) {
  if(!fs.existsSync("./"+path))continue;
  const raw=fs.readFileSync("./"+path);
  const isText=/\.(js|json|html|css|md|txt|svg)$/.test(path);
  const data=isText&&raw.includes(13)?stripCRLF(raw):raw;
  const actual=createHash("sha1").update("blob "+data.length).update(Buffer.from([0])).update(data).digest("hex");
  if(revisions[path]!==actual)errors.push("V368: recurso cambió sin regenerar manifiesto: "+path);
}
for(const path of Object.keys(revisions)){
  if(!assetNames.includes(path))errors.push("V368: huella huérfana: "+path);
}
if(!sw.includes('const MAX_INSTALL_FETCHES = 6'))errors.push("V368: instalar recursos en seis conexiones");
if(sw.includes("cache.addAll(PRECACHE)"))errors.push("V368: precache masivo sin control de concurrencia");

const runtimeFiles = ["./game.js"];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = dir + "/" + entry.name;
    if (entry.isDirectory()) walk(file);
    else if (entry.isFile() && entry.name.endsWith(".js")) runtimeFiles.push(file);
  }
};
for (const dir of ["./characters", "./engine", "./systems", "./worlds"]) walk(dir);
// Static source bytes catch growth even if the browser audit sees a warmed cache.
const runtimeJsBytes = runtimeFiles.reduce((total, file) => total + fs.statSync(file).size, 0);

const jsPrecache = new Set(
  [...sw.matchAll(/"\.\/([^"]+\.js)\?v=" \+ VERSION/g)].map((match) => match[1])
);
for (const file of runtimeFiles) {
  const normalized = file.replace(/^\.\//, "");
  if (!jsPrecache.has(normalized)) errors.push("JS fuera del precache: " + normalized);
}
if (jsPrecache.size !== runtimeFiles.length) errors.push("precache JS y runtime no tienen cardinalidad idéntica");


// Rescate PR #502: la primera instalación debe seguir siendo pequeña.
// PRECACHE es el manifiesto completo; PRECACHE_CORE es lo que se descarga.
const excludedBlock = sw.slice(sw.indexOf("const CORE_JS_EXCLUDED = new Set(["), sw.indexOf("]);", sw.indexOf("const CORE_JS_EXCLUDED = new Set([")));
const coreExcluded = new Set([...excludedBlock.matchAll(/"([^"]+\.js)"/g)].map((match) => match[1]));
const extraBlock = sw.slice(sw.indexOf("const CORE_EXTRA = new Set(["), sw.indexOf("]);", sw.indexOf("const CORE_EXTRA = new Set([")));
const coreExtra = new Set([...extraBlock.matchAll(/"([^"]+)"/g)].map((match) => match[1]));
const coreEntries = precacheEntries
  .map((value) => value.split(/[?#]/, 1)[0])
  .filter((value) => value && value !== ".")
  .filter((value) => coreExtra.has(value) || (!["cover-art.html","gallery.html","multiplayer.css","multiplayer.html","versus.css","versus.html"].includes(value) && !value.startsWith("previews/") && (value.endsWith(".js") ? !coreExcluded.has(value) : /\.(?:css|html|woff2?|svg|json)$/i.test(value))));
const coreBytes = coreEntries.reduce((total, file) => total + (fs.existsSync("./" + file) ? fs.statSync("./" + file).size : 0), 0);
if (coreBytes >= 5 * 1024 * 1024) errors.push("núcleo offline de " + (coreBytes / 1048576).toFixed(2) + " MB (límite 5 MB)");
for (const required of ["index.html", "game.js", "style.css", "fonts.css"]) {
  if (!coreEntries.includes(required)) errors.push("falta " + required + " en el núcleo offline");
}
if (!sw.includes('const work=PRECACHE_CORE.filter(asset=>asset!=="./")')) errors.push("install no usa PRECACHE_CORE");

const referencedAssets = [...new Set(
  precacheEntries.map((value) => value.split(/[?#]/, 1)[0]).filter((value) => value && value !== ".")
)];
for (const asset of referencedAssets) {
  if (!fs.existsSync("./" + asset)) errors.push("recurso precacheado inexistente: " + asset);
}

if (packageJson.scripts?.test !== "node --test tests/*.js") {
  errors.push("package.json: script test inesperado");
}
if (packageJson.scripts?.["test:browser"] !== "node tests/browser/e2e.mjs") errors.push("package.json: falta test:browser esperado");
if (packageJson.scripts?.["test:browser:multiplayer"] !== "node tests/browser/multiplayer-e2e.mjs") errors.push("package.json: falta test:browser:multiplayer");
if (packageJson.scripts?.["test:visual"] !== "node tests/browser/visual-regression.mjs") errors.push("package.json: falta test:visual");
if (packageJson.scripts?.["release:check"] !== "node tools/release-gate.mjs") errors.push("package.json: falta release:check");

if (!progress.includes("node tests/browser/e2e.mjs")) errors.push("PROGRESS: falta E2E real");
if (!progress.includes("node tests/browser/visual-regression.mjs")) errors.push("PROGRESS: falta matriz visual");
if (!progress.includes("release:check")) errors.push("PROGRESS: falta release gate");

const messageSources = [
  ["game.js", read("game.js")],
  ["systems/demo.js", read("systems/demo.js")],
  ["systems/boss-nido.js", read("systems/boss-nido.js")],
];
for (const [file, source] of messageSources) {
  if (/\bshowNotification\s*\(/.test(source)) errors.push(file + ": usa el legacy showNotification");
}
for (const [file, source] of [
  ["index.html", index],
  ["demo.css", read("demo.css")],
]) {
  if (/demo-ribbon|demo-obj|demo-tut|id=["']room-banner["']/.test(source)) {
    errors.push(file + ": contiene overlay legacy retirado");
  }
}

if (!fs.existsSync("./systems/message-manager.js")) errors.push("falta MessageManager");
if (!fs.existsSync("./systems/objectives.js")) errors.push("falta objectives.js");
if (!fs.existsSync("./systems/evolution-timing.js")) errors.push("falta evolution-timing.js");
if (!fs.existsSync("./systems/combat-feedback.js")) errors.push("falta combat-feedback.js");

if (errors.length) {
  console.error("[OHANA] RELEASE GATE FAIL");
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}

console.log("[OHANA] RELEASE GATE PASS");
console.log(" - cache: " + swVersion);
console.log(" - " + activeCharacters + " personajes / " + formsPerCharacter + " formas / " + roomCount + " salas");
console.log(" - " + runtimeFiles.length + " módulos JS runtime precacheados");
console.log(" - núcleo offline: " + coreEntries.length + " recursos · " + (coreBytes / 1048576).toFixed(2) + " MB");
console.log(" - JS fuente (informativo, sin techo): " + runtimeJsBytes + " bytes");
console.log(" - " + referencedAssets.length + " recursos precacheados existentes");
console.log(" - scripts: test + test:browser + test:browser:multiplayer + release:check");
