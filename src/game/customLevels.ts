import { evaluateSpan, ZONE_THEMES } from './levels';
import {
  BadnikDef,
  CheckpointDef,
  CustomStageData,
  MonitorDef,
  RingDef,
  SpringDef,
  TerrainSpan,
  ZoneId,
  ZoneLevel,
} from './types';

const CUSTOM_STAGES_KEY = 'emerald_rush_custom_stages_v1';

export function buildBaseTerrainSpans(
  preset: CustomStageData['groundPreset'],
  width: number,
  themeId: ZoneId
): TerrainSpan[] {
  const isSteel =
    themeId === 'starlight-foundry' || themeId === 'magma-core' || themeId === 'orbital-colony';
  const style: TerrainSpan['style'] = isSteel ? 'steel' : 'ground';

  if (preset === 'flat') {
    return [{ x1: 0, y1: 450, x2: width, y2: 450, curve: 'linear', style }];
  }

  if (preset === 'canyon') {
    const spans: TerrainSpan[] = [
      { x1: 0, y1: 440, x2: 760, y2: 440, curve: 'linear', style },
    ];
    let x = 760;
    let idx = 0;
    while (x + 560 < width - 480) {
      const gap = idx % 2 === 0 ? 180 : 140;
      const segW = 420;
      const nextY = idx % 2 === 0 ? 410 : 460;
      spans.push({
        x1: x + gap,
        y1: nextY,
        x2: x + gap + segW,
        y2: nextY,
        curve: 'linear',
        style,
      });
      x += gap + segW;
      idx++;
    }
    spans.push({ x1: Math.max(760, width - 620), y1: 440, x2: width, y2: 440, curve: 'linear', style });
    return spans;
  }

  // 'hills' preset: rolling Sonic-style hills
  const spans: TerrainSpan[] = [
    { x1: 0, y1: 450, x2: 640, y2: 450, curve: 'linear', style },
  ];
  let cx = 640;
  let currY = 450;
  let step = 0;
  while (cx + 420 < width - 520) {
    const nextY = step % 2 === 0 ? 390 : 475;
    spans.push({
      x1: cx,
      y1: currY,
      x2: cx + 360,
      y2: nextY,
      curve: 'sine',
      style,
    });
    cx += 360;
    spans.push({
      x1: cx,
      y1: nextY,
      x2: cx + 340,
      y2: nextY,
      curve: 'linear',
      style,
    });
    cx += 340;
    currY = nextY;
    step++;
  }
  spans.push({ x1: cx, y1: currY, x2: width, y2: 450, curve: 'sine', style });
  return spans;
}

export function findGroundYAt(spans: TerrainSpan[], x: number): number | null {
  let best: number | null = null;
  for (const s of spans) {
    if (s.oneWay) continue;
    if (x >= s.x1 && x <= s.x2) {
      const y = evaluateSpan(s, x).y;
      if (best === null || y < best) best = y;
    }
  }
  return best;
}

export function customStageToZoneLevel(stage: CustomStageData): ZoneLevel {
  const theme = ZONE_THEMES[stage.themeId] ?? ZONE_THEMES['emerald-coast'];
  const baseSpans = buildBaseTerrainSpans(stage.groundPreset, stage.width, stage.themeId);
  const spans: TerrainSpan[] = [...baseSpans, ...stage.platforms];

  const rings: RingDef[] = stage.rings.map((r, i) => ({
    id: i + 1,
    x: r.x,
    y: r.y,
    collected: false,
  }));

  const springs: SpringDef[] = stage.springs.map((sp) => ({
    x: sp.x,
    y: sp.y,
    color: sp.color,
    dir: sp.dir,
    compressTimer: 0,
  }));

  const monitors: MonitorDef[] = stage.monitors.map((m, i) => ({
    id: i + 1,
    x: m.x,
    y: m.y,
    type: m.type,
    broken: false,
  }));

  const checkpoints: CheckpointDef[] = stage.checkpoints.map((cp, i) => ({
    id: i + 1,
    x: cp.x,
    y: cp.y,
    activated: false,
    spinTimer: 0,
  }));

  const badniks: BadnikDef[] = stage.badniks.map((b, i) => ({
    id: i + 1,
    type: b.type,
    x: b.x,
    y: b.y,
    startX: b.x,
    startY: b.y,
    minX: Math.max(40, b.x - 130),
    maxX: Math.min(stage.width - 40, b.x + 130),
    vx: b.type === 'chopper' ? 0 : b.type === 'buzzbomber' ? 2.1 : 1.4,
    vy: 0,
    dir: 1,
    phase: (i * 0.7) % 3,
    alive: true,
  }));

  const decKind =
    stage.themeId === 'emerald-coast'
      ? 'palm'
      : stage.themeId === 'sunset-canyon'
        ? 'cactus'
        : stage.themeId === 'glacier-peaks'
          ? 'crystal'
          : stage.themeId === 'mystic-canopy'
            ? 'vine'
            : stage.themeId === 'magma-core'
              ? 'geyser'
              : stage.themeId === 'orbital-colony'
                ? 'thruster'
                : 'lamp';

  const decorations: ZoneLevel['decorations'] = [];
  for (let x = 220; x < stage.width - 200; x += 480) {
    const gy = findGroundYAt(baseSpans, x);
    if (gy !== null) {
      decorations.push({ x, y: gy, kind: decKind, h: 115 });
    }
  }

  return {
    theme: {
      ...theme,
      name: stage.name || 'Custom Zone',
      subtitle: 'Custom Stage Builder',
      parTimeSec: Math.max(30, Math.round(stage.width / 75)),
    },
    act: 1,
    width: stage.width,
    pitY: 740,
    spawnX: stage.spawnX,
    spawnY: stage.spawnY,
    goalX: stage.goalX,
    goalY: stage.goalY,
    hasBoss: false,
    boss: null,
    spans,
    walls: [],
    movingPlatforms: [],
    loops: stage.loops.map((l) => ({ ...l })),
    rings,
    springs,
    dashPads: stage.dashPads.map((d) => ({ ...d })),
    spikes: stage.spikes.map((s) => ({ ...s })),
    monitors,
    checkpoints,
    badniks,
    decorations,
  };
}

