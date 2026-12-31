const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const easeOut = (k) => 1 - Math.pow(1 - clamp(k, 0, 1), 3);

// Authored line silhouettes. Coordinates are relative to the actual hit.
const IMPACT_SHAPES = {
  kilo: [[[-.92,.18],[-.4,-.42],[.18,-.08],[.72,-.5],[1,.12]],[[-.2,.55],[.35,.22],[.88,.48]]],
  stitcho: [[[-1,-.4],[-.55,-.1],[.05,-.35],[.65,-.25],[1,-.45]],[[-.85,.4],[-.32,.08],[.27,.32],[.83,.08]]],
  chispin: [[[-.9,-.6],[-.25,-.16],[-.48,.13],[.3,.02],[.16,.36],[.85,.68]],[[-.38,-.75],[.05,-.5],[.65,-.56]]],
  cat: [[[-.74,.7],[-.49,.11],[.02,-.48],[.58,-.78]],[[-.23,.75],[.02,.23],[.43,-.29],[.86,-.54]],[[.2,.78],[.46,.31],[.88,-.05]]],
  cuerno: [[[-1,.08],[.4,-.57],[1,.02],[.34,.54],[-1,.08]],[[-.57,.04],[.42,.04],[.4,-.57]]],
  dragon: [[[-.95,.37],[-.54,.03],[-.2,.08],[.13,-.72],[.3,-.22],[.72,-.43],[.88,.12],[.38,.48],[-.12,.56]]],
  dino: [[[-1,.52],[-.55,.29],[-.18,.45],[.01,.14],[.36,.43],[.91,.49]],[[-.36,.19],[-.63,-.16],[-.63,-.43]],[[.39,.22],[.67,-.18],[.94,-.26]]],
  frita: [[[-.96,.17],[-.61,-.24],[-.17,.01],[-.04,-.57],[.45,-.27],[.77,-.56]],[[.08,.61],[.51,.19],[.91,.3]]],
  pizza: [[[-.73,.36],[.85,-.56],[.91,.52],[.55,.72],[-.73,.36]],[[.61,-.44],[.67,.48],[.44,.59]]],
  yomi: [[[-.88,.58],[-.14,-.48],[.64,-.48]],[[.9,-.45],[.22,.56],[-.54,.56]],[[.1,-.28],[.38,.04],[.09,.32],[-.2,.01],[.1,-.28]]],
  ia: [[[-.93,-.31],[-.93,-.65],[-.49,-.65]],[[.53,-.65],[.94,-.65],[.94,-.32]],[[.94,.31],[.94,.65],[.53,.65]],[[-.49,.65],[-.93,.65],[-.93,.31]],[[-.5,.02],[.5,.02]]],
  nacar: [[[-.99,.08],[-.73,-.26],[-.4,-.37],[-.02,-.11],[.34,.12],[.71,.02],[.99,-.29]],[[-.6,.41],[-.34,.19],[.05,.28],[.44,.55],[.78,.41]]]
};
function strokeImpact(ctx, shape, x, y, span, dir, scale, offset = 0) {
  ctx.beginPath();
  for (const points of shape) {
    const [firstX,firstY]=points[0];
    ctx.moveTo(x + (firstX + offset) * span * dir, y + firstY * span * scale);
    for (let i=1;i<points.length;i++) {
      const [dx,dy]=points[i];
      ctx.lineTo(x + (dx + offset) * span * dir, y + dy * span * scale);
    }
  }
  ctx.stroke();
}
export function addHeroImpact(g,e,{color,dir,tier=0,kind='power',impactHero}={}) {
  const p=g.player,hero=impactHero||p?.id;
  if (!p || p.id==='kilo' || !IMPACT_SHAPES[hero] || g.roomDef?.kiloEncounterVersion || g.onlineAdventure) return false;
  if (!g.combatFx) return false;
  g.combatFx.add(e.x+e.w/2,e.y+e.h/2,color||p.color,{
    tier,dir:dir || Math.sign(e.x+e.w/2-p.x-p.w/2) || p.facing || 1,hero,kind
  });
  g.onHeroContact?.(hero,tier,kind);
  return true;
}

export function combatTier(combo = 1, crit = false) {
  if (crit || combo > 12) return 4;
  if (combo > 7) return 3;
  if (combo > 3) return 2;
  if (combo > 1) return 1;
  return 0;
}

export class CombatFX {
  constructor() {
    this.items = [];
  }

  add(x, y, color = "#ffffff", opts = {}) {
    const tier = clamp(Number(opts.tier) || 0, 0, 4);
    const max = 14 + tier * 5;
    this.items.push({
      x, y,
      color,
      tier,
      life: max,
      max,
      dir: opts.dir >= 0 ? 1 : -1,
      label: opts.label || "",
      shape: IMPACT_SHAPES[opts.hero],
      power: opts.kind === "power",
      seed: Number(opts.seed) || 0,
    });
    if (this.items.length > 40) this.items.splice(0, this.items.length - 40);
  }

  clear() {
    this.items.length = 0;
  }

  update() {
    // Each impact ages exactly once, including the frame when it expires.
    // In-place stable compaction avoids allocating a fresh effect array at 60Hz.
    const items=this.items;
    let write=0;
    for(let i=0;i<items.length;i++){
      const item=items[i];
      item.life--;
      if(item.life>0)items[write++]=item;
    }
    items.length=write;
  }

