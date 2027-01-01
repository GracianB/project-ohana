import './field-guide.js';
import {MICHI_VISUAL_H} from "../characters/art/cat.js";
import {CHISPIN_VISUAL_H} from "../characters/art/chispin.js";
import {STITCHO_VISUAL_H} from "../characters/art/stitcho.js";
import {KILO_VISUAL_H} from "../characters/art/kilo.js";
import { ROSTER } from "../characters/roster.js";
import { canonId, saveStore } from "./save.js";
import { readWorld1Seals } from "./world1-progress.js";
import { WORLD1_THEMES } from "./world1-rooms.js";
import {unlockedEvolution} from "./evolution-ownership.js";
import { createFixedClock } from "../engine/clock.js";
import { menuPaintAllowedInDocument } from "./menu-visibility.js";
import { drawCharacter } from "../characters/draw.js";
import { CUERNO_VISUAL_H } from "../characters/art/cuerno.js";
import { getLook, setLook } from "../characters/look.js";
import { playIntro, playTitleIntro } from "./intro.js";
import { sfx } from "../engine/audio.js";
import { playMusic } from "../engine/music.js";
import { motionProfile } from "../characters/rig.js";
import { difficulty } from "../characters/signature.js";
import { masteryOf } from "./hero-mastery.js";
import { rosterIndex } from "./roster-navigation.js";
import { CALIBRATED_VISUAL_H, heroHeightTarget } from "../characters/visual-size.js";
import { mountHokuAtlas } from "./hoku-atlas.js";

// Jingle de portada al primer toque/tecla (los navegadores no dejan sonar antes).
let titleJingle = false;
function jingle() {
if (titleJingle || document.body.classList.contains("playing")) return;
titleJingle = true;
sfx("title");
if (!document.body.classList.contains("playing")) setTimeout(() => { if (!document.body.classList.contains("playing")) playMusic("title"); }, 1800);
}
addEventListener("pointerdown", jingle, { capture: true });
addEventListener("keydown", jingle, { capture: true });

const ROLES = { kilo: "Kilo Bebé", lilo: "Kilo Bebé", stitcho: "Mini Stitcho", stitch: "Mini Stitcho", dragon: "Dragoncito", chispin: "Chispín Bebé", pikachu: "Chispín Bebé", cat: "Michito", frita: "Palito", dino: "Dino Bebé", pizza: "Porcioncita", yomi: "Farol", cuerno: "Cuernín", nacar: "Nácar", ia: "La IA" };
const HERO_LINES = {
kilo: "Corrientes de polen, flotación y vuelo solar en las formas altas.",
stitcho: "Paredes, agarre, trepa y vaults para dominar rutas verticales.",
chispin: "J marca blancos; L los busca y consume su marca. K atraviesa el espacio con una estela eléctrica.",
cat: "Cinco criaturas del océano lunar. Perlas, cantos abisales y corrientes celestiales.",
dragon: "Batidas extra, planeo y vuelo: el aire es una ruta, no una caída.",
dino: "Pisotón sísmico, ruptura de grietas y rebote colosal tras el impacto.",
frita: "Deslizamiento encadenado y carriles de impulso que conservan velocidad.",
pizza: "Rebotes sobre enemigos y respiraderos de horno convertidos en trampolines.",
yomi: "Paso Hueco: desplazamiento espectral e intangibilidad durante la fase.",
cuerno: "Aterrizajes fuertes proyectan puentes Aurora temporales hacia delante."
};
const VISUAL_H = [36, 48, 58, 68, 80];
const CHAR_K = { kilo: 1.0, lilo: 1.0, stitcho: 0.95, stitch: 0.95, chispin: 0.92, pikachu: 0.92, cat: 0.92, dragon: 1.0, frita: 1.04, dino: 1.0, pizza: 0.98, yomi: 0.96, cuerno: 1.0 };

// V47A · envelope visual real, no hitbox. Las formas altas necesitan espacio
// para alas, cola, cuernos, aura y FX que no están representados por form.w/h.
const PORTRAIT_ENVELOPE = Object.freeze({
kilo:    [1.00,1.08,1.18,1.30,1.52],
stitcho: [1.00,1.05,1.12,1.22,1.34],
chispin: [1.00,1.05,1.12,1.20,1.34],
cat:     [1.00,1.05,1.12,1.20,1.34],
dragon:  [1.00,1.08,1.22,1.38,1.62],
dino:    [1.00,1.06,1.14,1.28,1.42],
frita:   [1.00,1.04,1.10,1.20,1.34],
pizza:   [1.00,1.04,1.10,1.22,1.36],
yomi:    [1.00,1.08,1.16,1.28,1.46],
cuerno:  [0.70,0.98,1.10,1.43,1.77],
});
// V75 · Geometry-led aspect ratios, not the collision width/height. F3 wings
// and F4's high pinions sit outside the hitbox. Baby to adult must grow visibly.
export const CUERNO_PORTRAIT_ASPECT = Object.freeze([.66,.81,1.16,1.52,1.60]);
export const CUERNO_PORTRAIT_GROWTH = Object.freeze([.68,.77,.86,.94,1.00]);


