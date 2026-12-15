import {
  ActNumber,
  BadnikDef,
  BossState,
  BossVariant,
  CheckpointDef,
  DashPadDef,
  LoopDef,
  MonitorDef,
  MovingPlatform,
  RingDef,
  SolidWall,
  SpikeDef,
  SpringDef,
  TerrainSpan,
  ZoneId,
  ZoneLevel,
  ZoneTheme,
} from './types';

export const ZONE_THEMES: Record<ZoneId, ZoneTheme> = {
  'emerald-coast': {
    id: 'emerald-coast',
    name: 'Emerald Coast',
    subtitle: 'Checkered cliffs, palm avenues, and ocean loops',
    parTimeSec: 65,
    artworkPath: '/src/assets/images/zone_emerald_coast_1797310246040.jpg',
    emeraldName: 'Green Chaos Emerald',
    emeraldColor: '#10B981',
    skyTop: '#0284C7',
    skyBottom: '#BAE6FD',
    accentColor: '#10B981',
    groundFill: '#854D0E',
    groundAlt: '#A16207',
    topTrim: '#22C55E',
    topTrimDark: '#15803D',
    waterColor: '#0EA5E9',
    bgHillFar: '#0369A1',
    bgHillNear: '#15803D',
  },
  'sunset-canyon': {
    id: 'sunset-canyon',
    name: 'Sunset Canyon',
    subtitle: 'Steep sandstone mesas, spring chasms, and twin loops',
    parTimeSec: 75,
    artworkPath: '/src/assets/images/zone_sunset_canyon_1797310247710.jpg',
    emeraldName: 'Amber Chaos Emerald',
    emeraldColor: '#FACC15',
    skyTop: '#4C1D95',
    skyBottom: '#FB923C',
    accentColor: '#F59E0B',
    groundFill: '#7C2D12',
    groundAlt: '#9A3412',
    topTrim: '#F59E0B',
    topTrimDark: '#D97706',
    waterColor: '#38BDF8',
    bgHillFar: '#6D28D9',
    bgHillNear: '#9A3412',
  },
  'starlight-foundry': {
    id: 'starlight-foundry',
    name: 'Starlight Foundry',
    subtitle: 'Midnight viaducts, boost pads, and neon skylines',
    parTimeSec: 80,
    artworkPath: '/src/assets/images/zone_starlight_foundry_1797310247446.jpg',
    emeraldName: 'Cyan Chaos Emerald',
    emeraldColor: '#38BDF8',
    skyTop: '#0F172A',
    skyBottom: '#312E81',
    accentColor: '#38BDF8',
    groundFill: '#1E293B',
    groundAlt: '#334155',
    topTrim: '#38BDF8',
    topTrimDark: '#0284C7',
    waterColor: '#1E1B4B',
    bgHillFar: '#1E1B4B',
    bgHillNear: '#334155',
  },
  'glacier-peaks': {
    id: 'glacier-peaks',
    name: 'Glacier Peaks',
    subtitle: 'Aurora summits, crystal slopes, and frozen half-pipes',
    parTimeSec: 78,
    artworkPath: '/src/assets/images/zone_glacier_peaks_1797311486727.jpg',
    emeraldName: 'White Chaos Emerald',
    emeraldColor: '#E2E8F0',
    skyTop: '#082F49',
    skyBottom: '#67E8F9',
    accentColor: '#E2E8F0',
    groundFill: '#1E3A8A',
    groundAlt: '#1D4ED8',
    topTrim: '#BAE6FD',
    topTrimDark: '#38BDF8',
    waterColor: '#0EA5E9',
    bgHillFar: '#0C4A6E',
    bgHillNear: '#0284C7',
  },
  'mystic-canopy': {
    id: 'mystic-canopy',
    name: 'Mystic Canopy',
    subtitle: 'Ancient moss ruins, giant vine bridges, and firefly glades',
    parTimeSec: 82,
    artworkPath: '/src/assets/images/zone_mystic_canopy_1797311487774.jpg',
    emeraldName: 'Purple Chaos Emerald',
    emeraldColor: '#A855F7',
    skyTop: '#1E1B4B',
    skyBottom: '#065F46',
    accentColor: '#A855F7',
    groundFill: '#3F2E1E',
    groundAlt: '#57412B',
    topTrim: '#4ADE80',
    topTrimDark: '#16A34A',
    waterColor: '#10B981',
    bgHillFar: '#064E3B',
    bgHillNear: '#14532D',
  },
  'magma-core': {
    id: 'magma-core',
    name: 'Magma Core',
    subtitle: 'Volcanic obsidian bridges, lava geysers, and molten shafts',
    parTimeSec: 85,
    artworkPath: '/src/assets/images/zone_magma_core_1797311488447.jpg',
    emeraldName: 'Red Chaos Emerald',
    emeraldColor: '#EF4444',
    skyTop: '#1C0A0A',
    skyBottom: '#991B1B',
    accentColor: '#EF4444',
    groundFill: '#292524',
    groundAlt: '#44403C',
    topTrim: '#F97316',
    topTrimDark: '#C2410C',
    waterColor: '#EA580C',
    bgHillFar: '#450A0A',
    bgHillNear: '#7C2D12',
  },
  'orbital-colony': {
    id: 'orbital-colony',
    name: 'Orbital Colony',
    subtitle: 'High-orbit spacewalk catwalks, triple loops, and starlight rails',
    parTimeSec: 90,
    artworkPath: '/src/assets/images/zone_orbital_colony_1797311489031.jpg',
    emeraldName: 'Blue Chaos Emerald',
    emeraldColor: '#3B82F6',
    skyTop: '#020617',
    skyBottom: '#1E1B4B',
    accentColor: '#3B82F6',
    groundFill: '#0F172A',
    groundAlt: '#1E293B',
    topTrim: '#60A5FA',
    topTrimDark: '#2563EB',
    waterColor: '#1D4ED8',
    bgHillFar: '#0F172A',
    bgHillNear: '#1E3A8A',
  },
};

function makeRingLine(
  rings: RingDef[],
  nextId: { val: number },
  startX: number,
  startY: number,
  count: number,
  dx: number,
  dy: number
) {
  for (let i = 0; i < count; i++) {
    rings.push({
      id: nextId.val++,
      x: startX + i * dx,
      y: startY + i * dy,
      collected: false,
    });
  }
}

function makeRingArc(
  rings: RingDef[],
  nextId: { val: number },
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number,
  count: number
) {
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const a = startAngle + (endAngle - startAngle) * t;
    rings.push({
      id: nextId.val++,
      x: cx + Math.cos(a) * r,
      y: cy + Math.sin(a) * r,
      collected: false,
    });
  }
}

function makeLoopRings(rings: RingDef[], nextId: { val: number }, loop: LoopDef) {
  makeRingArc(rings, nextId, loop.cx, loop.cy, loop.radius - 30, -Math.PI * 0.9, -Math.PI * 0.1, 7);
}

export function evaluateSpan(span: TerrainSpan, x: number): { y: number; slope: number } {
  const dx = span.x2 - span.x1;
  if (dx <= 0.001) return { y: span.y1, slope: 0 };
  const t = Math.max(0, Math.min(1, (x - span.x1) / dx));
  const dy = span.y2 - span.y1;

  if (span.curve === 'sine') {
    const y = span.y1 + dy * 0.5 * (1 - Math.cos(Math.PI * t));
    const dydx = ((dy * 0.5 * Math.PI) / dx) * Math.sin(Math.PI * t);
    return { y, slope: Math.atan(dydx) };
  }

  if (span.curve === 'concave') {
    const y = span.y1 + dy * (t * t);
    const dydx = (2 * dy * t) / dx;
    return { y, slope: Math.atan(dydx) };
  }

  const y = span.y1 + dy * t;
  const dydx = dy / dx;
  return { y, slope: Math.atan(dydx) };
}

