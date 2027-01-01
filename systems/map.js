import { installCampaign } from "./campaign-layout.js";
import { strategicLedgesFor } from "./room-strategy.js";
export const ROOM_W = 3360;
export const ROOM_H = 1260;

function stairs(x) {
  return [
    [x - 90, 700, 300, 22],
    [x - 60, 580, 280, 22],
    [x - 40, 460, 280, 22],
    [x - 20, 340, 280, 22],
    [x - 10, 220, 280, 22],
    [x, 110, 280, 22]
  ];
}

export const MAP_LAYOUT = [
  [null, "ridge", "space", null, null, null],
  ["lab", "cave", "hub", "beach", "jungle", null],
  [null, null, null, "reef", "volcano", "boss"]
];

export const ROOMS = {
  hub: {
    id: "hub", name: "Claro Ohana", short: "Claro", world: 6,
    doors: { right: "beach", left: "cave", up: "ridge", down: null },
    hint: "La costa te espera al este. Explora la cueva al oeste o sube hacia la cumbre.",
    strategy: "Aprovecha las repisas elevadas para atacar a distancia con J o K. Evita agrupar a cucarachos en el suelo llano.",
    plats: [[0, 810, 1600, 90], [80, 680, 160, 18], [300, 620, 150, 18], ...stairs(760)],
    foes: [[620, 200, "cucaracho"], [980, 200, "cucaracho"], [1180, 200, "phosquito"]],
    orbs: [[400, 500], [900, 200]],
    portals: [{ type: "catapult", x: 330, y: 586, w: 100, h: 34, dest: "beach", label: "Costa" }]
  },
  beach: {
    id: "beach", name: "Costa Hoku", short: "Costa", world: 0,
    doors: { left: "hub", right: "jungle", up: null, down: "reef" },
    pit: true,
    hint: "El descenso central lleva al arrecife. Al este, la jungla se abre en la forma 3.",
    strategy: "El pozo central desciende hacia el arrecife. Utiliza los muelles altos para esquivar pinzas y planear sobre las olas.",
    plats: [
      [0, 810, 600, 90],
      [880, 810, 720, 90],
      [160, 680, 150, 18],
      [360, 560, 140, 18],
      [1000, 660, 160, 18],
      [1220, 540, 150, 18]
    ],
    foes: [[280, 200, "cucaracho"], [980, 200, "planta"], [420, 200, "cangrejo", true], [1180, 200, "cangrejo"], [560, 380, "gaviota"], [1280, 320, "gaviota"]],
    orbs: [[220, 620], [1280, 480]],
    portals: [
      { type: "catapult", x: 185, y: 646, w: 100, h: 34, dest: "hub", label: "Claro" }
    ]
  },
  jungle: {
    id: "jungle", name: "Jungla Alta", short: "Jungla", world: 1,
    doors: { left: "beach", right: null, up: null, down: "volcano" },
    needEvo: 2,
    pit: true,
    hint: "Explora las copas. El descenso central lleva a la caldera a partir de la forma 4.",
    strategy: "Combate en varios niveles: ataca desde las ramas superiores con habilidades aéreas y desciende sólo para rematar.",
    plats: [[0, 810, 680, 90], [920, 810, 680, 90], [180, 680, 150, 18], ...stairs(200)],
    foes: [[360, 440, "libelula"], [820, 480, "mosquito"], [1280, 460, "abeja"], [640, 200, "rana", true]],
    orbs: [[520, 420], [800, 180]],
    portals: [{ type: "blackhole", x: 1170, y: 710, w: 80, h: 80, dest: "volcano", label: "Caldera" }]
  },
  cave: {
    id: "cave", name: "Cueva Azul", short: "Cueva", world: 8,
    doors: { right: "hub", left: "lab", up: null, down: null },
    hint: "El laboratorio está al oeste: necesitas la forma 2. Al este vuelves al Claro.",
    strategy: "Terrazas de cristal escalonadas. Gana altura para evitar telarañas y usa proyectiles hacia abajo desde las estalactitas.",
    plats: [[0, 810, 1600, 90], [180, 660, 160, 18], [480, 520, 150, 18], [880, 620, 180, 18], [1180, 470, 150, 18]],
    foes: [[360, 200, "planta"], [720, 280, "murcielago"], [1100, 240, "murcielago"], [480, 200, "arana", true], [1240, 200, "arana"], [1040, 200, "phosquito"]],
    orbs: [[500, 420], [1200, 400]]
  },
  lab: {
    id: "lab", name: "Alien Lab", short: "Lab", world: 4,
    doors: { right: "cave", left: null, up: null, down: null },
    needEvo: 1,
    hint: "Busca el paraguas si empieza a llover. La salida del este vuelve a la cueva.",
    strategy: "Conductos de plasma y plataformas tecnológicas. Utiliza las vigas superiores como cobertura frente a los rayos láser.",
    plats: [[0, 810, 1600, 90], [180, 660, 180, 18], [480, 520, 180, 18], [860, 380, 180, 18], [1220, 540, 180, 18]],
    foes: [[400, 200, "planta"], [820, 200, "phosquito"], [1240, 200, "cucaracho"], [640, 200, "cucaracho"], [1000, 280, "arana"], [280, 280, "murcielago"]],
    orbs: [[520, 440], [900, 300]]
  },
  ridge: {
    id: "ridge", name: "Cumbre", short: "Cumbre", world: 9,
    doors: { down: "hub", right: "space", left: null, up: null },
    pit: true,
    hint: "Al este puedes alcanzar la órbita. El descenso central te devuelve al Claro.",
    strategy: "Ruta de máxima verticalidad. Los salientes ofrecen nidos de francotirador ideales para habilidades aéreas.",
    plats: [[0, 810, 680, 90], [920, 810, 680, 90], [200, 660, 160, 18], [500, 520, 150, 18], [1040, 620, 160, 18]],
    foes: [[480, 200, "phosquito"], [860, 200, "cucaracho"], [1200, 200, "cucaracho"], [320, 280, "murcielago"], [1040, 240, "murcielago"], [700, 200, "arana"]],
    orbs: [[720, 420], [1100, 280]]
  },
  space: {
    id: "space", name: "Órbita", short: "Órbita", world: 3,
    doors: { left: "ridge", down: "hub", right: null, up: null },
    needEvo: 1,
    pit: true,
    hint: "Un vórtice esconde una ruta al arrecife. El descenso central vuelve al Claro.",
    strategy: "Gravedad baja y plataformas orbitales flotantes. Aprovecha el salto extendido para flanquear enemigos desde arriba.",
    plats: [[0, 810, 680, 90], [920, 810, 680, 90], [220, 640, 150, 18], [560, 480, 150, 18], [1100, 360, 160, 18]],
    foes: [[420, 280, "ufo", true], [980, 220, "ufo"], [640, 200, "phosquito"], [1280, 300, "brasita"]],
    orbs: [[640, 390], [1120, 260]],
    portals: [{ type: "blackhole", x: 1270, y: 270, w: 80, h: 80, dest: "reef", label: "→ Arrecife" }]
  },
  reef: {
    id: "reef", name: "Arrecife Abismo", short: "Arrecife", world: 5,
    doors: { left: null, right: null, up: "beach", down: null },
    hint: "La catapulta te devuelve a la costa. Explora el agua para encontrar cristales y un atajo a la órbita.",
    strategy: "Aguas profundas con plataformas de coral escalonadas. La catapulta este permite una evacuación rápida hacia la costa.",
    plats: [[0, 810, 1600, 90], [200, 660, 190, 18], [560, 520, 190, 18], [920, 640, 190, 18], [1220, 480, 190, 18], [740, 360, 180, 18]],
    foes: [[420, 300, "medusa"], [1040, 260, "medusa"], [280, 400, "pez"], [620, 360, "pez"], [900, 440, "pez"], [1100, 400, "pez"], [560, 340, "anguila", true], [1280, 380, "anguila"]],
    orbs: [[300, 560], [640, 440], [1000, 560], [1300, 400], [820, 280]],
    portals: [
      { type: "blackhole", x: 90, y: 710, w: 80, h: 80, dest: "space", label: "← Órbita" },
      { type: "catapult", x: 1280, y: 446, w: 100, h: 34, dest: "beach", label: "Costa" }
    ]
  },
  volcano: {
    id: "volcano", name: "Caldera", short: "Caldera", world: 2,
    pit: true,
    doors: { left: "jungle", up: "jungle", right: "boss", down: null },
    needEvo: 3,
    hint: "Rito del Dragón: Aliento → Batida → Ascenso. Sigue la brasa encendida, acércate y canaliza sin alejarte. Premio: fuego y cura. ESTE = Nido.",
    strategy: "Terrazas de basalto sobre ríos de lava. La ruta superior es más segura; la ruta baja es directa pero peligrosa.",
    plats: [[0, 810, 1600, 90], ...stairs(760)],
    foes: [[480, 200, "planta"], [720, 200, "escoria", true], [1100, 200, "escoria"], [560, 360, "brasita"], [1280, 300, "brasita"]],
    orbs: [[660, 200], [1100, 540]],
    portals: [{ type: "blackhole", x: 190, y: 710, w: 80, h: 80, dest: "jungle", label: "Jungla" }]
  },
  boss: {
    id: "boss", name: "Nido Final", short: "Nido", world: 7,
    doors: { left: "volcano", right: null, up: null, down: null },
    needEvo: 3,
    hint: "La Reina te espera. Esquiva sus ataques y golpea durante sus descansos.",
    strategy: "El nido de la Reina. Mantén la movilidad constante, utiliza las dos repisas estratégicas para saltar sobre sus barridos.",
    plats: [[0, 810, 1600, 90], [180, 620, 180, 18], [700, 500, 200, 18], [1180, 620, 180, 18]],
    foes: [],
    orbs: [[800, 420]],
    boss: true
  }
};

