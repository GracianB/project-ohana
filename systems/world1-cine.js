import {finalRitualFighter} from './final-ritual.js';
import {cachedGradient} from './canvas-gradient-cache.js';
import {buildChapterFilm,drawChapterFilm,stopChapterMedia} from './chapter-cinema.js';
import {drawFamilyActor,tryFamilyActorAdapter} from './family-actor.js';
import {holdAdventureFinalScene} from '../multiplayer/adventure-finale.js';
import {KEEPSAKES,GUARDIAN_TACTICS,drawKeepsake} from './keepsakes.js';
import {drawChapterBossV2} from './chapter-boss-art-v2.js';
import {drawQuimeraCreature} from './quimera-art.js';
import {drawCraftedScene} from '../worlds/ohana-crafted-scenes.js';
import {drawHarborWelcome} from '../worlds/ohana-environments.js';
// OHANA V467 · MUNDO 1 · Cinemáticas con UNA sola historia.
// Intro → (por sala) llegada + despertar del héroe → aparición de la Quimera →
// diez recuerdos → caída de la Quimera → reencuentro de la familia.
// Historia: el Eco robó la canción de cada héroe y los dispersó por diez salas.
// Cada sala restaura a uno; la Quimera es la unión corrupta de todos. Al vencerla
// las diez luces y sus objetos personales vuelven a casa.
//
// CÓMO ENGANCHARLO:
//   import * as W1Cine from "./world1-cine.js";   (o window.OhanaWorld1Cine)
//   W1Cine.playWorld1Cine(g, "intro")                 // al empezar Mundo 1
//   W1Cine.playWorld1Cine(g, "roomEnter", "dino")     // al entrar en w1-dino (1.ª vez)
//   W1Cine.playWorld1Cine(g, "awaken", "dino")        // tras awardSeal (onWorld1Beat "seal")
//   W1Cine.playWorld1Cine(g, "bossIntro")             // al aparecer la Quimera
//   W1Cine.playWorld1Cine(g, "bossDefeat") → al acabar encadena "ending" solo
//   cada tick: if (W1Cine.updateWorld1Cine(g)) return;   // true = cinemática activa (pausa el juego)
//   avanzar: skipWorld1Cine(g); saltar escena: dismissWorld1Cine(g)
//   dibujo final: W1Cine.drawWorld1Cine(ctx, g, W, H, t, { drawActor })
//   g.onWorld1CineEnd?.(id) se llama al terminar cada escena (p.ej. ending → reencuentro).
// Sin degradados por fotograma, sin Math.random, geometría finita, textos en español.
import { WORLD1_ORDER, WORLD1_THEMES } from "./world1-rooms.js";
import { WORLD1_ROOM_STORY, CHAPTER_ARRIVALS, FUSION_STORY, WORLD1_ENDING, WORLD1_TITLE, WORLD1_PREMISE } from "./world1-story.js";
import { heroDisplayName } from "./world1-select.js";

const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ALL = WORLD1_ORDER;
const REUNION = [...ALL, 'nacar', 'ia'];
const REUNION_POSITIONS = {
  portrait:[[.18,.41,.84],[.39,.40,.86],[.60,.41,.84],[.79,.42,.82],
    [.14,.52,.92],[.34,.51,.96],[.57,.50,.94],[.81,.53,.93],
    [.19,.64,1.02],[.42,.63,1.04],[.65,.64,1.02],[.83,.65,.97]],
  wide:[[.20,.50,.76],[.30,.48,.79],[.39,.47,.72],[.49,.46,.75],
    [.61,.47,.76],[.72,.48,.77],[.81,.52,.76],[.18,.61,.91],
    [.30,.63,.94],[.43,.60,.86],[.64,.61,.93],[.77,.63,.91]]
};
const REUNION_KEEPSAKES=[['kilo',-.97],['stitcho',.02],['dino',.99]];
const BACKDROPS = {
  mirrors: new URL('../assets/cinema/sala-de-espejos.webp', import.meta.url).href,
  home: new URL('../assets/cinema/bahia-del-reencuentro.webp', import.meta.url).href,
  kiloArrival:new URL('../assets/worlds/kilo-a1/arroyo.webp',import.meta.url).href,
  kiloFarewell:new URL('../assets/worlds/kilo-a1/tambor.webp',import.meta.url).href
};
const SCENE_BACKDROPS={
  keepsakeIntro:'mirrors',keepsakeRescue:'mirrors',bossIntro:'mirrors',bossDefeat:'mirrors',ending:'home'
};
const backdropImages = new Map();
function requestBackdrop(name) {
  if (!name || typeof Image === 'undefined') return null;
  if (!backdropImages.has(name)) {
    const image=new Image();
    image.src=BACKDROPS[name];
    backdropImages.set(name,image);
  }
  return backdropImages.get(name);
}
function drawBackdrop(ctx, name, W, H, progress, reduced) {
  const image=requestBackdrop(name);
  if (!image?.complete || !image.naturalWidth) return false;
  const amount=reduced ? .5 : progress;
  const portrait=W<H,stageHeight=portrait?H*.77:H;
  const scale=Math.max(W/image.naturalWidth,stageHeight/image.naturalHeight)*(1.024+amount*.038);
  const width=image.naturalWidth*scale,height=image.naturalHeight*scale;
  const focus=name==='home'?.58:.5;
  ctx.drawImage(image,(W-width)*focus,(portrait?H*.08:0)+(stageHeight-height)*.55,width,height);
  return true;
}
function stageShadow(ctx,x,foot,width,alpha) {
  ctx.save();ctx.globalAlpha*=alpha;ctx.fillStyle='#070b1c';
  ctx.beginPath();ctx.ellipse(x,foot,width,Math.max(2,width*.19),0,0,Math.PI*2);ctx.fill();ctx.restore();
}