function buildEmeraldCoast(act: ActNumber): ZoneLevel {
  if (act === 3) {
    return buildBossStage('emerald-coast', 'wrecking-ball', 'Egg Wrecking Ball', 'bubble-shield');
  }

  const rings: RingDef[] = [];
  const nextId = { val: 1 };
  const isAct2 = act === 2;

  const spans: TerrainSpan[] = [
    { x1: 0, y1: 440, x2: 680, y2: 440, curve: 'linear', style: 'ground' },
    { x1: 680, y1: 440, x2: 960, y2: 490, curve: 'sine', style: 'ground' },
    { x1: 960, y1: 490, x2: 1240, y2: 410, curve: 'sine', style: 'ground' },
    { x1: 1240, y1: 410, x2: 1620, y2: 500, curve: 'sine', style: 'ground' },
    { x1: 1620, y1: 500, x2: 2400, y2: 500, curve: 'linear', style: 'ground' },
    { x1: 1460, y1: 270, x2: 1940, y2: 270, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 2040, y1: 240, x2: 2480, y2: 260, curve: 'sine', oneWay: true, style: 'bridge' },
    { x1: 2400, y1: 500, x2: 2650, y2: 460, curve: 'sine', style: 'ground' },
    { x1: 2650, y1: 460, x2: 3120, y2: 460, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 3120, y1: 460, x2: 3680, y2: 460, curve: 'linear', style: 'ground' },
    { x1: 3680, y1: 460, x2: 4050, y2: 360, curve: 'sine', style: 'ground' },
    { x1: 4050, y1: 360, x2: 4550, y2: 360, curve: 'linear', style: 'ground' },
    { x1: 4180, y1: 210, x2: 4580, y2: 210, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 4550, y1: 360, x2: 5050, y2: 510, curve: 'sine', style: 'ground' },
    { x1: 5050, y1: 510, x2: 5900, y2: 510, curve: 'linear', style: 'ground' },
    { x1: 5900, y1: 510, x2: 6320, y2: 430, curve: 'sine', style: 'ground' },
    { x1: 6320, y1: 430, x2: 7200, y2: 430, curve: 'linear', style: 'ground' },
  ];

  const loops: LoopDef[] = isAct2
    ? [
        { cx: 2000, cy: 365, radius: 135 },
        { cx: 3400, cy: 325, radius: 135 },
        { cx: 5480, cy: 375, radius: 135 },
      ]
    : [
        { cx: 2000, cy: 365, radius: 135 },
        { cx: 5480, cy: 375, radius: 135 },
      ];

  makeRingLine(rings, nextId, 260, 405, 5, 42, 0);
  makeRingLine(rings, nextId, 740, 425, 4, 48, 12);
  makeRingLine(rings, nextId, 1340, 405, 5, 48, 18);
  loops.forEach((l) => makeLoopRings(rings, nextId, l));
  makeRingLine(rings, nextId, 1540, 235, 6, 55, 0);
  makeRingLine(rings, nextId, 2120, 210, 5, 60, 4);
  makeRingArc(rings, nextId, 2885, 440, 80, -Math.PI * 0.85, -Math.PI * 0.15, 5);
  makeRingLine(rings, nextId, 3780, 385, 5, 50, -14);
  makeRingLine(rings, nextId, 4240, 175, 5, 55, 0);
  makeRingLine(rings, nextId, 4660, 360, 6, 55, 22);
  makeRingLine(rings, nextId, 6420, 395, 6, 45, 0);

  const walls: SolidWall[] = [
    { x: 3420, y: 310, w: 60, h: 150, style: 'earth' },
    { x: 5980, y: 400, w: 70, h: 80, style: 'earth' },
  ];

  const movingPlatforms: MovingPlatform[] = [
    { id: 'ec-mp1', x: 3540, y: 300, w: 110, h: 20, axis: 'y', range: 70, speed: isAct2 ? 0.042 : 0.03, phase: 0 },
  ];

  const springs: SpringDef[] = [
    { x: 1380, y: 422, color: 'yellow', dir: 'up', compressTimer: 0 },
    { x: 2530, y: 472, color: 'red', dir: 'up-right', compressTimer: 0 },
    { x: 3340, y: 446, color: 'yellow', dir: 'up', compressTimer: 0 },
    { x: 4490, y: 346, color: 'yellow', dir: 'up', compressTimer: 0 },
  ];

  const dashPads: DashPadDef[] = isAct2
    ? [
        { x: 480, y: 436, dir: 1 },
        { x: 1700, y: 496, dir: 1 },
        { x: 3180, y: 456, dir: 1 },
        { x: 5160, y: 506, dir: 1 },
      ]
    : [
        { x: 1700, y: 496, dir: 1 },
        { x: 5160, y: 506, dir: 1 },
      ];

  const spikes: SpikeDef[] = isAct2
    ? [
        { x: 2300, y: 486, count: 3 },
        { x: 3210, y: 446, count: 3 },
        { x: 6150, y: 452, count: 3 },
      ]
    : [
        { x: 3210, y: 446, count: 3 },
        { x: 6150, y: 452, count: 3 },
      ];

  const monitors: MonitorDef[] = [
    { id: 1, x: 540, y: 420, type: 'rings', broken: false },
    { id: 2, x: 1760, y: 250, type: 'bubble-shield', broken: false },
    { id: 3, x: 3450, y: 290, type: 'speed', broken: false },
    { id: 4, x: 4380, y: 190, type: 'lightning-shield', broken: false },
    { id: 5, x: 5800, y: 490, type: 'rings', broken: false },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 4100, y: 360, activated: false, spinTimer: 0 },
  ];

  const badniks: BadnikDef[] = [
    { id: 1, type: 'motobug', x: 580, y: 440, startX: 580, startY: 440, minX: 430, maxX: 660, vx: isAct2 ? -1.5 : -1.1, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 2, type: 'buzzbomber', x: 1120, y: 330, startX: 1120, startY: 330, minX: 980, maxX: 1260, vx: isAct2 ? 1.8 : 1.4, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 3, type: 'chopper', x: 2880, y: 520, startX: 2880, startY: 520, minX: 2880, maxX: 2880, vx: 0, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 4, type: 'motobug', x: 3560, y: 460, startX: 3560, startY: 460, minX: 3490, maxX: 3660, vx: -1.3, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 5, type: 'buzzbomber', x: 4360, y: 280, startX: 4360, startY: 280, minX: 4160, maxX: 4520, vx: -1.6, vy: 0, dir: -1, phase: 1.5, alive: true },
    { id: 6, type: 'motobug', x: 6480, y: 430, startX: 6480, startY: 430, minX: 6350, maxX: 6650, vx: -1.4, vy: 0, dir: -1, phase: 0, alive: true },
  ];

  const decorations: ZoneLevel['decorations'] = [
    { x: 140, y: 440, kind: 'palm', h: 125 },
    { x: 320, y: 440, kind: 'flower' },
    { x: 480, y: 440, kind: 'totem' },
    { x: 650, y: 440, kind: 'palm', h: 110 },
    { x: 1680, y: 500, kind: 'palm', h: 130 },
    { x: 2320, y: 500, kind: 'flower' },
    { x: 2740, y: 495, kind: 'waterfall', h: 180 },
    { x: 3180, y: 460, kind: 'palm', h: 120 },
    { x: 4080, y: 360, kind: 'totem' },
    { x: 4280, y: 360, kind: 'palm', h: 135 },
    { x: 5100, y: 510, kind: 'flower' },
    { x: 5840, y: 510, kind: 'palm', h: 125 },
    { x: 6600, y: 430, kind: 'palm', h: 130 },
  ];

  return {
    theme: ZONE_THEMES['emerald-coast'],
    act,
    width: 7200,
    pitY: 700,
    spawnX: 120,
    spawnY: 400,
    goalX: 6880,
    goalY: 430,
    hasBoss: false,
    boss: null,
    spans,
    walls,
    movingPlatforms,
    loops,
    rings,
    springs,
    dashPads,
    spikes,
    monitors,
    checkpoints,
    badniks,
    decorations,
  };
}