export function cloneZoneLevel(level: ZoneLevel): ZoneLevel {
  return {
    ...level,
    theme: { ...level.theme },
    spans: level.spans.map((s) => ({ ...s })),
    walls: level.walls.map((w) => ({ ...w })),
    movingPlatforms: level.movingPlatforms.map((m) => ({ ...m })),
    loops: level.loops.map((l) => ({ ...l })),
    rings: level.rings.map((r) => ({ ...r, collected: false })),
    springs: level.springs.map((s) => ({ ...s, compressTimer: 0 })),
    dashPads: level.dashPads.map((d) => ({ ...d })),
    spikes: level.spikes.map((s) => ({ ...s })),
    monitors: level.monitors.map((m) => ({ ...m, broken: false })),
    checkpoints: level.checkpoints.map((c) => ({ ...c, activated: false, spinTimer: 0 })),
    badniks: level.badniks.map((b) => ({ ...b, alive: true })),
    decorations: level.decorations.map((d) => ({ ...d })),
  };
}

export function createStarterCustomStage(name = 'Emerald Playground'): CustomStageData {
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    themeId: 'emerald-coast',
    width: 4400,
    spawnX: 120,
    spawnY: 410,
    goalX: 4120,
    goalY: 450,
    groundPreset: 'hills',
    platforms: [
      { x1: 2120, y1: 280, x2: 2340, y2: 280, curve: 'linear', oneWay: true, style: 'bridge' },
    ],
    loops: [
      { cx: 1480, cy: 315, radius: 135 },
      { cx: 3000, cy: 340, radius: 135 },
    ],
    rings: [
      { x: 300, y: 415 },
      { x: 340, y: 415 },
      { x: 380, y: 415 },
      { x: 420, y: 415 },
      { x: 460, y: 415 },
      { x: 1410, y: 250 },
      { x: 1480, y: 225 },
      { x: 1550, y: 250 },
      { x: 2180, y: 245 },
      { x: 2230, y: 245 },
      { x: 2280, y: 245 },
    ],
    springs: [
      { x: 1980, y: 461, color: 'red', dir: 'up' },
      { x: 3480, y: 376, color: 'yellow', dir: 'up-right' },
    ],
    dashPads: [{ x: 1120, y: 446, dir: 1 }],
    spikes: [{ x: 2560, y: 460, count: 3 }],
    monitors: [{ x: 560, y: 432, type: 'fire-shield' }],
    checkpoints: [{ x: 2400, y: 475 }],
    badniks: [
      { type: 'motobug', x: 880, y: 390 },
      { type: 'buzzbomber', x: 2240, y: 210 },
      { type: 'chopper', x: 3680, y: 475 },
    ],
    updatedAt: Date.now(),
  };
}

export function createBlankCustomStage(name = 'New Custom Zone'): CustomStageData {
  return {
    id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name,
    themeId: 'sunset-canyon',
    width: 4000,
    spawnX: 120,
    spawnY: 410,
    goalX: 3760,
    goalY: 450,
    groundPreset: 'flat',
    platforms: [],
    loops: [],
    rings: [
      { x: 280, y: 415 },
      { x: 320, y: 415 },
      { x: 360, y: 415 },
    ],
    springs: [],
    dashPads: [],
    spikes: [],
    monitors: [],
    checkpoints: [],
    badniks: [],
    updatedAt: Date.now(),
  };
}

export function loadCustomStages(): CustomStageData[] {
  try {
    const raw = localStorage.getItem(CUSTOM_STAGES_KEY);
    if (!raw) {
      const starter = createStarterCustomStage();
      saveCustomStages([starter]);
      return [starter];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const starter = createStarterCustomStage();
      saveCustomStages([starter]);
      return [starter];
    }
    return parsed as CustomStageData[];
  } catch {
    return [createStarterCustomStage()];
  }
}

export function saveCustomStages(stages: CustomStageData[]): void {
  try {
    localStorage.setItem(CUSTOM_STAGES_KEY, JSON.stringify(stages));
  } catch {
    // Ignore storage quota errors
  }
}