const GUARDIAN_CHALLENGES={
 kilo:'¿Aún recuerdas el compás de la orilla?',
 stitcho:'Déjame ver si aún sabes esquivar una aguja.',
 chispin:'Hasta el trueno tiene que tomar aire.',
 cat:'La luna te ha visto venir.',
 cuerno:'Este espejo solo refleja a quien se atreve a cruzar.',
 dragon:'El farol sigue encendido. Ven a buscarlo.',
 dino:'Con cuidado. Aquí guardo lo que aún no ha nacido.',
 frita:'En mi mercado se escucha antes de cruzar.',
 pizza:'Aparta del horno. Está a punto de abrirse.',
 yomi:'He guardado todas las voces. Quiero oír la tuya.'
};

// Disposición de los héroes en cada plano.
//  scatter: dispersos por el cielo · circle: reunidos · one: protagonista · fused: cosidos
export function buildWorld1Scene(id, hero = null, ctx = {}) {
  const film=buildChapterFilm(id,hero,ctx);if(film)return film;
  const th = hero ? WORLD1_THEMES[hero] : null, name = hero ? heroDisplayName(hero) : "", seals = new Set(ctx.seals || []);
  const restored = ALL.filter((h) => seals.has(h));
  switch (id) {
    case "keepsakeIntro": {
      const fighter=(ctx.fighter==='ia'||ALL.includes(ctx.fighter))?ctx.fighter:hero;
      const keepsake=KEEPSAKES[hero];
      if(!keepsake)return [];
      return [{dur:230,bg:'#132239',color:keepsake.color,layout:'keeper',heroes:[fighter],lit:[fighter],
        fighter,owner:hero,kicker:`Espejo de ${heroDisplayName(fighter)}`,title:keepsake.guardian,
        line:`${keepsake.name}. «${GUARDIAN_CHALLENGES[hero]}» ${GUARDIAN_TACTICS[keepsake.pattern]}`}];
    }
    case "keepsakeRescue": {
      const item=KEEPSAKES[hero];
      if(!item)return [];
      const fighter=ctx.fighter||hero;
      const handoff=ctx.nextFighter
        ? `Siguiente espejo · ${heroDisplayName(ctx.nextFighter)}`
        : ctx.rematchesComplete?'Ya puedes elegir quién se enfrenta a Quimera.':null;
      return [{dur:250,bg:'#183448',color:item.color,layout:'keepsake',hero,fighter,heroes:[fighter],lit:[fighter],
        dance:true,kicker:`Recuerdo rescatado · ${heroDisplayName(fighter)}`,
        title:item.name,line:item.memory,handoff,nextFighter:ctx.nextFighter}];
    }
    case "intro": return [
      { dur: 200, bg: "#1a1030", color: "#ffd6f2", layout: "circle", heroes: ALL, lit: ALL, kicker: "Ohana · la familia", title: "Diez héroes, una canción", line: "En Ohana cada héroe guardaba una nota. Juntas sonaban a hogar." },
      { dur: 190, bg: "#12081f", color: "#ff7ad0", layout: "fused", heroes: ALL, kicker: "Una noche…", title: "EL ECO", line: "Una sombra que solo sabe copiar robó las diez notas para hacerse un cuerpo." },
      { dur: 200, bg: "#0e0a1c", color: "#cfc4ff", layout: "scatter", heroes: ALL, lit: ALL, kicker: "Sin su canción", title: "Dispersos", line: "Los héroes se apagaron y cayeron, cada uno en una sala lejana y enorme." },
      { dur: 220, bg: "#1e1838", color: WORLD1_THEMES.kilo.color, layout: "one", heroes: ["kilo"], kicker: WORLD1_TITLE, title: "Despierta el primer sello", line: WORLD1_PREMISE }
    ];
    case "nacarVictory": return [
      {dur:165,bg:"#123b52",color:"#9de8e2",layout:"one",heroes:["nacar"],burst:true,kicker:"El fondo marino",title:"El mar vuelve a cantar",line:"Las cinco perlas alumbran el arrecife. La Anémona vuelve a respirar."}
    ];
    case "roomEnter": {
      if(hero==='nacar')return [{
        dur:205,bg:'#10384e',color:'#9de8e2',layout:'one',heroes:['nacar'],kicker:'El fondo marino',
        title:'Las cinco voces del océano',line:'Mantén salto para subir y bajar para sumergirte. Escucha las perlas cuando se abran.'
      }];
      if(hero==='kilo')return [{
        dur:230,bg:'#140f26',color:th.color,layout:'arrival',heroes:[hero],dim:false,
        kicker:`Sala 1 de 10 · ${th.name}`,title:`${name}, sin su canción`,
        line:'Recupera cuatro notas para crecer y vence al Tambor. I se prepara con tres ataques H o J que acierten.'
      }];
      const subject=hero==='yomi'&&ctx.subject==='ia'?'ia':hero,chapter=CHAPTER_ARRIVALS[subject];
      if(!th||!chapter)return [];
      const setup={bg:'#16263b',color:th.color,layout:'arrival',heroes:[subject],camera:chapter.pan};
      return [
        {...setup,dur:174,kicker:th.name,title:chapter.title,line:chapter.line,pose:chapter.pose},
        {...setup,dur:163,kicker:heroDisplayName(subject),title:chapter.task,line:chapter.guide,pose:'idle',close:true}
      ];
    }
    case "awaken": {
      if (!th) return [];
      const next = ALL[ALL.indexOf(hero) + 1];
      const subject=hero==='yomi'&&ctx.subject==='ia'?'ia':hero;
      const shine=hero==='kilo'?{layout:'one'}:{layout:'sealClose',form:ctx.form??4};
      return [
        { dur:170,bg:'#1e1838',color:th.color,...shine,heroes:[subject],burst:true,kicker:'Sello despertado',
          title:`¡${heroDisplayName(subject)} ha vuelto!`,line:subject==='ia'?'IA abre el archivo final. Ahora la familia sabe dónde encontrar al Eco.':WORLD1_ROOM_STORY[hero]?.seal||'' },
        { dur: 160, bg: "#1a1030", color: th.color, layout: "circle", heroes: ALL, lit: [...new Set([...restored, hero])], kicker: `Familia ${new Set([...restored, hero]).size}/10`, title: `${th.relic} recuperada`,
          line: next ? `Al este se abre el camino hacia ${heroDisplayName(next)}. Alguien más te espera.` : "Los diez sellos brillan. El camino lleva al Corazón de Ohana." }
      ];
    }
    case "bossIntro": return [
      { dur: 170, bg: "#12081f", color: "#ffd6f2", layout: "circle", heroes: ALL, lit: ALL, kicker: "Corazón de Ohana", title: "Diez núcleos, diez sellos", line: FUSION_STORY.procession },
      { dur: 150, bg: "#0d0516", color: "#ff7ad0", layout: "converge", heroes: ALL, kicker: "El Eco", title: FUSION_STORY.intro[0], line: FUSION_STORY.intro[1] },
      { dur: 190, bg: "#0d0516", color: "#ff3a8a", layout: "fused", heroes: ALL, shake: true, kicker: "Jefe final del Mundo 1", title: FUSION_STORY.intro[2], line: "Tiene la voz de todos… pero ninguna suena a hogar. Esquiva sus ecos y golpéala entre ataques." }
    ];
    case "bossDefeat": return FUSION_STORY.fall.map((line, i) => ({ dur: 150, bg: i === 2 ? "#1e1838" : "#12081f", color: i === 2 ? "#ffe9a8" : "#ffd6f2", layout: i === 0 ? "fused" : i === 1 ? "burst" : "circle", heroes: ALL, lit: i ? ALL : [], shake: i === 0, kicker: "La Quimera cae", title: ["Se sueltan las costuras", "Diez luces, diez héroes", "Ohana"][i], line }));
    case "ending": return [
      { dur: 220, bg: "#1e1838", color: "#ffe9a8", layout: "circle", heroes: ALL, lit: ALL, dance: true, kicker: WORLD1_ENDING.kicker, title: WORLD1_ENDING.act, line: "Kilo rasguea, Chispín ríe en truenos, Dragón calienta el banquete de Frita y Pizza." },
      { dur: 200, bg: "#1a1030", color: "#ffacc2", layout: "line", heroes: ALL, lit: ALL, kicker: "Juntos", title: WORLD1_ENDING.title, line: "Michi sueña, Cuerno pinta la aurora, Dino pisa fuerte, Stitcho cose la nave y Yomi vigila las estrellas." },
      { dur: 240, bg: "#0e0a1c", color: "#8fe9ff", layout: "reunion", heroes: REUNION, lit: REUNION, kicker: "De vuelta a casa", title: "Lo que hace un hogar", line: "Una tabla, un peluche, un huevo todavía dormido. Quimera no pudo quedarse con lo que los une." },
      { dur: 200, bg: "#000000", color: "#ffd6f2", layout: "none", heroes: [], kicker: "Fin del Mundo 1", title: "LA FAMILIA ESTÁ COMPLETA", line: "Cada voz ha vuelto. Cada recuerdo tiene de nuevo un hogar." }
    ];
    default: return [];
  }
}