function buildSunsetCanyon(act: ActNumber): ZoneLevel {
  if (act === 3) {
    return buildBossStage('sunset-canyon', 'drill-hopper', 'Egg Drill Hopper', 'fire-shield');
  }

  const isAct2 = act === 2;
  const rings: RingDef[] = [];
  const nextId = { val: 1 };

  const spans: TerrainSpan[] = [
    { x1: 0, y1: 300, x2: 460, y2: 300, curve: 'linear', style: 'ground' },
    { x1: 460, y1: 300, x2: 1020, y2: 500, curve: 'sine', style: 'ground' },
    { x1: 1020, y1: 500, x2: 1850, y2: 500, curve: 'linear', style: 'ground' },
    { x1: 1990, y1: 440, x2: 2230, y2: 440, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 2370, y1: 370, x2: 2640, y2: 370, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 1850, y1: 560, x2: 2720, y2: 560, curve: 'linear', style: 'ground' },
    { x1: 2720, y1: 560, x2: 3120, y2: 430, curve: 'sine', style: 'ground' },
    { x1: 3120, y1: 430, x2: 3820, y2: 430, curve: 'linear', style: 'ground' },
    { x1: 3250, y1: 250, x2: 3880, y2: 250, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 3820, y1: 430, x2: 4400, y2: 430, curve: 'linear', style: 'ground' },
    { x1: 4400, y1: 430, x2: 4860, y2: 520, curve: 'sine', style: 'ground' },
    { x1: 4860, y1: 520, x2: 6320, y2: 520, curve: 'linear', style: 'ground' },
    { x1: 6460, y1: 460, x2: 6760, y2: 460, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 6900, y1: 430, x2: 7900, y2: 430, curve: 'linear', style: 'ground' },
  ];

  const loops: LoopDef[] = [
    { cx: 1450, cy: 365, radius: 135 },
    { cx: 5360, cy: 385, radius: 135 },
    { cx: 5900, cy: 385, radius: 135 },
  ];

  makeRingLine(rings, nextId, 240, 265, 4, 44, 0);
  makeRingLine(rings, nextId, 560, 310, 6, 65, 24);
  loops.forEach((l) => makeLoopRings(rings, nextId, l));
  makeRingArc(rings, nextId, 1920, 390, 70, -Math.PI * 0.8, -Math.PI * 0.2, 4);
  makeRingArc(rings, nextId, 2300, 330, 70, -Math.PI * 0.8, -Math.PI * 0.2, 4);
  makeRingLine(rings, nextId, 3340, 215, 6, 60, 0);
  makeRingLine(rings, nextId, 4480, 415, 5, 55, 14);
  makeRingLine(rings, nextId, 6510, 425, 5, 48, 0);
  makeRingLine(rings, nextId, 7100, 395, 6, 48, 0);

  const walls: SolidWall[] = [
    { x: 2680, y: 410, w: 60, h: 150, style: 'stone' },
    { x: 6260, y: 390, w: 70, h: 130, style: 'stone' },
  ];

  const movingPlatforms: MovingPlatform[] = [
    { id: 'sc-mp1', x: 3060, y: 320, w: 110, h: 20, axis: 'y', range: 70, speed: isAct2 ? 0.045 : 0.035, phase: 0 },
    { id: 'sc-mp2', x: 6350, y: 450, w: 100, h: 20, axis: 'x', range: 60, speed: isAct2 ? 0.04 : 0.03, phase: 1.2 },
  ];

  const springs: SpringDef[] = [
    { x: 1920, y: 546, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 2180, y: 426, color: 'yellow', dir: 'up-right', compressTimer: 0 },
    { x: 2560, y: 546, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 3170, y: 416, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 6200, y: 506, color: 'red', dir: 'up-right', compressTimer: 0 },
  ];

  const dashPads: DashPadDef[] = isAct2
    ? [
        { x: 320, y: 296, dir: 1 },
        { x: 1120, y: 496, dir: 1 },
        { x: 4960, y: 516, dir: 1 },
        { x: 5620, y: 516, dir: 1 },
      ]
    : [
        { x: 1120, y: 496, dir: 1 },
        { x: 4960, y: 516, dir: 1 },
        { x: 5620, y: 516, dir: 1 },
      ];

  const spikes: SpikeDef[] = [
    { x: 2220, y: 546, count: 4 },
    { x: 3560, y: 416, count: 3 },
    { x: 7340, y: 416, count: 3 },
  ];

  const monitors: MonitorDef[] = [
    { id: 1, x: 390, y: 280, type: 'speed', broken: false },
    { id: 2, x: 2490, y: 350, type: 'fire-shield', broken: false },
    { id: 3, x: 3740, y: 230, type: 'invincible', broken: false },
    { id: 4, x: 4250, y: 410, type: 'rings', broken: false },
    { id: 5, x: 6620, y: 440, type: 'life', broken: false },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 3980, y: 430, activated: false, spinTimer: 0 },
  ];

  const badniks: BadnikDef[] = [
    { id: 1, type: 'motobug', x: 1720, y: 500, startX: 1720, startY: 500, minX: 1620, maxX: 1830, vx: isAct2 ? -1.7 : -1.3, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 2, type: 'buzzbomber', x: 2280, y: 290, startX: 2280, startY: 290, minX: 2050, maxX: 2560, vx: isAct2 ? 2.1 : 1.7, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 3, type: 'chopper', x: 2860, y: 550, startX: 2860, startY: 550, minX: 2860, maxX: 2860, vx: 0, vy: 0, dir: 1, phase: 0.7, alive: true },
    { id: 4, type: 'motobug', x: 3360, y: 430, startX: 3360, startY: 430, minX: 3260, maxX: 3510, vx: 1.4, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 5, type: 'buzzbomber', x: 4720, y: 350, startX: 4720, startY: 350, minX: 4460, maxX: 4920, vx: -1.8, vy: 0, dir: -1, phase: 2.0, alive: true },
    { id: 6, type: 'chopper', x: 6410, y: 560, startX: 6410, startY: 560, minX: 6410, maxX: 6410, vx: 0, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 7, type: 'motobug', x: 7160, y: 430, startX: 7160, startY: 430, minX: 6960, maxX: 7280, vx: -1.5, vy: 0, dir: -1, phase: 0, alive: true },
  ];

  const decorations: ZoneLevel['decorations'] = [
    { x: 180, y: 300, kind: 'cactus' },
    { x: 420, y: 300, kind: 'pillar' },
    { x: 1180, y: 500, kind: 'cactus' },
    { x: 2450, y: 560, kind: 'waterfall', h: 170 },
    { x: 3420, y: 430, kind: 'cactus' },
    { x: 4050, y: 430, kind: 'pillar' },
    { x: 5050, y: 520, kind: 'cactus' },
    { x: 7020, y: 430, kind: 'pillar' },
  ];

  return {
    theme: ZONE_THEMES['sunset-canyon'],
    act,
    width: 7900,
    pitY: 710,
    spawnX: 110,
    spawnY: 260,
    goalX: 7600,
    goalY: 430,
    hasBoss: false,
    boss: null,
    spans,
    walls,
    movingPlatforms,
    loops,
    rings,
    springs,
    dashPads,
    spikes,
    monitors,
    checkpoints,
    badniks,
    decorations,
  };
}

