import {cleanRaceSplits} from './nacar-race.js';
import {selectedStartingForm,cleanStartingFormChoice} from './xp.js';
import {cleanKeepsakes,mergeKeepsakes} from './keepsakes.js';
import {cleanRoomAlbums} from './room-album.js';
// Save v3 (reads v2). Ids viejos se canonizan para no romper partidas.
import {sanitizeUBonds} from "./u-partners.js";
import {WORLD1_ROOMS,WORLD1_IDS,cleanWorld1Seals,cleanWorld1Stations} from "./world1-rooms.js";
import {COOPERATIVE_ENCOUNTERS} from "./cooperative-encounters.js";
const SAVE_ROOMS=['hub','beach','jungle','cave','lab','ridge','space','reef','volcano','boss','w1-nacar',...WORLD1_IDS];
export const ID_LEGACY = { lilo: "kilo", stitch: "stitcho", pikachu: "chispin" };

export function canonId(id) {
  return ID_LEGACY[id] || id || "";
}

function cleanProgress(raw,arrays=false){
 const result={};for(const id of SAVE_ROOMS){const v=raw?.[id];if(arrays&&Array.isArray(v))result[id]=[...new Set(v.filter(x=>typeof x==='string'&&x.startsWith(id+'-')&&x.length<80))].slice(0,64);else if(!arrays&&typeof v==='string'&&v.startsWith(id+'-')&&v.length<80)result[id]=v;}return result;
}
// V453: 100 personal items + 1 trophy + older room secrets exceed
// cleanProgress' 64-item cap. Maintain that strict cap for enemy/checkpoint
// state but validate full personal collections separately, per room.
const FAMILY_SECRETS=new Set(COOPERATIVE_ENCOUNTERS.map(encounter=>`family:${encounter.id}`));
function cleanSecrets(raw){
 const rooms=SAVE_ROOMS;
 const heroes=['kilo','stitcho','chispin','cat','dragon','dino','frita','pizza','yomi','cuerno','nacar','ia'];
 const out={};
 for(const id of rooms){
  const entries=raw?.[id];if(!Array.isArray(entries))continue;
  out[id]=[...new Set(entries.filter(value=>{
   if(typeof value!=='string'||value.length>90)return false;
   if(value.startsWith(id+'-')&&/^[a-z0-9-]+$/i.test(value))return true;
   const m=/^hero-100:([a-z]+):(complete|0|[1-9][0-9]?)$/.exec(value);
   if(m)return heroes.includes(m[1]);
   // The Stitcho chapter occupies a separate single-player hub variant.
   if(id==='hub'&&/^stitcho-(?:spark|echo|star|trail-v1|combo-v1|fragment-[a-h])$/.test(value))return true;
   // Completed family encounters are earned memories, keyed by encounter.
   if(FAMILY_SECRETS.has(value))return true;
   return false;
  }))].slice(0,256);
 }
 return out;
}
function cleanVisited(raw){const out={};for(const id of WORLD1_IDS)if(raw?.[id]===true)out[id]=true;return out;}
const SAVE_KEY = "ohana";
const SAVE_TMP_KEY = "ohana.tmp";
export const SAVE_BAK_KEY = "ohana.bak";
export const SAVE_CORRUPT_PREFIX = "ohana.corrupt-";
const SAVE_CORRUPT_MAX = 3;
export function sanitizeDragonTrial(raw){
 if(!raw||!Array.isArray(raw.lit)||raw.lit.length!==3)return null;
 // Ordered rite: never trust a later ember without the previous ones.
 const lit=raw.lit.map(v=>v===true);
 for(let i=1;i<lit.length;i++)if(!lit[i-1])lit[i]=false;
 const count=lit.filter(Boolean).length;
 return {lit,count,completed:count===3,charge:0,active:Math.min(2,count)};
}

function finiteNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function cleanAquariumReturn(value,room,hero){
 if(room!=='w1-nacar'||hero!=='nacar'||!value||typeof value!=='object'||Array.isArray(value))return null;
 const {evo,xp,hp}=value;
 if(!Number.isInteger(evo)||evo<0||evo>4||!Number.isFinite(xp)||xp<0||!Number.isFinite(hp)||hp<=0)return null;
 return {evo,xp,hp,nineUsed:value.nineUsed===true};
}

