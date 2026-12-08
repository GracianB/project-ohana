// Test pilot only. Geometry plans keys; never alters game state or progression.
import {nacarMemoryObstacles,nacarWaterClear} from '../../systems/nacar-room.js';
export function createOceanNavigator(room,{spacing=40,margin=44}={}){
 const walls=nacarMemoryObstacles(room),nodes=[],index=new Map();
 const safe=(x,y,m=margin)=>nacarWaterClear(room,x,y,m,walls);
 const clear=(a,b,m=margin)=>{
  const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/10));
  for(let i=0;i<=n;i++)if(!safe(a.x+(b.x-a.x)*i/n,a.y+(b.y-a.y)*i/n,m))return false;
  return true;
 };
 const key=(x,y)=>x+':'+y;
 for(let x=80;x<room.width;x+=spacing)for(let y=160;y<room.height;y+=spacing)if(safe(x,y)){
  index.set(key(x,y),nodes.length);nodes.push({x,y});
 }
 const near=(p,m)=>{
  let best=-1,dist=Infinity;
  for(let i=0;i<nodes.length;i++){
   const q=nodes[i],d=Math.hypot(q.x-p.x,q.y-p.y);
   if(d<dist&&d<=240&&clear(p,q,m)){dist=d;best=i;}
  }
  return best;
 };
 function path(start,end){
  if(clear(start,end))return [end];
  const from=near(start,19),to=near(end,margin);
  if(from<0||to<0)return null;
  const parent=new Int32Array(nodes.length).fill(-2),queue=[from];parent[from]=-1;
  for(let i=0;i<queue.length&&parent[to]===-2;i++){
   const n=queue[i],p=nodes[n];
   for(const [dx,dy] of [[spacing,0],[-spacing,0],[0,spacing],[0,-spacing]]){
    const j=index.get(key(p.x+dx,p.y+dy));
    if(j===undefined||parent[j]!==-2||!clear(p,nodes[j]))continue;
    parent[j]=n;queue.push(j);
   }
  }
  if(parent[to]===-2)return null;
  const raw=[];for(let i=to;i!==-1;i=parent[i])raw.push(nodes[i]);raw.reverse();raw.push(end);
  const out=[];let current=start;
  for(let i=0;i<raw.length;){
   let j=raw.length-1;while(j>i&&!clear(current,raw[j]))j--;
   out.push(raw[j]);current=raw[j];i=j+1;
  }
  return out;
 }
 return {path,safe,clear};
}