const SIGNATURES = {
  hub: "kilo",
  beach: "frita",
  jungle: "stitcho",
  cave: "cat",
  lab: "chispin",
  ridge: "cuerno",
  space: "yomi",
  reef: "pizza",
  volcano: "dragon",
  boss: "dino"
};

const SCALE = 1.4;
const LAYOUT = {
  hub: [[0,1134,2240,126],[180,960,220,22],[460,800,220,22],[860,980,200,22],[1080,820,200,22],[1300,660,200,22],[1520,500,200,22],[1740,340,200,22],[1900,180,220,22]],
  beach: [[0,1134,900,126],[1340,1134,900,126],[200,960,200,22],[480,780,200,22],[780,1000,220,22],[1040,930,180,22],[1500,960,200,22],[1760,760,200,22]],
  jungle: [[0,1134,900,126],[1340,1134,900,126],[160,960,180,22],[160,760,180,22],[380,560,180,22],[160,360,180,22],[380,180,180,22],[840,1000,200,22],[1040,920,180,22],[1560,960,200,22]],
  cave: [[0,1134,2240,126],[220,960,200,22],[520,780,200,22],[860,960,220,22],[1200,760,220,22],[1560,560,220,22],[1880,760,200,22]],
  lab: [[0,1134,2240,126],[200,980,220,22],[500,800,220,22],[840,600,220,22],[1200,420,220,22],[1600,640,220,22],[1920,860,200,22]],
  ridge: [[0,1134,900,126],[1340,1134,900,126],[180,960,200,22],[440,760,200,22],[840,1000,200,22],[1040,920,180,22],[1500,900,200,22],[1780,700,200,22]],
  space: [[0,1134,900,126],[1340,1134,900,126],[200,960,200,22],[480,740,200,22],[840,1000,200,22],[1040,920,180,22],[1520,860,220,22],[1800,620,220,22]],
  reef: [[0,1134,2240,126],[200,980,220,22],[500,800,220,22],[860,620,220,22],[1200,800,220,22],[1560,600,220,22],[1880,420,220,22]],
  volcano: [[0,1134,1080,126],[1240,1134,1000,126],[200,960,200,22],[1500,980,200,22],[1720,800,200,22],[1940,620,200,22],[1720,440,200,22],[1940,260,200,22]],
  boss: [[0,1134,2240,126],[280,900,240,22],[980,720,280,22],[1680,900,240,22]]
};
for (const room of Object.values(ROOMS)) {
  room.signatureCharacter = SIGNATURES[room.id] || "kilo";
  room.plats = LAYOUT[room.id] || room.plats;
  room.plats = room.plats.concat(strategicLedgesFor(room.id,room.plats,ROOM_W));
  const cast = {
    hub: ["cucaracho", "cucaracho", "phosquito"],
    beach: ["cangrejo", "cangrejo", "gaviota", "gaviota"],
    jungle: ["libelula", "mosquito", "abeja", "rana"],
    cave: ["murcielago", "arana", "arana", "murcielago"],
    lab: ["phosquito", "ufo", "cucaracho"],
    ridge: ["gaviota", "murcielago", "murcielago"],
    space: ["ufo", "ufo", "phosquito"],
    reef: ["medusa", "pez", "anguila", "pez"],
    volcano: ["escoria", "escoria", "brasita", "brasita"]
  }[room.id];
  room.foes = (room.foes || []).map((f, i) => [Math.round(f[0] * SCALE), Math.round(f[1] * SCALE), cast ? cast[i % cast.length] : f[2], f[3]].filter((v) => v !== undefined));
  room.orbs = (room.orbs || []).map(([x, y]) => [Math.round(x * SCALE), Math.round(y * SCALE)]);
  for (const portal of room.portals || []) {
    const floors = room.plats.filter((pl) => pl[3] > 40).sort((a, b) => a[0] - b[0]);
    const floor = portal.type === "catapult" ? floors[0] : floors[floors.length - 1];
    if (!floor) continue;
    portal.w = portal.type === "blackhole" ? 96 : 120;
    portal.h = portal.type === "blackhole" ? 96 : 36;
    portal.x = portal.type === "catapult" ? floor[0] + 160 : floor[0] + Math.max(80, floor[2] - 280);
    portal.y = floor[1] - portal.h;
  }
}

