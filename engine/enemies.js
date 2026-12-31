import {drawNacarFauna} from './foes/nacar-fauna.js';
import {drawSanctuaryFauna} from './foes/michi-sanctuary-fauna.js';
import {drawCreatureFinish} from './foes/creature-finish.js';
import { drawBossQueen } from "./boss-art.js";
import { drawQueenV94Warning } from "../systems/boss-v94-readability.js";
import { drawFoeRig } from "./foe-rig.js";
import { drawKiloFoe } from "./foes/kilo-foes.js";
import { drawStitchoFoe } from "./foes/stitcho-foes.js";
import { drawMichiFoe } from "./foes/michi-foes.js";
import { drawChispinFoe } from "./foes/chispin-foes.js";
import { drawDinoFoe, isDinoFoe } from "./foes/dino-foes.js";

const KIND_TINT = {
  pez: "#3aa8d8",
  libelula: "#4aba7a",
  mosquito: "#ff6a4a",
  phosquito: "#6ad0a8",
  avispa: "#f0c020",
  abeja: "#ffcc33",
  cucaracho: "#c45a18",
  medusa: "#ff8ad0",
  planta: "#7dca5a",
  anguila: "#40e0d0",
  rana: "#4caf50",
  cangrejo: "#e07040",
  gaviota: "#c8d4e0",
  murcielago: "#7a50a0",
  arana: "#8a5040",
  brasita: "#ff6a20",
  escoria: "#ff4020",
  ufo: "#7ee7ff",
  boss: "#f55",
};

