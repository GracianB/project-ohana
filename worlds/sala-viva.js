// ohana-845 · Sala Viva: las 12 salas como fondo continuo interactivo.
// Cada sala vive en worlds/salas/<heroe>.js (bajo demanda, fuera del nucleo
// offline) y se carga la primera vez que se entra en su capitulo; mientras
// carga, drawSalaViva devuelve false y game.js pinta el fondo anterior.
// Contrato de sala: drawSala(c,v) + drawSalaForeground(c,v), parallax
// continuo de cam.x, sin switch por zona, <=350 ops, <=2 gradientes.
export const SALA_HEROES = ['kilo','stitcho','chispin','cat','cuerno','dragon','dino','frita','pizza','yomi','nacar','ia'];
// El reloj del juego va en frames; cada sala nacio con su convencion.
export const SALA_T_SCALE = { kilo:1/60, cat:1/60, cuerno:1/60, frita:1/60, pizza:1/60, yomi:1/60, nacar:1/60, chispin:1000/60, stitcho:1, dragon:1, dino:1, ia:1 };
const LOADERS = {
  kilo: () => import('./salas/kilo.js'),
  stitcho: () => import('./salas/stitcho.js'),
  chispin: () => import('./salas/chispin.js'),
  cat: () => import('./salas/cat.js'),
  cuerno: () => import('./salas/cuerno.js'),
  dragon: () => import('./salas/dragon.js'),
  dino: () => import('./salas/dino.js'),
  frita: () => import('./salas/frita.js'),
  pizza: () => import('./salas/pizza.js'),
  yomi: () => import('./salas/yomi.js'),
  nacar: () => import('./salas/nacar.js'),
  ia: () => import('./salas/ia.js'),
};
const loaded = new Map(), loading = new Set();
export function salaHeroFor(roomHero, playerId){
  if(playerId === 'ia' && roomHero === 'yomi') return 'ia';
  return SALA_HEROES.includes(roomHero) ? roomHero : null;
}
export function salaProgress(game){
  const stations = game?.world1?.stations || [];
  const frac = stations.length ? stations.filter(s => s.done).length / stations.length : 0;
  const walk = game?.worldW > 0 ? Math.max(0, Math.min(1, (game.player?.x || 0) / game.worldW)) : 0;
  return Math.max(0, Math.min(1, 0.65 * frac + 0.35 * walk));
}
export function salaView(game, t, W, H, reduced){
  const p = game?.player || {};
  const boss = game?.boss || (game?.enemies || []).find(e => e && (e.boss || e._boss || /Boss$/.test(e.kind || ''))) || null;
  return {
    cam: game?.cam || {x:0,y:0}, W, H, t, reduced: !!reduced,
    player: {x:p.x||0, y:p.y||0, vx:p.vx||0, vy:p.vy||0},
    progress: salaProgress(game),
    seals: (game?.world1?.stations || []).filter(s => s.done).length,
    enemies: (game?.enemies || []).filter(e => e && !e.dead).slice(0, 12).map(e => ({x:e.x||0, y:e.y||0})),
    boss: boss ? {x:boss.x||0, y:boss.y||0, hp:boss.hp, maxHp:boss.maxHp || boss.max} : null,
    windColumns: game?.roomDef?.windColumns || [],
    windBridge: game?.roomDef?.windBridge || null,
    bridgeOn: !!game?.world1?.stations?.[1]?.done,
  };
}
// Canvas une con una cuerda los arcos/elipses de un mismo path al rellenar:
// sin moveTo previo, las salas agrupadas pintaban triangulos entre formas.
const wrapped = new WeakMap();
function wrapCtx(c){
  if(wrapped.has(c)) return wrapped.get(c);
  const w = new Proxy(c, {get(t, k){
    if(k === 'arc') return (x,y,r,a0,a1,ccw) => { t.moveTo(x + Math.cos(a0)*r, y + Math.sin(a0)*r); t.arc(x,y,r,a0,a1,ccw); };
    if(k === 'ellipse') return (x,y,rx,ry,rot,a0,a1,ccw) => { t.moveTo(x + Math.cos(a0)*rx, y + Math.sin(a0)*ry); t.ellipse(x,y,rx,ry,rot,a0,a1,ccw); };
    const v = t[k];
    return typeof v === 'function' ? v.bind(t) : v;
  }, set(t,k,v){ t[k] = v; return true; }});
  wrapped.set(c, w);
  return w;
}
function ensure(hero){
  if(loaded.has(hero)) return loaded.get(hero);
  if(!loading.has(hero)){
    loading.add(hero);
    LOADERS[hero]().then(m => loaded.set(hero, m)).catch(() => {}).finally(() => loading.delete(hero));
  }
  return null;
}
export function drawSalaViva(c, hero, view){
  if(!SALA_HEROES.includes(hero)) return false;
  const m = ensure(hero);
  if(!m) return false;
  m.drawSala(wrapCtx(c), {...view, t:(view.t || 0) * (SALA_T_SCALE[hero] ?? 1)});
  return true;
}
export function drawSalaVivaForeground(c, hero, view){
  if(!SALA_HEROES.includes(hero)) return false;
  const m = loaded.get(hero);
  if(!m) return false;
  m.drawSalaForeground(wrapCtx(c), {...view, t:(view.t || 0) * (SALA_T_SCALE[hero] ?? 1)});
  return true;
}
