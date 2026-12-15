import {WORLD1_ORDER} from './world1-rooms.js';
import {FAMILY_STARS} from './family-constellation-story.js';
import {COOPERATIVE_ENCOUNTERS} from './cooperative-encounters.js';
import {createSaveStore,canonId} from './save.js';

const LIGHT_IDS=new Set(FAMILY_STARS.map(star=>star.id));
const ENCOUNTER_IDS=new Set(COOPERATIVE_ENCOUNTERS.map(encounter=>encounter.id));
function cleanPartners(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return {};
 const partners={};
 for(const [encounterId,ally] of Object.entries(raw))
  if(ENCOUNTER_IDS.has(encounterId)&&LIGHT_IDS.has(ally))partners[encounterId]=ally;
 return partners;
}
export const FAMILY_MEMORY_KEY='ohana-family-memory-v500';
export function readFamilyMemory(storage){
 try {const s=storage??globalThis.localStorage;const raw=JSON.parse(s?.getItem(FAMILY_MEMORY_KEY)||'null');
 if(raw?.v!==1||raw.world!==1||!WORLD1_ORDER.includes(raw.hero))return null;
 const partners=cleanPartners(raw.partners);
 return {v:1,world:1,hero:raw.hero,lights:[...new Set((Array.isArray(raw.lights)?raw.lights:[]).filter(id=>LIGHT_IDS.has(id)))],...(Object.keys(partners).length?{partners}:{})};
 } catch{return null;}
}
export function rememberFamilyVictory(detail,storage){
 if(Number(detail?.world)!==1||!WORLD1_ORDER.includes(detail.id))return null;
 const previous=readFamilyMemory(storage);
 const record={v:1,world:1,hero:detail.id,lights:previous?.lights||[],...(previous?.partners?.[Object.keys(previous.partners)[0]]?{partners:previous.partners}:{})};
 try{(storage??globalThis.localStorage)?.setItem(FAMILY_MEMORY_KEY,JSON.stringify(record));}catch{}
 return record;
}
// Who answered the final gesture of an encounter is part of the same memory
// record — the world can later greet that companion by name, in this room.
export function rememberFamilyPartner(encounterId,ally,memory,storage){
 if(!memory||!ENCOUNTER_IDS.has(encounterId)||!LIGHT_IDS.has(ally))return memory;
 const record={...memory,partners:{...cleanPartners(memory.partners),[encounterId]:ally}};
 try{(storage??globalThis.localStorage)?.setItem(FAMILY_MEMORY_KEY,JSON.stringify(record));}catch{}
 return record;
}
export function rememberFamilyLight(id,memory,storage){
 if(!memory||!LIGHT_IDS.has(id))return memory;
 const record={...memory,lights:[...new Set([...(memory.lights||[]),id])]};
 try{(storage??globalThis.localStorage)?.setItem(FAMILY_MEMORY_KEY,JSON.stringify(record));}catch{}
 return record;
}

// Compatibility: an older completed campaign already earned this epilogue.
// Never infer victory from seals alone; leave the original save untouched.
export function migrateFamilyMemory(storage){
 const existing=readFamilyMemory(storage);if(existing)return existing;
 try{
  // Respect the transactional save contract: a newer valid ohana.tmp can
  // survive an interrupted write; a stale temporary file cannot override main.
  const save=createSaveStore(storage??(()=>globalThis.localStorage)).readRaw();
  const hero=canonId(save?.id);
  if(![2,3].includes(save?.v)||save.world1Won!==true||save.roomId!=='w1-final'||!WORLD1_ORDER.includes(hero)||!Array.isArray(save.world1Seals)||!WORLD1_ORDER.every(id=>save.world1Seals.includes(id)))return null;
  return rememberFamilyVictory({world:1,id:hero},storage);
 }catch{return null;}
}