function portraitFit(def, evo, bw, bh, hero) {
const form = def.forms?.[evo] || {};
const baseH = heroHeightTarget(def.id,evo);
const envelope = PORTRAIT_ENVELOPE[def.id]?.[evo] || (1 + evo * .09);
const geometryAspect = Math.max(.70, Math.min(1.45, Number(form.w || 28) / Math.max(1, Number(form.h || 32))));
const visualAspect = def.id==="cuerno" ? CUERNO_PORTRAIT_ASPECT[evo] : Math.max(.72, geometryAspect * envelope);
const safeW = bw * (hero ? (evo >= 4 ? .72 : .82) : .72);
const safeH = bh * (hero ? (def.id==="cuerno"?.79:evo>=4?.70:.80) : .72);
// A coherent progression, not five independent 'fill the frame' portraits.
const growth = def.id==="cuerno" ? CUERNO_PORTRAIT_GROWTH[evo] : ["kilo","stitcho","chispin","cat"].includes(def.id)?[.72,.79,.86,.93,1][evo]:1;
const byHeight = safeH * growth / Math.max(1, baseH * envelope);
const byWidth = safeW / Math.max(1, baseH * visualAspect);
const scale = Math.max(.34, Math.min(byHeight, byWidth));
const foot = bh * (hero ? (evo >= 3 ? .88 : .90) : .86);
return { scale, foot, visualAspect, envelope };
}
const TITLE_E2E = new URLSearchParams(location.search).has("e2e");
const ROSTER_BY_ID = new Map(ROSTER.map((def, index) => [def.id, { def, index }]));
let selectedId = "kilo";
let selectedCatForm = 0;
let pendingStartKind = "new";
let tick = 0;
let raf = 0;
let portraitCanvases = [];
// Center character keeps 24fps; side previews refresh only when needed.
let portraitResizeObserver = null;
const SIDE_PREVIEW_INTERVAL_MS = 190;
const portraitClock = createFixedClock({ stepMs: 1000 / 20, maxSteps: 1 });

const HERO_SHOWCASE = Object.freeze({
kilo:    ["idle","victory","idle"],
stitcho: ["idle","attack","victory"],
chispin: ["idle","cast","victory"],
cat:     ["idle","attack","victory"],
dragon:  ["idle","jump","victory"],
dino:    ["idle","attack","victory"],
frita:   ["run","attack","victory"],
pizza:   ["jump","idle","victory"],
yomi:    ["idle","attack","idle"],
cuerno:  ["idle","victory","jump"],
});

function readSave() { return saveStore.readRaw(); }
function resumeCatForm(){
 const save=readSave();if(!save||canonId(save.id)!=='cat')return null;
 const requested=globalThis.__ohanaResumeForm;
 const max=unlockedEvolution(save);
 return Number.isInteger(requested)&&requested>=0&&requested<=max?requested:Math.max(0,Math.min(max,Number(save.evo)||0));
}