  render(ctx, cam, reduceMotion = false) {
    if (!ctx) return;
    ctx.save();
    try {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const item of this.items) {
        const progress = 1 - item.life / item.max;
        const ease = easeOut(progress);
        const x = item.x - cam.x, y = item.y - cam.y;
        const span = 14 + item.tier * 6;
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = Math.max(0, (1 - progress) * .86);
        ctx.strokeStyle = item.color;
        ctx.fillStyle = item.color;
        ctx.lineWidth = 2 + item.tier * .45;
        if (item.shape) {
          const reach=(span+7)*(reduceMotion?1:.8+ease*.5);
          const scale=item.power?1.06:.82;
          // Dark edge keeps the strike legible over pale terrain and enemy flashes.
          ctx.strokeStyle="#121525";ctx.lineWidth=5+item.tier;
          strokeImpact(ctx,item.shape,x,y,reach,item.dir,scale);
          ctx.strokeStyle=item.color;ctx.lineWidth=2+item.tier*.5;
          strokeImpact(ctx,item.shape,x,y,reach,item.dir,scale);
          if (!reduceMotion) {
            ctx.strokeStyle="#fff4d9";ctx.lineWidth=1.4;ctx.globalAlpha*=.52;
            strokeImpact(ctx,item.shape,x,y,reach*.91,item.dir,scale,-.12);
          }
          continue;
        }
        if (reduceMotion) {
          // A steady impact mark: no orbiting shards, scale pulses or flashes.
          ctx.beginPath();
          ctx.moveTo(x-span*.5,y);ctx.lineTo(x,y-span*.5);
          ctx.lineTo(x+span*.5,y);ctx.lineTo(x,y+span*.5);ctx.closePath();ctx.stroke();
          continue;
        }
        // One directional brush stroke follows the strike, rather than a
        // full circle covering the target. The second stroke is its afterimage.
        const start = item.dir > 0 ? -1.1 : Math.PI-1.1;
        ctx.beginPath();ctx.arc(x,y,span*(.5+ease*.8),start,start+1.5);ctx.stroke();
        ctx.globalAlpha *= .45;ctx.lineWidth = 1.2;
        ctx.beginPath();ctx.arc(x-item.dir*4,y+3,span*(.8+ease*.7),start+.15,start+1);ctx.stroke();
        ctx.globalAlpha = Math.max(0,(1-progress)*.75);
        const rays = 3 + Math.min(3,item.tier);
        for(let i=0;i<rays;i++){
          const angle = i*Math.PI*2/rays+item.seed*.17;
          const distance = span*(.35+ease*1.2);
          const sx=x+Math.cos(angle)*distance,sy=y+Math.sin(angle)*distance;
          const radius=(item.tier>=3?3:2)*(1-progress);
          ctx.beginPath();ctx.moveTo(sx-radius,sy);ctx.lineTo(sx,sy-radius*1.8);
          ctx.lineTo(sx+radius,sy);ctx.lineTo(sx,sy+radius*1.8);ctx.closePath();ctx.fill();
        }
        if(progress<.22){
          ctx.globalAlpha=(1-progress/.22)*.7;
          ctx.fillStyle="#fff5d0";ctx.beginPath();ctx.arc(x,y,3+item.tier*.5,0,Math.PI*2);ctx.fill();
        }
      }
    } finally {ctx.restore();}
  }
}


// The outline represents physical reach; only the countdown marks animate.
export function drawAttackWindow(ctx,{x,y,radius,halfWidth,color='#fff2cf',remaining=0,total=1,active=false}){
 const width=halfWidth??radius;
 if(![x,y,width].every(Number.isFinite)||width<=0)return;
 const fraction=active?1:Math.max(0,Math.min(1,1-(Number.isFinite(remaining)?remaining:total)/Math.max(1,Number.isFinite(total)?total:1)));
 ctx.save();ctx.strokeStyle=color;ctx.globalAlpha=active?.82:.55;ctx.lineWidth=active?2.4:1.2;
 ctx.beginPath();
 if(halfWidth!=null){ctx.moveTo(x-width,y);ctx.lineTo(x+width,y);}else ctx.arc(x,y,width,0,Math.PI*2);
 ctx.stroke();
 if(active){ctx.globalAlpha=.13;ctx.fillStyle=color;ctx.beginPath();
  if(halfWidth!=null)ctx.rect(x-width,y-2,width*2,4);else ctx.arc(x,y,width,0,Math.PI*2);
  ctx.fill();
 }else{
  ctx.globalAlpha=.92;ctx.strokeStyle='#fff2cf';ctx.lineWidth=2;ctx.beginPath();
  for(let i=0;i<8;i++){
   if(i+.5>=fraction*8)break;
   if(halfWidth!=null){const xx=x-width+(i+.5)*width/4;ctx.moveTo(xx,y-7);ctx.lineTo(xx,y-2);}
   else{const a=i*Math.PI/4-Math.PI/2;ctx.moveTo(x+Math.cos(a)*Math.max(0,width-5),y+Math.sin(a)*Math.max(0,width-5));ctx.lineTo(x+Math.cos(a)*width,y+Math.sin(a)*width);}
  }
  ctx.stroke();
 }
 ctx.restore();
}