export function playWorld1Cine(g, id, hero = null) {
  if(g.onlineAdventure&&g.world1Cine&&(g.world1Cine.id!==id||g.world1Cine.hero!==hero)){g._pendingWorld1Cine={id,hero};return true;}
  if(g.canWorld1CineStart&&!g.canWorld1CineStart()){
    if(g._pendingWorld1Cine&&(g._pendingWorld1Cine.id!==id||g._pendingWorld1Cine.hero!==hero))return false;
    g._pendingWorld1Cine={id,hero};g.resetInput?.();return true;
  }
  g._pendingWorld1Cine=null;
  requestBackdrop(SCENE_BACKDROPS[id]);
  const ritual=g.finalRitualEnabled&&g.finalGauntlet;
  const rescue=ritual&&id==='keepsakeRescue';
  const nextMirror=rescue&&ALL.find(id=>!ritual.found.includes(id));
  const shots=buildWorld1Scene(id,hero,{form:g.player?.evo,seals:g.world1Seals,subject:g.player?.id,
    fighter:ritual&&(rescue||id==='keepsakeIntro')?ritual.fighter:null,
    nextFighter:nextMirror?finalRitualFighter(g,nextMirror):null,
    rematchesComplete:!!rescue&&!nextMirror});
  if (!shots.length) return false;
  if (g.reduceMotion) for (const s of shots) s.dur = Math.round(s.dur * 0.7);
  g.world1Cine = { id, hero, shots, i: 0, t: 0, total: 0, fade: 0 };
  g.onWorld1Beat?.("cine", id, hero); g.resetInput?.();
  return true;
}
export function world1CineActive(g) { return !!(g?.world1Cine||g?._pendingWorld1Cine); }
export function flushWorld1CineQueue(g){
 const pending=g?._pendingWorld1Cine;if(!pending||g.world1Cine||(g.canWorld1CineStart&&!g.canWorld1CineStart()))return false;
 g._pendingWorld1Cine=null;return playWorld1Cine(g,pending.id,pending.hero);
}
export function world1CinePresentation(g) {
  const c = g?.world1Cine, s = c?.shots[c.i];
  if (!s) return null;
  const reading = !g.reduceMotion && !c.revealed && c.t * 1.6 < String(s.line || "").length;
  const last = c.i === c.shots.length - 1;
  return {key: `${c.id}:${c.hero || ""}:${c.i}`, title: s.title, line: s.line, handoff:s.handoff,
    canAdvance: c.t >= 20&&!(last&&g._coopFinalWaiting),
    button: last&&g._coopFinalWaiting?'Esperando al compañero':reading ? "Mostrar texto" : last&&c.id==="ending"?"Ver el desenlace":last&&s.handoff?(s.nextFighter?"Siguiente espejo":"Elegir héroe"):last&&c.id!=="bossDefeat"?"Volver al juego":"Continuar"};
}
export function dismissWorld1Cine(g) {
  const c = g?.world1Cine;
  if (!world1CinePresentation(g)?.canAdvance) return false;
  // The last shot owns the shared finale's wait state while the peer catches up.
  c.i = c.shots.length - 1;
  c.revealed = true;
  stopChapterMedia();
  endScene(g);
  g.renderDirty = true;
  return true;
}
export function skipWorld1Cine(g) {
  const c = g?.world1Cine, view = world1CinePresentation(g);
  if (!view?.canAdvance) return false;
  // First reveal a sentence that is still being typed; never throw it away.
  if (view.button === "Mostrar texto") { c.revealed = true; return true; }
  if (c.i < c.shots.length - 1) { stopChapterMedia();c.i++; c.t = 0; c.revealed = false; }
  else endScene(g);
  return true;
}
// Expose the Canvas story as text with native controls for touch and assistive technology.
export function syncWorld1CineControls(g, doc = globalThis.document, visible = true) {
  const root = doc?.getElementById("world1-cine-controls");
  if (!root) return;
  const view = g.running ? world1CinePresentation(g) : null;
  const active = !!view;
  if (doc.body.classList.contains("world1-story") !== active) doc.body.classList.toggle("world1-story", active);
  doc.body.classList.toggle('legacy-kilo-story',active&&g.world1Cine?.hero==='kilo'&&['roomEnter','awaken'].includes(g.world1Cine.id));
  doc.body.classList.toggle('michi-story',active&&g.world1Cine?.hero==='cat'&&g.world1Cine?.shots[g.world1Cine.i]?.layout==='chapter-film');
  const show = active && visible, wasHidden = root.hidden, ownedFocus = root.contains(doc.activeElement);
  root.hidden = !show;
  if (!show) {
    if (!active) delete root.dataset.scene;
    if (ownedFocus) doc.getElementById("game")?.focus({preventScroll:true});
    return;
  }
  const button = root.querySelector("#world1-cine-next");
  const skip = root.querySelector("#world1-cine-skip");
  if (skip?.hidden) skip.hidden = false;
  if (root.dataset.scene !== view.key) {
    root.dataset.scene = view.key;
    root.querySelector("p").textContent = [view.title,view.line,view.handoff].filter(Boolean).join('. ');
  }
  if (button.textContent !== view.button) button.textContent = view.button;
  const disabled = String(!view.canAdvance);
  for (const control of [button, skip]) {
    if (control && control.getAttribute("aria-disabled") !== disabled) control.setAttribute("aria-disabled", disabled);
  }
  if (wasHidden) button.focus({preventScroll:true});
}
function endScene(g) { const c = g.world1Cine;if(!c)return;if(holdAdventureFinalScene(g,c))return; stopChapterMedia();g.world1Cine = null; g.resetInput?.(); g.onWorld1CineEnd?.(c.id, c.hero); if (c.id === "bossDefeat"&&(!g.onlineAdventure||g.coopAuthority)) playWorld1Cine(g, "ending"); }

