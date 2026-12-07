import test from 'node:test';
import assert from 'node:assert/strict';
import {createStitchoBoss,updateStitchoBoss} from '../systems/stitcho-boss.js';
import {drawStitchoSeamPulse} from '../systems/stitcho-chapter-art-v607.js';

function fixture(){
 const boss=createStitchoBoss((x,y,kind,roomId)=>({x,y,w:48,h:48,kind,roomId,hp:480,max:480}),()=>.5,{roomId:'w1-stitcho',encounterId:'w1-stitcho-glitch-v1',x:3600,arena:{left:3300,right:4000,floor:1000}});
 boss.sleep=0;boss._glitch={phase:'rest',clock:1,attack:4,tier:1,aim:1,burst:0,exposed:true};
 const g={player:{x:3700,y:850,w:42,h:68,dead:false},cam:{x:3000},viewW:1600,projectiles:[],fx:{emit(){}},nums:{add(){}}};
 return {boss,g};
}

test('Núcleo Glitch: la quinta secuencia cose dos pulsos bajos y abre respuesta después de esquivarlos',()=>{
 const {boss,g}=fixture();
 updateStitchoBoss(boss,g,()=>{});
 assert.equal(boss._glitch.phase,'warn');assert.equal(boss._glitch.attack,4);
 assert.ok(boss._glitch.clock>=36,'el aviso da al menos 36 frames para reconocer y saltar la costura');
 while(boss._glitch.phase==='warn')updateStitchoBoss(boss,g,()=>{});
 assert.equal(boss._glitch.phase,'attack');
 updateStitchoBoss(boss,g,()=>{});
 const pulses=g.projectiles.filter(p=>p.seamStitch);
 assert.equal(pulses.length,2,'un único disparo de secuencia crea el par consecutivo, no un test de conexión de sala');
 assert.ok(pulses.every(p=>p.owner==='enemy'&&p.vy===0&&p.vx>0&&p.dmg>0));
 assert.ok(Math.abs(pulses[0].x-pulses[1].x)===30,'separación legible entre ambos pulsos');
 while(boss._glitch.phase==='attack')updateStitchoBoss(boss,g,()=>{});
 assert.equal(boss._glitch.phase,'rest');assert.equal(boss._glitch.exposed,true);
 assert.ok(boss._glitch.openDuration>0,'el ataque concluye en ventana de daño/contraataque habitual');
});

test('pulso de costura tiene dibujo reconocible y conserva forma estática en reduced motion',()=>{
 const calls=[];
 const ctx={save(){},restore(){},beginPath(){},closePath(){},moveTo(){},lineTo(){},stroke(){calls.push('stroke')},ellipse(){},fill(){calls.push('fill')}};
 const pulse={x:10,y:10,w:20,h:20,seamStitch:true};
 assert.equal(drawStitchoSeamPulse(ctx,pulse,{x:0,y:0},12,false),true);
 const animated=calls.length;calls.length=0;
 assert.equal(drawStitchoSeamPulse(ctx,pulse,{x:0,y:0},12,true),true);
 assert.ok(animated>calls.length,'el movimiento reducido elimina el halo animado y mantiene la costura visible');
 assert.equal(drawStitchoSeamPulse(ctx,{...pulse,seamStitch:false},{x:0,y:0}),false);
});
