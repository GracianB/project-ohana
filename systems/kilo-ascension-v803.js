// OHANA V804 · KILO: GRAN CALIPSO CINEMÁTICO
// This module is deliberately additive. It upgrades the authored Kilo chapter
// without changing the room geometry, the four instruments, or the final
// Tambor del Claro encounter. Every effect is deterministic and testable.
export const KILO_ASCENSION_VERSION = 804;
export const KILO_MINIBOSS_ID = 'w1-kilo-tamborilero-v803';
export const KILO_MINIBOSS_ARENA = Object.freeze({left: 4720, right: 5760, floor: 1134});
export const KILO_CONCH_COUNT = 12;
export const KILO_SCROLL_COUNT = 3;
const FLOOR = 1134;
const STORE = 'w1-kilo';
const TAU = Math.PI * 2;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));

// Shells are laid on real surfaces, not floating in the void. The coordinates
// follow the V639 compressed route (2/3 of the original 14,400 px chapter).
const CONCH_SPOTS = Object.freeze([
  [820, 'La concha del arroyo'],
  [1290, 'La concha de la higuera'],
  [2050, 'La concha del silencio'],
  [2500, 'La concha del bambú'],
  [3100, 'La concha del puente'],
  [3400, 'La concha del dosel'],
  [3980, 'La concha de la poza'],
  [4620, 'La concha del compás'],
  [5120, 'La concha del tamborilero'],
  [6500, 'La concha del jardín'],
  [7600, 'La concha de las cuerdas'],
  [8300, 'La concha del último claro']
].map(([x, label]) => Object.freeze({x, label})));

const SCROLL_SPOTS = Object.freeze([
  [1680, 'Partitura I · El pulso del arroyo', 'H tres veces seguidas abre un compás. El tercer golpe empuja más lejos.'],
  [3540, 'Partitura II · El escudo tiene oído', 'El Cangrejo Tamborilero bloquea H y J. Lanza el diapasón con L o el remate con I para abrir su coraza.'],
  [5540, 'Partitura III · El dosel responde', 'Salta antes de atacar: la nota descendente hace más daño y levanta una onda al aterrizar.']
].map(([x, label, text]) => Object.freeze({x, label, text})));

const ELITE_SPECS = Object.freeze([
  {kind: 'rana', stage: 2, name: 'Rana Coro', role: 'jumper', hp: 190, elite: 'coro'},
  {kind: 'avispa', stage: 3, name: 'Avispa Directora', role: 'flyer', hp: 175, elite: 'directora'},
  {kind: 'planta', stage: 4, name: 'Flor Metrónomo', role: 'gunner', hp: 205, elite: 'metronomo'}
]);

function surfaceAt(room, x) {
  const candidates = (room.plats || []).filter(p => x >= p[0] + 8 && x <= p[0] + p[2] - 8 && p[1] >= 580 && p[1] <= FLOOR);
  candidates.sort((a, b) => b[1] - a[1]);
  return candidates[0] ? candidates[0][1] : FLOOR;
}

function itemAt(room, x) {
  return {x, y: surfaceAt(room, x) - 30, platformY: surfaceAt(room, x)};
}

export function authorKiloAscension(room) {
  if (!room || room.hero !== 'kilo') return room;
  if (room.kiloAscensionVersion >= KILO_ASCENSION_VERSION) return room;
  room.kiloAscensionVersion = KILO_ASCENSION_VERSION;

  // The existing stage-2 crab becomes a real miniboss. Its old home range is
  // replaced by an arena; the rest of the cast keeps its authored position.
  const crab = (room.foes || []).find(f => f[2] === 'cangrejo' && f[4]?.stage === 2);
  if (crab) {
    crab[0] = 5260;
    crab[1] = FLOOR - 96;
    crab[3] = true;
    crab[4] = {
      ...crab[4],
      role: 'shield',
      name: 'Cangrejo Tamborilero',
      chapterHP: 300,
      kiloMiniboss: 'tamborilero',
      arena: {...KILO_MINIBOSS_ARENA},
      kiloMinibossId: KILO_MINIBOSS_ID,
      anchorFloor: FLOOR,
      anchorY: undefined,
      leash: {left: KILO_MINIBOSS_ARENA.left + 60, right: KILO_MINIBOSS_ARENA.right - 60}
    };
  }

  // Three lieutenants teach the three new answers: jump, wait, and break the
  // guard. They are normal enemies with more health and a visible aura.
  for (const spec of ELITE_SPECS) {
    const foe = (room.foes || []).find(f => f[2] === spec.kind && f[4]?.stage === spec.stage && f[4]?.kiloElite == null);
    if (!foe) continue;
    foe[3] = true;
    foe[4] = {
      ...foe[4],
      name: spec.name,
      chapterHP: spec.hp,
      role: spec.role,
      kiloElite: spec.elite,
      eliteTeach: spec.elite
    };
  }

  room.kiloConches = CONCH_SPOTS.map((spot, i) => ({
    id: `kilo-conch-${i}`,
    index: i,
    ...itemAt(room, spot.x),
    label: spot.label
  }));
  room.kiloScrolls = SCROLL_SPOTS.map((spot, i) => ({
    id: `kilo-scroll-${i}`,
    index: i,
    ...itemAt(room, spot.x),
    label: spot.label,
    text: spot.text
  }));
  room.kiloAscension = {
    version: KILO_ASCENSION_VERSION,
    minibossId: KILO_MINIBOSS_ID,
    arena: {...KILO_MINIBOSS_ARENA},
    conches: room.kiloConches,
    scrolls: room.kiloScrolls,
    acts: ['El arroyo de las primeras notas', 'El tamborilero del vado', 'El dosel del viento', 'El jardín del gran compás']
  };
  room.hint = 'Sigue el arroyo. Rompe el escudo del Tamborilero con L o I, recoge las doce conchas y lee las tres partituras antes del gran Tambor.';
  return room;
}

function savedIds(g) {
  const raw = g?.secrets?.[STORE];
  return Array.isArray(raw) ? raw : [];
}

function remember(g, id) {
  if (!g || !id) return false;
  g.secrets ||= {};
  const list = g.secrets[STORE] = Array.isArray(g.secrets[STORE]) ? g.secrets[STORE] : [];
  if (list.includes(id)) return false;
  list.push(id);
  g.save?.();
  return true;
}

export function kiloAscensionProgress(g) {
  const saved = savedIds(g);
  const conches = saved.filter(id => id.startsWith('kilo-conch-')).length;
  const scrolls = saved.filter(id => id.startsWith('kilo-scroll-')).length;
  return {
    conches,
    scrolls,
    totalConches: KILO_CONCH_COUNT,
    totalScrolls: KILO_SCROLL_COUNT,
    miniboss: saved.includes('kilo-miniboss'),
    noHit: saved.includes('kilo-miniboss-no-hit'),
    complete: conches >= KILO_CONCH_COUNT && scrolls >= KILO_SCROLL_COUNT && saved.includes('kilo-miniboss')
  };
}