export function updateWorld1Cine(g) {
  const c = g?.world1Cine; if (!c) return false;
  c.t++; c.total++;
  const s = c.shots[c.i]; if (!s || c.t >= num(s.dur, 120)) { if (c.i < c.shots.length - 1) { stopChapterMedia();c.i++; c.t = 0; c.revealed = false; } else endScene(g); }
  if (c.total > 6000) endScene(g); // finito pase lo que pase
  g.renderDirty = true;
  return true;
}

const STARS = Array.from({ length: 80 }, (_, i) => [((i * 7919) % 997) / 997, ((i * 6271) % 983) / 983, 1 + (i % 3)]);
function heroPos(layout, i, n, W, H, k, t) {
  const cx = W / 2, cy = H * 0.5, R = Math.min(W, H) * 0.3, a = i / Math.max(1, n) * Math.PI * 2 - Math.PI / 2;
  switch (layout) {
    case "scatter": { const sx = ((i * 0.37 + 0.11) % 1) * W * 0.86 + W * 0.07, sy = ((i * 0.61 + 0.23) % 1) * H * 0.45 + H * 0.22; return [sx + Math.sin(t * 0.01 + i) * 6, sy + k * 20, 1.05]; }
    case "converge": { const e = k * k; return [cx + Math.cos(a) * R * (1.3 - e), cy + Math.sin(a) * R * 0.6 * (1.3 - e), 1 - e * 0.4]; }
    case "fused": { const r = R * 0.28; return [cx + Math.cos(a + t * 0.01) * r, cy + Math.sin(a + t * 0.01) * r * 0.7, 0.75]; }
    case "burst": { const e = Math.min(1, k * 1.4); return [cx + Math.cos(a) * R * 0.2 * (1 - e) + Math.cos(a) * R * e, cy + Math.sin(a) * R * 0.6 * e, 0.8 + e * 0.3]; }
    case "reunion": {
      const [x,y,scale]=REUNION_POSITIONS[W<H?'portrait':'wide'][i];
      return [x*W,y*H,scale];
    }
    case "line": return [W * (0.08 + 0.84 * (i + 0.5) / n), H * 0.62 + Math.sin(t * 0.08 + i) * 6, 1];
    case "portal": return [W * (0.1 + 0.5 * (i + 0.5) / n) + k * W * 0.08, H * 0.64, 0.9];
    case "arrival": return [W*(.25+.3*Math.min(1,k*2)),H*.6-Math.sin(Math.min(1,k*2)*Math.PI)*30,2.8];
    case "sealClose": return [W*.52,H*.47,2.95];
    case "one": return [cx, cy, 2.4];
    default: return [cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.55, 1];
  }
}
function wrap(ctx, text, maxW) { const words = String(text || "").split(" "), out = []; let line = ""; for (const w of words) { const n = line ? line + " " + w : w; if (ctx.measureText(n).width > maxW && line) { out.push(line); line = w; } else line = n; } if (line) out.push(line); return out; }

