import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Droplets,
  Flame,
  Gamepad2,
  Gem,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Timer,
  Users,
  Volume2,
  VolumeX,
  Wrench,
  Zap,
} from 'lucide-react';
import { CharacterEmblem } from './components/CharacterEmblem';
import { GameCanvas } from './components/GameCanvas';
import { LevelEditor } from './components/LevelEditor';
import { TouchControls, TouchInputRef } from './components/TouchControls';
import { soundEngine } from './game/audio';
import {
  customStageToZoneLevel,
  loadCustomStages,
  saveCustomStages,
} from './game/customLevels';
import { ZONE_THEMES } from './game/levels';
import { ALL_ZONES, loadSaveData, saveStageResult, stageKey } from './game/storage';
import {
  ActNumber,
  CharacterId,
  CustomStageData,
  GameMode,
  GameState,
  HudSnapshot,
  SaveData,
  ShieldType,
  StageRank,
  ZoneClearStats,
  ZoneId,
  ZoneLevel,
} from './game/types';

const ZONE_ORDER: ZoneId[] = ALL_ZONES;
const ACT_ORDER: ActNumber[] = [1, 2, 3];

const CHARACTERS: Array<{
  id: CharacterId;
  name: string;
  role: string;
  ability: string;
  accent: string;
}> = [
  {
    id: 'sonic',
    name: 'Sonic',
    role: 'Speed · Drop Dash',
    ability: 'Highest top speed, Spin Dash, Super Peel-Out (Up + Space), and Drop Dash in mid-air.',
    accent: 'border-blue-500 bg-blue-500/10',
  },
  {
    id: 'tails',
    name: 'Tails',
    role: 'Flight · High Routes',
    ability: 'Press Space in mid-air to fly with twin tails toward elevated paths and boss weak points.',
    accent: 'border-orange-500 bg-orange-500/10',
  },
  {
    id: 'knuckles',
    name: 'Knuckles',
    role: 'Glide · Wall Climb',
    ability: 'Hold Space in mid-air to glide across chasms and latch onto vertical walls to climb.',
    accent: 'border-red-500 bg-red-500/10',
  },
  {
    id: 'amy',
    name: 'Amy Rose',
    role: 'Piko Hammer · Double Hop',
    ability: 'Press Space in mid-air to swing the Piko Piko Hammer with wide melee reach and an upward hop.',
    accent: 'border-pink-500 bg-pink-500/10',
  },
  {
    id: 'shadow',
    name: 'Shadow',
    role: 'Chaos Snap · Hover Skates',
    ability: 'Blistering speed with hover skates; press Space in mid-air to Chaos Dash or home into enemies.',
    accent: 'border-amber-500 bg-amber-500/10',
  },
  {
    id: 'trip',
    name: 'Trip the Sungazer',
    role: 'Spike Ball · Wall Latch',
    ability: 'Armored double jump in mid-air and spiky wall-latch climbing along vertical cliffs.',
    accent: 'border-emerald-500 bg-emerald-500/10',
  },
  {
    id: 'silver',
    name: 'Silver',
    role: 'Psychic Levitate · Dash',
    ability: 'Press Space in mid-air to trigger a telekinetic forward dash with low-gravity glide lift.',
    accent: 'border-cyan-400 bg-cyan-500/10',
  },
  {
    id: 'blaze',
    name: 'Blaze the Cat',
    role: 'Sol Flame · Axel Spin',
    ability: 'Fast acceleration and a fiery mid-air Axel Spin upward boost that scorches badniks.',
    accent: 'border-purple-500 bg-purple-500/10',
  },
  {
    id: 'metal',
    name: 'Metal Sonic',
    role: 'V. Maximum Overdrive',
    ability: 'Blazing acceleration and a horizontal plasma jet torpedo burst in mid-air.',
    accent: 'border-sky-400 bg-sky-500/10',
  },
  {
    id: 'rouge',
    name: 'Rouge the Bat',
    role: 'Bat Glide · Wall Climb',
    ability: 'Hold Space in mid-air for an elevated bat-wing glide and latch onto vertical walls to climb.',
    accent: 'border-fuchsia-500 bg-fuchsia-500/10',
  },
];

const RANK_STYLE: Record<StageRank, string> = {
  E: 'text-emerald-300',
  P: 'text-sky-300',
  S: 'text-amber-300',
  A: 'text-yellow-300',
  B: 'text-blue-300',
  C: 'text-slate-200',
  D: 'text-orange-300',
  F: 'text-red-400',
};

function formatTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  const centis = Math.floor((ms % 1000) / 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function formatSplit(deltaMs: number): string {
  const sign = deltaMs <= 0 ? '-' : '+';
  const abs = Math.abs(deltaMs);
  const secs = (abs / 1000).toFixed(2);
  return `${sign}${secs}s`;
}

function ShieldBadge({ shieldType }: { shieldType: ShieldType }) {
  if (shieldType === 'none') return null;
  if (shieldType === 'fire') {
    return (
      <div className="flex items-center gap-1 text-orange-400 font-semibold">
        <Flame className="w-3.5 h-3.5" />
        <span>Fire</span>
      </div>
    );
  }
  if (shieldType === 'bubble') {
    return (
      <div className="flex items-center gap-1 text-cyan-400 font-semibold">
        <Droplets className="w-3.5 h-3.5" />
        <span>Bubble</span>
      </div>
    );
  }
  if (shieldType === 'lightning') {
    return (
      <div className="flex items-center gap-1 text-yellow-300 font-semibold">
        <Zap className="w-3.5 h-3.5" />
        <span>Lightning</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1 text-sky-400 font-semibold">
      <Shield className="w-3.5 h-3.5" />
      <span>Shield</span>
    </div>
  );
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [selectedZone, setSelectedZone] = useState<ZoneId>('emerald-coast');
  const [selectedAct, setSelectedAct] = useState<ActNumber>(1);
  const [selectedChar, setSelectedChar] = useState<CharacterId>('sonic');
  const [gameMode, setGameMode] = useState<GameMode>('adventure');
  const [trioTeam, setTrioTeam] = useState<[CharacterId, CharacterId, CharacterId]>([
    'sonic',
    'tails',
    'knuckles',
  ]);
  const [activeTrioSlot, setActiveTrioSlot] = useState<0 | 1 | 2>(0);
  const [editingTrioSlot, setEditingTrioSlot] = useState<0 | 1 | 2>(0);
  const [runKey, setRunKey] = useState(0);
  const [superTriggerKey, setSuperTriggerKey] = useState(0);
  const [sfxOn, setSfxOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [saveData, setSaveData] = useState<SaveData>(() => loadSaveData());
  const [customStages, setCustomStages] = useState<CustomStageData[]>(() => loadCustomStages());
  const [activeCustomStageId, setActiveCustomStageId] = useState<string>(
    () => loadCustomStages()[0]?.id ?? ''
  );
  const [testingCustomLevel, setTestingCustomLevel] = useState<ZoneLevel | null>(null);
  const [clearStats, setClearStats] = useState<ZoneClearStats | null>(null);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});

  const [hud, setHud] = useState<HudSnapshot>({
    mode: 'adventure',
    score: 0,
    rings: 0,
    lives: 3,
    elapsedMs: 0,
    speedKmh: 0,
    shieldType: 'none',
    isSuper: false,
    canTransformSuper: false,
    speedBoostSec: 0,
    invincibleSec: 0,
    flyStamina: 1,
    peeloutChargePct: 0,
    zoneName: ZONE_THEMES['emerald-coast'].name,
    act: 1,
    character: 'sonic',
    progressPct: 0,
    bossHp: null,
    bossMaxHp: null,
    bossName: null,
    bossNoDamageStreak: true,
    pbTimeMs: null,
    splitDeltaMs: null,
  });

  const touchRef = useRef<TouchInputRef>({
    left: false,
    right: false,
    up: false,
    down: false,
    jump: false,
  });

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches) {
      setShowTouchPad(true);
    }
    return () => {
      soundEngine.stopMusic();
    };
  }, []);

  const assignTrioHero = useCallback(
    (charId: CharacterId, slot: 0 | 1 | 2 = editingTrioSlot, advanceSlot = true) => {
      setTrioTeam((prev) => {
        const next: [CharacterId, CharacterId, CharacterId] = [...prev] as [
          CharacterId,
          CharacterId,
          CharacterId,
        ];
        const existingIdx = next.indexOf(charId);
        if (existingIdx !== -1 && existingIdx !== slot) {
          next[existingIdx] = next[slot];
        }
        next[slot] = charId;
        return next;
      });
      if (advanceSlot) {
        setEditingTrioSlot(((slot + 1) % 3) as 0 | 1 | 2);
      }
    },
    [editingTrioSlot]
  );

  const handleTagSwap = useCallback((slotIndex?: number) => {
    setActiveTrioSlot((prev) => {
      if (slotIndex === 0 || slotIndex === 1 || slotIndex === 2) {
        return slotIndex;
      }
      return ((prev + 1) % 3) as 0 | 1 | 2;
    });
  }, []);

  const cycleCharacter = useCallback(() => {
    if (gameMode === 'trio') {
      const current = trioTeam[editingTrioSlot];
      const idx = CHARACTERS.findIndex((c) => c.id === current);
      const nextChar = CHARACTERS[(idx + 1) % CHARACTERS.length].id;
      assignTrioHero(nextChar, editingTrioSlot, false);
      return;
    }
    setSelectedChar((prev) => {
      const idx = CHARACTERS.findIndex((c) => c.id === prev);
      return CHARACTERS[(idx + 1) % CHARACTERS.length].id;
    });
  }, [gameMode, trioTeam, editingTrioSlot, assignTrioHero]);

  useEffect(() => {
    if (gameState !== 'TITLE_MENU' && gameState !== 'CHAR_SELECT') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyQ' && !e.repeat) {
        e.preventDefault();
        cycleCharacter();
      } else if (gameState === 'CHAR_SELECT' && (e.code === 'Enter' || e.code === 'Space' || e.code === 'Escape')) {
        e.preventDefault();
        setGameState('PLAYING');
        if (musicOn) soundEngine.startMusic(selectedZone);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, cycleCharacter, musicOn, selectedZone]);

  const startStage = useCallback(
    (
      zoneId: ZoneId = selectedZone,
      act: ActNumber = selectedAct,
      charId: CharacterId = selectedChar,
      mode: GameMode = gameMode
    ) => {
      soundEngine.unlock();
      setTestingCustomLevel(null);
      setSelectedZone(zoneId);
      setSelectedAct(act);
      setSelectedChar(charId);
      setGameMode(mode);
      setActiveTrioSlot(0);
      setClearStats(null);
      setRunKey((k) => k + 1);
      setGameState('PLAYING');
      if (musicOn) {
        soundEngine.startMusic(zoneId);
      }
    },
    [selectedZone, selectedAct, selectedChar, gameMode, musicOn]
  );

  const openLevelEditor = useCallback((stageId?: string) => {
    soundEngine.stopMusic();
    setTestingCustomLevel(null);
    if (stageId) setActiveCustomStageId(stageId);
    setGameState('LEVEL_EDITOR');
  }, []);

  const handleUpdateCustomStage = useCallback((updated: CustomStageData) => {
    setCustomStages((prev) => {
      const next = prev.map((s) => (s.id === updated.id ? updated : s));
      saveCustomStages(next);
      return next;
    });
  }, []);

  const handleCreateCustomStage = useCallback((created: CustomStageData) => {
    setCustomStages((prev) => {
      const next = [...prev, created];
      saveCustomStages(next);
      return next;
    });
    setActiveCustomStageId(created.id);
  }, []);

  const handleDeleteCustomStage = useCallback((id: string) => {
    setCustomStages((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (next.length === 0) return prev;
      saveCustomStages(next);
      setActiveCustomStageId(next[0].id);
      return next;
    });
  }, []);

  const handleTestCustomStage = useCallback(
    (stage: CustomStageData) => {
      soundEngine.unlock();
      const built = customStageToZoneLevel(stage);
      setTestingCustomLevel(built);
      setActiveCustomStageId(stage.id);
      setSelectedZone(stage.themeId);
      setSelectedAct(1);
      setGameMode((prev) => (prev === 'trio' ? 'trio' : 'adventure'));
      setActiveTrioSlot(0);
      setClearStats(null);
      setRunKey((k) => k + 1);
      setGameState('PLAYING');
      if (musicOn) {
        soundEngine.startMusic(stage.themeId);
      }
    },
    [musicOn]
  );

  const handleTogglePause = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') {
        soundEngine.stopMusic();
        return 'PAUSED';
      }
      if (prev === 'PAUSED' || prev === 'CHAR_SELECT') {
        if (musicOn) soundEngine.startMusic(selectedZone);
        return 'PLAYING';
      }
      return prev;
    });
  }, [musicOn, selectedZone]);

  const handleOpenCharSelect = useCallback(() => {
    setGameState((prev) => {
      if (prev === 'PLAYING') {
        soundEngine.stopMusic();
        return 'CHAR_SELECT';
      }
      if (prev === 'CHAR_SELECT') {
        if (musicOn) soundEngine.startMusic(selectedZone);
        return 'PLAYING';
      }
      return prev;
    });
  }, [musicOn, selectedZone]);

  const handleRestart = useCallback(() => {
    if (testingCustomLevel) {
      soundEngine.unlock();
      setActiveTrioSlot(0);
      setClearStats(null);
      setRunKey((k) => k + 1);
      setGameState('PLAYING');
      if (musicOn) soundEngine.startMusic(selectedZone);
      return;
    }
    startStage(selectedZone, selectedAct, selectedChar, gameMode);
  }, [testingCustomLevel, musicOn, startStage, selectedZone, selectedAct, selectedChar, gameMode]);

  const handleReturnToMenu = useCallback(() => {
    soundEngine.stopMusic();
    setTestingCustomLevel(null);
    setGameState('TITLE_MENU');
  }, []);

  const handleZoneClear = useCallback(
    (stats: Omit<ZoneClearStats, 'isNewBestTime' | 'isNewHighScore'>) => {
      soundEngine.stopMusic();
      if (testingCustomLevel) {
        setClearStats({
          ...stats,
          isNewBestTime: false,
          isNewHighScore: false,
        });
        setGameState('ZONE_CLEAR');
        return;
      }
      const res = saveStageResult(
        stats.zoneId,
        stats.act,
        stats.elapsedMs,
        stats.totalScore,
        stats.ringsCollected,
        stats.rank,
        stats.earnedEmerald,
        stats.ghostFrames
      );
      setSaveData(res.saveData);
      setClearStats({
        ...stats,
        isNewBestTime: res.isNewBestTime,
        isNewHighScore: res.isNewHighScore,
      });
      setGameState('ZONE_CLEAR');
    },
    [testingCustomLevel]
  );

  const handleGameOver = useCallback(() => {
    soundEngine.stopMusic();
    setGameState('GAME_OVER');
  }, []);

  const toggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    soundEngine.setSfxEnabled(next);
  };

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    soundEngine.unlock();
    if (gameState === 'PLAYING') {
      soundEngine.setMusicEnabled(next);
    } else {
      soundEngine.setMusicEnabled(false);
    }
  };

  const getNextStage = (): { zoneId: ZoneId; act: ActNumber } => {
    if (selectedAct < 3) {
      return { zoneId: selectedZone, act: (selectedAct + 1) as ActNumber };
    }
    const nextZ = ZONE_ORDER[(ZONE_ORDER.indexOf(selectedZone) + 1) % ZONE_ORDER.length];
    return { zoneId: nextZ, act: 1 };
  };

  const activeTheme = ZONE_THEMES[selectedZone];
  const activeStageRec = saveData.stages[stageKey(selectedZone, selectedAct)];
  const isPlayingView = gameState !== 'TITLE_MENU' && gameState !== 'LEVEL_EDITOR';
  const superUnlocked = saveData.chaosEmeralds.length >= 7;
  const activeHeroId: CharacterId = gameMode === 'trio' ? trioTeam[activeTrioSlot] : selectedChar;
  const trioPartners = useMemo<CharacterId[]>(
    () => (gameMode === 'trio' ? trioTeam.filter((_, idx) => idx !== activeTrioSlot) : []),
    [gameMode, trioTeam, activeTrioSlot]
  );
  const activeCustomStage =
    customStages.find((s) => s.id === activeCustomStageId) ?? customStages[0];

  return (
    <div className="min-h-screen bg-[#0B1120] text-slate-100 flex flex-col">
      {/* 3-Zone Top Bar */}
      <header className="border-b border-slate-800/80 bg-[#0B1120]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              handleReturnToMenu();
            }}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            Emerald Rush
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-400">
            {gameState === 'TITLE_MENU' ? (
              <>
                <a href="#zones" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                  7 Zones
                </a>
                <a href="#custom-zones" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                  Custom Zones
                </a>
                <a href="#heroes" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                  Heroes
                </a>
                <a href="#controls" className="hover:text-white transition-colors whitespace-nowrap shrink-0">
                  Controls
                </a>
              </>
            ) : gameState === 'LEVEL_EDITOR' ? (
              <>
                <button
                  type="button"
                  onClick={handleReturnToMenu}
                  className="hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Zone Select
                </button>
                <span className="text-slate-200 whitespace-nowrap shrink-0">
                  Level Editor
                </span>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleReturnToMenu}
                  className="hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Zone Select
                </button>
                {testingCustomLevel && (
                  <button
                    type="button"
                    onClick={() => openLevelEditor()}
                    className="hover:text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Back to Editor
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleOpenCharSelect}
                  className="hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Hero (Q)
                </button>
                <button
                  type="button"
                  onClick={handleTogglePause}
                  className="hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {gameState === 'PAUSED' ? 'Resume' : 'Pause'}
                </button>
              </>
            )}
          </nav>

          <div className="shrink-0">
            {gameState === 'TITLE_MENU' ? (
              <button
                type="button"
                onClick={() => startStage(selectedZone, selectedAct, selectedChar, gameMode)}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                {gameMode === 'time-attack'
                  ? 'Start Time Attack'
                  : gameMode === 'trio'
                    ? 'Start 3 Mode'
                    : 'Start Game'}
              </button>
            ) : gameState === 'LEVEL_EDITOR' ? (
              <button
                type="button"
                onClick={() => activeCustomStage && handleTestCustomStage(activeCustomStage)}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Test Stage
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRestart}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                Restart
              </button>
            )}
          </div>
        </div>
      </header>

      {/* TITLE MENU VIEW */}
      {gameState === 'TITLE_MENU' && (
        <main id="top" className="flex-1 max-w-6xl w-full mx-auto px-6 py-8 space-y-12">
          {/* Hero Showcase */}
          <section className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900">
            <div className="relative aspect-[21/9] min-h-[260px] w-full">
              {!imgErrors[activeTheme.id] ? (
                <img
                  src={activeTheme.artworkPath}
                  alt={`${activeTheme.name} — ${activeTheme.subtitle}`}
                  referrerPolicy="no-referrer"
                  onError={() =>
                    setImgErrors((prev) => ({ ...prev, [activeTheme.id]: true }))
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div
                  className="w-full h-full"
                  style={{
                    background: `linear-gradient(135deg, ${activeTheme.skyTop}, ${activeTheme.skyBottom})`,
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent" />

              <div className="absolute inset-x-0 bottom-0 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="max-w-2xl space-y-2">
                  <div className="text-xs font-medium text-amber-300 tracking-wide">
                    {activeTheme.name} · Act {selectedAct}
                    {selectedAct === 3 ? ' (Boss Fight)' : ''} ·{' '}
                    {gameMode === 'time-attack'
                      ? 'Time Attack Ghost'
                      : gameMode === 'trio'
                        ? '3 Mode Squad'
                        : 'Adventure'}{' '}
                    ·{' '}
                    {gameMode === 'trio'
                      ? trioTeam
                          .map((id) => CHARACTERS.find((c) => c.id === id)?.name.split(' ')[0])
                          .join(' / ')
                      : CHARACTERS.find((c) => c.id === selectedChar)?.name}
                  </div>
                  <h1 className="font-display text-3xl md:text-5xl font-extrabold text-white tracking-tight text-balance">
                    {activeTheme.name} — Act {selectedAct}
                  </h1>
                  <p className="text-sm md:text-base text-slate-300">
                    {gameMode === 'time-attack'
                      ? `Race your recorded Personal Best Ghost across ${activeTheme.name} Act ${selectedAct}.`
                      : gameMode === 'trio'
                        ? `Pick 3 heroes and play any zone. Press Tab or C anytime mid-run to tag between teammates.`
                        : selectedAct === 3
                          ? `Defeat the ${activeTheme.name} Boss without taking damage to earn the ${activeTheme.emeraldName}.`
                          : `${activeTheme.subtitle}. Grab Fire, Bubble, and Lightning Shields along the route.`}
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                  {/* Mode Switcher */}
                  <div className="grid grid-cols-3 bg-slate-950/90 border border-slate-700 rounded-xl p-1 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setGameMode('adventure')}
                      className={`px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                        gameMode === 'adventure'
                          ? 'bg-slate-800 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Adventure
                    </button>
                    <button
                      type="button"
                      onClick={() => setGameMode('time-attack')}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                        gameMode === 'time-attack'
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Timer className="w-3.5 h-3.5" />
                      Time Attack
                    </button>
                    <button
                      type="button"
                      onClick={() => setGameMode('trio')}
                      className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg transition-colors whitespace-nowrap ${
                        gameMode === 'trio'
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <Users className="w-3.5 h-3.5" />
                      3 Mode
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => openLevelEditor()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl border border-slate-700 bg-slate-950/90 hover:border-slate-500 text-slate-100 font-display font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    <Wrench className="w-4 h-4 text-amber-300" />
                    Level Editor
                  </button>

                  <button
                    type="button"
                    onClick={() => startStage(selectedZone, selectedAct, selectedChar, gameMode)}
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 active:scale-[0.99] text-white font-display font-bold text-base transition-all shadow-lg whitespace-nowrap shrink-0"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    {gameMode === 'time-attack'
                      ? 'Race Ghost'
                      : gameMode === 'trio'
                        ? 'Start 3 Mode'
                        : 'Start Game'}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 7-Zone & 3-Act Select */}
          <section id="zones" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">7 Zones · 21 Stages</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  3 stages per zone · Clear all 7 Act 3 Bosses without taking damage to unlock Super Form
                </p>
              </div>

              {/* 7 Chaos Emeralds Trophy Row */}
              <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <span className="font-medium text-slate-400">
                  Chaos Emeralds ({saveData.chaosEmeralds.length}/7)
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {ZONE_ORDER.map((zId) => {
                    const theme = ZONE_THEMES[zId];
                    const earned = saveData.chaosEmeralds.includes(zId);
                    return (
                      <div
                        key={zId}
                        title={
                          earned
                            ? `${theme.emeraldName} Unlocked`
                            : `Beat ${theme.name} Act 3 without taking damage`
                        }
                        className="flex items-center gap-1"
                      >
                        <Gem
                          className="w-4 h-4 transition-opacity"
                          style={{
                            color: earned ? theme.emeraldColor : '#475569',
                            opacity: earned ? 1 : 0.45,
                          }}
                        />
                        <span className={earned ? 'text-slate-200 font-medium' : 'text-slate-500'}>
                          {theme.name.split(' ')[0]}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {superUnlocked ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-yellow-300">
                    <Sparkles className="w-3.5 h-3.5" />
                    Super Form Ready
                  </span>
                ) : (
                  <span className="text-slate-500">Super Form at 7/7</span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {ZONE_ORDER.map((zId) => {
                const theme = ZONE_THEMES[zId];
                const isSelectedZone = selectedZone === zId;
                const currentStageRec =
                  saveData.stages[stageKey(zId, isSelectedZone ? selectedAct : 1)];

                return (
                  <div
                    key={zId}
                    className={`rounded-xl overflow-hidden border transition-all flex flex-col ${
                      isSelectedZone
                        ? 'border-blue-500 bg-slate-900 ring-2 ring-blue-500/30'
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedZone(zId)}
                      className="text-left group"
                    >
                      <div className="aspect-video w-full overflow-hidden bg-slate-800 relative">
                        {!imgErrors[zId] ? (
                          <img
                            src={theme.artworkPath}
                            alt={theme.name}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setImgErrors((prev) => ({ ...prev, [zId]: true }))
                            }
                            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                          />
                        ) : (
                          <div
                            className="w-full h-full"
                            style={{
                              background: `linear-gradient(135deg, ${theme.skyTop}, ${theme.skyBottom})`,
                            }}
                          />
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />
                        <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-xs">
                          <span className="font-medium text-amber-300">
                            {theme.name}
                          </span>
                          {saveData.chaosEmeralds.includes(zId) && (
                            <span
                              className="font-semibold flex items-center gap-1"
                              style={{ color: theme.emeraldColor }}
                            >
                              <Gem className="w-3.5 h-3.5" />
                              Emerald
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="font-display text-lg font-bold text-white">
                            {theme.name}
                          </h3>
                          {isSelectedZone && (
                            <span className="text-xs font-semibold text-blue-400">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-400">{theme.subtitle}</p>
                      </div>

                      {/* 3 Stage Selector Buttons */}
                      <div className="grid grid-cols-3 gap-1.5 bg-slate-950/70 p-1 rounded-lg border border-slate-800">
                        {ACT_ORDER.map((actNum) => {
                          const rec = saveData.stages[stageKey(zId, actNum)];
                          const active = isSelectedZone && selectedAct === actNum;
                          return (
                            <button
                              key={actNum}
                              type="button"
                              onClick={() => {
                                setSelectedZone(zId);
                                setSelectedAct(actNum);
                              }}
                              className={`py-1.5 px-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-blue-600 text-white'
                                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
                              }`}
                            >
                              {actNum === 3 ? 'Act 3 Boss' : `Act ${actNum}`}
                              {rec.bestRank && (
                                <span className={`ml-1 font-mono ${active ? 'text-amber-200' : RANK_STYLE[rec.bestRank]}`}>
                                  {rec.bestRank}
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400 font-mono tabular-nums">
                        <span>
                          Best{' '}
                          {currentStageRec.bestTimeMs !== null
                            ? formatTime(currentStageRec.bestTimeMs)
                            : '--:--.--'}
                        </span>
                        <span>
                          Rank{' '}
                          <strong
                            className={
                              currentStageRec.bestRank
                                ? RANK_STYLE[currentStageRec.bestRank]
                                : 'text-slate-500'
                            }
                          >
                            {currentStageRec.bestRank ?? '-'}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Custom Stage Builder Showcase */}
          <section id="custom-zones" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-white">Custom Stage Builder</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Place loops, springs, rings, dash pads, and badniks to design and test your own zones
                </p>
              </div>
              <button
                type="button"
                onClick={() => openLevelEditor()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
              >
                <Wrench className="w-3.5 h-3.5 text-amber-300" />
                Open Level Editor
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {customStages.map((stage) => {
                const theme = ZONE_THEMES[stage.themeId] ?? ZONE_THEMES['emerald-coast'];
                return (
                  <div
                    key={stage.id}
                    className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-amber-300">
                        {theme.name} · {stage.width}px
                      </div>
                      <h3 className="font-display text-lg font-bold text-white truncate">
                        {stage.name}
                      </h3>
                      <div className="text-xs text-slate-400 font-mono tabular-nums">
                        {stage.loops.length} loops · {stage.springs.length} springs · {stage.rings.length} rings · {stage.badniks.length} badniks
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleTestCustomStage(stage)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                        Play
                      </button>
                      <button
                        type="button"
                        onClick={() => openLevelEditor(stage.id)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        Edit
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Character Select */}
          <section id="heroes" className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <h2 className="font-display text-2xl font-bold text-white">
                {gameMode === 'trio' ? 'Pick 3 Characters (3 Mode)' : 'Choose Hero'}
              </h2>
              <span className="text-xs text-slate-400">
                {gameMode === 'trio' ? (
                  <>
                    Click a slot below, then click any character · Tag in-game with{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">Tab</kbd> or{' '}
                    <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">C</kbd>
                  </>
                ) : (
                  <>
                    Press <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 font-mono">Q</kbd> anytime to switch heroes
                  </>
                )}
              </span>
            </div>

            {gameMode === 'trio' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {([0, 1, 2] as const).map((slot) => {
                  const slotChar = CHARACTERS.find((c) => c.id === trioTeam[slot])!;
                  const isEditing = editingTrioSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setEditingTrioSlot(slot)}
                      className={`text-left p-3.5 rounded-xl border transition-all flex items-center gap-3 ${
                        isEditing
                          ? 'border-amber-400 bg-amber-500/10 ring-2 ring-amber-400/20'
                          : 'border-slate-800 bg-slate-900/70 hover:border-slate-700'
                      }`}
                    >
                      <CharacterEmblem character={slotChar.id} size={40} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                          <span className={isEditing ? 'text-amber-300' : 'text-slate-400'}>
                            Slot {slot + 1} · {slot === 0 ? 'Lead' : 'Tag'}
                          </span>
                          {isEditing && <span className="text-amber-300">Picking</span>}
                        </div>
                        <div className="font-display text-sm font-bold text-white truncate">
                          {slotChar.name}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{slotChar.role}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CHARACTERS.map((char) => {
                const slotIdx = trioTeam.indexOf(char.id);
                const isSelected =
                  gameMode === 'trio' ? slotIdx !== -1 : selectedChar === char.id;
                return (
                  <button
                    key={char.id}
                    type="button"
                    onClick={() => {
                      if (gameMode === 'trio') {
                        assignTrioHero(char.id);
                      } else {
                        setSelectedChar(char.id);
                      }
                    }}
                    className={`text-left p-5 rounded-xl border transition-all flex items-start gap-4 ${
                      isSelected
                        ? `${char.accent} ring-2 ${gameMode === 'trio' ? 'ring-amber-400/25' : 'ring-blue-500/20'}`
                        : 'border-slate-800 bg-slate-900/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="shrink-0">
                      <CharacterEmblem character={char.id} size={48} />
                    </div>
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-lg font-bold text-white">
                          {char.name}
                        </h3>
                        {gameMode === 'trio' && slotIdx !== -1 ? (
                          <span className="text-xs font-semibold text-amber-300">
                            Slot {slotIdx + 1}
                          </span>
                        ) : (
                          gameMode !== 'trio' &&
                          isSelected && (
                            <span className="text-xs font-semibold text-blue-400">
                              Active
                            </span>
                          )
                        )}
                      </div>
                      <div className="text-xs font-medium text-amber-300">
                        {char.role}
                      </div>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        {char.ability}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Controls & Mechanics */}
          <section id="controls" className="pt-6 border-t border-slate-800/80 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-3">
              <h2 className="font-display text-lg font-bold text-white">Controls</h2>
              <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 text-sm">
                <dt className="text-slate-400">Run & Steer</dt>
                <dd className="font-mono text-slate-200">← → or A / D</dd>
                <dt className="text-slate-400">Jump / Ability</dt>
                <dd className="font-mono text-slate-200">Space</dd>
                <dt className="text-slate-400">Elemental Shield (Air)</dt>
                <dd className="font-mono text-slate-200">Space (or ↓ + Space)</dd>
                <dt className="text-slate-400">Auto-Charge Peel-Out</dt>
                <dd className="font-mono text-slate-200">↑ + Space</dd>
                <dt className="text-slate-400">Roll / Spin Dash</dt>
                <dd className="font-mono text-slate-200">↓ + Space</dd>
                <dt className="text-slate-400">Super Transformation</dt>
                <dd className="font-mono text-slate-200">E or Shift (50+ Rings, 7 Emeralds)</dd>
                <dt className="text-slate-400">Tag Hero (3 Mode)</dt>
                <dd className="font-mono text-slate-200">Tab, C, or 1 / 2 / 3</dd>
                <dt className="text-slate-400">Character Select</dt>
                <dd className="font-mono text-slate-200">Q</dd>
                <dt className="text-slate-400">Pause / Restart</dt>
                <dd className="font-mono text-slate-200">P or Esc / R</dd>
              </dl>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <h2 className="font-display text-lg font-bold text-white">Elemental Shields & Super Forms</h2>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Break elemental monitors for the <span className="text-orange-400 font-medium">Fire Shield</span> (flame air dash &amp; fire immunity), <span className="text-cyan-400 font-medium">Bubble Shield</span> (high bounce slam), or <span className="text-yellow-300 font-medium">Lightning Shield</span> (ring magnet &amp; electric double jump). Collect all 7 Chaos Emeralds across the 7 Act 3 Bosses to unlock <span className="text-yellow-300 font-medium">Super Transformations</span>.
                </p>
              </div>
              <div className="space-y-2">
                <h3 className="font-display text-base font-bold text-white">3 Mode Squad & Time Attack</h3>
                <p className="text-sm text-slate-400 leading-relaxed">
                  Pick a 3-hero team in <span className="text-amber-300 font-medium">3 Mode</span> to swap speed, flight, and climbing mid-run, or race your Personal Best Ghost in Time Attack. All stages grade from <span className="font-mono text-slate-200">F, D, C, B, A, S, P</span> up to <span className="font-mono text-emerald-300">E</span>.
                </p>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* LEVEL EDITOR VIEW */}
      {gameState === 'LEVEL_EDITOR' && (
        <LevelEditor
          stages={customStages}
          activeStageId={activeCustomStageId}
          selectedChar={activeHeroId}
          onSelectStage={setActiveCustomStageId}
          onUpdateStage={handleUpdateCustomStage}
          onCreateStage={handleCreateCustomStage}
          onDeleteStage={handleDeleteCustomStage}
          onTestStage={handleTestCustomStage}
          onBackToMenu={handleReturnToMenu}
        />
      )}

      {/* ACTIVE GAME VIEW */}
      {isPlayingView && (
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-5 flex flex-col justify-center">
          <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl">
            <GameCanvas
              zoneId={selectedZone}
              act={selectedAct}
              character={activeHeroId}
              trioPartners={trioPartners}
              mode={gameMode}
              unlockedEmeraldsCount={saveData.chaosEmeralds.length}
              pbTimeMs={testingCustomLevel ? null : activeStageRec.bestTimeMs}
              pbGhost={testingCustomLevel ? undefined : activeStageRec.ghost}
              customLevel={testingCustomLevel ?? undefined}
              superTriggerKey={superTriggerKey}
              runKey={runKey}
              paused={gameState !== 'PLAYING'}
              touchRef={touchRef}
              onHudUpdate={setHud}
              onTogglePause={handleTogglePause}
              onOpenCharSelect={handleOpenCharSelect}
              onTagSwap={handleTagSwap}
              onRestart={handleRestart}
              onZoneClear={handleZoneClear}
              onGameOver={handleGameOver}
            />

            {/* Top-Left Classic Arcade HUD */}
            <div className="pointer-events-none absolute top-3 left-3 md:top-4 md:left-4 bg-slate-950/75 backdrop-blur-sm border border-slate-700/60 rounded-xl px-3.5 py-2.5 flex items-center gap-5 text-xs md:text-sm">
              <div>
                <div className="text-[10px] font-semibold text-amber-300 tracking-wider">SCORE</div>
                <div className="font-mono font-bold text-white tabular-nums">
                  {hud.score.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-amber-300 tracking-wider">TIME</div>
                <div className="font-mono font-bold text-white tabular-nums flex items-baseline gap-2">
                  <span>{formatTime(hud.elapsedMs)}</span>
                  {hud.mode === 'time-attack' && hud.splitDeltaMs !== null && (
                    <span
                      className={`text-[11px] font-bold ${
                        hud.splitDeltaMs <= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {formatSplit(hud.splitDeltaMs)}
                    </span>
                  )}
                </div>
              </div>
              <div>
                <div className="text-[10px] font-semibold text-amber-300 tracking-wider">RINGS</div>
                <div
                  className={`font-mono font-bold tabular-nums flex items-center gap-1.5 ${
                    hud.rings === 0 ? 'text-red-400' : 'text-yellow-300'
                  }`}
                >
                  <span>{hud.rings}</span>
                  {hud.rings === 0 && hud.shieldType === 'none' && !hud.isSuper && (
                    <span className="text-[10px] font-sans font-semibold text-red-400">
                      DANGER
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Boss HP Bar (Act 3 Boss Fight) */}
            {hud.bossHp !== null && hud.bossMaxHp !== null && (
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 bg-slate-950/85 backdrop-blur-sm border border-slate-700/70 rounded-xl px-4 py-2 min-w-[230px] space-y-1">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-amber-300">{hud.bossName}</span>
                  <span className="font-mono text-white tabular-nums">
                    {hud.bossHp}/{hud.bossMaxHp}
                  </span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-500 transition-[width] duration-150"
                    style={{ width: `${(hud.bossHp / hud.bossMaxHp) * 100}%` }}
                  />
                </div>
                <div className="text-[10px] text-center font-medium">
                  {hud.bossNoDamageStreak ? (
                    <span className="text-emerald-400">No-Damage Emerald Run Active</span>
                  ) : (
                    <span className="text-slate-400">Damage Taken (Emerald Missed)</span>
                  )}
                </div>
              </div>
            )}

            {/* Super Transformation Prompt Button */}
            {hud.canTransformSuper && (
              <button
                type="button"
                onClick={() => setSuperTriggerKey((k) => k + 1)}
                className="pointer-events-auto absolute bottom-5 left-4 bg-yellow-400 hover:bg-yellow-300 text-slate-950 font-display font-extrabold text-xs px-3.5 py-2 rounded-lg shadow-lg flex items-center gap-1.5 transition-colors"
              >
                <Sparkles className="w-4 h-4" />
                Super Transform (E)
              </button>
            )}

            {/* Peel-Out Auto-Charge Indicator */}
            {hud.peeloutChargePct > 0 && (
              <div className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 bg-slate-950/85 border border-amber-400/50 rounded-lg px-3.5 py-1.5 flex items-center gap-3 text-xs">
                <span className="font-semibold text-amber-300">Super Peel-Out</span>
                <div className="w-24 h-2 bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-400"
                    style={{ width: `${hud.peeloutChargePct}%` }}
                  />
                </div>
              </div>
            )}

            {/* Top-Right Status & Lives */}
            <div className="pointer-events-none absolute top-3 right-3 md:top-4 md:right-4 bg-slate-950/75 backdrop-blur-sm border border-slate-700/60 rounded-xl px-3.5 py-2 flex items-center gap-4 text-xs">
              {hud.isSuper && (
                <div className="flex items-center gap-1 text-yellow-300 font-bold">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>SUPER</span>
                </div>
              )}
              <ShieldBadge shieldType={hud.shieldType} />
              {hud.speedBoostSec > 0 && (
                <div className="flex items-center gap-1 text-orange-400 font-semibold tabular-nums">
                  <Zap className="w-3.5 h-3.5" />
                  <span>{hud.speedBoostSec}s</span>
                </div>
              )}
              {hud.invincibleSec > 0 && (
                <div className="text-yellow-300 font-semibold tabular-nums">
                  Star {hud.invincibleSec}s
                </div>
              )}
              <div className="font-mono font-bold text-slate-200 tabular-nums">
                {hud.speedKmh} km/h
              </div>
              <div className="flex items-center gap-2 pl-2 border-l border-slate-700">
                {hud.mode === 'trio' ? (
                  <div className="pointer-events-auto flex items-center gap-1">
                    {trioTeam.map((heroId, idx) => {
                      const isActiveSlot = activeTrioSlot === idx;
                      return (
                        <button
                          key={`${heroId}-${idx}`}
                          type="button"
                          onClick={() => handleTagSwap(idx)}
                          title={`Tag ${CHARACTERS.find((c) => c.id === heroId)?.name} (${idx + 1})`}
                          className={`relative p-0.5 rounded-lg transition-all ${
                            isActiveSlot
                              ? 'bg-amber-400/20 ring-2 ring-amber-400'
                              : 'opacity-60 hover:opacity-100'
                          }`}
                        >
                          <CharacterEmblem character={heroId} size={22} />
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <CharacterEmblem character={hud.character} size={22} />
                )}
                <span className="font-mono font-bold text-white tabular-nums">
                  ×{hud.lives}
                </span>
              </div>
            </div>

            {/* Bottom Progress Strip */}
            <div className="pointer-events-none absolute bottom-0 inset-x-0 h-1 bg-slate-900/80">
              <div
                className="h-full bg-blue-500 transition-[width] duration-150"
                style={{ width: `${hud.progressPct}%` }}
              />
            </div>

            {/* CHARACTER SELECT OVERLAY (Q Keybind) */}
            {gameState === 'CHAR_SELECT' && (
              <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3">
                <div className="w-full max-w-4xl max-h-full overflow-y-auto rounded-2xl bg-slate-900 border border-slate-700 p-4 space-y-3 shadow-2xl">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-amber-300">
                        {gameMode === 'trio'
                          ? 'Pick Slot 1–3, then choose heroes · Enter or Space to resume'
                          : 'Press Q to cycle · Enter or Space to resume'}
                      </div>
                      <h2 className="font-display text-xl font-extrabold text-white">
                        {gameMode === 'trio' ? '3 Mode Squad Select' : 'Character Select'}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                    >
                      Resume
                    </button>
                  </div>

                  {gameMode === 'trio' && (
                    <div className="grid grid-cols-3 gap-2">
                      {([0, 1, 2] as const).map((slot) => {
                        const slotChar = CHARACTERS.find((c) => c.id === trioTeam[slot])!;
                        const isEditing = editingTrioSlot === slot;
                        return (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setEditingTrioSlot(slot)}
                            className={`text-left p-2 rounded-xl border transition-all flex items-center gap-2 ${
                              isEditing
                                ? 'border-amber-400 bg-amber-500/15 ring-1 ring-amber-400/40'
                                : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
                            }`}
                          >
                            <CharacterEmblem character={slotChar.id} size={26} />
                            <div className="min-w-0">
                              <div className="text-[10px] font-semibold text-amber-300">
                                Slot {slot + 1}
                              </div>
                              <div className="font-display text-xs font-bold text-white truncate">
                                {slotChar.name}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                    {CHARACTERS.map((char) => {
                      const slotIdx = trioTeam.indexOf(char.id);
                      const active =
                        gameMode === 'trio' ? slotIdx !== -1 : selectedChar === char.id;
                      return (
                        <button
                          key={char.id}
                          type="button"
                          onClick={() => {
                            if (gameMode === 'trio') {
                              assignTrioHero(char.id);
                            } else {
                              setSelectedChar(char.id);
                              handleTogglePause();
                            }
                          }}
                          className={`text-left p-2.5 rounded-xl border transition-all space-y-1 ${
                            active
                              ? `${char.accent} ring-2 ${gameMode === 'trio' ? 'ring-amber-400/35' : 'ring-blue-500/30'}`
                              : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <CharacterEmblem character={char.id} size={30} />
                            {gameMode === 'trio' && slotIdx !== -1 ? (
                              <span className="text-[11px] font-semibold text-amber-300">
                                Slot {slotIdx + 1}
                              </span>
                            ) : (
                              gameMode !== 'trio' &&
                              active && (
                                <span className="text-[11px] font-semibold text-blue-400">
                                  Active
                                </span>
                              )
                            )}
                          </div>
                          <div>
                            <div className="font-display text-xs font-bold text-white truncate">{char.name}</div>
                            <div className="text-[10px] font-medium text-amber-300 truncate">{char.role}</div>
                          </div>
                          <p className="text-[10px] text-slate-400 leading-snug line-clamp-2">{char.ability}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* PAUSE MODAL */}
            {gameState === 'PAUSED' && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-6">
                <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 text-center space-y-5 shadow-2xl">
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-amber-300">
                      {hud.zoneName} · Act {hud.act}
                    </div>
                    <h2 className="font-display text-2xl font-extrabold text-white">
                      Game Paused
                    </h2>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={handleTogglePause}
                      className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors"
                    >
                      Resume
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenCharSelect}
                      className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors"
                    >
                      Switch Hero (Q)
                    </button>
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors"
                    >
                      Restart Stage
                    </button>
                    {testingCustomLevel && (
                      <button
                        type="button"
                        onClick={() => openLevelEditor()}
                        className="w-full py-2.5 px-4 rounded-lg bg-amber-500/20 border border-amber-500/40 hover:bg-amber-500/30 text-amber-200 font-semibold text-sm transition-colors"
                      >
                        Back to Editor
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleReturnToMenu}
                      className="w-full py-2.5 px-4 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-colors"
                    >
                      Back to Menu
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ZONE CLEAR MODAL */}
            {gameState === 'ZONE_CLEAR' && clearStats && (
              <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-6">
                <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-5 shadow-2xl">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-emerald-400">
                        {clearStats.mode === 'time-attack'
                          ? 'Time Attack'
                          : clearStats.mode === 'trio'
                            ? `3 Mode · Act ${clearStats.act}`
                            : `Act ${clearStats.act}`}{' '}
                        Complete
                      </div>
                      <h2 className="font-display text-2xl font-extrabold text-white">
                        {ZONE_THEMES[clearStats.zoneId].name}
                      </h2>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">Rank (F–E)</div>
                      <div className={`font-display text-4xl font-extrabold ${RANK_STYLE[clearStats.rank]}`}>
                        {clearStats.rank}
                      </div>
                    </div>
                  </div>

                  {clearStats.earnedEmerald && clearStats.emeraldName && (
                    <div className="rounded-xl bg-slate-950/80 border border-emerald-500/40 px-4 py-3 flex items-center gap-3">
                      <Gem
                        className="w-6 h-6 shrink-0"
                        style={{ color: clearStats.emeraldColor ?? '#10B981' }}
                      />
                      <div className="text-xs">
                        <div className="font-bold text-white">
                          {clearStats.emeraldName} Acquired
                        </div>
                        <div className="text-slate-400">
                          Cleared the boss fight without taking damage
                        </div>
                      </div>
                    </div>
                  )}

                  <dl className="space-y-2 text-sm border-y border-slate-800 py-4 font-mono tabular-nums">
                    <div className="flex justify-between">
                      <dt className="text-slate-400 font-sans">Clear Time</dt>
                      <dd className="text-white">
                        {formatTime(clearStats.elapsedMs)}
                        {clearStats.isNewBestTime && (
                          <span className="ml-2 text-emerald-400 font-sans text-xs font-semibold">
                            New Best · Ghost Saved
                          </span>
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400 font-sans">Base Score</dt>
                      <dd className="text-slate-200">{clearStats.baseScore.toLocaleString()}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400 font-sans">Time Bonus</dt>
                      <dd className="text-sky-300">+{clearStats.timeBonus.toLocaleString()}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-400 font-sans">
                        Ring Bonus ({clearStats.ringsCollected} × 100)
                      </dt>
                      <dd className="text-yellow-300">+{clearStats.ringBonus.toLocaleString()}</dd>
                    </div>
                    {clearStats.noDamageBonus > 0 && (
                      <div className="flex justify-between">
                        <dt className="text-slate-400 font-sans">No-Damage Boss Bonus</dt>
                        <dd className="text-emerald-300">
                          +{clearStats.noDamageBonus.toLocaleString()}
                        </dd>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-slate-800 text-base font-bold">
                      <dt className="text-white font-sans">Total Score</dt>
                      <dd className="text-white">
                        {clearStats.totalScore.toLocaleString()}
                      </dd>
                    </div>
                  </dl>

                  <div className="flex items-center gap-3">
                    {testingCustomLevel ? (
                      <button
                        type="button"
                        onClick={() => openLevelEditor()}
                        className="flex-1 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                      >
                        Back to Editor
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const next = getNextStage();
                          startStage(next.zoneId, next.act, selectedChar, gameMode);
                        }}
                        className="flex-1 py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                      >
                        {selectedAct < 3 ? `Next: Act ${selectedAct + 1}` : 'Next Zone'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm transition-colors whitespace-nowrap"
                    >
                      Play Again
                    </button>
                    <button
                      type="button"
                      onClick={handleReturnToMenu}
                      className="py-2.5 px-4 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-colors whitespace-nowrap"
                    >
                      Menu
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* GAME OVER MODAL */}
            {gameState === 'GAME_OVER' && (
              <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-6">
                <div className="w-full max-w-sm rounded-2xl bg-slate-900 border border-slate-700 p-6 text-center space-y-5 shadow-2xl">
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-red-400">
                      Out of Lives
                    </div>
                    <h2 className="font-display text-3xl font-extrabold text-white">
                      Game Over
                    </h2>
                    <p className="text-sm text-slate-400 pt-1">
                      Final Score: <span className="font-mono text-white tabular-nums">{hud.score.toLocaleString()}</span>
                    </p>
                  </div>
                  <div className="flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={handleRestart}
                      className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-colors"
                    >
                      Play Again
                    </button>
                    {testingCustomLevel && (
                      <button
                        type="button"
                        onClick={() => openLevelEditor()}
                        className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold text-sm transition-colors"
                      >
                        Back to Editor
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleReturnToMenu}
                      className="w-full py-2.5 px-4 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-300 font-medium text-sm transition-colors"
                    >
                      Back to Menu
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Slim Action Strip Below Canvas */}
          <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 text-slate-400">
              <span className="font-semibold text-slate-200">
                {testingCustomLevel ? hud.zoneName : `${hud.zoneName} · Act ${hud.act}`}
              </span>
              <span aria-hidden="true">·</span>
              <span>Progress {hud.progressPct}%</span>
              <span aria-hidden="true" className="hidden lg:inline">·</span>
              <span className="hidden lg:inline">
                Space: Jump · ↑+Space: Peel-Out · E: Super · {hud.mode === 'trio' ? 'Tab/C: Tag · ' : ''}Q: Hero
              </span>
            </div>

            <div className="flex items-center gap-2">
              {testingCustomLevel && (
                <button
                  type="button"
                  onClick={() => openLevelEditor()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-amber-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Back to Editor</span>
                </button>
              )}
              {hud.mode === 'trio' && (
                <button
                  type="button"
                  onClick={() => handleTagSwap()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 hover:bg-amber-500/25 text-amber-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Tag (Tab)</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleOpenCharSelect}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5 text-blue-400" />
                <span>{hud.mode === 'trio' ? 'Squad (Q)' : 'Hero (Q)'}</span>
              </button>
              <button
                type="button"
                onClick={handleTogglePause}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                {gameState === 'PAUSED' ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>{gameState === 'PAUSED' ? 'Resume' : 'Pause'}</span>
              </button>
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
              <button
                type="button"
                onClick={toggleSfx}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                {sfxOn ? <Volume2 className="w-3.5 h-3.5 text-emerald-400" /> : <VolumeX className="w-3.5 h-3.5 text-slate-500" />}
                <span>SFX</span>
              </button>
              <button
                type="button"
                onClick={toggleMusic}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 transition-colors whitespace-nowrap shrink-0"
              >
                <Music className={`w-3.5 h-3.5 ${musicOn ? 'text-blue-400' : 'text-slate-500'}`} />
                <span>Music</span>
              </button>
              <button
                type="button"
                onClick={() => setShowTouchPad((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  showTouchPad
                    ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                    : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-200'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>Touch Pad</span>
              </button>
            </div>
          </div>

          {showTouchPad && <TouchControls touchRef={touchRef} />}
        </main>
      )}
    </div>
  );
}