function cleanNacarTimes(raw){
 const times={};
 for(const {id,limit} of WORLD1_ROOMS['w1-nacar'].swimRoutes||[]){
  const ticks=raw?.[id];
  if(Number.isInteger(ticks)&&ticks>0&&ticks<limit)times[id]=ticks;
 }
 return times;
}

export function packSave(game, MagicMod) {
  const p = game && game.player;
  let magic = null;
  try {
    const api = MagicMod || (game && game.Magic);
    magic = api && api.snapshot ? api.snapshot() : null;
  } catch (e) { magic = null; }
  const aquariumReturn=cleanAquariumReturn(game._aquariumMichi,game.roomId,p?.id);
  return {
    v: 3,
    roomAlbums: cleanRoomAlbums(game.roomAlbums),
    checkpoints: cleanProgress(game.checkpoints),
    clearedEncounters: cleanProgress(game.clearedEncounters,true),
    explored: cleanProgress(game.explored,true),
    secrets: cleanSecrets(game.secrets),
    roomId: game.roomId,
    aquariumReturn,
    aquariumMichi: aquariumReturn,
    nacarTimes: cleanNacarTimes(game.nacarTimes),
    nacarSplits: cleanRaceSplits(game.nacarSplits,WORLD1_ROOMS['w1-nacar'].swimRoutes,cleanNacarTimes(game.nacarTimes)),
    visited: game.visited || { hub: true },
    score: game.score || 0,
    kills: game.kills || 0,
    won: !!game.won,
    world1Seals: cleanWorld1Seals(game.world1Seals),
    keepsakes: mergeKeepsakes(game.keepsakes,game.finalGauntlet?.found),
    world1Stations: cleanWorld1Stations(game.world1Stations),
    world1Won: !!game.world1Won,
    world1Visited: cleanVisited(game.world1Visited),
    startFormChoice: cleanStartingFormChoice(selectedStartingForm(game),p?.id,game.roomId),
    evo: p ? p.evo : 0,
    maxEvo: p ? Math.max(Math.max(0,Math.min(4,p.evo||0)),Math.max(0,Math.min(4,p.maxUnlockedEvo||0))) : 0,
    id: p ? canonId(p.id) : "",
    xp: p ? p.xp : 0,
    uExp: p ? Math.max(0,Math.min(200,Math.floor(finiteNumber(p.uExp)))) : 0,
    uBonds: p ? sanitizeUBonds(canonId(p.id),p.uBonds) : {},
    hp: p ? p.health : null,
    nineUsed: !!(p && p._nineUsed),
    dragonTrial: sanitizeDragonTrial(game.dragonTrial),
    magic,
    clearTicks: Math.max(0, finiteNumber(game.clearTicks)),
    best: sanitizeBest(game.best)
  };
}

export function clearRank(ticks) {
  const n = finiteNumber(ticks);
  if (n <= 8 * 60 * 60) return "S";
  if (n <= 14 * 60 * 60) return "A";
  if (n <= 22 * 60 * 60) return "B";
  return "C";
}

export function formatClear(ticks) {
  const total = Math.max(0, Math.floor(finiteNumber(ticks) / 60));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m + ":" + String(s).padStart(2, "0");
}

function sanitizeBest(raw) {
  if (!raw || typeof raw !== "object") return null;
  const ticks = Math.max(0, finiteNumber(raw.ticks));
  if (!ticks) return null;
  return {
    ticks,
    kills: Math.max(0, finiteNumber(raw.kills)),
    score: Math.max(0, finiteNumber(raw.score)),
    evo: Math.max(0, Math.min(4, Math.floor(finiteNumber(raw.evo)))),
    rank: ["S", "A", "B", "C"].includes(raw.rank) ? raw.rank : clearRank(ticks),
    id: canonId(raw.id)
  };
}

export function rememberBest(current, next) {
  const fresh = sanitizeBest(next);
  if (!fresh) return sanitizeBest(current);
  const prev = sanitizeBest(current);
  if (!prev || fresh.ticks < prev.ticks) return fresh;
  return prev;
}

