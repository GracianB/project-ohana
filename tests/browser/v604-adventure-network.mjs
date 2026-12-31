import assert from'node:assert/strict';import fs from'node:fs/promises';import{chromium}from'playwright';import{startMultiplayerServer}from'../../tools/local-multiplayer-server.mjs';
const s=await startMultiplayerServer();let browser;
try{browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||chromium.executablePath(),args:['--disable-background-timer-throttling','--disable-renderer-backgrounding']});const contexts=[await browser.newContext(),await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true})],pages=await Promise.all(contexts.map(c=>c.newPage())),errors=[];for(const p of pages){p.on('pageerror',e=>errors.push(e.message));p.on('response',async r=>{if(r.request().method()==='POST'){try{const b=r.request().postDataJSON();if(b.action==='travel'){const d=await r.json();console.log('TRAVEL',b.decision,r.status(),d.data?.travel?.status,d.error?.code);}}catch{}}});}
 for(const context of contexts)await context.addInitScript(()=>{localStorage.setItem('ohana-w1-seals-v1','["kilo"]');localStorage.setItem('ohana-expeditions-v2',JSON.stringify({'w1-kilo':['w1-kilo-v2-trial-0']}));});
 const[h,g]=pages;await h.goto(s.url+'/multiplayer.html');await h.getByRole('button',{name:'Crear sala',exact:true}).click();await h.waitForFunction(()=>/^[A-HJ-NP-Z2-9]{6}$/.test(document.querySelector('#room-code').textContent.trim()));const code=(await h.locator('#room-code').innerText()).trim();await h.getByRole('button',{name:'Seleccionar a Kilo',exact:true}).click();await h.locator('#confirm-character').click();// Enter through the actual shared invitation URL. Wait for the native
 // invite initializer to hydrate the code before submitting; a fast .fill()
 // during bootstrap can be replaced by an asynchronous session restore.
 await g.goto(s.url+'/multiplayer.html?room='+encodeURIComponent(code));
 await g.waitForFunction(expected=>document.getElementById('room-input')?.value===expected,code);
 const typedCode=await g.locator('#room-input').inputValue();
 console.log('GUEST_CODE_PRE_JOIN',JSON.stringify({hostCode:code,hostLength:code.length,typed:typedCode,typedLength:typedCode.length,match:typedCode===code}));
 if(!/^[A-HJ-NP-Z2-9]{6}$/.test(typedCode))throw new Error('The host-issued invite was not entered as six valid characters');
 g.on('request',request=>{if(request.method()==='POST'&&request.url().includes('/.netlify/functions/')){try{const body=request.postDataJSON();if(body.action==='join')console.log('JOIN_REQUEST_DIAGNOSTIC',JSON.stringify({roomId:body.roomId,length:body.roomId?.length,identity:!!body.identity}));}catch{}}});
 await g.getByRole('button',{name:'Unirse',exact:true}).click();// Guest must really reach the lobby before character selection. A vanished
 // button often means the JOIN request failed, not that Stitcho was renamed.
 const guestCard=g.locator('#character-grid button[data-hero="stitcho"]');
 try{await guestCard.waitFor({state:'visible',timeout:10000});}
 catch(err){
  const diagnostic=await g.evaluate(()=>({
   url:location.href,
   entryHidden:document.getElementById('entry')?.hidden,
   lobbyHidden:document.getElementById('lobby')?.hidden,
   entryError:document.getElementById('entry-error')?.textContent?.trim(),
   lobbyError:document.getElementById('lobby-error')?.textContent?.trim(),
   status:document.getElementById('lobby-status')?.textContent?.trim(),
   roomCode:document.getElementById('room-code')?.textContent?.trim(),
   cards:document.querySelectorAll('#character-grid button').length,
   html:document.getElementById('character-grid')?.innerHTML.slice(0,800)
  }));
  await fs.mkdir('test-results/v604',{recursive:true});
  await g.screenshot({path:'test-results/v604/guest-lobby-failure.png'});
  await fs.writeFile('test-results/v604/guest-lobby-failure.json',JSON.stringify(diagnostic,null,2)+'\\n');
  throw new Error('Guest join/selection did not render: '+JSON.stringify(diagnostic)+'; '+err.message);
 }
 await guestCard.click();await g.locator('#confirm-character').click();
 for(const p of pages){await p.waitForURL(/index.html\?online=1/);await p.waitForFunction(()=>document.body.dataset.onlineState==='connected');}
 const finishStory=async p=>{for(let i=0;i<8;i++){const active=await p.evaluate(async()=>!!(await import('/systems/online-coop.js')).onlineCoop._combatGame?.world1Cine);if(!active)break;await p.keyboard.press('Enter');await p.waitForTimeout(120);}};
 const read=p=>p.evaluate(async()=>{const{o}= {o:(await import('/systems/online-coop.js')).onlineCoop};return{room:o._combatGame?.roomId,hero:o._combatGame?.player.id,mode:o.snapshot?.mode,slot:o.currentPlayer(o.snapshot)?.slot,epoch:o.identity.connectionEpoch,peer:!!o.remote,transport:document.body.dataset.coopTransport,rtc:{initiator:o.direct?.initiator,local:!!o.direct?.pc?.localDescription,remote:!!o.direct?.pc?.remoteDescription,state:o.direct?.pc?.connectionState,closed:o.direct?.closed},phase:o.snapshot?.phase};});
 console.log('BOOT',await Promise.all(pages.map(read)));
 for(const p of pages)await p.evaluate(async()=>{window.__ohanaNetwork=(await import('/systems/online-coop.js')).onlineCoop;});
 for(const p of pages)await finishStory(p);
 for(const p of pages)assert.deepEqual(await p.evaluate(()=>{const game=window.__ohanaNetwork._combatGame;return{seals:game.world1Seals,discoveries:game.expedition?.done||[]};}),{seals:[],discoveries:[]},'solo seals and discoveries must not unlock a fresh cooperative room');
 // Observe the actual HTTP movement receipt before the role POST. No
 // position, server state, character or progression is modified here.
 const roleRequests=[],moveReceipts=[];
 g.on('response',async response=>{try{
  const req=response.request();if(req.method()!=='POST'||!req.url().includes('/.netlify/functions/'))return;
  const body=req.postDataJSON();if(body.action==='move'&&response.ok()){const json=await response.json(),me=json.data?.players?.find(p=>p.isYou);if(me)moveReceipts.push({sequence:me.lastSequence,grounded:me.pose?.grounded,room:me.worldRoomId});}
 }catch{}});
 g.on('request',req=>{try{if(req.method()==='POST'&&req.url().includes('/.netlify/functions/')){const body=req.postDataJSON();if(body.action==='role')roleRequests.push({hero:body.characterId,attempt:body.attemptEpoch,epoch:body.roleEpoch});}}catch{}});
 await g.getByRole('button',{name:'Usar a Kilo',exact:true}).click();await g.waitForFunction(()=>window.__ohanaNetwork._combatGame.player.id==='kilo');await h.waitForFunction(()=>window.__ohanaNetwork.remote?.characterId==='kilo');await g.waitForTimeout(1300);await g.getByRole('button',{name:'Volver a Stitcho',exact:true}).click();await g.waitForFunction(()=>window.__ohanaNetwork._combatGame.player.id==='stitcho');await h.waitForFunction(()=>window.__ohanaNetwork.remote?.characterId==='stitcho');assert.deepEqual(roleRequests.map(r=>r.hero),['kilo','stitcho'],'one authenticated role request per deliberate click');assert.ok(moveReceipts.some(r=>r.room==='w1-kilo'&&r.grounded!==false),'actual grounded move receipts');console.log('PASS voluntary chapter-role swap and return to the chosen hero through real mobile controls',JSON.stringify({roleRequests,groundedReceipts:moveReceipts.filter(r=>r.grounded!==false).length}));

 // Fixture places the guest on the authored note. The production puzzle
 // requires its real hold interval; no done flag, XP or server state is injected.
 // Kilo V606 intentionally rejects the obsolete passive 45-tick hold.
 // His first conch awakens only via the real E interaction or a valid
 // ability cast. The host is Kilo; Stitcho cannot earn Kilo's instrument
 // merely by standing on it, even in a shared room.
 await h.evaluate(async()=>{
  const game=(await import('/systems/online-coop.js')).onlineCoop._combatGame,
   station=game.world1.stations[0],p=game.player;
  game._testFoes=game.enemies;game.enemies=[];
  p.x=station.x-p.w/2;p.y=station.y-p.h;p.grounded=true;p.vx=0;p.vy=0;
 });
 await h.locator('#game').focus();
 await h.keyboard.press('e');
 await h.waitForFunction(()=>{const game=window.__ohanaNetwork._combatGame;return game.world1.stations[0].done&&game.world1.stations[0]._scored;});
 await h.evaluate(()=>{const game=window.__ohanaNetwork._combatGame;game.enemies=game._testFoes;delete game._testFoes;});
 console.log('PASS host earned first Kilo instrument with real E input');
 await g.waitForFunction(()=>{const game=window.__ohanaNetwork._combatGame;return game.world1.stations[0].done&&game.world1.stations[0]._scored;});
 for(const p of pages)assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('ohana-w1-seals-v1'))),['kilo']);
 console.log('PASS guest puzzle completion reaches the host without importing or changing solo progress');
 await g.context().setOffline(true);
 await g.evaluate(()=>{const game=window.__ohanaNetwork._combatGame;game.player.health=0;game.player.dead=true;dispatchEvent(new CustomEvent('ohana-death',{detail:{reason:'test-lethal-fixture',id:game.player.id}}));});
 await g.waitForTimeout(700);await g.context().setOffline(false);
 for(const p of pages){await p.waitForFunction(()=>window.__ohanaNetwork.snapshot?.adventureRetry?.status==='down');assert.equal(await p.locator('#evo-stage.show,#supreme-cinema[aria-hidden="false"]').count(),0,'party defeat clears ability/evolution films before retry');}
 for(const p of pages)await p.waitForFunction(()=>window.__ohanaNetwork.snapshot?.adventureRetry?.status==='active'&&!window.__ohanaNetwork._combatGame.player.dead&&window.__ohanaNetwork._combatGame.coopAttemptEpoch===1);
 for(const p of pages){const result=await p.evaluate(()=>{const game=window.__ohanaNetwork._combatGame;return{room:game.roomId,done:game.world1.stations[0].done,x:game.player.x,hp:game.player.health,checkpoint:game.world1.stations[0].x};});assert.equal(result.room,'w1-kilo');assert.equal(result.done,true);assert.ok(result.hp>0);assert.ok(Math.abs(result.x-result.checkpoint)<200);}
 console.log('PASS shared death, automatic two-player readiness and checkpoint retry preserve the earned note');

 for(const p of pages)assert.equal(await p.evaluate(async()=>{const o=(await import('/systems/online-coop.js')).onlineCoop;const previous=localStorage.getItem('ohana');localStorage.setItem('ohana','single-player-sentinel');try{o._combatGame.save();return localStorage.getItem('ohana')==='single-player-sentinel';}finally{if(previous===null)localStorage.removeItem('ohana');else localStorage.setItem('ohana',previous);}}),true,'cooperative autosave preserves the individual campaign');

 assert.deepEqual((await Promise.all(pages.map(read))).map(x=>x.room),['w1-kilo','w1-kilo']);
 await h.evaluate(async()=>{const{o}={o:(await import('/systems/online-coop.js')).onlineCoop};o.requestTravel(o._combatGame,'w1-stitcho');});await g.locator('#ohana-coop-travel-v604').waitFor({state:'visible'});assert.equal((await read(g)).room,'w1-kilo');await g.getByRole('button',{name:'Permanecer aquí'}).click();await g.locator('#ohana-coop-travel-v604').waitFor({state:'hidden'});assert.equal((await read(h)).room,'w1-kilo');await h.waitForFunction(()=>{const o=window.__ohanaNetwork;return o.snapshot?.travelClosed?.reason==='rejected'&&!o.snapshot.travel&&!o._travelRequestKey;});
 console.log('REPROPOSE',await h.evaluate(async()=>{const o=(await import('/systems/online-coop.js')).onlineCoop;const before={enabled:o.enabled,mode:o.snapshot?.mode,key:o._travelRequestKey,busy:o._travelBusy,room:o._combatGame?.roomId,pending:o.snapshot?.travel};o.requestTravel(o._combatGame,'w1-stitcho');return before;}));await g.getByRole('button',{name:'Aceptar y avanzar'}).waitFor();await g.getByRole('button',{name:'Aceptar y avanzar'}).click();for(const p of pages)await p.waitForFunction(()=>window.__ohanaNetwork._combatGame.roomId==='w1-stitcho');
 assert.equal((await read(h)).hero,'kilo');assert.equal((await read(g)).hero,'stitcho');for(const p of pages)assert.ok(await p.evaluate(()=>window.__ohanaNetwork._combatGame.player.x<720),'accepted travel places both heroes at the new entrance');for(const p of pages){await finishStory(p);await p.waitForFunction(()=>!window.__ohanaNetwork._combatGame.world1Cine&&!window.__ohanaNetwork._combatGame.world1?.cinema);}await fs.mkdir('test-results/v604',{recursive:true});await g.screenshot({path:'test-results/v604/adventure-network.png'});await fs.writeFile('test-results/v604/adventure-network.json',JSON.stringify({errors,players:await Promise.all(pages.map(read))},null,2));assert.deepEqual(errors,[]);console.log('PASS two real HTTP browser sessions: lobby, individual heroes, decline and atomic accepted travel',await Promise.all(pages.map(read)));
}catch(e){console.error('ROLE_DIAGNOSTIC',await Promise.all((browser?.contexts()||[]).flatMap(c=>c.pages()).map(p=>p.evaluate(()=>{const o=window.__ohanaNetwork;return{me:o.currentPlayer(o.snapshot),hero:o._combatGame?.player.id,panel:document.querySelector('#ohana-coop-role')?.outerHTML};}).catch(()=>null))));for(const entry of s.store.entries.values())console.error('ROOM_DIAGNOSTIC',JSON.stringify({mode:entry.data.mode,phase:entry.data.phase,players:entry.data.players.map(p=>({slot:p.slot,seq:p.lastSequence,room:p.worldRoomId})),events:entry.data.combat?.events?.map(e=>({kind:e.signalKind,sender:e.senderSlot,payload:e.payload?.kind})),travel:entry.data.travel}));throw e;}finally{await browser?.close();await s.close();}