function buildStarlightFoundry(act: ActNumber): ZoneLevel {
  if (act === 3) {
    return buildBossStage('starlight-foundry', 'laser-cruiser', 'Egg Laser Cruiser', 'lightning-shield');
  }

  const isAct2 = act === 2;
  const rings: RingDef[] = [];
  const nextId = { val: 1 };

  const spans: TerrainSpan[] = [
    { x1: 0, y1: 380, x2: 520, y2: 380, curve: 'linear', style: 'steel' },
    { x1: 520, y1: 380, x2: 1080, y2: 500, curve: 'sine', style: 'steel' },
    { x1: 1080, y1: 500, x2: 2100, y2: 500, curve: 'linear', style: 'steel' },
    { x1: 1180, y1: 240, x2: 2050, y2: 240, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 2560, y1: 420, x2: 3120, y2: 420, curve: 'linear', style: 'steel' },
    { x1: 3120, y1: 420, x2: 3560, y2: 510, curve: 'concave', style: 'steel' },
    { x1: 3560, y1: 510, x2: 4040, y2: 390, curve: 'sine', style: 'steel' },
    { x1: 4040, y1: 390, x2: 4650, y2: 390, curve: 'linear', style: 'steel' },
    { x1: 4650, y1: 220, x2: 5350, y2: 220, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 4650, y1: 390, x2: 5100, y2: 515, curve: 'sine', style: 'steel' },
    { x1: 5100, y1: 515, x2: 6700, y2: 515, curve: 'linear', style: 'steel' },
    { x1: 7160, y1: 430, x2: 8500, y2: 430, curve: 'linear', style: 'steel' },
  ];

  const loops: LoopDef[] = [
    { cx: 1680, cy: 365, radius: 135 },
    { cx: 5620, cy: 380, radius: 135 },
    { cx: 6220, cy: 380, radius: 135 },
  ];

  makeRingLine(rings, nextId, 240, 345, 5, 44, 0);
  makeRingLine(rings, nextId, 1300, 205, 8, 65, 0);
  loops.forEach((l) => makeLoopRings(rings, nextId, l));
  makeRingLine(rings, nextId, 2660, 385, 6, 60, 0);
  makeRingLine(rings, nextId, 3300, 445, 5, 65, 8);
  makeRingLine(rings, nextId, 4760, 185, 7, 65, 0);
  makeRingLine(rings, nextId, 7280, 395, 7, 50, 0);

  const walls: SolidWall[] = [
    { x: 2940, y: 270, w: 60, h: 150, style: 'steel' },
    { x: 6640, y: 385, w: 70, h: 130, style: 'steel' },
  ];

  const movingPlatforms: MovingPlatform[] = [
    { id: 'sf-mp1', x: 2220, y: 450, w: 120, h: 20, axis: 'x', range: 90, speed: isAct2 ? 0.042 : 0.032, phase: 0 },
    { id: 'sf-mp2', x: 2440, y: 390, w: 110, h: 20, axis: 'y', range: 70, speed: isAct2 ? 0.045 : 0.038, phase: 1.5 },
    { id: 'sf-mp3', x: 6840, y: 450, w: 120, h: 20, axis: 'x', range: 110, speed: isAct2 ? 0.044 : 0.036, phase: 0.4 },
    { id: 'sf-mp4', x: 7040, y: 410, w: 100, h: 20, axis: 'y', range: 65, speed: 0.04, phase: 2.1 },
  ];

  const springs: SpringDef[] = [
    { x: 1120, y: 486, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 2040, y: 486, color: 'red', dir: 'up-right', compressTimer: 0 },
    { x: 4580, y: 376, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 6560, y: 501, color: 'red', dir: 'up-right', compressTimer: 0 },
  ];

  const dashPads: DashPadDef[] = [
    { x: 1240, y: 496, dir: 1 },
    { x: 5220, y: 511, dir: 1 },
    { x: 5880, y: 511, dir: 1 },
    { x: 7340, y: 426, dir: 1 },
  ];

  const spikes: SpikeDef[] = [
    { x: 2740, y: 406, count: 3 },
    { x: 3500, y: 496, count: 4 },
    { x: 7620, y: 416, count: 4 },
  ];

  const monitors: MonitorDef[] = [
    { id: 1, x: 450, y: 360, type: 'lightning-shield', broken: false },
    { id: 2, x: 1850, y: 220, type: 'speed', broken: false },
    { id: 3, x: 3040, y: 400, type: 'rings', broken: false },
    { id: 4, x: 5220, y: 200, type: 'invincible', broken: false },
    { id: 5, x: 6480, y: 495, type: 'fire-shield', broken: false },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 4260, y: 390, activated: false, spinTimer: 0 },
  ];

  const badniks: BadnikDef[] = [
    { id: 1, type: 'motobug', x: 1380, y: 500, startX: 1380, startY: 500, minX: 1280, maxX: 1520, vx: -1.5, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 2, type: 'buzzbomber', x: 2340, y: 310, startX: 2340, startY: 310, minX: 2150, maxX: 2540, vx: 1.9, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 3, type: 'motobug', x: 3880, y: 410, startX: 3880, startY: 410, minX: 3740, maxX: 4020, vx: -1.5, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 4, type: 'buzzbomber', x: 5000, y: 290, startX: 5000, startY: 290, minX: 4720, maxX: 5260, vx: 2.0, vy: 0, dir: 1, phase: 1.0, alive: true },
    { id: 5, type: 'buzzbomber', x: 6900, y: 310, startX: 6900, startY: 310, minX: 6740, maxX: 7100, vx: -1.8, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 6, type: 'motobug', x: 7850, y: 430, startX: 7850, startY: 430, minX: 7740, maxX: 8040, vx: -1.6, vy: 0, dir: -1, phase: 0, alive: true },
  ];

  const decorations: ZoneLevel['decorations'] = [
    { x: 180, y: 380, kind: 'lamp' },
    { x: 480, y: 380, kind: 'lamp' },
    { x: 1200, y: 500, kind: 'lamp' },
    { x: 2640, y: 420, kind: 'lamp' },
    { x: 4140, y: 390, kind: 'lamp' },
    { x: 5180, y: 515, kind: 'lamp' },
    { x: 7240, y: 430, kind: 'lamp' },
    { x: 8080, y: 430, kind: 'lamp' },
  ];

  return {
    theme: ZONE_THEMES['starlight-foundry'],
    act,
    width: 8500,
    pitY: 710,
    spawnX: 110,
    spawnY: 340,
    goalX: 8200,
    goalY: 430,
    hasBoss: false,
    boss: null,
    spans,
    walls,
    movingPlatforms,
    loops,
    rings,
    springs,
    dashPads,
    spikes,
    monitors,
    checkpoints,
    badniks,
    decorations,
  };
}