/** Devuelve campos listos o null si el save no es de este personaje. */
export function unpackSave(raw, defId) {
  if (!raw || typeof raw !== "object") return null;
  if (raw.v != null && ![2,3].includes(raw.v)) return null;
  const id = canonId(raw.id);
  if (defId && id !== canonId(defId)) return null;
  const aquariumReturn=cleanAquariumReturn(Object.hasOwn(raw,'aquariumReturn')?raw.aquariumReturn:raw.aquariumMichi,raw.roomId,id);
  const vis = raw.visited && typeof raw.visited === "object" && !Array.isArray(raw.visited) ? raw.visited : { hub: true };
  return {
    roomAlbums: cleanRoomAlbums(raw.roomAlbums),
    checkpoints: cleanProgress(raw.checkpoints),
    clearedEncounters: cleanProgress(raw.clearedEncounters,true),
    explored: cleanProgress(raw.explored,true),
    secrets: cleanSecrets(raw.secrets),
    roomId: typeof raw.roomId === "string" && raw.roomId ? raw.roomId : "hub",
    aquariumReturn,
    aquariumMichi: aquariumReturn,
    nacarTimes: cleanNacarTimes(raw.nacarTimes),
    nacarSplits: cleanRaceSplits(raw.nacarSplits,WORLD1_ROOMS['w1-nacar'].swimRoutes,cleanNacarTimes(raw.nacarTimes)),
    visited: vis,
    score: Math.max(0, finiteNumber(raw.score)),
    kills: Math.max(0, finiteNumber(raw.kills)),
    won: !!raw.won,
    world1Seals: cleanWorld1Seals(raw.world1Seals),
    keepsakes: cleanKeepsakes(raw.keepsakes),
    world1Stations: cleanWorld1Stations(raw.world1Stations),
    world1Won: !!raw.world1Won,
    world1Visited: cleanVisited(raw.world1Visited),
    startFormChoice: cleanStartingFormChoice(raw.startFormChoice,id,raw.roomId),
    evo: Math.max(0, Math.min(4, Math.floor(finiteNumber(raw.evo)))),
    maxEvo: Math.max(Math.max(0,Math.min(4,Math.floor(finiteNumber(raw.evo)))),Math.max(0,Math.min(4,Math.floor(finiteNumber(raw.maxEvo))))),
    xp: Math.max(0, finiteNumber(raw.xp)),
    uExp: Math.max(0, Math.min(200,Math.floor(finiteNumber(raw.uExp)))),
    uBonds: sanitizeUBonds(id,raw.uBonds),
    hp: raw.hp == null ? null : Math.max(0, finiteNumber(raw.hp)),
    nineUsed: !!raw.nineUsed,
    dragonTrial: sanitizeDragonTrial(raw.dragonTrial),
    magic: raw.magic && typeof raw.magic === "object" ? raw.magic : null,
    id,
    clearTicks: Math.max(0, finiteNumber(raw.clearTicks)),
    best: sanitizeBest(raw.best)
  };
}

