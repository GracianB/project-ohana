import {WORLD1_ROOMS} from './world1-rooms.js';
import {ROSTER} from '../characters/roster.js';
import {adventureCamp} from '../multiplayer/adventure-roles.js';
let panel,last='';

// A role request may only follow a confirmed, grounded camp pose in the
// same room, role and attempt. A newer signal can acknowledge a sequence,
// but it never substitutes for the authoritative camp/grounded checks.
export function roleCampReceipt(game,snapshot,scope,sequence=0){
 const me=snapshot?.players?.find(p=>p.isYou),p=game?.player;
 if(!game||!me||!p||snapshot?.mode!=='adventure'||snapshot.phase!=='playing'||snapshot.adventureRetry?.status==='down'||
    p.dead||p.id!==scope.hero||me.characterId!==scope.hero||game.roomId!==scope.roomId||me.worldRoomId!==scope.roomId||
    (game.coopAttemptEpoch||0)!==scope.attemptEpoch||(me.roleEpoch||0)!==scope.roleEpoch)return 'invalid';
 if(!p.grounded||!adventureCamp(game.roomId,p.x,p.y,snapshot.adventureProgress))return 'invalid';
 if((me.lastSequence||0)<sequence||me.pose?.grounded===false||!adventureCamp(game.roomId,me.x,me.y,snapshot.adventureProgress))return 'waiting';
 return 'ready';
}
export async function awaitRoleCampReceipt(read,{timeout=4000,interval=80,now=()=>performance.now(),pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))}={}){
 const deadline=now()+timeout;
 do{
  const state=read();if(state==='ready')return true;if(state==='invalid')return false;
  if(now()>=deadline)return false;
  await pause(Math.min(interval,Math.max(0,deadline-now())));
 }while(now()<=deadline);
 return false;
}
export function renderCoopRole(game,snapshot,request,busy=false){
 if(typeof document==='undefined')return;
 const me=snapshot?.players?.find(p=>p.isYou),owner=WORLD1_ROOMS[game?.roomId]?.hero;
 const visible=game?.onlineAdventure&&snapshot?.mode==='adventure'&&snapshot.phase==='playing'&&me&&(owner||game.roomId==='w1-final')&&!game.world1Cine&&!game.world1?.cinema&&!game.relicScene;
 if(!visible){if(panel)panel.hidden=true;return;}
 if(!panel){panel=document.createElement('aside');panel.id='ohana-coop-role';panel.setAttribute('aria-label','Relevo de personaje');panel.innerHTML='<strong>RELEVO DE SALA</strong><p></p><div></div><small role="status"></small>';document.body.append(panel);}
 panel.hidden=me.characterId===(me.homeCharacterId||me.characterId)&&(!owner||me.characterId===owner);
 const camp=adventureCamp(game.roomId,game.player.x,game.player.y,snapshot.adventureProgress)&&game.player.grounded&&!game.player.dead&&me.pose?.grounded!==false&&adventureCamp(game.roomId,me.x,me.y,snapshot.adventureProgress);
 const home=me.homeCharacterId||me.characterId,choices=[...new Set([owner,home])].filter(id=>id&&id!==me.characterId),signature=JSON.stringify([camp,choices,game.roomId,me.characterId,busy]);
 if(signature===last)return;last=signature;
 panel.querySelector('p').textContent=busy?'Confirmando tu posición con la sala…':camp?'Puedes usar sus habilidades y volver a tu héroe.':'Relevo en la entrada o junto a un objetivo completado.';
 const buttons=panel.querySelector('div');buttons.replaceChildren();
 for(const id of choices){const button=document.createElement('button');button.type='button';button.disabled=!camp||busy;button.textContent=(id===home?'Volver a ':'Usar a ')+(ROSTER.find(r=>r.id===id)?.name||id);button.onclick=async()=>{if(button.disabled)return;button.disabled=true;panel.querySelector('small').textContent='Preparando relevo…';try{await request(id);panel.querySelector('small').textContent='Relevo listo';}catch(e){panel.querySelector('small').textContent=e.message;}finally{button.disabled=!camp;last='';}};buttons.append(button);}
 if(!choices.length)panel.querySelector('p').textContent='Ya tienes al héroe de esta sala.';
}