function buildGlacierPeaks(act: ActNumber): ZoneLevel {
  if (act === 3) {
    return buildBossStage('glacier-peaks', 'frost-crusher', 'Egg Frost Crusher', 'fire-shield');
  }

  const isAct2 = act === 2;
  const rings: RingDef[] = [];
  const nextId = { val: 1 };

  const spans: TerrainSpan[] = [
    { x1: 0, y1: 280, x2: 450, y2: 280, curve: 'linear', style: 'ground' },
    { x1: 450, y1: 280, x2: 1120, y2: 505, curve: 'concave', style: 'ground' },
    { x1: 1120, y1: 505, x2: 2320, y2: 505, curve: 'linear', style: 'ground' },
    { x1: 1280, y1: 255, x2: 1920, y2: 255, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 2320, y1: 505, x2: 2740, y2: 420, curve: 'sine', style: 'ground' },
    { x1: 2880, y1: 380, x2: 3200, y2: 380, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 3340, y1: 450, x2: 4350, y2: 450, curve: 'linear', style: 'ground' },
    { x1: 4350, y1: 450, x2: 4860, y2: 530, curve: 'sine', style: 'ground' },
    { x1: 4860, y1: 530, x2: 6180, y2: 530, curve: 'linear', style: 'ground' },
    { x1: 5260, y1: 270, x2: 5980, y2: 270, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 6340, y1: 450, x2: 6700, y2: 450, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 6850, y1: 430, x2: 8100, y2: 430, curve: 'linear', style: 'ground' },
  ];

  const loops: LoopDef[] = isAct2
    ? [
        { cx: 1750, cy: 370, radius: 135 },
        { cx: 3860, cy: 315, radius: 135 },
        { cx: 5620, cy: 395, radius: 135 },
      ]
    : [
        { cx: 1750, cy: 370, radius: 135 },
        { cx: 5620, cy: 395, radius: 135 },
      ];

  makeRingLine(rings, nextId, 200, 245, 5, 44, 0);
  makeRingLine(rings, nextId, 580, 315, 6, 70, 24);
  loops.forEach((l) => makeLoopRings(rings, nextId, l));
  makeRingLine(rings, nextId, 1380, 220, 6, 65, 0);
  makeRingArc(rings, nextId, 3040, 330, 75, -Math.PI * 0.85, -Math.PI * 0.15, 5);
  makeRingLine(rings, nextId, 5350, 235, 7, 65, 0);
  makeRingLine(rings, nextId, 7050, 395, 7, 48, 0);

  const walls: SolidWall[] = [
    { x: 4220, y: 310, w: 60, h: 140, style: 'stone' },
    { x: 6120, y: 395, w: 70, h: 135, style: 'stone' },
  ];

  const movingPlatforms: MovingPlatform[] = [
    { id: 'gp-mp1', x: 2740, y: 405, w: 110, h: 20, axis: 'y', range: 65, speed: isAct2 ? 0.045 : 0.035, phase: 0 },
    { id: 'gp-mp2', x: 6200, y: 460, w: 110, h: 20, axis: 'x', range: 70, speed: isAct2 ? 0.042 : 0.032, phase: 1.1 },
  ];

  const springs: SpringDef[] = [
    { x: 1200, y: 491, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 2660, y: 406, color: 'yellow', dir: 'up-right', compressTimer: 0 },
    { x: 4160, y: 436, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 6060, y: 516, color: 'red', dir: 'up-right', compressTimer: 0 },
  ];

  const dashPads: DashPadDef[] = [
    { x: 350, y: 276, dir: 1 },
    { x: 1320, y: 501, dir: 1 },
    { x: 5080, y: 526, dir: 1 },
    { x: 7300, y: 426, dir: 1 },
  ];

  const spikes: SpikeDef[] = [
    { x: 2120, y: 491, count: 3 },
    { x: 3540, y: 436, count: 3 },
    { x: 7520, y: 416, count: 4 },
  ];

  const monitors: MonitorDef[] = [
    { id: 1, x: 400, y: 260, type: 'fire-shield', broken: false },
    { id: 2, x: 1810, y: 235, type: 'speed', broken: false },
    { id: 3, x: 3440, y: 430, type: 'rings', broken: false },
    { id: 4, x: 5860, y: 250, type: 'bubble-shield', broken: false },
    { id: 5, x: 6560, y: 430, type: 'invincible', broken: false },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 4310, y: 450, activated: false, spinTimer: 0 },
  ];

  const badniks: BadnikDef[] = [
    { id: 1, type: 'motobug', x: 1480, y: 505, startX: 1480, startY: 505, minX: 1360, maxX: 1620, vx: isAct2 ? -1.8 : -1.4, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 2, type: 'buzzbomber', x: 2560, y: 310, startX: 2560, startY: 310, minX: 2360, maxX: 2780, vx: 1.8, vy: 0, dir: 1, phase: 0.4, alive: true },
    { id: 3, type: 'chopper', x: 3250, y: 540, startX: 3250, startY: 540, minX: 3250, maxX: 3250, vx: 0, vy: 0, dir: 1, phase: 0.3, alive: true },
    { id: 4, type: 'motobug', x: 3980, y: 450, startX: 3980, startY: 450, minX: 3740, maxX: 4120, vx: -1.5, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 5, type: 'buzzbomber', x: 5500, y: 210, startX: 5500, startY: 210, minX: 5300, maxX: 5900, vx: 2.0, vy: 0, dir: 1, phase: 1.2, alive: true },
    { id: 6, type: 'motobug', x: 7220, y: 430, startX: 7220, startY: 430, minX: 7020, maxX: 7420, vx: -1.6, vy: 0, dir: -1, phase: 0, alive: true },
  ];

  const decorations: ZoneLevel['decorations'] = [
    { x: 140, y: 280, kind: 'crystal' },
    { x: 1180, y: 505, kind: 'crystal' },
    { x: 2440, y: 480, kind: 'waterfall', h: 170 },
    { x: 3440, y: 450, kind: 'crystal' },
    { x: 4960, y: 530, kind: 'crystal' },
    { x: 6960, y: 430, kind: 'crystal' },
  ];

  return {
    theme: ZONE_THEMES['glacier-peaks'],
    act,
    width: 8100,
    pitY: 710,
    spawnX: 110,
    spawnY: 240,
    goalX: 7800,
    goalY: 430,
    hasBoss: false,
    boss: null,
    spans,
    walls,
    movingPlatforms,
    loops,
    rings,
    springs,
    dashPads,
    spikes,
    monitors,
    checkpoints,
    badniks,
    decorations,
  };
}