export function world1CineTextLayout(ctx, shot, W, H) {
  const width = W * 0.86;
  let titleSize = Math.max(16, Math.round(Math.min(H * 0.06, W * 0.085)));
  ctx.font = `bold ${titleSize}px sans-serif`;
  let titleLines = wrap(ctx, shot.title, width);
  while (titleSize > 14 && titleLines.length > 2) {
    ctx.font = `bold ${--titleSize}px sans-serif`;
    titleLines = wrap(ctx, shot.title, width);
  }
  let bodySize = Math.max(13, Math.round(Math.min(H * 0.03, W * 0.05)));
  const maxLines = W < H ? 4 : 3;
  ctx.font = `${bodySize}px sans-serif`;
  let lines = wrap(ctx, shot.line, width);
  while (lines.length > maxLines && bodySize > 12) {
    ctx.font = `${--bodySize}px sans-serif`;
    lines = wrap(ctx, shot.line, width);
  }
  return {titleSize, titleLines, bodySize, lines, width};
}

function drawReunionKeepsakes(ctx,W,H,shown){
 const portrait=W<H,size=Math.min(46,W*.083,H*.078),foot=H*(portrait?.705:.681);
 ctx.save();ctx.globalAlpha=shown;
 stageShadow(ctx,W*.53,foot+2,size*2.1,.44);
 for(const [id,column] of REUNION_KEEPSAKES){
  drawKeepsake(ctx,id,W*.53+column*size,foot-4,size*.85);
 }
 ctx.restore();
}

