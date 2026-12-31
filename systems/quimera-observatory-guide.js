// Bounded deterministic demonstration search. Only the isolated practice
// adapter is accepted. No live campaign input, progression, or storage.
const policies=[];
const add=(id,label,decide)=>policies.push(Object.freeze({id,label,decide}));
add('still','Observa sin moverte',()=>({}));
for(const dir of ['left','right']){
 const sign=dir==='left'?-1:1;
 const travel=(run,reverse=false)=>{
  const x=run.game.player.x;
  if(reverse)return {[dir]:sign<0?x>7100:x<11660,[dir==='left'?'right':'left']:sign<0?x<=7100:x>=11660};
  return {[dir]:true};
 };
 for(const duration of [15,30,60,120,240,900]){
  add(dir+'-'+duration,'Desplazamiento '+(dir==='left'?'a la izquierda':'a la derecha'),r=>({[dir]:r.ticks<duration}));
  add(dir+'-jump-'+duration,'Desplazamiento y saltos',r=>({[dir]:r.ticks<duration,jump:r.ticks%62===5}));
 }
 for(const offset of [2,12,24,40]){
  add(dir+'-timed-'+offset,'Cambio de altura durante el ataque',r=>({[dir]:true,jump:r.game.boss._fusion.mode==='warn'?r.game.boss._fusion.clock===offset:r.ticks%62===offset}));
 }
 add(dir+'-bounce','Recorre los extremos',r=>travel(r,true));
 add(dir+'-sweep','Adapta el salto al barrido bajo',r=>{
  const b=r.game.boss._fusion,t=b.special?.t||0;
  // During the two-height sweep, jump just before the low beam activates,
  // then stay below the high beam. The real engine decides whether it works.
  return {[dir]:r.ticks<180,jump:b.special?.id==='erupcion'?t===121:r.ticks%62===5};
 });
}
for(const offset of [5,20,40,58])add('jump-'+offset,'Salto sin desplazamiento',r=>({jump:r.ticks%62===offset}));
add('low-beam','Salta el barrido inferior y espera debajo del superior',r=>({jump:r.game.boss._fusion.special?.t===121}));
add('low-beam-left','Evita columnas y el barrido inferior',r=>({left:r.ticks<130,jump:r.game.boss._fusion.special?.t===121}));
add('low-beam-right','Evita columnas y el barrido inferior',r=>({right:r.ticks<130,jump:r.game.boss._fusion.special?.t===121}));
// Phase specials have long, authored warning/active windows. Test several
// timings rather than assuming a jump is safe; the real collision engine
// decides. Stationary paired jumps leave the high echoes unchallenged.
for(const t of [124,125,126,127,128]){
 add('low-sweep-'+t,'Salta el barrido inferior y aterriza antes del superior',r=>({jump:r.game.boss._fusion.special?.t===t}));
}
for(const t of [182,184,186,188,190]){
 add('echo-pairs-'+t,'Salta las parejas de ecos bajos; espera los altos',r=>{
  const time=r.game.boss._fusion.special?.t;
  return {jump:time===t||time===t+90||time===t+180};
 });
}
export const GUIDE_POLICY_COUNT=policies.length;
export function createGuideSearch(id,{create,advance,tape,seed=638}){
 let tried=0,best=null,done=false;
 const update=()=>{
  const policy=policies[tried++],run=create(id,{seed,reduceMotion:true});
  for(let i=0;i<900&&!run.finished;i++)advance(run,policy.decide(run));
  if(!run.finished||run.timedOut)return;
  const receipt={policy:policy.id,label:policy.label,hits:run.hits,damage:run.damage,ticks:run.ticks,tape:tape(run)};
  if(!receipt.tape)return;
  if(!best||receipt.hits<best.hits||receipt.hits===best.hits&&receipt.damage<best.damage)best=receipt;
  if(best.hits===0)done=true;
 };
 return {step(budget=2){
  if(!Number.isInteger(budget)||budget<1||budget>GUIDE_POLICY_COUNT)throw new RangeError('Invalid demonstration search budget');
  for(let n=0;n<budget&&!done&&tried<policies.length;n++)update();
  if(tried>=policies.length)done=true;
  return {done,tried,total:GUIDE_POLICY_COUNT,best:done?best:null};
 }};
}