// Widen routes without increasing vertical jumps. Pit mouths, portals and
// rewards use the same transform so their interactions stay aligned.
for(const room of Object.values(ROOMS)){
 room.plats=room.plats.map(([x,y,w,h])=>[x*1.5,y,w*1.5,h]);
 room.foes=room.foes.map(([x,y,...rest])=>[x*1.5,y,...rest]);
 room.orbs=room.orbs.map(([x,y])=>[x*1.5,y]);
 for(const portal of room.portals||[])portal.x*=1.5;
 if(!room.boss){
  const ledges=room.plats.filter(p=>p[3]<40&&p[1]>300&&p[1]<1000).sort((a,b)=>a[0]-b[0]);
  for(const i of [1,Math.floor(ledges.length/2),ledges.length-1]){
   const ledge=ledges[i];if(!ledge)continue;
   const x=ledge[0]+ledge[2]/2,y=ledge[1]-45;
   if(!room.orbs.some(o=>Math.hypot(o[0]-x,o[1]-y)<80))room.orbs.push([x,y]);
  }
  const perch=ledges.at(-2),kind=room.foes.at(-1)?.[2];
  if(perch&&kind)room.foes.push([perch[0]+perch[2]/2,perch[1]-80,kind,true]);
 }
}

installCampaign(ROOMS);

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawSigns(ctx, room, cam, t, evo, viewW = 1600) {
  if (!room || !cam) return;
  const pulse = 0.5 + Math.sin(t / 8) * 0.18;
  const stage = evo || 0;

  function sign(wx, wy, arrow, destId, anchor) {
    if (wx - cam.x < -340 || wx - cam.x > viewW + 340) return;
    const dest = ROOMS[destId];
    const lock = dest && dest.needEvo != null && stage < dest.needEvo;
    const label = dest ? (lock ? ("Forma " + (dest.needEvo + 1)) : (dest.short || dest.name || destId)) : destId;
    const text = arrow + "  " + label;
    ctx.save();
    ctx.font = "800 14px Outfit, system-ui, sans-serif";
    const w = Math.max(92, ctx.measureText(text).width + 28);
    const h = 32;
    let x = wx - cam.x;
    if (anchor === "right") x -= w;
    else if (anchor === "center") x -= w / 2;
    const y = wy - cam.y;
    const c = lock ? "255,150,170" : "126,231,255";
    ctx.shadowColor = "rgba(" + c + "," + (0.55 * pulse) + ")";
    ctx.shadowBlur = 18;
    ctx.fillStyle = "rgba(8,16,22,.85)";
    rrect(ctx, x, y, w, h, 11); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "rgba(" + c + "," + (0.55 + pulse * 0.4) + ")";
    ctx.lineWidth = 1.5;
    rrect(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, 10); ctx.stroke();
    ctx.fillStyle = lock ? "#ffc2cd" : "#eafcff";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, x + w / 2, y + h / 2 + 1);
    ctx.restore();
  }
  function wall(x, y, w, h) {
    if (x + w - cam.x < -40 || x - cam.x > viewW + 40) return;
    ctx.fillStyle = "rgba(12,14,20,.88)";
    ctx.fillRect(x - cam.x, y - cam.y, w, h);
    ctx.fillStyle = "rgba(90,100,120,.4)";
    for (let i = 0; i < w; i += 20) ctx.fillRect(x - cam.x + i, y - cam.y, 8, h);
  }
  // Pit indicator (single): dark elliptical hole + swirl + label at bottom-centre gap.
  function pit(label, deadly, hazard) {
    if (hazard.x + hazard.w - cam.x < -140 || hazard.x - cam.x > viewW + 140) return;
    const x = hazard.x+hazard.w/2-cam.x, y = hazard.y-cam.y;
    const c = deadly ? "255,120,140" : "126,231,255";
    const rim = deadly ? "40,8,14" : "6,28,40";
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.beginPath();
    ctx.ellipse(x, y + 36, 78, 28, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(" + rim + ",.92)";
    ctx.fill();
    ctx.strokeStyle = "rgba(" + c + "," + (0.35 + pulse * 0.35) + ")";
    ctx.lineWidth = 3;
    ctx.stroke();

    const hole = ctx.createRadialGradient(x, y + 36, 2, x, y + 36, 52);
    if (deadly) {
      hole.addColorStop(0, "rgba(0,0,0,.98)");
      hole.addColorStop(0.45, "rgba(0,0,0,.85)");
      hole.addColorStop(1, "rgba(0,0,0,0)");
    } else {
      hole.addColorStop(0, "rgba(0,40,60,.95)");
      hole.addColorStop(0.35, "rgba(4,80,110,.78)");
      hole.addColorStop(0.7, "rgba(20,140,170,.35)");
      hole.addColorStop(1, "rgba(40,180,200,0)");
    }
    ctx.fillStyle = hole;
    ctx.beginPath();
    ctx.ellipse(x, y + 36, 58, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!deadly) {
      ctx.strokeStyle = "rgba(126,231,255," + (0.4 + pulse * 0.4) + ")";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.ellipse(x, y + 36, 82, 30, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(" + c + "," + (0.25 + pulse * 0.35) + ")";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      const ang = t / 14 + i * (Math.PI / 2);
      const rx = 18 + i * 8;
      const ry = 6 + i * 3;
      ctx.beginPath();
      ctx.ellipse(x, y + 36, rx, ry, ang * 0.15, ang, ang + 1.4);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(" + c + "," + (0.55 + pulse * 0.45) + ")";
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 2; i++) {
      const yy = y + 18 + i * 10 + Math.sin(t / 6 + i) * 2;
      ctx.beginPath();
      ctx.moveTo(x - 14, yy);
      ctx.lineTo(x, yy + 8);
      ctx.lineTo(x + 14, yy);
      ctx.stroke();
    }
    ctx.lineCap = "butt";

    const bankX=hazard.x-cam.x-34,bankY=hazard.y-cam.y+20;
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    
    // Sleek cyber-fantasy neon lamppost
    ctx.fillStyle='#0a1019';ctx.fillRect(bankX-3,bankY-85,6,89);
    // Neon vertical runner strip
    ctx.fillStyle='#00f0ff';ctx.fillRect(bankX-1,bankY-85,2,89);
    
    // Top neon lantern beacon
    const beaconPulse = 0.7 + 0.3 * Math.sin(t / 5);
    ctx.save();
    ctx.shadowColor = deadly ? '#ff2b56' : '#00f0ff';
    ctx.shadowBlur = 14 * beaconPulse;
    ctx.fillStyle = deadly ? '#ff2b56' : '#00f0ff';
    ctx.beginPath();
    ctx.ellipse(bankX, bankY-90, 8, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bankX, bankY-90, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Luminous neon danger card
    ctx.save();
    const neonColor = deadly ? '#ff2a55' : '#00e5ff';
    ctx.shadowColor = neonColor;
    ctx.shadowBlur = 12 * beaconPulse;
    ctx.fillStyle = 'rgba(7, 12, 20, 0.92)';
    ctx.strokeStyle = neonColor;
    ctx.lineWidth = 1.8;
    rrect(ctx,bankX-34,bankY-78,68,26,6);ctx.fill();ctx.stroke();
    
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 11px Outfit,system-ui,sans-serif';
    ctx.fillText('DANGER',bankX,bankY-62);
    ctx.restore();

    ctx.restore();
  }

  if (room.doors.right) sign((room.width || ROOM_W) - 56, 500, "→", room.doors.right, "right"); else wall((room.width || ROOM_W) - 16, 80, 20, 700);
  if (room.doors.left) sign(40, 356, "←", room.doors.left, "left"); else wall(-4, 80, 20, 700);
  if (room.doors.up) sign(room.upExit.x+room.upExit.w/2, 22, "↑", room.doors.up, "center");

  for(const h of room.hazards||[])pit(h.label,h.type==="death",h);
}