function drawFilmTitles(ctx,c,shot,W,H,fadeIn,reduced) {
  const portrait=W<H,short=H<470;
  const margin=Math.max(20,W*.066),width=Math.min(W-margin*2,770);
  const top=Math.max(20,H*.067),bottom=short?H*.30:H*.26;
  ctx.globalAlpha=1;
  ctx.fillStyle=cachedGradient(ctx,`world1-film:titles:${H}`,()=>{
    const layer=ctx.createLinearGradient(0,0,0,H);
    layer.addColorStop(0,'#080e1cf4');layer.addColorStop(.15,'#080e1cc7');
    layer.addColorStop(.30,'#080e1c00');layer.addColorStop(.67,'#080e1c00');
    layer.addColorStop(.78,'#080e1ce8');layer.addColorStop(1,'#080e1c');
    return layer;
  });
  ctx.fillRect(0,0,W,H);
  ctx.textAlign='left';ctx.textBaseline='top';
  ctx.globalAlpha=fadeIn;
  ctx.fillStyle=shot.color||'#ffe9a8';
  ctx.font=`700 ${portrait?11:13}px Outfit, sans-serif`;
  ctx.fillText(String(shot.kicker||''),margin,top,width);
  const fit=world1CineTextLayout(ctx,shot,W,H),titleSize=Math.min(fit.titleSize,portrait?31:52);
  ctx.font=`700 ${titleSize}px Outfit, sans-serif`;
  ctx.fillStyle='#fff6e9';
  wrap(ctx,shot.title,width).forEach((line,i)=>ctx.fillText(line,margin,top+(short?17:25)+i*titleSize*1.03,width));
  const shown=String(shot.line||'').slice(0,reduced||c.revealed?999:Math.floor(c.t*1.6));
  const bodySize=Math.min(fit.bodySize,short?13:portrait?17:21);
  ctx.font=`500 ${bodySize}px Outfit, sans-serif`;
  ctx.fillStyle='#f4e9de';
  const lines=wrap(ctx,shown,width),captionY=H-bottom+(short?7:16),leading=bodySize*1.33;
  lines.forEach((line,i)=>ctx.fillText(line,margin,captionY+i*leading,width));
  if(shot.handoff&&(reduced||shown.length>=shot.line.length)){
    ctx.fillStyle=shot.color;
    ctx.font=`600 ${short?11:Math.min(16,bodySize)}px Outfit, sans-serif`;
    const row=captionY+lines.length*leading+(short?4:11);
    ctx.fillText(shot.handoff,margin,row,width);
  }
  const gap=4,tickWidth=portrait?14:21;
  for(let i=0;i<c.shots.length;i++){
    ctx.fillStyle=i<=c.i?shot.color||'#ffe9a8':'#9da7c263';
    ctx.fillRect(W-margin-(c.shots.length-i)*(tickWidth+gap)+gap,top+3,tickWidth,2);
  }
}