function buildMysticCanopy(act: ActNumber): ZoneLevel {
  if (act === 3) {
    return buildBossStage('mystic-canopy', 'vine-spinner', 'Egg Vine Spinner', 'bubble-shield');
  }

  const isAct2 = act === 2;
  const rings: RingDef[] = [];
  const nextId = { val: 1 };

  const spans: TerrainSpan[] = [
    { x1: 0, y1: 420, x2: 650, y2: 420, curve: 'linear', style: 'ground' },
    { x1: 650, y1: 420, x2: 1150, y2: 510, curve: 'sine', style: 'ground' },
    { x1: 1150, y1: 510, x2: 2450, y2: 510, curve: 'linear', style: 'ground' },
    { x1: 1320, y1: 240, x2: 2150, y2: 240, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 2450, y1: 510, x2: 2950, y2: 390, curve: 'sine', style: 'ground' },
    { x1: 2950, y1: 390, x2: 3720, y2: 390, curve: 'linear', style: 'ground' },
    { x1: 3860, y1: 310, x2: 4460, y2: 310, curve: 'linear', oneWay: true, style: 'bridge' },
    { x1: 3720, y1: 490, x2: 4580, y2: 490, curve: 'linear', style: 'ground' },
    { x1: 4580, y1: 490, x2: 5040, y2: 520, curve: 'sine', style: 'ground' },
    { x1: 5040, y1: 520, x2: 6600, y2: 520, curve: 'linear', style: 'ground' },
    { x1: 6750, y1: 440, x2: 8300, y2: 440, curve: 'linear', style: 'ground' },
  ];

  const loops: LoopDef[] = [
    { cx: 1840, cy: 375, radius: 135 },
    { cx: 5560, cy: 385, radius: 135 },
    { cx: 6120, cy: 385, radius: 135 },
  ];

  makeRingLine(rings, nextId, 240, 385, 5, 44, 0);
  makeRingLine(rings, nextId, 740, 405, 5, 55, 16);
  loops.forEach((l) => makeLoopRings(rings, nextId, l));
  makeRingLine(rings, nextId, 1460, 205, 7, 65, 0);
  makeRingLine(rings, nextId, 3960, 275, 6, 65, 0);
  makeRingArc(rings, nextId, 6670, 380, 75, -Math.PI * 0.85, -Math.PI * 0.15, 5);
  makeRingLine(rings, nextId, 7100, 405, 6, 48, 0);

  const walls: SolidWall[] = [
    { x: 3560, y: 240, w: 60, h: 150, style: 'earth' },
    { x: 6520, y: 390, w: 65, h: 130, style: 'earth' },
  ];

  const movingPlatforms: MovingPlatform[] = [
    { id: 'mc-mp1', x: 3680, y: 340, w: 110, h: 20, axis: 'y', range: 70, speed: isAct2 ? 0.044 : 0.034, phase: 0 },
    { id: 'mc-mp2', x: 6620, y: 465, w: 105, h: 20, axis: 'x', range: 55, speed: isAct2 ? 0.042 : 0.034, phase: 1.5 },
  ];

  const springs: SpringDef[] = [
    { x: 1220, y: 496, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 3480, y: 376, color: 'yellow', dir: 'up', compressTimer: 0 },
    { x: 4500, y: 476, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 6440, y: 506, color: 'red', dir: 'up-right', compressTimer: 0 },
  ];

  const dashPads: DashPadDef[] = [
    { x: 520, y: 416, dir: 1 },
    { x: 1420, y: 506, dir: 1 },
    { x: 5160, y: 516, dir: 1 },
    { x: 5820, y: 516, dir: 1 },
  ];

  const spikes: SpikeDef[] = [
    { x: 2240, y: 496, count: 3 },
    { x: 4100, y: 476, count: 4 },
    { x: 7460, y: 426, count: 3 },
  ];

  const monitors: MonitorDef[] = [
    { id: 1, x: 450, y: 400, type: 'bubble-shield', broken: false },
    { id: 2, x: 2040, y: 220, type: 'lightning-shield', broken: false },
    { id: 3, x: 4320, y: 290, type: 'speed', broken: false },
    { id: 4, x: 5340, y: 500, type: 'rings', broken: false },
    { id: 5, x: 6960, y: 420, type: 'life', broken: false },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 4620, y: 490, activated: false, spinTimer: 0 },
  ];

  const badniks: BadnikDef[] = [
    { id: 1, type: 'motobug', x: 1580, y: 510, startX: 1580, startY: 510, minX: 1460, maxX: 1700, vx: -1.5, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 2, type: 'buzzbomber', x: 2740, y: 310, startX: 2740, startY: 310, minX: 2520, maxX: 2960, vx: isAct2 ? 2.1 : 1.7, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 3, type: 'chopper', x: 3800, y: 530, startX: 3800, startY: 530, minX: 3800, maxX: 3800, vx: 0, vy: 0, dir: 1, phase: 0.9, alive: true },
    { id: 4, type: 'motobug', x: 4320, y: 490, startX: 4320, startY: 490, minX: 4200, maxX: 4460, vx: 1.5, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 5, type: 'buzzbomber', x: 5840, y: 290, startX: 5840, startY: 290, minX: 5600, maxX: 6040, vx: -1.9, vy: 0, dir: -1, phase: 1.5, alive: true },
    { id: 6, type: 'motobug', x: 7260, y: 440, startX: 7260, startY: 440, minX: 7060, maxX: 7400, vx: -1.6, vy: 0, dir: -1, phase: 0, alive: true },
  ];

  const decorations: ZoneLevel['decorations'] = [
    { x: 160, y: 420, kind: 'vine', h: 140 },
    { x: 480, y: 420, kind: 'totem' },
    { x: 1380, y: 510, kind: 'flower' },
    { x: 2660, y: 460, kind: 'waterfall', h: 190 },
    { x: 3180, y: 390, kind: 'vine', h: 130 },
    { x: 4840, y: 500, kind: 'totem' },
    { x: 7000, y: 440, kind: 'vine', h: 140 },
  ];

  return {
    theme: ZONE_THEMES['mystic-canopy'],
    act,
    width: 8300,
    pitY: 710,
    spawnX: 110,
    spawnY: 380,
    goalX: 8000,
    goalY: 440,
    hasBoss: false,
    boss: null,
    spans,
    walls,
    movingPlatforms,
    loops,
    rings,
    springs,
    dashPads,
    spikes,
    monitors,
    checkpoints,
    badniks,
    decorations,
  };
}