export function createSaveStore(storage = () => globalThis.localStorage, { now = () => new Date() } = {}) {
  const getStorage = typeof storage === "function" ? storage : () => storage;
  const quarantined = new Set(); // raw strings already copied this session

  function parse(value) {
    if (typeof value !== "string" || !value) return null;
    try {
      const raw = JSON.parse(value);
      return raw && typeof raw === "object" && !Array.isArray(raw) &&
        (raw.v == null || [2,3].includes(raw.v)) && typeof raw.id === "string" && raw.id ? raw : null;
    } catch (_) { return null; }
  }

  function revision(raw) {
    return Number.isSafeInteger(raw?.revision) && raw.revision >= 0 ? raw.revision : 0;
  }

  function stamp(date) {
    const pad = n => String(n).padStart(2, "0");
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  }

  // Copy a present-but-unreadable value aside before anything overwrites it.
  // Never removes the original: a valid staging checkpoint can still win, and
  // readRaw stays safe to call from render paths. Dedupe by content, keep 3.
  function quarantine(store, value) {
    if (typeof value !== "string" || !value || quarantined.has(value)) return;
    try {
      const keys = [];
      if (typeof store.key === "function" && Number.isInteger(store.length)) {
        for (let i = 0; i < store.length; i++) {
          const key = store.key(i);
          if (key?.startsWith(SAVE_CORRUPT_PREFIX)) keys.push(key);
        }
      }
      if (keys.some(key => store.getItem(key) === value)) { quarantined.add(value); return; }
      let key = SAVE_CORRUPT_PREFIX + stamp(now());
      for (let n = 2; store.getItem(key) != null && store.getItem(key) !== value; n++)
        key = `${SAVE_CORRUPT_PREFIX}${stamp(now())}-${n}`;
      store.setItem(key, value);
      quarantined.add(value);
      keys.push(key); keys.sort();
      while (keys.length > SAVE_CORRUPT_MAX) store.removeItem(keys.shift());
    } catch (_) { /* quarantine is best-effort; never block reading */ }
  }

  function entry(store, key) {
    const value = store.getItem(key);
    const raw = parse(value);
    if (value && !raw) quarantine(store, value);
    return raw ? { value, raw } : null;
  }

  function latestEntry(store) {
    const primary = entry(store, SAVE_KEY);
    const temporary = entry(store, SAVE_TMP_KEY);
    // Legacy saves have revision zero. A failed commit leaves the newer
    // staging checkpoint intact; stale staging must never replace primary.
    if (revision(temporary?.raw) > revision(primary?.raw)) return temporary;
    return primary || temporary;
  }

  // Rotating single-slot backup: ohana.bak always holds the newest save that
  // a destructive operation is about to erase or overwrite. False means an
  // existing save could not be copied, so the caller must abort.
  function backupLatest(store) {
    const latest = latestEntry(store);
    if (!latest) return true;
    store.setItem(SAVE_BAK_KEY, latest.value);
    return store.getItem(SAVE_BAK_KEY) === latest.value;
  }

  return {
    readRaw() {
      try { return latestEntry(getStorage())?.raw || null; } catch (_) { return null; }
    },
    read(id) { return unpackSave(this.readRaw(), id); },
    summary() {
      const raw = this.readRaw();
      if (!raw) return null;
      return {
        id: canonId(raw.id),
        roomId: typeof raw.roomId === "string" && raw.roomId ? raw.roomId : "hub",
        evo: Math.max(0, Math.min(4, Math.floor(finiteNumber(raw.evo)))),
        xp: Math.max(0, finiteNumber(raw.xp)),
        score: Math.max(0, finiteNumber(raw.score)),
        seals: cleanWorld1Seals(raw.world1Seals),
        revision: revision(raw)
      };
    },
    backup() {
      try { return backupLatest(getStorage()); } catch (_) { return false; }
    },
    restoreBackup() {
      try {
        const store = getStorage();
        const value = store.getItem(SAVE_BAK_KEY);
        if (!parse(value)) return false;
        if (!backupLatest(store)) return false; // current save becomes the new bak (swap)
        store.setItem(SAVE_KEY, value);
        try { store.removeItem?.(SAVE_TMP_KEY); } catch (_) {}
        return true;
      } catch (_) { return false; }
    },
    clear() {
      try {
        const store = getStorage();
        if (!backupLatest(store)) return false; // no backup, no delete
        store.removeItem(SAVE_TMP_KEY);
        store.removeItem(SAVE_KEY);
        return true;
      } catch (_) { return false; }
    },
    write(game, magic) {
      if (!game?.player || game.player.dead) return false;
      try {
        const store = getStorage();
        const latest = latestEntry(store)?.raw || null;
        // Same-hero checkpoints overwrite in place (tmp+primary already guard
        // them). Crossing to another hero destroys that hero's checkpoint:
        // rotate it into ohana.bak first, or abort the write.
        if (latest && canonId(latest.id) !== canonId(game.player.id) && !backupLatest(store)) return false;
        const nextRevision = revision(latest) + 1;
        if (!Number.isSafeInteger(nextRevision)) return false;
        const snapshot = packSave(game, magic);
        snapshot.keepsakes = mergeKeepsakes(latest?.keepsakes, snapshot.keepsakes);
        const raw = JSON.stringify({ ...snapshot, revision: nextRevision });
        store.setItem(SAVE_TMP_KEY, raw);
        store.setItem(SAVE_KEY, raw);
        try { store.removeItem?.(SAVE_TMP_KEY); } catch (_) {}
        return true;
      } catch (_) {
        return false;
      }
    }
  };
}

export const saveStore = createSaveStore();