function paintPortraits(now = performance.now()) {
if (!menuPaintAllowedInDocument(document)) {
  raf = 0;
  portraitClock.reset();
  return;
}
portraitClock.advance(now, () => {
  tick += 2;
  for (const cv of portraitCanvases) {
    if(!cv.getClientRects().length)continue;
    const card = cv.closest(".char-card");
    if (!card || card.getAttribute("aria-hidden") === "true") continue;
    const entry = ROSTER_BY_ID.get(cv.dataset.id);
    if (!entry) continue;
    const hero = card.classList.contains("selected");
    // Atrium shows all ten; its distant characters are stills with rare
    // refreshes, while immediate neighbors retain their short 120ms cadence.
    const neighbor = card.classList.contains("is-prev") || card.classList.contains("is-next");
    const previewInterval = neighbor ? SIDE_PREVIEW_INTERVAL_MS : 900;
    if (!hero && !cv._needsFit && now - (cv._lastPaintAt || 0) < previewInterval) continue;
    cv._lastPaintAt = now;
    const { def, index: idx } = entry;
    const c = cv._context || (cv._context = cv.getContext("2d", { alpha: true }));
    fitCanvas(cv);
    const dpr = cv._dpr || 1;
    const bw = cv.width / dpr, bh = cv.height / dpr;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const qaEvo = TITLE_E2E && Number.isInteger(window.__OHANA_TITLE_EVO_OVERRIDE)
      ? Math.max(0, Math.min(4, window.__OHANA_TITLE_EVO_OVERRIDE))
      : null;
    const evo = hero ? (qaEvo ?? (def.id === "cat" ? selectedCatForm : Math.floor(tick / 220) % 5)) : 1;
    if (cv._evo === undefined) cv._evo = evo;
    if (cv._evo !== evo) { cv._burst = 90; cv._evo = evo; }
    cv._burst = Math.max(0, (cv._burst || 0) - 2);
    cv._atk = Math.max(0, (cv._atk || 0) - 2);
    if (hero && tick % 640 === 0) cv._atk = 14;
    const form = (def.forms && def.forms[evo]) || { w: 28, h: 28, color: def.color };
    const at = tick * 0.5 + idx * 24;
    const profile = motionProfile(def);
    const showcaseT = (at + idx * 28) % 360;
    const showcasePhase = showcaseT % 120;
    const showcaseSlot = Math.floor(showcaseT / 120) % 3;
    const casting = hero && showcasePhase >= 72 && showcasePhase < 98;
    const attacking = hero && showcasePhase >= 103 && showcasePhase < 115;
    const personality = HERO_SHOWCASE[def.id] || HERO_SHOWCASE.kilo;
    const poseIndex = showcasePhase < 44 ? 0 : showcasePhase < 88 ? 1 : 2;
    let showcasePose = hero ? personality[poseIndex] : "idle";
    let showcaseMove = null;
    let stitchoBeat = "", cuernoBeat = "", cuernoMagicSlot = -1;
    if (hero && def.id === "cuerno" && TITLE_E2E) {
      const choice = window.__OHANA_TITLE_CUERNO_BEAT;
      if (["curious","shy","prance","stargaze","sneeze","bow"].includes(choice)) {
        cuernoBeat = choice;
        showcasePose = "idle";
      }
    }
    if (hero && def.id === "cuerno" && TITLE_E2E) {
      const forcedMagic = window.__OHANA_TITLE_CUERNO_MAGIC;
      if (Number.isInteger(forcedMagic) && forcedMagic >= 0 && forcedMagic <= 3) {
        showcasePose = "cast";
        cuernoMagicSlot = forcedMagic;
      }
    }
    // V69 QA-only posture audit, never an input in normal gameplay.
    if (hero && def.id === "cuerno" && TITLE_E2E &&
      ["victory","hurt","dead"].includes(window.__OHANA_TITLE_CUERNO_STATE))
      showcasePose = window.__OHANA_TITLE_CUERNO_STATE;
    if (hero && def.id === "stitcho") {
      const forced = TITLE_E2E && Number.isInteger(window.__OHANA_TITLE_STITCHO_PHASE)
        ? Math.max(0, Math.min(119, window.__OHANA_TITLE_STITCHO_PHASE))
        : showcasePhase;
      if (forced < 26) { showcasePose = "idle"; stitchoBeat = "smirk"; }
      else if (forced < 48) { showcasePose = "wall"; showcaseMove = "climb"; stitchoBeat = "wall-peek"; }
      else if (forced < 72) { showcasePose = "run"; showcaseMove = "roll"; stitchoBeat = "plasma-roll"; }
      else if (forced < 96) { showcasePose = "attack"; stitchoBeat = "claw-swipe"; }
      else { showcasePose = "victory"; stitchoBeat = "nebula-laugh"; }
    }
    const bob = Math.sin(tick * 0.03 * profile.pace + idx + profile.sway) * (hero ? 4.5 : 2);
    const sway = Math.sin(tick * 0.02 * profile.pace + idx * 1.3) * 0.035 * profile.sway;
    const showcaseSpeed = Math.max(0.6, Math.min(2.8, (form.speed || def.speed || 4) * 0.38));
    const dummy = {
      id: def.id,
      x: -16,
      y: -32,
      w: 32,
      h: 32,
      facing: 1,
      grounded: true,
      vx: casting || attacking ? 0 : (hero ? showcaseSpeed : 0.4),
      evo,
      color: form.color || def.color,
      melee: attacking ? Math.max(1, 10 - (showcasePhase - 103)) : (cv._atk || 0),
      evoBurst: cv._burst || 0,
      evoBurstMax: 90,
      visualScale: 1,
      _poseOverride: showcasePose,
      _move: showcaseMove,
      _cuernoBeat: cuernoBeat,
      _cuernoMagicSlot: cuernoMagicSlot,
    };
    if (hero && def.id === "cuerno") {
      if (cv.dataset.cuernoBeat !== cuernoBeat) cv.dataset.cuernoBeat = cuernoBeat;
      if (cv.dataset.cuernoMagic !== String(cuernoMagicSlot)) cv.dataset.cuernoMagic = String(cuernoMagicSlot);
      if (cv.dataset.cuernoState !== showcasePose) cv.dataset.cuernoState = showcasePose;
      if (card.dataset.cuernoBeat !== cuernoBeat) card.dataset.cuernoBeat = cuernoBeat;
      if (card.dataset.cuernoMagic !== String(cuernoMagicSlot)) card.dataset.cuernoMagic = String(cuernoMagicSlot);
      if (card.dataset.cuernoState !== showcasePose) card.dataset.cuernoState = showcasePose;
    } else {
      if (cv.hasAttribute("data-cuerno-beat")) delete cv.dataset.cuernoBeat;
      if (cv.hasAttribute("data-cuerno-magic")) delete cv.dataset.cuernoMagic;
      if (cv.hasAttribute("data-cuerno-state")) delete cv.dataset.cuernoState;
      if (card.hasAttribute("data-cuerno-beat")) delete card.dataset.cuernoBeat;
      if (card.hasAttribute("data-cuerno-magic")) delete card.dataset.cuernoMagic;
      if (card.hasAttribute("data-cuerno-state")) delete card.dataset.cuernoState;
    }
    if (hero && def.id === "stitcho") {
      if (cv.dataset.stitchoBeat !== stitchoBeat) cv.dataset.stitchoBeat = stitchoBeat;
      if (card.dataset.stitchoBeat !== stitchoBeat) card.dataset.stitchoBeat = stitchoBeat;
    } else {
      if (cv.hasAttribute("data-stitcho-beat")) delete cv.dataset.stitchoBeat;
      if (card.hasAttribute("data-stitcho-beat")) delete card.dataset.stitchoBeat;
    }
    if (showcasePose === "jump") {
      dummy.grounded = false;
      dummy.vy = -3;
    }
    if (showcasePose === "run") dummy.vx = def.id === "stitcho" ? 0 : Math.max(dummy.vx, showcaseSpeed * 1.35);
    if (casting) {
      const abilityId = def.abilities && def.abilities[showcaseSlot];
      dummy._cast = {
        slot: showcaseSlot,
        id: abilityId,
        form: evo,
        t: at - (showcasePhase - 72),
      };
    }
    const fit = portraitFit(def, evo, bw, bh, hero);
    dummy.visualScale = fit.scale;
    const footY = fit.foot;
    // Canvas draw state changes on every frame, but DOM attributes should not.
    // Writing dataset on every 24-fps tick causes unnecessary style invalidation.
    const fitStamp = evo + ":" + fit.scale.toFixed(4) + ":" + fit.envelope.toFixed(2);
    if (cv._fitStamp !== fitStamp) {
      cv._fitStamp = fitStamp;
      cv.dataset.evo = String(evo);
      cv.dataset.fitScale = fit.scale.toFixed(4);
      cv.dataset.fitEnvelope = fit.envelope.toFixed(2);
      if (def.id === "cuerno") cv.dataset.cuernoGrowth = CUERNO_PORTRAIT_GROWTH[evo].toFixed(2);
      else if (cv.hasAttribute("data-cuerno-growth")) delete cv.dataset.cuernoGrowth;
      card.dataset.evo = String(evo);
    }
    c.save();
    c.translate(bw / 2, footY);
    c.scale(1, 0.22);
    // Canvas gradients are expensive objects; keep them until size/aura changes.
    // Preserve the same pixel colors for every hero and evolution.
    const aura = hero ? (def.id==="cuerno"&&evo===4 ? "legend" : "hero") : "side";
    const glowKey = cv.width + ":" + cv.height + ":" + aura;
    if (cv._glowKey !== glowKey) {
      const glow = c.createRadialGradient(0, 0, 8, 0, 0, Math.max(36, bw * 0.42));
      glow.addColorStop(0, aura==="legend" ? "rgba(177, 148, 236, 0.52)"
        : aura==="hero" ? "rgba(255, 214, 120, 0.72)" : "rgba(0,0,0,0.35)");
      glow.addColorStop(1, "rgba(0,0,0,0)");
      cv._glow = glow;
      cv._glowKey = glowKey;
    }
    c.fillStyle = cv._glow;
    c.beginPath();
    c.arc(0, 0, Math.max(36, bw * 0.42), 0, Math.PI * 2);
    c.fill();
    c.restore();
    c.save();
    c.translate(bw / 2, footY + bob * (bh / 220));
    if (hero) c.rotate(sway);
    drawCharacter(c, dummy, { x: 0, y: 0 }, at);
    c.restore();
    // Labels and evolution dots change only when the selection/form does.
    if (cv._labelEvo !== evo || cv._labelHero !== hero) {
      cv._labelEvo = evo; cv._labelHero = hero;
      const role = card.querySelector(".role");
      if (role) {
        const en = (def.evoNames && def.evoNames[evo]) || form.name || def.name;
        role.textContent = hero ? en : def.name;
      }
      const rail = card.querySelector(".form-rail");
      if (rail) {
        rail.querySelectorAll("i").forEach((dot, n) => {
          dot.classList.toggle("on", hero && n <= evo);
          dot.classList.toggle("now", hero && n === evo);
        });
      }
    }
  }
});
raf = requestAnimationFrame(paintPortraits);
}

