import {ROSTER} from '../characters/roster.js';
import {WORLD1_ORDER} from './world1-rooms.js';
import {canonId} from './save.js';
const bound=v=>Math.max(0,Math.min(4,Math.floor(Number.isFinite(Number(v))?Number(v):0)));
// Una sola decision: el heroe trae su sala. Nunca Chispin en la sala de Kilo.
export const HERO_CHAPTER=Object.freeze({
 kilo:{room:'w1-kilo',name:'Claro Ohana'},stitcho:{room:'w1-stitcho',name:'Archipiélago del Caos'},
 chispin:{room:'w1-chispin',name:'La Red de Antenas'},cat:{room:'w1-cat',name:'Santuario Lunar'},
 dragon:{room:'w1-dragon',name:'Cordillera de las Brasas'},dino:{room:'w1-dino',name:'Valle que Recuerda'},
 frita:{room:'w1-frita',name:'Mercado Centella'},pizza:{room:'w1-pizza',name:'La Cena que el Eco Enfrió'},
 cuerno:{room:'w1-cuerno',name:'Bosque del Prisma'},yomi:{room:'w1-yomi',name:'Senda de los Faroles'},
 nacar:{room:'w1-nacar',name:'Catedral de la Marea'},ia:{room:'w1-yomi',name:'Senda de los Faroles · junto a Yomi'},
});
export function heroChapter(hero){return HERO_CHAPTER[canonId(hero)]||HERO_CHAPTER.kilo;}
export function atlasEarnedForm(hero,{save=null,seals=[],earned={}}={}){
 if(!ROSTER.some(r=>r.id===hero))return 0;
 return Math.max(bound(earned[hero]),seals.includes(hero)?4:0,save&&canonId(save.id)===hero?bound(save.evo):0);
}
export function atlasSelection(hero,room,form,progress={}){
 const def=ROSTER.find(r=>r.id===hero)||ROSTER[0],final=room==='w1-final';
 // Chapters currently teach their owner's unique skills. Never silently swap a
 // confirmed fighter after the player enters the game.
 const owner=WORLD1_ORDER.find(id=>room==='w1-'+id);
 const marineChapter=def.id==='ia'&&room==='w1-yomi';
 const id=final||marineChapter?def.id:owner||def.id;
 return {hero:id,room:final?'w1-final':id==='ia'?'w1-yomi':'w1-'+id,form:Math.min(bound(form),atlasEarnedForm(id,progress)),allowed:!final||WORLD1_ORDER.every(id=>(progress.seals||[]).includes(id))};
}
export function atlasProgress(storage,save,seals=[]){
 let earned={};try{const raw=JSON.parse(storage?.getItem('ohana-atlas-earned-v1')||'{}');for(const {id} of ROSTER)earned[id]=bound(raw?.[id]);}catch{}
 for(const {id} of ROSTER)earned[id]=atlasEarnedForm(id,{save,seals,earned});
 try{storage?.setItem('ohana-atlas-earned-v1',JSON.stringify(earned));}catch{}
 return {save,seals,earned};
}
export const ATLAS_MODES=Object.freeze([
 {id:'adventure',name:'Aventura cooperativa',text:'Recorred Hoku juntos. Una historia compartida.',href:'https://gracianb.github.io/project-ohana-multiplayer/multiplayer?mode=adventure'},
 {id:'versus',name:'Versus',text:'Dos héroes. Una arena. Un duelo entre amigos.',href:'https://gracianb.github.io/project-ohana-multiplayer/multiplayer?mode=versus'}
]);
export function atlasGamepadIntent(pad,previous={}){
 const pressed=i=>!!pad?.buttons?.[i]?.pressed;
 const direction=pressed(15)||(pad?.axes?.[0]||0)>.6?1:pressed(14)||(pad?.axes?.[0]||0)<-.6?-1:pressed(13)||(pad?.axes?.[1]||0)>.6?1:pressed(12)||(pad?.axes?.[1]||0)<-.6?-1:0;
 const next={direction,confirm:pressed(0),back:pressed(1)};
 return {state:next,move:direction!==previous.direction?direction:0,confirm:next.confirm&&!previous.confirm,back:next.back&&!previous.back};
}

// A new screen, modal, controller or focus epoch must see a neutral sample
// before it accepts commands. This prevents a held A from starting gameplay.
export function atlasControllerGate(pad,scope,previous=null){
 if(!pad?.connected||!scope)return {state:null,move:0,confirm:false,back:false};
 const identity=String(pad.index??0)+'|'+String(pad.id??'');
 const same=previous?.scope===scope&&previous.identity===identity;
 const intent=atlasGamepadIntent(pad,same?previous.buttons:{});
 const neutral=!intent.state.direction&&!intent.state.confirm&&!intent.state.back;
 const armed=same&&previous.armed||neutral;
 const state={scope,identity,buttons:intent.state,armed};
 if(!same||!previous.armed)return {state,move:0,confirm:false,back:false};
 // Cancel has priority, then direction, then confirmation. Never dispatch
 // two actions in a single sample, especially across a modal boundary.
 return {state,move:intent.back?0:intent.move,confirm:!intent.back&&!intent.move&&intent.confirm,back:intent.back};
}