function buildMagmaCore(act: ActNumber): ZoneLevel {
  if (act === 3) {
    return buildBossStage('magma-core', 'magma-core', 'Egg Magma Core', 'fire-shield');
  }

  const isAct2 = act === 2;
  const rings: RingDef[] = [];
  const nextId = { val: 1 };

  const spans: TerrainSpan[] = [
    { x1: 0, y1: 380, x2: 520, y2: 380, curve: 'linear', style: 'steel' },
    { x1: 520, y1: 380, x2: 1080, y2: 510, curve: 'sine', style: 'steel' },
    { x1: 1080, y1: 510, x2: 2050, y2: 510, curve: 'linear', style: 'steel' },
    { x1: 2220, y1: 440, x2: 2560, y2: 440, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 2740, y1: 390, x2: 3440, y2: 390, curve: 'linear', style: 'steel' },
    { x1: 3440, y1: 390, x2: 3960, y2: 510, curve: 'concave', style: 'steel' },
    { x1: 3960, y1: 510, x2: 5300, y2: 510, curve: 'linear', style: 'steel' },
    { x1: 4300, y1: 260, x2: 5100, y2: 260, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 5520, y1: 440, x2: 5860, y2: 440, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 6040, y1: 510, x2: 7300, y2: 510, curve: 'linear', style: 'steel' },
    { x1: 7300, y1: 510, x2: 7750, y2: 430, curve: 'sine', style: 'steel' },
    { x1: 7750, y1: 430, x2: 8600, y2: 430, curve: 'linear', style: 'steel' },
  ];

  const loops: LoopDef[] = [
    { cx: 1620, cy: 375, radius: 135 },
    { cx: 4720, cy: 375, radius: 135 },
    { cx: 6680, cy: 375, radius: 135 },
  ];

  makeRingLine(rings, nextId, 240, 345, 5, 44, 0);
  loops.forEach((l) => makeLoopRings(rings, nextId, l));
  makeRingArc(rings, nextId, 2130, 380, 70, -Math.PI * 0.85, -Math.PI * 0.15, 5);
  makeRingLine(rings, nextId, 4420, 225, 7, 65, 0);
  makeRingArc(rings, nextId, 5410, 385, 70, -Math.PI * 0.85, -Math.PI * 0.15, 5);
  makeRingLine(rings, nextId, 7880, 395, 7, 48, 0);

  const walls: SolidWall[] = [
    { x: 3260, y: 240, w: 60, h: 150, style: 'stone' },
    { x: 7140, y: 370, w: 70, h: 140, style: 'stone' },
  ];

  const movingPlatforms: MovingPlatform[] = [
    { id: 'mg-mp1', x: 2560, y: 420, w: 110, h: 20, axis: 'x', range: 65, speed: isAct2 ? 0.048 : 0.038, phase: 0 },
    { id: 'mg-mp2', x: 5860, y: 440, w: 110, h: 20, axis: 'y', range: 65, speed: isAct2 ? 0.048 : 0.038, phase: 1.4 },
  ];

  const springs: SpringDef[] = [
    { x: 1980, y: 496, color: 'red', dir: 'up-right', compressTimer: 0 },
    { x: 3180, y: 376, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 5220, y: 496, color: 'red', dir: 'up-right', compressTimer: 0 },
    { x: 7080, y: 496, color: 'yellow', dir: 'up', compressTimer: 0 },
  ];

  const dashPads: DashPadDef[] = [
    { x: 1200, y: 506, dir: 1 },
    { x: 4160, y: 506, dir: 1 },
    { x: 6220, y: 506, dir: 1 },
    { x: 7800, y: 426, dir: 1 },
  ];

  const spikes: SpikeDef[] = [
    { x: 2920, y: 376, count: 4 },
    { x: 4320, y: 496, count: 4 },
    { x: 8040, y: 416, count: 4 },
  ];

  const monitors: MonitorDef[] = [
    { id: 1, x: 440, y: 360, type: 'fire-shield', broken: false },
    { id: 2, x: 2420, y: 420, type: 'rings', broken: false },
    { id: 3, x: 4940, y: 240, type: 'invincible', broken: false },
    { id: 4, x: 6320, y: 490, type: 'fire-shield', broken: false },
    { id: 5, x: 7600, y: 445, type: 'speed', broken: false },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 5160, y: 510, activated: false, spinTimer: 0 },
  ];

  const badniks: BadnikDef[] = [
    { id: 1, type: 'motobug', x: 1360, y: 510, startX: 1360, startY: 510, minX: 1260, maxX: 1490, vx: -1.7, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 2, type: 'buzzbomber', x: 2660, y: 300, startX: 2660, startY: 300, minX: 2360, maxX: 2900, vx: 2.0, vy: 0, dir: 1, phase: 0.4, alive: true },
    { id: 3, type: 'chopper', x: 5400, y: 550, startX: 5400, startY: 550, minX: 5400, maxX: 5400, vx: 0, vy: 0, dir: 1, phase: 0.2, alive: true },
    { id: 4, type: 'motobug', x: 6420, y: 510, startX: 6420, startY: 510, minX: 6280, maxX: 6560, vx: 1.8, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 5, type: 'buzzbomber', x: 5900, y: 300, startX: 5900, startY: 300, minX: 5620, maxX: 6040, vx: -2.0, vy: 0, dir: -1, phase: 1.3, alive: true },
    { id: 6, type: 'motobug', x: 7940, y: 430, startX: 7940, startY: 430, minX: 7820, maxX: 8010, vx: -1.7, vy: 0, dir: -1, phase: 0, alive: true },
  ];

  const decorations: ZoneLevel['decorations'] = [
    { x: 200, y: 380, kind: 'geyser', h: 120 },
    { x: 1180, y: 510, kind: 'geyser', h: 150 },
    { x: 2820, y: 390, kind: 'pillar' },
    { x: 4080, y: 510, kind: 'geyser', h: 160 },
    { x: 6160, y: 510, kind: 'geyser', h: 150 },
    { x: 7840, y: 430, kind: 'pillar' },
  ];

  return {
    theme: ZONE_THEMES['magma-core'],
    act,
    width: 8600,
    pitY: 710,
    spawnX: 110,
    spawnY: 340,
    goalX: 8300,
    goalY: 430,
    hasBoss: false,
    boss: null,
    spans,
    walls,
    movingPlatforms,
    loops,
    rings,
    springs,
    dashPads,
    spikes,
    monitors,
    checkpoints,
    badniks,
    decorations,
  };
}

function buildOrbitalColony(act: ActNumber): ZoneLevel {
  if (act === 3) {
    return buildBossStage('orbital-colony', 'orbital-titan', 'Egg Orbital Titan', 'lightning-shield');
  }

  const isAct2 = act === 2;
  const rings: RingDef[] = [];
  const nextId = { val: 1 };

  const spans: TerrainSpan[] = [
    { x1: 0, y1: 360, x2: 520, y2: 360, curve: 'linear', style: 'steel' },
    { x1: 520, y1: 360, x2: 1120, y2: 500, curve: 'sine', style: 'steel' },
    { x1: 1120, y1: 500, x2: 2680, y2: 500, curve: 'linear', style: 'steel' },
    { x1: 1280, y1: 230, x2: 2180, y2: 230, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 2940, y1: 420, x2: 3680, y2: 420, curve: 'linear', style: 'steel' },
    { x1: 3680, y1: 420, x2: 4220, y2: 510, curve: 'concave', style: 'steel' },
    { x1: 4220, y1: 510, x2: 5860, y2: 510, curve: 'linear', style: 'steel' },
    { x1: 4540, y1: 250, x2: 5340, y2: 250, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 6220, y1: 460, x2: 6760, y2: 460, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 6960, y1: 500, x2: 8100, y2: 500, curve: 'linear', style: 'steel' },
    { x1: 8100, y1: 500, x2: 8480, y2: 420, curve: 'sine', style: 'steel' },
    { x1: 8480, y1: 420, x2: 9100, y2: 420, curve: 'linear', style: 'steel' },
  ];

  const loops: LoopDef[] = [
    { cx: 1620, cy: 365, radius: 135 },
    { cx: 2220, cy: 365, radius: 135 },
    { cx: 5120, cy: 375, radius: 135 },
    { cx: 7520, cy: 365, radius: 135 },
  ];

  makeRingLine(rings, nextId, 240, 325, 5, 44, 0);
  loops.forEach((l) => makeLoopRings(rings, nextId, l));
  makeRingLine(rings, nextId, 1380, 195, 8, 65, 0);
  makeRingLine(rings, nextId, 4660, 215, 7, 65, 0);
  makeRingLine(rings, nextId, 6320, 425, 6, 60, 0);
  makeRingLine(rings, nextId, 8560, 385, 7, 46, 0);

  const walls: SolidWall[] = [
    { x: 3500, y: 270, w: 60, h: 150, style: 'steel' },
    { x: 7940, y: 360, w: 70, h: 140, style: 'steel' },
  ];

  const movingPlatforms: MovingPlatform[] = [
    { id: 'oc-mp1', x: 2740, y: 450, w: 120, h: 20, axis: 'x', range: 70, speed: isAct2 ? 0.048 : 0.038, phase: 0 },
    { id: 'oc-mp2', x: 5940, y: 470, w: 120, h: 20, axis: 'x', range: 85, speed: isAct2 ? 0.05 : 0.04, phase: 1.2 },
    { id: 'oc-mp3', x: 6810, y: 460, w: 110, h: 20, axis: 'y', range: 60, speed: 0.045, phase: 2.1 },
  ];

  const springs: SpringDef[] = [
    { x: 1180, y: 486, color: 'red', dir: 'up', compressTimer: 0 },
    { x: 2620, y: 486, color: 'red', dir: 'up-right', compressTimer: 0 },
    { x: 5780, y: 496, color: 'red', dir: 'up-right', compressTimer: 0 },
    { x: 7860, y: 486, color: 'red', dir: 'up', compressTimer: 0 },
  ];

  const dashPads: DashPadDef[] = [
    { x: 1260, y: 496, dir: 1 },
    { x: 1860, y: 496, dir: 1 },
    { x: 4380, y: 506, dir: 1 },
    { x: 7120, y: 496, dir: 1 },
  ];

  const spikes: SpikeDef[] = [
    { x: 3120, y: 406, count: 4 },
    { x: 4680, y: 496, count: 4 },
    { x: 8660, y: 406, count: 3 },
  ];

  const monitors: MonitorDef[] = [
    { id: 1, x: 440, y: 340, type: 'lightning-shield', broken: false },
    { id: 2, x: 1960, y: 210, type: 'speed', broken: false },
    { id: 3, x: 3360, y: 400, type: 'fire-shield', broken: false },
    { id: 4, x: 5180, y: 230, type: 'invincible', broken: false },
    { id: 5, x: 6560, y: 440, type: 'bubble-shield', broken: false },
    { id: 6, x: 7260, y: 480, type: 'rings', broken: false },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 4320, y: 510, activated: false, spinTimer: 0 },
  ];

  const badniks: BadnikDef[] = [
    { id: 1, type: 'motobug', x: 1420, y: 500, startX: 1420, startY: 500, minX: 1320, maxX: 1520, vx: -1.8, vy: 0, dir: -1, phase: 0, alive: true },
    { id: 2, type: 'buzzbomber', x: 2780, y: 300, startX: 2780, startY: 300, minX: 2560, maxX: 2940, vx: 2.1, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 3, type: 'motobug', x: 4480, y: 510, startX: 4480, startY: 510, minX: 4380, maxX: 4640, vx: 1.8, vy: 0, dir: 1, phase: 0, alive: true },
    { id: 4, type: 'buzzbomber', x: 6040, y: 310, startX: 6040, startY: 310, minX: 5820, maxX: 6260, vx: -2.0, vy: 0, dir: -1, phase: 1.0, alive: true },
    { id: 5, type: 'buzzbomber', x: 6820, y: 320, startX: 6820, startY: 320, minX: 6620, maxX: 7020, vx: 2.0, vy: 0, dir: 1, phase: 0.4, alive: true },
    { id: 6, type: 'motobug', x: 8560, y: 420, startX: 8560, startY: 420, minX: 8490, maxX: 8630, vx: -1.6, vy: 0, dir: -1, phase: 0, alive: true },
  ];

  const decorations: ZoneLevel['decorations'] = [
    { x: 180, y: 360, kind: 'thruster' },
    { x: 1200, y: 500, kind: 'lamp' },
    { x: 3040, y: 420, kind: 'thruster' },
    { x: 4280, y: 510, kind: 'lamp' },
    { x: 7060, y: 500, kind: 'thruster' },
    { x: 8540, y: 420, kind: 'lamp' },
  ];

  return {
    theme: ZONE_THEMES['orbital-colony'],
    act,
    width: 9100,
    pitY: 710,
    spawnX: 110,
    spawnY: 320,
    goalX: 8820,
    goalY: 420,
    hasBoss: false,
    boss: null,
    spans,
    walls,
    movingPlatforms,
    loops,
    rings,
    springs,
    dashPads,
    spikes,
    monitors,
    checkpoints,
    badniks,
    decorations,
  };
}