const states = new WeakMap();
function state(g) {
  let s = states.get(g);
  if (s?.actor === g.player && s?.world === g.world1) return s;
  s = {
    actor: g.player,
    world: g.world1,
    combo: 0,
    comboT: 0,
    best: 0,
    lastSource: '',
    lastHit: -999,
    finisherReady: false,
    finisherT: 0,
    noHit: true,
    minibossSeen: false,
    minibossBanner: 0,
    waves: [],
    lOrbit: null,
    echo: 0,
    airWave: 0,
    breakFlash: 0,
    iCine: 0,
    iCenter: null,
    secondCine: 0,
    victoryCine: 0,
    scrollCard: null
  };
  states.set(g, s);
  return s;
}

function active(g) {
  return !!g && g.roomId === 'w1-kilo' && g.player?.id === 'kilo' && !g.player.dead && !!g.roomDef?.kiloAscensionVersion;
}

function playerCenter(p) {
  return {x: p.x + p.w / 2, y: p.y + p.h / 2, feet: p.y + p.h};
}

function miniboss(g) {
  return (g?.enemies || []).find(e => e.roomPersona?.kiloMiniboss === 'tamborilero' && e.hp > 0 && !e.dying) || null;
}

function eliteEnemies(g) {
  return (g?.enemies || []).filter(e => e.roomPersona?.kiloElite && e.hp > 0 && !e.dying);
}

export function kiloAscensionDamage(g, e, base, source = 'H') {
  if (!active(g) || !e) return base;
  const s = state(g);
  let dmg = Number(base) || 0;
  if (source === 'H') {
    dmg *= 1 + Math.min(4, s.combo) * 0.06;
    if (!g.player.grounded) dmg *= 1.28;
    if (s.finisherReady) dmg *= 1.12;
  }
  if (e.roomPersona?.kiloMiniboss) {
    const shield = e._kiloTambor?.shield || 0;
    if (shield > 0 && source !== 'L' && source !== 'I') dmg *= 0.18;
    if (e._kiloTambor?.vulnerable) dmg *= 1.25;
  }
  if (e.roomPersona?.kiloElite) dmg *= 0.92;
  return Math.max(1, Math.round(dmg));
}

export function kiloAscensionAfterHit(g, e, {source = 'H', damage = 0, crit = false} = {}) {
  if (!active(g) || !e) return;
  const s = state(g);
  const now = Number(g.t) || 0;
  if (source === 'H') {
    if (now - s.lastHit <= 110) s.combo++;
    else s.combo = 1;
    s.lastHit = now;
    s.comboT = 120;
    s.best = Math.max(s.best, s.combo);
    if (s.combo === 3 || s.combo === 5) {
      g.nums?.add?.(e.x, e.y - 34, s.combo === 5 ? '¡COMPÁS PERFECTO!' : '¡TRES NOTAS!', '#ffe08a', true);
      g.fx?.emit?.(e.x + e.w / 2, e.y + e.h / 2, {color: '#ffd36a', count: 8 + s.combo * 2, size: 2.6, life: 18});
    }
    if (s.combo >= 3 && (g.player.evo || 0) >= 3) s.finisherReady = true;
    if (!g.player.grounded && s.airWave <= 0) {
      s.airWave = 10;
      s.waves.push({x: playerCenter(g.player).x, y: playerCenter(g.player).feet, r: 18, max: 126, life: 16, dmg: 10, color: '#ffd36a', hit: new Set(), source: 'air'});
    }
  }
  if (source === 'L' || source === 'I') s.finisherT = Math.max(s.finisherT, 12);
  if (e.roomPersona?.kiloMiniboss) {
    const shield = e._kiloTambor?.shield || 0;
    if (shield > 0 && (s.combo === 1 || s.combo % 3 === 0)) g.nums?.add?.(e.x, e.y - 24, 'ESCUDO · L o I', '#bcf3ff', false);
    rewardMiniboss(g, e);
  }
}

export function kiloAscensionHurt(g, amount) {
  if (!active(g) || !(amount > 0)) return;
  state(g).noHit = false;
}

export function kiloAscensionPowerUsed(g, index) {
  if (!active(g)) return;
  const s = state(g);
  const p = g.player;
  const c = playerCenter(p);
  if (index === 0) {
    if (s.combo >= 2) {
      s.echo = 14;
      g.nums?.add?.(p.x, p.y - 36, 'ECO DE NOTA', '#ffd36a', false);
    }
  } else if (index === 1) {
    p._kiloFlightT = Math.max(p._kiloFlightT || 0, (p._kiloFlightT || 0) + 45);
    if (kiloAscensionProgress(g).scrolls >= 2) p._kiloFlightT += 30;
  } else if (index === 2) {
    // Eight frames of readable wind-up, then a short, rotating diapasón orbit.
    // The target is selected at cast and followed only during the wind-up.
    const candidates = (g.enemies || []).filter(e => e && e.hp > 0 && !e.dying);
    candidates.sort((a, b) => Math.hypot(a.x + a.w / 2 - c.x, a.y + a.h / 2 - c.y) - Math.hypot(b.x + b.w / 2 - c.x, b.y + b.h / 2 - c.y));
    const target = candidates.find(e => Math.hypot(e.x + e.w / 2 - c.x, e.y + e.h / 2 - c.y) <= 280) || null;
    s.lOrbit = {age: 0, windup: 8, life: 30, target, x: target ? target.x + target.w / 2 : c.x + (p.facing || 1) * 92, y: target ? target.y + target.h / 2 : c.y};
    g.nums?.add?.(c.x, c.y - 34, 'DIAPASÓN · ¡GIRA!', '#9be8ff', false);
  } else if (index === 4) {
    const big = s.combo >= 2 || s.finisherReady;
    s.iCine = big ? 42 : 30;
    s.iCenter = {x:c.x, y:c.y, facing:p.facing||1, big};
    s.waves.push({x: c.x, y: c.y, r: 34, max: big ? 330 : 220, life: big ? 34 : 22, dmg: big ? 58 : 32, color: '#ffd36a', hit: new Set(), source: 'I', breaksShield: true, big});
    if (big) {
      s.finisherReady = false;
      s.combo = 0;
      g.shake = Math.min(16, (g.shake || 0) + 5);
      g.flash = Math.max(g.flash || 0, 3);
      g.flashColor = '#ffe9a0';
      g.nums?.add?.(p.x, p.y - 48, '¡GRAN CALIPSO!', '#ffe08a', true);
    }
    breakMinibossShield(g, 330);
  }
}

