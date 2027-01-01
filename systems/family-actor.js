// Default adapter for the actual playable family, including standalone previews.
// A missing external adapter must never replace a hero with a geometric emblem.
import {drawCharacter} from '../characters/draw.js';
import {findRoster} from '../characters/roster.js';
import {heroHeightTarget} from '../characters/visual-size.js';
import {applyCinePose} from '../characters/rig.js';

// External painters may throw after save/clip/transform, or explicitly decline.
// Contain their Canvas stack so the canonical fallback uses the caller's frame.
export function tryFamilyActorAdapter(ctx,paint,...args){
 if(typeof paint!=='function')return false;
 const save=ctx.save,restore=ctx.restore;
 const descriptors={save:Object.getOwnPropertyDescriptor(ctx,'save'),restore:Object.getOwnPropertyDescriptor(ctx,'restore')};
 let depth=0,barrier=false;
 try{
  save.call(ctx);barrier=true;
  Object.defineProperty(ctx,'save',{configurable:true,writable:true,value(){save.call(ctx);depth++;}});
  Object.defineProperty(ctx,'restore',{configurable:true,writable:true,value(){if(depth>0){restore.call(ctx);depth--;}}});
  return paint(ctx,...args)!==false;
 }catch(_){return false;}
 finally{
  while(depth>0){restore.call(ctx);depth--;}
  if(barrier)restore.call(ctx);
  for(const name of['save','restore']){
   if(descriptors[name])Object.defineProperty(ctx,name,descriptors[name]);
   else delete ctx[name];
  }
 }
}

export function createFamilyActor(hero,{form=0,pose='idle',facing=1,visualScale=1,look,lookY}={}){
 const def=findRoster(hero),evo=Math.max(0,Math.min(4,Math.round(Number(form)||0))),f=def?.forms?.[evo];
 if(!f)return null;
 const actor={id:hero,evo,color:f.color||def.color,w:f.w,h:f.h,x:-f.w/2,y:-f.h,
  facing,grounded:true,vx:0,vy:0,speed:f.speed,health:f.hp,maxHealth:f.hp,
  visualScale,invuln:0,michiSeed:0,_poseOverride:pose,
  _introForceCanvas:true,_duetActor:true,_theatreHQ:true};
 return applyCinePose(actor,{pose,facing,look,lookY});
}
export function drawFamilyActor(ctx,hero,x,y,scale=1,t=0,acting={},reduced=false){
 const form=Math.max(0,Math.min(4,Math.round(Number(acting.form)||0)));
 const actor=createFamilyActor(hero,{form,pose:acting.pose||'idle',facing:acting.facing,look:acting.look,lookY:acting.lookY,
  visualScale:Math.max(.1,Number(scale)||1)*60/heroHeightTarget(hero,form)});
 if(!actor)return false;
 if(hero==='kilo'&&acting.performance)actor._kiloPerformance={kind:acting.performance,time:reduced?3.5:t/60};
 ctx.save();ctx.translate(x,y);drawCharacter(ctx,actor,{x:0,y:0},reduced?0:t,{reduceMotion:reduced});ctx.restore();
 return true;
}

// Optical dimensions of the real actor, in the same units as drawFamilyActor.
// The padding leaves room for appendage motion after the still pose is fitted.
const portraitBounds=new Map();
function measureFamilyActor(hero,form){
 const key=hero+':'+form;
 if(portraitBounds.has(key))return portraitBounds.get(key);
 if(typeof document==='undefined')return null;
 const canvas=document.createElement('canvas');
 canvas.width=320;canvas.height=256;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 if(!ctx)return null;
 const center=160,foot=192;
 if(!drawFamilyActor(ctx,hero,center,foot,1,0,{form},true))return null;
 const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
 let minX=canvas.width,minY=canvas.height,maxX=0,maxY=0;
 for(let y=0;y<canvas.height;y++){
  for(let x=0;x<canvas.width;x++){
   if(data[(y*canvas.width+x)*4+3]<38)continue;
   minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);
  }
 }
 if(minX>maxX||minY>maxY)return null;
 const bounds={left:minX-center-10,right:maxX-center+10,top:minY-foot-9,bottom:maxY-foot+7};
 portraitBounds.set(key,bounds);
 return bounds;
}
export function drawFramedFamilyActor(ctx,hero,x,foot,width,height,nominal,time,acting={},reduced=false){
 const bounds=measureFamilyActor(hero,acting.form??0);
 if(!bounds)return drawFamilyActor(ctx,hero,x,foot,nominal,time,acting,reduced);
 const scale=Math.min(nominal,width/(bounds.right-bounds.left),height/(bounds.bottom-bounds.top));
 return drawFamilyActor(ctx,hero,x-(bounds.left+bounds.right)*scale*.5,
  foot-Math.max(0,bounds.bottom)*scale,scale,time,acting,reduced);
}