function fitCanvas(cv) {
if (cv._needsFit === false) return;
const box = cv.parentElement || cv;
const w = Math.max(40, Math.round(box.clientWidth));
const h = Math.max(40, Math.round(box.clientHeight));
const maxDpr = w * h > 120000 ? 1.45 : 1.65;
// Side silhouettes are smaller, dimmed and need a single physical pixel per
// CSS pixel. The selected hero retains its high-resolution authored artwork.
const sidePreview = !cv.closest(".char-card")?.classList.contains("selected");
const dpr = Math.min(sidePreview ? 1 : maxDpr, window.devicePixelRatio || 1);
const W = Math.round(w * dpr), H = Math.round(h * dpr);
if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv._glowKey = null; }
cv._dpr = dpr;
cv._needsFit = false;
}

function selectionStatus() {
const wrap = document.getElementById("chars");
if (!wrap) return null;

let el = wrap.querySelector(".character-selection-status");
if (!el) {
  el = document.createElement("p");
  el.className = "character-selection-status visually-hidden";
  el.setAttribute("role", "status");
  el.setAttribute("aria-live", "polite");
  el.setAttribute("aria-atomic", "true");
  wrap.appendChild(el);
}
return el;
}

function syncCatFormPicker() {
  const picker=document.getElementById("cat-form-picker");
  const group=document.getElementById("cat-form-buttons");
  const def=ROSTER.find(h=>h.id==="cat");
  if(!picker||!group||!def)return;
  picker.hidden=selectedId!=="cat";
  if(!group.children.length)for(let i=0;i<def.forms.length;i++){
    const btn=document.createElement("button");
    btn.type="button";btn.dataset.catForm=String(i);
    btn.textContent=(i+1)+" · "+def.forms[i].name;
    btn.addEventListener("click",()=>{
      selectedCatForm=i;
      const save=readSave();
      if(save&&canonId(save.id)==='cat'){
       globalThis.__ohanaResumeForm=i<=unlockedEvolution(save)?i:null;
       dispatchEvent(new Event('ohana-resume-form-change'));
      }
      syncCatFormPicker();
      for(const cv of portraitCanvases)if(cv.dataset.id==="cat"){cv._needsFit=true;cv._lastPaintAt=0;}
    });
    group.appendChild(btn);
  }
  for(const btn of group.children){
    const on=Number(btn.dataset.catForm)===selectedCatForm;
    btn.classList.toggle("active",on);
    btn.setAttribute("aria-pressed",String(on));
    const save=readSave();
    const available=save&&canonId(save.id)==='cat'&&Number(btn.dataset.catForm)<=unlockedEvolution(save);
    btn.dataset.resumeUnlocked=String(!!available);
    btn.title=available?'Desbloqueada: puedes continuar con esta forma':'Para Continuar, desbloquea esta evolución en la partida';
  }
  const label=document.getElementById("selected-hero-form");
  if(selectedId==="cat"&&label)label.textContent=def.forms[selectedCatForm].name+" · Forma "+(selectedCatForm+1)+"/5";
}

