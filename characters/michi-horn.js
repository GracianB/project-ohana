// Michicornio signature horn: "Luna enroscada" (ohana-836). One ivory horn at
// five ages; only the pearl core takes the form accent. Pose-only, deterministic.
import {MICHI_NEON} from './michi-details.js';
export const MICHI_HORN_PX=Object.freeze([11,14,17,21,25]); // gameplay px, F0..F4
export const MICHI_PEARL_ACCENT=Object.freeze([MICHI_NEON[0],MICHI_NEON[1],'#e8c37a',MICHI_NEON[3],MICHI_NEON[4]]);
const TAU=Math.PI*2;
// x,y: root anchor in the caller's space. len: horn length in caller units.
// tilt: radians, positive leans forward (+x). mini: destination <48px tall.
// spectral: F4 — horn stays opaque while the ghost body fades.
// pxPerUnit: screen px per caller unit, keeps the outline readable.
export function drawMichiHorn(a,{x=0,y=0,len=16,tilt=.19,accent='#77ffe5',mini=false,spectral=false,breath=0,still=false,pxPerUnit=1}={}){
 const c=a.c,bw=len*(mini?.19:.17),pearlR=len*(mini?.18:.13),outline=Math.max((mini?1.3:1.2)/Math.max(.05,pxPerUnit),len*.04);
 c.save();c.translate(x,y);c.rotate(tilt);
 if(spectral)c.globalAlpha=1; // lo único que ni la muerte le quitó
 // Pearl halo: faint accent light behind the pearl only, breathing with Michi.
 const halo=still?.12:Math.max(.05,Math.min(.18,.12+breath*.06));
 c.save();c.globalAlpha*=halo;c.fillStyle=accent;c.beginPath();c.arc(0,-len,pearlR*1.6,0,TAU);c.fill();c.restore();
 // Curved cone: wide base (34% of len), blunt tip under the pearl.
 const cone=()=>{c.beginPath();c.moveTo(-bw,0);c.quadraticCurveTo(-bw*.6,-len*.55,-len*.02,-len);
  c.quadraticCurveTo(len*.18,-len*.5,bw,0);c.quadraticCurveTo(0,bw*.55,-bw,0);c.closePath();};
 cone();c.fillStyle='#fff0c6';c.fill();
 // Shadow half (right), same split as the recovered mythic horn.
 c.beginPath();c.moveTo(len*.02,-len*.98);c.quadraticCurveTo(len*.18,-len*.5,bw,0);
 c.quadraticCurveTo(bw*.3,bw*.4,0,0);c.quadraticCurveTo(len*.1,-len*.5,len*.02,-len*.98);c.closePath();
 c.fillStyle='#d8b17a';c.fill();
 if(!mini){
  // Three spiral striae: they fuse into texture at small size, count age at large.
  c.strokeStyle=spectral?accent:'#ad855e';c.lineWidth=Math.max(outline*.7,len*.035);c.lineCap='round';
  for(const q of[.3,.55,.78]){const w=bw*(1-q*.72);c.beginPath();
   c.moveTo(-w,-len*q);c.quadraticCurveTo(0,-len*q-len*.07,w*.92,-len*q+len*.03);c.stroke();}
  // Highlight down the lit face.
  c.strokeStyle='#fffdf1';c.lineWidth=Math.max(outline*.6,len*.03);c.beginPath();
  c.moveTo(-bw*.45,-len*.12);c.quadraticCurveTo(-bw*.3,-len*.55,-len*.04,-len*.9);c.stroke();
 }
 cone();c.strokeStyle='#3a2b45';c.lineWidth=outline;c.lineJoin='round';c.stroke();
 // Golden crescent collar embracing the root: horn + moon = Michicornio.
 c.strokeStyle='#e8c37a';c.lineWidth=len*(mini?.1:.075);c.lineCap='round';c.beginPath();
 c.arc(0,-bw*.15,bw*1.08,Math.PI*.12,Math.PI*.88);c.stroke();
 c.strokeStyle='#3a2b45';c.lineWidth=outline*.6;c.beginPath();
 c.arc(0,-bw*.15,bw*1.08+len*.045,Math.PI*.2,Math.PI*.8);c.stroke();
 // Pearl tip: the light inside evolves, the horn does not.
 c.beginPath();c.arc(0,-len,pearlR,0,TAU);c.fillStyle='#fffdf1';c.fill();
 c.strokeStyle='#3a2b45';c.lineWidth=outline*.8;c.stroke();
 c.beginPath();c.arc(0,-len,pearlR*.45,0,TAU);c.fillStyle=accent;c.fill();
 c.beginPath();c.arc(-pearlR*.35,-len-pearlR*.35,pearlR*.22,0,TAU);c.fillStyle='#ffffff';c.fill();
 c.restore();
}