function buildBossStage(
  zoneId: ZoneId,
  variant: BossVariant,
  bossName: string,
  shieldMonitor: 'shield' | 'fire-shield' | 'bubble-shield' | 'lightning-shield' = 'shield'
): ZoneLevel {
  const theme = ZONE_THEMES[zoneId];
  const rings: RingDef[] = [];
  const nextId = { val: 1 };
  const isSteel =
    zoneId === 'starlight-foundry' || zoneId === 'magma-core' || zoneId === 'orbital-colony';

  const spans: TerrainSpan[] = [
    { x1: 0, y1: 420, x2: 480, y2: 420, curve: 'linear', style: isSteel ? 'steel' : 'ground' },
    { x1: 480, y1: 420, x2: 920, y2: 470, curve: 'sine', style: isSteel ? 'steel' : 'ground' },
    { x1: 920, y1: 470, x2: 2600, y2: 470, curve: 'linear', style: isSteel ? 'steel' : 'ground' },
    { x1: 1580, y1: 350, x2: 1730, y2: 350, curve: 'linear', oneWay: true, style: 'platform' },
    { x1: 2230, y1: 350, x2: 2380, y2: 350, curve: 'linear', oneWay: true, style: 'platform' },
  ];

  makeRingLine(rings, nextId, 260, 385, 6, 45, 0);
  makeRingLine(rings, nextId, 600, 415, 5, 52, 8);
  makeRingLine(rings, nextId, 1020, 435, 5, 48, 0);

  const monitors: MonitorDef[] = [
    { id: 1, x: 1180, y: 450, type: 'rings', broken: false },
    { id: 2, x: 1320, y: 450, type: shieldMonitor, broken: false },
  ];

  const checkpoints: CheckpointDef[] = [
    { id: 1, x: 1410, y: 470, activated: false, spinTimer: 0 },
  ];

  const springs: SpringDef[] = [
    { x: 1560, y: 456, color: 'yellow', dir: 'up', compressTimer: 0 },
    { x: 2400, y: 456, color: 'yellow', dir: 'up', compressTimer: 0 },
  ];

  const maxHp = zoneId === 'orbital-colony' || zoneId === 'magma-core' ? 10 : 8;

  const boss: BossState = {
    variant,
    name: bossName,
    arenaMinX: 1510,
    arenaMaxX: 2450,
    floorY: 470,
    x: 2140,
    y: 270,
    vx: -2.4,
    vy: 0,
    hp: maxHp,
    maxHp,
    invulnTimer: 0,
    phaseTimer: 0,
    swingAngle: 0,
    active: false,
    defeated: false,
    defeatTimer: 0,
    projectiles: [],
  };

  const decKind =
    zoneId === 'emerald-coast'
      ? 'palm'
      : zoneId === 'sunset-canyon'
        ? 'cactus'
        : zoneId === 'glacier-peaks'
          ? 'crystal'
          : zoneId === 'mystic-canopy'
            ? 'vine'
            : zoneId === 'magma-core'
              ? 'geyser'
              : zoneId === 'orbital-colony'
                ? 'thruster'
                : 'lamp';

  return {
    theme: {
      ...theme,
      parTimeSec: 50,
    },
    act: 3,
    width: 2600,
    pitY: 710,
    spawnX: 110,
    spawnY: 380,
    goalX: 2450,
    goalY: 470,
    hasBoss: true,
    boss,
    spans,
    walls: [
      { x: 2480, y: 200, w: 80, h: 270, style: isSteel ? 'steel' : 'stone' },
    ],
    movingPlatforms: [],
    loops: [],
    rings,
    springs,
    dashPads: [{ x: 420, y: 416, dir: 1 }],
    spikes: [],
    monitors,
    checkpoints,
    badniks: [],
    decorations: [
      { x: 160, y: 420, kind: decKind, h: 120 },
      { x: 1540, y: 470, kind: 'pillar' },
      { x: 2420, y: 470, kind: 'pillar' },
    ],
  };
}

export function createZoneLevel(zoneId: ZoneId, act: ActNumber = 1): ZoneLevel {
  switch (zoneId) {
    case 'emerald-coast':
      return buildEmeraldCoast(act);
    case 'sunset-canyon':
      return buildSunsetCanyon(act);
    case 'starlight-foundry':
      return buildStarlightFoundry(act);
    case 'glacier-peaks':
      return buildGlacierPeaks(act);
    case 'mystic-canopy':
      return buildMysticCanopy(act);
    case 'magma-core':
      return buildMagmaCore(act);
    case 'orbital-colony':
      return buildOrbitalColony(act);
  }
}