export function drawEnemy(ctx, e, cam, t, {reduceMotion=false}={}) {
  if (e.boss && e.fell) return;
  const simulationT=t;
  if(e.hp>0&&Number.isFinite(e._chispaMarkUntil)&&e._chispaMarkUntil>simulationT){
    ctx.save();ctx.translate(e.x+e.w/2-cam.x,e.y-cam.y-29);
    ctx.fillStyle='#102e35';ctx.beginPath();ctx.arc(0,0,9,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#d6f5ff';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(3,-7);ctx.lineTo(-4,1);ctx.lineTo(3,-1);ctx.lineTo(-2,7);ctx.stroke();ctx.restore();
  }
  if (reduceMotion) t=0;

  const x = e.x - cam.x;
  const y = e.y - cam.y;
  ctx.save();
  ctx.translate(x + e.w / 2, y + e.h / 2);
  const hitMax = Math.max(1, e._hitMax || 10);
  const hitK = Math.max(0, Math.min(1, (e._hitT || 0) / hitMax));
  if (hitK > 0.001 && !reduceMotion) {
    const dir = e._hitDir || (e.vx >= 0 ? 1 : -1);
    const recoil = hitK * (e.boss ? 1.6 : 3.6);
    ctx.translate(-dir * recoil, 0);
    ctx.rotate(-dir * hitK * (e._hitCrit ? 0.055 : 0.032));
    ctx.scale(
      1 + hitK * (e._hitCrit ? 0.065 : 0.04),
      1 - hitK * (e._hitCrit ? 0.055 : 0.032)
    );
  }
  // Hit feedback: flash blanco fuerte, luego rojo
  if ((e._impactFrame || 0) > 0 && !reduceMotion) ctx.filter = "brightness(2.1) saturate(0.2)";
  else if (e.flash > 12) ctx.filter = reduceMotion ? "brightness(1.1)" : "brightness(1.4)";
  else if (e.invuln > 0 && !e.boss && (e.invuln % 8) < 4) ctx.filter = "brightness(1.45)";
  if (e.alertPing > 0 && !e.boss) {
    ctx.fillStyle = "#ffe66a";
    ctx.font = "800 16px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("!", 0, -e.h / 2 - 25);
  }
  const bob = e.boss || reduceMotion ? 0 : Math.sin(t / 7 + e.x * 0.02) * 1.4;
  ctx.translate(0, bob);
  ctx.fillStyle = "rgba(0,0,0,.34)";
  ctx.beginPath(); ctx.ellipse(0, e.h / 2 + 4 - bob, e.w * 0.48, 5, 0, 0, Math.PI * 2); ctx.fill();

  if (!e.boss && !e.telegraph && (e.elite || e.alertPing>0)) drawEncounterRead(ctx, e, t);
  if (e.telegraph) drawTelegraph(ctx, e, t);
  if (e.elite && !e.telegraph) drawEliteAura(ctx, e, t);

  if (e.kind === "boss") drawBoss(ctx, e, t);
  else if (e.roomPersona?.special&&e.kind==='cangrejo') drawGroveDrummer(ctx,e,t,reduceMotion);
  else if (drawNacarFauna(ctx,e,t,reduceMotion)) { /* ocean fauna */ }
  else if (drawSanctuaryFauna(ctx,e,t,reduceMotion)) { /* authored Michi fauna */ }
  else if (drawKiloFoe(ctx, e, t)) { /* V372 Kilo */ }
  else if (drawStitchoFoe(ctx, e, t)) { /* V372 Stitcho */ }
  else if (drawMichiFoe(ctx, e, t)) { /* V372 Michi */ }
  else if (drawChispinFoe(ctx, e, t)) { /* V372 Chispín */ }
  else if (isDinoFoe(e)) drawDinoFoe(ctx, e, t);
  else if (drawFoeRig(ctx, e, t)) { /* crawler / flyer / brute */ }
  else if (e.kind === "phosquito") drawPhosquito(ctx, e, t);
  else if (e.kind === "mosquito") drawMosquito(ctx, e, t);
  else if (e.kind === "planta") drawPlanta(ctx, e, t);
  else if (e.kind === "medusa") drawMedusa(ctx, e, t);
  else if (e.kind === "pez") drawFish(ctx, e, t);
  else if (e.kind === "libelula") drawLibelula(ctx, e, t);
  else if (e.kind === "abeja" || e.kind === "avispa") drawAbeja(ctx, e, t);
  else if (e.kind === "anguila") drawAnguila(ctx, e, t);
  else if (e.kind === "rana") drawRana(ctx, e, t);
  else if (e.kind === "cangrejo") drawCangrejo(ctx, e, t);
  else if (e.kind === "gaviota") drawGaviota(ctx, e, t);
  else if (e.kind === "murcielago") drawMurcielago(ctx, e, t);
  else if (e.kind === "arana") drawArana(ctx, e, t);
  else drawCucaracho(ctx, e, t);

  if (!e.boss) {
    drawCreatureFinish(ctx,e);
    drawDamageWear(ctx, e, t);
  }
  ctx.filter = "none";
  // Overlay de golpe: blanco → rojo corto
  if (e.flash > 0 && !e.boss) {
    ctx.globalAlpha = Math.min(0.85, e.flash / 12);
    ctx.strokeStyle = e.flash > 9 ? "#ffffff" : "#ff4040";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.w * 0.46, e.h * 0.58, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if ((e._impactFrame || 0) > 0 && !e.boss) {
    ctx.save();
    ctx.globalAlpha = reduceMotion ? 0.25 : 0.55;
    ctx.fillStyle = "#fff8e0";
    ctx.beginPath();
    ctx.ellipse(0, 0, e.w * 0.42, e.h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (hitK > 0.001 && !e.boss) {
    const dir = e._hitDir || (e.vx >= 0 ? 1 : -1);
    const c = e._hitColor || (e._hitCrit ? "#ffe66a" : "#ffffff");
    const n = e._hitCrit ? 9 : 6;
    ctx.save();
    ctx.globalAlpha = hitK * 0.72;
    ctx.strokeStyle = c;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.2, e.w * 0.05);
    const ox = dir * e.w * 0.38;
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + t * 0.08;
      const inner = e.w * 0.18;
      const outer = inner + e.w * (0.18 + hitK * 0.28);
      ctx.beginPath();
      ctx.moveTo(ox + Math.cos(a) * inner, Math.sin(a) * inner);
      ctx.lineTo(ox + Math.cos(a) * outer, Math.sin(a) * outer);
      ctx.stroke();
    }
    ctx.globalAlpha = hitK * 0.35;
    ctx.beginPath();
    ctx.arc(ox, 0, e.w * (0.18 + hitK * 0.26), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  // Status stays anchored to the physical actor while its artwork recoils.
  if(!e.miniBoss&&enemyStatus(e).visible){
    ctx.save();ctx.translate(x+e.w/2,y+e.h/2);drawHpBar(ctx,e);ctx.restore();
  }
}


const ROLE_COLOR = Object.freeze({
  DIVER: "#ff9a66",
  SKIRMISHER: "#7ee7ff",
  ARTILLERY: "#d6a6ff",
  BRUISER: "#ffd36a",
  AMBUSHER: "#ff8ac8",
  SWARM: "#91f0b4",
});

function drawEcologyRead(ctx, e, t, y, r) {
  const formation = String(e.aiFormation || "");
  if (!formation) return;
  const color = e.aiEcoColor || "#cfe8ff";
  const pulse = 0.35 + (Number(e.aiEcoPulse) || 0) * 0.35 + Math.sin(t * 0.06 + (e.spawnIndex || 0)) * 0.08;
  const slot = Math.max(0, Number(e.aiFormationSlot) || 0);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.2;
  ctx.globalAlpha = Math.max(0.16, Math.min(0.55, pulse));

  if (formation === "TIDE") {
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(0, y + i * 4, r + 5 + i * 4, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
  } else if (formation === "CANOPY") {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(side * (r + 5), y - 2, 4, 2.2, side * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (formation === "ECHO") {
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      ctx.arc(0, y, r + 5 + i * 5, Math.PI * 1.18, Math.PI * 1.82);
      ctx.stroke();
    }
  } else if (formation === "CIRCUIT") {
    for (const side of [-1, 1]) {
      const x = side * (r + 7);
      ctx.strokeRect(x - 2, y - 2, 4, 4);
      ctx.beginPath();
      ctx.moveTo(side * r * 0.55, y);
      ctx.lineTo(x - side * 2, y);
      ctx.stroke();
    }
  } else if (formation === "GALE") {
    for (let i = -1; i <= 1; i++) {
      const x = -r + (i + 1) * r;
      ctx.beginPath();
      ctx.moveTo(x - 5, y + 5);
      ctx.lineTo(x + 4, y - 5);
      ctx.stroke();
    }
  } else if (formation === "ORBIT") {
    const a = t * 0.04 + slot * 1.2;
    ctx.beginPath();
    ctx.ellipse(0, y, r + 7, 6.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (r + 7), y + Math.sin(a) * 6.5, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (formation === "SCHOOL") {
    for (let i = -1; i <= 1; i++) {
      const x = i * 7;
      ctx.beginPath();
      ctx.moveTo(x - 3, y);
      ctx.lineTo(x + 3, y - 2.5);
      ctx.lineTo(x + 3, y + 2.5);
      ctx.closePath();
      ctx.fill();
    }
  } else if (formation === "FURNACE") {
    for (const side of [-1, 1]) {
      const x = side * (r + 5);
      ctx.beginPath();
      ctx.moveTo(x, y + 4);
      ctx.quadraticCurveTo(x - side * 4, y - 2, x, y - 7);
      ctx.quadraticCurveTo(x + side * 5, y - 1, x, y + 4);
      ctx.fill();
    }
  } else {
    ctx.beginPath();
    ctx.arc(0, y, r + 5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawSpeciesEvolution(ctx, e, t) {
  const glyph = String(e.aiSpeciesGlyph || "");
  const mode = String(e.aiSpeciesMode || "");
  if (!glyph || !mode) return;

  const color = e.aiSpeciesColor || "#d8e8ff";
  const relation = String(e.aiSpeciesRelation || "NONE");
  const y = -e.h / 2 - 10;
  const s = Math.max(4, Math.min(7, e.w * 0.14));
  const pulse = 0.82 + Math.sin(t * 0.09 + (e.spawnIndex || 0)) * 0.12;

  ctx.save();
  ctx.globalAlpha = 0.42 + pulse * 0.18;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 1.35;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (mode === "HUNTER") {
    ctx.beginPath();
    ctx.moveTo(-s - 2, y + 3);
    ctx.lineTo(0, y - s);
    ctx.lineTo(s + 2, y + 3);
    ctx.stroke();
  } else if (mode === "SENTINEL") {
    ctx.strokeRect(-s - 1, y - s, s * 2 + 2, s * 2);
  } else {
    ctx.beginPath();
    ctx.arc(0, y, s + 1.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.globalAlpha *= 0.9;
  if (glyph === "split") {
    ctx.beginPath(); ctx.arc(-2.5, y, 1.8, 0, Math.PI * 2); ctx.arc(2.5, y, 1.8, 0, Math.PI * 2); ctx.fill();
  } else if (glyph === "fang") {
    ctx.beginPath(); ctx.moveTo(-3, y - 2); ctx.lineTo(0, y + 3); ctx.lineTo(3, y - 2); ctx.stroke();
  } else if (glyph === "wing") {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.quadraticCurveTo(-5, y - 5, -7, y + 1); ctx.moveTo(0, y); ctx.quadraticCurveTo(5, y - 5, 7, y + 1); ctx.stroke();
  } else if (glyph === "sting") {
    ctx.beginPath(); ctx.moveTo(0, y - 4); ctx.lineTo(4, y); ctx.lineTo(0, y + 3); ctx.lineTo(-4, y); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, y + 3); ctx.lineTo(0, y + 6); ctx.stroke();
  } else if (glyph === "dart") {
    ctx.beginPath(); ctx.moveTo(-5, y + 2); ctx.lineTo(4, y - 2); ctx.lineTo(1, y + 2); ctx.moveTo(4, y - 2); ctx.lineTo(0, y - 5); ctx.stroke();
  } else if (glyph === "sonar") {
    for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.arc(0, y, i * 3, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  } else if (glyph === "school") {
    for (let i = -1; i <= 1; i++) { const x = i * 3.5; ctx.beginPath(); ctx.moveTo(x - 2, y); ctx.lineTo(x + 2, y - 2); ctx.lineTo(x + 2, y + 2); ctx.closePath(); ctx.fill(); }
  } else if (glyph === "ember") {
    ctx.beginPath(); ctx.moveTo(0, y + 4); ctx.quadraticCurveTo(-4, y, 0, y - 5); ctx.quadraticCurveTo(5, y, 0, y + 4); ctx.fill();
  } else if (glyph === "shell") {
    ctx.beginPath(); ctx.arc(0, y + 2, 5, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-4, y + 2); ctx.lineTo(4, y + 2); ctx.moveTo(0, y - 3); ctx.lineTo(0, y + 2); ctx.stroke();
  } else if (glyph === "claw") {
    ctx.beginPath(); ctx.arc(-2, y, 4, -1.4, 0.7); ctx.moveTo(2, y); ctx.arc(2, y, 4, 2.4, 4.6); ctx.stroke();
  } else if (glyph === "leap") {
    ctx.beginPath(); ctx.arc(0, y + 4, 5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, y - 3); ctx.lineTo(0, y + 1); ctx.stroke();
  } else if (glyph === "forge") {
    ctx.save(); ctx.translate(0, y); ctx.rotate(Math.PI / 4); ctx.strokeRect(-3, -3, 6, 6); ctx.restore();
  } else if (glyph === "root") {
    ctx.beginPath(); ctx.moveTo(0, y - 5); ctx.lineTo(0, y + 2); ctx.lineTo(-4, y + 5); ctx.moveTo(0, y + 2); ctx.lineTo(4, y + 5); ctx.stroke();
  } else if (glyph === "pulse") {
    ctx.beginPath(); ctx.arc(0, y - 1, 3.5, 0, Math.PI * 2); ctx.stroke();
    for (const x of [-3,0,3]) { ctx.beginPath(); ctx.moveTo(x, y + 2); ctx.quadraticCurveTo(x + 1.5, y + 5, x, y + 7); ctx.stroke(); }
  } else if (glyph === "arc") {
    ctx.beginPath(); ctx.moveTo(-5, y - 2); ctx.lineTo(-1, y + 1); ctx.lineTo(1, y - 3); ctx.lineTo(5, y + 2); ctx.stroke();
  } else if (glyph === "relay") {
    for (const a of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) { ctx.beginPath(); ctx.arc(Math.cos(a) * 4, y + Math.sin(a) * 4, 1.4, 0, Math.PI * 2); ctx.fill(); }
  } else if (glyph === "web") {
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(Math.cos(a) * 5, y + Math.sin(a) * 5); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(0, y, 3, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.arc(0, y, 2, 0, Math.PI * 2); ctx.fill();
  }

  if (relation !== "NONE") {
    const relationColor = {
      PACK:"#91f0b4", FLUSH:"#ff9a66", SCREEN:"#ffd36a",
      TRAP:"#ff8ac8", RELAY:"#7ee7ff", PINCER:"#ff6a5f"
    }[relation] || color;
    ctx.globalAlpha = 0.48;
    ctx.strokeStyle = relationColor;
    ctx.fillStyle = relationColor;
    ctx.beginPath();
    ctx.moveTo(-s - 5, y + 7);
    ctx.lineTo(s + 5, y + 7);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(-s - 5, y + 7, 1.5, 0, Math.PI * 2); ctx.arc(s + 5, y + 7, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawEncounterRead(ctx, e, t) {
  if (!(Number(e.aggro) > 0) || e.dying > 0) return;
  const role = e.aiRole || "";
  const intent = e.aiIntent || "";
  const color = ROLE_COLOR[role] || "#cfe8ff";
  const threat = Math.max(0, Math.min(1, Number(e.aiThreat) || 0));
  const permit = e.aiAttackPermit !== false;
  const y = e.h / 2 + 7;
  const r = Math.max(11, e.w * 0.46);

  ctx.save();
  ctx.globalAlpha = 0.16 + threat * 0.2;
  ctx.strokeStyle = color;
  ctx.lineWidth = permit ? 2 : 1.2;
  ctx.beginPath();
  ctx.ellipse(0, y, r, 4.5, 0, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();

  if (e.enraged) {
    const hot = 0.45 + Math.sin(t * 0.22) * 0.18;
    ctx.globalAlpha = hot;
    ctx.strokeStyle = "#ff5a2a";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, y - 2, r * 1.12, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (permit && !e.telegraph) {
    const pulse = 0.5 + Math.sin(t * 0.14 + (e.spawnIndex || 0)) * 0.5;
    ctx.globalAlpha = 0.3 + pulse * 0.28;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-4, y + 3);
    ctx.lineTo(0, y + 8 + pulse * 2);
    ctx.lineTo(4, y + 3);
    ctx.closePath();
    ctx.fill();
  }

  if (intent === "FLANK") {
    ctx.globalAlpha = 0.42;
    for (const side of [-1, 1]) {
      const a = t * 0.05 * side + side * 0.8;
      const px = Math.cos(a) * (r + 6);
      const py = Math.sin(a) * 5 + y;
      ctx.beginPath();
      ctx.arc(px, py, 2.2, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  } else if (intent === "RETREAT") {
    const dir = Math.sign(Number(e._dx) || Number(e.vx) || 1);
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "#b9e8ff";
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 2; i++) {
      const x = -dir * (r + 5 + i * 6);
      ctx.beginPath();
      ctx.moveTo(x + dir * 4, y - 3);
      ctx.lineTo(x, y);
      ctx.lineTo(x + dir * 4, y + 3);
      ctx.stroke();
    }
  } else if (intent === "HOLD") {
    ctx.globalAlpha = 0.3;
    ctx.strokeStyle = color;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(-r * 0.7, y + 2);
    ctx.lineTo(r * 0.7, y + 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  drawEcologyRead(ctx, e, t, y, r);
  drawSpeciesEvolution(ctx, e, t);
  ctx.restore();
}

function drawDamageWear(ctx, e, t) {
  const max = Math.max(1, Number(e.max) || 1);
  const hp = Math.max(0, Number(e.hp) || 0);
  const ratio = hp / max;
  if (ratio > 0.42 || e.baby) return;

  const severity = 1 - ratio / 0.42;
  const pulse = 0.7 + Math.sin(t * 0.13 + (e.spawnIndex || 0)) * 0.12;
  ctx.save();
  ctx.globalAlpha = (0.18 + severity * 0.3) * pulse;
  ctx.strokeStyle = ratio < 0.2 ? "#ff7a66" : "#fff0c0";
  ctx.lineWidth = 1.2 + severity * 0.8;
  ctx.lineCap = "round";

  const w = Math.max(8, e.w * 0.32);
  const h = Math.max(7, e.h * 0.26);
  ctx.beginPath();
  ctx.moveTo(-w, -h * 0.6);
  ctx.lineTo(-w * 0.25, -h * 0.05);
  ctx.lineTo(-w * 0.55, h * 0.5);
  ctx.moveTo(w * 0.2, -h);
  ctx.lineTo(w * 0.45, -h * 0.2);
  ctx.lineTo(w * 0.1, h * 0.55);
  ctx.stroke();
  ctx.restore();
}

function telegraphColor(e) {
  if (e.kind === "boss") return ["rgba(255,40,40,.95)", "rgba(255,180,40,.55)"];
  if (e.kind === "abeja" || e.kind === "avispa") return ["rgba(255,220,60,.9)", "rgba(40,40,40,.45)"];
  if (e.kind === "mosquito" || e.kind === "phosquito") return ["rgba(255,70,50,.85)", "rgba(255,40,80,.4)"];
  if (e.kind === "libelula") return ["rgba(80,255,180,.8)", "rgba(40,200,255,.4)"];
  if (e.kind === "medusa" || e.kind === "anguila") return ["rgba(255,120,220,.85)", "rgba(80,230,220,.4)"];
  if (e.kind === "cucaracho") return ["rgba(255,90,40,.8)", "rgba(200,40,20,.4)"];
  if (e.kind === "gaviota") return ["rgba(200,220,255,.85)", "rgba(120,160,200,.4)"];
  if (e.kind === "murcielago") return ["rgba(160,80,220,.85)", "rgba(80,40,120,.4)"];
  if (e.kind === "arana") return ["rgba(180,100,80,.85)", "rgba(80,40,30,.4)"];
  if (e.kind === "brasita" || e.kind === "escoria") return ["rgba(255,120,40,.9)", "rgba(255,60,20,.45)"];
  if (e.kind === "ufo") return ["rgba(126,231,255,.9)", "rgba(80,180,255,.4)"];
  if (e.kind === "rana") return ["rgba(120,255,100,.95)", "rgba(80,200,60,.45)"];
  if (e.kind === "cangrejo") return ["rgba(255,160,60,.95)", "rgba(255,80,40,.45)"];
  return ["rgba(255,80,40,.75)", "rgba(255,160,80,.35)"];
}

export function telegraphDirection(e = {}) {
  const dx = Number(e.aimDx);
  if (Number.isFinite(dx) && Math.abs(dx) > 0.01) return dx < 0 ? -1 : 1;

  const vx = Number(e.vx);
  if (Number.isFinite(vx) && Math.abs(vx) > 0.05) return vx < 0 ? -1 : 1;

  const face = Number(e.facing ?? e.dir);
  return Number.isFinite(face) && face < 0 ? -1 : 1;
}

function drawTelegraph(ctx, e, t) {
  const [c1, c2] = telegraphColor(e);
  const pulse = 1 + Math.sin(t * 0.55) * 0.18;
  const r = e.w * 0.95 * pulse;
  const direction = telegraphDirection(e);
  // Dirección gráfica independiente del color: dos chevrons señalan hacia el peligro.
  ctx.save();
  ctx.strokeStyle = c1;
  ctx.lineWidth = 2.6;
  ctx.lineCap = "round";
  const ax = direction * (r * 1.45);
  for (let i = 0; i < 2; i++) {
    const y = (i - 0.5) * 11;
    ctx.beginPath();
    ctx.moveTo(ax - direction * 13, y);
    ctx.lineTo(ax, y);
    ctx.lineTo(ax - direction * 6, y - 5);
    ctx.moveTo(ax, y);
    ctx.lineTo(ax - direction * 6, y + 5);
    ctx.stroke();
  }
  ctx.restore();
  // Flash de relleno (muy legible)
  ctx.fillStyle = c2.replace(/,[\d.]+\)$/, ",.22)");
  ctx.beginPath(); ctx.arc(0, 0, r * 1.05, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = c1; ctx.lineWidth = 4.2;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = c2; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.4 + Math.sin(t * 0.7) * 4, 0, Math.PI * 2); ctx.stroke();

  // V38: la forma del telegraph también comunica el rol, no solo el color.
  const role = e.aiRole || "";
  if (role === "BRUISER") {
    ctx.strokeStyle = "rgba(255,220,120,.78)";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(direction * r * 0.9, e.h * 0.55, r * 1.05, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (role === "ARTILLERY") {
    const dx = Number(e.aimDx);
    const dy = Number(e.aimDy);
    if (Number.isFinite(dx) && Number.isFinite(dy)) {
      const len = Math.hypot(dx, dy) || 1;
      ctx.strokeStyle = "rgba(220,190,255,.82)";
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo((dx / len) * Math.min(90, len), (dy / len) * Math.min(90, len));
      ctx.stroke();
      ctx.setLineDash([]);
    }
  } else if (role === "DIVER") {
    ctx.strokeStyle = "rgba(255,170,110,.82)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-9, -r * 0.8);
    ctx.lineTo(0, r * 1.2);
    ctx.lineTo(9, -r * 0.8);
    ctx.stroke();
  } else if (role === "AMBUSHER") {
    ctx.strokeStyle = "rgba(255,135,205,.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-direction * r * 0.35, 0, r * 0.9, Math.PI * 0.2, Math.PI * 1.8);
    ctx.stroke();
  } else if (role === "SKIRMISHER") {
    ctx.strokeStyle = "rgba(126,231,255,.72)";
    ctx.lineWidth = 1.8;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(side * r * 0.65, -8);
      ctx.lineTo(side * r * 1.25, 0);
      ctx.lineTo(side * r * 0.65, 8);
      ctx.stroke();
    }
  }

  // Marcadores extra para foes nuevos (salto / zap / pinza / rayo)
  const k = e.kind;
  if (k === "rana") {
    // Anillo en el suelo + foreshadow del salto
    const gy = e.h * 0.55;
    ctx.strokeStyle = "rgba(120,255,100,.85)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(0, gy, 18 + Math.sin(t * 0.6) * 4, 5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(180,255,120,.35)";
    ctx.beginPath(); ctx.ellipse(0, gy, 12, 3.5, 0, 0, Math.PI * 2); ctx.fill();
    // Chevrons hacia arriba (salto)
    ctx.strokeStyle = "rgba(255,255,120,.9)"; ctx.lineWidth = 2.2;
    for (let i = 0; i < 2; i++) {
      const yy = -e.h * 0.35 - i * 8 - (t % 10);
      ctx.beginPath();
      ctx.moveTo(-7, yy + 5); ctx.lineTo(0, yy); ctx.lineTo(7, yy + 5);
      ctx.stroke();
    }
  } else if (k === "anguila") {
    // Arco eléctrico + línea de aim al player (si hay aimX/aimY)
    ctx.strokeStyle = "rgba(255,120,220,.9)"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(0, 0, r * 0.7 + Math.sin(t * 0.8) * 3, 0, Math.PI * 2); ctx.stroke();
    if (e.aimDx != null && e.aimDy != null) {
      const len = Math.hypot(e.aimDx, e.aimDy) || 1;
      const nx = (e.aimDx / len) * 36, ny = (e.aimDy / len) * 36;
      ctx.strokeStyle = "rgba(126,231,255,.85)"; ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(nx, ny); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(255,100,200,.7)";
      ctx.beginPath(); ctx.arc(nx, ny, 4 + Math.sin(t * 0.7), 0, Math.PI * 2); ctx.fill();
    }
  } else if (k === "cangrejo") {
    // Pinzas: arcos laterales + marcador de suelo
    const sway = Math.sin(t * 0.7) * 3;
    ctx.strokeStyle = "rgba(255,140,60,.95)"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(-16, -4 + sway, 10, -0.6, 0.8); ctx.stroke();
    ctx.beginPath(); ctx.arc(16, -4 - sway, 10, Math.PI - 0.8, Math.PI + 0.6); ctx.stroke();
    ctx.fillStyle = "rgba(255,80,40,.45)";
    ctx.beginPath(); ctx.ellipse(0, e.h * 0.55, 20 + sway, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,200,80,.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, e.h * 0.55, 22, 5, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (k === "ufo") {
    // Rayo hacia abajo + anillo de suelo
    const beamH = 34 + Math.sin(t * 0.5) * 4;
    ctx.fillStyle = "rgba(126,231,255,.28)";
    ctx.beginPath();
    ctx.moveTo(-8, 6); ctx.lineTo(8, 6); ctx.lineTo(16, beamH); ctx.lineTo(-16, beamH);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(180,255,255,.9)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, beamH, 16 + Math.sin(t * 0.6) * 3, 4, 0, 0, Math.PI * 2); ctx.stroke();
    // Luces parpadeo
    for (let i = -1; i <= 1; i++) {
      ctx.fillStyle = `rgba(255,220,80,${0.5 + 0.5 * Math.sin(t * 0.8 + i)})`;
      ctx.beginPath(); ctx.arc(i * 8, 4, 2.4, 0, Math.PI * 2); ctx.fill();
    }
  } else if (k === "gaviota") {
    // Dive foreshadow: flash + chevrons hacia abajo (~0.4s)
    ctx.fillStyle = "rgba(255,120,60,.28)";
    ctx.beginPath(); ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(255,200,120,.95)"; ctx.lineWidth = 2.6;
    for (let i = 0; i < 3; i++) {
      const yy = e.h * 0.2 + i * 9 + (t % 8);
      ctx.beginPath();
      ctx.moveTo(-8, yy); ctx.lineTo(0, yy + 6); ctx.lineTo(8, yy);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(200,220,255,.9)"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, e.h * 0.55, 16 + Math.sin(t * 0.6) * 3, 4, 0, 0, Math.PI * 2); ctx.stroke();
  } else if (k === "medusa") {
    // Pulse ring expandiendo antes del sting
    const pr = r * (0.85 + (1 - Math.cos(t * 0.45)) * 0.35);
    ctx.strokeStyle = "rgba(255,120,220,.95)"; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.arc(0, 0, pr, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(190,245,255,.7)"; ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.arc(0, 0, pr * 1.35, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,140,220,.2)";
    ctx.beginPath(); ctx.arc(0, 0, pr * 0.55, 0, Math.PI * 2); ctx.fill();
  }
}

function drawEliteAura(ctx, e, t) {
  const pulse = 1 + Math.sin(t * 0.35) * 0.08;
  ctx.strokeStyle = "rgba(255,200,40,.95)";
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, e.w * 0.58 * pulse, e.h * 0.58 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,60,40,.55)";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.ellipse(0, 0, e.w * 0.72 * pulse, e.h * 0.72 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Corona pequeña
  ctx.fillStyle = "rgba(255,220,80,.9)";
  ctx.beginPath();
  ctx.moveTo(0, -e.h * 0.55 - 6);
  ctx.lineTo(-5, -e.h * 0.55 + 2);
  ctx.lineTo(5, -e.h * 0.55 + 2);
  ctx.closePath();
  ctx.fill();
}

export function enemyStatus(e={}) {
 const max=Number.isFinite(e.max)&&e.max>0?e.max:1;
 const hp=Number.isFinite(e.hp)?Math.max(0,Math.min(max,e.hp)):max;
 return {ratio:hp/max,hp,max,visible:!e.boss&&hp>0&&(hp<max||!!e.elite||!!e.telegraph||e.alertPing>0)};
}
function drawHpBar(ctx, e) {
  const state=enemyStatus(e);
  const bw = Math.max(30,Math.min(64,e.w+12));
  const bh = 5;
  const bx = -bw / 2;
  const by = -e.h / 2 - 14;
  const ratio = state.ratio;
  const tint = e.elite ? "#e7c381" : ratio<.28 ? "#e89b85" : "#a4d3b4";
  ctx.fillStyle = "#102e35";
  roundRect(ctx, bx - 2, by - 2, bw + 4, bh + 4, 4);
  ctx.fill();
  if (ratio > 0) {
    ctx.fillStyle = tint;
    roundRect(ctx, bx, by, bw * ratio, bh, 2);
    ctx.fill();
    ctx.fillStyle = "#f8f0d6";ctx.fillRect(bx+bw*ratio-1,by,1,bh);
  }
  if(e.elite){
    ctx.fillStyle="#f3d49a";ctx.beginPath();ctx.moveTo(bx-9,by+2.5);ctx.lineTo(bx-5,by-1.5);ctx.lineTo(bx-1,by+2.5);ctx.lineTo(bx-5,by+6.5);ctx.closePath();ctx.fill();
  }
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawCucaracho(ctx, e, t) {
  const evo = e.evo || 0;
  const leg = Math.sin(t / 4.2 + e.x * 0.08) * (4 + evo);
  const s = evo >= 2 ? 1.35 : evo ? 1.22 : 1;
  const squash = e.lunge > 0 ? 1.12 : evo >= 2 && e.diving ? 0.92 : 1;
  ctx.scale(s * (e.vx >= 0 ? 1 : -1), s * squash);

  // evo2 glow trail feel
  if (evo >= 2) {
    ctx.fillStyle = "rgba(255,60,30,.18)";
    ctx.beginPath(); ctx.ellipse(-10, 2, 22, 10, 0, 0, Math.PI * 2); ctx.fill();
    const flap = Math.sin(t / 2.1) * 10;
    // multi-wing
    for (let i = 0; i < 3; i++) {
      const ox = -16 + i * 5;
      const oy = -8 - i * 2;
      ctx.fillStyle = `rgba(255,${160 - i * 30},${100 - i * 20},${0.35 - i * 0.08})`;
      ctx.beginPath(); ctx.ellipse(ox, oy, 13 - i, 5.5 + flap * 0.18, -0.45 + i * 0.1, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(8 + i * 2, oy - 1, 12 - i, 5 + flap * 0.16, 0.4 - i * 0.08, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = "rgba(255,140,80,.4)"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.ellipse(-14, -8, 13, 5.5 + flap * 0.18, -0.4, 0, Math.PI * 2); ctx.stroke();
  }

  // shell body with shine
  const shellDark = evo >= 2 ? "#8a1010" : evo ? "#5a1808" : "#3a2008";
  const shellMid = evo >= 2 ? "#c81818" : evo ? "#8a2010" : "#5a3010";
  const shellLite = evo >= 2 ? "#ff4020" : evo ? "#c44520" : "#7a4a18";
  const g = ctx.createRadialGradient(4, -2, 2, 0, 2, 16);
  g.addColorStop(0, shellLite);
  g.addColorStop(0.55, shellMid);
  g.addColorStop(1, shellDark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 3, 15, 8, 0, 0, Math.PI * 2); ctx.fill();
  // specular
  ctx.fillStyle = "rgba(255,220,180,.35)";
  ctx.beginPath(); ctx.ellipse(3, -1, 6, 2.4, -0.3, 0, Math.PI * 2); ctx.fill();
  // abdomen plate
  ctx.fillStyle = shellLite;
  ctx.beginPath(); ctx.ellipse(5, 1, 8, 6, 0.2, 0, Math.PI * 2); ctx.fill();
  // segments
  ctx.strokeStyle = "rgba(20,8,0,.4)"; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.ellipse(-2 + i * 4, 3, 10 - i * 2, 6 - i, 0.1, 0.2, Math.PI - 0.2); ctx.stroke();
  }

  // antennae
  ctx.strokeStyle = evo >= 1 ? "#1a0804" : "#2a1408"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -2); ctx.quadraticCurveTo(14, -8 + Math.sin(t / 6) * 2, 18, -12);
  ctx.moveTo(12, 0); ctx.quadraticCurveTo(16, -4 + Math.cos(t / 5) * 2, 20, -8);
  ctx.stroke();

  // six legs with more motion
  ctx.strokeStyle = "#2a1408"; ctx.lineWidth = 2.2; ctx.lineCap = "round";
  const legs = [
    [-10, 6, -16, 13 + leg],
    [-4, 8, -8, 15 - leg * 0.8],
    [2, 8, 6, 15 + leg * 0.6],
    [8, 6, 14, 13 - leg],
    [-6, 4, -12, 10 + leg * 0.5],
    [6, 4, 12, 10 - leg * 0.5],
  ];
  ctx.beginPath();
  for (const L of legs) {
    ctx.moveTo(L[0], L[1]); ctx.lineTo(L[2], L[3]);
  }
  ctx.stroke();
  ctx.lineCap = "butt";

  // eyes — angrier on evo
  const eyeR = evo >= 1 ? 2.8 : 2.2;
  ctx.fillStyle = evo >= 2 ? "#ff2020" : evo ? "#ff8040" : "#111";
  ctx.fillRect(8, -3, eyeR, eyeR);
  ctx.fillRect(12, 0, eyeR, eyeR);
  if (evo >= 1) {
    ctx.fillStyle = "#fff";
    ctx.fillRect(8.5, -2.5, 1, 1);
    ctx.fillRect(12.5, 0.5, 1, 1);
  }
}

function drawPhosquito(ctx, e, t) {
  const flap = Math.sin(t / 2.4) * 12;
  const diving = e.diving || e.telegraph || (e.vy > 1.5);
  const s = (e.baby ? 0.78 : 1.15) * (diving ? 0.9 : 1);
  const stretch = diving ? 1.18 : 1;
  ctx.scale(s, s * stretch);

  // wing blur stacks
  for (let i = 0; i < 3; i++) {
    const a = 0.22 - i * 0.06;
    ctx.fillStyle = `rgba(180,255,240,${a})`;
    ctx.beginPath(); ctx.ellipse(-12 - i, -4 - i * 0.5, 13, 6 + flap * 0.22 + i, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8 + i, -6 - i * 0.5, 12, 5 + flap * 0.2 + i * 0.8, 0.28, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "rgba(126,231,255,.55)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(-12, -4, 13, 6 + flap * 0.2, -0.35, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8, -6, 12, 5 + flap * 0.18, 0.28, 0, Math.PI * 2); ctx.stroke();

  // body gradient
  const bg = ctx.createLinearGradient(-6, -4, 8, 8);
  bg.addColorStop(0, "#3a8a5a");
  bg.addColorStop(1, "#1a4a30");
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 3, 9, 6.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(126,231,255,.35)";
  ctx.beginPath(); ctx.ellipse(1, 1, 5, 3, 0, 0, Math.PI * 2); ctx.fill();

  // eyes
  ctx.fillStyle = "#7ee7ff";
  ctx.beginPath(); ctx.arc(-2, 2, 2.4, 0, Math.PI * 2); ctx.arc(3, 2, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(-2, 2, 1.1, 0, Math.PI * 2); ctx.arc(3, 2, 1.1, 0, Math.PI * 2); ctx.fill();

  // proboscis
  ctx.strokeStyle = "#1a4030"; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(20, 12); ctx.stroke();
  ctx.fillStyle = diving ? "#ff4040" : "#c81e1e";
  ctx.beginPath(); ctx.arc(20, 12, diving ? 3.2 : 2.4, 0, Math.PI * 2); ctx.fill();
  if (e.telegraph) {
    ctx.fillStyle = "rgba(126,231,255,.25)";
    ctx.beginPath(); ctx.arc(0, 0, 18 + Math.sin(t * 0.5) * 3, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMosquito(ctx, e, t) {
  const flap = Math.sin(t / 1.9) * 13;
  const diving = e.diving || e.telegraph || (e.vy > 2);
  const s = (e.baby ? 0.95 : 1.45) * (diving ? 0.88 : 1);
  const stretch = diving ? 1.22 : 1;
  ctx.scale(s, s * stretch);

  // angry red aura when diving
  if (diving) {
    ctx.fillStyle = "rgba(255,40,30,.22)";
    ctx.beginPath(); ctx.arc(0, 2, 20 + Math.sin(t * 0.7) * 3, 0, Math.PI * 2); ctx.fill();
  }

  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = `rgba(255,180,160,${0.28 - i * 0.07})`;
    ctx.beginPath(); ctx.ellipse(-12 - i, -4 - i, 12, 5.5 + flap * 0.22, -0.35, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(8 + i, -6 - i, 11, 4.5 + flap * 0.2, 0.28, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "rgba(255,100,60,.5)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.ellipse(-12, -4, 12, 5.5 + flap * 0.2, -0.35, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(8, -6, 11, 4.5 + flap * 0.18, 0.28, 0, Math.PI * 2); ctx.stroke();

  // dark silhouette body stroke
  ctx.strokeStyle = "rgba(20,0,0,.75)"; ctx.lineWidth = 3.2;
  ctx.beginPath(); ctx.ellipse(0, 3, 9.6, 7.1, 0, 0, Math.PI * 2); ctx.stroke();

  const bg = ctx.createLinearGradient(-4, -2, 6, 8);
  bg.addColorStop(0, "#6a2828");
  bg.addColorStop(1, "#2a1010");
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.ellipse(0, 3, 9, 6.5, 0, 0, Math.PI * 2); ctx.fill();

  // angry eyes
  ctx.fillStyle = "#ff6a4a";
  ctx.beginPath(); ctx.arc(-2, 2, 2.5, 0, Math.PI * 2); ctx.arc(3, 2, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(-1.5, 2.3, 1.2, 0, Math.PI * 2); ctx.arc(3.5, 2.3, 1.2, 0, Math.PI * 2); ctx.fill();

  // longer blood proboscis
  const tip = diving ? 28 : 24;
  ctx.strokeStyle = "#2a1010"; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(tip, 16); ctx.stroke();
  ctx.fillStyle = "#ff2020";
  ctx.beginPath(); ctx.arc(tip, 16, diving ? 3.4 : 2.8, 0, Math.PI * 2); ctx.fill();
  if (diving) {
    ctx.fillStyle = "rgba(255,30,30,.5)";
    ctx.beginPath(); ctx.arc(tip, 16, 5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFish(ctx, e, t) {
  const bob = Math.sin(t / 7 + (e.bob || 0)) * 2;
  const dir = e.vx >= 0 ? 1 : -1;
  const thrash = Math.sin(t / 3.2 + (e.bob || 0)) * (e.dashSwim > 0 ? 5 : 2.5);
  const stretch = e.dashSwim > 0 ? 1.14 : 1;
  // pop underwater: draw larger than hitbox
  ctx.scale(dir * stretch * 1.4, (1 / Math.sqrt(stretch)) * 1.4);
  ctx.translate(0, bob);

  // thick underwater glow
  ctx.fillStyle = "rgba(80,220,255,.35)";
  ctx.beginPath(); ctx.ellipse(0, 0, 28, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(180,250,255,.22)";
  ctx.beginPath(); ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2); ctx.fill();

  // dark silhouette stroke
  ctx.strokeStyle = "rgba(5,20,40,.85)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(0, 0, 17, 10, 0, 0, Math.PI * 2); ctx.stroke();

  // iridescent body
  const g = ctx.createLinearGradient(-14, -8, 14, 8);
  g.addColorStop(0, "#1a6a98");
  g.addColorStop(0.35, "#3aa8d8");
  g.addColorStop(0.65, "#7ee7ff");
  g.addColorStop(1, "#2a88b8");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.fill();

  // thick bright outline so they pop
  ctx.strokeStyle = "rgba(200,255,255,.95)"; ctx.lineWidth = 2.8;
  ctx.beginPath(); ctx.ellipse(0, 0, 16, 9, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(120,230,255,.7)"; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(0, 0, 17.5, 10.2, 0, 0, Math.PI * 2); ctx.stroke();

  // scale shimmer rows
  for (let row = -1; row <= 1; row++) {
    for (let col = -2; col <= 2; col++) {
      const sx = col * 4.5 - 2;
      const sy = row * 3.2;
      const shimmer = 0.15 + 0.2 * Math.max(0, Math.sin(t / 5 + col + row * 2));
      ctx.strokeStyle = `rgba(255,255,255,${shimmer})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0.2, Math.PI - 0.2); ctx.stroke();
    }
  }

  // belly highlight
  ctx.fillStyle = "rgba(200,255,255,.4)";
  ctx.beginPath(); ctx.ellipse(2, 3, 9, 4, 0, 0, Math.PI * 2); ctx.fill();

  // tail thrash
  ctx.fillStyle = "#2a88b8";
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-24 - (e.dashSwim > 0 ? 3 : 0), -9 + thrash);
  ctx.lineTo(-22, 0);
  ctx.lineTo(-24 - (e.dashSwim > 0 ? 3 : 0), 9 - thrash);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(5,20,40,.8)"; ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "rgba(126,231,255,.55)";
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-20, -4 + thrash * 0.5);
  ctx.lineTo(-20, 4 - thrash * 0.5);
  ctx.closePath(); ctx.fill();

  // dorsal
  ctx.fillStyle = "#ff9a4a";
  ctx.beginPath();
  ctx.moveTo(-2, -8);
  ctx.lineTo(4, -17 + Math.sin(t / 5) * 2);
  ctx.lineTo(9, -7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,220,160,.5)";
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(4, -14);
  ctx.lineTo(7, -7);
  ctx.closePath(); ctx.fill();

  // belly fin
  ctx.fillStyle = "#ffb06a";
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.lineTo(4, 14 + Math.sin(t / 5 + 1) * 1.5);
  ctx.lineTo(8, 6);
  ctx.closePath(); ctx.fill();

  // expressive eye
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(8, -2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(9.2, -2, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(9.8, -2.6, 0.7, 0, Math.PI * 2); ctx.fill();

  // gill
  ctx.strokeStyle = "rgba(20,60,90,.5)"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(4, 0, 5.5, -0.9, 0.9); ctx.stroke();
}

function drawLibelula(ctx, e, t) {
  const flap = Math.sin(t / 1.5) * 11;
  const dir = e.vx >= 0 ? 1 : -1;
  const tilt = Math.max(-0.35, Math.min(0.35, (e.vy || 0) * 0.04 + Math.sin((e.bob || 0)) * 0.08));
  const squash = e.telegraph ? 0.92 : e.darting ? 1.15 : 1;
  ctx.scale(dir * 1.4, 1.4);
  ctx.rotate(tilt * dir);
  ctx.scale(squash, 1 / Math.sqrt(squash));

  // iridescent wing veins (4 wings + blur)
  for (let i = 0; i < 2; i++) {
    const a = 0.4 - i * 0.12;
    drawWing(ctx, -10 - i, -9 - flap * 0.18 - i, 15, 5.5, -0.5, `rgba(160,255,220,${a})`, t);
    drawWing(ctx, 8 + i, -9 + flap * 0.18 - i, 15, 5.5, 0.5, `rgba(160,255,220,${a})`, t);
    drawWing(ctx, -8 - i, -2 + flap * 0.12, 13, 4.5, -0.35, `rgba(140,230,255,${a})`, t);
    drawWing(ctx, 6 + i, -2 - flap * 0.12, 13, 4.5, 0.35, `rgba(140,230,255,${a})`, t);
  }

  // dark silhouette around abdomen/thorax
  ctx.strokeStyle = "rgba(0,30,20,.8)"; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.ellipse(0, 4, 5.2, 17, 0.08, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, -6, 5.8, 6.2, 0, 0, Math.PI * 2); ctx.stroke();

  const ab = ctx.createLinearGradient(0, -10, 0, 22);
  ab.addColorStop(0, "#4aba7a");
  ab.addColorStop(0.5, "#2a8a5a");
  ab.addColorStop(1, "#1a5a3a");
  ctx.fillStyle = ab;
  ctx.beginPath(); ctx.ellipse(0, 4, 4.5, 16, 0.08, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(10,40,30,.55)"; ctx.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.moveTo(-3.5, -2 + i * 3.5); ctx.lineTo(3.5, -2 + i * 3.5); ctx.stroke();
  }
  ctx.fillStyle = "#3aaa6a";
  ctx.beginPath(); ctx.ellipse(0, -6, 5, 5.5, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(180,255,220,.35)";
  ctx.beginPath(); ctx.ellipse(0, -7, 3, 2.5, 0, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = "#2a6a4a";
  ctx.beginPath(); ctx.arc(0, -12, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(-3, -13, 2.8, 0, Math.PI * 2); ctx.arc(3, -13, 2.8, 0, Math.PI * 2); ctx.fill();
  const look = e.telegraph ? 0.6 : 0.2;
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(-3 + look, -13, 1.3, 0, Math.PI * 2); ctx.arc(3 + look, -13, 1.3, 0, Math.PI * 2); ctx.fill();
}

function drawWing(ctx, x, y, rx, ry, rot, fill, t) {
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(100,220,180,.55)"; ctx.lineWidth = 0.8;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); ctx.stroke();
  // veins
  ctx.strokeStyle = "rgba(80,200,160,.4)"; ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(rot) * rx * 0.8, y + Math.sin(rot) * ry * 0.8);
  ctx.moveTo(x - rx * 0.3, y);
  ctx.lineTo(x + rx * 0.2, y - ry * 0.6);
  ctx.stroke();
}


function drawAbeja(ctx, e, t) {
  // Bee-like: fuzzier yellow, rounder body, LARGER (~1.45); avispa maps here too
  const flap = Math.sin(t / 2.4) * 8;
  const diving = e.diving > 0 || e.charging > 0;
  const stretch = diving ? 1.2 : e.telegraph ? 0.9 : 1;
  const dir = e.vx >= 0 ? 1 : -1;
  ctx.scale(dir * 1.45, 1.45);
  ctx.scale(1, stretch);

  // soft yellow glow
  ctx.fillStyle = "rgba(255,220,80,.22)";
  ctx.beginPath(); ctx.arc(0, 4, 22 + Math.sin(t * 0.2) * 2, 0, Math.PI * 2); ctx.fill();

  // translucent wings
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = `rgba(255,255,230,${0.4 - i * 0.12})`;
    ctx.beginPath(); ctx.ellipse(-11 - i, -7 - i, 12, 5.5 + flap * 0.18, -0.45, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(9 + i, -7 - i, 12, 5.5 + flap * 0.18, 0.45, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = "rgba(180,160,60,.45)"; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(-11, -7, 12, 5.5 + flap * 0.15, -0.45, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(9, -7, 12, 5.5 + flap * 0.15, 0.45, 0, Math.PI * 2); ctx.stroke();

  // dark silhouette around rounder body
  ctx.strokeStyle = "rgba(20,10,0,.85)"; ctx.lineWidth = 3.6;
  ctx.beginPath(); ctx.ellipse(0, -1, 10.5, 9.5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 11, 9.5, 11.5, 0, 0, Math.PI * 2); ctx.stroke();

  // fuzzy yellow thorax (rounder / fluffier)
  const tg = ctx.createRadialGradient(0, -2, 1, 0, 0, 12);
  tg.addColorStop(0, "#ffe066");
  tg.addColorStop(0.45, "#f0c020");
  tg.addColorStop(1, "#3a2a10");
  ctx.fillStyle = tg;
  ctx.beginPath(); ctx.ellipse(0, -1, 10, 9, 0, 0, Math.PI * 2); ctx.fill();
  // fluff dots
  ctx.fillStyle = "rgba(255,240,160,.4)";
  ctx.beginPath(); ctx.arc(-4, -3, 2.6, 0, Math.PI * 2); ctx.arc(3.5, -2, 2.2, 0, Math.PI * 2); ctx.arc(0, 1, 1.8, 0, Math.PI * 2); ctx.fill();

  // bold yellow/black striped round abdomen
  const pulse = e.telegraph ? 1 + Math.sin(t * 0.5) * 0.1 : 1;
  ctx.fillStyle = "#ffcc33";
  ctx.beginPath(); ctx.ellipse(0, 11, 9 * pulse, 11 * pulse, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.fillRect(-9, 5, 18, 3.4);
  ctx.fillRect(-8.5, 11, 17, 3.4);
  ctx.fillRect(-7.5, 17, 15, 3);
  ctx.fillStyle = "#ffe066";
  ctx.fillRect(-8, 8.4, 16, 2.4);
  ctx.fillRect(-7.5, 14.4, 15, 2.2);
  ctx.fillStyle = "rgba(255,255,200,.4)";
  ctx.beginPath(); ctx.ellipse(-2, 9, 3.5, 5.5, 0, 0, Math.PI * 2); ctx.fill();

  // round head
  ctx.fillStyle = "#2a1a08";
  ctx.beginPath(); ctx.arc(0, -10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = diving || e.telegraph ? "#ff3030" : "#ffcc44";
  ctx.beginPath(); ctx.arc(-2.6, -11, 1.9, 0, Math.PI * 2); ctx.arc(2.6, -11, 1.9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(-2.6, -10.5, 0.8, 0, Math.PI * 2); ctx.arc(2.6, -10.5, 0.8, 0, Math.PI * 2); ctx.fill();

  // stinger
  const stingLen = diving ? 36 : 26;
  ctx.fillStyle = "#222";
  ctx.beginPath();
  ctx.moveTo(-2.4, 20);
  ctx.lineTo(0, stingLen);
  ctx.lineTo(2.4, 20);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = diving ? "#ff2020" : "#c84010";
  ctx.beginPath(); ctx.arc(0, stingLen, diving ? 2.4 : 1.6, 0, Math.PI * 2); ctx.fill();
  if (diving) {
    ctx.strokeStyle = "rgba(255,180,40,.55)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 22); ctx.lineTo(0, stingLen + 3); ctx.stroke();
  }
}


function drawPlanta(ctx, e, t) {
  ctx.fillStyle = "#1d5a28";
  ctx.beginPath();
  ctx.ellipse(-14, 6, 10, 5, -0.6, 0, Math.PI * 2);
  ctx.ellipse(14, 8, 10, 5, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#2a6a28";
  ctx.fillRect(-8, 10, 16, 16);
  ctx.fillStyle = "#3a8a30";
  ctx.beginPath(); ctx.ellipse(0, 12, 14, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (!e.up) return;
  const chomp = Math.sin(t / 7) * 3;
  ctx.fillStyle = "#2f8a32";
  ctx.fillRect(-3, -8, 6, 22);
  ctx.fillStyle = "#e23b3d";
  ctx.beginPath(); ctx.ellipse(0, -16, 14, 12 + chomp * 0.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 4 - 2, -16);
    ctx.lineTo(i * 4, -8 + (i % 2 ? 2 : 0));
    ctx.lineTo(i * 4 + 2, -16);
    ctx.fill();
  }
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(-5, -20, 3.2, 0, Math.PI * 2); ctx.arc(5, -20, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(-5, -20, 1.4, 0, Math.PI * 2); ctx.arc(5, -20, 1.4, 0, Math.PI * 2); ctx.fill();
}

function drawMedusa(ctx, e, t) {
  const pulse = Math.sin(t / 8 + e.x) * 0.16;
  const inflate = e.pulsezap > 0 ? 1 + (e.pulsezap / 20) * 0.25 : 1;
  ctx.scale(inflate, inflate);

  // stronger glow pulse
  const glowR = 24 + Math.sin(t / 6) * 4;
  ctx.fillStyle = "rgba(255,140,215,.2)";
  ctx.beginPath(); ctx.arc(0, -2, glowR, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(180,120,255,.12)";
  ctx.beginPath(); ctx.arc(0, -2, glowR * 1.35, 0, Math.PI * 2); ctx.fill();

  // bell
  const grad = ctx.createLinearGradient(0, -20, 0, 6);
  grad.addColorStop(0, "rgba(255,200,245,.95)");
  grad.addColorStop(0.5, "rgba(255,150,220,.75)");
  grad.addColorStop(1, "rgba(160,100,220,.5)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, -4, 17, 14 - pulse * 7, 0, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(190,245,255,.8)"; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.ellipse(0, -4, 17, 14 - pulse * 7, 0, Math.PI, 0); ctx.stroke();

  // biolum spots
  const spots = [[-8, -8], [0, -12], [8, -8], [-4, -4], [5, -5], [0, -6]];
  for (let i = 0; i < spots.length; i++) {
    const sp = spots[i];
    const tw = 0.35 + 0.35 * Math.sin(t / 5 + i * 1.3);
    ctx.fillStyle = `rgba(190,245,255,${tw})`;
    ctx.beginPath(); ctx.arc(sp[0], sp[1], 2.2, 0, Math.PI * 2); ctx.fill();
  }

  // inner core
  ctx.fillStyle = "rgba(190,245,255,.5)";
  ctx.beginPath(); ctx.arc(0, -6, 7, 0, Math.PI * 2); ctx.fill();

  // more tentacles (7)
  ctx.lineCap = "round";
  for (let i = -3; i <= 3; i++) {
    const tx = i * 4.5;
    const thick = 1.6 + (1 - Math.abs(i) / 3) * 0.8;
    ctx.strokeStyle = `rgba(255,${140 + Math.abs(i) * 15},${200 - Math.abs(i) * 10},${0.55 + (1 - Math.abs(i) / 3) * 0.25})`;
    ctx.lineWidth = thick;
    ctx.beginPath();
    ctx.moveTo(tx, -1);
    ctx.quadraticCurveTo(
      tx + Math.sin(t / 5.5 + i) * 6,
      12,
      tx + Math.sin(t / 4.5 + i * 0.8) * 9,
      26 + Math.abs(i)
    );
    ctx.stroke();
    // tip glow
    const tipX = tx + Math.sin(t / 4.5 + i * 0.8) * 9;
    const tipY = 26 + Math.abs(i);
    ctx.fillStyle = "rgba(255,180,255,.55)";
    ctx.beginPath(); ctx.arc(tipX, tipY, 1.8, 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineCap = "butt";

  // eyes
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(-4.5, -6, 2.6, 0, Math.PI * 2); ctx.arc(4.5, -6, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#221";
  ctx.beginPath(); ctx.arc(-4.5, -6, 1.2, 0, Math.PI * 2); ctx.arc(4.5, -6, 1.2, 0, Math.PI * 2); ctx.fill();
}


function drawAnguila(ctx, e, t) {
  const dir = e.vx >= 0 ? 1 : -1;
  const wave = Math.sin(t / 4 + (e.bob || 0));
  ctx.scale(dir * 1.35, 1.35);
  // glow
  ctx.fillStyle = e.telegraph || e.pulsezap > 0 ? "rgba(255,140,220,.35)" : "rgba(64,224,208,.28)";
  ctx.beginPath(); ctx.ellipse(0, 0, 28, 12, 0, 0, Math.PI * 2); ctx.fill();
  // wavy body segments
  const cols = e.telegraph ? ["#ff8ad0", "#40e0d0", "#7ee7ff"] : ["#1a8a80", "#40e0d0", "#7ee7ff"];
  for (let i = 0; i < 6; i++) {
    const sx = -18 + i * 7;
    const sy = Math.sin(t / 3.5 + i * 0.7) * 3.5;
    const r = 5.5 - i * 0.35;
    ctx.fillStyle = cols[i % 3];
    ctx.beginPath(); ctx.ellipse(sx, sy, r + 1, r * 0.75, wave * 0.15, 0, Math.PI * 2); ctx.fill();
  }
  // head
  ctx.fillStyle = "#2ab0a0";
  ctx.beginPath(); ctx.ellipse(18, wave * 1.5, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(20, wave * 1.5 - 1, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = e.telegraph ? "#ff2080" : "#111";
  ctx.beginPath(); ctx.arc(20.6, wave * 1.5 - 1, 1.1, 0, Math.PI * 2); ctx.fill();
  // fin
  ctx.fillStyle = "rgba(126,231,255,.55)";
  ctx.beginPath();
  ctx.moveTo(-16, -2); ctx.quadraticCurveTo(-10, -10 + wave * 2, 4, -4); ctx.lineTo(0, 0); ctx.fill();
  if (e.pulsezap > 0) {
    ctx.strokeStyle = "rgba(255,140,220,.7)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(18, 0, 12 + Math.sin(t * 0.5) * 2, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawRana(ctx, e, t) {
  const hop = e.vy < -1 ? 1.08 : e.sitting > 0 ? 0.92 : 1;
  const dir = e.vx >= 0 ? 1 : -1;
  ctx.scale(dir * 1.3, 1.3 * hop);
  // body
  const g = ctx.createRadialGradient(0, 0, 2, 0, 2, 16);
  g.addColorStop(0, "#8fd86a");
  g.addColorStop(0.6, "#4caf50");
  g.addColorStop(1, "#2a6a30");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 2, 14, 11, 0, 0, Math.PI * 2); ctx.fill();
  // belly
  ctx.fillStyle = "rgba(200,255,180,.45)";
  ctx.beginPath(); ctx.ellipse(1, 5, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  // big eyes
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(-6, -8, 5.5, 0, Math.PI * 2); ctx.arc(6, -8, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#2a6a30";
  ctx.beginPath(); ctx.arc(-6, -9, 5.2, Math.PI, 0); ctx.arc(6, -9, 5.2, Math.PI, 0); ctx.fill();
  ctx.fillStyle = e.telegraph ? "#ff4040" : "#111";
  ctx.beginPath(); ctx.arc(-5, -7, 2.2, 0, Math.PI * 2); ctx.arc(7, -7, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(-4.2, -7.8, 0.8, 0, Math.PI * 2); ctx.arc(7.8, -7.8, 0.8, 0, Math.PI * 2); ctx.fill();
  // legs
  ctx.strokeStyle = "#2a6a30"; ctx.lineWidth = 3; ctx.lineCap = "round";
  const leg = e.vy < -1 ? 4 : Math.sin(t / 5) * 2;
  ctx.beginPath();
  ctx.moveTo(-8, 8); ctx.quadraticCurveTo(-14, 10 + leg, -12, 14);
  ctx.moveTo(8, 8); ctx.quadraticCurveTo(14, 10 - leg, 12, 14);
  ctx.stroke();
  ctx.lineCap = "butt";
}

function drawCangrejo(ctx, e, t) {
  const dir = e.vx >= 0 ? 1 : -1;
  const claw = e.claws ? 1.15 : 1;
  ctx.scale(dir * 1.25, 1.25);
  // legs
  ctx.strokeStyle = "#a04020"; ctx.lineWidth = 2.4; ctx.lineCap = "round";
  const scuttle = Math.sin(t / 3.5 + e.x * 0.05) * 3;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-6 + i * 5, 4); ctx.lineTo(-12 + i * 4, 10 + scuttle * (i % 2 ? 1 : -1));
    ctx.moveTo(6 - i * 5, 4); ctx.lineTo(12 - i * 4, 10 - scuttle * (i % 2 ? 1 : -1));
    ctx.stroke();
  }
  // body
  const g = ctx.createRadialGradient(0, 0, 2, 0, 2, 14);
  g.addColorStop(0, "#ff9a60");
  g.addColorStop(0.55, "#e07040");
  g.addColorStop(1, "#8a3010");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 1, 14, 9, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,200,160,.35)";
  ctx.beginPath(); ctx.ellipse(0, -1, 8, 4, 0, 0, Math.PI * 2); ctx.fill();
  // claws
  ctx.fillStyle = "#d06030";
  const cy = e.claws ? -10 : -4;
  ctx.beginPath(); ctx.ellipse(-14, cy, 6 * claw, 4 * claw, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(14, cy, 6 * claw, 4 * claw, 0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#8a3010"; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-14, cy); ctx.moveTo(10, 0); ctx.lineTo(14, cy); ctx.stroke();
  // eyes on stalks
  ctx.strokeStyle = "#8a3010"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-4, -4); ctx.lineTo(-5, -12); ctx.moveTo(4, -4); ctx.lineTo(5, -12); ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(-5, -13, 2.6, 0, Math.PI * 2); ctx.arc(5, -13, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = e.claws ? "#ff2020" : "#111";
  ctx.beginPath(); ctx.arc(-5, -13, 1.2, 0, Math.PI * 2); ctx.arc(5, -13, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = "butt";
}

function drawGaviota(ctx, e, t) {
  const flap = Math.sin(t / 3.2) * (e.diving ? 4 : 10);
  const dir = e.vx >= 0 ? 1 : -1;
  const dive = e.diving ? 1.12 : 1;
  ctx.scale(dir * 1.35, 1.35 * dive);
  // wings
  ctx.fillStyle = "rgba(240,245,255,.9)";
  ctx.beginPath();
  ctx.moveTo(-2, 0); ctx.quadraticCurveTo(-18, -6 - flap, -28, 2 - flap * 0.3); ctx.quadraticCurveTo(-14, 2, -2, 4); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(2, 0); ctx.quadraticCurveTo(18, -6 + flap, 28, 2 + flap * 0.3); ctx.quadraticCurveTo(14, 2, 2, 4); ctx.fill();
  ctx.strokeStyle = "rgba(160,180,200,.55)"; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.moveTo(-2, 0); ctx.quadraticCurveTo(-18, -6 - flap, -28, 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.quadraticCurveTo(18, -6 + flap, 28, 2); ctx.stroke();
  // body
  ctx.fillStyle = "#f0f4f8";
  ctx.beginPath(); ctx.ellipse(0, 2, 10, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#d8e0e8";
  ctx.beginPath(); ctx.ellipse(0, 4, 7, 4, 0, 0, Math.PI * 2); ctx.fill();
  // head + beak
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(8, -2, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = e.telegraph || e.diving ? "#ff6030" : "#f0a020";
  ctx.beginPath(); ctx.moveTo(12, -2); ctx.lineTo(20, 0); ctx.lineTo(12, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(9, -3, 1.3, 0, Math.PI * 2); ctx.fill();
}

function drawMurcielago(ctx, e, t) {
  const flap = Math.sin(t / 2.2) * (e.diving ? 5 : 12);
  const dir = e.vx >= 0 ? 1 : -1;
  ctx.scale(dir * 1.3, 1.3);
  // silhouette wings
  ctx.fillStyle = "#2a1838";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-10, -8 - flap, -22, -2 - flap * 0.4);
  ctx.quadraticCurveTo(-16, 4, -8, 2);
  ctx.quadraticCurveTo(-4, 6, 0, 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(10, -8 + flap, 22, -2 + flap * 0.4);
  ctx.quadraticCurveTo(16, 4, 8, 2);
  ctx.quadraticCurveTo(4, 6, 0, 2);
  ctx.fill();
  // membrane highlight
  ctx.fillStyle = "rgba(120,80,160,.35)";
  ctx.beginPath(); ctx.ellipse(-12, -2 - flap * 0.3, 8, 5, -0.3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(12, -2 + flap * 0.3, 8, 5, 0.3, 0, Math.PI * 2); ctx.fill();
  // body
  ctx.fillStyle = "#3a2048";
  ctx.beginPath(); ctx.ellipse(0, 2, 7, 8, 0, 0, Math.PI * 2); ctx.fill();
  // ears
  ctx.fillStyle = "#4a3060";
  ctx.beginPath(); ctx.moveTo(-4, -6); ctx.lineTo(-6, -14); ctx.lineTo(-1, -7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(4, -6); ctx.lineTo(6, -14); ctx.lineTo(1, -7); ctx.fill();
  // eyes
  ctx.fillStyle = e.telegraph || e.diving ? "#ff4060" : "#ffcc44";
  ctx.beginPath(); ctx.arc(-2.5, 0, 1.8, 0, Math.PI * 2); ctx.arc(2.5, 0, 1.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#111";
  ctx.beginPath(); ctx.arc(-2.5, 0.3, 0.7, 0, Math.PI * 2); ctx.arc(2.5, 0.3, 0.7, 0, Math.PI * 2); ctx.fill();
}

function drawArana(ctx, e, t) {
  const dir = e.vx >= 0 ? 1 : -1;
  const crawl = Math.sin(t / 3.8 + e.x * 0.1) * 3;
  ctx.scale(dir * 1.25, 1.25);
  // web thread when dropping
  if (e.dropping) {
    ctx.strokeStyle = "rgba(200,200,200,.55)"; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(0, -40); ctx.stroke();
  }
  // legs
  ctx.strokeStyle = "#1a1010"; ctx.lineWidth = 2; ctx.lineCap = "round";
  const legs = [
    [-4, 0, -14, -6 + crawl], [-2, 2, -16, 2 - crawl], [0, 3, -14, 8 + crawl], [2, 2, -10, 12 - crawl],
    [4, 0, 14, -6 - crawl], [2, 2, 16, 2 + crawl], [0, 3, 14, 8 - crawl], [-2, 2, 10, 12 + crawl],
  ];
  ctx.beginPath();
  for (const L of legs) { ctx.moveTo(L[0], L[1]); ctx.lineTo(L[2], L[3]); }
  ctx.stroke();
  // abdomen
  ctx.fillStyle = "#2a1a18";
  ctx.beginPath(); ctx.ellipse(-4, 2, 8, 7, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#4a2820";
  ctx.beginPath(); ctx.ellipse(-4, 1, 5, 4, 0, 0, Math.PI * 2); ctx.fill();
  // cephalothorax
  ctx.fillStyle = "#3a2018";
  ctx.beginPath(); ctx.ellipse(6, 0, 6, 5, 0, 0, Math.PI * 2); ctx.fill();
  // eyes cluster
  ctx.fillStyle = e.telegraph ? "#ff4040" : "#ffcc40";
  ctx.beginPath();
  ctx.arc(7, -2, 1.4, 0, Math.PI * 2); ctx.arc(10, -1, 1.2, 0, Math.PI * 2);
  ctx.arc(7, 1, 1.1, 0, Math.PI * 2); ctx.arc(10, 1.5, 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineCap = "butt";
}

function drawBoss(ctx, e, t) {
  if (e.telegraph && !e.dying && !(e.introT > 0)) drawBossTelegraph(ctx, e, t);
  drawBossQueen(ctx, e, t);
  if (e.telegraph && !e.dying) drawQueenV94Warning(ctx, e);
  // La forma comunica su fase por anatomía y firma visual, igual que los héroes evolucionados.
  if (e.shockT > 0 && e.shockR) {
    ctx.strokeStyle = "rgba(255,120,40,.48)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, e.h / 2, Math.min(120, e.shockR * 0.55), 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBossTelegraph(ctx, e, t) {
  const kind = e.teleKind || "";
  const prog = e.windMax ? e.wind / e.windMax : 0.5;
  const pulse = 1; // V94: no strobing or misleading geometry during windup
  const face = e.facing || 1;

  if (kind === "charge") {
    const len = 90 + prog * 140;
    ctx.fillStyle = "rgba(255,30,30," + (0.2 + prog * 0.35) + ")";
    ctx.fillRect(face > 0 ? 10 : -10 - len, e.h / 2 - 4, len, 14 * pulse);
    ctx.strokeStyle = "rgba(255,80,40,.9)";
    ctx.lineWidth = 2;
    ctx.strokeRect(face > 0 ? 10 : -10 - len, e.h / 2 - 4, len, 14 * pulse);
    ctx.fillStyle = "rgba(255,200,60,.85)";
    const tipX = face > 0 ? 10 + len : -10 - len;
    ctx.beginPath();
    ctx.moveTo(tipX, e.h / 2 + 3);
    ctx.lineTo(tipX + face * 16, e.h / 2 + 10);
    ctx.lineTo(tipX, e.h / 2 + 17);
    ctx.fill();
  } else if (kind === "slam") {
    const r = (40 + prog * 70) * pulse;
    ctx.strokeStyle = "rgba(255,100,40," + (0.45 + prog * 0.4) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, e.h / 2, r, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = "rgba(255,60,20," + (0.12 + prog * 0.2) + ")";
    ctx.beginPath(); ctx.arc(0, e.h / 2, r * 0.7, 0, Math.PI * 2); ctx.fill();
  } else if (kind === "swoop") {
    ctx.strokeStyle = "rgba(255,80,120," + (0.5 + prog * 0.4) + ")";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.quadraticCurveTo(face * 50, 30, face * (70 + prog * 50), 50 + prog * 30);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,120,160,.7)";
    ctx.beginPath();
    ctx.arc(face * (70 + prog * 50), 50 + prog * 30, 6 * pulse, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "spit") {
    ctx.strokeStyle = "rgba(255,90,110," + (0.55 + prog * 0.35) + ")";
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(face * 28, -4, 18 + prog * 16, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// The Claro guardian has its own articulated drumming animation. The mallets
// rise during the real warning and strike when its ground projectile is fired.
function drawGroveDrummer(ctx,e,t,reduced){
 const a=e._campaign||{},warn=a.wind>0,strike=a.active>0;
 const phase=reduced?0:t*.18,face=a.aim||Math.sign(e.vx)||1;
 ctx.save();ctx.scale(e.w/50,e.h/44);
 ctx.strokeStyle='#241b25';ctx.lineWidth=2;ctx.lineCap='round';
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const lift=reduced?0:Math.sin(phase+i*2+side)*Math.min(4,Math.abs(e.vx||0)*2);
  ctx.beginPath();ctx.moveTo(side*14,5+i*3);ctx.lineTo(side*(24+i*2),12+lift);ctx.lineTo(side*(28+i*2),20);ctx.stroke();
 }
 ctx.fillStyle=e._drummer?.round===2?'#9d4764':'#b95c59';ctx.beginPath();ctx.ellipse(0,1,21,16,0,0,Math.PI*2);ctx.fill();ctx.stroke();
 ctx.fillStyle='#f2ac7f';ctx.beginPath();ctx.ellipse(-3,-2,15,10,-.15,0,Math.PI*2);ctx.fill();ctx.stroke();
 for(const side of [-1,1]){
  const arm=warn?-24:strike?8:-9+(reduced?0:Math.sin(phase+side)*3);
  ctx.strokeStyle='#b95c59';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(side*16,0);ctx.lineTo(side*29,arm);ctx.stroke();
  ctx.strokeStyle='#573948';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(side*29,arm);ctx.lineTo(side*24,arm-11);ctx.stroke();
  ctx.fillStyle='#ffe2a0';ctx.beginPath();ctx.ellipse(side*24,arm-12,6,4,side*.4,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#241b25';ctx.lineWidth=1.2;ctx.stroke();
  ctx.strokeStyle='#693c51';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(side*7,-9);ctx.lineTo(side*8,-19);ctx.stroke();
  ctx.fillStyle='#fff2d4';ctx.beginPath();ctx.ellipse(side*8,-20,5,6,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#241b25';ctx.lineWidth=1.2;ctx.stroke();
  ctx.fillStyle='#283947';ctx.beginPath();ctx.arc(side*8+face,-20,2.2,0,Math.PI*2);ctx.fill();
 }
 ctx.fillStyle='#895737';ctx.fillRect(-12,10,24,15);ctx.strokeStyle='#241b25';ctx.lineWidth=1.5;ctx.strokeRect(-12,10,24,15);ctx.fillStyle='#fff0c1';ctx.beginPath();ctx.ellipse(0,10,13,4,0,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#ebc87c';ctx.lineWidth=1.5;for(let i=-9;i<10;i+=6){ctx.beginPath();ctx.moveTo(i,12);ctx.lineTo(i+3,23);ctx.stroke();}
 ctx.fillStyle='#fff0b0';for(let i=0;i<5;i++){ctx.beginPath();ctx.ellipse(17+Math.cos(i*1.256)*4,-9+Math.sin(i*1.256)*4,4,2,i*1.256,0,Math.PI*2);ctx.fill();}
 ctx.restore();
}
