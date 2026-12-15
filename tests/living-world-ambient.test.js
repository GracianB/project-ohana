import test from "node:test";
import assert from "node:assert/strict";
import { drawLivingWorld, livingWorldSnapshot, LIVING_WORLD_ROOMS, ROOM_ART } from "../worlds/living-worlds.js";

function fakeCtx(){
  const calls={arc:0,ellipse:0,fill:0,stroke:0,fillRect:0,grad:0};
  const gradient=()=>({addColorStop(){}});
  return {calls, ctx:new Proxy({canvas:{width:1280,height:720},globalAlpha:1,globalCompositeOperation:"source-over",fillStyle:"",strokeStyle:"",lineWidth:1}, {
    get(obj,key){
      if(key==="createLinearGradient"||key==="createRadialGradient") return (...a)=>{calls.grad++; return gradient();};
      if(key==="arc") return ()=>{calls.arc++;};
      if(key==="ellipse") return ()=>{calls.ellipse++;};
      if(key==="fill") return ()=>{calls.fill++;};
      if(key==="stroke") return ()=>{calls.stroke++;};
      if(key==="fillRect") return ()=>{calls.fillRect++;};
      if(key==="getTransform") return ()=>({a:1,b:0,c:0,d:1,e:0,f:0});
      if(key==="getLineDash") return ()=>[];
      if(typeof key==="symbol") return undefined;
      return obj[key] ?? (()=>{});
    },
    set(obj,key,val){obj[key]=val; return true;}
  })};
}

test("living world: exposes 10 room art entries and room list", () => {
  assert.equal(LIVING_WORLD_ROOMS.length, 10);
  assert.deepEqual([...LIVING_WORLD_ROOMS].sort(), Object.keys(ROOM_ART).sort());
  for(const room of LIVING_WORLD_ROOMS){
    const art=ROOM_ART[room];
    assert.ok(art.hero && art.accent && art.secondary && art.mood, room);
  }
});

test("living world: snapshot reports hero affinity", () => {
  const own=livingWorldSnapshot("hub","kilo");
  const other=livingWorldSnapshot("hub","frita");
  assert.equal(own.affinity,true);
  assert.equal(other.affinity,false);
  assert.equal(own.hero,"kilo");
  assert.equal(other.mood,"bloom");
});

test("living world: draw is deterministic and adds ambient life without mutating game", () => {
  const game={roomId:"jungle",cam:{x:120,y:40},player:{id:"stitcho",x:300,y:400,w:40,h:60},reduceMotion:false};
  const before=JSON.stringify(game);
  const a=fakeCtx();
  drawLivingWorld(a.ctx,game,123,1280,720);
  assert.equal(JSON.stringify(game), before, "draw must not mutate game state");
  // ambient life + room accents should produce visible drawing work
  assert.ok(a.calls.fill + a.calls.stroke > 10, "expected visible drawing calls");
  // deterministic: same input => same counts
  const b=fakeCtx();
  drawLivingWorld(b.ctx,{roomId:"jungle",cam:{x:120,y:40},player:{id:"stitcho",x:300,y:400,w:40,h:60},reduceMotion:false},123,1280,720);
  assert.deepEqual(a.calls,b.calls);
});

test("living world: reduceMotion freezes time-driven phase (t forced to 0)", () => {
  const base={roomId:"reef",cam:{x:0,y:0},player:{id:"pizza",x:200,y:300,w:40,h:60},reduceMotion:true};
  const a=fakeCtx();
  drawLivingWorld(a.ctx,{...base},999,1280,720);
  const b=fakeCtx();
  drawLivingWorld(b.ctx,{...base},1,1280,720);
  assert.deepEqual(a.calls,b.calls, "reduced motion should render identically regardless of t");
});
