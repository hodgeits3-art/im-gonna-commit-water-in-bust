import {
  ActNumber,
  GhostFrame,
  RANK_ORDER,
  SaveData,
  StageKey,
  StageRank,
  StageRecord,
  ZoneId,
} from './types';

const STORAGE_KEY = 'emerald_rush_save_v2';

export const ALL_ZONES: ZoneId[] = [
  'emerald-coast',
  'sunset-canyon',
  'starlight-foundry',
  'glacier-peaks',
  'mystic-canopy',
  'magma-core',
  'orbital-colony',
];

const EMPTY_STAGE: StageRecord = {
  bestTimeMs: null,
  bestScore: 0,
  bestRings: 0,
  bestRank: null,
};

function makeDefaultSave(): SaveData {
  const stages = {} as Record<StageKey, StageRecord>;
  for (const z of ALL_ZONES) {
    for (const a of [1, 2, 3] as ActNumber[]) {
      stages[stageKey(z, a)] = { ...EMPTY_STAGE };
    }
  }
  return {
    stages,
    chaosEmeralds: [],
  };
}

export function stageKey(zoneId: ZoneId, act: ActNumber): StageKey {
  return `${zoneId}:act${act}`;
}

export function loadSaveData(): SaveData {
  const def = makeDefaultSave();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const stages = { ...def.stages };
    if (parsed.stages) {
      for (const key of Object.keys(stages) as StageKey[]) {
        if (parsed.stages[key]) {
          stages[key] = { ...EMPTY_STAGE, ...parsed.stages[key] };
        }
      }
    }
    const emeralds = Array.isArray(parsed.chaosEmeralds)
      ? parsed.chaosEmeralds.filter((z): z is ZoneId => ALL_ZONES.includes(z as ZoneId))
      : [];
    return {
      stages,
      chaosEmeralds: Array.from(new Set(emeralds)),
    };
  } catch {
    return def;
  }
}

function higherRank(a: StageRank | null, b: StageRank): StageRank {
  if (!a) return b;
  return RANK_ORDER.indexOf(b) > RANK_ORDER.indexOf(a) ? b : a;
}

export function saveStageResult(
  zoneId: ZoneId,
  act: ActNumber,
  elapsedMs: number,
  score: number,
  rings: number,
  rank: StageRank,
  earnedEmerald: boolean,
  ghostFrames?: GhostFrame[]
): { saveData: SaveData; isNewBestTime: boolean; isNewHighScore: boolean } {
  const saveData = loadSaveData();
  const key = stageKey(zoneId, act);
  const prev = saveData.stages[key] ?? { ...EMPTY_STAGE };

  const isNewBestTime = prev.bestTimeMs === null || elapsedMs < prev.bestTimeMs;
  const isNewHighScore = score > prev.bestScore;

  saveData.stages[key] = {
    bestTimeMs: isNewBestTime ? elapsedMs : prev.bestTimeMs,
    bestScore: Math.max(prev.bestScore, score),
    bestRings: Math.max(prev.bestRings, rings),
    bestRank: higherRank(prev.bestRank, rank),
    ghost: isNewBestTime && ghostFrames && ghostFrames.length > 0 ? ghostFrames : prev.ghost,
  };

  if (earnedEmerald && !saveData.chaosEmeralds.includes(zoneId)) {
    saveData.chaosEmeralds.push(zoneId);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
  } catch {
    // Ignore storage quota errors
  }

  return { saveData, isNewBestTime, isNewHighScore };
}