function breakMinibossShield(g, radius) {
  const e = miniboss(g);
  if (!e || !e._kiloTambor || e._kiloTambor.shield <= 0) return false;
  const c = playerCenter(g.player);
  const dx = e.x + e.w / 2 - c.x;
  if (Math.abs(dx) > radius) return false;
  e._kiloTambor.shield--;
  e._kiloTambor.breakFlash = 22;
  e.flash = 18;
  g.nums?.add?.(e.x + e.w / 2, e.y - 30, e._kiloTambor.shield ? 'CORAZA · 1' : '¡CORAZA ROTA!', '#bcf3ff', true);
  g.fx?.emit?.(e.x + e.w / 2, e.y + e.h / 2, {color: '#bcf3ff', count: 18, size: 3, star: true, life: 24});
  if (e._kiloTambor.shield <= 0) {
    e._kiloTambor.vulnerable = true;
    e.damageTakenScale = 1.35;
    e.damageWindowRemaining = 999;
  }
  return true;
}

function addProjectile(g, data) {
  if (!Array.isArray(g.projectiles) || g.projectiles.length >= 180) return;
  g.projectiles.push(data);
}

function tamborShot(g, e, kind, angle, speed) {
  const arena = e._kiloTambor?.arena || KILO_MINIBOSS_ARENA;
  if (kind === 'ground') {
    const dir = Math.sign(g.player.x - e.x) || 1;
    addProjectile(g, {x: e.x + e.w / 2, y: arena.floor - 24, w: 34, h: 18, vx: dir * speed, vy: 0, life: 170, dmg: 12, owner: 'enemy', shape: 'orb', color: '#ffcf6a', kiloTambor: 'ground'});
  } else {
    addProjectile(g, {x: e.x + e.w / 2, y: e.y + e.h * 0.42, w: 16, h: 16, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 190, dmg: 10, owner: 'enemy', shape: 'orb', color: kind === 'fan' ? '#ff9ea9' : '#9be8ff', kiloTambor: kind});
  }
}

function initTambor(e) {
  e.w = Math.max(96, e.w || 0);
  e.h = Math.max(82, e.h || 0);
  e.hp = e.max = e.roomPersona?.chapterHP || 300;
  e.miniBoss = false;
  e._kiloTambor = {
    phase: 'sleep',
    timer: 0,
    pattern: 0,
    round: 1,
    shield: 2,
    breakFlash: 0,
    vulnerable: false,
    rewarded: false,
    arena: e.roomPersona?.arena || KILO_MINIBOSS_ARENA,
    turn: 0
  };
  e._encounterSaveId = e.roomPersona?.encounterId || KILO_MINIBOSS_ID;
}

function rewardMiniboss(g, e) {
  if (!e?.roomPersona?.kiloMiniboss || e._kiloTambor?.rewarded || e.hp > 0) return;
  e._kiloTambor ||= {};
  e._kiloTambor.rewarded = true;
  remember(g, 'kilo-miniboss');
  if (state(g).noHit) remember(g, 'kilo-miniboss-no-hit');
  g.score = (g.score || 0) + 400;
  g.player.health = Math.min(g.player.maxHealth, (g.player.health || 0) + 2);
  g.nums?.add?.(e.x + e.w / 2, e.y - 40, '¡TAMBORILERO VENCIDO!', '#ffe08a', true);
  g.fx?.emit?.(e.x + e.w / 2, e.y + e.h / 2, {color: '#ffd36a', count: 24, size: 4, star: true, life: 30});
  g.shake = Math.min(14, (g.shake || 0) + 6);
  state(g).victoryCine = 110;
}

export function updateKiloAscensionFoe(e, g, dt = 1, ctx = {}) {
  if (!e?.roomPersona?.kiloMiniboss) return false;
  if (!e._kiloTambor) initTambor(e);
  const a = e._kiloTambor;
  const p = g.player;
  if (!p || p.dead) return true;
  const arena = a.arena || KILO_MINIBOSS_ARENA;
  const c = playerCenter(p);
  const dx = c.x - (e.x + e.w / 2);
  const dist = Math.abs(dx);
  const onScreen = e.x + e.w > g.cam.x - 80 && e.x < g.cam.x + (g.viewW || 1000) + 80;
  e.vx = 0;
  e.telegraph = false;
  e.aiAttackPermit = false;
  if (a.breakFlash > 0) a.breakFlash -= dt;

  if (a.phase === 'sleep') {
    if (onScreen && dist < 520 && (g.world1?.stations?.[0]?.done || p.x > 4750)) {
      a.phase = 'intro';
      a.timer = 66;
      state(g).noHit = true;
      g.nums?.add?.(e.x + e.w / 2, e.y - 40, 'CANGREJO TAMBORILERO · EL VADO', '#ffe08a', true);
      g.fx?.emit?.(e.x + e.w / 2, e.y + e.h / 2, {color: '#ffcf6a', count: 14, size: 3, life: 24});
    }
    return true;
  }

  if (a.phase === 'intro') {
    e.telegraph = true;
    a.timer -= dt;
    if (a.timer <= 0) {
      a.phase = 'step';
      a.timer = 72;
      e.telegraph = false;
    }
    return true;
  }

  if (a.phase === 'step') {
    a.timer -= dt;
    const dir = Math.sign(dx) || 1;
    if (dist > 190) e.vx = dir * (a.round === 2 ? 1.55 : 1.15);
    e.facing = dir;
    if (a.timer <= 0 && dist < 430) {
      a.turn++;
      a.pattern = a.round === 2 ? [3, 0, 2, 1][a.turn % 4] : a.turn % 3;
      a.phase = 'warn';
      a.timer = a.round === 2 ? 42 : 54;
      a.warnMax = a.timer;
      e.telegraph = true;
      g.onGauntletBeat?.('warn', 'kilo', a.round === 2);
    } else if (a.timer <= 0) {
      a.timer = 40;
    }
    return true;
  }

  if (a.phase === 'warn') {
    a.timer -= dt;
    e.telegraph = true;
    e.wind = a.timer;
    if (a.timer <= 0) {
      a.phase = 'strike';
      a.timer = a.pattern === 1 ? 34 : 42;
      a.shot = 0;
      a.struck = false;
      e.telegraph = false;
      e.vx = a.pattern === 1 ? (Math.sign(dx) || 1) * (a.round === 2 ? 6.2 : 5.2) : 0;
      g.onGauntletBeat?.('strike', 'kilo', a.round === 2);
    }
    return true;
  }

  if (a.phase === 'strike') {
    a.timer -= dt;
    if (a.pattern === 0 || a.pattern === 3) {
      a.shot += dt;
      if (a.shot >= (a.pattern === 3 ? 12 : 16)) {
        a.shot = 0;
        if (a.pattern === 3) {
          const angle = Math.atan2(c.y - (e.y + e.h * .4), c.x - (e.x + e.w / 2));
          for (const off of [-.32, -.16, 0, .16, .32]) tamborShot(g, e, 'fan', angle + off, 5.2);
        } else {
          tamborShot(g, e, 'ground', 0, a.round === 2 ? 5.2 : 4.2);
        }
      }
    } else if (a.pattern === 1) {
      e.vx = (Math.sign(dx) || 1) * (a.round === 2 ? 6.2 : 5.2);
      if (!a.struck && Math.abs(dx) < 90) {
        a.struck = true;
        g.nums?.add?.(e.x, e.y - 24, '¡PINZA!', '#ff9ea9', true);
      }
    } else if (a.pattern === 2) {
      a.shot += dt;
      if (a.shot >= 18) {
        a.shot = 0;
        const angle = Math.atan2(c.y - (e.y + e.h * .42), c.x - (e.x + e.w / 2));
        tamborShot(g, e, 'note', angle, 4.4);
      }
    }
    if (a.timer <= 0) {
      a.phase = 'rest';
      a.timer = a.round === 2 ? 62 : 78;
      a.vulnerable = true;
      e.damageTakenScale = a.shield > 0 ? 0.6 : 1.35;
      e.damageWindowRemaining = a.timer;
      e.vx = 0;
    }
    return true;
  }

  if (a.phase === 'rest') {
    a.timer -= dt;
    e.damageWindowRemaining = Math.max(0, a.timer);
    e.damageTakenScale = a.shield > 0 ? 0.6 : 1.35;
    if (a.round === 1 && e.hp <= e.max * .5) {
      a.round = 2;
      state(g).secondCine = 78;
      a.shield = Math.max(a.shield, 1);
      a.vulnerable = false;
      g.nums?.add?.(e.x + e.w / 2, e.y - 42, '¡SEGUNDO COMPÁS!', '#ffbf6d', true);
      g.fx?.emit?.(e.x + e.w / 2, e.y + e.h / 2, {color: '#ffbf6d', count: 20, size: 3.5, life: 26});
    }
    if (a.timer <= 0) {
      a.phase = 'step';
      a.timer = a.round === 2 ? 46 : 62;
      a.vulnerable = false;
      e.damageWindowRemaining = 0;
      e.damageTakenScale = 0;
    }
    return true;
  }

  return true;
}

