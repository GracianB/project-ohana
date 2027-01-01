import {drawAttackWindow} from './combat-fx.js';
import {drawAttackCrest} from './remate-art.js';
import { addHeroImpact,combatTier } from './combat-fx.js';
import {drawSanctuaryYarn,drawSanctuaryPurr} from './michi-sanctuary-spells.js';
import {HERO_IDENTITY} from '../characters/identity-v2.js';
import {showBlockedHit} from './combat-feedback.js';
import {shieldBlocksHit} from './campaign-enemies.js';
import {recordKiloHit,kiloComboStatus,consumeKiloCombo} from './kilo-combo.js';
import {startKiloFlight,stopKiloFlight,kiloFlightDuration,kiloNoteTrajectory} from './kilo-flight.js';
import {rhythmPress} from "./hero-combos.js";
import {chargeFinisher,consumeFinisher,finisherCharge} from "./finisher.js";
import {POWER_LEVELS,powerAbility,castEvolutionAttack,summonDanceFleet,startBattleCompanion,updateEvolutionAttacks,drawEvolutionAttacks} from './evolution-attacks.js';
import {earnKiloPetal,spendKiloPetals,drawKiloRhythm} from './kilo-rhythm.js';
import {chispaKit,chispaMarked,chispaStormTarget} from './chispa-kit.js';
import {drawChispaStorm,drawChispaChain,drawChispaTrail} from "./chispa-effects.js";
import {readDinoEffects} from './dino-coop-effects.js';
import {FAMILY_DUETS,startFamilyDuet,updateFamilyDuet,drawFamilyDuet} from './family-duets.js';
import {DEFAULT_U_PARTNERS,chooseUPartner,rollUPartner,gainUExp,uExpPower,persistUBonds} from "./u-partners.js";
import {startMichiDuet,updateMichiDuet,drawMichiDuet,readMichiEffects} from './michi-duet.js';
import {startChispinDuet,updateChispinDuet,drawChispinDuet,readChispinEffects} from './chispin-duet.js';
import {updateChispinPizzaPlay,drawChispinPizzaPlay} from './chispin-pizza-play.js';
import {updateDinoDragonPlay,drawDinoDragonPlay,dinoDragonCast} from './dino-dragon-play.js';
import {updateMichiYomiPlay,drawMichiYomiPlay,michiYomiImpact} from './michi-yomi-play.js';
import {startStitchoDuet,updateStitchoDuet,drawStitchoDuet} from './stitcho-duet.js';
import {momentCast,updateMoments,drawMoments} from './stitcho-cuerno-play.js';
import {stitchoLine} from '../characters/stitcho-revolution.js';
import {STITCH_TUNING,nextStitchV2,makeAnchor,anchorPos,threadSegments,tetherImpulses,echoDamage,sharedKnockback,segmentCrossed,pointInTriangle,yankImpulses,stitchHudModel} from './stitcho-costura.js'; // ohana-843 Costura v2
import {nextDinoEcho} from '../characters/dino-revolution.js';
import {nextSal,salEmpowers} from '../characters/frita-revolution.js';
import {createTempState,nextTemp,tickTemp,kitSnapshot} from '../characters/pizza-oven.js'; // ohana-841
import {nextOverload,applyChispaMark,consumeChispaMark,markStacksAt,overloadDetonationPlan} from '../characters/chispin-revolution.js';
import {nextVigilia,createVigilia} from '../characters/yomi-revolution.js';
import {nextPearlField,planBubble,planSharedTide,nacarKitNumbers,PEARL_LIGHT_R,PEARL_WARN_MS,PEARL_LIFE_MS} from '../characters/nacar-revolution.js';
import { castCuerno, updateCuerno, drawCuerno } from './cuerno-kit.js';
import { startCuernoDuo } from './cuerno-play-v373.js';
import {drawCuernoDream} from "../characters/cuerno-stagecraft.js";
import {startKiloDuet,updateKiloDuet,drawKiloDuet} from './kilo-duet.js';
import { vfxSprite } from "../characters/sprites.js";
import { createDinoEffects } from "./dino-combat.js";
import { createDragonSupremeEffects } from "./dragon-supreme.js";
import { FRITA_FIELD_RADIUS, selectFritaFieldTargets, SUPREME_LAUNCH_WINDUP,
 SUPREME_LAUNCH_RADII, selectSupremeLaunchTargets } from "./u-field-targeting.js";
import { CUERNO_V92, rememberCuernoEnemyPositions, drawCuernoPrismEcho } from "./cuerno-v92-resonance.js";
import { CUERNO_FANTASY, startCuernoFantasyTrail,
 updateCuernoFantasyTrail, tickCuernoFantasyStatus,
 drawCuernoFantasyRibbon, drawCuernoPrismCrown,
 drawCuernoFantasyStatus, drawCuernoGallopRibbons,
 drawCuernoSevenHornCrest } from "./cuerno-fantasy.js";
import { drawCharacter } from "../characters/draw.js";
import { ROSTER } from "../characters/roster.js";
import { sfx, cuernoHoof, cuernoCompasNote, cuernoMotif } from "../engine/audio.js"; // ohana-842
import { createCompasState, nextCompas, abilityParams, eclipsePhaseAt, cancelEclipse, refreshCompasWindow, eclipseRingDamage, hudState as compasHudState } from "./cuerno-compas.js"; // ohana-842 Compás del Alba + Eclipse
import { cuernoMoment } from "../engine/cuerno-audio.js"; // ohana-842 voz
import { cuernoGallopPose, phaseFromRigRadians } from "../characters/cuerno-gallop.js"; // ohana-842 cascos
import { duckMusic } from "../engine/music.js"; // ohana-842 anticipación Eclipse
import { damageEnemy, healPlayer, addPlayerXp, addScore, addCombo } from "./mutations.js";
import { MAX_RUNTIME_GHOSTS, MAX_RUNTIME_PROJECTILES, pushRuntime } from "./runtime.js";

import { ABILITY_DEFS, abilityDef } from "./ability-catalog.js";
import { juiceSpecial, applySpecialEvolution, yomiLanternCast, nacarTideCast, nacarStarsCast } from "./hero-specials.js";
import { MICHI_L_SHOTS, michiLaunchFrame, michiShotAnchors, michiShotPalette, drawMichiTailShot } from "./michi-tail-shots.js";
export { ABILITY_DEFS, abilityDef };


const FLOW_KEYS = ["H", "J", "K", "L", "U", "I", "P"];
const FLOW_WINDOW = 180;

export function registerCombatAction(game, key, id = "") {
const p = game?.player;
if (!p) return Object.freeze({ distinct: 0, combo: 0, multiplier: 1, assist: false, label: "" });
const now = Number.isFinite(Number(game.t)) ? Number(game.t) : 0;
const normalized = String(key || "").toUpperCase();
if (!FLOW_KEYS.includes(normalized)) return Object.freeze({ distinct: 0, combo: 0, multiplier: 1, assist: false, label: "" });
const chain = Array.isArray(p._combatChain) ? p._combatChain.filter((item) => now - item.t <= FLOW_WINDOW) : [];
const last = chain[chain.length - 1];
const previous = last?.key || "";
if (!last || last.key !== normalized || now - last.t > 16) chain.push({ key: normalized, id: String(id || ""), t: now });
while (chain.length > 6) chain.shift();
p._combatChain = chain;
const recent = chain.slice(-5);
const distinct = new Set(recent.map((item) => item.key)).size;
const combo = Math.max(0, Number(game.combo) || 0);
const multiplier = Math.min(1.38, 1 + Math.max(0, distinct - 1) * 0.055 + Math.min(combo, 20) * 0.006);
const assist = normalized === "U" && (distinct >= 4 || combo >= 10);
const label = distinct >= 5 ? "OHANA FLOW" : distinct >= 4 ? "FUSIÓN" : distinct >= 3 ? "CADENA" : distinct >= 2 ? "ENLACE" : "";
game._combatFlow = { distinct, combo, multiplier, assist, label, keys: recent.map((item) => item.key), t: now };
if (label) {
p._flowT = 72;
p._flowLabel = label;
p._flowPower = Math.min(1.18, multiplier);
p._flowPowerT = 96;
}
return Object.freeze({ distinct, combo, multiplier, assist, label, previous });
}

function currentFlow(game, p) {
const now = Number.isFinite(Number(game?.t)) ? Number(game.t) : 0;
const chain = Array.isArray(p?._combatChain) ? p._combatChain.filter((item) => now - item.t <= FLOW_WINDOW) : [];
const distinct = new Set(chain.slice(-5).map((item) => item.key)).size;
const combo = Math.max(0, Number(game?.combo) || 0);
return Object.freeze({
distinct,
combo,
multiplier: Math.min(1.38, 1 + Math.max(0, distinct - 1) * 0.055 + Math.min(combo, 20) * 0.006),
assist: distinct >= 4 || combo >= 10,
label: distinct >= 5 ? "OHANA FLOW" : distinct >= 4 ? "FUSIÓN" : distinct >= 3 ? "CADENA" : distinct >= 2 ? "ENLACE" : ""
});
}

const SIGNATURE_LINKS = Object.freeze({
kilo:    { name: "SERENATA HULA", color: "#ffd36a" },
stitcho: { name: "PLASMA ROLL", color: "#67ddff" },
chispin: { name: "CADENA RELÁMPAGO", color: "#ffe14a" },
cat:     { name: "OVILLO SOMBRA", color: "#ffb6e4" },
dragon:  { name: "ALIENTO ASCENDENTE", color: "#ff8a3a" },
dino:    { name: "MOCO + RODILLO", color: "#c8f04a" },
frita:   { name: "SALSA TURBO", color: "#ffd36a" },
pizza:   { name: "PEPPERONI ELÁSTICO", color: "#ff8a2a" },
yomi:    { name: "OFUDA SOMBRA", color: "#ff2244" }, ia:{ name: "OFUDA SOMBRA", color: "#ff2244" },
cuerno:  { name: "BRILLO DE CARGA", color: "#fff6c8" },
});

function applySignatureLink(game, p, flow, key) {
if (!p || flow?.previous !== "J" || key !== "K") return null;
const link = SIGNATURE_LINKS[p.id];
if (!link) return null;

if (p.id === "kilo") {
healPlayer(p, 8);
S.hover = Math.max(S.hover || 0, 28);
armor(p, 8);
} else if (p.id === "stitcho") {
S.roll = Math.max(S.roll || 0, 58);
armor(p, 12);
} else if (p.id === "chispin") {
p.invuln = Math.max(p.invuln || 0, 18);
p._specialSpeedT = Math.max(p._specialSpeedT || 0, 54);
} else if (p.id === "cat") {
p.invuln = Math.max(p.invuln || 0, 18);
p._specialShadowT = Math.max(p._specialShadowT || 0, 72);
} else if (p.id === "dragon") {
p._specialFlightT = Math.max(p._specialFlightT || 0, 96);
} else if (p.id === "dino") {
S.charge = Math.max(S.charge || 0, 72);
armor(p, 10);
} else if (p.id === "frita") {
p._specialSpeedT = Math.max(p._specialSpeedT || 0, 96);
p.invuln = Math.max(p.invuln || 0, 12+(Number(p.evo)||0)*2);
} else if (p.id === "pizza") {
p._specialBounceT = Math.max(p._specialBounceT || 0, 100);
armor(p, 10);
} else if (p.id === "yomi") {
p._specialGhostT = Math.max(p._specialGhostT || 0, 90);
p.invuln = Math.max(p.invuln || 0, 14);
} else if (p.id === "cuerno") {
S.gallop = Math.max(S.gallop || 0, 70);
S.gallopFace = p.facing || 1;
p._specialAuroraT = Math.max(p._specialAuroraT || 0, 72);
}

p._specialT = Math.max(Number(p._specialT) || 0, 110);
p._flowPower = Math.max(Number(p._flowPower) || 1, 1.14);
p._flowPowerT = Math.max(Number(p._flowPowerT) || 0, 110);
game.nums?.add(cx(p), p.y - 32, link.name, link.color, true);
game.fx?.emit(cx(p), cy(p), { color: link.color, count: 14, size: 3, star: true, speed: 3.2, life: 16 });
game._signatureLink = { id: p.id, name: link.name, t: Number(game.t) || 0 };
return link;
}


// ohana-842 · COMPÁS DEL ALBA + ECLIPSE (Cuerno oleada S+). Estado transitorio
// p._compas (sin save): alternar J/K/L marca 3 tiempos (ventana 6 s, repetir
// no castiga), el cierre potencia y gana corona; 3 coronas + L = Eclipse
// 4,2 s (anticipación/contacto/totalidad/salida/resaca, cd coronas 45 s,
// F5 30 s). Enganche único en useAbility→castCuerno, nunca casters muertos.
export function compasState(p){ if(!p._compas)p._compas=createCompasState(); return p._compas; }
function compasVoice(game,p,event,partner){
  const m=cuernoMoment(event,(Number(p.evo)||0)+1,Math.floor((Number(game.t)||0)/60),partner?{partner}:undefined);
  if(m)game.nums?.add?.(cx(p),p.y-52,"«"+m.line+"»","#fff1ad",true);
  return m;
}
function eclipseRing(game,p){
  const evo=clamp(Number(p.evo)||0,0,4),r=(30+evo*8)*pw(p);
  for(const e of game.enemies||[]){
    if(!canHit(e)||Math.hypot(cx(e)-cx(p),cy(e)-cy(p))>r+Math.max(e.w,e.h)*.35)continue;
    hitEnemy(game,e,eclipseRingDamage(evo+1,pw(p),{boss:!!e.boss}),
      {kx:(Math.sign(cx(e)-cx(p))||p.facing||1)*8,ky:-5,stun:24,color:"#cdb8e0",crit:true,hitstop:0});
  }
  game.fx?.emit?.(cx(p),cy(p),{color:"#fff1ad",count:game.reduceMotion?6:26,size:3.4,star:true,speed:4.2,life:22});
}
export function tickCompas(game,p){
  if(!p||p.id!=="cuerno")return;
  const now=abilityNow(game),st=compasState(p);
  if(p.dead){ // morir apaga tiempos, conserva coronas/cooldown (decisión kit)
    if(st.beats.length||st.eclipseStartedAt!=null)p._compas={...st,beats:[],lastBeatAt:null,windowExpiresAt:null,eclipseStartedAt:null};
    if(p._eclipseDuck){p._eclipseDuck=false;try{duckMusic(false);}catch(_){}}
    game._cuernoTotality=false;game._cuernoEclipsePhase=null;p._eclipsePhase=null;return;
  }
  // settle: evento terminado -> coronas 0, música de vuelta
  if(st.eclipseStartedAt!=null&&now-st.eclipseStartedAt>=4200){
    p._compas={...st,crowns:0,eclipseStartedAt:null};
    if(p._eclipseDuck){p._eclipseDuck=false;try{duckMusic(false);}catch(_){}}
  }
  const phase=eclipsePhaseAt(p._compas,now),prev=p._eclipsePhase||null;
  game._cuernoEclipsePhase=phase;game._cuernoTotality=phase==="totality";
  if(phase!==prev){
    p._eclipsePhase=phase;
    if(phase==="contact"){sfx("eclipseIn");eclipseRing(game,p);
      game.nums?.add?.(cx(p),p.y-64,"🌑 ECLIPSE","#e5d9ff",true);}
    if(phase==="totality")for(const e of game.enemies||[])
      if(e&&!e.boss&&!e.dead&&e.hp>0)e.stun=Math.max(e.stun||0,60); // pierden objetivo 1 s
    if(phase==="exit"){sfx("eclipseOut");eclipseRing(game,p);compasVoice(game,p,"eclipseExit");}
  }
  // Cascos de crucero 2+2 (fases 0,12/0,62) con gate 4/s en el banco.
  const speedNorm=Math.min(1,Math.abs(p.vx||0)/Math.max(3,p.speed||5));
  const phase01=phaseFromRigRadians(Number(p._rig?.phase)||0);
  if(p.grounded&&speedNorm>0.15){
    const pose=cuernoGallopPose({phase:phase01,prevPhase:p._gallopPrevPhase,speedNorm,
      form:(Number(p.evo)||0)+1,air:false,reduceMotion:!!game.reduceMotion});
    for(const ev of pose.hoofEvents||[]){
      cuernoHoof({speedNorm,form:(Number(p.evo)||0)+1,foot:ev.leg?.includes("Near")?"near":"far",reduceMotion:!!game.reduceMotion});
      if(!game.reduceMotion)game.fx?.emit?.(cx(p)-(p.facing||1)*p.w*.4,p.y+p.h,
        {color:"#e8dcc4",count:2,size:2,speed:1.1,life:12,gravity:-0.02,up:0.7});
    }
  }
  p._gallopPrevPhase=phase01;
}
export function hurtCompas(game,p,loss){
  if(!p||p.id!=="cuerno"||!(loss>0))return false;
  const r=cancelEclipse(compasState(p),abilityNow(game),loss/Math.max(1,p.maxHealth||1));
  if(!r.cancelled)return false;
  p._compas=r.state;p._eclipsePhase=null;game._cuernoEclipsePhase=null;game._cuernoTotality=false;
  if(p._eclipseDuck){p._eclipseDuck=false;try{duckMusic(false);}catch(_){}}
  game.nums?.add?.(cx(p),p.y-56,"ECLIPSE CANCELADO · −1 ♞","#ffb0a0",true);
  return true;
}
export { compasHudState };


export function useAbility(game, index) {
const p = game?.player;
if (!p || p.dead || !Number.isInteger(index) || index < 0 || index > 5 || (Number(p.evo)||0)<POWER_LEVELS[index]) return false;
if(p.id==="pizza"&&p._oven?.venting&&index!==1)return false; // ohana-841: ventilando solo K (válvula)
if(index===5&&rhythmPress(game))return true;
if(index===3&&game._evolutionAttacks?.guest)return false;
if(p.id==='kilo'&&index===1&&p._kiloFlightT>0){
 stopKiloFlight(p);game.nums?.add?.(cx(p),p.y-40,'DESCENSO','#ffe3a6',false);return true;
}
const supreme = index === 3 ? SUPREME[p.id] : null;
const def = powerAbility(p,index,ABILITY_DEFS,supreme);
const id = index>3 ? def?.id : supreme ? supreme.id : p.abilities && p.abilities[index];
if (!def) return false;
const fn = CASTERS[id];
if (index < 3 && typeof fn !== "function") return false;
const baseCd = Number(def.cd);
if (!Number.isFinite(baseCd) || baseCd <= 0) return false;
const now = abilityNow(game);
p.cds = p.cds || {};
p.cdDur = p.cdDur || {};
if(index===5&&finisherCharge(p)<100)return false;
if(p.id==="kilo"&&index===4&&!kiloComboStatus(game).ready){game.nums?.add?.(cx(p),p.y-32,"I · ACIERTA 3 ATAQUES H O J","#ffe49b");return false;}
const currentUntil = Number(p.cds[id]);
if (Number.isFinite(currentUntil) && currentUntil > now) return false;
// Keep the shared cooldown, flow, cast pose and bond pipeline for the new kit.
const cuernoKey = p.id === "cuerno" && index < 3 && game.cuernoFx ? ["J", "K", "L"][index] : null;
// ohana-842 · Compás: se calcula sin comprometer; solo se compromete si el
// lanzamiento se confirma (castCuerno puede fallar por su cd interno).
let compasR=null,eclipseCast=false;
if(p.id==="cuerno"&&index<3){
  compasR=nextCompas(compasState(p),index,now,{form:(Number(p.evo)||0)+1});
  if(compasR.blocked){game.nums?.add?.(cx(p),p.y-44,"🌑 L · ECLIPSE EN CURSO","#e5d9ff");return false;}
  eclipseCast=compasR.eclipseTriggered;
  if(!eclipseCast)game._cuernoCastParams=abilityParams(index,{form:(Number(p.evo)||0)+1,pw:pw(p),
    speed:Math.abs(p.vx||0),empowered:compasR.empowered,
    inTotality:eclipsePhaseAt(compasState(p),now)==="totality"});
}
if (cuernoKey && !eclipseCast && !castCuerno(cuernoKey, p, game)) { game._cuernoCastParams=null; return false; }
if(compasR){ // lanzamiento confirmado: comprometer tiempo/corona/eclipse
  p._compas=compasR.state;
  if(eclipseCast){
    p._eclipsePhase="anticipation";p._eclipseDuck=true;try{duckMusic(true);}catch(_){}
    cuernoMotif("eclipse");compasVoice(game,p,"eclipse");
    game.nums?.add?.(cx(p),p.y-56,"🌑 ECLIPSE — L","#e5d9ff",true);
  }else if(compasR.empowered){
    cuernoMotif("normal");
    game.nums?.add?.(cx(p),p.y-48,"♞ COMPÁS DEL ALBA · "+["J","K","L"][index]+"+","#ffe9a8",true);
    if(compasR.gainedCrown)game.nums?.add?.(cx(p),p.y-64,
      compasR.crowns>=3?"♞♞♞ ECLIPSE LISTO · PULSA L":"♞ CORONA "+compasR.crowns+"/3","#fff1ad",true);
  }else if(compasR.marked)cuernoCompasNote(index);
}

const key = FLOW_KEYS[index + 1];
const preFlow = currentFlow(game, p);
const evo = clamp(Number(p.evo) || 0, 0, 4);
const chainCd = index < 3
? Math.max(0.82, 1 - Math.max(0, preFlow.distinct - 1) * 0.035)
: (preFlow.distinct >= 4 || preFlow.combo >= 10 ? 0.82 : 1);
const dur = baseCd / (1 + evo * 0.12) * chainCd * (index < 3 ? (HERO_IDENTITY[p.id]?.cooldown ?? 1) : 1);
if(index===5)consumeFinisher(p);
if(p.id==="kilo"&&index===4)consumeKiloCombo(game);
p.cds[id] = index===5 ? now : now + dur;
p.cdDur[id] = dur;
p._chargeAction=(p._chargeAction||0)+1;
game.lastAbilityId = id;
game.lastAbilitySlot = index;
syncState(p);
if(index===3)p._powerPerformance={index,start:Number(game.t)||0};
p._cast = { slot: index, t: Number.isFinite(Number(game.t)) ? Number(game.t) : 0, id, form: evo, x:cx(p), y:cy(p), face:p.facing||1 };
if(!eclipseCast)sfx(id); // ohana-842: Eclipse suena en contacto/salida
game.fx?.emit(cx(p) + (p.facing || 1) * 16, cy(p), { color: def.color, count: index === 3 ? 28 : 10, size: index === 3 ? 4 : 3, star: true, speed: index === 3 ? 3.8 : 2.8, life: 14 });

if (index === 2 && !['chispin','kilo'].includes(p.id) && !(p.id === "stitcho" && id === "caos")) {
game.ult = { t: 46, color: def.color, name: def.name };
game.flashColor = def.color;
game.flash = Math.max(game.flash || 0, p.id==="pizza"?5:14); // ohana-841 anti-flash L Pizza ≤5
game.shake = Math.min(18, (game.shake || 0) + 7);
game.hitstop = Math.min(5, Math.max(game.hitstop || 0, 5));
}

if (S.pull && id !== "cheese") S.pull = null;
const flow = registerCombatAction(game, key, id);
const signatureLink = index < 3 ? applySignatureLink(game, p, flow, key) : null;
if(index===3&&p.uSurprise){p.uPartner=rollUPartner(p.id,game.uRandom||Math.random,p._uLastPartner);p._uLastPartner=p.uPartner;}
const bondGain=gainUExp(p,index);
if(bondGain){try{persistUBonds(globalThis.localStorage,p.id,p.uBonds);}catch{}}

if(p.id==="frita"&&index<3){const r=salEmpowers(p._sal,["J","K","L"][index]);p._sal=r.state;p._salBoost=r.empowered?["J","K","L"][index]:null;} // ohana-840
if(p.id==="pizza"){ // ohana-841: enlace J→K, U bloquea 85, I/P snapshot plano
  p._ovenLinkPending=!!(signatureLink&&index===1);
  if(index===3)registerTemp(game,p,{type:"uLock"});
  if(index>3)p._ovenFlat=ovenSnap(game,p,evo).flatDmgMul;
}
if (index > 3) castEvolutionAttack(game,index);
else if (index === 3) castSupreme(game, p, flow);
else if (!cuernoKey && !eclipseCast) fn(game, p, evo);
if(p.id==="cuerno")game._cuernoCastParams=null; // fallback sin cuernoFx no deja params rancios
if(p.id==="pizza"&&index>3)registerTemp(game,p,{type:index===4?"iCast":"pConsume"}); // tras snapshot
if(p.id==="pizza")p._ovenLinkPending=false;
if (index < 3) {
juiceSpecial(game, p, index);
applySpecialEvolution(game, p, index, evo);
}
p._salBoost=null;
game.onHeroAbility?.(p,index);
if (signatureLink) game._combatFlow = { ...game._combatFlow, signature: signatureLink.name };

if (flow.label && index < 3) {
game.nums?.add(cx(p), p.y - 22, flow.label, def.color || p.color || "#fff6c8");
}
trimAbilityProjectiles(game);
game.dinoAbilityFx=captureDinoNativeFx(p);
return true;
}

const SPECIALS = Object.freeze({
kilo:    { flight: true,  name: "Dúo musical", text: "Kilo abre su anillo y Stitcho rebota a compás. Puedes seguir moviéndote." },
stitcho: { phase: true,   name: "Dúo de tormenta", text: "Caos controlable de Stitcho bajo la nube de Chispín. Sigue moviéndote." },
chispin: { boltDash: true,name: "Rayo veloz", text: "Impulso eléctrico horizontal con invulnerabilidad." },
cat:     { shadow: true,  name: "Paso sombra", text: "Desaparece y reaparece con invulnerabilidad." },
dragon:  { flight: true,  name: "Vuelo celestial", text: "Vuelo libre: WASD controla el aire durante unos segundos." },
dino:    { titan: true,   name: "Modo coloso", text: "Armadura y pisotón reforzado durante unos segundos." },
frita:   { turbo: true,   name: "Centella", text: "Velocidad extrema e inmunidad breve." },
pizza:   { bounce: true,  name: "Rebote volcánico", text: "Escudo y rebotes potenciados durante unos segundos." },
yomi:    { ghost: true,   name: "Paso del abismo", text: "Forma espectral: atraviesa peligros durante unos segundos." }, ia:{ ghost: true,   name: "Paso del abismo", text: "Forma espectral: atraviesa peligros durante unos segundos." },
cuerno:  { aurora: true,  name: "Manto aurora", text: "Escudo luminoso y salto mejorado durante unos segundos." },
});

const SUPREME = Object.freeze({
 nacar:{id:'tide_guest',name:'Marea compartida',key:'U',cd:18000,color:'#9de8e2',special:'Ayuda de la familia',ally:'cat'},
kilo:    { id: "solar", name: "OHANA: ¡A COMPÁS!", key: "U", cd: 18000, color: "#ffd36a", special: "Dúo musical", ally: "stitcho" },
stitcho: { id: "bang", name: "CAOS BAJO LA NUBE", key: "U", cd: 18000, color: "#8f7bff", special: "Dúo de tormenta", ally: "chispin" },
chispin: { id: "boltgod", name: "JUICIO DEL TRUENO", key: "U", cd: 18000, color: "#ffe14a", special: "Dúo del trueno", ally: "cat" },
cat:     { id: "eclipse", name: "¡ESE OVILLO QUEMA!", key: "U", cd: 18000, color: "#ffb6e4", special: "Dúo de meteoros", ally: "dragon" },
dragon:  { id: "nova", name: "SUPERNOVA CELESTE", key: "U", cd: 18000, color: "#ff4a20", special: "Vuelo celestial", ally: "dino" },
dino:    { id: "impact", name: "CORAZÓN DE COLOSO", key: "U", cd: 18000, color: "#d3f59c", special: "Modo coloso", ally: "frita" },
frita:   { id: "frygod", name: "FREIDORA APOCALIPSIS", key: "U", cd: 18000, color: "#ffd36a", special: "Centella", ally: "pizza" },
pizza:   { id: "ovenking", name: "HORNO REAL", key: "U", cd: 18000, color: "#ff8a2a", special: "Rebote volcánico", ally: "yomi" },
yomi:    { id: "devour", name: "JUICIO DEL UMBRAL", key: "U", cd: 18000, color: "#ffcb91", special: "Paso del abismo", ally: "cuerno" }, ia:{ id: "signal_guest", name: "RED DE LA FAMILIA", key: "U", cd: 18000, color: "#4ff0c8", special: "Ayuda de la familia", ally: "nacar" },
cuerno:  { id: "aurora", name: "CORO DE AURORA", key: "U", cd: 18000, color: "#fff6c8", special: "Manto aurora", ally: "kilo" },
});

export function supremeOf(id) {
return {...(SUPREME[id] || SUPREME.kilo),special:"Compañero invencible · 6 s",desc:"Disponible desde bebé. Tu compañero aparece a tu lado y ayuda a atacar durante seis segundos."};
}

export function specialOf(id) {
return SPECIALS[id] || SPECIALS.kilo;
}

export const SUPREME_IDENTITY = Object.freeze({
 nacar:{kind:'tide',line:'EL MAR TAMBIÉN ABRAZA.',text:'Una corriente reúne a la familia.'},
kilo:    { kind: "bloom",   line: "NADIE SE QUEDA ATRÁS", text: "El sol llama a toda la familia." },
stitcho: { kind: "rift",    line: "TODO CAOS TIENE COSTURA", text: "Cose el espacio y arrastra el combate al centro." },
chispin: { kind: "chain",   line: "NO HAY DONDE ESCONDERSE", text: "La tormenta marca y persigue cada blanco." },
cat:     { kind: "eclipse", line: "NUEVE VIDAS. UNA SOMBRA.", text: "El mundo se apaga y las sombras cazan." },
dragon:  { kind: "nova",    line: "EL CIELO TAMBIÉN LUCHA", text: "El vuelo abre una lluvia de estrellas de fuego." },
dino:    { kind: "quake",   line: "EL MÁS GRANDE TAMBIÉN TIENE CORAZÓN", text: "Dino despierta al coloso: cinco actos, cometas fósiles y un último gran abrazo." },
frita:   { kind: "crisp",   line: "TODO AL PUNTO", text: "Aceite, velocidad y una cocina absolutamente irresponsable." },
pizza:   { kind: "volcano", line: "ABRID EL HORNO", text: "El escenario entero se convierte en una pizzería volcánica." },
yomi:    { kind: "maw",     line: "OS RECUERDO A TODOS", text: "Yomi compila un hechizo de código: diez estrellas de la familia se enlazan y Cuerno cruza la constelación golpeando a todos los enemigos analizados." }, ia:{ kind: "network",     line: "NINGUNA VOZ SE BORRA", text: "IA compila un hechizo de código: diez estrellas de la familia se enlazan y Cuerno cruza la constelación golpeando a todos los enemigos analizados." },
cuerno:  { kind: "aurora",  line: "LOS SUEÑOS TAMBIÉN VUELAN", text: "Cuerno despierta siete colores. Los enemigos visibles se duermen entre estrellas, salvo el jefe." },
});

function activateSpecial(game, p, { launch = true } = {}) {
const s = specialOf(p.id);
const T = 210;
p._specialT = T;
p._specialId = p.id;
p._specialFlightT = s.flight ? T : 0;
p._specialArmorT = s.phase || s.boltDash || s.shadow || s.titan || s.turbo || s.bounce || s.ghost || s.aurora ? T : 0;
p._specialSpeedT = s.turbo ? T : 0;
p._specialBounceT = s.bounce ? T : 0;
p._specialGhostT = s.ghost ? T : 0;
p._specialShadowT = s.shadow ? T : 0;
p._specialTitanT = s.titan ? T : 0;
p._specialAuroraT = s.aurora ? T : 0;

if (s.flight) {
if (launch) {
  p.vy = -1;
  p.grounded = false;
}
game.nums.add(cx(p), p.y - 18, s.name, "#fff6c8", true);
} else if (s.boltDash) {
if (launch) {
  p.vx = (p.facing || 1) * Math.max(14, p.speed * 3.4);
  p.vy = -1.5;
}
} else if (s.shadow) {
p.invuln = Math.max(p.invuln || 0, 80);
if (launch) p.x += (p.facing || 1) * 56;
} else if (s.titan) {
p.invuln = Math.max(p.invuln || 0, 60);
if (launch) p.vy = -5;
} else if (s.turbo) {
if (launch) p.vx = (p.facing || 1) * Math.max(12, p.speed * 2.8);
} else if (s.aurora) {
p.invuln = Math.max(p.invuln || 0, 80);
if (launch) p.vy = -p.jumpPower * 1.2;
}

game._specialPulse = { id: p.id, t: 36, color: SUPREME[p.id]?.color || p.color || "#fff" };
}

function emitSupremeEvent(game, p, def, identity, flow, dreamCount = 0) {
if (typeof dispatchEvent !== "function" || typeof CustomEvent !== "function") return;
const ally = (flow.assist || p.id === "yomi") ? (SUPREME[p.id]?.ally || "") : "";
try {
dispatchEvent(new CustomEvent("ohana-supreme", { detail: {
  id: p.id,
  evo: Number(p.evo || 0),
  hero: p.name || p.id,
  name: def.name,
  color: def.color,
  kind: identity.kind,
  line: identity.line,
  text: identity.text,
  multiplier: Number(flow.multiplier.toFixed(2)),
  flow: flow.label || "",
  combo: flow.combo,
  assist: ally,
  dreamTargets: p.id === "cuerno" ? dreamCount : 0
}}));
} catch (_) {}
}

function summonAssist(game, p, allyId, damage, color) {
if(game._evolutionAttacks?.guest)return;
const ally = ROSTER.find((item) => item.id === allyId);
if (!ally) return;
add({
kind: "assist",
heroId: ally.id,
heroName: ally.name,
color: ally.color || color || "#fff",
x: cx(p) - (p.facing || 1) * 90,
y: p.y - 24,
facing: p.facing || 1,
life: p.id === "yomi" ? 240 : 96,
max: p.id === "yomi" ? 240 : 96,
next: 10,
strikes: 0,
dmg: Math.max(12, damage),
});
game._assist = { heroId: ally.id, heroName: ally.name, t: p.id === "yomi" ? 240 : 96 };
game.nums?.add(cx(p), p.y - 36, "OHANA ASSIST · " + ally.name, ally.color || "#fff6c8", true);
}

function castSupreme(game, p, flow = currentFlow(game, p)) {
const chosen=chooseUPartner(p.id,p.uPartner);
const personalPower=Math.max(1,Number(flow?.multiplier)||1)*pw(p)*uExpPower(p);
// The guest now fights in world coordinates for its entire visit.
if(startBattleCompanion(game,chosen,personalPower)){
 game._supremeFlow=flow;game._specialName=SUPREME[p.id]?.name;
 game.ult={t:0,name:SUPREME[p.id]?.name,color:SUPREME[p.id]?.color,flow:flow.label||'',assist:chosen};
 game.nums?.add(cx(p),p.y-36,'¡'+(ROSTER.find(r=>r.id===chosen)?.name||chosen)+' AL RESCATE!',SUPREME[p.id]?.color,true);
 if(p.id==='nacar'&&chosen==='cat'){
  // ohana-834 · U Marea compartida: Michi en burbuja-perla toca las perlas
  // en dorado (350 ms/toque) y las detona sin consumir L; cura 6 PV/s × 3 s.
  const plan=planSharedTide(p._pearlField||{},(Number(game.t)||0)*16.7);
  registerPearls(game,p,{type:'field',field:plan.field,mareaAlta:plan.mareaAlta,line:plan.line});
  const pearlDmg=nacarKitNumbers(clamp(Number(p.evo)||0,0,4)).j.pearlDmg*pw(p);
  p._pearlGolden=plan.goldenTouch.map((t,i)=>({at:(Number(game.t)||0)+Math.round(t.delayMs/16.7),x:t.x,y:t.y,step:i,dmg:pearlDmg}));
  p._pearlTide={until:(Number(game.t)||0)+Math.round(plan.durMs/16.7),healPerSec:plan.healPerSec,acc:0};
  game.nums?.add(cx(p),p.y-62,plan.line,'#9de8e2',true);
 }
}
// Original four cinematic duets remain untouched when their canonical
// companion is selected. A different choice runs the same playable L-loan
// choreography as the six other heroes, without freezing player controls.
if(["cat","chispin","stitcho","kilo"].includes(p.id)&&chosen!==DEFAULT_U_PARTNERS[p.id]){
 game._supremeFlow=flow;
 game.ult={t:0,name:SUPREME[p.id].name,color:SUPREME[p.id].color,
   identity:SUPREME_IDENTITY[p.id].kind};
 game._specialName=specialOf(p.id).name;
 game._assist={heroId:chosen,heroName:chosen,t:120};
 startFamilyDuet(game,personalPower,[],chosen);
 p.invuln=Math.max(p.invuln||0,60);
 p._duetProtectionUntil=(Number(game.t)||0)+60;
 game.nums?.add(cx(p),p.y-36,p.uSurprise?"¡OHANA SORPRESA!":"U EXP · "+chosen.toUpperCase(),"#fff4c8",true);
 return;
}
if(p.id==='cat'){
 game._supremeFlow=flow;game._assist={heroId:'dragon',heroName:'Dragón',t:120};
 game.ult={t:0,name:SUPREME.cat.name,color:'#ffb6e4',identity:SUPREME_IDENTITY.cat.kind};
 startMichiDuet(game,personalPower);
 p.invuln=Math.max(p.invuln||0,60);p._duetProtectionUntil=(Number(game.t)||0)+60;return;
}
if(p.id==='chispin'){
 game._supremeFlow=flow;game._assist={heroId:'cat',heroName:'Michi',t:120};
 game.ult={t:0,name:SUPREME.chispin.name,color:'#fff29a',identity:SUPREME_IDENTITY.chispin.kind};
 startChispinDuet(game,personalPower);
 p.invuln=Math.max(p.invuln||0,60);p._duetProtectionUntil=(Number(game.t)||0)+60;return;
}
if(p.id==='stitcho'){
 game._supremeFlow=flow;game._assist={heroId:'chispin',heroName:'Chispín',t:120};
 game.ult={t:0,name:SUPREME.stitcho.name,color:'#67ddff',identity:SUPREME_IDENTITY.stitcho.kind};
 startStitchoDuet(game,personalPower);momentCast(game,p,3);
 p.invuln=Math.max(p.invuln||0,60);p._duetProtectionUntil=(Number(game.t)||0)+60;return;
}
if(p.id==='kilo'){
 game._supremeFlow=flow;game._assist={heroId:'stitcho',heroName:'Stitcho',t:120};
 game.ult={t:0,name:SUPREME.kilo.name,color:'#ffd36a',identity:SUPREME_IDENTITY.kilo.kind};
 startKiloDuet(game,personalPower);
 healPlayer(p,p.maxHealth*(.12+(Number(p.evo)||0)*.05));
 p.invuln=Math.max(p.invuln||0,90);p._duetProtectionUntil=(Number(game.t)||0)+90;
 game.nums?.add(cx(p),p.y-36,'OHANA · ¡A COMPÁS!','#ffd36a',true);
 return;
}
// Keep every legacy Supreme contract (Yomi execution, Cuerno's gradual dream,
// Dino's colossus and Frita's speed). Family L beats are additive only for newly
// arriving foes, not for enemies already targeted by the original U.
activateSpecial(game, p, { launch: false });
const def = SUPREME[p.id] || SUPREME.kilo;
const identity = SUPREME_IDENTITY[p.id] || SUPREME_IDENTITY.kilo;
const evo = clamp(Number(p.evo) || 0, 0, 4);
const power = Math.max(1, Number(flow?.multiplier) || 1);
const dmg = (70 + evo * 14) * pw(p) * power;
const enemies = (game.enemies || []).filter(canHit);
// V324: only Frita's launch strike is constrained to the visible fryer aura.
// The same hit set is excluded from later borrowed-L beats; distant enemies
// remain eligible when they physically enter a telegraphed beat.
const launchTargets = p.id === "frita" ? selectFritaFieldTargets(enemies,cx(p),cy(p)) :
  (p.id === "dragon" || p.id === "pizza") ? [] : enemies;
let launchWarning = null;
let dinoLaunch = null;
const dreamTargets = p.id === "cuerno" ? enemies.filter(e=>inView(game,e)) : [];
if(!FAMILY_DUETS[p.id])emitSupremeEvent(game, p, def, identity, flow, dreamTargets.length);

if (p.id === "kilo") {
for (const e of enemies) hitEnemy(game, e, dmg * 0.72, { kx: Math.sign(cx(e) - cx(p)) * 5, ky: -8, stun: 28, color: def.color, crit: true });
healPlayer(p, p.maxHealth * 0.32);
p.invuln = Math.max(p.invuln || 0, 90);
} else if (p.id === "stitcho") {
const tx = cx(p), ty = cy(p);
for (const e of enemies) {
  const dx = tx - cx(e), dy = ty - cy(e);
  const d = Math.hypot(dx, dy) || 1;
  hitEnemy(game, e, dmg * 0.82, { kx: (dx / d) * 14, ky: (dy / d) * 9 - 5, stun: 60, color: def.color, crit: true });
  e._stitchedT = Math.max(e._stitchedT || 0, 120);
}
} else if (p.id === "chispin") {
const ordered = enemies.slice().sort((a,b) =>
  Math.hypot(cx(a)-cx(p),cy(a)-cy(p)) - Math.hypot(cx(b)-cx(p),cy(b)-cy(p))
).slice(0, 8);
ordered.forEach((e,i) => {
  hitEnemy(game, e, dmg * Math.max(0.48, 1 - i * 0.07), { kx: 0, ky: -4, stun: 36, color: def.color, crit: i < 3 });
  e._stormMarkedT = Math.max(e._stormMarkedT || 0, 150);
});
} else if (p.id === "cat") {
for (const e of enemies) {
  hitEnemy(game, e, dmg * 0.86, { kx: 0, ky: -2, stun: 78, color: def.color, crit: true });
  e._eclipseT = 130;
  e.vx *= 0.16;
  e.vy *= 0.16;
}
p.invuln = Math.max(p.invuln || 0, 80);
p._shadowCloneT = 150;
} else if (p.id === "dragon") {
// Stage the first impact after a visible, fixed-radius warning instead of
// damaging every enemy on the map on the cast frame.
launchWarning = add({kind:"supremeLaunch",mode:"dragon",x:cx(p),y:cy(p),
  radius:SUPREME_LAUNCH_RADII.dragon,life:SUPREME_LAUNCH_WINDUP,
  max:SUPREME_LAUNCH_WINDUP,dmg,actor:p,room:String(game.roomId||"hub"),color:def.color});
DRAGON_U_FX.cast(game,p,SUPREME_LAUNCH_RADII.dragon,SUPREME_LAUNCH_WINDUP,evo);
game.shake = Math.min(28, (game.shake || 0) + 16);
p._specialFlightT = Math.max(p._specialFlightT || 0, 260);
} else if (p.id === "dino") {
dinoLaunch = DINO_FX.castUltimate(game,p,enemies,dmg,def.color);
} else if (p.id === "frita") {
for (const e of launchTargets) hitEnemy(game, e, dmg * 0.66, { kx: Math.sign(cx(e)-cx(p)) * 4, ky: -10, stun: 38, color: def.color, crit: true });
healPlayer(p, p.maxHealth * 0.18);
p._fryGodT = 180;
p._specialSpeedT = Math.max(p._specialSpeedT || 0, 260);
startFritaKetchupU(game, p, evo, dmg);
} else if (p.id === "pizza") {
launchWarning = add({kind:"supremeLaunch",mode:"pizza",x:cx(p),y:cy(p),
  radius:SUPREME_LAUNCH_RADII.pizza,life:OHANA_U_WINDUP,
  max:OHANA_U_WINDUP,dmg,actor:p,room:String(game.roomId||"hub"),color:def.color});
p._ovenKingT = 180;
p._specialBounceT = Math.max(p._specialBounceT || 0, 260);
} else if (p.id === "yomi") {
// V370: 0.4 s visible gate wind-up, then the original judgement resolves.
add({kind:"uCharge",mode:"yomi",x:cx(p),y:cy(p),life:OHANA_U_WINDUP,max:OHANA_U_WINDUP,
  dmg,evo:Number(p.evo)||0,actor:p,room:String(game.roomId||"hub"),color:def.color});
p._specialGhostT=Math.max(p._specialGhostT||0,260);
p.invuln=Math.max(p.invuln||0,120);
} else if (p.id === "cuerno") {
// V370: 0.4 s rainbow wind-up; sleepers are chosen at cast time.
momentCast(game,p,3);
startCuernoDuo(game);
compasVoice(game,p,"duo","kilo"); // ohana-842 voz dúo U
add({kind:"uCharge",mode:"cuerno",x:cx(p),y:cy(p),life:OHANA_U_WINDUP,max:OHANA_U_WINDUP,
  targets:dreamTargets,actor:p,room:String(game.roomId||"hub"),color:def.color,evo:Math.max(0,Math.min(4,Number(p.evo)||0))});
p._specialAuroraT=Math.max(p._specialAuroraT||0,260);
p._specialArmorT=Math.max(p._specialArmorT||0,220);
}

if (p.id !== "dino") add({
kind: "supremeField",
mode: p.id,
dreamTargets: p.id === "cuerno" ? dreamTargets : null,
evo: p.id === "cuerno" ? evo : null,
x: cx(p),
y: cy(p),
life: p.id === "yomi" ? 170 : 150,
max: p.id === "yomi" ? 170 : 150,
pin: p.id === "frita",
pulse: 0,
dmg: dmg * 0.18,
color: def.color,
name: def.name,
hit: new Set(),
});
add({ kind: "supreme", x: cx(p), y: cy(p), life: 72, max: 72, color: def.color, name: def.name, identity: identity.kind });

if ((flow.assist || p.id === "yomi") && def.ally) {
 if(!FAMILY_DUETS[p.id])summonAssist(game, p, def.ally, dmg * 0.34, def.color);
}

game.ult = { t: 96, color: def.color, name: def.name, identity: identity.kind, flow: flow.label || "", assist: (flow.assist || p.id === "yomi") ? def.ally : "" };
game.flashColor = def.color;
// Aurora F4 feels majestic rather than stroboscopic; other U effects are untouched.
const gentleAurora=p.id==="cuerno"&&evo===4;
const dinoColossus=p.id==="dino",dinoQuiet=dinoColossus&&game.reduceMotion;
game.flash = Math.max(game.flash || 0, gentleAurora||p.id==="pizza" ? 5 : dinoQuiet ? 3 : dinoColossus ? 8 : 20); // ohana-841 anti-flash U Pizza ≤5
game.shake = Math.min(dinoQuiet ? 3 : dinoColossus ? 16 : 26,
  (game.shake || 0) + (gentleAurora ? 3 : dinoQuiet ? 0 : dinoColossus ? 4 : 12));
game.hitstop = Math.min(8, Math.max(game.hitstop || 0, 6));
game._specialName = specialOf(p.id).name;
game._supremeFlow = flow;
if(FAMILY_DUETS[p.id]){
 startFamilyDuet(game,power*pw(p)*uExpPower(p),p.id==="dino"?[]:launchTargets,chosen);
 if(dinoLaunch)dinoLaunch.duet=game._familyDuet;
 if(launchWarning)launchWarning.duet=game._familyDuet;
 game.ult.t=0;
 p.invuln=Math.max(p.invuln||0,60);
 p._duetProtectionUntil=(Number(game.t)||0)+Math.min(120,p.invuln);
}
}

const FIXED_DT_MS = 1000 / 60;
const MAX_FX = 96;
const MAX_ABILITY_PROJECTILES = 96;

// Curate the native Dino fields for visual relay. Always retain the Colossus
// warning; limit the remaining particles to 11 and never leak gameplay fields.
function captureDinoNativeFx(p){
 if(p?.id!=="dino"||p.dead)return [];
 const types=new Set(["dinoColossus","dinoFossil","dinoFossilMark","dinoFossilBlast",
   "dinoSpit","dinoSplat","dinoWarning"]);
 const visual=FX.filter(f=>types.has(f.kind)&&f.life>0);
 const colossus=visual.find(f=>f.kind==="dinoColossus");
 const selected=colossus
   ? [colossus,...visual.filter(f=>f!==colossus).slice(-11)]
   : visual.slice(-12);
 return readDinoEffects(selected)||[];
}

function abilityNow(game) {
const tick = Number(game?.t);
return Number.isFinite(tick) ? tick * FIXED_DT_MS : 0;
}

function gameRand(game) {
const source = typeof game?.rng === "function" ? game.rng : null;
if (!source) return 0.5;
const value = Number(source.call(game));
return Number.isFinite(value) ? Math.max(0, Math.min(0.999999999, value)) : 0.5;
}

function deterministicUnit(seed) {
const value = Math.sin(Number(seed) * 12.9898) * 43758.5453123;
return value - Math.floor(value);
}

const FX = [];
const S = { p: null, hover: 0, roll: 0, rollBounces: 0, rollLock: 0, stitchoDance: 0, stitchoDanceAge: 0, cvx: 0, charge: 0, pull: null, gallop: 0, gallopFace: 1 };

function syncState(p) {
if (S.p === p) return;
if (S.p) {
S.p._kiloRhythm = null;
S.p._abilMove = null;
S.p._armorT = 0;
S.p._stitchoDanceT = 0; S.p._stitchoDanceAge = 0; S.p._stitchoRollBounces = 0;
S.p._stitchAnchors = []; S.p._stitchPending = null; S.p._stitchCutAt = 0; // ohana-843
}
S.p = p;
S.hover = 0; S.roll = 0; S.rollBounces = 0; S.rollLock = 0; S.stitchoDance = 0; S.stitchoDanceAge = 0; S.cvx = 0; S.charge = 0; S.pull = null; S.gallop = 0; S.gallopFace = 1;
S.p._stitchoDanceT = 0; S.p._stitchoDanceAge = 0;
S.p._kiloOhanaT=0;stopKiloFlight(S.p);
FX.length = 0;
}

// V370 · U wind-up for Pizza/Yomi/Cuerno: 24 frames ≈ 0.4 s at 60 fps.
export const OHANA_U_WINDUP = 24;
// Yomi IA magic helpers: code-glyph runes and the neural-network U.
function yomiRune(ctx,x,y,s,i,color){
 ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.strokeStyle=color;ctx.lineWidth=1.6/s;ctx.lineCap="round";ctx.beginPath();
 const k=((i%4)+4)%4;
 if(k===0){ctx.moveTo(-3,-3);ctx.lineTo(-6,0);ctx.lineTo(-3,3);ctx.moveTo(3,-3);ctx.lineTo(6,0);ctx.lineTo(3,3);ctx.moveTo(1.2,-4);ctx.lineTo(-1.2,4);}
 else if(k===1){ctx.moveTo(-2,-5);ctx.lineTo(-3,5);ctx.moveTo(3,-5);ctx.lineTo(2,5);ctx.moveTo(-5,-2);ctx.lineTo(5,-2);ctx.moveTo(-5,2);ctx.lineTo(5,2);}
 else if(k===2){ctx.moveTo(-4,5);ctx.lineTo(0,-1);ctx.moveTo(-3,-5);ctx.lineTo(-1,-5);ctx.lineTo(4,5);}
 else {ctx.moveTo(-5,3);ctx.lineTo(0,-4);ctx.lineTo(5,3);ctx.closePath();}
 ctx.stroke();ctx.restore();
}
// U heal balance (V464): 8 % base + 1 % per analysed node (max +6 %), plus 1 % per
// network pulse → 11–17 % total, below Kilo (32 %) and Frita (18 %).
export const YOMI_NET_LIFE=96,YOMI_NET_PULSES=3,YOMI_NET_HEAL=.08,YOMI_NET_HEAL_PER_NODE=.01,YOMI_NET_HEAL_NODE_CAP=6,YOMI_NET_PULSE_HEAL=.01;
function drawYomiRuneCircle(ctx,x,y,r,n,t,color,alpha,reduced){
 ctx.save();ctx.globalAlpha=alpha;ctx.strokeStyle=color;ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
 ctx.globalAlpha=alpha*.55;ctx.lineWidth=1;ctx.beginPath();ctx.arc(x,y,r*.8,0,TAU);ctx.stroke();
 ctx.beginPath();for(let i=0;i<6;i++){const a=i*TAU/6+(reduced?0:t*.01);const px=x+Math.cos(a)*r*.8,py=y+Math.sin(a)*r*.8;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.stroke();
 ctx.restore();
 for(let i=0;i<n;i++){const a=i*TAU/n-(reduced?0:t*.02);ctx.save();ctx.globalAlpha=alpha;yomiRune(ctx,x+Math.cos(a)*r*.9,y+Math.sin(a)*r*.9,.9,i,i%3===0?"#ff7f6e":color);ctx.restore();}
}

function resolveYomiJudgement(game,p,enemies,dmg){
// U · Juicio del Umbral: Cuerno's aurora charge hits every living foe.
// Bosses receive a capped percentage; ordinary marked foes are executed only if weakened.
for (const e of enemies) {
  const hp=Math.max(0,Number(e.hp ?? e.health ?? 0));
  const maxHp=Math.max(hp,Number(e.maxHp ?? e.maxHealth ?? e.max ?? hp));
  const marked=(Number(e._yomiMarkUntil)||0)>(Number(game.t)||0);
  const heavy=e.boss
    ? Math.min(maxHp * .20, dmg * 1.55) + maxHp * .04
    : Math.min(hp * (marked ? .92 : .82), dmg * (marked ? 1.90 : 1.42) + hp * (marked ? .27 : .14));
  const execute=!e.boss && hp<=maxHp * (marked ? .42 : .34);
  hitEnemy(game,e,execute?hp+100:heavy,{
    kx:Math.sign(cx(e)-cx(p))*8,ky:-9,stun:64,
    color:"#ffdc9d",crit:true,parts:12,hitstop:3
  });
  e._yomiMarkUntil=0;
  e._abyssMarkT=Math.max(e._abyssMarkT||0,180);
}
p._specialGhostT=Math.max(p._specialGhostT||0,260);
p.invuln=Math.max(p.invuln||0,120);
game.nums?.add(cx(p),p.y-58,"YOMI · JUICIO DEL UMBRAL","#ffe6b5",true);
}
function resolveCuernoDream(game,p,targets){
 let hits=0;
 for(const e of targets)if(canHit(e)&&Math.hypot(cx(e)-cx(p),cy(e)-cy(p))<600)
  if(hitEnemy(game,e,(28+(p.evo||0)*12)*pw(p),{kx:Math.sign(cx(e)-cx(p))*5,ky:-4,color:'#d7c3ff',parts:6,hitstop:0}))hits++;
 game._auroraDreamTargets=0;
 if(hits)healPlayer(p,p.maxHealth*.16);
 addPlayerXp(p,24+hits*4);
 p._specialAuroraT=Math.max(p._specialAuroraT||0,260);
 p._specialArmorT=Math.max(p._specialArmorT||0,220);
 game.nums?.add(cx(p),p.y-58,'CORO DE AURORA · '+hits,'#e4d8ff',true);
}

export function clearAbilityFx() {
FX.length = 0;
S.hover = 0; S.roll = 0; S.rollBounces = 0; S.rollLock = 0; S.stitchoDance = 0; S.stitchoDanceAge = 0; S.cvx = 0; S.charge = 0; S.pull = null; S.gallop = 0; S.gallopFace = 1;
if (S.p) S.p._stitchoRollBounces = 0;
if (S.p) { S.p._stitchAnchors = []; S.p._stitchPending = null; S.p._stitchCutAt = 0; S.p._stitchPatch = null; } // ohana-843 cambio de sala/muerte
if (S.p) {
stopKiloFlight(S.p);S.p._kiloOhanaT=0;
S.p._stitchoDanceT = 0; S.p._stitchoDanceAge = 0;
S.p._kiloRhythm = null;
S.p._abilMove = null;
S.p._armorT = 0;
S.p._combatChain = [];
S.p._flowT = 0;
S.p._flowPowerT = 0;
S.p._flowPower = 1;
}
}

/** Llamado antes de la gravedad (Passives.update). Aplica los movimientos forzados. */
export function abilityPreMove(game, input) {
const p = game?.player;
if (!p) return;
if (p.dead) {
clearAbilityFx();
return;
}
syncState(p);
if(p.id==='frita'&&p._sal)gainSal(game,p,{kind:'tick',dtMs:16.7,still:!!p.grounded&&Math.abs(p.vx||0)<0.5}); // ohana-840
if ((p._flowT || 0) > 0) p._flowT--;
if ((p._flowPowerT || 0) > 0) p._flowPowerT--;
else p._flowPower = 1;
const specialT = Number(p._specialT) || 0;
if (specialT > 0) {
p._specialT = specialT - 1;
if ((p._specialArmorT || 0) > 0) p._specialArmorT--;
if ((p._specialSpeedT || 0) > 0) p._specialSpeedT--;
if ((p._specialBounceT || 0) > 0) p._specialBounceT--;
if ((p._specialGhostT || 0) > 0) p._specialGhostT--;
if ((p._specialShadowT || 0) > 0) p._specialShadowT--;
if ((p._specialTitanT || 0) > 0) p._specialTitanT--;
if ((p._specialAuroraT || 0) > 0) p._specialAuroraT--;
if ((p._specialArmorT || 0) > 0) armor(p, 2);
if (p._specialSpeedT > 0) {
  const ix = input?.right ? 1 : input?.left ? -1 : 0;
  if (ix) {
    p.facing = ix;
    const target = ix * Math.max(p.speed * 1.75, 8);
    p.vx += (target - p.vx) * 0.55;
  } else {
    p.vx *= 0.82;
    if (Math.abs(p.vx) < 0.05) p.vx = 0;
  }
}
if (p._specialFlightT > 0) {
  p._specialFlightT--;
  p.grounded = false;
  const ix = input?.right ? 1 : input?.left ? -1 : 0;
  const iy = input?.jump ? -1 : input?.drop ? 1 : 0;
  p.vx += (ix * p.speed * 0.9 - p.vx) * 0.35;
  p.vy += (iy * p.speed * 0.85 - p.vy) * 0.35;
  p.vy = clamp(p.vy, -8, 8);
  p._pmove = "special-flight";
  if ((input?.t || 0) % 4 === 0) game.fx.emit(cx(p) - (p.facing || 1) * 10, cy(p), { color: "#fff2a8", count: 3, size: 2.8, speed: 1.4, life: 16, star: true });
}
}
if (S.hover > 0 && !(p._kiloFlightT>0)) {
S.hover--;
p.vy = Math.min(p.vy, -0.42);
}
if (S.roll > 0) {
S.roll--;
const steer = input?.right ? 1 : input?.left ? -1 : 0;
if (S.rollLock > 0) S.rollLock--;
else if (steer) p.facing = steer;
const face = p.facing || 1, worldW = game.worldW || 1600;
const probe = { x: face > 0 ? p.x + p.w - 3 : p.x - 9,
  y: p.y + p.h * 0.2, w: 12, h: p.h * 0.6 };
const edge = face < 0 ? p.x <= 8 : p.x + p.w >= worldW - 8;
const wall = edge || (game.platforms || []).some(pl => (pl.h > 24 || pl._solid) && aabb(probe, pl));
const maxBounces = 1 + Math.min(2, Math.floor((Number(p.evo) || 0) / 2));
if (wall && S.rollBounces < maxBounces) {
  S.rollBounces++;
  S.rollLock = 10;
  p._stitchoRollBounces = S.rollBounces;
  p.facing = -face;
  p.vx = -face * Math.max(10, p.speed * 2.3);
  p.vy = Math.min(Number(p.vy) || 0, -3.2);
  armor(p, 8);
  const bx = face > 0 ? p.x + p.w : p.x;
  game.fx?.emit?.(bx, p.y + p.h * .55, { color: S.rollBounces % 2 ? "#72f2ff" : "#d3a6ff",
    count: game.reduceMotion ? 3 : 9, size: 3, speed: 2.6, life: 16, star: true });
  game.nums?.add?.(bx, p.y - 8, S.rollBounces === maxBounces ? "¡REBOTE FINAL!" : "¡REBOTE!", "#aaf5ff", false);
  game.shake = Math.min(12, (game.shake || 0) + 2);
} else if (wall) {
  S.roll = 0;
  p._stitchoRollBounces = S.rollBounces;
  p.vx = -face * 2.5;
  p.vy = Math.min(Number(p.vy) || 0, -2.2);
} else {
  p.vx = face * Math.max(9, p.speed * (steer ? 2.35 : 2.1));
  p._stitchoRollBounces = S.rollBounces;
  armor(p, 2);
}
if (S.roll <= 0) p._stitchoRollBounces = 0;
}
if (S.charge > 0) {
S.charge--;
const rollingDino = p.id === "dino", face = p.facing || 1;
const step = { x: p.x + face * 9, y: p.y + p.h * 0.22, w: p.w, h: p.h * 0.64 };
const blocked = rollingDino && (step.x <= 0 ||
 step.x + step.w >= (game.worldW || 1600) ||
 (game.platforms || []).some(pl => aabb(step, pl)));
if (blocked) {
 // Dino's roll ends in one readable wall-bonk, not silent braking. The
 // recoil moves backward and the little shockwave hits only nearby foes.
 S.charge = 0;
 const edge = face > 0 ? p.x + p.w : p.x;
 p.vx = -face * 2.4;
 p.vy = Math.min(Number(p.vy) || 0, -2.6);
 for (const e of game.enemies || []) {
   if (!canHit(e) || Math.abs(cx(e) - edge) > 56 ||
     Math.abs(cy(e) - cy(p)) > Math.max(42, p.h * 1.1)) continue;
   hitEnemy(game, e, 14 * pw(p), { kx: face * 6, ky: -5,
     stun: 16, color: "#d8ffb3", shake: 1, hitstop: 0, parts: 4 });
 }
 game.fx?.emit?.(edge, cy(p), { color: "#c9f47e",
   count: game.reduceMotion ? 3 : 8, size: 2.6, speed: 1.5, life: 10 });
 game.nums?.add?.(edge, p.y - 12, "¡BOING!", "#eaffad", false);
} else {
 p.vx = face * Math.max(rollingDino ? 10.5 : 11, p.speed * (rollingDino ? 2.2 : 2.4));
 armor(p, 2);
}
}
if (S.gallop > 0) {
S.gallop--;
const face = S.gallopFace || p.facing || 1;
const wall = (face < 0 && p.x <= 12) || (face > 0 && p.x + p.w >= (game.worldW || 1600) - 12);
if (wall) { S.gallop = 0; p.vx = 0; }
else {
p.facing = face;
p.vx = face * Math.max(15, p.speed * 2.55);
if (p.grounded) p.vy = Math.min(p.vy || 0, -0.4);
armor(p, 2);
}
}
if (S.stitchoDance > 0) {
  S.stitchoDance--;
  S.stitchoDanceAge++;
  p._stitchoDanceT = S.stitchoDance;
  p._stitchoDanceAge = S.stitchoDanceAge;
  p._abilMove = "stitcho-dance";
  armor(p, 1);
  if (S.stitchoDanceAge % 24 === 0 && p.grounded && !game.reduceMotion) p.vy = Math.min(Number(p.vy) || 0, -2.2);
} else {
  p._stitchoDanceT = 0;
  p._stitchoDanceAge = 0;
}
if (S.pull) {
const pl = S.pull;
pl.t--;
let tx, ty;
if (pl.e) {
  if (!alive(pl.e)) { S.pull = null; return; }
  tx = cx(pl.e); ty = cy(pl.e);
} else { tx = pl.ax; ty = pl.ay - p.h / 2 - 14; }
const dx = tx - cx(p), dy = ty - cy(p);
const d = Math.hypot(dx, dy) || 1;
const sp = Math.min(11.5, 4.8 + d * 0.075);
const steer = input?.right === input?.left ? 0 : input?.right ? 2.8 : -2.8;
p.vx = clamp((dx / d) * Math.min(sp, d) + steer, -13, 13);
p.vy = clamp((dy / d) * Math.min(sp, d) - 0.35, -12, 12);
if (Math.abs(dx) > 4) p.facing = Math.sign(dx);
if (pl.e) {
  const e = pl.e;
  if (d < Math.max(e.w, e.h) / 2 + p.w / 2 + 6 || pl.t <= 0) {
    if (d < 90) hitEnemy(game, e, 20 * pw(p), { kx: p.facing * 9, ky: -6, stun: 40, color: "#ffd84a", shake: 6 });
    p.vy = -7.5;
    p.vx = -p.facing * 3;
    armor(p, 10);
    S.pull = null;
  }
} else if (d < 16 || pl.t <= 0) {
  p.vy = Math.min(p.vy, -3);
  S.pull = null;
}
}
}

/** Llamado cada frame tras mover al jugador (Passives.afterMove). */
export function updateAbilityFx(game) {
const p = game.player;
if (!p) return;
tickVigilia(game,p); // degradación/reencendido antes que cast/hurt del frame
if(["yomi","ia"].includes(p.id))p._yomiKnowledge=(game.enemies||[]).filter(e=>e.hp>0&&(e._yomiMarkUntil||0)>(game.t||0)).length;
updateKiloDuet(game,hitEnemy);
updateStitchoDuet(game,hitEnemy);
updateMoments(game);
if (p.id === "cuerno") { tickCompas(game,p); updateCuerno(game, p, { hit: hitEnemy,
  onMeleeHit:(g,pp)=>{ pp._compas=refreshCompasWindow(compasState(pp),abilityNow(g),
    {speedNorm:1,inGallop:true,inTotality:!!g._cuernoTotality}).state; } }); } // ohana-842
updateChispinDuet(game,hitEnemy);
updateChispinPizzaPlay(game);
updateDinoDragonPlay(game);
updateMichiYomiPlay(game);
updateMichiDuet(game,hitEnemy);
updateFamilyDuet(game,hitEnemy,healPlayer);
syncState(p);
if (S.roll > 0) { armor(p, 3); bodyHits(game, p, 48 + (p.evo || 0) * 12, { kx: 12, ky: -6, stun: 28, color: "#5ad1ff", cd: 16, stitchSlot: p.id === "stitcho" ? 1 : undefined }); } // ohana-843 botón K migra al acertar
updateEvolutionAttacks(game,hitEnemy,healPlayer);
if (S.stitchoDance > 0 && S.stitchoDanceAge > 0 && S.stitchoDanceAge % 24 === 0) {
const evo = Math.max(0, Math.min(4, Number(p.evo) || 0));
const heal = 3 + evo * 2, radius = 82 + evo * 12 + (p._stitchPatch ? 24 : 0); // ohana-843 L parche +24 radio
let danceHits=0;
for (const e of game.enemies || []) {
  if (!canHit(e) || Math.hypot(cx(e) - cx(p), cy(e) - cy(p)) > radius + Math.max(e.w, e.h) * .35) continue;
  const face = Math.sign(cx(e) - cx(p)) || p.facing || 1;
  const inPatch = p._stitchPatch && pointInTriangle({x:cx(e),y:cy(e)}, p._stitchPatch); // ohana-843 +4 dentro del parche
  if(hitEnemy(game, e, ((8 + evo * 2) + (inPatch ? 4 : 0)) * pw(p), { kx: face * 3.5, ky: -2.5, color: "#b7a1ff", parts: 5, shake: 1, hitstop: 0, stitchSlot: 2 }))danceHits++;
}
if(danceHits)healPlayer(p,heal);
game.fx?.emit?.(cx(p), cy(p), { color: S.stitchoDanceAge % 48 ? "#8eeeff" : "#d6a8ff",
  count: game.reduceMotion ? 3 : 8, size: 3, speed: 1.9, life: 16, star: true });
game.nums?.add?.(cx(p), p.y - 44, danceHits ? "¡BAILE 626! +" + heal : "¡FLOTA 626!", "#c7b8ff", false);
}
if (S.charge > 0) {
const dino = p.id === "dino";
armor(p, 3);
bodyHits(game, p, dino ? (56 + (p.evo || 0) * 14) : 36, { kx: dino ? 14 : 15, ky: dino ? -7 : -8,
 stun: dino ? 32 : 34, color: "#c8f04a", cd: dino ? 16 : 24, shake: dino ? 5 : 7 });
if ((game.t % (dino ? 5 : 3)) === 0) game.fx?.emit?.(cx(p) - p.facing * p.w * 0.6, p.y + p.h,
 { color: dino ? "#b9f9a0" : "#d8c7a4", count: dino ? 2 : 3, size: 3, up: 0.6, speed: 1.6 });
if (dino && game.t % 5 === 0) pushRuntime(game.ghosts, {
 x: p.x, y: p.y, w: p.w, h: p.h, life: 8, color: "#9be8ad"
}, MAX_RUNTIME_GHOSTS);
}
if (S.gallop > 0) {
const face = S.gallopFace || p.facing || 1;
const reach = p.w + 36;
const box = { x: face > 0 ? p.x + p.w * 0.2 : p.x - 36, y: p.y - 8, w: reach, h: p.h + 12 };
for (const e of game.enemies) {
  if (!canHit(e) || !aabb(box, e) || (e._abHitT || 0) > game.t) continue;
  e._abHitT = game.t + 10;
  hitEnemy(game, e, 24 * pw(p), { kx: face * 14, ky: -6, stun: 18, color: "#ffe9a8", shake: 5 });
}
if ((game.t % 4) === 0) pushRuntime(game.ghosts, { x: p.x, y: p.y, w: p.w, h: p.h, life: 8, color: "#b6ebee" }, MAX_RUNTIME_GHOSTS);
}
p._abilMove = S.stitchoDance > 0 ? "stitcho-dance" : S.gallop > 0 ? "gallop" : S.roll > 0 ? "roll" : S.charge > 0 ? (p.id === "dino" ? "dino-roll" : "charge") : S.hover > 0 ? "float" : S.pull ? "swing" : null;
if (p.id === "stitcho") updateStitchThread(game, p); // ohana-843 hilo jugable tras la IA
const updateCount = FX.length;
for (let i = 0; i < updateCount; i++) {
const f = FX[i];
f.age = (f.age || 0) + 1;
const keep = UPD[f.kind] ? UPD[f.kind](game, f, p) : false;
if (!keep) f.dead = true;
}
let w = 0;
for (let i = 0; i < updateCount; i++) if (!FX[i].dead) FX[w++] = FX[i];
for (let i = updateCount; i < FX.length; i++) FX[w++] = FX[i];
FX.length = w;
if(p.id==="cuerno"&&FX.some(f=>f.kind==="cuernoFantasyTrail"))
 rememberCuernoEnemyPositions(game.enemies);
tickCuernoFantasyStatus(game,p,canHit,damageEnemy);
trimAbilityProjectiles(game);
game.dinoAbilityFx=captureDinoNativeFx(p);
game.michiAbilityFx=['cat','nacar'].includes(p.id)?(readMichiEffects(FX.filter(f=>['yarn','purr','wisp'].includes(f.kind)).slice(-12))||[]):[];
game.chispinAbilityFx=p.id==='chispin'?(readChispinEffects(FX.filter(f=>['chain','trail','storm'].includes(f.kind)).slice(0,8))||[]):[];
game.kiloAbilityFx=p.id==='kilo'?FX.filter(f=>['note','hula','ohana'].includes(f.kind)).slice(0,12).map(f=>({
 kind:f.kind,x:Number.isFinite(f.x)?f.x:cx(p),y:Number.isFinite(f.y)?f.y:cy(p),
 life:f.life,r:f.r||1,vx:f.vx||0,vy:f.vy||0,rot:f.rot||0,n:f.n||10,color:f.color||'#ffd36a'
})):[];
}

export { drawCuernoGallopRibbons };

export function drawAbilityFx(ctx, game, t) {
const p = game.player;
if (!p) return;
if (p.dead) { if (FX.length) clearAbilityFx(); return; }
const cam = game.cam;
const activeGuest=!!game._evolutionAttacks?.guest;
drawKiloRhythm(ctx,game);
if(game._familyDuet&&!activeGuest)drawFamilyDuet(ctx,game._familyDuet,cam,t,drawCharacter,ROSTER,!!game.reduceMotion);
if(game._michiDuet&&!activeGuest)drawMichiDuet(ctx,game._michiDuet,cam,t,drawCharacter,ROSTER,!!game.reduceMotion);
if(game._chispinDuet&&!activeGuest)drawChispinDuet(ctx,game._chispinDuet,cam,t,drawCharacter,ROSTER,!!game.reduceMotion);
drawChispinPizzaPlay(ctx,game,t);
drawDinoDragonPlay(ctx,game,t);
drawMichiYomiPlay(ctx,game,t);
if(game._stitchoDuet&&!activeGuest)drawStitchoDuet(ctx,game._stitchoDuet,cam,t,drawCharacter,ROSTER,!!game.reduceMotion);
drawMoments(ctx,game,t);
if(game._kiloDuet&&!activeGuest)drawKiloDuet(ctx,game._kiloDuet,cam,t,drawCharacter,ROSTER,!!game.reduceMotion);
if (p.id === "cuerno") drawCuerno(ctx, p, cam, t);
if (p.id === "cuerno" && game._cuernoEclipsePhase) { // ohana-842 velo Eclipse, sin flash
  const alpha = game.reduceMotion ? (game._cuernoEclipsePhase==="totality"?0.3:0.12)
    : {anticipation:0.14,contact:0.3,totality:0.38,exit:0.2,afterglow:0.08}[game._cuernoEclipsePhase]||0;
  ctx.save();ctx.fillStyle="rgba(18,14,38,"+alpha+")";ctx.fillRect(0,0,ctx.canvas?.width||1280,ctx.canvas?.height||720);
  ctx.fillStyle="#fff1ad";ctx.beginPath();ctx.arc((ctx.canvas?.width||1280)-90,74,26,0,Math.PI*2);ctx.fill();
  ctx.fillStyle="rgba(18,14,38,.92)";ctx.beginPath();
  const moonK={anticipation:.35,contact:.75,totality:1,exit:.45,afterglow:.1}[game._cuernoEclipsePhase]||0;
  ctx.arc((ctx.canvas?.width||1280)-90+26*(1-moonK),74,24,0,Math.PI*2);ctx.fill();ctx.restore();
}
if (p.id === "stitcho") drawStitchThread(ctx, game, cam, t); // ohana-843 hilo bajo efectos, sobre terreno
for (const f of FX) {
const d = DRW[f.kind];
if (!d) continue;
ctx.save();
d(ctx, f, cam, t, game, p);
ctx.restore();
}
if (S.roll > 0) drawBallAura(ctx, p, cam, t, "#2f6bff");
if (S.stitchoDance > 0) drawStitchoDanceAura(ctx, p, cam, game.reduceMotion);
if (S.charge > 0) {
if (p.id === "dino") {
 drawBallAura(ctx, p, cam, t, "#a8f377");
 DINO_FX.drawRollShell(ctx, p, cam, t, game);
} else drawChargeShield(ctx, p, cam, t);
}
if (S.gallop > 0 && p.id==="cuerno")drawCuernoGallopRibbons(ctx,p,cam,t,S.gallop);
if (p.id==="cuerno")drawCuernoFantasyStatus(ctx,game.enemies,cam,game.t||t,!!game.reduceMotion);
drawCastSignature(ctx, p, cam, t, !!game.reduceMotion);
drawEvolutionAttacks(ctx,game,cam,t,drawCharacter,ROSTER);
}

function drawCastSignature(ctx, p, cam, t, reduced=false) {
const cast = p._cast;
if(!cast)return;
if([0,1,2,4,5].includes(cast.slot)){
 const face=cast.face||p.facing||1;
 const follows=cast.slot===1||cast.slot===4;
 const x=follows?cx(p):(cast.x??cx(p));
 const y=follows?cy(p):(cast.y??cy(p));
 const lead=cast.slot===1?8:Math.max(14,p.w*.32);
 drawAttackCrest(ctx,p.id,cast.slot,{x:x+face*lead-cam.x,y:y+p.h*(cast.slot===1?.37:-.04)-cam.y,face,age:t-cast.t,reduced});
 return;
}
// U retains the existing shared-companion effect.
if (!cast || t - cast.t > 28) return;
if(p.id==='kilo'&&cast.slot===1)return; // K is identified by petals and the foot trail, never a body-covering circle.
const k = 1 - (t - cast.t) / 28;
const x = p.x + p.w / 2 - cam.x;
const y = p.y + p.h * 0.4 - cam.y;
const face = p.facing || 1;
const color = p.color || "#fff6c8";
const slot = cast.slot | 0;
ctx.save();
ctx.globalCompositeOperation = "lighter";
ctx.globalAlpha = 0.85 * k;
ctx.strokeStyle = color;
ctx.lineWidth = slot === 3 ? 7 : slot === 2 ? 6 : slot === 1 ? 4 : 2.5;
ctx.beginPath();
if (slot === 0) ctx.arc(x + face * 18, y, 16 + (1 - k) * 20, -0.8, 0.8);
else if (slot === 1) ctx.arc(x, y, 22 + (1 - k) * 36, 0, Math.PI * 2);
else if (slot === 2) ctx.arc(x, y, 34 + (1 - k) * 70, 0, Math.PI * 2);
else {
ctx.arc(x, y, 48 + (1 - k) * 96, 0, Math.PI * 2);
ctx.moveTo(x + 28, y);
ctx.arc(x, y, 28 + (1 - k) * 52, 0, Math.PI * 2);
}
ctx.stroke();
if (slot === 3) {
ctx.globalAlpha = 0.55 * k;
ctx.lineWidth = 1.5;
for (let i = 0; i < 6; i++) {
  const a = i * TAU / 6 + t * 0.03;
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(a) * 34, y + Math.sin(a) * 34);
  ctx.lineTo(x + Math.cos(a) * (72 + (1-k)*44), y + Math.sin(a) * (72 + (1-k)*44));
  ctx.stroke();
}
}
if (p.id === "stitcho") {
ctx.strokeStyle = slot === 2 ? "#b38cff" : "#67ddff";
ctx.lineWidth = 2.4;
ctx.globalAlpha = Math.min(.92, .40 + k * .56);
const count = slot === 0 ? 4 : slot === 1 ? 6 : 8;
const span = 24 + slot * 10;
for (let i = 0; i < count; i++) {
  const yy = y + (i - (count - 1) / 2) * 7.5;
  const xx = x + face * (18 + (i % 2) * 6);
  ctx.beginPath();
  ctx.moveTo(xx - face * span * 0.55, yy - 3);
  ctx.lineTo(xx - face * span * 0.12, yy + 2.5);
  ctx.lineTo(xx + face * span * 0.38, yy - 2);
  ctx.stroke();
  // White-hot plasma core
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(xx - face * span * 0.45, yy - 2.5);
  ctx.lineTo(xx - face * span * 0.12, yy + 2);
  ctx.lineTo(xx + face * span * 0.3, yy - 1.5);
  ctx.stroke();
  ctx.restore();
}
}
ctx.restore();
}

const TAU = Math.PI * 2;
const AIR = new Set(["phosquito", "mosquito", "medusa", "pez", "libelula", "avispa", "abeja", "anguila", "gaviota", "murcielago", "brasita", "ufo"]);
function cx(o) { return o.x + o.w / 2; }
function cy(o) { return o.y + o.h / 2; }
function clamp(v, a, b) {
const n = Number(v);
if (!Number.isFinite(n)) return a;
return n < a ? a : n > b ? b : n;
}
function pw(p) {
const form = 1 + (Number(p.evo) || 0) * 0.35;
const flow = (p._flowPowerT || 0) > 0 ? clamp(Number(p._flowPower) || 1, 1, 1.18) : 1;
return form * flow;
}
function alive(e) { return !!e && !e.dying && e.hp > 0; }
function canHit(e) { return alive(e) && !(e.invuln > 0); }
function isAir(e) { return AIR.has(e.kind) || (e.kind === "cucaracho" && e.evo >= 2) || (e.boss && e.airborne); }
function armor(p, n) {
const frames = Number(n);
if (!p || !Number.isFinite(frames) || frames <= 0) return;
p._armorT = Math.max(Number.isFinite(p._armorT) ? p._armorT : 0, frames);
}
function validRect(o) {
return !!o && Number.isFinite(Number(o.x)) && Number.isFinite(Number(o.y)) &&
Number.isFinite(Number(o.w)) && Number.isFinite(Number(o.h)) &&
Number(o.w) >= 0 && Number(o.h) >= 0;
}
function circleHit(x, y, r, e) {
if (!validRect(e) || !Number.isFinite(Number(x)) || !Number.isFinite(Number(y)) || !Number.isFinite(Number(r)) || Number(r) < 0) return false;
const nx = clamp(x, e.x, e.x + e.w), ny = clamp(y, e.y, e.y + e.h);
return (x - nx) * (x - nx) + (y - ny) * (y - ny) <= r * r;
}
function aabb(a, b) {
if (!validRect(a) || !validRect(b)) return false;
return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}
function viewW() { const c = typeof document !== "undefined" && document.getElementById("game"); return (c && c.width) || 1280; }
function viewH() { const c = typeof document !== "undefined" && document.getElementById("game"); return (c && c.height) || 720; }
function inView(g, e) {
const m = 40;
return e.x + e.w > g.cam.x - m && e.x < g.cam.x + viewW() + m && e.y + e.h > g.cam.y - m && e.y < g.cam.y + viewH() + m;
}
function crossTop(g, x, y0, y1) {
let best = null;
for (const pl of g.platforms) {
if (x >= pl.x && x <= pl.x + pl.w && y0 <= pl.y + 2 && y1 >= pl.y && (best === null || pl.y < best)) best = pl.y;
}
return best;
}
// Predict exactly the discrete platform crossing used by meteor collision.
export function meteorLanding(platforms,{x,y,vx,vy,r,life}){
 if(!Array.isArray(platforms)||![x,y,vx,vy,r,life].every(Number.isFinite)||vy<=0||life<1||r<0)return null;
 const base=y+r*.5;
 let landing=null;
 for(const platform of platforms){
  if(!platform||![platform.x,platform.y,platform.w].every(Number.isFinite)||platform.w<0)continue;
  const frames=Math.max(1,Math.ceil((platform.y-base)/vy));
  if(frames>life||frames>(landing?.frames??Infinity)||base+(frames-1)*vy>platform.y+2)continue;
  const hitX=x+vx*frames;
  if(hitX<platform.x||hitX>platform.x+platform.w)continue;
  if(!landing||frames<landing.frames||platform.y<landing.y)landing={x:hitX,y:platform.y,frames};
 }
 return landing;
}
function solidAt(g, x, y) {
for (const pl of g.platforms) if (x > pl.x && x < pl.x + pl.w && y > pl.y + 4 && y < pl.y + pl.h) return pl;
return null;
}
function groundBelow(g, x, y) {
let best = null;
for (const pl of g.platforms) if (x >= pl.x && x <= pl.x + pl.w && pl.y >= y && (best === null || pl.y < best)) best = pl.y;
return best;
}
function groundNear(g, x, y, tol) {
let best = null, bd = 1e9;
for (const pl of g.platforms) {
if (x < pl.x || x > pl.x + pl.w) continue;
const d = Math.abs(pl.y - y);
if (d < bd && d <= tol) { bd = d; best = pl.y; }
}
return best;
}
function onGround(g, e) {
const feet = e.y + e.h;
for (const pl of g.platforms) if (e.x + e.w > pl.x && e.x < pl.x + pl.w && Math.abs(feet - pl.y) < 12) return true;
return false;
}
function nearestEnemy(g, x, y, range, skip, preferDir) {
let best = null, bd = range;
for (const e of g.enemies) {
if (!canHit(e) || (skip && skip.has(e))) continue;
let d = Math.hypot(cx(e) - x, cy(e) - y);
if (preferDir && Math.sign(cx(e) - x) !== preferDir) d += 110;
if (d < bd) { bd = d; best = e; }
}
return best;
}

export function hitEnemy(g, e, dmg, o = {}) {
if (!canHit(e)) return false;
let d = Number(dmg);
if (!Number.isFinite(d)) return false;
if(shieldBlocksHit(e,g.player))d*=.3;
if((Number(e._nacarLightUntil)||0)>(Number(g.t)||0))d*=1.15; // marca LA UNDÉCIMA LUZ
// ohana-835 · Iluminado: +15 % solo daño de farol de Yomi (J/K con
// lantern:true; L pasa lantern:false porque su ×1,7 ya es el bonus).
if(o.lantern===true&&g.player?.id==="yomi"&&(Number(e._yomiMarkUntil)||0)>(Number(g.t)||0))d*=1.15;
if (e.boss) d *= 0.55 * (g._cuernoTotality ? 1.25 : 1); // ohana-842 jefe vulnerable en totalidad
d = Math.max(1, Math.round(d));
const before=e.hp;
damageEnemy(e, d);
d=Math.max(0,before-e.hp);
if(!d){showBlockedHit(g,e);return false;}
if(!o.noCharge)chargeFinisher(g,Math.max(0,before-e.hp));
g.onAbilityHit?.(e,d,o);
e.flash = Math.max(e.flash || 0, 14);
stitchOnHit(g,e,d,o); // ohana-843 migración de botón + eco (no recursivo)

if (e.boss) {
if (o.kx) e.vx = (e.vx || 0) + clamp(o.kx, -8, 8) * 0.08;
} else {
if (o.kx) e.vx = clamp(o.kx, -16, 16);
if (o.ky) e.vy = Math.min(e.vy || 0, o.ky);
}

if (o.stun != null) e.stun = Math.max(e.stun || 0, e.boss ? Math.min(6, o.stun) : o.stun);

const crit = !!o.crit || d >= 40;
if (o.nums !== false) g.nums.add(cx(e) - 4, e.y, crit ? d + "!" : "" + d, crit ? "#ffe66a" : (o.color || "#ffe66a"), crit);

addCombo(g, 1);
g.comboT = 480;
addScore(g, 10 * g.combo);
addHeroImpact(g,e,{color:o.color,dir:Math.sign(o.kx||0),tier:combatTier(g.combo,crit),impactHero:o.impactHero});
g.fx.emit(cx(e), cy(e), { color: o.color || "#fff", count: o.parts ?? (crit ? 14 : 8), size: crit ? 4 : 3, up: 1.2, star: !!crit });

if (g.player) addPlayerXp(g.player, Number.isFinite(o.xp) ? o.xp : 2);
g.shake = Math.min(18, (g.shake || 0) + (o.shake ?? 3) + (crit ? 4 : 0));

let stop = crit ? 9 : (d >= 18 ? 4 : 0);

if (e.boss) stop = Math.min(2, stop);

if (o.hitstop === 0) stop = 0;
else if (o.hitstop != null) stop = o.hitstop;
if (stop) {
const frames = g.reduceMotion ? Math.max(1, Math.ceil(stop * 0.35)) : stop;
g.hitstop = Math.min(5, Math.max(g.hitstop || 0, frames));
}
return true;
}

function bodyHits(g, p, base, o) {
const box = { x: p.x - 6, y: p.y - 4, w: p.w + 12, h: p.h + 8 };
for (const e of g.enemies) {
if (!canHit(e) || !aabb(box, e)) continue;
if ((e._abHitT || 0) > g.t) continue;
e._abHitT = g.t + (o.cd || 20);
const dir = Math.sign(cx(e) - cx(p)) || p.facing;
hitEnemy(g, e, base * pw(p), { kx: dir * o.kx, ky: o.ky, stun: o.stun, color: o.color, shake: o.shake ?? 4, stitchSlot: o.stitchSlot }); // ohana-843
}
}

function hand(p) { return { x: cx(p) + p.facing * (p.w * 0.45), y: p.y + p.h * 0.4 }; }
function add(f) {
if (!f || typeof f.kind !== "string") return null;
FX.push(f);
if (FX.length > MAX_FX) {
 // Pinned FX (Frita's U) are never evicted by spam of other effects; only
 // the oldest unpinned ones are dropped, so the cap still holds.
 let drop = FX.length - MAX_FX;
 for (let i = 0; i < FX.length && drop > 0;) {
  if (FX[i].pin) { i++; continue; }
  FX.splice(i, 1); drop--;
 }
}
return f;
}

function trimAbilityProjectiles(game) {
const list = game?.projectiles;
if (!Array.isArray(list)) return;
let owned = 0;
for (const pr of list) if (pr?.owner === "player") owned++;
if (owned <= MAX_ABILITY_PROJECTILES) return;
for (let i = 0; i < list.length && owned > MAX_ABILITY_PROJECTILES;) {
if (list[i]?.owner === "player") {
  list.splice(i, 1);
  owned--;
} else {
  i++;
}
}
}
function boom(g, x, y, color, n, extra) {
g.fx?.emit?.(x, y, Object.assign({ color, count: n || 10, size: 4, up: 1.2, speed: 3.2 }, extra || {}));
}
function glow(ctx, x, y, r, color, a) {
const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
gr.addColorStop(0, color);
gr.addColorStop(1, "rgba(0,0,0,0)");
ctx.globalAlpha = a == null ? 0.5 : a;
ctx.fillStyle = gr;
ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
ctx.globalAlpha = 1;
}
function zig(ctx, x1, y1, x2, y2, jit, segs, color, width) {
ctx.beginPath();
ctx.moveTo(x1, y1);
const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
const nx = -dy / len, ny = dx / len;
for (let i = 1; i < segs; i++) {
const u = i / segs, j = (deterministicUnit(x1 * 0.17 + y1 * 0.31 + x2 * 0.53 + y2 * 0.79 + i * 1.37) - 0.5) * jit;
ctx.lineTo(x1 + dx * u + nx * j, y1 + dy * u + ny * j);
}
ctx.lineTo(x2, y2);
ctx.lineCap = "round"; ctx.lineJoin = "round";
ctx.strokeStyle = color; ctx.lineWidth = width * 2.4; ctx.globalAlpha = 0.35; ctx.stroke();
ctx.globalAlpha = 1; ctx.lineWidth = width; ctx.stroke();
ctx.strokeStyle = "#fff"; ctx.lineWidth = Math.max(1, width * 0.4); ctx.stroke();
}


// ohana-843 · Costura de caos v2 (Stitcho oleada S): potenciar exige los 3
// slots DISTINTOS en cualquier orden (J-K-J ya no potencia: es nudo, no suma,
// no deshace y no refresca la ventana de 5 s); tras potenciar, aguja caliente
// 3 s sin coser. Cada puntada deja un botón ✂ en el mundo que migra al primer
// enemigo acertado en ≤90 ticks y el hilo entre botones se juega: tirantez,
// eco de daño, trampa por cruce, trampolín y tirón con choque al potenciar.
// Estado transitorio en p (_stitch/_stitchAnchors/_stitchPending): sin save,
// sin hitboxes; el hilo solo afecta a enemigos IA, nunca al otro jugador.
function stitchAnchors(p){ p._stitchAnchors ??= []; return p._stitchAnchors; }
function stitchTutorialFlag(p,key){ p._stitchTutorial ??= {}; p._stitchTutorial[key]=true; }
function registerStitch(g,p,slot){
  const now=(Number(g.t)||0)*16.7, tick=Number(g.t)||0;
  const evo=clamp(Number(p.evo)||0,0,4);
  const unlocked=[0,1,2].filter(x=>evo>=x); // POWER_LEVELS J0 K1 L2
  const r=nextStitchV2(p._stitch||{},slot,now,unlocked);
  p._stitch=r; p._stitchCount=r.empowered?3:r.count;
  const anchors=stitchAnchors(p);
  const falta=stitchHudModel(r,evo,now).missing.join(" o ");
  if(r.event==="sew"||r.event==="expired-sew"||r.empowered){
    if(r.event==="expired-sew"){ anchors.length=0; p._stitchPatch=null; }
    if(!anchors.some(a=>a.slot===slot)&&anchors.length<3)
      anchors.push(makeAnchor(slot,cx(p),cy(p),null,tick));
    p._stitchPending={slot,until:tick+STITCH_TUNING.anchorMigrateTicks};
    stitchTutorialFlag(p,"anchored");
  }
  if(r.event==="undo"){
    const i=anchors.findIndex(a=>a.slot===slot); if(i>=0)anchors.splice(i,1);
    if(p._stitchPending?.slot===slot)p._stitchPending=null;
    g.nums?.add?.(cx(p)-24,p.y-56,"PUNTADA DESHECHA"+(falta?" · falta "+falta:""),"#9ee6ff",true);
  }else if(r.event==="knot"){
    p._stitchKnotAt=tick;
    try{globalThis.navigator?.vibrate?.(30);}catch(_){}
    g.nums?.add?.(cx(p)-24,p.y-56,"¡NUDO! falta "+falta,"#ffb0a0",true); // sin banner
  }else if(r.event==="lockout"){
    g.nums?.add?.(cx(p)-24,p.y-56,"AGUJA CALIENTE…","#ff8ce8",true);
  }else if(r.event==="locked"){
    g.nums?.add?.(cx(p)-24,p.y-56,"ESA PUNTADA LLEGA CON LA FORMA "+(slot+1),"#9ee6ff",true);
  }else if(r.empowered){
    stitchTutorialFlag(p,"empowered");
    // Tirón: los cosidos vuelan al centroide; choque 14 + stun 24 (una vez).
    const {impulses,collisions,centroid}=yankImpulses(anchors);
    for(const im of impulses){ im.enemy.vx=im.vx; im.enemy.vy=Math.min(Number(im.enemy.vy)||0,im.vy); }
    const crashed=new Set();
    for(const pair of collisions)for(const e of pair){
      if(crashed.has(e)||e.boss)continue; crashed.add(e);
      hitEnemy(g,e,STITCH_TUNING.collideDmg,{kx:Math.sign((centroid?.x??cx(p))-cx(e)||1)*4,ky:-3,
        stun:STITCH_TUNING.collideStun,color:"#ff8ce8",hitstop:0,echo:true});
    }
    if(anchors.length===3)p._stitchPatch=anchors.map(a=>anchorPos(a));
    p._stitchCutAt=tick+12; // botones cortados tras 12 ticks
    armor(p,18);
    g.fx?.emit?.(cx(p),cy(p),{color:"#62f3ff",count:22,size:4,up:1.6,star:true});
    g.fx?.emit?.(cx(p),cy(p),{color:"#ff8ce8",count:14,size:3,up:1.2,star:true});
    g.nums?.add?.(cx(p)-30,p.y-70,stitchoLine("stitch",now),"#62f3ff",true);
    g.nums?.add?.(cx(p)-30,p.y-44,"✂✂✂ POTENCIADA ✂✂✂","#ff8ce8",true);
    g.flash=Math.max(g.flash||0,6); g.flashColor="#62f3ff"; g.hitstop=Math.max(g.hitstop||0,5);
    g.shake=Math.min(14,(g.shake||0)+7);
  }else if(r.count>0){
    g.nums?.add?.(cx(p)-24,p.y-56,"COSTURA "+r.sequence.map(x=>STITCH_TUNING.shapes[x]+STITCH_TUNING.letters[x]).join(" ")+" · falta "+falta,"#9ee6ff",true);
  }
  return r.empowered;
}
// Migración + eco tras daño confirmado. o.stitchSlot etiqueta el golpe que
// puede mover el botón (bolts J vía game.js, bodyHits K, pulso L).
export function stitchHit(g,e,dmg,o={}){
  const p=g?.player; if(!p||p.id!=="stitcho"||!e)return;
  const tick=Number(g.t)||0, anchors=stitchAnchors(p);
  const wasSewn=anchors.some(a=>a.enemy===e);
  const pend=p._stitchPending;
  if(o.stitchSlot!=null&&pend&&pend.slot===o.stitchSlot&&tick<=pend.until&&!wasSewn){
    const a=anchors.find(x=>x.slot===o.stitchSlot);
    if(a&&!a.enemy){ a.enemy=e; a.migrated=true; p._stitchPending=null;
      stitchTutorialFlag(p,"tethered");
      g.nums?.add?.(cx(e),e.y-24,"✂ ¡COSIDO! "+STITCH_TUNING.letters[a.slot],STITCH_TUNING.colors[a.slot],true);
      g.fx?.emit?.(cx(e),cy(e),{color:STITCH_TUNING.colors[a.slot],count:8,size:3,up:1.2,star:true});
    }
  }
  if(o.echo||!wasSewn)return; // eco nunca recursivo ni en el golpe que cose
  if(tick-(Number(e._stitchEchoAt)||-999)<STITCH_TUNING.echoCdTicks)return;
  const echo=echoDamage(dmg,false); if(!echo)return;
  const others=anchors.filter(a=>a.enemy&&a.enemy!==e&&canHit(a.enemy));
  if(!others.length)return;
  e._stitchEchoAt=tick;
  for(const a of others)hitEnemy(g,a.enemy,echo,{kx:sharedKnockback(o.kx),ky:-1.5,
    color:"#ff8ce8",parts:4,hitstop:0,echo:true,noCharge:true});
}
function stitchOnHit(g,e,d,o){ stitchHit(g,e,d,o); }
function updateStitchThread(g,p){
  const tick=Number(g.t)||0, now=tick*16.7, anchors=stitchAnchors(p);
  if(g._stitchoDuet)return; // dúo activo: ventana e hilo congelados
  if(p._stitchCutAt&&tick>=p._stitchCutAt){ anchors.length=0; p._stitchPending=null; p._stitchCutAt=0; p._stitchCount=0; }
  if(p._stitchPending&&tick>p._stitchPending.until)p._stitchPending=null;
  const seq=p._stitch?.sequence||[];
  if(seq.length&&now-(Number(p._stitch.at)||0)>STITCH_TUNING.windowMs){
    anchors.length=0; p._stitchPending=null; p._stitch={...p._stitch,sequence:[],count:0};
    p._stitchCount=0; g.nums?.add?.(cx(p),p.y-48,"la costura se deshila…","#8fb8c8",false);
  }
  if(!anchors.length)return;
  for(const a of anchors)if(a.enemy&&(a.enemy.hp<=0||a.enemy.dying)){
    a.x=cx(a.enemy); a.y=cy(a.enemy); a.enemy=null; a.fallen=true; // botón cae donde estaba
  }
  // Tirantez: desplazamiento acotado tras la IA (no reescribe vx: la IA que
  // lo haga no lo anula). Boss = masa infinita, tira del otro.
  for(const im of tetherImpulses(anchors)){
    im.enemy.x+=clamp(im.vx,-STITCH_TUNING.tetherCap,STITCH_TUNING.tetherCap);
    im.enemy.y+=clamp(im.vy,-STITCH_TUNING.tetherCap,STITCH_TUNING.tetherCap);
  }
  const segs=threadSegments(anchors).filter(sg=>
    tick-Math.min(...anchors.filter(a=>a.slot===sg.a.slot||a.slot===sg.b.slot).map(a=>a.bornTick))>=STITCH_TUNING.tripwireArmTicks);
  const sewn=new Set(anchors.map(a=>a.enemy).filter(Boolean));
  for(const e of g.enemies||[]){
    const prev={x:Number(e._stitchPrevX),y:Number(e._stitchPrevY)};
    const pos={x:cx(e),y:cy(e)};
    if(Number(e._stitchSnareUntil)>tick&&!e.boss)e.vx=(Number(e.vx)||0)*STITCH_TUNING.snareSlow;
    if(canHit(e)&&!sewn.has(e)&&Number.isFinite(prev.x)){
      for(const sg of segs){
        const key=sg.a.slot+"-"+sg.b.slot+"-"+anchors.map(a=>a.bornTick).join(".");
        e._stitchTrip??={};
        if(e._stitchTrip[key]||!segmentCrossed(prev,pos,sg))continue;
        e._stitchTrip[key]=1; stitchTutorialFlag(p,"tripwire");
        e._stitchSnareUntil=tick+STITCH_TUNING.snareTicks;
        hitEnemy(g,e,STITCH_TUNING.tripwireDmg,{kx:Math.sign(pos.x-prev.x||1)*3,ky:-2,
          stun:18,color:"#ff8ce8",hitstop:0,echo:true});
        g.nums?.add?.(pos.x,e.y-24,"✂ ¡TRAMPA DE HILO!","#ff8ce8",true);
        break;
      }
    }
    e._stitchPrevX=pos.x; e._stitchPrevY=pos.y;
  }
  // Trampolín: cruzar el hilo cayendo rebota (cd 60 ticks).
  const pPrev={x:Number(p._stitchPrevX),y:Number(p._stitchPrevY)}, pPos={x:cx(p),y:cy(p)};
  if(Number.isFinite(pPrev.x)&&(Number(p.vy)||0)>0&&tick-(Number(p._stitchBounceAt)||-999)>=STITCH_TUNING.bounceCdTicks
     &&segs.some(sg=>segmentCrossed(pPrev,pPos,sg))){
    p.vy=STITCH_TUNING.bounceVy; p.grounded=false; p._stitchBounceAt=tick;
    g.nums?.add?.(pPos.x,p.y-30,"✂ ¡TRAMPOLÍN!","#62f3ff",true);
    g.fx?.emit?.(pPos.x,pPos.y,{color:"#62f3ff",count:10,size:3,up:1.4,star:true});
  }
  p._stitchPrevX=pPos.x; p._stitchPrevY=pPos.y;
}
function drawStitchThread(ctx,g,cam,t){
  const p=g.player, anchors=stitchAnchors(p); if(!anchors.length)return;
  const reduced=!!g.reduceMotion, tick=Number(g.t)||0;
  const knotAge=tick-(Number(p._stitchKnotAt)||-999);
  const shake=!reduced&&knotAge<18?Math.sin(tick*1.7)*(3-knotAge/6):0;
  const pts=anchors.map(a=>{const q=anchorPos(a);return{x:q.x-cam.x+shake,y:q.y-cam.y,slot:a.slot,enemy:a.enemy};});
  ctx.save(); ctx.lineCap="round";
  if(pts.length===3){ ctx.globalAlpha=.10; ctx.fillStyle="#ff8ce8"; ctx.beginPath();
    pts.forEach((q,i)=>i?ctx.lineTo(q.x,q.y):ctx.moveTo(q.x,q.y)); ctx.closePath(); ctx.fill(); ctx.globalAlpha=1; }
  for(const sg of threadSegments(anchors)){
    const a={x:sg.a.x-cam.x+shake,y:sg.a.y-cam.y}, b={x:sg.b.x-cam.x+shake,y:sg.b.y-cam.y};
    ctx.strokeStyle=sg.closing?"#ff8ce8":"#e8fbff"; ctx.lineWidth=sg.closing?2:2.6;
    ctx.setLineDash(sg.closing?[7,6]:[]); ctx.beginPath(); ctx.moveTo(a.x,a.y);
    if(reduced)ctx.lineTo(b.x,b.y); // reduceMotion: hilo recto, sin comba
    else ctx.quadraticCurveTo((a.x+b.x)/2,(a.y+b.y)/2+Math.min(36,Math.hypot(b.x-a.x,b.y-a.y)*.12),b.x,b.y);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  for(const q of pts){
    const color=STITCH_TUNING.colors[q.slot];
    ctx.fillStyle="#14202e"; ctx.strokeStyle=color; ctx.lineWidth=2.4;
    ctx.beginPath(); ctx.arc(q.x,q.y,q.enemy?13:11,0,TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle=color; ctx.font="bold 11px system-ui,sans-serif";
    ctx.textAlign="center"; ctx.textBaseline="middle";
    ctx.fillText(STITCH_TUNING.shapes[q.slot]+STITCH_TUNING.letters[q.slot],q.x,q.y+0.5);
    ctx.font="10px system-ui,sans-serif"; ctx.fillText("✂",q.x+11,q.y-11);
  }
  ctx.restore();
}

// ohana-839 · Eco de Huella (Dino): alternar ↓ pisotón / J / H — las tres
// acciones del bebé — en 6 s deja el siguiente pisotón resonante (+30% radio,
// +25% daño) y da armadura breve. Repetir la misma acción deshace una huella.
export function registerDinoEcho(g,p,action){
  if(!g||!p||p.id!=="dino"||p.dead)return false;
  const now=(Number(g.t)||0)*16.7;
  if(p._dinoEchoLast===action&&now-(Number(p._dinoEchoLastAt)||0)<400)return false; // H multi-hit = una huella
  p._dinoEchoLast=action;p._dinoEchoLastAt=now;
  const r=nextDinoEcho(p._dinoEcho||{},action,now);
  p._dinoEcho=r;p._dinoEchoCount=r.count;
  if(r.empowered){
    p._dinoEchoReady=true;armor(p,30);
    g.fx?.emit?.(cx(p),p.y+p.h,{color:"#c8f04a",count:18,size:4,up:1.4,star:true});
    g.nums?.add?.(cx(p),p.y-56,"¡ECO DE HUELLA! ↓ RESONANTE","#dfff7a",true);
    g.shake=Math.min(14,(g.shake||0)+5);
  }else if(r.count>0){
    g.nums?.add?.(cx(p),p.y-48,"ECO "+"●".repeat(r.count)+"○".repeat(3-r.count),"#c8f04a",true);
  }
  return r.empowered;
}

// ohana-840 · Punto de sal (Frita): solo el movimiento carga el salero
// (correr/derrape/géiser/corrección/pizca); impacto J y charco K no cargan.
export function gainSal(g,p,event){
  if(!g||!p||p.id!=="frita"||p.dead)return null;
  const r=nextSal(p._sal||{},event,(Number(g.t)||0)*16.7);
  p._sal=r;
  if(r.justActivated){
    armor(p,12); // 200 ms de invulnerabilidad de entrada
    g.nums?.add?.(cx(p),p.y-56,r.line||"¡PUNTO DE SAL!","#ffcf3a",true);
    g.fx?.emit?.(cx(p),cy(p),{color:"#ffd23a",count:18,size:3.5,up:1.6,star:true});
    g.fx?.emit?.(cx(p),cy(p),{color:"#2c4aa6",count:10,size:3,up:1.2,star:true});
    g.shake=Math.min(14,(g.shake||0)+4);
  }
  return r;
}
export function salHurt(g,p){ return gainSal(g,p,{kind:"hurt"}); }

// ohana-841 · Horno encendido (Pizza): espejo de registerStitch. El estado
// vive en p._oven (sesión, no se persiste) y p._pizzaTemp se escribe cada
// frame para el arte. Eventos térmicos NUNCA ponen g.flash (anti-flash).
function ovenNow(g){ return (Number(g?.t)||0)*16.7; }
function ovenState(g,p){ p._oven??=createTempState(ovenNow(g)); p._pizzaTemp=p._oven.temp; return p._oven; }
function ovenFlow(p){ return (p._flowPowerT||0)>0?clamp(Number(p._flowPower)||1,1,1.18):1; }
export function ovenSnap(g,p,evo){ return kitSnapshot(ovenState(g,p).temp,evo,ovenFlow(p)); }
function ovenVapor(g,p,n,color="#fff6e8"){
  g.fx?.emit?.(cx(p),p.y+4,{color,count:g.reduceMotion?Math.min(4,n):n,size:3.4,up:2.2,speed:1.1,life:22,gravity:-0.03});
}
function ovenPaint(g,p,events){
  for(const ev of events){
    if(ev.type==="crossedHot"){ sfx("pizzaMotif"); sfx("ovenBell");
      g.nums?.add?.(cx(p),p.y-56,"¡AL ROJO!","#ff8a2a",true); ovenVapor(g,p,14); }
    else if(ev.type==="crossedCold"){ sfx("doughSlump");
      g.nums?.add?.(cx(p),p.y-56,"se enfría…","#bcd6e8",true); }
    else if(ev.type==="warnVent"){ sfx("overheatWarn");
      g.nums?.add?.(cx(p),p.y-56,"¡VENTILA · MANTÉN K!","#ff5a3a",true); }
    else if(ev.type==="burned"){ sfx("steamBurst");
      g.nums?.add?.(cx(p),p.y-64,"¡QUEMADO!","#ff3a1a",true); ovenVapor(g,p,14,"#d8c8c0"); }
    else if(ev.type==="ventStart"){ sfx("ventWhistle");
      g.nums?.add?.(cx(p),p.y-48,"VENTILANDO…","#ffe6c8",true); ovenVapor(g,p,10); }
    else if(ev.type==="locked"){ g.nums?.add?.(cx(p),p.y-64,"HORNO REAL · 85","#ffb347",true);
      g.nums?.add?.(cx(p),p.y-42,"Prueba, Yomi. Sin prisa: la familia espera","#ffe6c8",true); }
    else if(ev.type==="consumed"){ g.nums?.add?.(cx(p),p.y-48,"RUEDA APAGA EL HORNO −"+Math.round(ev.amount),"#ffcf8a",true); }
    else if(ev.type==="burnDrain"){
      if(p.health>1){ p.health=Math.max(1,p.health-1); g.nums?.add?.(cx(p),p.y-40,"-1 · QUEMADO","#ff6a4a",true); } }
    else if(ev.type==="forcedVent"){ sfx("steamBurst"); ovenVapor(g,p,18);
      if(!g.reduceMotion)g.shake=Math.min(14,(g.shake||0)+2);
      g.nums?.add?.(cx(p),p.y-56,"¡VENTILACIÓN FORZADA!","#fff0d8",true);
      for(const e of g.enemies||[]){ if(!canHit(e)||e.boss)continue;
        if(Math.hypot(cx(e)-cx(p),cy(e)-cy(p))<=ev.radius){ e.vx=Math.sign(cx(e)-cx(p)||1)*6; e.vy=-3; } } }
  }
}
export function registerTemp(g,p,event){
  if(!g||!p||p.id!=="pizza"||p.dead)return null;
  const r=nextTemp(ovenState(g,p),event,ovenNow(g));
  p._oven=r.state; p._pizzaTemp=r.state.temp;
  ovenPaint(g,p,r.events);
  return r;
}
export function hurtOven(g,p){ return registerTemp(g,p,{type:"hurt"}); }
// Tick por frame (game.js): decaimiento/correr/ventilar/quemado/U. La pausa
// no llama aquí (updatePlayer no corre en pausa): el horno no se enfría en menús.
export function tickOven(g,ctx={}){
  const p=g?.player;
  if(!p||p.id!=="pizza"||p.dead)return null;
  if(p.grounded){p._ovenBounceAir=0;p._ovenAirJump=false;}
  const r=tickTemp(ovenState(g,p),16.7,{
    grounded:!!p.grounded, ventHeld:!!ctx.ventHeld,
    running:!!p.grounded&&Math.abs(p.vx||0)>=(p.speed||5)*0.75,
    blocked:!!S.pull||(p.melee||0)>0||!!p._finisherActive,
  },ovenNow(g));
  p._oven=r.state; p._pizzaTemp=r.state.temp;
  ovenPaint(g,p,r.events);
  // Silbidos de estado (no eventos): un solo bucle re-disparado.
  const t=Number(g.t)||0;
  if(r.state.venting&&t-(p._ovenSfxAt??-99)>=27){ p._ovenSfxAt=t; sfx("ventWhistle"); }
  else if(r.state.temp>=90&&r.state.temp<100&&t-(p._ovenSfxAt??-99)>=30){ p._ovenSfxAt=t; sfx("overheatWarn"); }
  return r;
}

// ohana-837 · Sobrecarga de Chispín: espejo de la Costura. Alternar J/K/L
// sin repetir carga; a la tercera, potenciada + detonación de los marcados
// previos (snapshot: conservan 1 stack). Sin save ni coop, como la Costura.
function readChispaMark(e,t){
  const until=Number(e._chispaMarkUntil)||0;
  return {stacks:until>t?(e._chispaMarkStacks==null?1:e._chispaMarkStacks):0,until};
}
function writeChispaMark(e,mark,t){
  if(mark.stacks>(e._chispaMarkStacks|0))e._chispaMarkPulseAt=t;
  e._chispaMarkStacks=mark.stacks;e._chispaMarkUntil=mark.until;
  e._chispaMarkMax=Math.max(1,mark.until-t);
}
function registerOverload(g,p,slot,evo){
  const now=(Number(g.t)||0)*(1000/60);
  const r=nextOverload(p._overload||{},slot,now,evo);
  p._overload=r;p._overloadCount=r.count;
  if(r.empowered){
    const t=Number(g.t)||0;
    for(const hit of overloadDetonationPlan(g.enemies,t,evo)){
      hit.enemy._chispaMarkStacks=hit.stacksAfter;hit.enemy._chispaMarkPulseAt=t;
      hitEnemy(g,hit.enemy,hit.damage,{ky:-3,stun:18,color:"#fff3a0",hitstop:0});
      g.fx?.emit?.(cx(hit.enemy),cy(hit.enemy),{color:"#ffe14a",count:10,size:3,up:1.4,star:true});
    }
    g.fx?.emit?.(cx(p),cy(p),{color:"#ffe14a",count:22,size:4,up:1.6,star:true});
    g.nums?.add?.(cx(p)-30,p.y-70,r.line,"#ffe14a",true);
    g.nums?.add?.(cx(p)-30,p.y-44,"⚡⚡⚡ SOBRECARGA ⚡⚡⚡","#ff5ad8",true);
    if(!g.reduceMotion){g.flash=Math.max(g.flash||0,6);g.flashColor="#fff3a0";}
    g.hitstop=Math.max(g.hitstop||0,4);g.shake=Math.min(12,(g.shake||0)+5);
  }else if(r.count>0){
    g.nums?.add?.(cx(p)-24,p.y-56,"SOBRECARGA "+"⚡".repeat(r.count)+"○".repeat(3-r.count)+(r.count===2?" ¡ALTERNÁ!":""),"#ffe9a0",true);
  }
  return r;
}

// ohana-835 · Vigilia de Yomi: espejo de registerStitch. Solo la rama Yomi
// de ofuda/sleeve/maw llama aquí (IA comparte ids y nunca registra); el cast
// ya pasó el gate de forma/cooldown de useAbility. H/U/I/P neutros. El tick
// va antes que cast/hurt del mismo frame (idempotente si se repite).
const VIGILIA_SPEND_NAME=["OFUDA","CAMPANADA","JUICIO"];
function vigiliaFx(g,p,r,slot){
  if(r.fx==="mecha"){sfx(r.state.mechas>=2?"lanternMecha2":"lanternMecha1");
    g.nums?.add?.(cx(p),p.y-56,"VIGILIA "+"●".repeat(r.state.mechas)+"○".repeat(3-r.state.mechas),"#ffb84d",true);}
  else if(r.fx==="ready"){sfx("vigiliaReady");
    g.ult={t:54,color:"#ffb84d",name:"¡VIGILIA LISTA!"};
    if(r.line)g.nums?.add?.(cx(p),p.y-70,r.line,"#ffe6b5",true);
    if(!g.reduceMotion){g.flash=Math.max(g.flash||0,7);g.flashColor="#ffb84d";}
    g.fx?.emit?.(cx(p),cy(p),{color:"#ffb84d",count:g.reduceMotion?6:18,size:4,up:1.6,star:true});}
  else if(r.fx==="spend"){sfx("vigiliaSpend");
    g.ult={t:54,color:"#ffb84d",name:"¡VIGILIA · "+VIGILIA_SPEND_NAME[slot]+"!"};
    if(r.line)g.nums?.add?.(cx(p),p.y-70,r.line,"#ffe6b5",true);
    g.hitstop=Math.max(g.hitstop||0,g.reduceMotion?2:slot===2?5:4);
    if(!g.reduceMotion){g.flash=Math.max(g.flash||0,7);g.flashColor="#ffb84d";
      g.shake=Math.min(14,(g.shake||0)+4);}
    g.fx?.emit?.(cx(p),cy(p),{color:"#ffd56b",count:g.reduceMotion?6:20,size:4,up:1.8,star:true});}
  else if(r.fx==="decay"||r.fx==="ready-decay"||r.fx==="hurt"){sfx("lanternOut");
    g.nums?.add?.(cx(p),p.y-56,"VIGILIA "+"●".repeat(r.state.mechas)+"○".repeat(3-r.state.mechas),"#c9a0e8",true);}
  else if(r.fx==="relight"){sfx("lanternLight");
    g.nums?.add?.(cx(p),p.y-56,"◐ FAROL ENCENDIDO","#ffb84d",true);}
  // repeat/locked/off-cast/none/neutral: silencio deliberado.
}
export function tickVigilia(g,p){
  if(!p||p.id!=="yomi")return null;
  if(p._lanternShield&&(Number(g.t)||0)>=(Number(p._lanternShield.until)||0))p._lanternShield=null;
  if(!p._vigilia)return null;
  const r=nextVigilia(p._vigilia,{type:"tick"},(Number(g.t)||0)*16.7);
  p._vigilia=r.state;vigiliaFx(g,p,r,-1);return r;
}
export function registerVigilia(g,p,slot){
  tickVigilia(g,p);
  p._vigilia??=createVigilia();
  const r=nextVigilia(p._vigilia,{type:"cast",slot,form:p.evo},(Number(g.t)||0)*16.7);
  p._vigilia=r.state;vigiliaFx(g,p,r,slot);return r;
}
export function hurtVigilia(g,p){
  if(!p||p.id!=="yomi"||!p._vigilia)return null;
  tickVigilia(g,p);
  const r=nextVigilia(p._vigilia,{type:"hurt"},(Number(g.t)||0)*16.7);
  p._vigilia=r.state;vigiliaFx(g,p,r,-1);return r;
}

// ohana-834 · Marea de perlas: espejo de registerStitch. El campo vive en
// p._pearlField (sesión, no se persiste; campo ausente = campo vacío).
export function registerPearls(g,p,event={}){
  const now=(Number(g.t)||0)*16.7;
  const r=event.type==='field'
    ? {...event.field,mareaAlta:!!event.mareaAlta,line:event.line||null,detonated:0,expired:0,collected:null,heal:0,cdRefundMs:0,evicted:null}
    : nextPearlField(p._pearlField||{},event,now);
  p._pearlField={pearls:r.pearls,nextId:r.nextId,lastCollectAt:r.lastCollectAt};
  p._pearlCount=r.count;
  if(r.mareaAlta){
    g.nums?.add?.(cx(p),p.y-70,'¡MAREA ALTA!','#3ae6ff',true);
    if(r.line)g.nums?.add?.(cx(p),p.y-46,r.line,'#b8f0dc',true);
    g.flash=Math.max(g.flash||0,g.reduceMotion?2:5);g.flashColor='#3ae6ff';
    g.shake=Math.min(14,(g.shake||0)+(g.reduceMotion?1:4));
    g._mareaGlowUntil=(Number(g.t)||0)+120; // el agua brilla 2 s
    sfx('mareaAlta');
  }else if(event.type==='anchor'){
    sfx('bubbleAnchor');
    if(r.line){g.nums?.add?.(cx(p),p.y-56,r.line,'#9de8e2',true);sfx('synergyReady');}
    if(r.evicted)sfx('pearlFade');
  }
  return r;
}
function detonatePearl(g,p,x,y,dmg,radius,heal,step){
  for(const e of g.enemies||[]){
    if(!canHit(e)||Math.hypot(cx(e)-x,cy(e)-y)>radius)continue;
    hitEnemy(g,e,dmg,{kx:Math.sign(cx(e)-x)*5,ky:-3,stun:14,color:'#3ae6ff',hitstop:0});
  }
  boom(g,x,y,'#3ae6ff',12,{star:true,up:1.6});
  sfx('pearlBoom'+Math.min(5,(step||0)+1));
  // Cura MAREA ALTA: aliados dentro del radio de marea de la perla.
  if(heal>0&&p&&!p.dead&&Math.hypot(cx(p)-x,cy(p)-y)<=260)healPlayer(p,heal);
}
// Tick de sesión (game.js, 1×/frame): expiración, recogida <28 px con gate,
// toques dorados de U y cura de la marea compartida.
export function tickPearls(g){
  const p=g?.player;
  if(!p||p.id!=='nacar'||p.dead)return;
  const expired=registerPearls(g,p,{type:'expire'});
  if(expired.expired>0)sfx('pearlFade');
  const near=(p._pearlField?.pearls||[]).find(pl=>Math.hypot(pl.x-cx(p),pl.y-cy(p))<28);
  if(near){
    const r=registerPearls(g,p,{type:'collect',id:near.id});
    if(r.collected){
      sfx('pearlCollect');
      if(r.heal>0){healPlayer(p,r.heal);g.nums?.add?.(cx(p),p.y-40,'● +'+r.heal,'#b8f0dc',true);}
      if(r.cdRefundMs>0&&p.cds)p.cds.tideguard=Math.max(abilityNow(g),(Number(p.cds.tideguard)||0)-r.cdRefundMs);
    }
  }
  if(p._pearlGolden?.length){
    const t=Number(g.t)||0,due=p._pearlGolden.filter(x=>t>=x.at);
    p._pearlGolden=p._pearlGolden.filter(x=>t<x.at);
    for(const d of due)detonatePearl(g,p,d.x,d.y,d.dmg,84,0,d.step);
  }
  if(p._pearlTide){
    if((Number(g.t)||0)>=p._pearlTide.until)p._pearlTide=null;
    else{
      p._pearlTide.acc+=p._pearlTide.healPerSec/60;
      if(p._pearlTide.acc>=1){const h=Math.floor(p._pearlTide.acc);p._pearlTide.acc-=h;healPlayer(p,h);}
    }
  }
}
// Dibujo de perlas ancladas: pulso 1 Hz, parpadeo 4 Hz si expira, halo r90
// en la gruta; farolillo sobre enemigos marcados por LA UNDÉCIMA LUZ y
// burbuja-perla sobre Michi durante U.
export function drawPearls(ctx,g,cam,t){
  const p=g?.player;
  if(!p||p.id!=='nacar')return;
  const now=(Number(g.t)||0)*16.7;
  const marea=(Number(g._mareaGlowUntil)||0)>(Number(g.t)||0);
  ctx.save();
  for(const pl of p._pearlField?.pearls||[]){
    const x=pl.x-cam.x,y=pl.y-cam.y;
    const expiring=PEARL_LIFE_MS-(now-pl.bornAt)<=PEARL_WARN_MS;
    if(expiring&&!g.reduceMotion&&(t%15)>=8)continue;
    const pulse=g.reduceMotion?1:1+Math.sin(t*0.105+pl.x*0.01)*0.18;
    if(g.roomDef?.nacarChapter||marea){
      ctx.globalAlpha=marea?0.22:0.14;ctx.fillStyle='#3ae6ff';
      ctx.beginPath();ctx.arc(x,y,PEARL_LIGHT_R,0,TAU);ctx.fill();
    }
    ctx.globalAlpha=0.35;ctx.fillStyle=pl.golden?'#ffd93b':'#3ae6ff';
    ctx.beginPath();ctx.arc(x,y,16*pulse,0,TAU);ctx.fill();
    ctx.globalAlpha=1;ctx.fillStyle='#efffff';
    ctx.beginPath();ctx.arc(x,y,7*pulse,0,TAU);ctx.fill();
    ctx.strokeStyle=pl.golden?'#ffd93b':'#3ae6ff';ctx.lineWidth=2;
    ctx.beginPath();ctx.arc(x,y,10*pulse,0,TAU);ctx.stroke();
  }
  for(const e of g.enemies||[]){
    if((Number(e._nacarLightUntil)||0)<=(Number(g.t)||0)||e.dying)continue;
    const x=cx(e)-cam.x,y=e.y-cam.y-14;
    ctx.globalAlpha=0.85;ctx.fillStyle='#fff3c4';
    ctx.beginPath();ctx.arc(x,y,5,0,TAU);ctx.fill();
    ctx.strokeStyle='#3ae6ff';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.arc(x,y,8,0,TAU);ctx.stroke();
  }
  const guest=g._evolutionAttacks?.guest;
  if(p._pearlTide&&guest){
    ctx.globalAlpha=0.5;ctx.strokeStyle='#9de8e2';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.arc(guest.x-cam.x,guest.y-30-cam.y,42,0,TAU);ctx.stroke();
    ctx.globalAlpha=0.12;ctx.fillStyle='#9de8e2';
    ctx.beginPath();ctx.arc(guest.x-cam.x,guest.y-30-cam.y,42,0,TAU);ctx.fill();
  }
  ctx.restore();
}

const CASTERS = {
bubble(g,p,evo){
const h=hand(p),plan=planBubble(evo,p.facing||1);
plan.projectiles.forEach((pr,i)=>{
  const k=i-(plan.count-1)/2;
  pushRuntime(g.projectiles,{
    x:h.x,y:h.y+k*6,vx:pr.vx,vy:pr.vy,
    w:16+evo,h:16+evo,life:pr.lifeFrames,dmg:pr.dmg,
    color:i%2?"#d6c2ee":"#b8f0dc",shape:pr.shape,owner:"player",trail:true,
    pierce:pr.pierce,anchorOnExpire:pr.anchorOnExpire,pearlSeed:true
  },MAX_RUNTIME_PROJECTILES);
});
boom(g,h.x,h.y,"#9de8e2",10,{star:true,up:1.6});
g.shake=Math.min(18,(g.shake||0)+3);
},
tideguard(g,p,evo){
nacarTideCast(g,p,evo,{add,boom,hitEnemy,canHit,healPlayer,pw,registerPearls});
},
tidestars(g,p,evo){
nacarStarsCast(g,p,evo,{add,boom,canHit,pw,registerPearls});
},
ukulele(g, p, evo) {
const h = hand(p);
const n = evo >= 4 ? 3 : evo >= 2 ? 2 : 1;
const rhythmAttack = {};
for (let i = 0; i < n; i++) {
  add({ kind: "note", rhythmAttack, x: h.x, y: h.y, ...kiloNoteTrajectory(p,i), r: 14 + evo, bounces: 0, hit: new Set(), dmg: (16 + evo * 2) * pw(p), color: ["#ffb347", "#ffd36a", "#ff7a3a"][i], rot: 0 });
}
boom(g, h.x, h.y, "#ffb347", 8, { star: true });
},
hula(g, p, evo) {
const petals = spendKiloPetals(g);
startKiloFlight(p,evo);
p._kiloFlightAt=Number(g.t)||0;
g.nums?.add?.(cx(p),p.y-48,evo>=4?'VUELO SOLAR · K ↓':'LEVITA · ↑ ↓ ← →','#ffe3a6',true);
add({
  kind: "hula",
  life: kiloFlightDuration(evo),
  age: 0,
  r: 46 + evo * 6 + petals * 8,
  dmg: (16 + petals * 3.5) * pw(p),
  heal: 0,
  hit: new Set(),
  pulse: 0,
  evo,
});
boom(g, cx(p), cy(p), "#ff5ad5", 12, { star: true });
},
ohana(g, p, evo) {
const god = evo >= 4;
const petals = spendKiloPetals(g);
const heal = 20 + evo * 8 + petals * 3;
const R = 240 + evo * 35 + petals * 25;


const duration=180+evo*30;
p._kiloOhanaT=duration;
p._kiloOhanaAt=Number(g.t)||0;
add({ kind: "ohana", x: cx(p), y: cy(p), r: 48, max: R, life: duration, duration, hit: new Set(), n: 8 + evo * 2, dmg: (30 + evo * 4 + petals * 4) * pw(p), lifesteal: 6+evo, healBudget:heal });
g.flash = Math.max(g.flash || 0, 2);
g.flashColor = "#ffe9a0";
g.shake = Math.min(8, (g.shake || 0) + (god ? 3 : 2));
if (god) g.hitstop = Math.min(5, Math.max(g.hitstop || 0, 3));
boom(g, cx(p), cy(p), "#ffd36a", god ? 14 : 10, { star: true, up: 2 });
},


plasma(g, p, evo) {
const stitch=registerStitch(g,p,0);
add({ kind: "burst", n: STITCH_TUNING.plasmaBolts(evo, stitch), i: 0, gap: stitch ? 3 : 5, next: 0, stitch }); // ohana-843 J+ 5-6x16, no 6-7
momentCast(g, p, 0, evo); g.shake = Math.min(18, (g.shake || 0) + 2);
},
rollo(g, p, evo) {
const stitch=registerStitch(g,p,1);
S.roll = 54 + evo * 6 + (stitch ? 24 : 0);
S.rollBounces = 0;
S.rollLock = 0;
p._stitchoRollBounces = 0;
armor(p, stitch ? 16 : 6);
momentCast(g, p, 1, evo);
boom(g, cx(p), p.y + p.h, "#5ad1ff", 12);
},
caos(g, p, evo) {
const stitch=registerStitch(g,p,2);
summonDanceFleet(g);
S.stitchoDance = 108 + evo * 6 + (stitch ? 42 : 0);
S.stitchoDanceAge = 0;
p._stitchoDanceT = S.stitchoDance;
p._stitchoDanceAge = 0;
S.roll = 0;
S.rollBounces = 0;
p._stitchoRollBounces = 0;
armor(p, 8);
momentCast(g, p, 2, evo);
g.shake = Math.min(10, (g.shake || 0) + 2);
boom(g, cx(p), cy(p), "#8f7bff", 12, { star: true, up: 1.4 });
},

chain(g, p, evo) {
const ov=registerOverload(g,p,0,evo);
const h = hand(p);
const pts = [{ x: h.x, y: h.y }];
const hit = new Set();
const tuning=chispaKit(evo);
const maxN = tuning.targets + (ov.empowered?1:0);
let from = { x: h.x, y: h.y };
let dmg = tuning.chain * pw(p);
for (let i = 0; i < maxN; i++) {
  const e = nearestEnemy(g, from.x, from.y, i === 0 ? tuning.reach : 210 + evo * 15, hit, i === 0 ? p.facing : 0);
  if (!e) break;
  hit.add(e);
  pts.push({ x: cx(e), y: cy(e) });
  if(hitEnemy(g, e, dmg, { kx: Math.sign(cx(e) - from.x) * 4, ky: -2, stun: 22, color: "#ffe17b" }))writeChispaMark(e,applyChispaMark(readChispaMark(e,Number(g.t)||0),ov.empowered?"chain-empowered":"chain",Number(g.t)||0),Number(g.t)||0);
  from = { x: cx(e), y: cy(e) };
  dmg *= 0.85;
}
if (pts.length === 1) pts.push({ x: h.x + p.facing * 150, y: h.y + (deterministicUnit((g.t || 0) * 0.91 + h.x * 0.07 + h.y * 0.013) - 0.5) * 20 });
add({ kind: "chain", pts, life: 30, max: 30 });
boom(g, h.x, h.y, "#ffe14a", 8, { star: true });
},
blink(g, p, evo) {
const ov=registerOverload(g,p,1,evo);
const W = g.worldW || 1600;
const x0 = p.x, y0 = p.y;
const dist = chispaKit(evo).dash * (ov.empowered?1.35:1);
let nx = clamp(p.x + p.facing * dist, 30, W - p.w - 30);
const direction = Math.sign(nx - x0);
const steps = Math.ceil(Math.abs(nx - x0) / 8);
for (let i = 0; i < steps; i++) {
  if (!g.platforms.some((pl) => aabb({ x: nx, y: y0, w: p.w, h: p.h }, pl))) break;
  nx -= direction * Math.min(8, Math.abs(nx - x0));
}
p.x = nx;
const pl = solidAt(g, cx(p), p.y + p.h - 2) || solidAt(g, cx(p), cy(p));
if (pl) { p.y = pl.y - p.h; p.vy = 0; }
p.invuln = Math.max(p.invuln || 0, 12);
for (let i = 0; i < 4; i++) {
  const u = i / 4;
  pushRuntime(g.ghosts, { x: x0 + (p.x - x0) * u, y: y0 + (p.y - y0) * u, w: p.w, h: p.h, life: 10 + i * 2, color: "#ffe14a" }, MAX_RUNTIME_GHOSTS);
}
if(ov.empowered&&p.cds?.chain!=null)p.cds.chain=Math.max(abilityNow(g),p.cds.chain-0.4*(p.cdDur?.chain||0));
add({ kind: "trail", x1: x0 + p.w / 2, y1: y0 + p.h / 2, x2: cx(p), y2: cy(p), life: 42, hit: new Set(), dmg: (22 + evo * 2) * pw(p) * (ov.empowered?1.5:1) });
boom(g, x0 + p.w / 2, y0 + p.h / 2, "#fff3a0", 10, { star: true });
boom(g, cx(p), cy(p), "#ffe14a", 10, { star: true });
},
storm(g, p, evo) {
const ov=registerOverload(g,p,2,evo);
// One sanctuary at a time: recasting replaces the previous field.
for(let i=FX.length-1;i>=0;i--)if(FX[i].kind==='storm')FX.splice(i,1);
const tuning=chispaKit(evo);
add({ kind: "storm", x: cx(p), y: p.y - 140, life: 180 + evo * 20, maxLife:180 + evo * 20, next: 12, interval:Math.max(15,Math.round(tuning.interval*(ov.empowered?0.75:1))), count:1+evo+(ov.empowered?1:0), bolts: [], dmg: tuning.storm * pw(p), vx: 0, keepFirstMark:ov.empowered });
boom(g, cx(p), p.y - 60, "#ff5ad8", 10);
},

yarn(g, p, evo) {
const h = hand(p);
add({ kind: "yarn", x: h.x, y: h.y, vx: (12 + evo) * p.facing, vy: 0, out: true, life: 42 + evo * 3, hitA: new Set(), hitB: new Set(), r: 10 + evo, dmg: (15 + evo * 2) * pw(p), rot: 0, pierce: evo >= 3 });
},
purr(g, p, evo) {
const R = 320 + evo * 70;
const heal = 8 + evo * 4;
const stun = 200 + evo * 30;
p.health = Math.min(p.maxHealth, p.health + heal);
g.nums.add(cx(p), p.y - 10, "+" + heal, "#6f6");
const slept = [];
add({ kind: "purr", life: 72, max: 72, R, hit: new Set(), slept, dmg: 6 * pw(p), stun, evo, marine:p.id==="nacar" });
boom(g, cx(p), cy(p), "#ffb6e4", 16, { star: true });
},
ninetails(g, p, evo) {
// V462: one projectile per real tentacle/appendage of the current form (3/4/7/5/9),
// each born on its tentacle tip and launched by that tentacle in a ripple. Total
// damage is kept equal to the old nine-shot volley.
const targets = g.enemies.filter(canHit).sort((a, b) => Math.hypot(cx(a) - cx(p), cy(a) - cy(p)) - Math.hypot(cx(b) - cx(p), cy(b) - cy(p)));
const form = Math.max(0, Math.min(4, evo | 0)), n = MICHI_L_SHOTS[form];
const anchors = michiShotAnchors(p, form), cols = michiShotPalette(p.michiSeed);
const dmg = (13 + evo * 2) * pw(p) * 9 / n;
for (let i = 0; i < n; i++) {
  const an = anchors[i], sp = 9.5 + (i % 3) * 1.2 + evo * 0.35, delay = michiLaunchFrame(i, n);
  add({
    kind: "wisp", x: an.x, y: an.y, vx: Math.cos(an.ang) * sp, vy: Math.sin(an.ang) * sp,
    ax: an.x - cx(p), ay: an.y - (p.y + p.h),
    life: 230, target: targets.length ? targets[i % targets.length] : null, dmg,
    color: cols[i % 3], accent: cols[3], trail: [], delay, delay0: delay, idx: i, tail: true, marine:p.id==='nacar', form, n,
  });
}
g.shake = Math.min(18, (g.shake || 0) + 4);
boom(g, cx(p), cy(p), cols[0], 10, { star: true, up: 3 });
},

breath(g, p, evo) {
add({ kind: "breath", life: 30 + evo * 4, max: 30 + evo * 4, len: 110 + evo * 22, dmg: 6 * pw(p) });
dinoDragonCast(g, p, "breath", evo);
},
gust(g, p, evo) {
p.vy = evo >= 4 ? -11.5 : -9.5;
p._jumpHeld = true;
const f = p.facing;
for (const e of g.enemies) {
  if (!canHit(e)) continue;
  const dx = (cx(e) - cx(p)) * f, dy = cy(e) - cy(p);
  if (dx > -50 && dx < 230 + evo * 20 && Math.abs(dy) < 110) {
    hitEnemy(g, e, 8 * pw(p), { kx: f * 14, ky: -5, stun: 36, color: "#bfefff", xp: 1 });
  }
}
for (const pr of g.projectiles) {
  if (pr.owner === "player") continue;
  const dx = (pr.x - cx(p)) * f;
  if (dx > -40 && dx < 240 && Math.abs(pr.y - cy(p)) < 120) { pr.life = 0; boom(g, pr.x, pr.y, "#fff", 4); }
}
add({ kind: "gust", x: cx(p), y: cy(p), f, life: 24 });
dinoDragonCast(g, p, "gust", evo);
for (let i = 0; i < 3; i++) g.fx.emit(cx(p), p.y + p.h, { color: "#dff6ff", count: 4, size: 2.4, angle: Math.PI / 2, spread: 1.4, speed: 3 });
},
meteor(g, p, evo) {
add({ kind: "shower", n: 6 + evo, i: 0, next: 0, f: p.facing, dmg: (26 + evo * 3) * pw(p), r: 64 + evo * 6 });
dinoDragonCast(g, p, "meteor", evo);
g.shake = Math.min(18, (g.shake || 0) + 4);
},

bite(g, p, evo) {
 registerDinoEcho(g,p,'J');
 const reach = 42 + evo * 9;
 const box = { x: p.facing > 0 ? p.x + p.w - 4 : p.x - reach + 4, y: p.y - 6, w: reach, h: p.h + 12 };
 let any = false;
 for (const e of g.enemies || []) {
   if (canHit(e) && aabb(box, e)) {
     any = hitEnemy(g, e, (34 + evo * 4) * pw(p), {
       kx: p.facing * 15, ky: -7, stun: 32, color: "#e8ffe0", shake: 6, crit: true
     }) || any;
   }
 }
 if (any) { g.shake = Math.min(14, (g.shake || 0) + 3); p.vx -= p.facing * 3; }
 const shots = evo >= 4 ? 3 : evo >= 3 ? 2 : 1;
 const mouthX = cx(p) + (p.facing || 1) * p.w * 0.58;
 const mouthY = p.y + p.h * 0.38;
 for (let i = 0; i < shots; i++) {
   const angle = (i - (shots - 1) / 2) * 0.33;
   add({
     kind: "dinoSpit", x: mouthX, y: mouthY + i * 4,
     vx: Math.cos(angle) * (7.2 + evo * 0.5) * (p.facing || 1),
     vy: Math.sin(angle) * 5 - 1.2, face: p.facing || 1,
     radius: 7 + evo * 0.95, evo, life: 78 + evo * 7,
     dmg: (12 + evo * 2) * pw(p) / Math.sqrt(shots),
     color: ["#b9f989","#a4ee6d","#9aedd8","#cafa5b","#e6ff9b"][evo],
     trail: [], delay: i * 3, target: null
   });
 }
 add({ kind: "jaws", life: 14, size: 26 + evo * 6, reach });
 dinoDragonCast(g, p, "bite", evo);
 boom(g, mouthX, mouthY, "#d4ff9d", 6, { speed: 2, up: 0.5 });
},
charge(g, p, evo) {
 S.charge = 44 + evo * 7;
 armor(p, 44 + evo * 7);
 p._dinoRollStart = Number(g.t) || 0;
 dinoDragonCast(g, p, "charge", evo);
 g.shake = Math.min(12, (g.shake || 0) + 2);
 boom(g, cx(p), p.y + p.h, "#b6f58c", 8, { star: true });
},
quake(g, p, evo) {
 const oy = p.grounded ? p.y + p.h : (groundBelow(g, cx(p), p.y + p.h - 4) ?? p.y + p.h);
 add({
   kind: "quake", ox: cx(p), oy, life: 90, speed: 9 + evo * 0.35,
   maxD: 520 + evo * 60, hit: new Set(), dmg: (24 + evo * 3) * pw(p),
   fronts: [{ x: cx(p), y: oy, dir: 1, on: true }, { x: cx(p), y: oy, dir: -1, on: true }], spikes: []
 });
 add({ kind: "dinoSkyfall", n: 3 + evo, i: 0, next: 12, evo,
   face: p.facing || 1, origin: cx(p), dmg: (14 + evo * 2) * pw(p),
   radius: 42 + evo * 5 });
 dinoDragonCast(g, p, "quake", evo);
 g.shake = Math.min(14, (g.shake || 0) + 6);
 boom(g, cx(p), oy, "#ffc36c", 10, { up: 2 });
},
salt(g, p, evo) {
const h = hand(p);
const boost = p._salBoost === "J"; // ohana-840: +2 granos y corroe escudos
if (boost) p._salCast = (p._salCast || 0) + 1;
const n = 5 + (evo >= 2 ? 2 : 0) + (evo >= 4 ? 2 : 0) + (boost ? 2 : 0);
for (let i = 0; i < n; i++) {
  const a = (i / (n - 1) - 0.5) * 0.8 + (gameRand(g) - 0.5) * 0.08;
  const sp = 10 + gameRand(g) * 3;
  pushRuntime(g.projectiles, {
    x: h.x - 4, y: h.y - 4, vx: Math.cos(a) * sp * p.facing, vy: Math.sin(a) * sp,
    w: 8, h: 8, life: 14 + (gameRand(g) * 5 | 0), dmg: 6, color: boost ? "#ffd23a" : "#fff8e0", shape: "salt", spin: true, rot: gameRand(g) * 6, owner: "player", trail: boost, _salCorrode: boost, _salCast: p._salCast || 0,
  }, MAX_RUNTIME_PROJECTILES);
}
add({ kind: "muzzle", life: 8, color: "#fff3c0" });
p.vx -= p.facing * 2.5;
},
ketchup(g, p, evo) {
const h = hand(p);
const boost = p._salBoost === "K"; // ohana-840: ancho ×1,40, tick 6, freno ×0,45
add({ kind: "blob", x: h.x, y: h.y, vx: (6 + evo * 0.4) * p.facing, vy: -6, r: 8 + evo, life: 120, w: (90 + evo * 16) * (boost ? 1.4 : 1), plife: 240 + evo * 30, dmg: (boost ? 6 : 4) * pw(p), slow: boost ? 0.45 : 0.6 });
boom(g, h.x, h.y, "#e23b3b", 6);
},
fryer(g, p, evo) {
const boost = p._salBoost === "L"; // ohana-840: +1 columna, aviso 133 ms
const n = 4 + evo + (boost ? 1 : 0);
for (let i = 0; i < n; i++) {
  const x = cx(p) + p.facing * (70 + i * 62);
  const top = groundNear(g, x, p.y + p.h, 140);
  if (top === null) continue;
  add({ kind: "geyser", x, y: top, delay: i * 6, warn: boost ? 8 : 12, up: 24, H: 150 + evo * 15, hit: new Set(), dmg: (30 + evo * 3) * pw(p) });
}
g.shake = Math.min(18, (g.shake || 0) + 3);
},

pepperoni(g, p, evo) {
const h = hand(p);
const snap=ovenSnap(g,p,evo); // ohana-841 snapshot: tibio = números de siempre
p._ovenDiscSeq=(p._ovenDiscSeq||0)+1;
add({ kind: "disc", x: h.x, y: h.y, vx: (9 + evo * 0.6) * p.facing, vy: -1.5, r: 11 + evo, bounces: 0, maxB: snap.jMaxBounces, life: 180, dmg: (14 + evo * 2) * (1+evo*0.35) * snap.dmgMul, rot: 0, _ovenId:p._ovenDiscSeq, _tempZone:snap.zone, _ovenBounceGain:0 });
registerTemp(g,p,{type:"jCast"});
boom(g, h.x, h.y, "#e0402a", 6);
},
cheese(g, p, evo) {
const snap=ovenSnap(g,p,evo); // ohana-841: alcance enemigo por zona; plataforma intacta
const e = nearestEnemy(g, cx(p), cy(p), snap.kReachPx, null, p.facing);
if (e) {
  sfx("cheeseStretch");
  if((snap.zone==="hot"||snap.zone==="burn")&&!e.boss&&(e.w||0)>=44){
    // Al rojo arrastra grandes no-jefe 90 px hacia Pizza; jefes nunca.
    e.x+=clamp(cx(p)-cx(e),-90,90); e.stun=Math.max(e.stun||0,16);
    add({ kind: "cheese", e, life: 22, ax: cx(e), ay: cy(e) });
  } else {
    S.pull = { e, t: 16, maxT: 16 };
    add({ kind: "cheese", e, life: 22, ax: cx(e), ay: cy(e) });
  }
  registerTemp(g,p,{type:"kEnemy"});
  if(p._ovenLinkPending)registerTemp(g,p,{type:"linkJK"});
  boom(g, cx(e), cy(e), "#ffd84a", 8);
  return;
}
let best = null;
for (const pl of g.platforms) {
  if (pl.y >= p.y - 16 || pl.y < p.y - 300) continue;
  if (pl.x + pl.w < cx(p) - 150 || pl.x > cx(p) + 150) continue;
  if (!best || pl.y > best.y) best = pl;
}
if (best) {
  const ax = clamp(cx(p) + p.facing * 40, best.x + 12, best.x + best.w - 12);
  S.pull = { ax, ay: best.y, t: 26 };
  add({ kind: "cheese", life: 30, ax, ay: best.y });
  registerTemp(g,p,{type:"kPlatform"});
  if(p._ovenLinkPending)registerTemp(g,p,{type:"linkJK"});
} else {
  add({ kind: "cheese", life: 14, ax: cx(p) + p.facing * 120, ay: p.y - 60, miss: true });
  registerTemp(g,p,{type:"kMiss"});
}
},
oven(g, p, evo) {
const x = cx(p);
const y = cy(p);
// ohana-841: L se enciende a sí misma (+25 ANTES del snapshot; desde 45
// sale al rojo, desde 75 quema y el HUD lo avisa con ⚠ en el slot).
registerTemp(g,p,{type:"lCast"});
const snap=ovenSnap(g,p,evo);
add({
  kind: "heat",
  life: 38,
  R: snap.lRadiusPx,
  r: 0,
  hit: new Set(),
  dmg: (24 + evo * 4) * (1+evo*0.35) * snap.dmgMul,
  _tempZone: snap.zone,
});

add({
  kind: "slices",
  n: 10 + evo * 3,
  i: 0,
  next: 4,
  x,
  dmg: (18 + evo * 3) * (1+evo*0.35) * snap.dmgMul,
  _tempZone: snap.zone,
});

g.flash = Math.max(g.flash || 0, 5); // anti-flash Pizza
g.flashColor = "#ff9a42";
g.shake = Math.min(18, (g.shake || 0) + 8);

boom(g, x, y, "#ffb347", 22, {
  star: true,
  up: 2.8,
  speed: 4.2,
  size: 5,
});
},

// YOMI · IA de OHANA. Los id internos (ofuda/sleeve/maw) se conservan por
// compatibilidad con partidas guardadas, red y dúos; el diseño es nuevo.
// J · Ping curioso: una pregunta que vuela, ANALIZA al enemigo y rebota a otro.
ofuda(g, p, evo) {
if (p.id === "yomi") {
  yomiLanternCast("ofuda", g, p, evo, { add, boom, hand, pw }, registerVigilia(g, p, 0));
  return;
}
const h = hand(p), face = p.facing || 1;
add({
  kind: "ofuda", x: h.x, y: h.y, vx: (13 + evo) * face, vy: 0,
  life: 48, max: 48, hops: Math.max(1, YOMI_PING_HOPS[clamp(evo, 0, 4) | 0] - 1), hit: new Set(), trail: [],
  target: null, dmg: (16 + evo * 3) * pw(p), scan: true,
});
boom(g, h.x, h.y, "#7ef7e4", 6);
},
// K · Escáner: un barrido de radar que analiza a todos en su radio y borra
// los proyectiles enemigos que toca (cortafuegos). L consume lo analizado.
sleeve(g, p, evo) {
if (p.id === "yomi") {
  const vig = registerVigilia(g, p, 1);
  yomiLanternCast("sleeve", g, p, evo, { add, boom, healPlayer, pw }, vig);
  const f = FX[FX.length - 1];
  if (f?.kind === "sleeve") {
    f.R = YOMI_SCAN_RADIUS[clamp(evo, 0, 4) | 0];
    if (vig.empowered) f.R = Math.min(560, f.R * 1.35); // radio vivo, techo 560
    yomiScanStep(g, f, p);
  }
  return;
}
const R = YOMI_SCAN_RADIUS[clamp(evo, 0, 4) | 0];
const f = add({ kind:"sleeve", life:30, max:30, evo, face:p.facing||1, x:cx(p), y:cy(p), R, r:0,
  hit:new Set(), erased:0, targets:0, dmg:(16 + evo * 4) * pw(p) });
if (f) yomiScanStep(g, f, p);
boom(g,cx(p),cy(p),"#4ff0c8",10,{star:true});
g.nums?.add(cx(p),p.y-48,"ESCANEO","#bff9ea",true);
},
// L · Síntesis: Yomi junta lo aprendido en un prisma y responde con un haz.
// Cada enemigo analizado recibe daño crítico, pierde la marca y cura a Yomi.
maw(g, p, evo) {
if (p.id === "yomi") {
  yomiLanternCast("maw", g, p, evo, { add, pw }, registerVigilia(g, p, 2));
  return;
}
add({ kind: "maw", life: 22, max: 22, evo, face: p.facing || 1, hit: new Set(),
  len: 300 + evo * 35, half: 20 + evo * 3, dmg: (30 + evo * 6) * pw(p), learned: 0 });
g.flash = Math.max(g.flash || 0, 6);
g.flashColor = "#4ff0c8";
g.shake = Math.min(18, (g.shake || 0) + 4);
},

// CUERNO · V65 · Luz precisa, embestida y círculos difuminados.
gleam(g,p,evo){
const face=p.facing||1,y=p.y+p.h*.34;
pushRuntime(g.projectiles,{
x:cx(p)+face*p.w*.5,y,vx:face*(18+evo*.75),vy:0,
w:30+evo*2,h:10,life:38,dmg:(19+evo*3)*pw(p),
color:"#ffeab5",shape:"auroraLance",owner:"player",trail:true,pierce:3
},MAX_RUNTIME_PROJECTILES);
p._thrust=5;p._thrustFace=face;
momentCast(g,p,0,evo);
boom(g,cx(p)+face*16,y,["#ffe6ac","#f3c9eb","#d6ceff","#b7e9f4","#fff1ad"][evo],5,{star:true});
},
gallop(g,p,evo){
S.gallop=19+evo*2;S.gallopFace=p.facing||1;momentCast(g,p,1,evo);
p.vy=Math.min(p.vy||0,-3.4);
armor(p,18);p._thrust=6;p._thrustFace=S.gallopFace;
startCuernoFantasyTrail(g,p,evo,FX,add,pw,cx);
g.shake=Math.min(12,(g.shake||0)+3);
boom(g,cx(p),cy(p),["#f5c9e8","#f2d9fa","#ccbffc","#afdef4","#fff0c1"][evo],6,{star:true});
},
rainbow(g,p,evo){
const radius=[170,260,400,610,Math.hypot(viewW(),viewH())*1.12][evo];
add({kind:"irisHalo",x:cx(p),y:cy(p),r:radius,life:58,max:58,
evo,color:"#fff6c8",hit:new Set(),dmg:(25+evo*6)*pw(p)});
add({kind:"cuernoPrismCrown",x:cx(p),y:cy(p),evo,
 life:CUERNO_FANTASY.crownFrames,max:CUERNO_FANTASY.crownFrames});
p._auroraHaloT=58;momentCast(g,p,2,evo);
boom(g,cx(p),cy(p),["#ffbbdf","#e8c2fa","#c9bbff","#aedff5","#fff4be"][evo],5,{star:true});
},

};

const DINO_FX = createDinoEffects({nearestEnemy,canHit,cx,cy,solidAt,circleHit,hitEnemy,boom,add,clamp,inView,groundBelow});
const DRAGON_U_FX = createDragonSupremeEffects({cx,cy,canHit,add,clamp});
// ── Frita U · KÉTCHUP BOMBA ──────────────────────────────────────────────
// Time-based on the fixed 60 Hz simulation clock (FIXED_DT_MS): windup and
// burst are expressed in ms and converted once, so they never depend on the
// render frame rate. The FX is pinned so other effects never evict it.
export const FRITA_U_WINDUP_MS = 400;
export const FRITA_U_BURST_MS = 1200;
const FRITA_U_WINDUP = Math.round(FRITA_U_WINDUP_MS / FIXED_DT_MS);
const FRITA_U_BURST = Math.round(FRITA_U_BURST_MS / FIXED_DT_MS);
const FRITA_U_RADIUS = 168;
const FRITA_U_MAX_STUCK = 8;
// Splat silhouette: fixed lobes, computed once (no per-frame allocation).
const FRITA_SPLAT_LOBES = Object.freeze([1,.62,.92,.55,1.08,.7,.86,.5,1.02,.66,.95,.58]);
const FRITA_SPLAT_DROPS = Object.freeze([[.15,1.25,9],[.95,1.32,7],[1.7,1.2,8],[2.5,1.38,6],[3.3,1.22,9],[4.1,1.3,7],[4.9,1.36,8],[5.7,1.24,6]]);
function startFritaKetchupU(g, p, evo, dmg) {
 for (let i = FX.length - 1; i >= 0; i--) if (FX[i].kind === "fritaKetchupU") FX.splice(i, 1);
 add({ kind: "fritaKetchupU", pin: true, age: 0, x: cx(p), y: cy(p), face: p.facing || 1,
  evo, dmg: dmg * 0.42, windup: FRITA_U_WINDUP, burst: FRITA_U_BURST,
  life: FRITA_U_WINDUP + FRITA_U_BURST, max: FRITA_U_WINDUP + FRITA_U_BURST,
  stuck: [], room: String(g.roomId || "hub") });
 g.nums?.add?.(cx(p), p.y - 44, "¡AGITANDO…!", "#ff6b5a", false);
}
function fritaSplatPath(ctx, x, y, r, rot) {
 const n = FRITA_SPLAT_LOBES.length;
 ctx.beginPath();
 for (let i = 0; i <= n; i++) {
  const a = rot + i / n * TAU, k = FRITA_SPLAT_LOBES[i % n];
  const am = rot + (i - .5) / n * TAU, km = (k + FRITA_SPLAT_LOBES[(i + n - 1) % n]) * .5 * 1.08;
  const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * k * .78;
  if (i === 0) ctx.moveTo(px, py);
  else ctx.quadraticCurveTo(x + Math.cos(am) * r * km, y + Math.sin(am) * r * km * .78, px, py);
 }
 ctx.closePath();
}


const UPD = {
fritaKetchupU(g, f, p) {
 if (p.dead || String(g.roomId || "hub") !== f.room) return false;
 f.life--;
 const age = f.max - f.life;
 if (age <= f.windup) { f.x = cx(p); f.y = cy(p); f.face = p.facing || f.face; }
 if (age === f.windup) {
  // SPLAT: one readable impact for every foe inside the puddle.
  for (const e of g.enemies || []) {
   if (!canHit(e)) continue;
   const dx = cx(e) - f.x, dy = cy(e) - f.y, d = Math.hypot(dx, dy);
   if (d > FRITA_U_RADIUS) continue;
   hitEnemy(g, e, f.dmg, { kx: Math.sign(dx || f.face) * 9, ky: -7, stun: 30, color: "#e23b3b", crit: true, hitstop: 3 });
   e.flash = Math.max(e.flash || 0, 10);
   if (f.stuck.length < FRITA_U_MAX_STUCK) { f.stuck.push(e); e._ketchupT = f.burst; }
  }
  boom(g, f.x, f.y, "#e23b3b", 16, { up: 2.2, speed: 4.4 });
  boom(g, f.x, f.y, "#fff3c0", 6, { up: 1.6 });
  g.shake = Math.min(20, (g.shake || 0) + 9);
  g.flashColor = "#e23b3b"; g.flash = Math.max(g.flash || 0, 8);
  g.nums?.add?.(f.x, f.y - 70, "¡KÉTCHUP BOMBA!", "#ff4b3a", true);
 } else if (age > f.windup) {
  const k = age - f.windup;
  for (const e of f.stuck) {
   if (!canHit(e)) continue;
   // Sticky ketchup: strong slow while the splat lasts.
   e.vx = (e.vx || 0) * 0.6;
   if (k % 24 === 0) hitEnemy(g, e, f.dmg * 0.22, { kx: 0, ky: -2, stun: 10, color: "#e23b3b", hitstop: 0 });
  }
 }
 if (f.life <= 0) { for (const e of f.stuck) e._ketchupT = 0; return false; }
 return true;
},
...DINO_FX.update,
...DRAGON_U_FX.update,
// The drawn circle is authoritative, not an invisible global U attack.
uCharge(g,f,p){
 if(g.player!==f.actor||p.dead||String(g.roomId||"hub")!==f.room)return false;
 if(--f.life>0)return true;
 if(f.mode==="yomi"){
  const foes=(g.enemies||[]).filter(canHit);
  resolveYomiJudgement(g,p,foes,f.dmg);
  // Red neuronal: runes link every foe (marked first) and pulse; allies heal.
  const now=Number(g.t)||0,nodes=foes.slice().sort((a,b)=>((Number(b._yomiMarkUntil)||0)>now)-((Number(a._yomiMarkUntil)||0)>now)||cx(a)-cx(b)).slice(0,10);
  for(const e of nodes)e._yomiMarkUntil=Math.max(Number(e._yomiMarkUntil)||0,now+YOMI_MARK_FRAMES);
  add({kind:"yomiNet",x:cx(p),y:cy(p)-30,nodes,actor:p,evo:f.evo||0,life:YOMI_NET_LIFE,max:YOMI_NET_LIFE,pulses:0});
  healPlayer(p,p.maxHealth*(YOMI_NET_HEAL+YOMI_NET_HEAL_PER_NODE*Math.min(YOMI_NET_HEAL_NODE_CAP,nodes.length)));
  for(const e of foes)add({kind:"uHitMark",mode:"yomi",e,x:cx(e),y:cy(e),evo:f.evo||0,life:60,max:60});
  for(const e of foes)michiYomiImpact(cx(e),cy(e),"¡RESPUESTA!","#4ff0c8",{life:84,big:2});
 }else{
  const sleepers=(f.targets||[]).filter(e=>e&&!e.dying&&!e.dead);
  resolveCuernoDream(g,p,sleepers);
  for(const e of sleepers)add({kind:"uHitMark",mode:"cuerno",e,x:cx(e),y:cy(e),life:72,max:72});

 }
 boom(g,f.x,f.y,f.color,g.reduceMotion?5:11,{up:1.5,star:true});
 g.shake=Math.min(26,(g.shake||0)+(f.mode==="yomi"?10:3));
 return false;
},
uHitMark(g,f){if(f.e&&!f.e.dead){f.x=cx(f.e);f.y=cy(f.e);}return --f.life>0;},
yomiNet(g,f,p){
 // Visual + light follow-up: each of the 3 pulses taps linked nodes for 12% dmg-free stun and heals Yomi a little.
 if(f.actor&&!f.actor.dead){f.x=cx(f.actor);f.y=cy(f.actor)-30;}
 const age=f.max-f.life,step=Math.floor(f.max/(YOMI_NET_PULSES+1));
 if(age>0&&age%step===0&&f.pulses<YOMI_NET_PULSES){f.pulses++;
  for(const e of f.nodes)if(canHit(e))e.stun=Math.max(e.stun||0,10);
  if(f.actor)healPlayer(f.actor,Math.max(1,f.actor.maxHealth*YOMI_NET_PULSE_HEAL));}
 return --f.life>0;
},
cuernoDreamCloud(g,f){if(f.actor&&!f.actor.dead){f.x=cx(f.actor);f.y=cy(f.actor);}return --f.life>0;},
cuernoSleepZ(g,f){f.list=f.list.filter(e=>e&&!e.dead&&!e.dying&&e.hp>0);return --f.life>0&&f.list.length>0;},
supremeLaunch(g,f,p){
 if(g.player!==f.actor||p.dead||String(g.roomId||"hub")!==f.room)return false;
 if(--f.life>0)return true;
 const targets=selectSupremeLaunchTargets((g.enemies||[]).filter(canHit),f.mode,f.x,f.y);
 let applied=0;
 for(const e of targets){
  const factor=f.mode==="dragon"?1.08:.86;
  const impact=f.mode==="dragon"
   ?{kx:Math.sign(cx(e)-f.x)*16,ky:-12,stun:44,color:f.color,crit:true}
   :{kx:Math.sign(cx(e)-f.x)*10,ky:-13,stun:52,color:f.color,crit:true};
  if(hitEnemy(g,e,f.dmg*factor,impact)){
   applied++;
   if(f.mode==="pizza")add({kind:"uHitMark",mode:"pizza",e,x:cx(e),y:cy(e),life:60,max:60});
   if(f.duet&&g._familyDuet===f.duet)f.duet.legacyTargets.add(e);
  }
 }
 if(f.mode==="pizza"&&applied)addScore(g,applied*8);
 boom(g,f.x,f.y,f.color,g.reduceMotion?5:11,{up:1.5,star:true});
 return false;
},
cuernoFantasyTrail(g,f,p){
 return updateCuernoFantasyTrail(g,f,p,S.gallop>0,canHit,cx,cy);
},
cuernoPrismCrown(g,f){return --f.life>0;},
cuernoPrismEcho(g,f){return --f.life>0;},
irisHalo(g,f){
f.life--;
const progress=1-f.life/f.max;
const wave=f.r*(1-Math.pow(1-progress,2));
for(const e of g.enemies||[]){
if(!canHit(e)||f.hit.has(e)||!inView(g,e))continue;
if(Math.hypot(cx(e)-f.x,cy(e)-f.y)>wave)continue;
f.hit.add(e);
hitEnemy(g,e,f.dmg,{kx:Math.sign(cx(e)-f.x)*5,ky:-4,stun:12,
color:"#fff3cf",parts:3,shake:1,hitstop:0});
// A K-enchanted enemy struck by L gets a clear, bounded resonance.
// Same damage, one echo per enemy and max five per L cast.
if(Number(e._cuernoFantasyUntil)>(Number(g.t)||0)
   &&(f.resonances||0)<CUERNO_V92.maxEchoesPerCast){
 f.resonances=(f.resonances||0)+1;
 add({kind:"cuernoPrismEcho",x:cx(e),y:cy(e),
  life:CUERNO_V92.echoFrames,max:CUERNO_V92.echoFrames});
 if(!e.boss)e.stun=Math.max(Number(e.stun)||0,25);
 g.nums?.add?.(cx(e),e.y-16,"✦ PRISMA","#fff0c7",false);
}
}
return f.life>0;
},
supremeField(g, f, p) {
f.life--;
f.pulse = (f.pulse || 0) + 1;
f.x = cx(p);
f.y = cy(p);
const mode = f.mode;
const pulseEvery = mode === "chispin" ? 12 : mode === "dragon" ? 18 : mode === "frita" ? 18 : 26;

if (mode === "stitcho") {
  for (const e of g.enemies) {
    if (!canHit(e) || e.boss) continue;
    const dx = f.x - cx(e), dy = f.y - cy(e), d = Math.hypot(dx, dy) || 1;
    if (d < 520) {
      e.vx = clamp((e.vx || 0) + (dx / d) * 0.7, -10, 10);
      e.vy = clamp((e.vy || 0) + (dy / d) * 0.35, -10, 10);
    }
  }
} else if (mode === "yomi") {
  for (const e of g.enemies) {
    if (!canHit(e) || e.boss) continue;
    const dx = f.x - cx(e), dy = f.y - cy(e), d = Math.hypot(dx, dy) || 1;
    if (d < 600) {
      e.vx = clamp((e.vx || 0) + (dx / d) * 0.42, -8, 8);
      e.vy = clamp((e.vy || 0) + (dy / d) * 0.2, -8, 8);
    }
  }
} else if (mode === "cuerno") {
  // Aurora is an attacking field; no sleep or movement suppression.

}

if (f.pulse % pulseEvery === 0) {
  if (mode === "kilo") {
    healPlayer(p, Math.max(2, p.maxHealth * 0.025));
    for (const e of g.enemies) if (canHit(e) && Math.hypot(cx(e)-f.x,cy(e)-f.y) < 260) {
      hitEnemy(g,e,f.dmg,{kx:Math.sign(cx(e)-f.x)*4,ky:-5,stun:18,color:f.color,hitstop:1});
    }
  } else if (mode === "stitcho") {
    for (const e of g.enemies) if (canHit(e) && Math.hypot(cx(e)-f.x,cy(e)-f.y) < 330) {
      hitEnemy(g,e,f.dmg*0.9,{kx:Math.sign(f.x-cx(e))*8,ky:-4,stun:34,color:f.color,hitstop:1});
    }
  } else if (mode === "chispin") {
    const targets = g.enemies.filter(canHit).sort((a,b)=>Math.hypot(cx(a)-f.x,cy(a)-f.y)-Math.hypot(cx(b)-f.x,cy(b)-f.y)).slice(0,3);
    for (const e of targets) hitEnemy(g,e,f.dmg*0.85,{ky:-4,stun:22,color:f.color,crit:f.pulse%36===0,hitstop:1});
  } else if (mode === "cat") {
    const targets = g.enemies.filter(canHit).slice(0,4);
    for (const e of targets) {
      hitEnemy(g,e,f.dmg*0.72,{kx:0,ky:-2,stun:36,color:f.color,hitstop:1});
      if (!e.boss) { e.vx *= 0.35; e.vy *= 0.35; }
    }
  } else if (mode === "dragon") {
    const target = nearestEnemy(g,f.x,f.y,900,null,0);
    const tx = target ? cx(target) : f.x + (p.facing||1) * 180;
    add({kind:"meteor",x:tx-(p.facing||1)*120,y:(g.cam.y||0)-50,vx:(p.facing||1)*2.8,vy:11.5,r:15,dmg:f.dmg*1.35,R:72,life:150,rot:0});
  } else if (mode === "frita") {
    const targets = selectFritaFieldTargets(g.enemies.filter(canHit),f.x,f.y);
    for (const e of targets) {
      hitEnemy(g,e,f.dmg*0.8,{kx:Math.sign(cx(e)-f.x)*3,ky:-8,stun:20,color:f.color,hitstop:1});
      e._friedT=Math.max(e._friedT||0,80);
    }
  } else if (mode === "pizza") {
    for (const e of g.enemies) if (canHit(e) && Math.hypot(cx(e)-f.x,cy(e)-f.y)<430) {
      hitEnemy(g,e,f.dmg*0.82,{kx:Math.sign(cx(e)-f.x)*9,ky:-10,stun:24,color:f.color,hitstop:1});
    }
    p.vy=Math.min(p.vy||0,-2.5);
  } else if (mode === "yomi") {
    for (const e of g.enemies) if (canHit(e) && Math.hypot(cx(e)-f.x,cy(e)-f.y)<390) {
      const hp=Number(e.hp||0), max=Number(e.max||e.maxHp||e.maxHealth||hp||1);
      const execute=hp>0&&hp<=max*0.22;
      hitEnemy(g,e,execute?hp+9999:f.dmg*0.9,{kx:0,ky:-3,stun:44,color:f.color,crit:execute,hitstop:1});
    }
  } else if (mode === "cuerno") {
    let hits=0;
    for(const e of g.enemies||[])if(canHit(e)&&Math.hypot(cx(e)-f.x,cy(e)-f.y)<320+(p.evo||0)*55){
      if(hitEnemy(g,e,f.dmg,{kx:Math.sign(cx(e)-f.x)*3,ky:-2,color:'#d7c3ff',parts:3,hitstop:0,shake:0}))hits++;
    }
    if(hits)healPlayer(p,Math.max(2,p.maxHealth*.013));

  }
  boom(g,f.x,f.y,f.color,mode==="dragon"?8:5,{star:true,up:1.2,speed:2.4});
}
return f.life>0;
},
assist(g, f, p) {
f.life--;
const age=f.max-f.life;
const target=nearestEnemy(g,f.x,f.y,900,null,0);
const baseX=cx(p)-(p.facing||1)*54;
const baseY=p.y-18;
if(target){
  const dx=cx(target)-f.x,dy=cy(target)-f.y,d=Math.hypot(dx,dy)||1;
  const rush=(age%24)>8&&(age%24)<17;
  const sp=rush?14:6.5;
  f.x+=((dx/d)*sp);
  f.y+=((dy/d)*sp);
  f.facing=Math.sign(dx)||f.facing||1;
} else {
  f.x+=(baseX-f.x)*0.12;
  f.y+=(baseY-f.y)*0.12;
}
if(--f.next<=0&&f.strikes<(f.heroId==="cuerno" && p.id==="yomi" ? 5 : 3)){
  f.next=24;
  const e=nearestEnemy(g,f.x,f.y,180,null,0);
  if(e){
    f.strikes++;
    hitEnemy(g,e,f.dmg,{kx:(f.facing||1)*8,ky:-6,stun:22,color:f.color,crit:f.strikes===3,hitstop:1});
    boom(g,cx(e),cy(e),f.color,7,{star:true,speed:3});
  }
}
if(g._assist) g._assist.t=Math.max(0,f.life);
return f.life>0;
},
hula(g, f, p) {
f.life--;
f.pulse = (Number(f.pulse) || 0) + 1;
const rad = f.r;

for (const pr of g.projectiles) {
  if (!pr || pr.life <= 0 || pr.owner === "player" || pr._hulaReflectUntil > (g.t || 0)) continue;
  const px = pr.x + (pr.w || 0) / 2;
  const py = pr.y + (pr.h || 0) / 2;
  const rr = rad + Math.max(pr.w || 0, pr.h || 0) / 2 + 8;
  if (Math.hypot(px - cx(p), py - cy(p)) > rr) continue;

  const speed = Math.hypot(pr.vx || 0, pr.vy || 0) || 7;
  if ((pr.vx || 0) === 0 && (pr.vy || 0) === 0) {
    pr.vx = (p.facing || 1) * speed;
    pr.vy = 0;
  } else {
    pr.vx = -(pr.vx || 0);
    pr.vy = -(pr.vy || 0);
  }
  pr.owner = "player";
  pr.reflected = true;
  // One deliberate opening deflection rewards timing, never passive aura ticks.
  if(p.id==='kilo'&&f.pulse<=12&&!f.precision){f.precision=true;p.cds.hula=Math.max(0,(p.cds.hula||0)-900);g.nums?.add?.(cx(p),p.y-55,'¡ACENTO PERFECTO!','#d1ffe2',true);}
  if(f.pulse<=12&&earnKiloPetal(g,f))g.nums?.add(cx(p),p.y-40,"¡DEFENSA A COMPÁS!","#fff1b0");
  pr._hulaReflectUntil = (g.t || 0) + 8;
  if (pr.hit && typeof pr.hit.clear === "function") pr.hit.clear();
  boom(g, px, py, "#ff5ad5", 5, { star: true, up: 0.4, speed: 2.5 });
}

if (f.pulse<=96 ? f.pulse % 24 === 0 : f.pulse % 48 === 0) {
  f.hit.clear();
  for (const e of g.enemies) {
    if (!canHit(e) || f.hit.has(e)) continue;
    if (Math.hypot(cx(e) - cx(p), cy(e) - cy(p)) > rad + Math.max(e.w, e.h) / 2) continue;
    const landed=hitEnemy(g, e, f.dmg, {
      kx: Math.sign(cx(e) - cx(p)) * 7 || p.facing,
      ky: -5,
      stun: 20,
      color: "#ff5ad5",
      shake: 0,
      hitstop: 0,
      xp: 1,
    });
    if(!landed)continue;
    f.hit.add(e);
    if (f.heal && p.health < p.maxHealth) {
      p.health = Math.min(p.maxHealth, p.health + f.heal);
      g.nums.add(cx(p), p.y - 18, "+" + f.heal, "#7de87a");
    }
  }
  boom(g, cx(p), cy(p), "#ff8adf", 5, { star: true, up: 1 });
}
if(f.pulse<=12)armor(p, 2);
return f.life > 0;
},
note(g, f) {
  f.life--;
  if(!f.directed)f.vy += 0.38;
  if (f.home) {
    const e = nearestEnemy(g, f.x, f.y, 260, f.hit);
    if (e) {
      const dx = cx(e) - f.x, dy = cy(e) - f.y, d = Math.hypot(dx, dy) || 1;
      f.vx += (dx / d) * 0.45;
      f.vy += (dy / d) * 0.3;
      const sp = Math.hypot(f.vx, f.vy), maxSp = 11;
      if (sp > maxSp) { f.vx *= maxSp / sp; f.vy *= maxSp / sp; }
    }
  }
  f.rot = Math.sin(f.age * 0.25) * 0.35;
  const y0 = f.y + f.r;
  f.x += f.vx; f.y += f.vy;
  if (f.vy > 0) {
    const top = crossTop(g, f.x, y0, f.y + f.r);
    if (top !== null) {
      f.y = top - f.r;
      f.bounces++;
      f.hit.clear();
      boom(g, f.x, top, f.color, 6, { up: 0.8, speed: 2 });
      add({ kind: "ripple", x: f.x, y: top, life: 14, color: f.color });
      if (f.bounces > f.maxB) { boom(g, f.x, f.y, f.color, 10, { star: true }); return false; }
      f.vy = -7.4;
    }
  }
  for (const e of g.enemies) {
    if (!f.hit.has(e) && canHit(e) && circleHit(f.x, f.y, f.r, e)) {
      f.hit.add(e);
      if (hitEnemy(g, e, f.dmg, { kx: Math.sign(f.vx) * 6, ky: -3, stun: 16, color: f.color, hitstop: 1, shake: 2 })) {earnKiloPetal(g, f.rhythmAttack);recordKiloHit(g,"J",f.rhythmAttack);}
    }
  }
 return f.life > 0;
 },

ohana(g, f, p) {
f.life--;
f.impacts=(f.impacts||[]).filter(v=>--v.life>0);
p._kiloOhanaT=f.life;
f.x = cx(p); f.y = cy(p);
f.r = Math.min(f.max, f.r + f.max / 30);
for (const e of g.enemies) {
  if (f.hit.has(e) || !canHit(e)) continue;
  if (Math.hypot(cx(e) - f.x, cy(e) - f.y) < f.r) {
    const landed=hitEnemy(g, e, f.dmg, { kx: Math.sign(cx(e) - f.x) * 6, ky: -5, stun: 30, color: "#ffd36a", crit: true });
    if(!landed)continue;
    f.hit.add(e);
    f.impacts||=[];if(f.impacts.length<16)f.impacts.push({x:cx(e),y:cy(e),life:12});
    boom(g, cx(e), cy(e), "#fff1b0", 8, { star: true, up: 2 });
    if (f.healBudget>0 && p.health < p.maxHealth) {
      const heal=Math.min(f.lifesteal,f.healBudget,p.maxHealth-p.health);f.healBudget-=heal;
      healPlayer(p,heal);
      g.nums.add(cx(p), p.y - 18, "+" + heal, "#7de87a");
    }
  }
}
return f.life > 0;
},
burst(g, f, p) {
if (f.next-- > 0) return true;
const h = hand(p);
const k = f.i - (f.n - 1) / 2;
pushRuntime(g.projectiles, {
  x: h.x - 9, y: h.y - 5 + k * 3, vx: 14 * p.facing, vy: k * 0.35,
  w: f.stitch ? 34 : 20, h: f.stitch ? 18 : 10, life: 42, dmg: STITCH_TUNING.plasmaDmg(f.stitch), color: f.stitch ? "#ff8ce8" : f.i % 2 ? "#9ef0ff" : "#5ad1ff", shape: "bolt", owner: "player", trail: true, stitchSlot: 0, // ohana-843
}, MAX_RUNTIME_PROJECTILES);
g.fx.emit(h.x, h.y, { color: "#9ef0ff", count: 4, size: 2.5, angle: p.facing > 0 ? 0 : Math.PI, spread: 0.8, speed: 3, star: true });
p.vx -= p.facing * 0.8;
f.i++;
f.next = f.gap;
return f.i < f.n;
},
chain(g, f) { return --f.life > 0; },
trail(g, f) {
f.life--;
const minx = Math.min(f.x1, f.x2) - 10, maxx = Math.max(f.x1, f.x2) + 10;
for (const e of g.enemies) {
  if (f.hit.has(e) || !canHit(e)) continue;
  const ex = cx(e);
  if (ex + e.w / 2 < minx || ex - e.w / 2 > maxx) continue;
  const u = clamp((ex - f.x1) / ((f.x2 - f.x1) || 1), 0, 1);
  const ly = f.y1 + (f.y2 - f.y1) * u;
  if (Math.abs(cy(e) - ly) < 30 + e.h / 2) {
    f.hit.add(e);
    if(hitEnemy(g, e, f.dmg, { ky: -4, stun: 40, color: "#ffe14a" }))
      writeChispaMark(e,applyChispaMark(readChispaMark(e,Number(g.t)||0),"blink-cross",Number(g.t)||0),Number(g.t)||0);
  }
}
if (f.age % 3 === 0) {
  const u = deterministicUnit(f.age * 3.17 + f.x1 * 0.17 + f.y1 * 0.31 + f.x2 * 0.53 + f.y2 * 0.79);
  g.fx.emit(f.x1 + (f.x2 - f.x1) * u, f.y1 + (f.y2 - f.y1) * u, { color: "#ffe14a", count: 2, size: 2, speed: 2, life: 10, star: true });
}
return f.life > 0;
},
storm(g, f, p) {
f.life--;
const e = chispaStormTarget(g.enemies,f.x,f.y+140,Number(g.t)||0);
const tx = e ? cx(e) : cx(p) + p.facing * 120;
const ty = Math.max((g.cam.y || 0) + 50, (e ? e.y : p.y) - 150);
f.vx = f.vx * 0.9 + clamp(tx - f.x, -60, 60) * 0.012;
f.x += f.vx;
f.y += (ty - f.y) * 0.05;
for (const b of f.bolts) b.life--;
f.bolts = f.bolts.filter((b) => b.life > 0);
f.next--;
if(f.next===7&&f.life>15){
 const list=(g.enemies||[]).filter(en=>canHit(en)&&Math.hypot(cx(en)-f.x,cy(en)-f.y)<800).sort((a,b)=>Math.abs(cx(a)-f.x)-Math.abs(cx(b)-f.x));
 f.forecasts=Array.from({length:f.count||1},(_,i)=>{
  const target=list[i],bx=target?cx(target):f.x+(i-((f.count||1)-1)/2)*76;
  const ground=groundBelow(g,bx,f.y+20),y1=target?Math.min(f.y+16,target.y-90):f.y+16;
  return {x:bx,y1,y2:Math.max(ground??f.y+400,target?target.y+target.h+12:y1+120)};
 });
 f.forecast=f.forecasts[0];
}
if (f.next <= 0 && f.life > 8) {
 f.next=f.interval||20;
 const forecasts=f.forecasts||[f.forecast||{x:f.x,y1:f.y+16,y2:f.y+400}],hit=new Set();
 for(const b of forecasts){
  for(const en of g.enemies||[]){
   if(!canHit(en)||hit.has(en)||Math.abs(cx(en)-b.x)>28+en.w/2||en.y+en.h<b.y1||en.y>b.y2)continue;
   hit.add(en);
   const tNow=Number(g.t)||0,mark=readChispaMark(en,tNow);
   const keep=!!f.keepFirstMark&&!f._markKept&&markStacksAt(mark,tNow)>0;
   const hitMark=consumeChispaMark(mark,tNow,{keep});
   if(keep)f._markKept=true;
   hitEnemy(g,en,f.dmg*hitMark.multiplier,{ky:-3,color:'#fff18b',hitstop:0});
   writeChispaMark(en,hitMark.mark,tNow);
  }
  f.bolts.push({...b,life:10});
  g.fx?.emit?.(b.x,b.y2,{color:'#fff6a0',count:5,size:3,up:1.6,speed:3,star:true});
 }
 delete f.forecast;delete f.forecasts;
 g.shake=Math.min(10,(g.shake||0)+(hit.size?3:1));
}
return f.life > 0;
},
yarn(g, f, p) {
f.life--;
f.rot += f.vx * 0.05 + 0.1;
f.x+=f.vx;f.y+=f.vy;
const set=f.hitA;
for (const e of g.enemies) {
  if (set.has(e) || !canHit(e) || !circleHit(f.x, f.y, f.r + 2, e)) continue;
  set.add(e);
  hitEnemy(g, e, f.dmg, { kx: Math.sign(f.vx || 1) * 7, ky: -3, stun: 18, color: "#ff8ad4" });
  michiYomiImpact(cx(e), cy(e), "¡ZARPA LUNAR!", "#ff8ad4");
  if (f.pierce) { f.pierce = false; continue; }
}
return f.life > 0;
},
purr(g, f, p) {
f.life--;
const u = 1 - f.life / (f.max || 72);
const rad = Math.min(f.R, 36 + u * f.R);
// Ocean-only defensive wave: cap interception per cast; never mutate online shots.
if(f.marine&&p.id==='nacar'&&g.roomDef?.nacarChapter&&!g.onlineAdventure&&!g.onlineVersus){
 const limit=3+Math.floor((f.evo||0)/2);
 f.foamBlocked||=0;
 for(const shot of g.projectiles||[]){
  if(f.foamBlocked>=limit)break;
  if(shot.owner!=='enemy'||!(shot.life>0)||shot.intercepted)continue;
  const x=shot.x+shot.w/2,y=shot.y+shot.h/2;
  if(!Number.isFinite(x+y)||Math.hypot(x-cx(p),y-cy(p))>rad)continue;
  shot.life=0;shot.intercepted=true;f.foamBlocked++;
  g.fx?.emit?.(x,y,{color:'#b8f6e0',count:4,size:2,up:.4,life:14});
 }
}
for (const e of g.enemies) {
  if (f.hit.has(e) || !canHit(e)) continue;
  if (Math.hypot(cx(e) - cx(p), cy(e) - cy(p)) > rad) continue;
  f.hit.add(e);
  // Guardians allow one short drowse per actual opening. A resisted purr
  // must never paint ZZZ while their attack controller keeps running.
  if(e.gauntletBoss){
    if(!(e.damageTakenScale>0&&e.damageWindowRemaining>0)){
      michiYomiImpact(cx(e),cy(e),"RESISTE","#e4c6b1");continue;
    }
    const landed=hitEnemy(g,e,f.dmg,{stun:0,color:"#ffb6e4",shake:0,xp:1,parts:6});
    if(!landed||e.hp<=0)continue;
    if(!(e.damageWindowRemaining>0)||e._guardianDrowseOpening===e._guardianOpening){
      michiYomiImpact(cx(e),cy(e),"RESISTE","#e4c6b1");continue;
    }
    e._guardianDrowseOpening=e._guardianOpening;e._guardianDrowse=18;
    e._sleepUntil=(g.t||0)+18;f.slept.push(e);
    michiYomiImpact(cx(e),cy(e),"RONRONEO · APERTURA","#ffb6e4");
    if(!f._zzz){f._zzz=true;add({kind:"zzz",list:f.slept,life:18});}
    continue;
  }
  const st = e.boss ? 40 + f.evo * 8 : f.stun;
  hitEnemy(g, e, f.dmg, { stun: st, color: "#ffb6e4", shake: 0, xp: 1, parts: 6 });
  michiYomiImpact(cx(e), cy(e), "¡RONRONEO!", "#ffb6e4");
  if (!e.boss) { e.vx = 0; e.telegraph = false; }
  e._sleepUntil = (g.t || 0) + st;
  f.slept.push(e);
  if (!f._zzz) {
    f._zzz = true;
    add({ kind: "zzz", list: f.slept, life: f.stun });
  }
}
return f.life > 0;
},
zzz(g, f) {
f.life--;
f.list = f.list.filter((e) => alive(e) && (e._sleepUntil || 0) > g.t);
return f.life > 0 && f.list.length > 0;
},
wisp(g, f, p) {
f.life--;
f.trail.push({ x: f.x, y: f.y });
const trailMax = f.tail ? 22 : 8;
if (f.trail.length > trailMax) f.trail.shift();
if (f.delay > 0) {
  f.delay--;
  if (f.tail && Number.isFinite(f.ax)) {
    // V462: the shot rides its tentacle tip until that tentacle whips it out.
    f.x = cx(p) + f.ax; f.y = p.y + p.h + f.ay; f.trail.length = 0;
    return f.life > 0;
  }
  f.vx *= f.tail ? 0.985 : 0.95;
  f.vy *= f.tail ? 0.985 : 0.95;
} else {
  if (!alive(f.target)) f.target = nearestEnemy(g, f.x, f.y, 1100, null, 0);
  let tx, ty;
  if (f.target) { tx = cx(f.target); ty = cy(f.target); }
  else {
    const a = f.age * 0.11 + f.idx * 0.7;
    tx = cx(p) + Math.cos(a) * (f.tail ? 140 : 60);
    ty = cy(p) - 20 + Math.sin(a * 1.3) * (f.tail ? 70 : 30);
  }
  const dx = tx - f.x, dy = ty - f.y, d = Math.hypot(dx, dy) || 1;
  const sp = f.target ? (f.tail ? 14.5 : 9.5) : (f.tail ? 7 : 4);
  const steer = f.tail ? 0.075 : 0.14;
  f.vx += ((dx / d) * sp - f.vx) * steer;
  f.vy += ((dy / d) * sp - f.vy) * steer;
}
if (f.tail) {
  const ang = Math.atan2(f.vy, f.vx);
  const wob = Math.sin(f.age * 0.55 + f.idx * 1.3) * (f.delay > 0 ? 1.6 : 5.2);
  f.vx += Math.cos(ang + Math.PI / 2) * wob * 0.22;
  f.vy += Math.sin(ang + Math.PI / 2) * wob * 0.22;
}
f.x += f.vx; f.y += f.vy;
if (f.delay <= 0) {
  for (const e of g.enemies) {
    if (canHit(e) && circleHit(f.x, f.y, 10, e)) {
      hitEnemy(g, e, f.dmg, { kx: Math.sign(f.vx) * 5, ky: -3, stun: 18, color: f.color });
      if (f.tail) michiYomiImpact(f.x, f.y, "¡COLA!", f.color);
      boom(g, f.x, f.y, f.color, 8, { star: true });
      return false;
    }
  }
}
if (f.life <= 0) boom(g, f.x, f.y, f.color, 4);
return f.life > 0;
},
breath(g, f, p) {
f.life--;
const o = hand(p);
f.x = o.x; f.y = o.y - p.h * 0.05; f.f = p.facing;
if (f.age % 5 === 1) {
  for (const e of g.enemies) {
    if (!canHit(e)) continue;
    const dx = (cx(e) - f.x) * f.f, dy = cy(e) - f.y;
    if (dx > -e.w / 2 && dx < f.len + e.w / 2 && Math.abs(dy) < 16 + dx * 0.42 + e.h / 2) {
      hitEnemy(g, e, f.dmg, { kx: f.f * 3, stun: 12, color: "#ff8a3a", xp: f.age < 6 ? 2 : 0, shake: 1, parts: 5 });
    }
  }
}
if (f.age % 2 === 0) {
  const n0 = deterministicUnit(f.age * 2.13 + f.len * 0.017);
  const n1 = deterministicUnit(f.age * 3.71 + f.x * 0.011);
  const n2 = deterministicUnit(f.age * 5.23 + f.y * 0.013);
  g.fx.emit(f.x + f.f * f.len * (0.6 + n0 * 0.4), f.y + (n1 - 0.5) * 30, { color: n2 < 0.5 ? "#ffb347" : "#666", count: 1, size: 3, up: 1, speed: 1, life: 16 });
}
return f.life > 0;
},
gust(g, f) { return --f.life > 0; },
shower(g, f, p) {
if (f.next-- > 0) return true;
f.next = 7;
const cands = g.enemies.filter((e) => canHit(e) && inView(g, e));
let tx;
if (cands.length) { const e = cands[f.i % cands.length]; tx = cx(e) + (gameRand(g) - 0.5) * 30; }
else tx = cx(p) + f.f * (80 + gameRand(g) * 420);
const dir = f.f;
add({ kind: "meteor", x: tx - dir * 150, y: (g.cam.y || 0) - 60, vx: dir * 3.2, vy: 10.5, r: 11 + gameRand(g) * 5, dmg: f.dmg, R: f.r, life: 160, rot: gameRand(g) * 6 });
f.i++;
return f.i < f.n;
},
meteor(g, f) {
f.life--;
f.rot += 0.12;
const y0 = f.y;
f.x += f.vx; f.y += f.vy;
if(!f.forecastRead||f.age%6===0){f.landing=meteorLanding(g.platforms,f);f.forecastRead=f.age||1;}
let hitNow = false;
const top = crossTop(g, f.x, y0 + f.r * 0.5, f.y + f.r * 0.5);
if (top !== null) { f.y = top - f.r * 0.5; hitNow = true; }
if (!hitNow) for (const e of g.enemies) if (canHit(e) && circleHit(f.x, f.y, f.r, e)) { hitNow = true; break; }
if (f.age % 3 === 0) { const n = deterministicUnit(f.age * 4.17 + f.x * 0.009 + f.y * 0.007);
 g.fx?.emit?.(f.x,f.y,{color:f.dino?(n<.5?"#a4f6a1":"#ffd881"):(n<.5?"#ff6a2a":"#ffd36a"),count:f.dino?1:2,size:3,speed:.8,life:14,gravity:-.02}); }
if (hitNow) {
  for (const e of g.enemies) {
    if (canHit(e) && Math.hypot(cx(e) - f.x, cy(e) - f.y) < f.R + Math.max(e.w, e.h) / 2) {
      hitEnemy(g,e,f.dmg,{kx:Math.sign(cx(e)-f.x)*8,ky:-6,stun:24,color:f.dino?"#b9f890":"#ff6a2a",shake:f.dino?2:3});
    }
  }
  add({kind:"blast",x:f.x,y:f.y,R:f.R,life:16,color:f.dino?"#9fea9b":"#ff6a2a"});
 boom(g,f.x,f.y,f.dino?"#9fea9b":"#ff6a2a",f.dino?7:10,{up:2,speed:3.3});
 boom(g,f.x,f.y,f.dino?"#ffe5a3":"#ffe36a",f.dino?5:8,{star:true,up:2.4});
 g.shake=Math.min(20,(g.shake||0)+(f.dino?3:6));
 return false;
}
return f.life > 0 && f.y < (g.worldH || 900) + 60;
},
blast(g, f) { return --f.life > 0; },
jaws(g, f) { return --f.life > 0; },
quake(g, f) {
f.life--;
for (const fr of f.fronts) {
  if (!fr.on) continue;
  fr.x += fr.dir * f.speed;
  if (Math.abs(fr.x - f.ox) > f.maxD || fr.x < 0 || fr.x > (g.worldW || 1600)) { fr.on = false; continue; }
  const top = groundNear(g, fr.x, fr.y, 70);
  if (top === null) { fr.on = false; boom(g, fr.x, fr.y, "#c8a060", 6); continue; }
  fr.y = top;
  const n0 = deterministicUnit(fr.x * 0.041 + f.age * 1.73); const n1 = deterministicUnit(fr.x * 0.083 + f.age * 2.91); f.spikes.push({ x: fr.x, y: top, life: 26, h: 16 + n0 * 16, lean: (n1 - 0.5) * 0.4 });
  if (f.age % 2 === 0) g.fx.emit(fr.x, top, { color: "#b89060", count: 2, size: 3, up: 1.6, speed: 1.6, life: 18 });
  for (const e of g.enemies) {
    if (f.hit.has(e) || !canHit(e) || isAir(e) || !onGround(g, e)) continue;
    if (Math.abs(cx(e) - fr.x) < 26 + e.w / 2 && Math.abs(e.y + e.h - top) < 18) {
      f.hit.add(e);
      hitEnemy(g, e, f.dmg, { kx: fr.dir * 3, ky: -11, stun: 45, color: "#e8c080", shake: 5 });
    }
  }
}
for (const s of f.spikes) s.life--;
f.spikes = f.spikes.filter((s) => s.life > 0);
if (f.fronts.some((fr) => fr.on)) g.shake = Math.max(g.shake || 0, 4);
return f.life > 0 && (f.spikes.length > 0 || f.fronts.some((fr) => fr.on));
},
muzzle(g, f) { return --f.life > 0; },
blob(g, f) {
f.life--;
const y0 = f.y + f.r;
f.vy += 0.42;
f.x += f.vx; f.y += f.vy;
let top = f.vy > 0 ? crossTop(g, f.x, y0, f.y + f.r) : null;
if (top === null) {
  for (const e of g.enemies) {
    if (canHit(e) && circleHit(f.x, f.y, f.r, e)) {
      hitEnemy(g, e, f.dmg * 2, { kx: Math.sign(f.vx) * 3, stun: 20, color: "#e23b3b" });
      top = groundBelow(g, f.x, e.y + e.h - 4);
      if (top === null) { boom(g, f.x, f.y, "#e23b3b", 10); return false; }
      break;
    }
  }
}
if (top !== null) {
  add({ kind: "puddle", x: f.x, y: top, w: f.w, life: f.plife, max: f.plife, dmg: f.dmg, grow: 0, slow: f.slow });
  boom(g, f.x, top, "#e23b3b", 10, { up: 1.6 });
  return false;
}
if (f.age % 2 === 0) g.fx.emit(f.x, f.y, { color: "#b81f1f", count: 1, size: 2.2, speed: 0.3, life: 10 });
return f.life > 0 && f.y < (g.worldH || 900) + 40;
},
puddle(g, f) {
f.life--;
f.grow = Math.min(1, f.grow + 0.12);
const half = (f.w / 2) * f.grow;
for (const e of g.enemies) {
  if (!canHit(e)) continue;
  if (cx(e) + e.w / 2 < f.x - half || cx(e) - e.w / 2 > f.x + half) continue;
  if (Math.abs(e.y + e.h - f.y) > 16) continue;
  if (!e.boss) { e.stun = Math.max(e.stun || 0, 7); e.vx *= f.slow ?? 0.6; }
  if ((e._puddleT || 0) <= g.t) {
    e._puddleT = g.t + 20;
    hitEnemy(g, e, f.dmg, { stun: 8, color: "#ff6a6a", xp: 0, shake: 0, parts: 3 });
  }
  if (f.age % 6 === 0) g.fx.emit(cx(e), f.y, { color: "#e23b3b", count: 1, size: 2.4, up: 1, speed: 0.6, life: 14 });
}
return f.life > 0;
},
geyser(g, f) {
if (f.delay > 0) { f.delay--; return true; }
if (f.warn > 0) {
  f.warn--;
  if (f.warn % 3 === 0) { const n = deterministicUnit(f.x * 0.057 + f.warn * 2.31); g.fx.emit(f.x + (n - 0.5) * 24, f.y, { color: "#c89020", count: 2, size: 2.4, up: 0.8, speed: 0.6, life: 12 }); }
  if (f.warn === 0) { g.shake = Math.min(16, (g.shake || 0) + 3); boom(g, f.x, f.y, "#ffd36a", 10, { up: 3, speed: 3 }); }
  return true;
}
f.up--;
const k = f.up / 24;
f.h = f.H * Math.sin(Math.min(1, (1 - k) * 3) * Math.PI / 2) * (k > 0.25 ? 1 : k / 0.25);
const box = { x: f.x - 18, y: f.y - f.h, w: 36, h: f.h };
for (const e of g.enemies) {
  if (f.hit.has(e) || !canHit(e) || !aabb(box, e)) continue;
  f.hit.add(e);
  hitEnemy(g, e, f.dmg, { kx: (gameRand(g) - 0.5) * 4, ky: -10, stun: 30, color: "#ffd36a" });
}
if (f.up % 2 === 0) { const n = deterministicUnit(f.x * 0.031 + f.up * 2.17); g.fx.emit(f.x, f.y - f.h, { color: n < 0.5 ? "#ffd36a" : "#fff0b0", count: 2, size: 3, up: 2, speed: 2, life: 18, gravity: 0.2 }); }
return f.up > 0;
},
disc(g, f) {
f.life--;
f.rot += f.vx * 0.06;
f.vy += 0.2;
const W = g.worldW || 1600;
f.x += f.vx;
if (solidAt(g, f.x + Math.sign(f.vx) * f.r, f.y) || f.x < f.r || f.x > W - f.r) {
  f.x -= f.vx; f.vx = -f.vx; f.bounces++;
  boom(g, f.x, f.y, "#ffcf6a", 5);
}
const y0 = f.y + f.r;
f.y += f.vy;
if (f.vy > 0) {
  const top = crossTop(g, f.x, y0, f.y + f.r);
  if (top !== null) { f.y = top - f.r; f.vy = -Math.max(5.2, Math.abs(f.vy) * 0.85); f.bounces++; boom(g, f.x, top, "#ffcf6a", 4, { up: 0.6 }); }
} else if (solidAt(g, f.x, f.y - f.r) || f.y < f.r + (g.cam.y || 0) - 200) {
  f.vy = Math.abs(f.vy); f.bounces++;
}
for (const e of g.enemies) {
  if (!canHit(e) || (e._discT || 0) > g.t || !circleHit(f.x, f.y, f.r, e)) continue;
  e._discT = g.t + 18;
  hitEnemy(g, e, f.dmg, { kx: Math.sign(f.vx) * 6, ky: -3, stun: 18, color: "#e0402a" });
  if(f._ovenId!=null&&g.player?.id==="pizza"){ // ohana-841 topes anti-farmeo por disco
    if(!f._ovenHit){ f._ovenHit=true; registerTemp(g,g.player,{type:"jHit",id:"disc:"+f._ovenId+":hit"}); }
    else if(f.bounces>=1&&(f._ovenBounceGain||0)<12){ f._ovenBounceGain+=4;
      registerTemp(g,g.player,{type:"jBounceHit",id:"disc:"+f._ovenId+":b"+f.bounces+":"+(e.id??cx(e))}); }
    if(f._tempZone==="hot"||f._tempZone==="burn")
      e._cheeseSlowUntil=Math.max(e._cheeseSlowUntil||0,(Number(g.t)||0)+(e.boss?45:90));
  }
}
if (f.bounces > f.maxB) { boom(g, f.x, f.y, "#e0402a", 10, { star: true }); return false; }
return f.life > 0 && f.y < (g.worldH || 900) + 40;
},
cheese(g, f) {
f.life--;
if (f.e) { if (alive(f.e)) { f.ax = cx(f.e); f.ay = cy(f.e); } }
if (!f.miss && !S.pull && f.life > 6) f.life = 6;
return f.life > 0;
},
heat(g, f, p) {
f.life--;
f.x = cx(p); f.y = cy(p);
f.r = f.R * Math.min(1, f.age / 18);
for (const e of g.enemies) {
  if (f.hit.has(e) || !canHit(e)) continue;
  if (Math.hypot(cx(e) - f.x, cy(e) - f.y) < f.r + Math.max(e.w, e.h) / 2) {
    f.hit.add(e);
    hitEnemy(g, e, f.dmg, { kx: Math.sign(cx(e) - f.x) * 9, ky: -5, stun: 24, color: "#ff8a2a" });
  }
}
return f.life > 0;
},
slices(g, f, p) {
if (f.next-- > 0) return true;
f.next = 5;
const x = f.x + (gameRand(g) * 2 - 1) * 320;
add({ kind: "slice", x, y: (g.cam.y || 0) - 30 - gameRand(g) * 60, vx: (gameRand(g) - 0.5) * 1.5, vy: 4 + gameRand(g) * 2, rot: gameRand(g) * 6, spin: (gameRand(g) - 0.5) * 0.3, dmg: f.dmg, life: 200, _tempZone: f._tempZone });
f.i++;
return f.i < f.n;
},
slice(g, f) {
f.life--;
f.rot += f.spin;
const y0 = f.y + 8;
f.vy = Math.min(12, f.vy + 0.25);
f.x += f.vx; f.y += f.vy;
let done = false;
for (const e of g.enemies) {
  if (canHit(e) && circleHit(f.x, f.y, 14, e)) {
    hitEnemy(g, e, f.dmg, { ky: -4, stun: (f._tempZone==="hot"||f._tempZone==="burn")?(e.boss?24:48):18, color: "#ffcf4a" }); // ohana-841: al rojo pega 0,8 s (jefe ralentí)
    done = true; break;
  }
}
if (!done && crossTop(g, f.x, y0, f.y + 8) !== null) {
  for (const e of g.enemies) if (canHit(e) && Math.hypot(cx(e) - f.x, cy(e) - f.y) < 40) hitEnemy(g, e, f.dmg * 0.5, { ky: -3, stun: 10, color: "#ffcf4a", xp: 1 });
  done = true;
}
if (done) { boom(g, f.x, f.y, "#ffcf4a", 8, { up: 1.6 }); boom(g, f.x, f.y, "#e0402a", 4); return false; }
return f.life > 0 && f.y < (g.worldH || 900) + 40;
},
ofuda(g, f) {
// J · Ping curioso: vuela recto; tras analizar a un enemigo busca al siguiente.
f.life--;
if (f.target && !canHit(f.target)) f.target = nearestEnemy(g, f.x, f.y, YOMI_PING_RANGE, f.hit) || null;
if (f.target) {
  const dx = cx(f.target) - f.x, dy = cy(f.target) - f.y, d = Math.hypot(dx, dy) || 1;
  f.vx = dx / d * 13; f.vy = dy / d * 13;
}
f.trail.push(f.x, f.y); if (f.trail.length > 12) f.trail.splice(0, 2);
f.x += f.vx; f.y += f.vy;
for (const e of g.enemies) {
  if (!canHit(e) || f.hit.has(e) || !circleHit(f.x, f.y, 13, e)) continue;
  f.hit.add(e);
  hitEnemy(g, e, f.dmg, { kx: (Math.sign(f.vx) || 1) * 2, ky: -1.5, stun: 12, lantern: !!f.lantern, color: f.lantern ? "#ffcb91" : "#4ff0c8" });
  e._yomiMarkUntil = Math.max(Number(e._yomiMarkUntil) || 0, (Number(g.t) || 0) + YOMI_MARK_FRAMES);
  michiYomiImpact(cx(e), cy(e) - 6, f.lantern ? "OFUDA" : "¿?", f.lantern ? "#ffcb91" : "#4ff0c8");
  if (f.hops > 0) {
    f.target = nearestEnemy(g, cx(e), cy(e), YOMI_PING_RANGE, f.hit);
    if (f.target) { f.hops--; f.life = Math.max(f.life, 36); boom(g, f.x, f.y, f.lantern ? "#ffd279" : "#ff7f6e", 4); break; }
  }
  boom(g, f.x, f.y, f.lantern ? "#ffcb91" : "#4ff0c8", 8, { star: true });
  return false;
}
if (!f.target) {
  const outside = f.x < 0 || f.x > (g.worldW || 1600) || f.y > (g.worldH || 900) || f.y < -200;
  if (solidAt(g, f.x, f.y) || outside) { boom(g, f.x, f.y, f.lantern ? "#ffcb91" : "#4ff0c8", 4); return false; }
}
return f.life > 0;
},
sleeve(g, f, p) {
f.life--;
yomiScanStep(g, f, p);
return f.life > 0;
},
maw(g, f, p) {
f.life--;
if (!p) return false;
// Ten frames of visible charge (prism + exact beam outline), then the beam.
const strikeFrame = Math.ceil(f.max * .55);
if (f.life === strikeFrame) {
  f.x0 = cx(p); f.y0 = p.y + p.h * .42;
  for (const e of g.enemies) {
    if (!canHit(e) || f.hit.has(e)) continue;
    const dx = (cx(e) - f.x0) * f.face, dy = cy(e) - f.y0;
    if (dx < -16 || dx > f.len || Math.abs(dy) > f.half + e.h * .5) continue;
    f.hit.add(e);
    const marked=(Number(e._yomiMarkUntil)||0)>(Number(g.t)||0);
    // ohana-835 · L potenciada contra Iluminado: techo total ×2,4 sobre base
    // (f.dmg ya lleva ×1,7 de Vigilia; no ×2,89), refresca la marca y no cura.
    // L normal intacta: ×1,7, consume y cura 2+evo. lantern:false = sin +15 %.
    const empLantern=!!(f.lantern&&f.empowered);
    const factor=marked?(empLantern?2.4/1.7:1.7):1;
    const landed=hitEnemy(g, e, f.dmg * factor, { kx: f.face * 7, ky: -2, stun: marked ? 36 : 18, lantern: false, color: f.lantern ? "#ffb35c" : "#4ff0c8", crit:marked });
    if (marked && landed && empLantern) e._yomiMarkUntil = (Number(g.t)||0) + YOMI_MARK_FRAMES;
    else if (marked && landed) { e._yomiMarkUntil = 0; f.learned++; }
  }
  if (f.learned) {
    healPlayer(p, (2 + f.evo) * f.learned);
    g.nums?.add(cx(p), p.y - 40, "APRENDIDO +" + f.learned, f.lantern ? "#ffe6b5" : "#bff9ea", true);
  }
  boom(g, f.x0 + f.face * 30, f.y0, f.lantern ? "#ffb35c" : "#4ff0c8", 10, { star: true });
}
return f.life > 0;
},
tideguard(g, f, p) {
f.life--;
if (p) { f.x = cx(p); f.y = cy(p); }
const u = 1 - f.life / (f.max || 54);
const rad = Math.min(f.R, 28 + u * f.R);
// Ocean-only defensive wave: cap interception per cast; never mutate online shots.
if(p?.id==='nacar'&&g.roomDef?.nacarChapter&&!g.onlineAdventure&&!g.onlineVersus){
 const limit=3+Math.floor((f.evo||0)/2);
 f.foamBlocked||=0;
 for(const shot of g.projectiles||[]){
  if(f.foamBlocked>=limit)break;
  if(shot.owner!=='enemy'||!(shot.life>0)||shot.intercepted)continue;
  const x=shot.x+shot.w/2,y=shot.y+shot.h/2;
  if(!Number.isFinite(x+y)||Math.hypot(x-cx(p),y-cy(p))>rad)continue;
  shot.life=0;shot.intercepted=true;f.foamBlocked++;
  g.fx?.emit?.(x,y,{color:'#b8f6e0',count:4,size:2,up:.4,life:14});
 }
}
// ohana-834 · Corriente amable: tras la telegrafía (120 ms) el cono empuja
// una vez; aturde solo si el empuje estrella contra una pared.
if(f.warn>0){
  f.warn--;
  if(f.warn===0&&p){
    const face=f.face||p.facing||1;
    for(const e of g.enemies||[]){
      if(!canHit(e)||f.hit.has(e))continue;
      const dx=(cx(e)-cx(p))*face,dy=Math.abs(cy(e)-cy(p));
      if(dx<-24||dx>f.coneLen||dy>f.coneHalfH+(Math.max(0,dx)/Math.max(1,f.coneLen))*f.coneHalfH*0.5)continue;
      f.hit.add(e);
      const wall=g.platforms?solidAt(g,cx(e)+face*(e.w/2+18),cy(e)):null;
      hitEnemy(g,e,f.dmg,{kx:face*f.pushVx,ky:-2,stun:wall?f.wallStunFrames:0,color:"#b8f0dc",hitstop:0});
      if(wall)g.nums?.add?.(cx(e),e.y-18,"¡CONTRA LA PARED!","#b8f0dc",true);
    }
    boom(g,cx(p)+face*60,cy(p),"#9de8e2",12,{star:true,up:1.6});
  }
}
return f.life > 0;
},
tidestar(g, f, p) {
if (f.delay > 0) { f.delay--; return true; }
f.life--;
if (f.pearl) {
  // Estrella de cadena: vuela a su perla anclada y la detona al llegar.
  const dx=f.pearl.x-f.x,dy=f.pearl.y-f.y,d=Math.hypot(dx,dy)||1;
  if(d<18||f.life<=1){
    detonatePearl(g,p||g.player,f.pearl.x,f.pearl.y,f.dmg,f.radius||84,f.heal||0,f.pearl.step);
    return false;
  }
  const sp=Math.min(13,d);
  f.vx=dx/d*sp;f.vy=dy/d*sp;
  f.x+=f.vx;f.y+=f.vy;
  return f.life>0;
}
if (f.target && canHit(f.target)) {
  const dx = cx(f.target) - f.x, dy = cy(f.target) - f.y, d = Math.hypot(dx, dy) || 1;
  f.vx += (dx / d) * 0.38;
  f.vy += (dy / d) * 0.38;
  const sp = Math.hypot(f.vx, f.vy), max = 9.5;
  if (sp > max) { f.vx *= max / sp; f.vy *= max / sp; }
}
f.x += f.vx; f.y += f.vy;
if (!f.decorative) for (const e of g.enemies || []) {
  if (!canHit(e) || !circleHit(f.x, f.y, 11, e)) continue;
  hitEnemy(g, e, f.dmg, { kx: Math.sign(f.vx) * 5, ky: -3, stun: 14, color: f.color });
  boom(g, f.x, f.y, f.color, 7, { star: true });
  return false;
}
return f.life > 0;
},
};

// YOMI · tuning shared by J/K/L (exported for tests and the HUD copy).
export const YOMI_PING_HOPS = Object.freeze([1, 1, 2, 2, 3]);
export const YOMI_SCAN_RADIUS = Object.freeze([300, 345, 390, 435, 480]);
export const YOMI_PING_RANGE = 260;
export const YOMI_MARK_FRAMES = 240;
function yomiScanStep(g, f, p) {
  if (p) { f.x = cx(p); f.y = cy(p); }
  const k = 1 - f.life / f.max;
  f.r = 40 + (f.R - 40) * Math.min(1, Math.sqrt(Math.max(0, k) / .7));
  for (const e of g.enemies || []) {
    if (!canHit(e) || f.hit.has(e) || !circleHit(f.x, f.y, f.r, e)) continue;
    f.hit.add(e); f.targets++;
    const dir = Math.sign(cx(e) - f.x) || 1;
    hitEnemy(g, e, f.dmg * (e.boss ? .75 : 1), { kx: dir * 3, ky: -2, stun: 24, lantern: !!f.lantern, color: f.lantern ? "#ffd279" : "#4ff0c8", parts: 6, hitstop: 0 });
    e._yomiMarkUntil = Math.max(Number(e._yomiMarkUntil) || 0, (Number(g.t) || 0) + YOMI_MARK_FRAMES);
    michiYomiImpact(cx(e), cy(e) - 8, f.lantern ? "LUZ" : "ANALIZADO", f.lantern ? "#ffd279" : "#4ff0c8");
  }
  // Cortafuegos: hostile shots touched by the ring are deleted.
  for (const pr of g.projectiles || []) {
    if (!pr || pr.owner === "player" || !(pr.life > 0)) continue;
    // Arena beams/columns have a remote origin and a real persistent volume.
    // Touch that volume with the existing scan circle; its size never enlarges
    // the scanner. Ordinary shots retain their original point-based behaviour.
    const volume = ['prism','lightning','geysers','ember'].includes(pr.gauntlet);
    if (volume ? !circleHit(f.x, f.y, f.r, pr)
      : Math.hypot((pr.x || 0) - f.x, (pr.y || 0) - f.y) > f.r) continue;
    pr.life = 0; f.erased++;
    boom(g, pr.x, pr.y, "#4ff0c8", 4);
  }
}
function drawYomiMarks(ctx, cam, t, g) {
  // Analyzed enemies wear corner brackets (and a tiny "!") while marked.
  // ohana-829: cull before the cap so off-screen marks cannot starve visible ones.
  let visible = 0;
  const vw = g?.viewW || 1600, vh = g?.viewH || 1000;
  for (const e of (g?.enemies || [])) {
    if (visible >= 18 || !canHit(e) || (Number(e._yomiMarkUntil) || 0) <= (Number(g?.t) || 0)) continue;
    if (e.x + e.w < cam.x - 40 || e.x > cam.x + vw + 40 || e.y + e.h < cam.y - 60 || e.y > cam.y + vh + 40) continue;
    const x = e.x - cam.x - 4, y = e.y - cam.y - 4, w = e.w + 8, h = e.h + 8, c = Math.min(9, w * .3);
    ctx.save(); ctx.globalAlpha = .7 + .2 * Math.sin((t || 0) * .14);
    ctx.strokeStyle = "#4ff0c8"; ctx.lineWidth = 2; ctx.beginPath();
    for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
      ctx.moveTo(px, py + sy * c); ctx.lineTo(px, py); ctx.lineTo(px + sx * c, py);
    }
    ctx.stroke(); ctx.fillStyle = "#ff7f6e"; ctx.fillRect(x + w / 2 - 1.5, y - 12, 3, 7); ctx.fillRect(x + w / 2 - 1.5, y - 3.5, 3, 3);
    ctx.restore(); visible++;
  }
}

function drawNoteGlyph(ctx, s, color) {
ctx.fillStyle = color;
ctx.strokeStyle = "rgba(60,20,0,.55)";
ctx.lineWidth = 1.5;
ctx.beginPath();
ctx.ellipse(-3 * s, 6 * s, 6.5 * s, 4.8 * s, -0.45, 0, TAU);
ctx.fill(); ctx.stroke();
ctx.fillRect(2.4 * s, -13 * s, 2.8 * s, 19 * s);
ctx.beginPath();
ctx.moveTo(5.2 * s, -13 * s);
ctx.quadraticCurveTo(15 * s, -9 * s, 11 * s, 0);
ctx.quadraticCurveTo(11 * s, -6 * s, 5.2 * s, -7 * s);
ctx.closePath();
ctx.fill();
// Specular glint
ctx.fillStyle = "rgba(255,255,255,.85)";
ctx.beginPath();
ctx.ellipse(-5 * s, 4.6 * s, 2.2 * s, 1.4 * s, -0.45, 0, TAU);
ctx.fill();
// Musical harmonic aura ring
ctx.strokeStyle = "rgba(255,240,180,0.5)";
ctx.lineWidth = 1;
ctx.beginPath();
ctx.ellipse(-3 * s, 6 * s, 8.5 * s, 6.4 * s, -0.45, 0, TAU);
ctx.stroke();
}

function drawBallAura(ctx, p, cam, t, color) {
const x = cx(p) - cam.x, y = cy(p) - cam.y;
const r = Math.max(p.w, p.h) * 0.62 + 4;
ctx.save();
glow(ctx, x, y, r * 1.8, color, 0.45);
ctx.strokeStyle = color;
ctx.lineWidth = 3;
ctx.globalAlpha = 0.9;
const a0 = t * 0.45 * p.facing;
for (let i = 0; i < 3; i++) {
ctx.beginPath();
ctx.arc(x, y, r, a0 + i * 2.09, a0 + i * 2.09 + 1.2);
ctx.stroke();
}
ctx.strokeStyle = "#fff";
ctx.lineWidth = 1.4;
ctx.beginPath();
ctx.arc(x, y, r - 3, a0 + 1, a0 + 1.9);
ctx.stroke();
ctx.globalAlpha = 0.55;
ctx.strokeStyle = "#dff4ff";
ctx.lineWidth = 2;
for (let i = -1; i <= 1; i++) {
const yy = y + i * r * 0.5;
ctx.beginPath();
ctx.moveTo(x - p.facing * (r + 4), yy);
ctx.lineTo(x - p.facing * (r + 18 + (t * 7 + i * 13) % 14), yy);
ctx.stroke();
}
// Stitcho no deja una estela genérica: "cose" el recorrido y suelta chispas de plasma de fricción
if (p.id === "stitcho") {
ctx.globalAlpha = .82;
ctx.strokeStyle = color === "#8f7bff" ? "#d8b7ff" : "#9cf6ff";
ctx.lineWidth = 2.2;
for (let i = 0; i < 6; i++) {
  const xx = x - p.facing * (r + 12 + i * 13);
  const yy = y + Math.sin(t * 0.20 + i) * r * 0.36;
  ctx.beginPath();
  ctx.moveTo(xx - p.facing * 6, yy - 3);
  ctx.lineTo(xx, yy + 2);
  ctx.lineTo(xx + p.facing * 6, yy - 2);
  ctx.stroke();
  // Quantum suture cross-stitch
  ctx.save();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(xx - p.facing * 3, yy + 2.5);
  ctx.lineTo(xx + p.facing * 3, yy - 2.5);
  ctx.stroke();
  ctx.restore();
}
// Ground friction plasma sparks beneath the rolling ball
const floorY = y + r - 2;
for (let i = 0; i < 4; i++) {
  const sparkX = x - p.facing * (i * 8 + (t * 5 + i * 9) % 12);
  const sparkY = floorY + (i % 2 ? -2 : 1);
  ctx.fillStyle = i % 2 ? "#ffffff" : "#62f3ff";
  ctx.beginPath();
  ctx.arc(sparkX, sparkY, 1.4, 0, TAU);
  ctx.fill();
}
// Rebound shockwaves if bouncing off walls
const bounces = Number(p._stitchoRollBounces) || 0;
if (bounces > 0) {
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.6;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(x, y, r + 8 + (t * 2) % 12, 0, TAU);
  ctx.stroke();
}
}
ctx.restore();
}

function drawStitchoDanceAura(ctx, p, cam, reduced = false) {
const x = cx(p) - cam.x, y = cy(p) - cam.y, age = Number(p._stitchoDanceAge) || 0;
const phase = reduced ? 0 : age * 0.085;
const radius = 30 + Math.max(p.w, p.h) * 0.65;
ctx.save();
ctx.globalCompositeOperation = "lighter";
ctx.lineCap = "round";
const vortexCols = ["#85edff", "#d7b2ff", "#ff8de3", "#b2f5ff"];
for (let i = 0; i < 4; i++) {
  const a = phase + i * TAU / 4, r = radius + Math.sin(phase + i * 1.5) * 5;
  ctx.globalAlpha = reduced ? 0.42 : 0.58;
  ctx.strokeStyle = vortexCols[i % 4];
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 3, r, r * 0.38, a * 0.25, 0, Math.PI * 1.55);
  ctx.stroke();
}
ctx.globalAlpha = 0.88;
for (let i = 0; i < 5; i++) {
  const a = phase * (i % 2 ? -1 : 1) + i * TAU / 5;
  const px = x + Math.cos(a) * (radius + 9), py = y - 5 + Math.sin(a) * radius * 0.48;
  ctx.strokeStyle = i % 2 ? "#f4c8ff" : "#bcf7ff";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(px - 3, py - 5); ctx.lineTo(px + 2, py); ctx.lineTo(px - 1, py + 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(px + 4, py - 6); ctx.lineTo(px + 4, py + 3); ctx.stroke();
  // Orbiting micro plasma spark
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(px, py, 1.6, 0, TAU); ctx.fill();
}
ctx.restore();
}

function drawChargeShield(ctx, p, cam, t) {
const f = p.facing;
const x = cx(p) - cam.x + f * (p.w * 0.55), y = cy(p) - cam.y;
const h = p.h * 0.75 + 8;
ctx.save();
glow(ctx, x, y, h, "#c8f04a", 0.35);
ctx.globalAlpha = 0.85;
ctx.fillStyle = "rgba(76,191,86,.35)";
ctx.strokeStyle = "#c8f04a";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.moveTo(x - f * 4, y - h);
ctx.quadraticCurveTo(x + f * (18 + Math.sin(t * 0.6) * 2), y, x - f * 4, y + h);
ctx.quadraticCurveTo(x + f * 6, y, x - f * 4, y - h);
ctx.fill(); ctx.stroke();
ctx.strokeStyle = "#fff";
ctx.lineWidth = 1.5;
for (let i = 0; i < 3; i++) {
const yy = y - h * 0.5 + i * h * 0.5;
ctx.beginPath();
ctx.moveTo(x - f * 30, yy);
ctx.lineTo(x - f * (46 + (t * 9 + i * 7) % 18), yy);
ctx.stroke();
}
ctx.restore();
}

function drawCloud(ctx, x, y, s, t) {
const puffs = [[-30, 4, 18], [-12, -8, 22], [10, -10, 24], [30, 2, 18], [0, 8, 20], [-22, 10, 14], [22, 10, 14]];
ctx.fillStyle = "rgba(20,24,40,.35)";
for (const [px, py, r] of puffs) { ctx.beginPath(); ctx.arc(x + px * s + 3, y + py * s + 5, r * s, 0, TAU); ctx.fill(); }
ctx.fillStyle = "#5a6178";
for (const [px, py, r] of puffs) { ctx.beginPath(); ctx.arc(x + px * s, y + py * s + Math.sin(t * 0.08 + px) * 1.5, r * s, 0, TAU); ctx.fill(); }
ctx.fillStyle = "#8b93ad";
for (const [px, py, r] of puffs.slice(1, 4)) { ctx.beginPath(); ctx.arc(x + px * s - 3, y + py * s - 4, r * s * 0.65, 0, TAU); ctx.fill(); }
}

function drawWisp(ctx, f, cam, t) {
if (f.tail) { drawMichiTailShot(ctx, f, cam, t); return; }
const x = f.x - cam.x, y = f.y - cam.y;
const pts = f.trail || [];
if (f.tail && pts.length > 1) {
const ribbon = (width, color, alpha) => {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(pts[0].x - cam.x, pts[0].y - cam.y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x - cam.x, pts[i].y - cam.y);
  ctx.lineTo(x, y);
  ctx.stroke();
};
ctx.save();
ctx.globalCompositeOperation = "lighter";
ribbon(26, f.color, 0.28);
ribbon(12, "#fff6ff", 0.55);
ribbon(5, f.color, 0.95);
for (let i = 0; i < pts.length; i += 2) {
  const k = (i + 1) / pts.length;
  const wob = Math.sin(t * 0.6 + i + f.idx) * (1 - k) * 3;
  ctx.globalAlpha = 0.25 + k * 0.7;
  ctx.fillStyle = i % 4 === 0 ? "#fff" : f.color;
  ctx.beginPath();
  ctx.arc(pts[i].x - cam.x + wob, pts[i].y - cam.y, 1.4 + k * 3.2, 0, TAU);
  ctx.fill();
}
const pulse = 22 + Math.sin(t * 0.45 + f.idx) * 6;
glow(ctx, x, y, pulse, f.color, 0.9);
glow(ctx, x, y, pulse * 0.45, "#fff", 0.8);
ctx.globalAlpha = 1;
ctx.globalCompositeOperation = "source-over";
ctx.translate(x, y);
ctx.rotate(Math.atan2(f.vy, f.vx) + Math.PI / 2);
const flick = Math.sin(t * 0.5 + f.idx) * 3;
ctx.fillStyle = f.color;
ctx.beginPath();
ctx.moveTo(0, -12);
ctx.quadraticCurveTo(9, 2, 0, 20 + flick);
ctx.quadraticCurveTo(-9, 2, 0, -12);
ctx.fill();
ctx.fillStyle = "#fff";
ctx.beginPath();
ctx.ellipse(0, -1, 3.2, 5, 0, 0, TAU);
ctx.fill();
ctx.restore();
return;
}
ctx.globalCompositeOperation = "lighter";
for (let i = 0; i < pts.length; i++) {
const tr = pts[i];
const k = (i + 1) / pts.length;
ctx.globalAlpha = k * 0.45;
ctx.fillStyle = f.color;
ctx.beginPath();
ctx.arc(tr.x - cam.x, tr.y - cam.y, 3 + k * 6, 0, TAU);
ctx.fill();
}
ctx.globalAlpha = 1;
glow(ctx, x, y, 20, f.color, 0.7);
ctx.globalCompositeOperation = "source-over";
const a = Math.atan2(f.vy, f.vx);
ctx.translate(x, y);
ctx.rotate(a + Math.PI / 2);
ctx.fillStyle = f.color;
ctx.beginPath();
ctx.moveTo(0, -10);
ctx.quadraticCurveTo(8, 0, 0, 16 + Math.sin(t * 0.5 + f.idx) * 3);
ctx.quadraticCurveTo(-8, 0, 0, -10);
ctx.fill();
ctx.fillStyle = "#fff";
ctx.beginPath();
ctx.ellipse(0, 0, 3.5, 5, 0, 0, TAU);
ctx.fill();
}

function drawSlice(ctx, s) {
ctx.fillStyle = "#c98a3a";
ctx.beginPath();
ctx.moveTo(-12 * s, -9 * s); ctx.lineTo(12 * s, -9 * s); ctx.lineTo(0, 14 * s); ctx.closePath();
ctx.fill();
ctx.fillStyle = "#ffd84a";
ctx.beginPath();
ctx.moveTo(-10 * s, -5 * s); ctx.lineTo(10 * s, -5 * s); ctx.lineTo(0, 12 * s); ctx.closePath();
ctx.fill();
ctx.fillStyle = "#e0402a";
for (const [px, py] of [[-4, -1], [4, 0], [0, 6]]) { ctx.beginPath(); ctx.arc(px * s, py * s, 2.4 * s, 0, TAU); ctx.fill(); }
ctx.fillStyle = "#a8662a";
ctx.fillRect(-12 * s, -11 * s, 24 * s, 4 * s);
}

// Individual living dream seals; only the victims selected at U's cast-time.
export function drawAuroraDreamTargets(ctx,f,cam,t,g){
const targets=f.dreamTargets||[],colors=["#f9a8bd","#f7d6a4","#e9eeb8","#a9e9d6","#a6dbf8","#c2bdf8","#e7bbf0"];
const fade=Math.min(1,f.life/16,(f.max-f.life)/12),reduced=!!g.reduceMotion;
if(fade<=0)return;
ctx.save();ctx.lineCap="round";
let threads=0,halos=0;
for(const e of targets){
if(!canHit(e)||e.boss||!inView(g,e))continue;
const x=cx(e)-cam.x,y=cy(e)-cam.y,w=Math.max(10,Number(e.w)||24),h=Math.max(12,Number(e.h)||32);
const bob=reduced?0:Math.sin(t*.09+halos*1.7);
const hp=Math.max(1,Number(e.maxHp??e.maxHealth??e.max??e.hp)||1);
const glow=(.32+.12*(1-Math.min(1,Math.max(0,e.hp/hp))))*fade;
if(threads<6){
ctx.globalCompositeOperation="lighter";ctx.globalAlpha=.11*fade;
ctx.strokeStyle=colors[(threads*2)%7];ctx.lineWidth=1.25;
ctx.beginPath();ctx.moveTo(f.x-cam.x,f.y-cam.y-32);
ctx.quadraticCurveTo((f.x-cam.x+x)*.5,y-h-32,x,y-h*.62);ctx.stroke();threads++;
}
ctx.globalCompositeOperation="source-over";ctx.save();ctx.translate(x,y);
for(let i=0;i<3;i++){
ctx.globalAlpha=glow*(1-i*.14);ctx.lineWidth=1.5+i*.2;
ctx.strokeStyle=colors[(halos+i*2)%7];ctx.beginPath();
ctx.ellipse(0,0,w*(.66+i*.08)+bob*.6,h*(.67+i*.06)+bob*.4,-.06,Math.PI*.09,Math.PI*1.91);
ctx.stroke();
}
// A visible but gentle echo of each of the five damage pulses, only in F4.
if(Number(f.evo)===4&&!reduced){
const k=Math.max(0,(Number(f.pulse)||0)%26)/26;
ctx.globalAlpha=.18*(1-k)*fade;ctx.lineWidth=1.2;ctx.strokeStyle="#fff4d5";
ctx.beginPath();ctx.ellipse(0,0,w*(.80+.24*k),h*(.82+.23*k),0,0,TAU);ctx.stroke();
}
ctx.strokeStyle="#f8e7ff";ctx.lineWidth=1.6;ctx.globalAlpha=.72*fade;
ctx.beginPath();ctx.arc(0,-h*.78-4-bob,4.3,-.85,2.13);ctx.stroke();
ctx.beginPath();ctx.moveTo(-w*.22,-h*.07);ctx.quadraticCurveTo(-w*.12,1,-w*.02,-h*.07);
ctx.moveTo(w*.02,-h*.07);ctx.quadraticCurveTo(w*.12,1,w*.22,-h*.07);ctx.stroke();
ctx.fillStyle=colors[(halos+5)%7];ctx.font="700 11px sans-serif";
ctx.textAlign="center";ctx.globalAlpha=.68*fade;
ctx.fillText("z",w*.34,-h*.68-(reduced?0:2*bob));ctx.restore();halos++;
}
ctx.restore();
}

// V72 · F4 only. A quiet seven-colour horizon expands past every screen corner.
// This is a renderer envelope, NEVER an extra gameplay hitbox or damage radius.
export function cuernoAuroraDomePose(f,w,h){
if(f?.mode!=="cuerno"||Number(f?.evo)!==4||!(Number(f?.life)>0))return null;
const max=Math.max(1,Number(f.max)||150);
const phase=Math.max(0,Math.min(1,1-f.life/max));
const open=Math.min(1,phase/.55),ease=1-(1-open)**2;
const diagonal=Math.hypot(Math.max(1,Number(w)||1),Math.max(1,Number(h)||1));
const fade=Math.min(1,phase*12,Number(f.life)/20);
return {radius:diagonal*(.08+1.10*ease),fade:Math.max(0,fade),phase};
}
export function drawCuernoAuroraDome(ctx,f,cam,t,g){
const w=viewW(),h=viewH(),d=cuernoAuroraDomePose(f,w,h);
if(!d||d.fade<=0)return;
const x=f.x-cam.x,y=f.y-cam.y-28;
const colors=["#ffadbe","#ffcba3","#fff0bc","#b7eaca","#a7e6f4","#bfc9ff","#e7caf6"];
const sway=g?.reduceMotion?0:Math.sin(t*.035)*1.5;
ctx.save();ctx.lineCap="round";ctx.globalCompositeOperation="source-over";
// Background at <=4% opacity: enemies, platforms and the hero remain legible.
const sky=ctx.createLinearGradient(0,0,w,h);
sky.addColorStop(0,"#f5d0ef");sky.addColorStop(.48,"#d7f5ed");sky.addColorStop(1,"#c8d5ff");
ctx.globalAlpha=.035*d.fade;ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
// A true viewport-covering iris, even from a screen corner, with seven light bands.
for(let i=0;i<7;i++){
ctx.strokeStyle=colors[i];ctx.globalAlpha=(.10+(i%3)*.02)*d.fade;
ctx.lineWidth=3+(i%2)*.6;ctx.beginPath();
ctx.arc(x,y,Math.max(1,d.radius-i*10+sway),0,TAU);ctx.stroke();
}
// Pearly leading edge identifies the wave without flicker.
ctx.globalAlpha=.20*d.fade;ctx.lineWidth=1.4;ctx.strokeStyle="#fff9ea";
ctx.beginPath();ctx.arc(x,y,Math.max(1,d.radius+3),0,TAU);ctx.stroke();
ctx.restore();
}

const DRW = {
fritaKetchupU(ctx, f, cam, t) {
 const age = f.max - f.life, x = f.x - cam.x, y = f.y - cam.y;
 ctx.save();
 ctx.lineJoin = "round"; ctx.lineCap = "round";
 if (age < f.windup) {
  // Anticipación: bote gigante alzado que tiembla + telegrafía del área.
  const q = age / f.windup, sh = Math.sin(age * 1.9) * (2 + q * 5);
  ctx.globalAlpha = .35 + q * .45;
  ctx.strokeStyle = "#ff5a48"; ctx.lineWidth = 3; ctx.setLineDash([10, 9]);
  ctx.beginPath(); ctx.ellipse(x, y + 18, FRITA_U_RADIUS * (.35 + .65 * q), FRITA_U_RADIUS * (.35 + .65 * q) * .78, 0, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);
  const bx = x + sh, by = y - 70 - q * 10;
  ctx.globalAlpha = 1;
  ctx.translate(bx, by); ctx.rotate(Math.PI + sh * .04);
  ctx.fillStyle = "#d8261f"; ctx.strokeStyle = "#3a0d0a"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-13, -20, 26, 36, 8) : ctx.rect(-13, -20, 26, 36); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#fff3c0"; ctx.fillRect(-9, -6, 18, 9);
  ctx.fillStyle = "#f4f4f4"; ctx.beginPath(); ctx.moveTo(-7, 16); ctx.lineTo(7, 16); ctx.lineTo(2, 27); ctx.lineTo(-2, 27); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  return;
 }
 const k = age - f.windup, u = k / f.burst;
 const grow = Math.min(1, k / 8), fade = Math.min(1, f.life / 20);
 const r = FRITA_U_RADIUS * (.55 + .45 * grow);
 // Charco/splat de kétchup con lóbulos y gotas.
 ctx.globalAlpha = .62 * fade;
 ctx.fillStyle = "#c81e1a"; ctx.strokeStyle = "#4a0f0b"; ctx.lineWidth = 4;
 fritaSplatPath(ctx, x, y + 18, r, .3); ctx.fill(); ctx.stroke();
 ctx.globalAlpha = .55 * fade; ctx.fillStyle = "#ff6a52";
 fritaSplatPath(ctx, x - r * .12, y + 6, r * .42, 1.1); ctx.fill();
 ctx.globalAlpha = .9 * fade; ctx.fillStyle = "#e23b3b";
 for (const [a, d, s] of FRITA_SPLAT_DROPS) {
  const dd = r * d * (k < 8 ? .6 + .4 * grow : 1);
  const px = x + Math.cos(a) * dd, py = y + 18 + Math.sin(a) * dd * .78 + (k < 8 ? 0 : Math.min(10, (k - 8) * .3));
  ctx.beginPath(); ctx.arc(px, py, s, 0, TAU); ctx.fill(); ctx.stroke();
 }
 // Onda de impacto los primeros 0,25 s.
 if (k < 15) {
  ctx.globalAlpha = (1 - k / 15) * .9; ctx.strokeStyle = "#fff3c0"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(x, y + 18, r * (1 + k / 15 * .35), r * .78 * (1 + k / 15 * .35), 0, 0, TAU); ctx.stroke();
 }
 // Kétchup pegado en cada enemigo alcanzado.
 ctx.globalAlpha = .9 * fade; ctx.fillStyle = "#d8261f"; ctx.strokeStyle = "#4a0f0b"; ctx.lineWidth = 2;
 for (const e of f.stuck) {
  if (!e || e.dead || e.dying) continue;
  const ex = cx(e) - cam.x, ey = e.y - cam.y + 6;
  fritaSplatPath(ctx, ex, ey, 9 + Math.min(e.w || 24, 40) * .22, u * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(ex + 4, ey + 9 + (k % 30) * .4, 2.5, 0, TAU); ctx.fill();
 }
 ctx.restore();
},
...DINO_FX.draw,
...DRAGON_U_FX.draw,
// Stationary, finite pre-impact ring. The visual radius is exactly the
// collision radius used by selectSupremeLaunchTargets at the final frame.
// V370: wind-up shapes. Flat strokes only (no gradients), finite and cheap.
uCharge(ctx,f,cam,t,g){
 const x=f.x-cam.x,y=f.y-cam.y,k=1-f.life/f.max;
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 if(f.mode==="yomi"){
  // Rune circle compiles around Yomi: code glyphs converge from the edge.
  const sc=1+(Number(f.evo)||0)*.12,r=(130-70*k)*sc;
  drawYomiRuneCircle(ctx,x,y,r,8+(Number(f.evo)||0)*2,t,"#4ff0c8",.35+.55*k,!!g?.reduceMotion);
  ctx.globalAlpha=k;ctx.fillStyle="#ffd56b";ctx.fillRect(x-r*.5,y+r+10,r*k,4);ctx.strokeStyle="#4ff0c8";ctx.lineWidth=1;ctx.strokeRect(x-r*.5,y+r+10,r,4);
 }else{
  // Seven rainbow arcs gather into Cuerno's horn (escala por forma).
  const cols=["#ff8cab","#ffc28e","#ffe9a3","#9de7bb","#a5e5fa","#aeb9fb","#e5b9f4"],ev=Number(f.evo)||0,sc=.75+ev*.12;
  for(let i=0;i<4+ev;i++){const a=i*TAU/(4+ev)+t*.07,d=(120*sc)*(1-k)+14;ctx.globalAlpha=.4+.5*k;ctx.fillStyle=cols[i%7];ctx.beginPath();ctx.arc(x+Math.cos(a)*d,y-30+Math.sin(a)*d*.6,2.5+ev*.4,0,TAU);ctx.fill();}
  for(let i=0;i<7;i++){const r=(150-i*12)*sc*(1-k*.75);
   ctx.globalAlpha=.25+.55*k;ctx.strokeStyle=cols[i];ctx.lineWidth=4;
   ctx.beginPath();ctx.arc(x,y,Math.max(4,r),Math.PI*1.05,Math.PI*1.95);ctx.stroke();}
  ctx.globalAlpha=k;ctx.fillStyle="#fff6c8";ctx.beginPath();ctx.arc(x,y-30,(4+8*k)*sc,0,TAU);ctx.fill();
  ctx.strokeStyle="#7b5aa6";ctx.lineWidth=2;ctx.stroke();
 }
 ctx.globalAlpha=.9;ctx.fillStyle="#fff8da";ctx.textAlign="center";ctx.font="800 14px Outfit,system-ui,sans-serif";
 ctx.fillText(f.mode==="yomi"?"RED · COMPILANDO":"ARCOÍRIS · CARGANDO",x,y-150);
 ctx.restore();
},
// Yomi IA U: glowing code runes link the analysed foes into a constellation;
// a pulse travels the network three times. Flat strokes, no gradients.
yomiNet(ctx,f,cam,t,g){
 const nodes=(f.nodes||[]).filter(e=>e&&!e.dead);if(!nodes.length)return;
 const k=1-f.life/f.max,fade=Math.min(1,f.life/18,(f.max-f.life)/8),reduced=!!g?.reduceMotion;
 const pts=[[f.x-cam.x,f.y-cam.y],...nodes.map(e=>[cx(e)-cam.x,cy(e)-cam.y])];
 ctx.save();ctx.lineCap="round";ctx.lineJoin="round";
 ctx.globalAlpha=.75*fade;ctx.strokeStyle="#4ff0c8";ctx.lineWidth=2.4;ctx.beginPath();
 for(let i=0;i<pts.length;i++){i?ctx.lineTo(pts[i][0],pts[i][1]):ctx.moveTo(pts[i][0],pts[i][1]);}ctx.stroke();
 ctx.globalAlpha=.3*fade;ctx.lineWidth=1;ctx.beginPath();
 for(let i=1;i<pts.length;i++){ctx.moveTo(pts[0][0],pts[0][1]);ctx.lineTo(pts[i][0],pts[i][1]);}ctx.stroke();
 // the travelling pulse (static at the midpoint under reduced motion)
 const seg=pts.length-1,u=reduced?.5:((k*YOMI_NET_PULSES)%1),pos=u*seg,j=Math.min(seg-1,Math.floor(pos)),q=pos-j;
 const px=pts[j][0]+(pts[j+1][0]-pts[j][0])*q,py=pts[j][1]+(pts[j+1][1]-pts[j][1])*q;
 ctx.globalAlpha=fade;ctx.fillStyle="#eafffa";ctx.beginPath();ctx.arc(px,py,6,0,TAU);ctx.fill();
 ctx.strokeStyle="#ffd56b";ctx.lineWidth=2;ctx.stroke();
 nodes.forEach((e,i)=>{const [nx,ny]=pts[i+1];ctx.globalAlpha=fade;
  ctx.fillStyle="#0d1430";ctx.beginPath();ctx.arc(nx,ny-34,9,0,TAU);ctx.fill();
  yomiRune(ctx,nx,ny-34,.9,i,i%3===0?"#ff7f6e":"#4ff0c8");});
 ctx.globalAlpha=.9*fade;ctx.fillStyle="#eafffa";ctx.font="800 14px Outfit,system-ui,sans-serif";ctx.textAlign="center";
 ctx.fillText("RED NEURONAL · "+nodes.length+" NODOS",pts[0][0],pts[0][1]-70);
 ctx.restore();
},
// V370: per-enemy impact marks so U hits are readable on each foe.
uHitMark(ctx,f,cam,t){
 const x=f.x-cam.x,y=f.y-cam.y,k=1-f.life/f.max,a=Math.min(1,f.life/14);
 ctx.save();ctx.globalAlpha=a;ctx.lineCap="round";
 if(f.mode==="pizza"){
  // Pizza slice burst: 6 wedges flying out + cheese ring.
  ctx.strokeStyle="#ffd66a";ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,12+30*k,0,TAU);ctx.stroke();
  for(let i=0;i<6;i++){const ang=i*TAU/6+k,r=10+34*k;ctx.save();ctx.translate(x+Math.cos(ang)*r,y+Math.sin(ang)*r);ctx.rotate(ang+Math.PI/2);
   ctx.fillStyle="#ffcc48";ctx.beginPath();ctx.moveTo(0,6);ctx.lineTo(-6,-6);ctx.lineTo(6,-6);ctx.closePath();ctx.fill();
   ctx.fillStyle="#c8322a";ctx.beginPath();ctx.arc(0,-2,1.8,0,TAU);ctx.fill();ctx.restore();}
 }else if(f.mode==="yomi"){
  // Analysis brackets snap onto the foe, then a mint data ring expands.
  const sc=1+(Number(f.evo)||0)*.15,q=(18-6*k)*sc;
  ctx.strokeStyle="#4ff0c8";ctx.lineWidth=2.6;
  for(const [sx,sy] of [[-1,-1],[1,-1],[1,1],[-1,1]]){ctx.beginPath();ctx.moveTo(x+sx*q,y+sy*(q-7));ctx.lineTo(x+sx*q,y+sy*q);ctx.lineTo(x+sx*(q-7),y+sy*q);ctx.stroke();}
  ctx.globalAlpha=a*(1-k);ctx.lineWidth=2+sc;ctx.beginPath();ctx.arc(x,y,(16+34*k)*sc,0,TAU);ctx.stroke();
  ctx.globalAlpha=a;yomiRune(ctx,x,y,1.2,(f.e&&f.e.id?String(f.e.id).length:0),"#ff7f6e");
  if(k<.6){ctx.fillStyle="#eafffa";ctx.font="800 13px Outfit,system-ui,sans-serif";ctx.textAlign="center";ctx.fillText("¡RESPUESTA!",x,y-30*sc-16*k);}
 }else{
  // Dream: little rainbow arc + "z" stars above the sleeper.
  const cols=["#ff8cab","#ffe9a3","#a5e5fa"];
  for(let i=0;i<3;i++){ctx.strokeStyle=cols[i];ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y-14,18-i*4,Math.PI*1.1,Math.PI*1.9);ctx.stroke();}
  ctx.fillStyle="#e4d8ff";ctx.font="800 12px Outfit,system-ui,sans-serif";ctx.textAlign="center";
  ctx.fillText("z",x+10,y-30-14*k);ctx.fillText("Z",x+18,y-42-18*k);
 }
 ctx.restore();
},
// Nube de sueño de Cuerno: puffs planos + estrellitas, sin gradientes.
cuernoDreamCloud(ctx,f,cam,t){
 const x=f.x-cam.x,y=f.y-cam.y-70,k=1-f.life/f.max,ev=Number(f.evo)||0,sc=.8+ev*.15;
 const a=Math.min(1,k*6,f.life/18);ctx.save();ctx.globalAlpha=a*.85;ctx.lineWidth=2.5;ctx.strokeStyle="#7b5aa6";ctx.fillStyle=ev===4?"#d9ccff":"#f1e8ff";
 const puffs=[[-34,4,18],[-14,-8,24],[12,-6,22],[34,5,17],[0,8,20]];
 for(const [dx,dy,r] of puffs){ctx.beginPath();ctx.arc(x+dx*sc,y+dy*sc+Math.sin(t*.05+dx)*2,r*sc,0,TAU);ctx.fill();ctx.stroke();}
 for(const [dx,dy,r] of puffs){ctx.beginPath();ctx.arc(x+dx*sc,y+dy*sc+Math.sin(t*.05+dx)*2,r*sc-1.5,0,TAU);ctx.fill();}
 const cols=["#ff8cab","#ffe9a3","#a5e5fa","#e5b9f4"];
 for(let i=0;i<3+ev;i++){const u=((t*.012+i/(3+ev))%1),sx=x+(i%2?1:-1)*(10+i*9)*sc,sy=y+18*sc+u*50;ctx.globalAlpha=a*(1-u);ctx.fillStyle=cols[i%4];ctx.beginPath();ctx.arc(sx,sy,2.2+ev*.3,0,TAU);ctx.fill();}
 ctx.restore();
},
cuernoSleepZ(ctx,f,cam,t){
 const a=Math.min(1,f.life/20),ev=Number(f.evo)||0;ctx.save();ctx.textAlign="center";ctx.lineJoin="round";ctx.lineWidth=3.5;ctx.strokeStyle="#3a2050";
 for(const e of f.list){const x=cx(e)-cam.x+8,y=e.y-cam.y-6;
  for(let i=0;i<3;i++){const ph=((t*.018+i/3)%1),zx=x+ph*16+Math.sin(ph*6)*3,zy=y-ph*30;ctx.globalAlpha=a*Math.sin(ph*Math.PI);
   ctx.font="900 "+((12+ev*1.5+ph*8)|0)+"px Outfit,system-ui,sans-serif";ctx.fillStyle=i===1?"#fff6c8":"#e4d8ff";ctx.strokeText("Z",zx,zy);ctx.fillText("Z",zx,zy);}}
 ctx.restore();
},
supremeLaunch(ctx,f,cam,t,g){
 const x=f.x-cam.x,y=f.y-cam.y;
 const progress=1-f.life/f.max;
 const alpha=g?.reduceMotion ? 0.48 : 0.55;
 ctx.save();
 ctx.globalCompositeOperation="lighter";
 ctx.strokeStyle=f.color;
 ctx.globalAlpha=alpha;
 ctx.lineWidth=3;
 ctx.beginPath();ctx.arc(x,y,f.radius,0,TAU);ctx.stroke();
 ctx.globalAlpha=alpha*.65;ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(x,y,f.radius*(.62+.38*progress),0,TAU);ctx.stroke();
 ctx.fillStyle=f.color;ctx.globalAlpha=.08;
 ctx.beginPath();ctx.arc(x,y,f.radius,0,TAU);ctx.fill();
 if(f.mode==="pizza"){
  // V370: the oven ring is cut into 8 glowing slices that close as it heats.
  ctx.globalAlpha=alpha*(.4+.6*progress);ctx.lineWidth=2.5;
  for(let i=0;i<8;i++){const a=i*TAU/8+progress*.6;
   ctx.beginPath();ctx.moveTo(x+Math.cos(a)*f.radius*(1-progress)*.9,y+Math.sin(a)*f.radius*(1-progress)*.9);
   ctx.lineTo(x+Math.cos(a)*f.radius,y+Math.sin(a)*f.radius);ctx.stroke();}
  // V370 Pizza: oven mouth heats up above her head + readable call-out.
  ctx.globalAlpha=Math.min(1,.35+progress);ctx.fillStyle="#3a1608";ctx.strokeStyle="#ff8a2a";ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(x,y-46,14+18*progress,Math.PI,0);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle=progress>.6?"#ffe27a":"#ff8a2a";ctx.beginPath();ctx.ellipse(x,y-48,(10+14*progress),4+5*progress,0,0,TAU);ctx.fill();
  ctx.globalAlpha=1;ctx.font="900 18px Outfit,system-ui,sans-serif";ctx.textAlign="center";ctx.lineWidth=5;ctx.strokeStyle="#3a1608";ctx.fillStyle="#ffd66a";
  ctx.strokeText("¡ABRID EL HORNO!",x,y-84);ctx.fillText("¡ABRID EL HORNO!",x,y-84);
 }
 ctx.globalCompositeOperation="source-over";
 ctx.globalAlpha=.92;
 ctx.fillStyle="#fff8da";
 ctx.textAlign="center";ctx.font="800 14px Outfit,system-ui,sans-serif";
 ctx.fillText(f.mode==="dragon"?"SUPERNOVA · IMPACTO":"HORNO · SE CALIENTA",x,y-f.radius-12);
 ctx.restore();
},
cuernoFantasyTrail(ctx,f,cam,t,g){
 drawCuernoFantasyRibbon(ctx,f,cam,t,!!g?.reduceMotion);
},
cuernoPrismCrown(ctx,f,cam,t,g){
 drawCuernoPrismCrown(ctx,f,cam,t,!!g?.reduceMotion);
},
cuernoPrismEcho(ctx,f,cam,t,g){
 drawCuernoPrismEcho(ctx,f,cam,t,!!g?.reduceMotion);
},
irisHalo(ctx,f,cam,t){
const x=f.x-cam.x,y=f.y-cam.y,progress=1-f.life/f.max;
const radius=f.r*(1-Math.pow(1-progress,2));
const cols=["#ff8cab","#ffc28e","#ffe9a3","#9de7bb","#a5e5fa","#aeb9fb","#e5b9f4"];
// Legibility budget: a short anticipation, clean crest and a quiet tail.
const opening=Math.min(1,progress/.10),ending=Math.min(1,f.life/15);
const opacity=opening*ending*.72;
ctx.save();ctx.globalCompositeOperation="lighter";
if(f.evo===4&&radius>32){
const w=viewW(),h=viewH(),grad=ctx.createRadialGradient(x,y,8,x,y,Math.max(radius,10));
cols.forEach((c,i)=>grad.addColorStop(i/7,c));
grad.addColorStop(1,"rgba(221,185,247,0)");
ctx.globalAlpha=.11*opacity;ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
}
ctx.lineCap="round";
for(let i=0;i<7;i++){
ctx.strokeStyle=cols[i];ctx.globalAlpha=(.18+.07*(i%3))*opacity;
ctx.lineWidth=Math.max(2.5,Math.min(12,radius*.012));
ctx.beginPath();ctx.arc(x,y,Math.max(1,radius-(3-i)*ctx.lineWidth),0,TAU);ctx.stroke();
}
// A precise ivory crest makes the growing hit wave readable without screen flash.
ctx.globalAlpha=.35*opacity;ctx.lineWidth=1.4;ctx.strokeStyle="#fff9e9";
ctx.beginPath();ctx.arc(x,y,Math.max(1,radius),0,TAU);ctx.stroke();
// V91: seven sculpted pearl horns mark the actual L impact wave.
if(radius>50)drawCuernoSevenHornCrest(ctx,{x:f.x,y:f.y,radius,alpha:opacity},cam,t);
ctx.restore();
},
supremeField(ctx, f, cam, t, g, p) {
const x=f.x-cam.x,y=f.y-cam.y;
const u=1-f.life/f.max;
const fade=Math.min(1,f.life/18,Math.max(.15,u*4));
const pulse=.72+.28*Math.sin(t*.12);
const R=f.mode==="frita" ? FRITA_FIELD_RADIUS+4+Math.sin(t*.07)*4 : 110+Math.sin(t*.07)*12;
ctx.save();
ctx.globalCompositeOperation="lighter";
ctx.globalAlpha=.16*fade;
if(f.mode==="cuerno"){
 ctx.fillStyle="#dcc8f0";ctx.globalAlpha=.06*fade;
 ctx.beginPath();ctx.arc(x,y,R*.9,0,TAU);ctx.fill();
}else if(f.mode==="frita"){
 // Frita: flat oil pool instead of a per-frame radial gradient.
 ctx.fillStyle="#ffd36a";ctx.globalAlpha=.08*fade;
 ctx.beginPath();ctx.arc(x,y,R,0,TAU);ctx.fill();
}else{
const grd=ctx.createRadialGradient(x,y,8,x,y,R*1.35);
grd.addColorStop(0,f.color);
grd.addColorStop(.48,"rgba(255,255,255,.08)");
grd.addColorStop(1,"rgba(0,0,0,0)");
ctx.fillStyle=grd;ctx.beginPath();ctx.arc(x,y,R*1.35,0,TAU);ctx.fill();
}
ctx.globalAlpha=.68*fade;
ctx.strokeStyle=f.color;ctx.lineWidth=2.2;
ctx.beginPath();ctx.arc(x,y,R*pulse,0,TAU);ctx.stroke();
// Pizza's long-lived oven pulses reach 430 world units. A stable outer
// contour makes later hits readable after the 12-frame launch warning fades.
if(f.mode==="pizza"){
 ctx.globalAlpha=.26*fade;
 ctx.strokeStyle="#ffbf74";ctx.lineWidth=1.5;
 ctx.setLineDash([12,16]);ctx.beginPath();
 ctx.arc(x,y,SUPREME_LAUNCH_RADII.pizza,0,TAU);ctx.stroke();
 ctx.setLineDash([]);
}

if(f.mode==="kilo"){
  for(let i=0;i<8;i++){const a=i*TAU/8+t*.018;const rr=R*.78;ctx.save();ctx.translate(x+Math.cos(a)*rr,y+Math.sin(a)*rr);ctx.rotate(a);ctx.beginPath();ctx.ellipse(0,0,5,14,0,0,TAU);ctx.stroke();ctx.restore();}
}else if(f.mode==="stitcho"){
  ctx.setLineDash([12,8]);for(let i=0;i<3;i++){ctx.beginPath();ctx.arc(x,y,R*(.5+i*.22),t*.02+i,-t*.025+i+Math.PI*1.3);ctx.stroke();}ctx.setLineDash([]);
}else if(f.mode==="chispin"){
  for(let i=0;i<6;i++){const a=i*TAU/6+t*.028;const orbit=R*(.61+.07*Math.sin(t*.065+i));const nx=x+Math.cos(a)*orbit,ny=y+Math.sin(a)*orbit*.72;ctx.globalAlpha=(.38+.28*Math.sin(t*.09+i)**2)*fade;ctx.strokeStyle=i%2?"#bd83ff":"#fff5a3";ctx.lineWidth=i%2?2.2:1.6;ctx.beginPath();ctx.arc(nx,ny,3.2+(i%3),0,TAU);ctx.stroke();if(i%2===0)zig(ctx,x,y,nx,ny,8,4,"#fff5a3",2);zig(ctx,nx,ny,x+Math.cos(a)*R*1.13,y+Math.sin(a)*R*.82,8,3,f.color,1.5);}ctx.globalAlpha=.26*fade;ctx.strokeStyle="#bd83ff";ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y,R*.70,R*.49,-.08,0,TAU);ctx.stroke();
}else if(f.mode==="cat"){
  ctx.fillStyle="rgba(2,3,12,.72)";ctx.globalAlpha=.5*fade;ctx.beginPath();ctx.arc(x,y,R*.62,0,TAU);ctx.fill();ctx.globalAlpha=.8*fade;ctx.strokeStyle="#ffb6e4";ctx.beginPath();ctx.arc(x+R*.18,y-R*.08,R*.56,.4,5.6);ctx.stroke();for(let i=0;i<9;i++){const a=i*TAU/9+t*.013;const rr=R*(.5+.13*Math.sin(t*.025+i));const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr*.7;ctx.globalAlpha=(.25+.26*Math.sin(t*.06+i)**2)*fade;ctx.strokeStyle=i%2?"#e0bdff":"#ffe5a0";ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(px-4,py-3);ctx.lineTo(px,py+2);ctx.lineTo(px+4,py-3);ctx.stroke();}ctx.globalAlpha=.55*fade;ctx.strokeStyle="#d6b0ff";ctx.lineWidth=1.4;ctx.beginPath();ctx.ellipse(x,y,R*.77,R*.46,t*.004,0,TAU);ctx.stroke();
}else if(f.mode==="dragon"){
  for(let i=0;i<7;i++){const a=i*TAU/7+t*.025;const rr=R*(.45+(i%2)*.3);ctx.fillStyle=i%2?"#fff3b0":f.color;ctx.globalAlpha=.55*fade;ctx.beginPath();ctx.arc(x+Math.cos(a)*rr,y+Math.sin(a)*rr,3+(i%3),0,TAU);ctx.fill();}
}else if(f.mode==="dino"){
  ctx.globalAlpha=.6*fade;for(let i=-3;i<=3;i++){ctx.beginPath();ctx.moveTo(x+i*28,y+42);ctx.lineTo(x+i*32,y+42-(22+((i*i+3)%4)*8));ctx.stroke();}
}else if(f.mode==="frita"){
  ctx.globalAlpha=.55*fade;for(let i=-4;i<=4;i++){const xx=x+i*22;ctx.beginPath();ctx.moveTo(xx,y+34);ctx.quadraticCurveTo(xx+8*Math.sin(t*.1+i),y-34,xx,y-72);ctx.stroke();}
}else if(f.mode==="pizza"){
  // V370 Pizza: thick cheese wave + rising pepperoni so the 2.5 s oven reads.
  ctx.globalAlpha=.5*fade;ctx.fillStyle="#ffcc48";ctx.beginPath();ctx.ellipse(x,y+38,R*pulse*.9,10,0,0,TAU);ctx.fill();
  ctx.globalAlpha=.85*fade;ctx.strokeStyle="#ff8a2a";ctx.lineWidth=5;ctx.beginPath();ctx.arc(x,y,R*pulse,0,TAU);ctx.stroke();ctx.lineWidth=2.2;ctx.strokeStyle=f.color;
  for(let i=0;i<8;i++){const ph=(t*.018+i*.37)%1,px=x+Math.cos(i*2.4)*R*.8,py=y+40-ph*120;ctx.globalAlpha=(1-ph)*.9*fade;ctx.fillStyle="#c8322a";ctx.beginPath();ctx.arc(px,py,5,0,TAU);ctx.fill();}
  ctx.globalAlpha=.65*fade;ctx.beginPath();ctx.moveTo(x,y-R*.75);ctx.lineTo(x+R*.7,y+R*.48);ctx.lineTo(x-R*.7,y+R*.48);ctx.closePath();ctx.stroke();for(let i=0;i<5;i++){const a=i*TAU/5+t*.015;ctx.beginPath();ctx.arc(x+Math.cos(a)*R*.42,y+Math.sin(a)*R*.34,6,0,TAU);ctx.stroke();}
}else if(f.mode==="yomi"){
  // Neural field: rune circle + node lattice; the drawn radius matches the 390 px pulse.
  drawYomiRuneCircle(ctx,x,y,R,10,t,"#4ff0c8",.6*fade,!!g?.reduceMotion);
  ctx.globalAlpha=.35*fade;ctx.strokeStyle="#4ff0c8";ctx.lineWidth=1;
  for(let i=0;i<7;i++){const a=i*TAU/7,b=(i+3)*TAU/7;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*R*.55,y+Math.sin(a)*R*.55);ctx.lineTo(x+Math.cos(b)*R*.55,y+Math.sin(b)*R*.55);ctx.stroke();}
  for(let i=0;i<7;i++){const a=i*TAU/7;ctx.globalAlpha=.8*fade;ctx.fillStyle=i%2?"#ffd56b":"#4ff0c8";ctx.fillRect(x+Math.cos(a)*R*.55-3,y+Math.sin(a)*R*.55-3,6,6);}
 }else if(f.mode==="cuerno"){
  drawCuernoAuroraDome(ctx,f,cam,t,g);
  ctx.globalCompositeOperation="source-over";
  ctx.globalAlpha=1;
  drawCuernoDream(ctx,x,y+16,R*1.4,u,{form:(f.evo||0)+1,reduced:!!g.reduceMotion});
  drawAuroraDreamTargets(ctx,f,cam,t,g);
}
ctx.restore();
},
assist(ctx, f, cam, t) {
const def=ROSTER.find((item)=>item.id===f.heroId);
if(!def)return;
const age=f.max-f.life;
const alpha=Math.min(1,age/10,f.life/14)*.78;
const x=f.x-cam.x,y=f.y-cam.y;
ctx.save();
ctx.globalCompositeOperation="lighter";
glow(ctx,x,y+18,52,f.color,alpha*.28);
ctx.globalCompositeOperation="source-over";
ctx.globalAlpha=alpha;
const form=(def.forms&&def.forms[4])||{};
const dummy={
  ...def,id:def.id,evo:4,color:form.color||def.color,
  x:-16,y:-38,w:32,h:38,facing:f.facing||1,grounded:false,
  vx:(f.facing||1)*3,vy:0,melee:(age%24>9&&age%24<18)?8:0,
  visualScale:1.12,invuln:1
};
ctx.translate(x,y+38);
drawCharacter(ctx,dummy,{x:0,y:0},t*1.3);
ctx.globalAlpha=alpha*.55;
ctx.strokeStyle=f.color;ctx.lineWidth=1.5;
ctx.beginPath();ctx.arc(0,-22,34+Math.sin(t*.15)*4,0,TAU);ctx.stroke();
ctx.restore();
},
note(ctx, f, cam) {
const x = f.x - cam.x, y = f.y - cam.y;
glow(ctx, x, y, f.r * 2.2, f.color, 0.55);
ctx.translate(x, y);
ctx.rotate(f.rot);
drawNoteGlyph(ctx, f.r / 11, f.color);
},
ripple(ctx, f, cam) {
const k = 1 - f.life / 14;
ctx.globalAlpha = 1 - k;
ctx.strokeStyle = f.color;
ctx.lineWidth = 3;
ctx.beginPath();
ctx.ellipse(f.x - cam.x, f.y - cam.y, 6 + k * 26, 2 + k * 6, 0, 0, TAU);
ctx.stroke();
},
hula(ctx, f, cam, t, g, p) {
// The six petals sit on the actual radial field, clear of Kilo's silhouette.
// They describe the temporary attack/reflection range, not sustained flight.
const x = cx(p) - cam.x, y = cy(p) - cam.y;
const k = Math.min(1, f.life / 10);
const beat = Math.floor((f.age || 0)/24)%3;
for (const side of [-1,1]) for (let i = 0; i < 3; i++) {
  const dy = (i-1)*f.r*.55, dx = Math.sqrt(Math.max(0,f.r*f.r-dy*dy));
  ctx.save();
  ctx.globalAlpha = (i===beat?.9:.55)*k;
  ctx.translate(x+side*dx,y+dy);
  ctx.rotate(side*(i-1)*.5);
  ctx.fillStyle = i===beat ? "#fff0b7" : "#efb7bd";
  ctx.beginPath();
  ctx.ellipse(0,0,5,2.5,side*.4,0,TAU);
  ctx.fill();
  ctx.strokeStyle='#fff5d6';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(3,0);ctx.stroke();
  ctx.restore();
}
},
supreme(ctx, f, cam, t) {
const x = f.x - cam.x, y = f.y - cam.y;
const k = f.life / f.max;
const r = (1 - k) * 300;
const name = f.name || "";
ctx.globalCompositeOperation = "lighter";
ctx.globalAlpha = Math.min(1, k * 1.2);
ctx.strokeStyle = f.color;
ctx.fillStyle = f.color;
ctx.lineWidth = 8 * k + 2;
ctx.beginPath();
ctx.arc(x, y, r, 0, TAU);
ctx.stroke();
if (f.identity === "bloom") {
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, 10, 22, a, 0, TAU);
    ctx.stroke();
  }
} else if (f.identity === "rift") {
  for (let i = 0; i < 6; i++) ctx.strokeRect(x - r + i * 20, y - r * 0.2, 14, r * 0.4);
} else if (f.identity === "chain") {
  ctx.beginPath();
  ctx.moveTo(x - r, y);
  ctx.lineTo(x - r * 0.2, y - 30);
  ctx.lineTo(x, y + 10);
  ctx.lineTo(x + r, y - 20);
  ctx.stroke();
} else if (f.identity === "eclipse") {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.55, 0.4, 5.4);
  ctx.stroke();
} else if (f.identity === "nova") {
  ctx.beginPath();
  ctx.arc(x, y, r * 0.35, 0, TAU);
  ctx.fill();
} else if (f.identity === "quake") {
  ctx.beginPath();
  ctx.ellipse(x, y + 20, r, 18, 0, 0, TAU);
  ctx.stroke();
} else if (f.identity === "crisp") {
  for (let i = 0; i < 9; i++) {
    ctx.beginPath();
    ctx.moveTo(x - r + i * (r * 2 / 8), y + 10);
    ctx.lineTo(x - r + i * (r * 2 / 8), y - 40 - (i % 2) * 16);
    ctx.stroke();
  }
} else if (f.identity === "volcano") {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.7, y + 20);
  ctx.lineTo(x - r * 0.5, y + 20);
  ctx.closePath();
  ctx.stroke();
} else if (f.identity === "maw") {
  // Yomi IA: a compiled rune circle instead of the old maw.
  drawYomiRuneCircle(ctx, x, y, r * 0.7, 8, t, "#4ff0c8", 0.85, false);
} else {
  ctx.beginPath();
  ctx.arc(x, y - 10, r * 0.8, 0.3, Math.PI - 0.3);
  ctx.stroke();
}
ctx.fillStyle = "#fff";
ctx.font = "800 22px Outfit,sans-serif";
ctx.textAlign = "center";
ctx.fillText(name, x, y - r - 16);
},
ohana(ctx, f, cam, t, g, p) {
const cxK = p ? (p.x + p.w * 0.5 - cam.x) : (f.x - cam.x);
const cyK = p ? (p.y + p.h * 0.5 - cam.y) : (f.y - cam.y);
const k = Math.min(1, f.life / 24);
ctx.save();
// Orbiting celestial solar halo centered strictly on Kilo
const time = g?.reduceMotion ? 0 : t;
const rx = f.r, ry = f.r * 0.46;

// Subtle radial orbital stardust ring
ctx.save();
ctx.lineWidth = 2;
for (let i = 0; i < 4; i++) {
  const arcA = i * Math.PI / 2 + time * 0.025;
  ctx.globalAlpha = 0.32 * k;
  ctx.strokeStyle = i % 2 ? "#ffd36a" : "#ff9d54";
  ctx.beginPath();
  ctx.ellipse(cxK, cyK, rx, ry, 0, arcA, arcA + 1.15);
  ctx.stroke();
}
ctx.restore();

// Sort spirits so back spirits draw before front spirits
const spirits = [];
for (let i = 0; i < f.n; i++) {
  const a = i / f.n * TAU + (g?.reduceMotion ? 0 : time * 0.045);
  const px = cxK + Math.cos(a) * rx, py = cyK + Math.sin(a) * ry;
  spirits.push({ a, px, py, sinA: Math.sin(a), i });
}
spirits.sort((a, b) => a.sinA - b.sinA);

for (const sp of spirits) {
  const depth = (sp.sinA + 1) * 0.5; // 0 (back) to 1 (front)
  const sc = 0.78 + depth * 0.42;
  const alpha = (0.6 + depth * 0.4) * k;
  const wingFlutter = Math.sin(time * 0.38 + sp.i * 1.5) * 4.5;

  ctx.save();
  ctx.translate(sp.px, sp.py);
  ctx.scale(sc, sc);
  ctx.globalAlpha = alpha;

  // Luminous outer aura
  ctx.fillStyle = depth > 0.5 ? "rgba(255,220,110,0.36)" : "rgba(255,180,80,0.22)";
  ctx.beginPath();
  ctx.arc(0, 0, 17, 0, TAU);
  ctx.fill();

  // Celestial fluttering fairy/solar wings
  ctx.fillStyle = "#fffce6";
  ctx.strokeStyle = "#e8b04a";
  ctx.lineWidth = 1.2;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 3, -1);
    ctx.quadraticCurveTo(side * (15 + wingFlutter), -15, side * (11 + wingFlutter * 0.5), 3);
    ctx.quadraticCurveTo(side * 5, 3, side * 3, -1);
    ctx.fill();
    ctx.stroke();
  }

  // Floating starlight ribbon wisp tail
  const tailSway = Math.sin(time * 0.2 + sp.i) * 3;
  ctx.strokeStyle = "#ffa533";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 6);
  ctx.quadraticCurveTo(tailSway * 1.2, 13, tailSway * 2, 19);
  ctx.stroke();
  ctx.strokeStyle = "#ffe885";
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Ultra-cute round star-wisp body
  ctx.fillStyle = "#ffdb5c";
  ctx.strokeStyle = "#c97824";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 8.5, 0, TAU);
  ctx.fill();
  ctx.stroke();

  // Inner warm glow core
  ctx.fillStyle = "#fffbee";
  ctx.beginPath();
  ctx.arc(0, -1, 5.2, 0, TAU);
  ctx.fill();

  // Rosy blush cheeks (ultra-kawaii)
  ctx.fillStyle = "rgba(255,130,150,0.6)";
  ctx.beginPath();
  ctx.arc(-4.5, 2, 1.8, 0, TAU);
  ctx.arc(4.5, 2, 1.8, 0, TAU);
  ctx.fill();

  // Cheerful starlight eyes with sparkle highlights
  ctx.fillStyle = "#3d1f05";
  ctx.beginPath();
  ctx.arc(-2.6, -1.2, 1.4, 0, TAU);
  ctx.arc(2.6, -1.2, 1.4, 0, TAU);
  ctx.fill();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(-2.2, -1.8, 0.65, 0, TAU);
  ctx.arc(3.0, -1.8, 0.65, 0, TAU);
  ctx.fill();

  // Sweet gentle smile
  ctx.strokeStyle = "#5a2608";
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 1.8, 2, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Crest golden star crown
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(0, -8.8, 1.8, 0, TAU);
  ctx.fill();

  ctx.restore();
}

// Spectacular solar lightning strikes on impacts
for (const impact of f.impacts || []) {
  const tx = impact.x - cam.x, ty = impact.y - cam.y;
  const impK = impact.life / 12 * k;
  
  // Find nearest spirit origin to shoot lightning from
  let bestX = cxK, bestY = cyK, minD = Infinity;
  for (const sp of spirits) {
    const d = Math.hypot(sp.px - tx, sp.py - ty);
    if (d < minD) { minD = d; bestX = sp.px; bestY = sp.py; }
  }

  // 7-point branched electric thunderbolt
  const dx = tx - bestX, dy = ty - bestY;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len, ny = dx / len;
  const pts = [[bestX, bestY]];
  for (let step = 1; step <= 5; step++) {
    const frac = step / 6;
    const jag = ((step % 2 === 1 ? 1 : -1) * (14 + (step * 3) % 7)) * (1 - Math.abs(frac - 0.5) * 1.3);
    pts.push([bestX + dx * frac + nx * jag, bestY + dy * frac + ny * jag]);
  }
  pts.push([tx, ty]);

  // Layer 1: Wide neon solar glow
  ctx.save();
  ctx.globalAlpha = 0.55 * impK;
  ctx.strokeStyle = "#ff7b00";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  pts.forEach(([px, py], idx) => idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
  ctx.stroke();

  // Layer 2: Radiant golden lightning
  ctx.globalAlpha = 0.9 * impK;
  ctx.strokeStyle = "#ffe742";
  ctx.lineWidth = 4;
  ctx.stroke();

  // Layer 3: Blinding pure white lightning core
  ctx.globalAlpha = 1.0 * impK;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Secondary fork branch
  if (pts.length > 4) {
    const [fx, fy] = pts[2];
    ctx.strokeStyle = "#ffe266";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + nx * 14 + dx * 0.15, fy + ny * 14 + dy * 0.15);
    ctx.stroke();
  }

  // Target impact starburst & particle shock
  const burstR = (1 - impact.life / 12) * 26 + 8;
  ctx.globalAlpha = 0.8 * impK;
  ctx.strokeStyle = "#ffe785";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(tx, ty, burstR, 0, TAU);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  for (let s = 0; s < 8; s++) {
    const sa = s * Math.PI / 4 + time * 0.1;
    const sr = s % 2 === 0 ? burstR * 0.7 : burstR * 0.3;
    const sx = tx + Math.cos(sa) * sr, sy = ty + Math.sin(sa) * sr;
    if (s === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
ctx.restore();
},
chain(ctx,f,cam,t,g){drawChispaChain(ctx,f,cam,t,!!g?.reduceMotion);},
trail(ctx,f,cam,t,g){drawChispaTrail(ctx,f,cam,t,!!g?.reduceMotion);},
storm(ctx,f,cam,t,g){drawChispaStorm(ctx,f,cam,t,!!g?.reduceMotion);},

yarn(ctx, f, cam, t, g, p) {
if(g?.roomDef?.michiSanctuary){drawSanctuaryYarn(ctx,f,cam,t,!!g.reduceMotion);return;}
const x=f.x-cam.x,y=f.y-cam.y,dir=Math.sign(f.vx)||1,reduced=!!g?.reduceMotion;
const rot=reduced?0:(t*0.12*dir);
ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
// Trailing cosmic starlight wool ribbon
ctx.lineCap='round';ctx.lineJoin='round';
for(let i=0;i<4;i++){
  const trailFrac=(i+1)/4;
  ctx.globalAlpha=(0.2+trailFrac*0.25);
  ctx.strokeStyle=i%2?'#d7bbff':'#ffc4ec';
  ctx.lineWidth=Math.max(1.5,4-i*0.7);
  ctx.beginPath();
  const tx=-f.r*(1.2+i*0.6),ty=(Math.sin((reduced?0:t*0.2)+i)*6);
  ctx.moveTo(tx,ty);
  ctx.quadraticCurveTo(-f.r*0.6,ty*0.5,0,0);
  ctx.stroke();
  // Tiny stardust knots along the thread
  ctx.fillStyle='#ffffff';
  ctx.beginPath();ctx.arc(tx,ty,1.5,0,TAU);ctx.fill();
}
// Outer gentle fairy wool glow
ctx.globalAlpha=0.28;
ctx.fillStyle='#e8b6ff';
ctx.beginPath();ctx.arc(0,0,f.r*1.15,0,TAU);ctx.fill();
// Volumetric lunar yarn sphere base
ctx.globalAlpha=1;
ctx.fillStyle='#fcedf8';
ctx.strokeStyle='#7a5598';
ctx.lineWidth=1.8;
ctx.beginPath();ctx.arc(0,0,f.r*0.9,0,TAU);ctx.fill();ctx.stroke();
// Winding starlight yarn loops spiraling around the core
ctx.save();
ctx.rotate(rot);
const strandCols=['#d8a2ec','#ffb4d9','#aae5f7','#ffe49e'];
for(let s=0;s<4;s++){
  const ang=s*Math.PI*0.5;
  ctx.strokeStyle=strandCols[s];
  ctx.lineWidth=2.2;
  ctx.beginPath();
  ctx.ellipse(0,0,f.r*0.82,f.r*0.48,ang,0,TAU);
  ctx.stroke();
}
// Central soft wool swirl
ctx.fillStyle='#d89cd8';
ctx.beginPath();ctx.ellipse(0,0,f.r*0.35,f.r*0.35,0,0,TAU);ctx.fill();
ctx.fillStyle='#ffffff';
ctx.beginPath();ctx.arc(-f.r*0.25,-f.r*0.25,f.r*0.16,0,TAU);ctx.fill();
ctx.restore();
// Playful kitten-ear yarn tufts on top
ctx.fillStyle='#ffbfe8';ctx.strokeStyle='#7a5598';ctx.lineWidth=1.4;
for(const side of [-1,1]){
  ctx.beginPath();
  ctx.moveTo(side*f.r*0.3,-f.r*0.7);
  ctx.quadraticCurveTo(side*f.r*0.7,-f.r*1.2,side*f.r*0.65,-f.r*0.6);
  ctx.closePath();
  ctx.fill();ctx.stroke();
}
ctx.restore();
},
purr(ctx, f, cam, t, g, p) {
if(g?.roomDef?.michiSanctuary){drawSanctuaryPurr(ctx,f,cam,t,p);return;}
const x = cx(p) - cam.x, y = cy(p) - cam.y;
const u = 1 - f.life / (f.max || 72);
const rad = Math.min(f.R, 36 + u * f.R);
const reduced = !!g?.reduceMotion;
ctx.save();
ctx.lineCap = "round";
ctx.lineJoin = "round";
// Outer celestial harmonic resonance glow
ctx.globalCompositeOperation = "lighter";
ctx.globalAlpha = 0.22 * (1 - u * 0.4);
ctx.fillStyle = "#ffb6e4";
ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
// Concentric oceanic harmonic rings: outer, mid, inner
const ringConfigs = [
  { r: rad, w: 4.2, col: "#ffffff", a: 0.95 * (1 - u * 0.3) },
  { r: rad * 0.76, w: 6.5, col: "#7ef0e5", a: 0.65 * (1 - u * 0.25) },
  { r: rad * 0.52, w: 8.5, col: "#ffb0d8", a: 0.45 * (1 - u * 0.2) },
  { r: rad * 0.28, w: 10, col: "#fff0a8", a: 0.35 * (1 - u * 0.15) }
];
for (const rc of ringConfigs) {
  ctx.globalAlpha = rc.a;
  ctx.lineWidth = rc.w;
  ctx.strokeStyle = rc.col;
  ctx.beginPath(); ctx.arc(x, y, Math.max(1, rc.r), 0, TAU); ctx.stroke();
}
// Floating celestial heart stars orbiting the harmonic wave
ctx.globalAlpha = 0.92 * (1 - u * 0.35);
const n = 8;
const spin = reduced ? 0 : t * 0.035;
for (let i = 0; i < n; i++) {
  const a = (i / n) * TAU + spin;
  const hx = x + Math.cos(a) * rad * 0.92;
  const hy = y + Math.sin(a) * rad * 0.92;
  ctx.fillStyle = i % 2 === 0 ? "#ffd0ee" : "#cbf1f7";
  // Sweet gentle heart shape
  ctx.beginPath();
  ctx.moveTo(hx, hy + 5);
  ctx.bezierCurveTo(hx - 7, hy - 2, hx - 5, hy - 8, hx, hy - 3);
  ctx.bezierCurveTo(hx + 5, hy - 8, hx + 7, hy - 2, hx, hy + 5);
  ctx.fill();
  // Star twinkle highlight at center
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(hx, hy - 1, 1.3, 0, TAU); ctx.fill();
}
// Inner harmonic wave vibration ripples
if (!reduced) {
  ctx.globalAlpha = 0.4 * (1 - u);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.6;
  for (let w = 0; w < 3; w++) {
    const wr = rad * (0.35 + w * 0.22);
    ctx.beginPath();
    ctx.ellipse(x, y, wr, wr * 0.88, t * 0.05 + w, 0, TAU);
    ctx.stroke();
  }
}
ctx.restore();
},
zzz(ctx, f, cam, t) {
ctx.font = "800 14px Outfit,sans-serif";
ctx.textAlign = "center";
ctx.lineWidth = 3;
ctx.strokeStyle = "rgba(60,20,60,.7)";
ctx.fillStyle = "#ffd0ee";
for (const e of f.list) {
  const x = cx(e) - cam.x, y = e.y - cam.y - 8;
  for (let i = 0; i < 3; i++) {
    const ph = ((t * 0.02 + i / 3) % 1);
    ctx.globalAlpha = Math.sin(ph * Math.PI);
    const zx = x + 6 + ph * 14 + Math.sin(ph * 6) * 3, zy = y - ph * 26;
    ctx.font = "800 " + (10 + ph * 8 | 0) + "px Outfit,sans-serif";
    ctx.strokeText("z", zx, zy);
    ctx.fillText("z", zx, zy);
  }
}
},
wisp: drawWisp,
breath(ctx, f, cam, t) {
if (f.x == null) return;
const x = f.x - cam.x, y = f.y - cam.y;
const k = Math.min(1, f.life / 6, f.age / 3);
ctx.globalCompositeOperation = "lighter";
const n = 16;
for (let i = n; i >= 0; i--) {
  const u = i / n;
  const px = x + f.f * u * f.len;
  const py = y + Math.sin(t * 0.7 + i * 1.3) * u * 9;
  const r = 5 + u * (18 + f.len * 0.08);
  ctx.globalAlpha = (0.55 - u * 0.3) * k;
  ctx.fillStyle = u < 0.25 ? "#fff3b0" : u < 0.55 ? "#ffb347" : u < 0.8 ? "#ff6a2a" : "#d8301a";
  ctx.beginPath();
  const jitter = 0.85 + 0.3 * deterministicUnit(f.age * 3.17 + i * 7.13 + f.len * 0.019);
  ctx.arc(px, py, r * jitter, 0, TAU);
  ctx.fill();
}
 // The J attack has a visible little fireball at the cone's advancing tip.
 // It is presentation only: existing cone damage and cooldown are unchanged.
 const reach = Math.min(1, Math.max(.05, (f.age - 1) / 10));
 const bx = x + f.f * f.len * (.22 + .75 * reach);
 const by = y + Math.sin(t * .25) * 4;
 ctx.globalAlpha = .92 * k;
 ctx.fillStyle = "#ff6526";
 ctx.beginPath(); ctx.arc(bx, by, 11 + Math.min(5, f.len * .015), 0, TAU); ctx.fill();
 ctx.fillStyle = "#fff3ae";
 ctx.beginPath(); ctx.arc(bx - f.f * 3, by - 2, 6.5, 0, TAU); ctx.fill();
ctx.globalCompositeOperation = "source-over";
},
gust(ctx, f, cam, t) {
const k = 1 - f.life / 24;
const x = f.x - cam.x, y = f.y - cam.y;
ctx.save();
ctx.lineCap = "round";
ctx.lineJoin = "round";
// Outer aerodynamic pressure wave
for (let i = 0; i < 4; i++) {
  const d = 26 + k * 210 + i * 36;
  const alpha = (1 - k) * (1 - i * 0.18);
  ctx.globalAlpha = Math.max(0, alpha * 0.45);
  ctx.strokeStyle = i === 0 ? "#ffd36a" : i === 1 ? "#ffffff" : "#7ef0e5";
  ctx.lineWidth = Math.max(1.5, 6 - i * 1.2);
  ctx.beginPath();
  ctx.arc(x + f.f * (d - 40), y, 42 + i * 14, f.f > 0 ? -0.85 : Math.PI - 0.85, f.f > 0 ? 0.85 : Math.PI + 0.85);
  ctx.stroke();
  // Swirling vortices at wingtip edges
  ctx.globalAlpha = Math.max(0, alpha * 0.75);
  const sx = x + f.f * d * 0.82, sy = y - 26 + i * 18;
  ctx.beginPath();
  ctx.arc(sx, sy, 7 + i * 2, f.f > 0 ? 0.2 : Math.PI + 0.2, f.f > 0 ? TAU * 0.82 : Math.PI + TAU * 0.82);
  ctx.stroke();
}
// Upward dragon thermal wind streamers
ctx.strokeStyle = "#fff6cf";
ctx.lineWidth = 2.2;
for (let i = -3; i <= 3; i++) {
  const streamK = ((t * 0.15 + i * 0.3) % 1 + 1) % 1;
  ctx.globalAlpha = (1 - k) * (1 - streamK) * 0.7;
  const sx = x + i * 12 + f.f * k * 40;
  const sy = y + 25 + streamK * 45;
  ctx.beginPath();
  ctx.moveTo(sx, sy);
  ctx.quadraticCurveTo(sx + f.f * 8, sy - 14, sx + f.f * 14, sy - 28);
  ctx.stroke();
}
ctx.restore();
},
meteor(ctx, f, cam) {
const x = f.x - cam.x, y = f.y - cam.y;
if(f.landing){const left=f.landing.frames-Math.max(0,f.age-f.forecastRead);if(left>0&&left<=26)drawAttackWindow(ctx,{x:f.landing.x-cam.x,y:f.landing.y-cam.y,halfWidth:f.R,color:f.dino?'#b9f890':'#ff9e64',remaining:left,total:26});}
const len = 78;
const d = Math.hypot(f.vx, f.vy) || 1;
const gx = x - (f.vx / d) * len, gy = y - (f.vy / d) * len;
ctx.save();
ctx.lineCap = "round";
ctx.lineJoin = "round";
// Volumetric infernal flame trail (4 layered gradient segments)
const trailCols = f.dino
  ? ["#2a401c", "#5e9438", "#a6f05e", "#fffdb5"]
  : ["#8a1a0c", "#e64a19", "#ff9800", "#fff3a8"];
for (let i = 0; i < 4; i++) {
  const a0 = i / 4, a1 = (i + 1) / 4;
  ctx.globalAlpha = 0.28 + i * 0.22;
  ctx.strokeStyle = trailCols[i];
  ctx.lineWidth = f.r * (1.1 + (3 - i) * 0.38);
  ctx.beginPath();
  ctx.moveTo(gx + (x - gx) * a0, gy + (y - gy) * a0);
  ctx.lineTo(gx + (x - gx) * a1, gy + (y - gy) * a1);
  ctx.stroke();
}
// Outer plasma mantle aura
ctx.globalAlpha = 0.35;
ctx.fillStyle = f.dino ? "#b9f890" : "#ff5722";
ctx.beginPath(); ctx.arc(x, y, f.r * 2.8, 0, TAU); ctx.fill();
ctx.globalAlpha = 0.65;
ctx.fillStyle = f.dino ? "#e6ff94" : "#ffb74d";
ctx.beginPath(); ctx.arc(x, y, f.r * 1.8, 0, TAU); ctx.fill();
// Molten asteroid rock core with craggy basalt facets
ctx.save();
ctx.translate(x, y);
ctx.rotate(f.rot);
ctx.globalAlpha = 1;
ctx.fillStyle = f.dino ? "#35482a" : "#3d140a";
ctx.beginPath();
for (let i = 0; i < 8; i++) {
  const a = (i / 8) * TAU, rr = f.r * (0.82 + ((i * 37) % 6) / 14);
  if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
}
ctx.closePath(); ctx.fill();
ctx.strokeStyle = f.dino ? "#8bb862" : "#943b18";
ctx.lineWidth = 2.2;
ctx.stroke();
// Incandescent glowing magma fissures inside the rock
ctx.strokeStyle = f.dino ? "#f4ffae" : "#ffe066";
ctx.lineWidth = 2.4;
ctx.beginPath();
ctx.moveTo(-f.r * 0.5, -f.r * 0.2); ctx.lineTo(-f.r * 0.1, f.r * 0.15);
ctx.lineTo(f.r * 0.45, -f.r * 0.1); ctx.stroke();
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.moveTo(-f.r * 0.3, -f.r * 0.1); ctx.lineTo(-f.r * 0.05, f.r * 0.1);
ctx.lineTo(f.r * 0.3, -f.r * 0.05); ctx.stroke();
ctx.restore();
ctx.restore();
},
blast(ctx, f, cam) {
const k = 1 - f.life / 16;
const x = f.x - cam.x, y = f.y - cam.y;
glow(ctx, x, y, f.R * (0.6 + k * 0.6), "#ffb347", 0.8 * (1 - k));
ctx.globalAlpha = 1 - k;
ctx.strokeStyle = f.color;
ctx.lineWidth = 6 * (1 - k) + 1;
ctx.beginPath(); ctx.arc(x, y, f.R * (0.3 + k * 0.8), 0, TAU); ctx.stroke();
},
quake(ctx, f, cam) {
ctx.save();
ctx.lineCap = "round";
ctx.lineJoin = "round";
// Craggy fossil monoliths bursting through the earth
for (const s of f.spikes) {
  const u = s.life / 26;
  const hh = s.h * Math.sin(Math.min(1, (1 - u) * 4) * Math.PI / 2) * Math.min(1, u * 3);
  const x = s.x - cam.x, y = s.y - cam.y;
  // Shaded back facet
  ctx.fillStyle = "#3e2d1d";
  ctx.beginPath();
  ctx.moveTo(x - 11, y + 2);
  ctx.lineTo(x + s.lean * hh, y - hh);
  ctx.lineTo(x + 11, y + 2);
  ctx.closePath();
  ctx.fill();
  // Main sandstone body
  ctx.fillStyle = "#8a6638";
  ctx.beginPath();
  ctx.moveTo(x - 9, y + 2);
  ctx.lineTo(x + s.lean * hh, y - hh);
  ctx.lineTo(x + 4, y + 2);
  ctx.closePath();
  ctx.fill();
  // Sunlit limestone ridge highlight
  ctx.fillStyle = "#dfc698";
  ctx.beginPath();
  ctx.moveTo(x - 2, y + 1);
  ctx.lineTo(x + s.lean * hh, y - hh);
  ctx.lineTo(x + 4, y + 1);
  ctx.closePath();
  ctx.fill();
  // Ridge crest accent line
  ctx.strokeStyle = "#fff2cb";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + 1, y);
  ctx.lineTo(x + s.lean * hh, y - hh);
  ctx.stroke();
}
// Jagged ground fracture fissures
ctx.strokeStyle = "rgba(42,22,6,0.92)";
ctx.lineWidth = 2.4;
for (const fr of f.fronts) {
  const x0 = f.ox - cam.x, x1 = fr.x - cam.x, y = fr.y - cam.y + 3;
  ctx.beginPath();
  ctx.moveTo(x0, y);
  const n = Math.max(1, Math.abs(x1 - x0) / 16 | 0);
  for (let i = 1; i <= n; i++) {
    const frac = i / n;
    const jag = ((i * 7) % 5) - 2;
    ctx.lineTo(x0 + (x1 - x0) * frac, y + jag);
  }
  ctx.stroke();
  if (fr.on) {
    glow(ctx, x1, y - 6, 32, "#ffd566", 0.65);
    glow(ctx, x1, y - 6, 14, "#ffffff", 0.85);
  }
}
ctx.restore();
},
muzzle(ctx, f, cam, t, g, p) {
const h = hand(p);
const k = f.life / 8;
const x = h.x - cam.x, y = h.y - cam.y;
ctx.translate(x, y);
ctx.scale(p.facing, 1);
ctx.globalAlpha = k;
ctx.fillStyle = "rgba(255,248,224,.55)";
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.arc(0, 0, 60 * (1.2 - k * 0.4), -0.42, 0.42);
ctx.closePath();
ctx.fill();
glow(ctx, 6, 0, 18, "#ffffff", k);
},
blob(ctx, f, cam) {
const x = f.x - cam.x, y = f.y - cam.y;
ctx.fillStyle = "#d42020";
ctx.beginPath();
ctx.ellipse(x, y, f.r * 1.05, f.r * (1 + Math.min(0.4, Math.abs(f.vy) * 0.03)), Math.atan2(f.vy, f.vx), 0, TAU);
ctx.fill();
ctx.fillStyle = "rgba(255,255,255,.55)";
ctx.beginPath(); ctx.arc(x - f.r * 0.35, y - f.r * 0.35, f.r * 0.3, 0, TAU); ctx.fill();
},
puddle(ctx, f, cam, t) {
const half = (f.w / 2) * f.grow;
const fade = Math.min(1, f.life / 30);
const x = f.x - cam.x, y = f.y - cam.y + 1;
ctx.globalAlpha = fade;
ctx.fillStyle = "#a01414";
ctx.beginPath();
ctx.moveTo(x - half, y);
const n = 10;
for (let i = 0; i <= n; i++) {
  const u = i / n;
  ctx.lineTo(x - half + u * half * 2, y - 5 - Math.sin(u * Math.PI) * 5 - Math.sin(t * 0.1 + i * 1.7) * 1.2);
}
ctx.lineTo(x + half, y + 3);
ctx.lineTo(x - half, y + 3);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#e23b3b";
ctx.beginPath(); ctx.ellipse(x, y - 4, half * 0.85, 4, 0, 0, TAU); ctx.fill();
ctx.fillStyle = "rgba(255,255,255,.5)";
ctx.beginPath(); ctx.ellipse(x - half * 0.35, y - 6, half * 0.22, 1.5, 0, 0, TAU); ctx.fill();
for (let i = 0; i < 3; i++) {
  const ph = (t * 0.03 + i * 0.37) % 1;
  const bx = x + Math.sin(i * 12.9) * half * 0.7;
  ctx.globalAlpha = fade * (1 - ph);
  ctx.strokeStyle = "#ff7a7a";
  ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(bx, y - 6 - ph * 4, 1.5 + ph * 3, 0, TAU); ctx.stroke();
}
},
geyser(ctx, f, cam, t) {
const x = f.x - cam.x, y = f.y - cam.y;
if (f.delay > 0) return;
if (f.warn > 0) {
  ctx.fillStyle = "rgba(90,60,10,.7)";
  ctx.beginPath(); ctx.ellipse(x, y, 16 + (12 - f.warn), 4, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = "#ffd36a";
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x - 8 + i * 8, y - 2 - ((t + i * 5) % 6), 2, 0, TAU); ctx.fill(); }
  return;
}
const h = f.h || 0;
if (h < 2) return;
const gr = ctx.createLinearGradient(0, y - h, 0, y);
gr.addColorStop(0, "rgba(255,245,190,.95)");
gr.addColorStop(0.4, "rgba(255,211,106,.9)");
gr.addColorStop(1, "rgba(200,130,20,.9)");
ctx.fillStyle = gr;
ctx.beginPath();
ctx.moveTo(x - 20, y);
for (let i = 0; i <= 8; i++) { const u = i / 8; ctx.lineTo(x - 12 - Math.sin(t * 0.5 + u * 6) * 3 - (1 - u) * 6, y - u * h); }
ctx.quadraticCurveTo(x, y - h - 16, x + 12, y - h);
for (let i = 8; i >= 0; i--) { const u = i / 8; ctx.lineTo(x + 12 + Math.sin(t * 0.5 + u * 6 + 1) * 3 + (1 - u) * 6, y - u * h); }
ctx.closePath();
ctx.fill();
ctx.fillStyle = "rgba(255,255,255,.55)";
ctx.fillRect(x - 4, y - h + 6, 3, h - 10);
glow(ctx, x, y - h, 30, "#fff0b0", 0.5);
ctx.fillStyle = "#ffd36a";
for (let i = 0; i < 5; i++) {
  const a = -Math.PI / 2 + (i - 2) * 0.5;
  ctx.beginPath(); ctx.arc(x + Math.cos(a) * 20, y - h + Math.sin(a) * 14 - ((t * 2 + i * 7) % 10), 3, 0, TAU); ctx.fill();
}
},
disc(ctx, f, cam) {
const x = f.x - cam.x, y = f.y - cam.y;
// V371 Pizza J: estela de queso elástico detrás del pepperoni.
ctx.strokeStyle = "rgba(255,216,74,.75)"; ctx.lineWidth = f.r * 0.7; ctx.lineCap = "round";
ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x - f.vx * 2.2, y - f.vy * 2.2 + 6, x - f.vx * 4, y - f.vy * 4); ctx.stroke();
ctx.globalAlpha = 0.35; ctx.fillStyle = "#ff7a4a";
ctx.beginPath(); ctx.arc(x, y, f.r * 1.5, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
ctx.translate(x, y);
ctx.rotate(f.rot);
ctx.fillStyle = "#8e1f12";
ctx.beginPath(); ctx.arc(0, 0, f.r, 0, TAU); ctx.fill();
ctx.fillStyle = "#e0402a";
ctx.beginPath(); ctx.arc(0, 0, f.r * 0.86, 0, TAU); ctx.fill();
ctx.fillStyle = "#a82818";
for (const [a, rr] of [[0.3, 0.45], [2.2, 0.5], [4.1, 0.4], [5.4, 0.2], [1.2, 0.15]]) {
  ctx.beginPath(); ctx.arc(Math.cos(a) * f.r * rr, Math.sin(a) * f.r * rr, f.r * 0.14, 0, TAU); ctx.fill();
}
ctx.fillStyle = "rgba(255,255,255,.4)";
ctx.beginPath(); ctx.ellipse(-f.r * 0.3, -f.r * 0.4, f.r * 0.35, f.r * 0.15, -0.5, 0, TAU); ctx.fill();
},
cheese(ctx, f, cam, t, g, p) {
const h = hand(p);
const x0 = h.x - cam.x, y0 = h.y - cam.y;
let x1 = f.ax - cam.x, y1 = f.ay - cam.y;
if (f.miss) { const k = 1 - f.life / 14; x1 = x0 + (x1 - x0) * Math.sin(k * Math.PI); y1 = y0 + (y1 - y0) * Math.sin(k * Math.PI); }
const mx = (x0 + x1) / 2, my = (y0 + y1) / 2 + 14 + Math.sin(t * 0.4) * 6;
ctx.lineCap = "round";
ctx.strokeStyle = "#c89a1a";
ctx.lineWidth = 7;
ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(mx, my, x1, y1); ctx.stroke();
ctx.strokeStyle = "#ffd84a";
ctx.lineWidth = 5;
ctx.stroke();
ctx.strokeStyle = "#fff3a0";
ctx.lineWidth = 1.5;
ctx.stroke();
ctx.fillStyle = "#ffd84a";
for (let i = 1; i < 4; i++) {
  const u = i / 4;
  const bx = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1;
  const by = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1;
  ctx.beginPath(); ctx.ellipse(bx, by + 5 + ((t + i * 4) % 8) * 0.6, 2.2, 3.2, 0, 0, TAU); ctx.fill();
}
ctx.beginPath(); ctx.arc(x1, y1, 6, 0, TAU); ctx.fill();
},
heat(ctx, f, cam, t) {
const x = Number.isFinite(f.x) ? f.x - cam.x : -cam.x;
const y = Number.isFinite(f.y) ? f.y - cam.y : -cam.y;
const life = Number.isFinite(f.life) ? f.life : 0;
const maxLife = Number.isFinite(f.maxLife) && f.maxLife > 0 ? f.maxLife : 38;
const k = Math.max(0, Math.min(1, life / maxLife));
const rawR = Number.isFinite(f.r) ? f.r : 0;
const R = Number.isFinite(f.R) ? Math.max(0, f.R) : 0;
const radius = Math.max(1, rawR || R * Math.min(1, (Number.isFinite(f.age) ? f.age : 0) / 18));
// V371 Pizza L: sin gradiente por frame — aro de calor plano + lenguas de horno.
ctx.fillStyle = "rgba(255,120,30," + 0.16 * k + ")";
ctx.beginPath(); ctx.arc(x, y, radius, 0, TAU); ctx.fill();
ctx.strokeStyle = "rgba(255,80,20," + 0.55 * k + ")"; ctx.lineWidth = 10;
ctx.beginPath(); ctx.arc(x, y, radius - 5, 0, TAU); ctx.stroke();
ctx.fillStyle = "rgba(255,190,70," + 0.7 * k + ")";
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * TAU + t * 0.05, fl = 10 + Math.sin(t * 0.5 + i) * 6;
  const fx = x + Math.cos(a) * radius, fy = y + Math.sin(a) * radius;
  ctx.beginPath(); ctx.moveTo(fx - Math.sin(a) * 6, fy + Math.cos(a) * 6);
  ctx.lineTo(fx + Math.cos(a) * fl, fy + Math.sin(a) * fl);
  ctx.lineTo(fx + Math.sin(a) * 6, fy - Math.cos(a) * 6); ctx.fill();
}
ctx.globalAlpha = k;
ctx.strokeStyle = "#ffcf6a";
ctx.lineWidth = 4;
ctx.beginPath();
for (let i = 0; i <= 48; i++) {
  const a = (i / 48) * TAU;
  const rr = radius + Math.sin(a * 8 + t * 0.6) * 5;
  if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
}
ctx.stroke();
},
slice(ctx, f, cam) {
ctx.translate(f.x - cam.x, f.y - cam.y);
ctx.rotate(f.rot);
drawSlice(ctx, 1);
},
ofuda(ctx, f, cam, t) {
if (f.lantern) {
  const x=f.x-cam.x,y=f.y-cam.y;
  ctx.save();
  for(let i=0;i<f.trail.length;i+=2){
    const k=i/f.trail.length;ctx.globalAlpha=.18+.5*k;ctx.fillStyle=(i/2)%2?"#ffd279":"#ffcb91";
    ctx.fillRect(f.trail[i]-cam.x-2,f.trail[i+1]-cam.y-3,4,6);
  }
  ctx.globalAlpha=1;ctx.translate(x,y);ctx.rotate(Math.sin((t||0)*.2)*.2);
  ctx.fillStyle="#fff5d8";ctx.strokeStyle="#bd704a";ctx.lineWidth=1.6;
  ctx.beginPath();ctx.moveTo(-6,-9);ctx.lineTo(6,-9);ctx.lineTo(6,9);ctx.lineTo(-6,9);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.strokeStyle="#bd704a";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(-3,-4);ctx.lineTo(1,-5);ctx.lineTo(-1,1);ctx.lineTo(3,1);ctx.lineTo(0,6);ctx.stroke();
  ctx.restore();
  return;
}
// J · Ping: a dark data bubble with a coral "?" and a mint pixel trail.
const x=f.x-cam.x,y=f.y-cam.y;
ctx.save();
for(let i=0;i<f.trail.length;i+=2){
  const k=i/f.trail.length;ctx.globalAlpha=.15+.45*k;ctx.fillStyle=(i/2)%2?"#ff7f6e":"#4ff0c8";
  const s=2+3*k;ctx.fillRect(f.trail[i]-cam.x-s/2,f.trail[i+1]-cam.y-s/2,s,s);
}
ctx.globalAlpha=1;ctx.translate(x,y);
ctx.fillStyle="#0d1430";ctx.beginPath();ctx.arc(0,0,10,0,TAU);ctx.fill();
ctx.strokeStyle="#4ff0c8";ctx.lineWidth=2;ctx.stroke();
ctx.globalAlpha=.35;ctx.beginPath();ctx.arc(0,0,14+Math.sin((t||0)*.4)*1.5,0,TAU);ctx.stroke();ctx.globalAlpha=1;
ctx.strokeStyle="#ff7f6e";ctx.lineWidth=2.2;ctx.lineCap="round";ctx.beginPath();
ctx.moveTo(-3,-3);ctx.quadraticCurveTo(-3,-6.5,0,-6.5);ctx.quadraticCurveTo(3.4,-6.5,3.4,-3.6);
ctx.quadraticCurveTo(3.4,-1.4,0,0);ctx.lineTo(0,1.6);ctx.stroke();
ctx.fillStyle="#ff7f6e";ctx.beginPath();ctx.arc(0,4.6,1.3,0,TAU);ctx.fill();
// magic: two code runes orbit the question
for(let i=0;i<2;i++){const a=(t||0)*.18+i*Math.PI;ctx.globalAlpha=.8;yomiRune(ctx,Math.cos(a)*19,Math.sin(a)*11,.6,i*2,i?"#ffd56b":"#4ff0c8");}
ctx.restore();
},
sleeve(ctx, f, cam, t, g, p) {
if (f.lantern) {
  const x=f.x-cam.x,y=f.y-cam.y,k=Math.max(0,Math.min(1,1-f.life/f.max)),r=f.r||0;
  ctx.save();
  ctx.globalAlpha=.10*(1-k);ctx.fillStyle="#ffd279";ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
  ctx.globalAlpha=.85*(1-k*.6);ctx.strokeStyle="#ffe6b5";ctx.lineWidth=3.2;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
  ctx.globalAlpha=.4*(1-k);ctx.strokeStyle="#ffb35c";ctx.lineWidth=1.4;
  for(const q of [.4,.7]){ctx.beginPath();ctx.arc(x,y,r*q,0,TAU);ctx.stroke();}
  ctx.restore();
  drawYomiMarks(ctx,cam,t,g);
  return;
}
// K · Escáner: one readable radar ring + sweeping beam. The ring IS the hit front.
const x=f.x-cam.x,y=f.y-cam.y,k=Math.max(0,Math.min(1,1-f.life/f.max)),r=f.r||0;
ctx.save();
ctx.globalAlpha=.07*(1-k);ctx.fillStyle="#4ff0c8";ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
ctx.globalAlpha=.8*(1-k*.7);ctx.strokeStyle="#4ff0c8";ctx.lineWidth=3-1.5*k;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.stroke();
ctx.globalAlpha=.28*(1-k);ctx.lineWidth=1;for(const q of [.33,.66]){ctx.beginPath();ctx.arc(x,y,r*q,0,TAU);ctx.stroke();}
const a=k*TAU*1.25-Math.PI/2;ctx.globalAlpha=.55*(1-k);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);ctx.stroke();
// magic: 8 code runes ride the hit front
for(let i=0;i<8;i++){const b=i*TAU/8+k*.8;ctx.globalAlpha=.7*(1-k);yomiRune(ctx,x+Math.cos(b)*r,y+Math.sin(b)*r,.8,i,i%2?"#ff7f6e":"#4ff0c8");}
ctx.restore();
drawYomiMarks(ctx,cam,t,g);
},
maw(ctx, f, cam, t, g, p) {
// L · Síntesis / Juicio del farol: the exact beam rectangle is outlined while charging, then fires.
if (!p) return;
const face=f.face||1,strike=Math.ceil(f.max*.55),charging=f.life>strike;
const x0=(charging?cx(p):f.x0)-cam.x,y0=(charging?p.y+p.h*.42:f.y0)-cam.y;
const k=charging?1-(f.life-strike)/(f.max-strike):f.life/strike;
const beam=f.lantern?"#ffb35c":"#4ff0c8", core=f.lantern?"#fff4d0":"#eafffa", spark=f.lantern?"#ffd279":"#ff7f6e";
ctx.save();ctx.translate(x0,y0);ctx.scale(face,1);
if(charging){
  ctx.globalAlpha=.18+.3*k;ctx.strokeStyle=beam;ctx.lineWidth=1.5;ctx.setLineDash?.([6,6]);
  ctx.strokeRect(0,-f.half,f.len,f.half*2);ctx.setLineDash?.([]);
  for(let i=0;i<6;i++){const a=i*TAU/6+(t||0)*.12,r=34*(1-k)+6;ctx.globalAlpha=.7;ctx.fillStyle=i%2?spark:beam;ctx.fillRect(18+Math.cos(a)*r-2,Math.sin(a)*r-2,4,4);}
  // magic: a vertical rune circle compiles at the muzzle
  ctx.globalAlpha=.3+.5*k;ctx.strokeStyle="#ffd56b";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(16,0,8,f.half+6,0,0,TAU);ctx.stroke();
  for(let i=0;i<4;i++)yomiRune(ctx,16,-f.half+i*(f.half*2/3),.55,i,"#ffd56b");
} else {
  const w=f.half*(.55+.45*k);
  ctx.globalAlpha=.3*k;ctx.fillStyle=beam;ctx.fillRect(0,-f.half,f.len,f.half*2);
  ctx.globalAlpha=.85*k;ctx.fillRect(0,-w*.6,f.len,w*1.2);
  ctx.globalAlpha=k;ctx.fillStyle=core;ctx.fillRect(0,-w*.18,f.len,w*.36);
  ctx.globalAlpha=.8*k;ctx.fillStyle=spark;
  for(let i=0;i<7;i++){const xx=(i*53+(t||0)*9)%f.len;ctx.fillRect(xx,(i%2?-1:1)*w*.7-2,5,4);}
  ctx.globalAlpha=.7*k;for(let i=0;i<4;i++)yomiRune(ctx,(i*79+(t||0)*6)%f.len,0,.7,i,"#0d1430");
}
ctx.restore();
drawYomiMarks(ctx,cam,t,g);
},
jaws(ctx, f, cam, t, g, p) {
if (!p) return;
const k = Math.min(1, 1 - f.life / 14);
const snap = Math.sin(k * Math.PI);
const gap = 5 + snap * (f.size || 28);
const reach = f.reach || 48;
const x = cx(p) - cam.x + (p.facing || 1) * (p.w * 0.72);
const y = p.y + p.h * 0.4 - cam.y;
ctx.save();
ctx.translate(x, y);
ctx.scale(p.facing || 1, 1);
ctx.lineCap = "round";
ctx.lineJoin = "round";

// Primal inner mouth shadow
ctx.globalAlpha = 0.95;
ctx.fillStyle = "#1e140d";
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(reach * 0.88, -gap);
ctx.lineTo(reach * 0.88, gap);
ctx.closePath();
ctx.fill();

// Fossilized bone jaw armor (upper & lower)
for (const sign of [-1, 1]) {
  const jy = sign * gap;
  ctx.fillStyle = sign === -1 ? "#8e856c" : "#b29b74";
  ctx.strokeStyle = "#433522";
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, sign * 2);
  ctx.quadraticCurveTo(reach * 0.45, jy * 0.6, reach * 0.86, jy);
  ctx.lineTo(reach * 0.84, jy + sign * 6);
  ctx.quadraticCurveTo(reach * 0.42, jy * 0.8 + sign * 4, 0, sign * 5);
  ctx.closePath();
  ctx.fill(); ctx.stroke();

  // 4 razor-sharp fossil ivory fangs
  for (let i = 0; i < 4; i++) {
    const tx = reach * (0.28 + i * 0.18);
    const fangH = (8 + (i % 2) * 4) * (0.8 + snap * 0.4);
    ctx.fillStyle = "#fffdf2";
    ctx.strokeStyle = "#9e8e74";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(tx - 3.5, jy);
    ctx.lineTo(tx, jy - sign * fangH);
    ctx.lineTo(tx + 3.5, jy);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Tooth specular reflection
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.moveTo(tx - 1, jy);
    ctx.lineTo(tx, jy - sign * fangH * 0.8);
    ctx.lineTo(tx + 1, jy);
    ctx.fill();
  }
}

// Impact crunch flash and sparks on snap
if (snap > 0.65) {
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(reach * 0.82, 0, 5, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = "#c8f04a";
  ctx.lineWidth = 1.6;
  for (let s = 0; s < 4; s++) {
    const a = s * Math.PI * 0.5 + 0.25;
    ctx.beginPath();
    ctx.moveTo(reach * 0.82, 0);
    ctx.lineTo(reach * 0.82 + Math.cos(a) * 12, Math.sin(a) * 12);
    ctx.stroke();
  }
}
ctx.restore();
},
tideguard(ctx, f, cam, t, g, p) {
const x = (p ? cx(p) : f.x) - cam.x, y = (p ? cy(p) : f.y) - cam.y;
const u = 1 - f.life / (f.max || 54);
const rad = Math.min(f.R, 28 + u * f.R);
ctx.save();
ctx.globalAlpha = 0.18 * (1 - u * 0.4);
ctx.fillStyle = "#9de8e2";
ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
ctx.globalAlpha = 0.8 * (1 - u * 0.3);
ctx.strokeStyle = "#b8f0dc"; ctx.lineWidth = 3;
ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.stroke();
ctx.strokeStyle = "#d6c2ee"; ctx.lineWidth = 1.4;
ctx.beginPath(); ctx.arc(x, y, rad * 0.62, 0, TAU); ctx.stroke();
if (!g?.reduceMotion) {
  for (let i = 0; i < 6; i++) {
    const a = i * TAU / 6 + (t || 0) * 0.04;
    ctx.fillStyle = i % 2 ? "#f6cfaa" : "#b8f0dc";
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * rad, y + Math.sin(a) * rad * 0.7, 2.4, 0, TAU); ctx.fill();
  }
}
// ohana-834 · cono de la Corriente amable con flechas durante la telegrafía.
if (f.coneLen) {
  const face = f.face || 1;
  ctx.globalAlpha = f.warn > 0 ? 0.28 : 0.16;
  ctx.fillStyle = "#3ae6ff";
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + face * f.coneLen, y - f.coneHalfH * 1.5);
  ctx.lineTo(x + face * f.coneLen, y + f.coneHalfH * 1.5);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.9; ctx.strokeStyle = "#b8f0dc"; ctx.lineWidth = 2.5;
  for (let i = 1; i <= 3; i++) {
    const ax = x + face * (f.coneLen * i / 4);
    ctx.beginPath();
    ctx.moveTo(ax - face * 10, y - 12); ctx.lineTo(ax + face * 8, y); ctx.lineTo(ax - face * 10, y + 12);
    ctx.stroke();
  }
}
ctx.restore();
},
tidestar(ctx, f, cam, t) {
if (f.delay > 0) {
  if (f.pearl) { // anillo de mira punteado sobre la perla blanco (250 ms)
    ctx.save();
    ctx.strokeStyle = "#f6cfaa"; ctx.lineWidth = 2;
    ctx.setLineDash?.([5, 5]);
    ctx.beginPath(); ctx.arc(f.pearl.x - cam.x, f.pearl.y - cam.y, 20, 0, TAU); ctx.stroke();
    ctx.restore();
  }
  return;
}
const x = f.x - cam.x, y = f.y - cam.y;
ctx.save();
ctx.translate(x, y);
ctx.rotate((t || 0) * 0.08);
ctx.fillStyle = f.color || "#f6cfaa";
ctx.strokeStyle = "#593d65";
ctx.lineWidth = 1.2;
ctx.beginPath();
for (let i = 0; i < 10; i++) {
  const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 4.2 : 9;
  ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
}
ctx.closePath(); ctx.fill(); ctx.stroke();
ctx.restore();
},
};

export function drawProjectile(ctx, pr, cam, t) {
const x = pr.x - cam.x + pr.w / 2;
const y = pr.y - cam.y + pr.h / 2;
ctx.save();
if ((pr.vx || pr.vy) && pr.shape !== "salt") {
ctx.globalAlpha = 0.45;
ctx.strokeStyle = pr.color || "#fff";
ctx.lineWidth = 3;
ctx.beginPath();
ctx.moveTo(x, y);
ctx.lineTo(x - (pr.vx || 0) * 3.4, y - (pr.vy || 0) * 3.4);
ctx.stroke();
ctx.globalAlpha = 1;
}
ctx.translate(x, y);
const ang = Math.atan2(pr.vy || 0, pr.vx || 1);
if (pr.spin) ctx.rotate(t * 0.22 + (pr.rot || 0));
else ctx.rotate(ang);
ctx.fillStyle = pr.color;
ctx.strokeStyle = "#fff";
ctx.lineWidth = 1.4;
const shape = pr.shape || "orb";
const w = pr.w;
const h = pr.h;
if (shape === "salt") {
ctx.globalAlpha = 0.35;
ctx.fillStyle = "#fff";
ctx.beginPath(); ctx.arc(0, 0, w, 0, TAU); ctx.fill();
ctx.globalAlpha = 1;
ctx.fillStyle = pr.color;
ctx.fillRect(-w / 2, -h / 2, w, h);
ctx.strokeStyle = "rgba(160,140,100,.8)";
ctx.lineWidth = 1;
ctx.strokeRect(-w / 2, -h / 2, w, h);
ctx.fillStyle = "#fff";
ctx.fillRect(-w / 2 + 1, -h / 2 + 1, w / 3, h / 3);
ctx.restore();
return;
}
const vfxName = shape === "flame" ? "vfx-flame" : shape === "note" ? "vfx-note" : null;
const vfx = vfxName ? vfxSprite(vfxName) : null;
if (vfx) {
const s = Math.max(w, h) * 2.1;
ctx.drawImage(vfx, -s / 2, -s / 2, s, s);
ctx.restore();
return;
}
ctx.save();
ctx.globalAlpha = 0.32;
ctx.beginPath();
ctx.arc(0, 0, Math.max(w, h) * 0.72, 0, Math.PI * 2);
ctx.fill();
ctx.restore();
if (shape === "auroraLance") {
// Seven filaments twist within the same hitbox; no projectile or damage duplication.
ctx.fillStyle="#fff7d6";ctx.strokeStyle="#c5a8dc";ctx.lineWidth=1.4;
ctx.beginPath();ctx.moveTo(-w*.55,0);
ctx.quadraticCurveTo(-w*.22,-h*.72,w*.22,-h*.3);
ctx.lineTo(w*.64,0);ctx.lineTo(w*.22,h*.3);
ctx.quadraticCurveTo(-w*.22,h*.72,-w*.55,0);
ctx.fill();ctx.stroke();
const colors=["#f8a7d3","#ffdaa4","#f8efba","#adedd4","#b9e5f5","#c5d0fa","#e3bdfa"];
ctx.lineCap="round";
for(let i=0;i<7;i++){
 ctx.strokeStyle=colors[i];ctx.lineWidth=.75;ctx.globalAlpha=.73;
 ctx.beginPath();ctx.moveTo(-w*.43,-h*.25+i*h*.08);
 ctx.quadraticCurveTo(0,(i-3)*h*.11,w*.43,-h*.12+i*h*.04);ctx.stroke();
}
ctx.globalAlpha=1;ctx.strokeStyle="#fff";ctx.lineWidth=1;
ctx.beginPath();ctx.moveTo(-w*.23,0);ctx.lineTo(w*.40,0);ctx.stroke();
} else if (shape === "note") {
drawNoteGlyph(ctx, 1, pr.color);
} else if (shape === "bone") {
ctx.beginPath();
ctx.moveTo(-w * 0.28, -h * 0.16);
ctx.bezierCurveTo(-w * 0.62, -h * 0.52, -w * 0.64, -h * 0.08, -w * 0.34, 0);
ctx.lineTo(w * 0.34, 0);
ctx.bezierCurveTo(w * 0.64, -h * 0.08, w * 0.62, -h * 0.52, w * 0.28, -h * 0.16);
ctx.lineTo(w * 0.28, h * 0.16);
ctx.bezierCurveTo(w * 0.62, h * 0.52, w * 0.64, h * 0.08, w * 0.34, 0);
ctx.lineTo(-w * 0.34, 0);
ctx.bezierCurveTo(-w * 0.64, h * 0.08, -w * 0.62, h * 0.52, -w * 0.28, h * 0.16);
ctx.closePath();
ctx.fillStyle = pr.color || "#e8ffe0";
ctx.strokeStyle = "#53634a";
ctx.lineWidth = 1.5;
ctx.fill(); ctx.stroke();
ctx.strokeStyle = "rgba(255,255,255,.8)";
ctx.lineWidth = 1;
ctx.beginPath(); ctx.moveTo(-w * 0.18, -h * 0.04); ctx.lineTo(w * 0.2, -h * 0.04); ctx.stroke();
} else if (shape === "bolt") {
const isPlasma = pr.color === "#9ef0ff" || pr.color === "#5ad1ff" || pr.color === "#7eb6ff";
if (isPlasma) {
  ctx.save();
  ctx.lineCap = "round";
  // Outer ion glow
  ctx.fillStyle = pr.color;
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  ctx.ellipse(0, 0, w * 0.75, h * 0.9, 0, 0, TAU);
  ctx.fill();
  // Blazing plasma core dart
  ctx.globalAlpha = 1;
  ctx.fillStyle = pr.color;
  ctx.beginPath();
  ctx.moveTo(w * 0.6, 0);
  ctx.lineTo(-w * 0.5, -h * 0.45);
  ctx.lineTo(-w * 0.25, 0);
  ctx.lineTo(-w * 0.5, h * 0.45);
  ctx.closePath();
  ctx.fill();
  // White-hot needle core
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(w * 0.55, 0);
  ctx.lineTo(-w * 0.25, -h * 0.2);
  ctx.lineTo(-w * 0.08, 0);
  ctx.lineTo(-w * 0.25, h * 0.2);
  ctx.closePath();
  ctx.fill();
  // Trailing discharge spark
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.25, 0);
  ctx.lineTo(-w * 0.65, (t % 2 ? -2 : 2));
  ctx.stroke();
  ctx.restore();
} else {
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.lineTo(w / 2, -h / 2);
  ctx.lineTo(w / 4, 0);
  ctx.lineTo(w / 2, h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.moveTo(-w / 6, 0);
  ctx.lineTo(w / 3, -h / 5);
  ctx.lineTo(w / 8, 0);
  ctx.lineTo(w / 3, h / 5);
  ctx.fill();
}
} else if (shape === "zap") {
ctx.lineWidth = 2.4;
ctx.strokeStyle = pr.color;
ctx.beginPath();
ctx.moveTo(-w / 2, 0);
ctx.lineTo(-w / 6, -h / 2);
ctx.lineTo(w / 8, h / 3);
ctx.lineTo(w / 2, 0);
ctx.stroke();
ctx.strokeStyle = "#fff";
ctx.lineWidth = 1;
ctx.stroke();
} else if (shape === "foam") {
ctx.fillStyle = pr.color || "#b8f0dc";
ctx.beginPath(); ctx.arc(0, 0, Math.max(w, h) * 0.55, 0, TAU); ctx.fill();
ctx.fillStyle = "#ffffff";
ctx.beginPath(); ctx.arc(-w * 0.12, -h * 0.14, Math.max(2, w * 0.16), 0, TAU); ctx.fill();
ctx.strokeStyle = "#7ec8c4";
ctx.lineWidth = 1.4;
ctx.beginPath(); ctx.arc(0, 0, Math.max(w, h) * 0.55, 0, TAU); ctx.stroke();
} else if (shape === "flame") {
ctx.beginPath();
ctx.moveTo(-w / 2, 0);
ctx.quadraticCurveTo(0, -h, w / 2, 0);
ctx.quadraticCurveTo(0, h * 0.55, -w / 2, 0);
ctx.fill();
ctx.fillStyle = "#ffe36a";
ctx.beginPath();
ctx.moveTo(-w / 5, 0);
ctx.quadraticCurveTo(0, -h * 0.45, w / 4, 0);
ctx.fill();
} else if (shape === "ring") {
ctx.lineWidth = 3.6;
ctx.beginPath();
ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
ctx.strokeStyle = pr.color;
ctx.stroke();
ctx.fillStyle = pr.color;
for (let i = 0; i < 6; i++) {
  const a = i * (Math.PI / 3) + t * 0.1;
  ctx.beginPath();
  ctx.ellipse(Math.cos(a) * w / 2, Math.sin(a) * w / 2, 2.4, 4, a, 0, Math.PI * 2);
  ctx.fill();
}
} else if (shape === "claw") {
ctx.lineCap = "round";
ctx.lineWidth = 2.8;
ctx.strokeStyle = pr.color;
for (let i = -1; i <= 1; i++) {
  ctx.beginPath();
  ctx.moveTo(-8, i * 7);
  ctx.quadraticCurveTo(4, i * 3, 14, i * 8);
  ctx.stroke();
}
} else if (shape === "yarn") {
ctx.beginPath();
ctx.arc(0, 0, w / 2, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#fff";
ctx.lineWidth = 1.2;
ctx.beginPath();
ctx.arc(0, 0, w / 3, 0, Math.PI * 1.4);
ctx.stroke();
ctx.beginPath();
ctx.arc(1, -1, w / 5, 0.4, Math.PI * 1.8);
ctx.stroke();
} else if (shape === "heart") {
ctx.beginPath();
ctx.moveTo(0, h / 3);
ctx.bezierCurveTo(-w / 2, -h / 6, -w / 3, -h / 2, 0, -h / 6);
ctx.bezierCurveTo(w / 3, -h / 2, w / 2, -h / 6, 0, h / 3);
ctx.fill();
ctx.fillStyle = "rgba(255,255,255,.55)";
ctx.beginPath();
ctx.arc(-w / 6, -h / 8, 2, 0, Math.PI * 2);
ctx.fill();
} else if (shape === "leaf") {
ctx.beginPath();
ctx.moveTo(-w / 2, 0);
ctx.quadraticCurveTo(0, -h, w / 2, 0);
ctx.quadraticCurveTo(0, h, -w / 2, 0);
ctx.fill();
ctx.strokeStyle = "rgba(255,255,255,.6)";
ctx.beginPath();
ctx.moveTo(-w / 4, 0);
ctx.lineTo(w / 4, 0);
ctx.stroke();
} else if (shape === "crescent") {
ctx.beginPath();
ctx.arc(0, 0, w / 2, -0.9, 0.9);
ctx.arc(6, 0, w / 3, 1.1, -1.1, true);
ctx.closePath();
ctx.fill();
} else if (shape === "wind") {
ctx.lineWidth = 3;
ctx.strokeStyle = pr.color;
ctx.beginPath();
ctx.arc(0, 0, w / 2, -0.8, 0.8);
ctx.stroke();
ctx.beginPath();
ctx.arc(-4, 2, w / 3, -0.6, 0.6);
ctx.stroke();
} else {
ctx.beginPath();
ctx.arc(0, 0, Math.max(5, w / 2), 0, Math.PI * 2);
ctx.fill();
ctx.fillStyle = "rgba(255,255,255,.55)";
ctx.beginPath();
ctx.arc(-2, -2, Math.max(2, w / 5), 0, Math.PI * 2);
ctx.fill();
}
ctx.globalAlpha = 0.85;
ctx.fillStyle = "#fff";
ctx.beginPath();
ctx.arc(0, 0, Math.max(2, Math.min(w, h) * 0.18), 0, Math.PI * 2);
ctx.fill();
ctx.restore();
}

function swingArc(ctx, r, a0, a1, width, color, alpha) {
ctx.save();
ctx.globalAlpha = alpha;
ctx.strokeStyle = color;
ctx.lineWidth = width;
ctx.lineCap = "round";
ctx.beginPath();
ctx.arc(0, 0, Math.max(8, r), a0, a1);
ctx.stroke();
ctx.restore();
}

export function drawSlash(ctx, s, cam) {
const k = Math.max(0.001, s.life / s.max);
const open = 1 - k;
const fade = k < 0.28 ? k / 0.28 : 1;
const x = s.x - cam.x;
const y = s.y - cam.y;
const reach = Math.max(58, (s.w || 72) * 1.28);
const kind = s.kind || "slice";
const col = s.color || "#fff";
const a0 = -1.2;
const a1 = a0 + Math.max(0.35, open) * 2.2;
ctx.save();
ctx.translate(x, y);
ctx.scale(s.facing || 1, 1);

if (kind === "claws") {
for (let i = 0; i < 4; i++) {
  const rr = reach * (0.54 + i * 0.15);
  const clawCol = i === 3 ? "#b88aff" : i === 1 ? "#9ef8ff" : col;
  swingArc(ctx, rr, a0, a1, 10 - i * 1.5, clawCol, 0.35 * fade);
  swingArc(ctx, rr, a0, a1, 4.2, clawCol, 0.75 * fade);
  swingArc(ctx, rr, a0, a1, 1.8, "#ffffff", 0.98 * fade);
  // Impact tip spark
  const tipX = Math.cos(a1) * rr, tipY = Math.sin(a1) * rr;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(tipX, tipY, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = clawCol;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX + 6, tipY + (i % 2 ? -4 : 4));
  ctx.stroke();
}
} else if (kind === "spark") {
// Chispín high-voltage lightning slash with cyan mantle, thunder gold, and white core
swingArc(ctx, reach * 0.84, a0, a1, 18, "#00e5ff", 0.32 * fade);
swingArc(ctx, reach * 0.82, a0, a1, 9, "#ffe742", 0.65 * fade);
ctx.save();
ctx.globalAlpha = 0.98 * fade;
ctx.lineJoin = "round";
ctx.lineCap = "round";
const steps = 9;
const pts = [];
for (let i = 0; i <= steps; i++) {
  const u = i / steps;
  const ang = a0 + (a1 - a0) * u;
  const jag = (i % 2 ? 1 : -1) * reach * (0.12 + (i % 3) * 0.04);
  const px = Math.cos(ang) * (reach * 0.78) + Math.cos(ang + 1.2) * jag;
  const py = Math.sin(ang) * (reach * 0.78) + Math.sin(ang + 1.2) * jag;
  pts.push([px, py]);
}
// Outer radiant gold
ctx.strokeStyle = "#ffe742";
ctx.lineWidth = 4.2;
ctx.beginPath();
pts.forEach(([px, py], idx) => idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
ctx.stroke();
// Blinding white-hot core filament
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1.8;
ctx.beginPath();
pts.forEach(([px, py], idx) => idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py));
ctx.stroke();
// Branching electric forks at midpoints
for (let b = 2; b < pts.length - 1; b += 3) {
  const [bx, by] = pts[b];
  ctx.strokeStyle = "#7af0ff";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx + (b % 2 ? 14 : -14), by + 12);
  ctx.stroke();
}
// Impact detonation spark at tip
const [tipX, tipY] = pts[pts.length - 1];
ctx.fillStyle = "#ffffff";
ctx.beginPath();
ctx.moveTo(tipX, tipY - 8); ctx.lineTo(tipX + 6, tipY);
ctx.lineTo(tipX, tipY + 8); ctx.lineTo(tipX - 6, tipY);
ctx.closePath(); ctx.fill();
ctx.strokeStyle = "#00e5ff";
ctx.lineWidth = 1.4;
for (let s = 0; s < 4; s++) {
  const a = s * Math.PI * 0.5 + 0.35;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.lineTo(tipX + Math.cos(a) * 11, tipY + Math.sin(a) * 11);
  ctx.stroke();
}
ctx.restore();
} else if (kind === "paw") {
// Michi celestial stardust paw sweep with iridescent silk ribbon and floating pearl pads
swingArc(ctx, reach * 0.82, a0, a1, 22, "#ffb6e4", 0.28 * fade);
swingArc(ctx, reach * 0.80, a0, a1, 12, "#cbf1f7", 0.55 * fade);
swingArc(ctx, reach * 0.78, a0, a1, 4.5, "#ffffff", 0.95 * fade);
// Iridescent pearl bubbles drifting along the slash arc
for (let b = 1; b <= 4; b++) {
  const u = b / 5;
  const ang = a0 + (a1 - a0) * u;
  const bx = Math.cos(ang) * reach * 0.80, by = Math.sin(ang) * reach * 0.80;
  ctx.save();
  ctx.globalAlpha = fade * 0.85;
  ctx.fillStyle = b % 2 ? "#ffe59a" : "#ffb0d8";
  ctx.beginPath(); ctx.arc(bx, by, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(bx - 0.9, by - 0.9, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
// Floating paw pads at the tip of the sweep
const tipX = Math.cos(a1) * reach * 0.80, tipY = Math.sin(a1) * reach * 0.80;
ctx.save();
ctx.translate(tipX, tipY);
ctx.rotate(a1);
ctx.globalAlpha = fade;
// Central heart palm
ctx.fillStyle = "#ffb6e4";
ctx.beginPath();
ctx.moveTo(0, 4);
ctx.bezierCurveTo(-6, -2, -4, -7, 0, -3);
ctx.bezierCurveTo(4, -7, 6, -2, 0, 4);
ctx.fill();
ctx.fillStyle = "#ffffff";
ctx.beginPath(); ctx.arc(0, -1, 1.8, 0, Math.PI * 2); ctx.fill();
// 3 toe pads
for (let i = -1; i <= 1; i++) {
  ctx.fillStyle = "#ffd0ee";
  ctx.beginPath(); ctx.ellipse(7, i * 7, 3.6, 2.6, i * 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(6.5, i * 7 - 0.7, 1.1, 0, Math.PI * 2); ctx.fill();
}
ctx.restore();
} else if (kind === "flame") {
// Dragon roaring inferno breath wave with volcanic orange mantle and incandescent white plasma core
swingArc(ctx, reach * 0.82, a0, a1, 26, "#9e1c10", 0.32 * fade);
swingArc(ctx, reach * 0.78, a0, a1, 16, "#ff5722", 0.65 * fade);
swingArc(ctx, reach * 0.74, a0, a1, 8, "#ffd700", 0.88 * fade);
swingArc(ctx, reach * 0.72, a0, a1, 3, "#ffffff", 0.98 * fade);
// Flickering fire tongue plumes licking along the leading edge
for (let i = 1; i <= 6; i++) {
  const ang = a0 + (a1 - a0) * (i / 6.5);
  ctx.save();
  ctx.translate(Math.cos(ang) * reach * 0.75, Math.sin(ang) * reach * 0.75);
  ctx.rotate(ang);
  ctx.globalAlpha = 0.92 * fade;
  ctx.fillStyle = i % 2 ? "#ff7a29" : "#ffe680";
  ctx.beginPath();
  ctx.moveTo(-3, 0);
  ctx.quadraticCurveTo(12, -11, 22, 0);
  ctx.quadraticCurveTo(12, 11, -3, 0);
  ctx.fill();
  // White-hot flame tip
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(10, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
} else if (kind === "bite") {
// Dino primal Rex fossil jaw snap with ivory fangs and seismic crunch
const snap = 1 - open;
const gap = 0.10 + snap * 0.85;
ctx.save();
ctx.globalAlpha = fade;
// Deep interior mouth shadow
ctx.fillStyle = "#1e130c";
ctx.beginPath();
ctx.moveTo(10, 0);
ctx.lineTo(reach * 0.75, -gap * reach * 0.42);
ctx.lineTo(reach * 0.75, gap * reach * 0.42);
ctx.closePath();
ctx.fill();
const jaw = (sign) => {
  ctx.beginPath();
  ctx.moveTo(6, sign * 3);
  ctx.lineTo(reach * 0.85, sign * (4 + gap * reach * 0.38));
  ctx.quadraticCurveTo(reach * 0.52, sign * (gap * reach * 0.14), reach * 0.22, sign * 2);
  ctx.closePath();
  ctx.fillStyle = sign === -1 ? "#8e856c" : "#b29b74";
  ctx.fill();
  ctx.strokeStyle = "#433522";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  // 4 razor-sharp fossil ivory fangs with 3D beveling
  for (let i = 0; i < 4; i++) {
    const u = 0.28 + i * 0.16;
    const px = reach * 0.80 * u;
    const py = sign * (3 + gap * reach * 0.34 * u);
    ctx.fillStyle = "#fffdf0";
    ctx.beginPath();
    ctx.moveTo(px - 3.5, py);
    ctx.lineTo(px + 7, py + sign * 9);
    ctx.lineTo(px + 4, py + sign * 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#a8997a";
    ctx.lineWidth = 0.8;
    ctx.stroke();
  }
};
jaw(-1);
jaw(1);
// Seismic crunch spark on jaw closure
if (snap < 0.35) {
  ctx.fillStyle = "#ffffff";
  ctx.beginPath(); ctx.arc(reach * 0.75, 0, 5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#c8f04a";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(reach * 0.75, 0, 12, 0, Math.PI * 2); ctx.stroke();
}
ctx.restore();
} else if (kind === "slice") {
const len = reach * (0.32 + open * 0.72);
ctx.save();
ctx.globalAlpha = fade;
ctx.translate(0, 6);
ctx.fillStyle = "#ffe08a";
ctx.beginPath();
ctx.moveTo(0, -4);
ctx.lineTo(len, -2);
ctx.lineTo(len + 14, 0);
ctx.lineTo(len, 2);
ctx.lineTo(0, 4);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#e23b3b";
ctx.fillRect(8, -2.2, Math.max(8, len * 0.7), 4.4);
ctx.fillStyle = "#fff";
for (let i = 0; i < 5; i++) ctx.fillRect(14 + i * (len / 6), (i % 2 ? 5 : -8), 3, 3);
ctx.restore();
} else if (kind === "wedge") {
const len = reach * (0.42 + open * 0.55);
ctx.save();
ctx.globalAlpha = 0.96 * fade;
ctx.rotate(-0.2 + open * 0.4);
ctx.fillStyle = "#c45a12";
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.arc(0, 0, len, -0.48, 0.48);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#ffd36a";
ctx.beginPath();
ctx.moveTo(len * 0.16, 0);
ctx.arc(0, 0, len * 0.82, -0.36, 0.36);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#ffe9a8";
ctx.beginPath();
ctx.moveTo(len * 0.28, 0);
ctx.arc(0, 0, len * 0.62, -0.28, 0.28);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#e23b3d";
ctx.beginPath();
ctx.arc(len * 0.5, -len * 0.08, 5.5, 0, Math.PI * 2);
ctx.arc(len * 0.66, len * 0.1, 4, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#ffe9a8";
ctx.lineWidth = 2.4;
ctx.beginPath();
ctx.moveTo(len * 0.72, len * 0.16);
ctx.quadraticCurveTo(len * 0.64, len * 0.36, len * 0.76, len * 0.3 + open * 10);
ctx.stroke();
ctx.restore();
} else if (kind === "fang") {
const snap = 1 - open;
const gap = 7 + snap * 24;
ctx.save();
ctx.globalAlpha = fade;
ctx.fillStyle = "#14040c";
ctx.beginPath();
ctx.moveTo(4, 0);
ctx.lineTo(reach * 0.72, -gap);
ctx.lineTo(reach * 0.72, gap);
ctx.closePath();
ctx.fill();
const fang = (sign) => {
  ctx.fillStyle = "#ff4466";
  ctx.beginPath();
  ctx.moveTo(6, sign * 2);
  ctx.lineTo(reach * 0.5, sign * gap);
  ctx.lineTo(reach * 0.86, sign * gap * 0.12);
  ctx.lineTo(reach * 0.38, sign * 3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#fff4f0";
  ctx.beginPath();
  ctx.moveTo(reach * 0.48, sign * gap * 0.82);
  ctx.lineTo(reach * 0.74, sign * gap * 0.18);
  ctx.lineTo(reach * 0.42, sign * gap * 0.12);
  ctx.fill();
};
fang(-1);
fang(1);
ctx.restore();
} else if (kind === "fan") {
ctx.save();
ctx.globalAlpha = fade;
ctx.fillStyle = "#ff6a2a";
for (let i = 0; i < 4; i++) {
  const ang = a0 + (a1 - a0) * (0.2 + i * 0.2);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.quadraticCurveTo(Math.cos(ang) * reach * 0.6, Math.sin(ang) * reach * 0.6, Math.cos(ang) * reach, Math.sin(ang) * reach);
  ctx.quadraticCurveTo(Math.cos(ang) * reach * 0.7, Math.sin(ang) * reach * 0.4, 8, 0);
  ctx.fill();
}
ctx.restore();
} else if (kind === "zap") {
ctx.save();
ctx.globalAlpha = fade;
ctx.strokeStyle = "#ffe14a";
ctx.lineWidth = 4;
ctx.beginPath();
ctx.moveTo(8, -6);
ctx.lineTo(reach * 0.4, -16);
ctx.lineTo(reach * 0.45, 2);
ctx.lineTo(reach * 0.9, 8);
ctx.stroke();
ctx.strokeStyle = "#fff";
ctx.lineWidth = 1.6;
ctx.stroke();
ctx.restore();
} else if (kind === "leaf") {
ctx.save();
ctx.globalAlpha = fade;
ctx.fillStyle = "#7dce6a";
ctx.strokeStyle = "#245522";
ctx.lineWidth = 2;
for (let i = 0; i < 3; i++) {
  const ang = a0 + (a1 - a0) * (0.3 + i * 0.25);
  ctx.beginPath();
  ctx.ellipse(Math.cos(ang) * reach * 0.7, Math.sin(ang) * reach * 0.7, 8, 16, ang, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}
ctx.restore();
} else if (kind === "poke") {
const len = reach * (0.32 + open * 0.82);
ctx.save();
ctx.globalAlpha = fade;
ctx.lineCap = "round";
ctx.strokeStyle = "#f2c1ff";
ctx.lineWidth = 12;
ctx.beginPath();
ctx.moveTo(0, 0);
ctx.lineTo(len, 0);
ctx.stroke();
ctx.strokeStyle = col;
ctx.lineWidth = 7;
ctx.stroke();
ctx.strokeStyle = "#fffef6";
ctx.lineWidth = 2.4;
ctx.stroke();
ctx.fillStyle = "#fff6c8";
ctx.beginPath();
ctx.moveTo(len + 16, 0);
ctx.lineTo(len - 6, -10);
ctx.lineTo(len - 6, 10);
ctx.closePath();
ctx.fill();
ctx.fillStyle = "#ff8fb8";
ctx.beginPath();
ctx.moveTo(len + 10, 0);
ctx.lineTo(len - 2, -5);
ctx.lineTo(len - 2, 5);
ctx.closePath();
ctx.fill();
ctx.restore();
} else if (kind === "note") {
const staffCols = ["#ffe04a", "#ff9ab0", "#7fe0ff"];
for (let i = 0; i < 3; i++) {
  const rr = reach * (0.66 + i * 0.13);
  swingArc(ctx, rr, a0, a1, 10 - i * 2, staffCols[i], 0.35 * fade);
  swingArc(ctx, rr, a0, a1, 3.4, staffCols[i], 0.85 * fade);
  swingArc(ctx, rr, a0, a1, 1.4, "#ffffff", 0.95 * fade);
}
// Leading edge: golden eighth note and tropical hibiscus petal burst
ctx.save();
ctx.translate(Math.cos(a1) * reach * 0.82, Math.sin(a1) * reach * 0.82);
ctx.rotate(a1);
ctx.globalAlpha = fade;
ctx.fillStyle = "#ffd36a";
ctx.beginPath();
ctx.ellipse(0, 4, 8, 5.5, -0.4, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#fff";
ctx.lineWidth = 2.4;
ctx.beginPath();
ctx.moveTo(6, 2); ctx.lineTo(6, -16);
ctx.quadraticCurveTo(18, -18, 16, -6);
ctx.stroke();
// Tropical floral petal burst at the impact crest
for (let p = 0; p < 4; p++) {
  const pa = p * Math.PI * 0.5 + 0.3;
  ctx.fillStyle = p % 2 ? "#ff7092" : "#ffe04a";
  ctx.beginPath();
  ctx.ellipse(Math.cos(pa) * 11, Math.sin(pa) * 7, 4.5, 2.5, pa, 0, Math.PI * 2);
  ctx.fill();
}
ctx.restore();
} else if (kind === "paper") {
swingArc(ctx, reach * 0.86, a0, a1, 20, "#ffcb91", 0.28 * fade);
swingArc(ctx, reach * 0.80, a0, a1, 8, col, 0.7 * fade);
swingArc(ctx, reach * 0.74, a0, a1, 3, "#fff8e0", 0.95 * fade);
for (let i = 0; i < 4; i++) {
  const ang = a0 + (a1 - a0) * (0.2 + i * 0.2);
  ctx.save();
  ctx.translate(Math.cos(ang) * reach * 0.78, Math.sin(ang) * reach * 0.78);
  ctx.rotate(ang);
  ctx.globalAlpha = fade;
  ctx.fillStyle = i % 2 ? "#fff4d2" : "#f0b27a";
  ctx.fillRect(-5, -7, 10, 14);
  ctx.strokeStyle = "#7a3b4a";
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-5, -7, 10, 14);
  ctx.restore();
}
} else if (kind === "scanner") {
ctx.save();
ctx.globalAlpha = fade;
ctx.strokeStyle = "#7ef7e4";
ctx.lineWidth = 3.2;
ctx.beginPath();
ctx.moveTo(6, 0);
ctx.lineTo(reach * (0.35 + open * 0.7), 0);
ctx.stroke();
ctx.strokeStyle = "#ffffff";
ctx.lineWidth = 1.4;
ctx.stroke();
for (let i = 0; i < 5; i++) {
  const x = 14 + i * reach * 0.16;
  ctx.strokeStyle = i % 2 ? "#91f6d2" : "#7aa7ff";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, -10 - i);
  ctx.lineTo(x, 10 + i);
  ctx.stroke();
}
ctx.fillStyle = "#eafff8";
ctx.fillRect(reach * (0.35 + open * 0.7) - 4, -5, 8, 10);
ctx.restore();
} else if (kind === "foam") {
swingArc(ctx, reach * 0.84, a0, a1, 18, "#9de8e2", 0.3 * fade);
swingArc(ctx, reach * 0.78, a0, a1, 7, "#e8fffb", 0.8 * fade);
for (let i = 0; i < 6; i++) {
  const ang = a0 + (a1 - a0) * (i / 5);
  ctx.save();
  ctx.globalAlpha = fade * 0.9;
  ctx.fillStyle = i % 2 ? "#d6c2ee" : "#b8f0dc";
  ctx.beginPath();
  ctx.arc(Math.cos(ang) * reach * 0.8, Math.sin(ang) * reach * 0.8, 4.2 + (i % 3), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(Math.cos(ang) * reach * 0.8 - 1, Math.sin(ang) * reach * 0.8 - 1, 1.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
} else {
swingArc(ctx, reach * 0.8, a0, a1, 14, col, 0.3 * fade);
swingArc(ctx, reach * 0.8, a0, a1, 4.5, "#fff", fade);
ctx.save();
ctx.translate(Math.cos(a1) * reach * 0.8, Math.sin(a1) * reach * 0.8);
ctx.rotate(a1);
ctx.globalAlpha = fade;
ctx.fillStyle = col;
ctx.beginPath();
ctx.ellipse(0, 5, 9, 6, -0.4, 0, Math.PI * 2);
ctx.fill();
ctx.strokeStyle = "#fff";
ctx.lineWidth = 2.4;
ctx.beginPath();
ctx.moveTo(7, 2);
ctx.lineTo(7, -18);
ctx.quadraticCurveTo(20, -20, 18, -6);
ctx.stroke();
ctx.restore();
}
ctx.globalAlpha = 0.45 * fade;
ctx.strokeStyle = "#fff";
ctx.lineWidth = 2;
ctx.beginPath();
ctx.arc(reach * 0.45, 0, 10 + open * 16, 0, Math.PI * 2);
ctx.stroke();
ctx.restore();
}

export function drawBolt(ctx, b, cam, t) {
const x1 = b.x1 - cam.x;
const y1 = b.y1 - cam.y;
const x2 = b.x2 - cam.x;
const y2 = b.y2 - cam.y;
const k = b.life / 14;
const seed = ((b.x1 || 0) * 13 + (b.y1 || 0) * 7 + (b.life || 0) * 17) | 0;
ctx.save();
ctx.globalAlpha = Math.max(0.3, Math.min(1, k));
ctx.lineWidth = 5 * Math.min(1, k);
ctx.strokeStyle = "#fffde0";
ctx.beginPath();
ctx.moveTo(x1, y1);
const segs = 7;
for (let i = 1; i <= segs; i++) {
const u = i / segs;
const n = Math.sin(seed * 0.17 + i * 2.3);
const j = (i < segs ? n : 0) * 9;
ctx.lineTo(x1 + (x2 - x1) * u + j, y1 + (y2 - y1) * u - j * 0.6);
}
ctx.stroke();
ctx.strokeStyle = "#7ecbff";
ctx.lineWidth = 2;
ctx.stroke();
ctx.restore();
}
export function drawKiloAbilityEcho(ctx,effects,cam,t,p){
 for(const f of effects||[]){
  if(!['note','hula','ohana'].includes(f.kind))continue;
  ctx.save();DRW[f.kind](ctx,f,cam,t,{},p);ctx.restore();
 }
}

export function drawChispinAbilityEcho(ctx,effects,cam,t,p){for(const f of readChispinEffects(effects||[])||[]){ctx.save();DRW[f.kind](ctx,f,cam,t,{},p);ctx.restore();}}

export function drawMichiAbilityEcho(ctx,effects,cam,t,p){for(const f of readMichiEffects(effects||[])||[]){ctx.save();DRW[f.kind](ctx,f,cam,t,{},p);ctx.restore();}}