function mark(id) {
selectedId = id;
const cards = [...document.querySelectorAll("#chars-grid .char-card")];
const ids = cards.map((el) => el.dataset.id);
const i = Math.max(0, ids.indexOf(id));
const prev2 = ids[(i - 2 + ids.length) % ids.length];
const prev = ids[(i - 1 + ids.length) % ids.length];
const next = ids[(i + 1) % ids.length];
const next2 = ids[(i + 2) % ids.length];
const atriumMode = document.getElementById("char-select")?.classList.contains("atrium-on") || false;

cards.forEach((el) => {
  const selected = el.dataset.id === id;
  // V100 Especial: all ten heroes share a single native, accessible grid.
  const visible = true;
  const wasVisible = el.getAttribute("aria-hidden") !== "true";
  el.classList.toggle("selected", selected);
  el.classList.remove("is-prev2", "is-prev", "is-next", "is-next2");
  if (selected || visible !== wasVisible) {
    const canvas = el.querySelector("canvas");
    if (canvas) { canvas._needsFit = true; canvas._lastPaintAt = 0; }
  }
  // Release GPU memory when a card drops out of the three visible slots.
  // Resizing a canvas to 1x1 clears its backing store, but never deletes it.
  const canvas = el.querySelector("canvas");
  if (!visible && canvas && (canvas.width > 1 || canvas.height > 1)) {
    canvas.width = 1;
    canvas.height = 1;
    canvas._needsFit = true;
    canvas._lastPaintAt = 0;
  }
  el.tabIndex = visible ? 0 : -1;
  el.setAttribute("aria-hidden", String(!visible));
  el.setAttribute("aria-pressed", String(selected));
  if (selected) el.setAttribute("aria-current", "true");
  else el.removeAttribute("aria-current");

  const def = ROSTER.find((item) => item.id === el.dataset.id);
  if (def) {
    const form = def.forms?.[0]?.name || "Forma inicial";
    el.setAttribute(
      "aria-label",
      (selected ? "Seleccionado: " : "") +
      def.name + ". " + form + ". " +
      "Manejo " + (difficulty(def.id) === 1 ? "fácil" : difficulty(def.id) === 3 ? "difícil" : "media")
    );
  }
});

const selectedDef = ROSTER.find((item) => item.id === id);
if (selectedDef) {
  const heroName = document.getElementById("selected-hero-name");
  const heroForm = document.getElementById("selected-hero-form");
  const heroDifficulty = document.getElementById("selected-hero-difficulty");
  const heroLine = document.getElementById("selected-hero-line");
  const rank = difficulty(selectedDef.id);
  if (heroName) heroName.textContent = selectedDef.name;
  if (heroForm) heroForm.textContent = selectedDef.evoNames?.[0] || selectedDef.forms?.[0]?.name || "Forma inicial";
  syncCatFormPicker();
  if (heroDifficulty) heroDifficulty.textContent = "Manejo " + (rank === 1 ? "fácil" : rank === 3 ? "difícil" : "media");
  const mastery = masteryOf(selectedDef.id);
  if (heroLine) {
    heroLine.textContent = (HERO_LINES[selectedDef.id] || mastery.desc || "Cinco formas. Tres poderes. Una identidad propia.") + " · " + mastery.name;
    heroLine.setAttribute("data-mastery", mastery.id);
  }
  const menu = document.getElementById("char-select");
  menu?.style.setProperty("--hero-tint", selectedDef.color);
  if (menu) {
    menu.dataset.hero = selectedDef.id;
    menu.dataset.heroName = selectedDef.name;
  }
  dispatchEvent(new CustomEvent("ohana-title-hero", { detail: { id:selectedDef.id, color:selectedDef.color, name:selectedDef.name } }));
}
const status = selectionStatus();
if (status && selectedDef) {
  status.textContent =
    "Personaje seleccionado: " + selectedDef.name +
    ". " + (selectedDef.forms?.[0]?.name || "Forma inicial") +
    ". Elige cualquier personaje del panel.";
}

const focused = document.activeElement;
if (focused?.classList.contains("char-card") && focused.getAttribute("aria-hidden") === "true") {
  cards[i]?.focus();
}
syncDots();
}