export function kiloAscensionPresentation(g) {
  if (!active(g)) return null;
  const e = miniboss(g);
  if (!e || !e._kiloTambor || e._kiloTambor.phase === 'sleep') return null;
  const a = e._kiloTambor;
  const opening = a.phase === 'rest' && e.damageTakenScale > 0;
  return {
    guardian: 'Cangrejo Tamborilero',
    badge: 'MINIBOSS · ' + (a.round === 2 ? 'II' : 'I'),
    color: a.round === 2 ? '#ffbf6d' : '#ffd36a',
    phase: opening ? 'opening' : a.phase === 'warn' ? 'warning' : a.phase === 'strike' ? 'attack' : 'ready',
    stage: a.round,
    hp: e.hp,
    max: Math.max(1, e.max),
    move: a.phase === 'warn' || a.phase === 'strike' ? ['Redoble de vado', 'Pinza de coral', 'Notas del coro', 'Doble compás'][a.pattern] || '' : '',
    status: opening ? (a.shield > 0 ? 'APERTURA · ROMPE EL ESCUDO' : 'APERTURA · ATACA') : a.phase === 'warn' ? 'AVISO · PREPARA L O I' : a.phase === 'strike' ? 'ATAQUE EN CURSO' : 'ESCUCHA EL COMPÁS',
    cue: a.shield > 0 ? 'Su coraza aguanta H y J. Lanza L o I para abrirla.' : opening ? 'La coraza está abierta. Golpea con H o salta y ataca.' : 'Espera la apertura y no te quedes delante de la pinza.',
    countdown: a.phase === 'warn' ? clamp(a.timer / Math.max(1, a.warnMax || 54), 0, 1) : null,
    opening: opening ? clamp(a.timer / 78, 0, 1) : null
  };
}

export function kiloAscensionHud(g) {
  if (!active(g)) return null;
  const s = state(g);
  const prog = kiloAscensionProgress(g);
  return {
    combo: s.combo,
    best: s.best,
    comboT: s.comboT,
    finisherReady: s.finisherReady,
    petals: Number(g.player?._kiloRhythm?.petals) || 0,
    ...prog,
    miniboss: miniboss(g)
  };
}

function collectiblePrompt(g) {
  if (!active(g)) return '';
  const p = g.player;
  const c = playerCenter(p);
  const scroll = (g.roomDef.kiloScrolls || []).find(s => !savedIds(g).includes(s.id) && Math.abs(c.x - s.x) < 54 && Math.abs(c.feet - s.y) < 70);
  if (scroll) return 'E · Leer ' + scroll.label;
  return '';
}

export function kiloAscensionPrompt(g) {
  return collectiblePrompt(g);
}

export function interactKiloAscension(g) {
  if (!active(g)) return null;
  const p = g.player;
  const c = playerCenter(p);
  const scroll = (g.roomDef.kiloScrolls || []).find(s => !savedIds(g).includes(s.id) && Math.abs(c.x - s.x) < 54 && Math.abs(c.feet - s.y) < 70);
  if (!scroll) return null;
  if (remember(g, scroll.id)) {
    state(g).scrollCard={label:scroll.label,text:scroll.text,until:(Number(g.t)||0)+210};
    g.score = (g.score || 0) + 120;
    g.nums?.add?.(scroll.x, scroll.y - 20, 'PARTITURA · ' + (scroll.index + 1), '#ffe08a', true);
    g.fx?.emit?.(scroll.x, scroll.y, {color: '#ffe08a', count: 14, size: 3, star: true, life: 24});
  }
  return scroll;
}