export function drawWorld1Cine(ctx, g, W, H, t = 0, { drawActor = null } = {}) {
  const c = g?.world1Cine; if (!c) return;
  const s = c.shots[c.i]; if (!s) return;
  if(s.layout==='chapter-film'){drawChapterFilm(ctx,g,Math.max(1,num(W,1280)),Math.max(1,num(H,720)),t);return;}
  W = Math.max(1, num(W, 1280)); H = Math.max(1, num(H, 720)); t = num(t);
  const k = clamp(c.t / Math.max(1, s.dur), 0, 1), reduce = !!g.reduceMotion;
  const fadeIn = reduce?1:Math.min(1, c.t / 18), fadeOut = reduce?1:Math.min(1, (s.dur - c.t) / 18);
  const newFraming=!(c.hero==='kilo'&&['roomEnter','awaken'].includes(c.id));
  const kiloBackdrop=c.hero==='kilo'?(c.id==='roomEnter'?'kiloArrival':c.id==='awaken'?'kiloFarewell':null):null;
  const backdrop=kiloBackdrop||SCENE_BACKDROPS[c.id],castSize=Math.min(W,H),stageProgress=reduce&&newFraming?.67:k;
  const shake = s.shake && !reduce ? Math.sin(c.t * 1.7) * 6 * (1 - k) : 0;
  ctx.save(); ctx.globalAlpha=1;ctx.globalCompositeOperation="source-over";ctx.shadowBlur=0;ctx.filter="none";ctx.translate(shake, 0);
  ctx.fillStyle = s.bg || "#120d24"; ctx.fillRect(-10, 0, W + 20, H);
  const painted=s.layout!=='none'&&drawBackdrop(ctx,backdrop,W,H,k,reduce);
  if(painted){
    ctx.fillStyle='#10163035';ctx.fillRect(0,0,W,H);
  }
  if(s.layout==='arrival'||s.layout==='sealClose'){
   if(c.hero==='kilo'){
    drawHarborWelcome(ctx,W,H,reduce?0:t,reduce);
    ctx.fillStyle='#102c3a99';ctx.fillRect(0,H*.12,W,H*.18);ctx.fillRect(0,H*.75,W,H*.16);
   }
   else {
    const travel=reduce?.5:k*k*(3-2*k);
    const x=(s.camera||220)*(s.close?1-travel*.35:travel);
    drawCraftedScene(ctx,{roomDef:{hero:c.hero},reduceMotion:reduce},{x,y:1134-H*.67},reduce?0:t,W,H);
    ctx.fillStyle=s.layout==='sealClose'?'#13254353':'#13243d3d';ctx.fillRect(0,0,W,H);
   }
  }
  if(!painted){ctx.fillStyle = "#fff"; for (const [x, y, r] of STARS) { ctx.globalAlpha = 0.25 + 0.35 * (reduce ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.03 + x * 30)); ctx.fillRect(x * W, y * H, r, r); }
  // Halo plano del color del plano (círculos concéntricos, sin degradado).
  ctx.fillStyle = s.color; for (let i = 3; i >= 1; i--) { ctx.globalAlpha = (s.burst ? 0.09 : 0.05) * i * fadeIn; ctx.beginPath(); ctx.arc(W / 2, H * 0.5, Math.min(W, H) * (0.12 + 0.1 * (4 - i)) * (s.burst ? 0.8 + stageProgress * 0.5 : 1), 0, Math.PI * 2); ctx.fill(); }}
  if (s.layout === "portal") { ctx.globalAlpha = fadeIn; ctx.strokeStyle = "#8fe9ff"; ctx.lineWidth = 8; const r = Math.min(W, H) * 0.2; ctx.beginPath(); ctx.ellipse(W * 0.82, H * 0.5, r * 0.7, r * (0.9 + 0.05 * Math.sin(t * 0.06)), 0, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = "#2a1f4a"; ctx.fill(); ctx.fillStyle = "#8fe9ff"; ctx.font = `bold ${Math.round(H * 0.035)}px sans-serif`; ctx.textAlign = "center"; ctx.fillText("MUNDO 2", W * 0.82, H * 0.48); ctx.font = `bold ${Math.round(H * 0.022)}px sans-serif`; ctx.fillText("en construcción", W * 0.82, H * 0.54); }
  const actor=(...args)=>{
    if(tryFamilyActorAdapter(args[0],drawActor,...args.slice(1)))return;
    return drawFamilyActor(...args.slice(0,5),reduce?0:t,args[5]||{},reduce);
  };
  // Héroes: el adaptador por defecto dibuja los mismos actores de la partida.
  const lit = new Set(s.lit || (["one","arrival","sealClose"].includes(s.layout) ? s.heroes : [])), n = s.heroes.length;
  (["fused","keeper","keepsake"].includes(s.layout)?[]:s.heroes).forEach((h, i) => {
    let [x,y,sc]=heroPos(s.layout,i,n,W,H,stageProgress,reduce?0:t);
    const on=lit.has(h)&&!s.dim,landing=H*.67;
    if(s.layout==='arrival'&&newFraming){
      const eased=reduce?1:clamp(k*2.2,0,1);
      x=W*(s.close?.62:.30+eased*.20);
      y=landing-castSize*.12*(s.close?3.3:2.6)*.5;
      sc=s.close?3.3:2.6;
    }
    const size=castSize*.12*num(sc,1);
    ctx.globalAlpha = fadeIn * fadeOut * (s.layout === "fused" ? 0.85 : 1);
    const hop = s.dance && !reduce ? Math.abs(Math.sin(t * 0.09 + i)) * 14 : 0;
    if(c.id==='bossDefeat')ctx.globalAlpha*=reduce?1:clamp(k*1.7-i*.055,0,1);
    if(!on)ctx.globalAlpha*=.45;
    const foot=y+size*.5-hop;
    if((painted&&c.id==='ending')||(newFraming&&(s.layout==='arrival'||s.layout==='sealClose')))stageShadow(ctx,x,foot,size*.29,.39);
    actor(ctx,h,x,foot,size/60,
      s.layout==='arrival'
        ? {pose:reduce?'idle':s.close?s.pose:!newFraming?(k<.45?'run':k<.7?'cast':'victory'):k<.35?'run':s.pose||'cast',form:0}
        : {pose:on?(s.dance||c.id==='bossDefeat'||s.layout==='sealClose'?'victory':'idle'):'idle',form:s.form??0,facing:s.layout==='reunion'&&x>W*.53?-1:1});
    ctx.globalAlpha=fadeIn*fadeOut;
    if (s.dim && s.layout === "one") { ctx.globalAlpha = 0.5 * fadeIn; ctx.fillStyle = s.bg; ctx.fillRect(x - size, y - size * 0.8 + size * 1.6 * k * 0.6, size * 2, size * 1.6 * (1 - k * 0.6)); }
  });
  if(s.layout==='reunion')drawReunionKeepsakes(ctx,W,H,fadeIn*fadeOut);
  if(s.layout==='fused'){
    ctx.save();ctx.globalAlpha=fadeIn;ctx.translate(W/2,H*.74);const scale=Math.min(W/680,H/660);ctx.scale(scale,scale);
    drawQuimeraCreature(ctx,{x:-115,y:-290,w:230,h:290,phase:c.id==='bossDefeat'?4:1,hp:c.id==='bossDefeat'?0:1,dying:c.id==='bossDefeat'?stageProgress*150:0,dyingMax:150,_fusion:c.id==='bossIntro'?{mode:'intro',clock:(1-stageProgress)*260,introMax:260}:{mode:'rest'}},{x:0,y:0},t,reduce);ctx.restore();
  }
  if(s.layout==='keeper'||s.layout==='keepsake'){
   // Star/halo alpha must never leak into the two foreground actors.
   ctx.globalAlpha=fadeIn*fadeOut;ctx.shadowBlur=0;ctx.filter='none';
   const hero=c.hero,portrait=W<H,keep=s.layout==='keepsake';
   const poseOffset=reduce?0:Math.sin(k*Math.PI)*5;
   const foot=H*(portrait?.59:.67),height=Math.min(H*.38,W*(keep?.42:.34));
   const step=reduce||keep?0:Math.max(0,1-k*4)*W*.04;
   const left=W*(portrait?.27:.34)-step,right=W*(portrait?.73:.69);
   const speaker=s.fighter||hero;
   stageShadow(ctx,left,foot,height*.29,.65);
   if (!keep) stageShadow(ctx,right,foot,height*.36,.62);
   actor(ctx,speaker,left,foot-poseOffset,height/60,{form:4,facing:1,pose:keep?'victory':reduce?'idle':k<.25?'run':k<.69?'idle':'cast'});
   if(!keep){
    const e=g.finalGauntlet?.guardian;
    if(e){
      ctx.save();
      const scale=Math.min(H*.43,W*(portrait?.39:.37))/e.h;
      ctx.translate(right,foot);ctx.scale(scale,scale);
      const key=KEEPSAKES[hero].key,mind=e[key];
      const phase=reduce||k<.23?'idle':k<.72?'warn':'rest';
      const cinematicMind={...mind,phase,pose:null,clash:0,guardClosed:false,clock:Math.max(0,60-(k-.23)*122),aim:-1};
      drawChapterBossV2(ctx,{...e,[key]:cinematicMind,x:-e.w/2,y:-e.h,flash:0,invuln:0},{x:0,y:0},reduce?0:t,reduce);
      ctx.restore();
    }
    drawKeepsake(ctx,hero,W*.51,foot+18,Math.min(W*.12,62),{ghost:true});
   }else drawKeepsake(ctx,hero,right,foot+6-poseOffset,Math.min(W*.26,H*.24,175));
  }
  if(newFraming){
    drawFilmTitles(ctx,c,s,W,H,fadeIn,reduce);
    ctx.restore();return;
  }
  // Bandas de cine.
  const bh = H * 0.1; ctx.globalAlpha = 1; ctx.fillStyle = "#000"; ctx.fillRect(-10, 0, W + 20, bh); ctx.fillRect(-10, H - bh, W + 20, bh);
  const textLayout = world1CineTextLayout(ctx, s, W, H);
  // Textos: rótulo, título y frase con máquina de escribir.
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.globalAlpha = fadeIn * fadeOut;
  ctx.fillStyle = s.color; ctx.font = `bold ${Math.round(H * 0.024)}px sans-serif`; ctx.fillText(String(s.kicker || "").toUpperCase(), W / 2, bh * 0.5, W * 0.92);
  ctx.fillStyle = "#fff"; ctx.font = `bold ${textLayout.titleSize}px sans-serif`; textLayout.titleLines.forEach((line,i,lines) => ctx.fillText(line, W / 2, H * 0.19 + (i - (lines.length - 1) / 2) * textLayout.titleSize * 1.2, textLayout.width));
  ctx.font = `${textLayout.bodySize}px sans-serif`; ctx.fillStyle = "#f4ecff";
  const shown = String(s.line || "").slice(0, reduce || c.revealed ? 999 : Math.floor(c.t * 1.6));
  wrap(ctx, shown, textLayout.width).forEach((ln, i, arr) => ctx.fillText(ln, W / 2, H - bh - 18 - (arr.length - 1 - i) * textLayout.bodySize * 1.35 - textLayout.bodySize, textLayout.width));
  ctx.globalAlpha = 0.6; ctx.fillStyle = "#cfc4ff"; ctx.font = `${Math.round(H * 0.018)}px sans-serif`; ctx.fillText(`${c.i + 1}/${c.shots.length} · Enter o Espacio`, W / 2, H - bh * 0.5);
  ctx.restore();
}

export function world1CineSnapshot(g) { const c = g?.world1Cine; return c ? { id: c.id, hero: c.hero, shot: c.i, shots: c.shots.length, t: c.t } : null; }
export const WORLD1_SCENES = Object.freeze(["intro", "roomEnter", "awaken", "keepsakeIntro", "keepsakeRescue", "bossIntro", "bossDefeat", "ending"]);

export const OhanaWorld1Cine = Object.freeze({ scenes: WORLD1_SCENES, build: buildWorld1Scene, play: playWorld1Cine, update: updateWorld1Cine, skip: skipWorld1Cine, draw: drawWorld1Cine, active: world1CineActive, snapshot: world1CineSnapshot });
if (typeof globalThis !== "undefined") globalThis.OhanaWorld1Cine = OhanaWorld1Cine;