function stepRoster(key) {
const cards = [...document.querySelectorAll("#chars-grid .char-card")];
const ids = cards.map((el) => el.dataset.id);
if (!ids.length) return;
const i = Math.max(0, ids.indexOf(selectedId));
const grid = document.getElementById("chars-grid");
const columns = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length;
const next = rosterIndex(i, key, ids.length, columns);
mark(ids[next]);
cards[next].focus({ preventScroll: true });
cards[next].scrollIntoView({ block: "nearest", inline: "nearest" });
sfx("ui");
}

function buildDots() {
const grid = document.getElementById("chars-grid");
const wrap = document.getElementById("chars");
if (!grid || !wrap || wrap.querySelector(".chars-dots")) return;
const dots = document.createElement("div");
dots.className = "chars-dots";
dots.setAttribute("aria-hidden", "true");
grid.querySelectorAll(".char-card").forEach((el) => {
  const i = document.createElement("i");
  i.dataset.id = el.dataset.id;
  const def = ROSTER.find((r) => r.id === el.dataset.id);
  if (def) i.style.setProperty("--dot", def.color);
  dots.appendChild(i);
});
wrap.appendChild(dots);
let tm = 0;
grid.addEventListener("scroll", () => {
  clearTimeout(tm);
  tm = setTimeout(syncDots, 60);
}, { passive: true });
}

function syncDots() {
const dots = document.querySelector("#chars .chars-dots");
if (!dots) return;
dots.querySelectorAll("i").forEach((i) => i.classList.toggle("on", i.dataset.id === selectedId));
}

function startSelected(chosenResumeForm = null) {
  let result=null;
  dispatchEvent(new CustomEvent("ohana-start", { detail: {
    id:selectedId,
    startForm:selectedId==='cat'
      ? pendingStartKind==='new'
        ? (Number.isInteger(globalThis.__ohanaStartForm)?globalThis.__ohanaStartForm:selectedCatForm)
        : pendingStartKind==='resume' ? (Number.isInteger(chosenResumeForm) ? chosenResumeForm : resumeCatForm()) : null
      : null,
    onResult:(ok,error)=>{result={ok,error};}
  }}));
  if(result&&!result.ok)throw result.error||new Error("La aventura no pudo arrancar.");
}

function saveSummaryText(save) {
  const hero = ROSTER.find((r) => r.id === save.id);
  const form = hero?.evoNames?.[save.evo];
  const room = save.roomId === "w1-final" ? "El Corazón de Ohana"
    : WORLD1_THEMES[save.roomId?.slice(3)]?.name || save.roomId;
  // Seals live both in the save and in the island-wide ohana-w1-seals-v1.
  const seals = new Set([...save.seals, ...readWorld1Seals()]);
  return {
    canContinue: !!hero,
    line: `${hero?.name || ROLES[save.id] || save.id}${form ? " · " + form : ""} — ${room} · ${seals.size}/10 sellos · ${Math.floor(save.xp)} XP`
  };
}

let confirmReturnFocus = null;
function confirmNewGame(source, save) {
  const { canContinue, line } = saveSummaryText(save);
  let dialog = document.getElementById("new-game-confirm");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "new-game-confirm";
    dialog.className = "new-game-confirm";
    dialog.setAttribute("aria-labelledby", "new-game-confirm-title");
    dialog.innerHTML = `<h2 id="new-game-confirm-title">¿Empezar de cero?</h2>
      <p>Ya tienes una partida guardada:</p>
      <p class="new-game-confirm-save"></p>
      <p>Empezar una nueva la borrará. Quedará una copia de seguridad en este navegador.</p>
      <div class="new-game-confirm-actions">
        <button type="button" class="cta primary" data-confirm="continue">Continuar tu historia</button>
        <button type="button" class="cta ghost" data-confirm="cancel">Cancelar</button>
        <button type="button" class="cta ghost danger" data-confirm="new">Borrar y empezar de cero</button>
      </div>`;
    document.body.append(dialog);
    dialog.addEventListener("close", () => confirmReturnFocus?.focus?.({ preventScroll: true }));
  }
  dialog.querySelector(".new-game-confirm-save").textContent = line;
  const continueBtn = dialog.querySelector('[data-confirm="continue"]');
  continueBtn.hidden = !canContinue;
  continueBtn.onclick = () => { dialog.close(); selectedId = save.id; mark(save.id); begin("resume"); };
  dialog.querySelector('[data-confirm="cancel"]').onclick = () => dialog.close();
  dialog.querySelector('[data-confirm="new"]').onclick = () => { dialog.close(); begin("new", source, true); };
  if (typeof dialog.showModal !== "function") { // very old browser: default answer is cancel
    if (confirm(`Ya tienes una partida guardada:\n${line}\n\n¿Borrarla y empezar de cero?`)) begin("new", source, true);
    return;
  }
  if (dialog.open) return;
  confirmReturnFocus = document.activeElement;
  dialog.showModal();
  // Continuar is the safe default: focused, first, and what Enter triggers.
  (canContinue ? continueBtn : dialog.querySelector('[data-confirm="cancel"]')).focus({ preventScroll: true });
}