function ensurePlatforms(g, s) {
  if (!Array.isArray(g.platforms)) return;
  if (g._kiloAscRoom !== g.roomId) {
    g._kiloAscRoom = g.roomId;
    g._kiloAscFragileUntil = 0;
  }
  let lift = g.platforms.find(p => p.kiloLift);
  if (!lift) {
    lift = {x: 3650, y: 900, w: 118, h: 18, kiloLift: true, kiloLiftBase: 900, kiloLiftPhase: 0};
    g.platforms.push(lift);
  }
  lift.y = lift.kiloLiftBase + Math.sin((Number(g.t) || 0) / 38 + lift.x * .01) * 34;
  const p = g.player;
  if (p && p.grounded && p.x + p.w > lift.x + 4 && p.x < lift.x + lift.w - 4 && Math.abs(p.y + p.h - lift.y) < 18) {
    p.y = lift.y - p.h;
    p.vy = 0;
    p.grounded = true;
  }
  let fragile = g.platforms.find(p => p.kiloFragile);
  if (!fragile && (Number(g.t) || 0) >= (g._kiloAscFragileUntil || 0)) {
    fragile = {x: 6320, y: 972, w: 150, h: 16, kiloFragile: true, kiloFragileLife: 120};
    g.platforms.push(fragile);
  }
  if (!fragile) return;
  const standing = p && p.grounded && p.x + p.w > fragile.x + 4 && p.x < fragile.x + fragile.w - 4 && Math.abs(p.y + p.h - fragile.y) < 16;
  if (!standing) return;
  fragile.kiloFragileLife -= 1;
  if (fragile.kiloFragileLife > 0) return;
  g.platforms = g.platforms.filter(platform => platform !== fragile);
  g._kiloAscFragileUntil = (Number(g.t) || 0) + 240;
  g.nums?.add?.(fragile.x + fragile.w / 2, fragile.y - 18, '¡EL BAMBÚ CEDE!', '#ffcf6a', false);
  g.fx?.emit?.(fragile.x + fragile.w / 2, fragile.y, {color: '#e0c67f', count: 14, size: 3, up: 1.2, life: 20});
  if (p.grounded) { p.grounded = false; p.vy = Math.max(1, p.vy || 0); }
}

function collectConches(g, s) {
  const p = g.player;
  const c = playerCenter(p);
  for (const conch of g.roomDef.kiloConches || []) {
    if (savedIds(g).includes(conch.id)) continue;
    if (Math.abs(c.x - conch.x) > 34 || Math.abs(c.feet - conch.y) > 56) continue;
    if (remember(g, conch.id)) {
      g.score = (g.score || 0) + 80;
      const count=kiloAscensionProgress(g).conches;
      const quip={4:'¡La concha no era un taco!',8:'¿Hay una que dé Wi-Fi?',12:'¡La última! Kilo oye el mar… y su estómago.'}[count];
      g.nums?.add?.(conch.x, conch.y - 18, quip||('CONCHA ' + count + '/' + KILO_CONCH_COUNT), '#9be8ff', true);
      g.fx?.emit?.(conch.x, conch.y, {color: '#9be8ff', count: 10, size: 2.6, star: true, life: 20});
      g.onWorld1Beat?.('chime', 'kilo', 2);
    }
  }
}

export function updateKiloAscension(g, hitEnemy = null) {
  if (!active(g)) return;
  const s = state(g);
  ensurePlatforms(g, s);
  if (s.comboT > 0) {
    s.comboT--;
    if (s.comboT <= 0) {
      s.combo = 0;
      s.finisherReady = false;
    }
  }
  if (s.finisherT > 0) s.finisherT--;
  if (s.iCine > 0) s.iCine--;
  if (s.secondCine > 0) s.secondCine--;
  if (s.victoryCine > 0) s.victoryCine--;
  if (s.scrollCard && (Number(g.t)||0)>s.scrollCard.until) s.scrollCard=null;
  if (s.airWave > 0) s.airWave--;
  collectConches(g, s);
  if (s.echo > 0) {
    s.echo--;
    if (s.echo === 0) {
      const p = g.player;
      const c = playerCenter(p);
      addProjectile(g, {kind: 'note', x: c.x, y: c.y - 4, vx: (p.facing || 1) * 4.4, vy: -2.8, r: 12, bounces: 0, maxB: 1, hit: new Set(), dmg: 12, color: '#ffd36a', rot: 0, life: 100, age: 0, home: true});
    }
  }
  if (s.lOrbit) {
    const l = s.lOrbit;
    l.age++;
    const p = g.player, c = playerCenter(p);
    if (l.age <= l.windup && l.target && l.target.hp > 0 && !l.target.dying) {
      const tx = l.target.x + l.target.w / 2, ty = l.target.y + l.target.h / 2;
      // Fair tracking: ease toward the live target during the 8-frame tell only.
      l.x += clamp(tx - l.x, -10, 10) * .55;
      l.y += clamp(ty - l.y, -8, 8) * .55;
    }
    if (l.age === l.windup) {
      s.waves.push({x: l.x, y: l.y, r: 18, max: 174, life: 18, dmg: 30, color: '#9be8ff', hit: new Set(), source: 'L', breaksShield: true});
      g.shake = Math.min(10, (g.shake || 0) + (g.reduceMotion ? 1 : 2));
      g.fx?.emit?.(l.x, l.y, {color: '#9be8ff', count: g.reduceMotion ? 6 : 12, size: 3, star: true, life: 20});
      breakMinibossShield(g, 280);
    }
    l.orbitX = c.x; l.orbitY = c.y - 8;
    if (l.age >= l.windup + l.life) s.lOrbit = null;
  }
  for (let i = s.waves.length - 1; i >= 0; i--) {
    const w = s.waves[i];
    w.life--;
    w.r += (w.max - w.r) * 0.18;
    for (const e of g.enemies || []) {
      if (!e || e.dying || e.hp <= 0 || w.hit.has(e)) continue;
      const dx = e.x + e.w / 2 - w.x;
      const dy = e.y + e.h / 2 - w.y;
      if (Math.hypot(dx, dy) > w.r + Math.max(e.w, e.h) * .35) continue;
      w.hit.add(e);
      const dmg = kiloAscensionDamage(g, e, w.dmg, w.source === 'I' ? 'I' : w.source === 'L' ? 'L' : 'H');
      damageEnemySafe(g, e, dmg, hitEnemy);
      e.flash = Math.max(e.flash || 0, 10);
      e.stun = Math.max(e.stun || 0, w.big ? 22 : 10);
      rewardMiniboss(g, e);
      g.fx?.emit?.(e.x + e.w / 2, e.y + e.h / 2, {color: w.color, count: 5, size: 2.4, star: true, life: 12});
    }
    if (w.life <= 0) s.waves.splice(i, 1);
  }
}

function damageEnemySafe(g, e, dmg, hitEnemy) {
  if (typeof hitEnemy === 'function') {
    hitEnemy(e, dmg);
    return;
  }
  e.hp = Math.max(0, (e.hp || 0) - dmg);
}

// ---------------------------------------------------------------------------
// Rendering. All coordinates are converted to screen space here so the rest
// of the game can keep using its existing camera contract.
// ---------------------------------------------------------------------------
function shell(ctx, x, y, size, color, glow) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.18);
  if (glow) {
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, size * 1.9, 0, TAU);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.beginPath();
  ctx.moveTo(-size, size * .55);
  ctx.quadraticCurveTo(-size * 1.1, -size * .7, 0, -size);
  ctx.quadraticCurveTo(size * 1.15, -size * .45, size * .72, size * .6);
  ctx.quadraticCurveTo(0, size * 1.25, -size, size * .55);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#26324a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  for (let i = -2; i <= 2; i++) {
    ctx.moveTo(-size * .55, i * size * .22);
    ctx.quadraticCurveTo(0, i * size * .12, size * .58, i * size * .28);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.6)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.restore();
}