function begin(kind,source="title",confirmed=false) {
// Anti-borrado: no "new" route (Jugar solo, Nueva partida, Atlas, camp)
// erases a save without explicit confirmation. The gate runs before touching
// pendingStartKind/__ohanaStart* so cancelling leaves no half-set state.
if (kind === "new" && !confirmed) {
  const save = saveStore.summary();
  if (save) { confirmNewGame(source, save); return; }
}
pendingStartKind=kind;
// The campsite already chose its own evolution. Do not overwrite it with the dossier.
if(kind==="new"&&source!=="camp"&&source!=="atlas"){
  globalThis.__ohanaStartHero=selectedId;
  globalThis.__ohanaStartForm=selectedId==="cat"?selectedCatForm:null;
}
document.getElementById("ohana-start-error")?.remove();
const def = ROSTER.find((r) => r.id === selectedId);
const name = def ? def.name : "Ohana";
if (kind === "new") {
  let cleared = false;
  try {
    cleared = saveStore.clear(); // backs up to ohana.bak first; false = kept
    if (cleared) localStorage.removeItem("ohana-resume");
  } catch (e) {}
  if (!cleared && saveStore.summary()) {
    // A save exists but could not be backed up/erased: never start over it.
    let msg = document.getElementById("ohana-start-error");
    if (!msg) {
      msg = document.createElement("p"); msg.id = "ohana-start-error"; msg.setAttribute("role", "alert");
      msg.style.cssText = "color:#ffe6ef;background:#6b2445;padding:10px 14px;border:1px solid #ffc1dd;border-radius:12px;text-align:center;max-width:36rem;margin:8px auto;";
      (document.getElementById("menu-row") || document.body).appendChild(msg);
    }
    msg.textContent = "No se pudo hacer copia de seguridad de tu partida, así que no se ha borrado nada. Libera espacio en el navegador o continúa tu historia.";
    return;
  }
}
if (kind === "resume") {
  try { localStorage.setItem("ohana-resume", "1"); } catch (e) {}
}
// Capture the deliberate selection before an async introduction can rerender the camp.
const resumeForm=kind==='resume' ? resumeCatForm() : null;
playIntro(kind, name, () => startSelected(resumeForm), selectedId, {resumeForm});
}

function applyLook() {
const paint = getLook() === "paint";
document.querySelectorAll(".look-switch button").forEach((b) => {
  const on = b.dataset.look === (paint ? "paint" : "vector");
  b.classList.toggle("on", on);
  b.setAttribute("aria-pressed", on ? "true" : "false");
});
document.querySelectorAll(".portrait").forEach((box) => {
  const hasPaintedArt = !!box.querySelector("img.portrait-art");
  box.classList.toggle("has-art", paint && hasPaintedArt);
});
}

function mountLook(wrap) { wrap?.querySelector(".look-switch")?.remove(); }