function scrollItem(ctx, x, y, t, taken) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t / 28) * 3);
  ctx.globalAlpha = taken ? 0.25 : 1;
  ctx.rotate(-0.12);
  ctx.fillStyle = '#f4dfaa';
  ctx.strokeStyle = '#6b4d2e';
  ctx.lineWidth = 2;
  ctx.fillRect(-17, -12, 34, 24);
  ctx.strokeRect(-17, -12, 34, 24);
  ctx.fillStyle = '#c49a5a';
  ctx.fillRect(-20, -14, 6, 28);
  ctx.fillRect(14, -14, 6, 28);
  ctx.strokeStyle = '#8c6a3f';
  ctx.lineWidth = 1.2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(-9, i * 5);
    ctx.lineTo(9, i * 5);
    ctx.stroke();
  }
  ctx.restore();
}

function bambooArch(ctx, x, floorY, t, color) {
  const h = 190;
  ctx.save();
  ctx.strokeStyle = '#4f7d45';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(x - 54, floorY);
  ctx.quadraticCurveTo(x - 54, floorY - h, x, floorY - h - 12);
  ctx.quadraticCurveTo(x + 54, floorY - h, x + 54, floorY);
  ctx.stroke();
  ctx.strokeStyle = '#86b86c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 54, floorY);
  ctx.quadraticCurveTo(x - 54, floorY - h, x, floorY - h - 12);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const sway = Math.sin(t / 34 + i) * 5;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 32 + i * 20, floorY - h + 8);
    ctx.quadraticCurveTo(x - 26 + i * 20 + sway, floorY - h + 44, x - 32 + i * 20 + sway, floorY - h + 82);
    ctx.stroke();
  }
  ctx.restore();
}