function enhance() {
const wrap = document.getElementById("chars");
if (!wrap || !wrap.querySelector(".char-card")) {
  setTimeout(enhance, 60);
  return;
}
wrap.querySelectorAll(".char-card").forEach((el) => {
  const def = ROSTER.find((r) => r.id === el.dataset.id);
  if (!def) return;
  el.style.setProperty("--tint", def.color);
  if (!el.querySelector("canvas")) {
    el.insertAdjacentHTML("afterbegin", '<div class="portrait"><canvas data-id="' + def.id + '" width="420" height="320"></canvas></div>');
    const title = el.querySelector("h3");
    if (title) title.textContent = def.name;
    const role = el.querySelector(".role");
    if (role) {
      const rank = difficulty(def.id);
      const label = rank === 1 ? "Fácil" : rank === 3 ? "Difícil" : "Media";
      role.textContent = label;
      role.classList.remove("r1", "r2", "r3");
      role.classList.add("r" + rank);
    }
  }
  if (!el.querySelector(".form-rail")) {
    const rail = document.createElement("span");
    rail.className = "form-rail";
    rail.setAttribute("aria-hidden", "true");
    rail.innerHTML = "<i></i><i></i><i></i><i></i><i></i>";
    el.appendChild(rail);
  }
  el.addEventListener("pointerdown", () => mark(def.id));
  el.addEventListener("focus", () => mark(def.id));
  el.addEventListener("pointerenter", () => { if (selectedId !== def.id) sfx("ui"); });
});
portraitCanvases = [...wrap.querySelectorAll(".char-card canvas")];
portraitCanvases.forEach((cv, index) => {
  cv.dataset.order = String(index);
  cv._needsFit = true;
  cv._lastPaintAt = 0;
});
if (typeof ResizeObserver !== "undefined") {
  portraitResizeObserver?.disconnect();
  portraitResizeObserver = new ResizeObserver(entries => {
    for (const entry of entries) {
      const cv = entry.target.querySelector("canvas");
      if (cv) { cv._needsFit = true; cv._lastPaintAt = 0; }
    }
  });
  for (const cv of portraitCanvases) portraitResizeObserver.observe(cv.parentElement || cv);
}
mountLook(wrap);
applyLook();
buildDots();
// V100 Especial: native grid selection, no carousel arrow controls.
mark(selectedId);
mountHokuAtlas({select:id=>dispatchEvent(new CustomEvent("ohana-select",{detail:{id}})),onBegin:()=>begin("new","atlas"),onContinue:()=>document.getElementById('btn-continue')?.click(),onStory:()=>playTitleIntro({replay:true}),onHome:()=>playTitleIntro({home:true})});
const replay = document.createElement("button");
replay.id = "btn-replay-welcome"; replay.type = "button"; replay.className = "cta ghost";
replay.textContent = "Ver la bienvenida";
replay.onclick = () => playTitleIntro({replay:true});
document.getElementById("menu-row")?.appendChild(replay);
const play = document.getElementById("btn-play");
const neu = document.getElementById("btn-new");
if (play) play.onclick = () => begin("new");
if (neu) neu.onclick = () => begin("new");
addEventListener("ohana-select", (e) => {
  if (!document.body.classList.contains("playing") && ROSTER.some((r) => r.id === e.detail?.id)) mark(e.detail.id);
});
function refreshContinue() {
  const save = readSave();
  const cont = document.getElementById("btn-continue");
  if (!cont) return;
  const id = save && canonId(save.id);
  if (id && ROSTER.some((r) => r.id === id)) {
    cont.classList.remove("hidden");
    cont.disabled = false;
    cont.classList.replace("ghost", "primary"); // Continuar is the safe default
    document.getElementById("btn-play")?.classList.replace("primary", "ghost");
    const form=id==='cat'?resumeCatForm():null;
    cont.textContent=form!==null?'Continuar · '+(ROSTER.find(h=>h.id==='cat')?.evoNames[form]||'Michicornio'):'Continuar';
    cont.title=form!==null?'Recupera tu capítulo con la forma '+(form+1)+' desbloqueada':'Retoma el guardado existente';
    cont.onclick = () => { selectedId = id; mark(id); begin("resume"); };
  } else {
    cont.classList.add("hidden");
    cont.disabled = true;
    cont.classList.replace("primary", "ghost");
    document.getElementById("btn-play")?.classList.replace("ghost", "primary");
  }
}
refreshContinue();
addEventListener('ohana-resume-form-change',refreshContinue);
addEventListener("keydown", (e) => {
  if (document.body.classList.contains("playing")||document.body.classList.contains("hoku-atlas-on")) return;
  if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) {
    if (!document.body.classList.contains("intro-complete")) return;
    if (document.querySelector("#start-intro.show, [data-dialog].open, [data-dialog].show, dialog[open]")) return;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const target = e.target;
    if (target?.closest("input, select, textarea, [contenteditable], [role='slider']")) return;
    if (target?.closest("button, a") && !target.closest("#chars-grid")) return;
    e.preventDefault();
    stepRoster(e.key);
    return;
  }
  if (e.key !== "Enter" || e.repeat || document.activeElement?.closest("button, a")) return;
  if (document.querySelector("#start-intro.show") || document.querySelector("[data-dialog].open, [data-dialog].show, dialog[open]")) return;
  const save = readSave();
  const id = save && canonId(save.id);
  if (id && ROSTER.some((r) => r.id === id)) {
    selectedId = id;
    mark(id);
    begin("resume");
  } else begin("new");
});
const mo = new MutationObserver(() => {
  if (menuPaintAllowedInDocument(document) && !raf) paintPortraits();
  if (menuPaintAllowedInDocument(document)) refreshContinue();
});
mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
paintPortraits();
document.documentElement.dataset.ohanaMenuReady = "true";
dispatchEvent(new Event("ohana-menu-ready"));
}
document.addEventListener("visibilitychange", () => {
  if (menuPaintAllowedInDocument(document) && !raf) {
    portraitClock.reset();
    for (const cv of portraitCanvases) cv._lastPaintAt = 0;
    raf = requestAnimationFrame(paintPortraits);
  }
});
function armMenu() {
const play = document.getElementById("btn-play");
const neu = document.getElementById("btn-new");
if (play) play.onclick = () => begin("new");
if (neu) neu.onclick = () => begin("new");
}
armMenu();
// V36: la portada tiene una entrada cinematográfica real. El selector se activa después del reveal.
playTitleIntro();
enhance();

function paintDifficulty() {
let cur = "normal";
try { cur = localStorage.getItem("ohana-difficulty") || "normal"; } catch (e) {}
document.querySelectorAll("#difficulty button").forEach((b) => {
  const on = b.dataset.diff === cur;
  b.classList.toggle("on", on);
  b.setAttribute("aria-pressed", on ? "true" : "false");
});
}
const diff = document.getElementById("difficulty");
if (diff) {
diff.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  try { localStorage.setItem("ohana-difficulty", b.dataset.diff); } catch (err) {}
  paintDifficulty();
});
paintDifficulty();
}