function lantern(ctx, x, y, t) {
  const bob = Math.sin(t / 30 + x * .02) * 4;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.strokeStyle = '#5d4932';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -18);
  ctx.stroke();
  ctx.globalAlpha = 0.2;
  ctx.fillStyle = '#ffd36a';
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd36a';
  ctx.strokeStyle = '#5d4932';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 13, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawKiloAscensionWorld(ctx, g, cam, t) {
  if (!active(g)) return;
  const def = g.roomDef;
  const floor = FLOOR - cam.y;
  for (const x of [1500, 3700, 6900]) bambooArch(ctx, x - cam.x, floor, t, '#ff9ea9');
  for (const x of [980, 2280, 4180, 6100, 8040]) lantern(ctx, x - cam.x, 760 - cam.y, t);
  for (const plat of g.platforms || []) {
    if (!plat.kiloLift && !plat.kiloFragile) continue;
    const sx = plat.x - cam.x, sy = plat.y - cam.y;
    ctx.save();
    ctx.globalAlpha = .9;
    ctx.strokeStyle = plat.kiloFragile ? '#ffcf6a' : '#86b86c';
    ctx.lineWidth = 2;
    if (plat.kiloLift) {
      ctx.beginPath();
      ctx.moveTo(sx + 8, sy - 42);
      ctx.lineTo(sx + 8, sy + plat.h + 2);
      ctx.moveTo(sx + plat.w - 8, sy - 42);
      ctx.lineTo(sx + plat.w - 8, sy + plat.h + 2);
      ctx.stroke();
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(sx + 8 + i * (plat.w - 16) / 3, sy - 2);
        ctx.lineTo(sx + 8 + i * (plat.w - 16) / 3, sy + plat.h + 2);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(sx + 8, sy + 4);
      ctx.lineTo(sx + plat.w * .35, sy + plat.h - 2);
      ctx.lineTo(sx + plat.w * .58, sy + 3);
      ctx.stroke();
    }
    ctx.restore();
  }
  // A few small forest musicians react to the beat: purely decorative and deterministic.
  for(const [wx,wy,phase] of [[760,1015,0],[2860,995,1.7],[6240,1000,3.1],[7580,950,4.4]]){
    const sx=wx-cam.x,sy=wy-cam.y+Math.sin(t/19+phase)*3;
    if(sx<-40||sx>(g.viewW||1000)+40)continue;
    ctx.save();ctx.translate(sx,sy);ctx.fillStyle=phase%2?'#f3b7a8':'#d9c59a';ctx.strokeStyle='#3e3140';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.ellipse(0,0,9,7,0,0,TAU);ctx.fill();ctx.stroke();
    ctx.fillStyle='#3e3140';ctx.beginPath();ctx.arc(-3,-1,1,0,TAU);ctx.arc(3,-1,1,0,TAU);ctx.fill();
    ctx.strokeStyle='#fff0bd';ctx.beginPath();ctx.moveTo(8,-4);ctx.quadraticCurveTo(15,-12+Math.sin(t/9+phase)*3,18,-8);ctx.stroke();ctx.restore();
  }
  const saved = savedIds(g);
  for (const conch of def.kiloConches || []) {
    const sx = conch.x - cam.x;
    const sy = conch.y - cam.y;
    if (sx < -60 || sx > (g.viewW || 1000) + 60) continue;
    shell(ctx, sx, sy + Math.sin(t / 24 + conch.index) * 3, 11, '#9be8ff', !saved.includes(conch.id));
    if (!saved.includes(conch.id)) {
      ctx.save();
      ctx.globalAlpha = 0.18 + Math.sin(t / 18 + conch.index) * .05;
      ctx.strokeStyle = '#9be8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 23, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }
  for (const scroll of def.kiloScrolls || []) {
    const sx = scroll.x - cam.x;
    const sy = scroll.y - cam.y;
    if (sx < -60 || sx > (g.viewW || 1000) + 60) continue;
    scrollItem(ctx, sx, sy, t, saved.includes(scroll.id));
  }
  for (const e of eliteEnemies(g)) {
    if (e.x < cam.x - 80 || e.x > cam.x + (g.viewW || 1000) + 80) continue;
    ctx.save();
    ctx.globalAlpha = 0.16 + Math.sin(t / 20 + e.x) * .04;
    ctx.fillStyle = e.roomPersona.kiloElite === 'coro' ? '#ff9ea9' : e.roomPersona.kiloElite === 'directora' ? '#9be8ff' : '#ffcf6a';
    ctx.beginPath();
    ctx.ellipse(e.x + e.w / 2 - cam.x, e.y + e.h / 2 - cam.y, e.w * .9, e.h * .9, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

export function drawKiloAscensionFoe(ctx, e, cam, t) {
  if (!e?.roomPersona?.kiloMiniboss || !e._kiloTambor) return;
  const a = e._kiloTambor;
  const x = e.x + e.w / 2 - cam.x;
  const y = e.y + e.h / 2 - cam.y;
  ctx.save();
  ctx.globalAlpha = a.phase === 'sleep' ? 0.35 : 0.9;
  ctx.strokeStyle = a.round === 2 ? '#ffbf6d' : '#ffd36a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, y, e.w * .62, e.h * .55, 0, 0, TAU);
  ctx.stroke();
  if (a.shield > 0) {
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = '#bcf3ff';
    ctx.lineWidth = 2;
    for (let i = 0; i < a.shield; i++) {
      ctx.beginPath();
      ctx.arc(x, y, e.w * .7 + i * 7, -0.6, 1.9);
      ctx.stroke();
    }
  } else if (a.vulnerable) {
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = '#ffe08a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(x, y, e.w * .72, 0.2, 2.9);
    ctx.stroke();
  }
  // A real drummer silhouette: shell drum, crossed sticks and a coral crest.
  const bob = Math.sin(t / 18) * 3;
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#7d3f32';
  ctx.strokeStyle = '#2c2436';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y - 16 + bob, 19, 12, 0, 0, TAU);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe0a3';
  ctx.beginPath();
  ctx.ellipse(x, y - 18 + bob, 14, 8, 0, 0, TAU);
  ctx.fill();
  ctx.strokeStyle = '#b87743';
  ctx.beginPath();
  ctx.moveTo(x - 16, y - 25 + bob);
  ctx.lineTo(x + 16, y - 10 + bob);
  ctx.moveTo(x + 16, y - 25 + bob);
  ctx.lineTo(x - 16, y - 10 + bob);
  ctx.stroke();
  ctx.fillStyle = a.round === 2 ? '#ff8a6a' : '#ffcf6a';
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 11, y - 30 + bob);
    ctx.lineTo(x + i * 11 - 5, y - 45 + bob);
    ctx.lineTo(x + i * 11 + 6, y - 39 + bob);
    ctx.closePath();
    ctx.fill();
  }
  if (a.breakFlash > 0) {
    ctx.globalAlpha = a.breakFlash / 22;
    ctx.fillStyle = '#bcf3ff';
    ctx.beginPath();
    ctx.arc(x, y, e.w * .85, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

export function drawKiloAscensionFx(ctx, g, cam, t) {
  if (!active(g)) return;
  const s = state(g);
  for (const w of s.waves) {
    const alpha = clamp(w.life / 22, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha * .7;
    ctx.strokeStyle = w.color;
    ctx.lineWidth = w.big ? 6 : 3;
    ctx.beginPath();
    ctx.ellipse(w.x - cam.x, w.y - cam.y, w.r, w.r * .55, 0, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = alpha * .15;
    ctx.fillStyle = w.color;
    ctx.fill();
    ctx.restore();
  }
  const l = s.lOrbit;
  if (l) {
    const reduce = !!g.reduceMotion;
    const phase = reduce ? 0 : l.age * .34;
    const radius = 27 + (l.age <= l.windup ? l.age * 1.8 : Math.sin(l.age * .6) * 3);
    const cx = (l.orbitX ?? playerCenter(g.player).x) - cam.x;
    const cy = (l.orbitY ?? playerCenter(g.player).y) - cam.y;
    ctx.save();
    ctx.globalAlpha = l.age <= l.windup ? .38 + .06 * l.age : .9;
    ctx.strokeStyle = '#9be8ff'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cx, cy, radius, radius * .62, phase * .35, phase, phase + TAU * .86); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const a = phase + i * TAU / 3;
      const ox = cx + Math.cos(a) * radius, oy = cy + Math.sin(a) * radius * .62;
      ctx.fillStyle = i === 0 ? '#fff0a8' : '#9be8ff';
      ctx.beginPath(); ctx.arc(ox, oy, i === 0 ? 5 : 3.5, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  for (let i = 0; i < 10; i++) {
    const x = ((t * .45 + i * 173) % (g.worldW || 9600)) - cam.x;
    const y = 180 + ((i * 97 + Math.sin(t / 40 + i) * 30) % 640) - cam.y;
    ctx.save();
    ctx.globalAlpha = 0.18 + (i % 3) * 0.05;
    ctx.fillStyle = i % 2 ? '#ff9ea9' : '#ffe08a';
    ctx.beginPath();
    ctx.ellipse(x, y, 4, 2, Math.sin(t / 30 + i), 0, TAU);
    ctx.fill();
    ctx.restore();
  }
}

export function drawKiloAscensionPlayer(ctx, p, cam, t, g) {
  if (!active(g) || p.id !== 'kilo' || p.dead) return;
  const s = state(g);
  const x = p.x + p.w / 2 - cam.x;
  const y = p.y + p.h * .42 - cam.y;
  const face = p.facing || 1;
  const sway = Math.sin(t / 11) * 4 + Math.min(12, Math.abs(p.vx || 0) * 1.6);
  ctx.save();
  // Compás scarf: coral on the outside, gold thread on the inside.
  ctx.beginPath();
  ctx.moveTo(x - face * 8, y + 2);
  ctx.quadraticCurveTo(x - face * (26 + sway), y - 6 + Math.sin(t / 9) * 3, x - face * (48 + sway), y + 10 + Math.sin(t / 7) * 5);
  ctx.quadraticCurveTo(x - face * (28 + sway), y + 18, x - face * 10, y + 12);
  ctx.closePath();
  const scarf=['#ff8a8a','#ffd36a','#8fe0dc','#b8e58b','#d8a7ff'][Math.max(0,Math.min(4,Number(p.evo)||0))];
  ctx.fillStyle = scarf;
  ctx.strokeStyle = '#2b2437';
  ctx.lineWidth = 2;
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - face * 12, y + 8);
  ctx.quadraticCurveTo(x - face * (28 + sway), y + 2, x - face * (44 + sway), y + 13);
  ctx.strokeStyle = p.evo>=4?'#f6e9ff':p.evo>=2?'#fff0b8':'#ffe08a';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if(s.echo>0){
    ctx.globalAlpha=.72;ctx.strokeStyle='#ffe08a';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(x,y+8,36,17,Math.sin(t/12)*.16,0,TAU);ctx.stroke();
    for(let i=0;i<3;i++){const a=t/9+i*TAU/3;const nx=x+Math.cos(a)*36,ny=y+8+Math.sin(a)*17;ctx.fillStyle=i===1?'#ff9ea9':'#fff0a8';ctx.beginPath();ctx.ellipse(nx,ny,3,5,a,0,TAU);ctx.fill();}
  }
  // The five earned forms recolor the travel scarf and gain a tiny island-flower pin.
  const form=Math.max(0,Math.min(4,Number(p.evo)||0));
  if(form>=2){
    const petals=form===4?'#f4c7ff':form===3?'#ffe08a':'#ffb4b7';
    ctx.save();ctx.translate(x+face*13,y-11);ctx.globalAlpha=.92;
    for(let i=0;i<5;i++){const a=i*TAU/5+t/90;ctx.fillStyle=petals;ctx.beginPath();ctx.ellipse(Math.cos(a)*4,Math.sin(a)*4,2.7,4.1,a,0,TAU);ctx.fill();}
    ctx.fillStyle='#fff0a8';ctx.beginPath();ctx.arc(0,0,2,0,TAU);ctx.fill();
    if(form===4){ctx.globalAlpha=.38;ctx.strokeStyle='#f4c7ff';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,0,11+Math.sin(t/8),0,TAU);ctx.stroke();}
    ctx.restore();
  }
  // A tiny compás halo only when the combo is alive.
  if (s.combo > 0 || s.finisherReady) {
    const r = 28 + Math.min(3, s.combo) * 5 + Math.sin(t / 8) * 2;
    ctx.globalAlpha = .28 + Math.min(.3, s.combo * .06);
    ctx.strokeStyle = s.finisherReady ? '#ffe08a' : '#9be8ff';
    ctx.lineWidth = s.finisherReady ? 3 : 2;
    ctx.beginPath();
    ctx.arc(x, y + 8, r, 0, TAU);
    ctx.stroke();
    for (let i = 0; i < Math.min(5, s.combo); i++) {
      const a = t / 22 + i * TAU / Math.max(1, Math.min(5, s.combo));
      const nx = x + Math.cos(a) * (r + 10);
      const ny = y + 8 + Math.sin(a) * (r + 10);
      ctx.globalAlpha = .75;
      ctx.fillStyle = i % 2 ? '#ff9ea9' : '#ffe08a';
      ctx.beginPath();
      ctx.ellipse(nx, ny, 3.5, 2, a, 0, TAU);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawKiloAscensionHud(ctx, g, W, H) {
  if (!active(g)) return;
  const s = state(g);
  const prog = kiloAscensionProgress(g);
  const x = 22;
  const y = H - 108;
  ctx.save();
  ctx.fillStyle = 'rgba(12,20,28,.72)';
  ctx.strokeStyle = 'rgba(255,224,138,.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect?.(x, y, 236, 78, 12);
  if (!ctx.roundRect) ctx.rect(x, y, 236, 78);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe08a';
  ctx.font = '700 13px Fredoka, sans-serif';
  ctx.fillText('COMPÁS DE KILO', x + 14, y + 20);
  ctx.fillStyle = '#eaf7ff';
  ctx.font = '600 12px Fredoka, sans-serif';
  ctx.fillText('x' + Math.max(1, s.combo) + (s.finisherReady ? '  ·  I LISTO' : ''), x + 14, y + 40);
  ctx.fillStyle = '#9be8ff';
  ctx.fillText('◈ ' + prog.conches + '/' + KILO_CONCH_COUNT + ' conchas', x + 14, y + 60);
  ctx.fillStyle = '#ffcf6a';
  ctx.fillText('✦ ' + prog.scrolls + '/' + KILO_SCROLL_COUNT + ' partituras', x + 124, y + 60);
  if(s.scrollCard){
    const cardW=Math.min(390,W-36),cardX=(W-cardW)/2,cardY=H-188;
    ctx.fillStyle='rgba(16,24,38,.92)';ctx.strokeStyle='#ffe08a';ctx.lineWidth=2;
    ctx.beginPath();ctx.roundRect?.(cardX,cardY,cardW,68,12);if(!ctx.roundRect)ctx.rect(cardX,cardY,cardW,68);ctx.fill();ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle='#ffe08a';ctx.font='700 13px Fredoka, sans-serif';ctx.fillText(s.scrollCard.label,cardX+cardW/2,cardY+22);
    ctx.fillStyle='#f3f5ed';ctx.font='500 11px Fredoka, sans-serif';ctx.fillText(s.scrollCard.text,cardX+cardW/2,cardY+45);
  }
  ctx.restore();
}


// Camera-safe cinematic pass: restrained letterbox cards + the visible Calypso ring.
export function drawKiloAscensionCinematic(ctx, g, W, H, t) {
  if (!active(g)) return;
  const s = state(g), e = miniboss(g), reduce = !!g.reduceMotion;
  const banner = (title, subtitle, tint='#ffd36a', progress=1) => {
    const alpha = Math.min(1, progress < 1 ? progress : 1);
    ctx.save(); ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(12,18,32,.82)';
    ctx.fillRect(0, 0, W, Math.max(54,H*.105)); ctx.fillRect(0,H-Math.max(48,H*.085),W,Math.max(48,H*.085));
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=tint;
    ctx.font=`800 ${Math.max(18,Math.min(28,W*.026))}px Fredoka, sans-serif`;
    ctx.fillText(title,W/2,H*.045); ctx.fillStyle='#f4f5e9';
    ctx.font=`600 ${Math.max(12,Math.min(16,W*.014))}px Fredoka, sans-serif`;
    ctx.fillText(subtitle,W/2,H-Math.max(24,H*.043)); ctx.restore();
  };
  if(e?._kiloTambor?.phase==='intro') banner('EL VADO SE QUEDA EN SILENCIO','Un redoble despierta al Cangrejo Tamborilero','#ffe08a',Math.min(1,(66-e._kiloTambor.timer)/10));
  else if(s.secondCine>0) banner('SEGUNDO COMPÁS','¡Se ha enfadado! Rompe la nueva coraza con L o I.','#ffbf6d',Math.min(1,s.secondCine/12));
  else if(s.victoryCine>0) banner('¡EL VADO VUELVE A CANTAR!','El Tamborilero te deja una concha… y pide clases de ukulele.','#9be8ff',Math.min(1,s.victoryCine/12));
  if(s.iCine>0&&s.iCenter){
    const c=s.iCenter, p=g.player, x=p.x+p.w/2-g.cam.x, y=p.y+p.h*.42-g.cam.y;
    const age=1-s.iCine/(c.big?42:30), ease=1-Math.pow(1-age,3), radius=(c.big?Math.max(W,H)*.56:Math.max(W,H)*.34)*ease;
    ctx.save(); ctx.globalAlpha=reduce?.42:.82; ctx.translate(x,y);
    for(let n=0;n<(c.big?3:2);n++){ctx.strokeStyle=n%2?'#9be8ff':'#ffe08a';ctx.lineWidth=n===0?4:2;ctx.beginPath();ctx.arc(0,0,radius*(.58+n*.2),t*.025+n*1.8,t*.025+n*1.8+Math.PI*1.45);ctx.stroke();}
    ctx.globalAlpha=reduce?.18:.34;ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(0,0,Math.max(2,radius*.42),0,TAU);ctx.fill();
    ctx.restore();
    if(c.big) banner('¡GRAN CALIPSO!','Una nota, tres olas y cero cangrejos con ritmo.', '#ffe08a', Math.min(1,s.iCine/8));
  }
}
