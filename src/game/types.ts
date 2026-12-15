export type CharacterId =
  | 'sonic'
  | 'tails'
  | 'knuckles'
  | 'amy'
  | 'shadow'
  | 'trip'
  | 'silver'
  | 'blaze'
  | 'metal'
  | 'rouge';

export type ZoneId =
  | 'emerald-coast'
  | 'sunset-canyon'
  | 'starlight-foundry'
  | 'glacier-peaks'
  | 'mystic-canopy'
  | 'magma-core'
  | 'orbital-colony';

export type ActNumber = 1 | 2 | 3;

export type GameMode = 'adventure' | 'time-attack' | 'trio';

export type ShieldType = 'none' | 'normal' | 'fire' | 'bubble' | 'lightning';

export type StageRank = 'F' | 'D' | 'C' | 'B' | 'A' | 'S' | 'P' | 'E';

export const RANK_ORDER: StageRank[] = ['F', 'D', 'C', 'B', 'A', 'S', 'P', 'E'];

export type GameState =
  | 'TITLE_MENU'
  | 'LEVEL_EDITOR'
  | 'PLAYING'
  | 'PAUSED'
  | 'CHAR_SELECT'
  | 'ZONE_CLEAR'
  | 'GAME_OVER';

export type EditorToolId =
  | 'loop'
  | 'spring-yellow'
  | 'spring-red'
  | 'spring-right'
  | 'ring'
  | 'ring-line'
  | 'motobug'
  | 'buzzbomber'
  | 'chopper'
  | 'dash-pad'
  | 'platform'
  | 'spikes'
  | 'monitor-fire'
  | 'monitor-bubble'
  | 'monitor-lightning'
  | 'monitor-rings'
  | 'checkpoint'
  | 'spawn'
  | 'goal'
  | 'erase';

export interface CustomStageData {
  id: string;
  name: string;
  themeId: ZoneId;
  width: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  groundPreset: 'flat' | 'hills' | 'canyon';
  platforms: TerrainSpan[];
  loops: LoopDef[];
  rings: Array<{ x: number; y: number }>;
  springs: Array<{ x: number; y: number; color: 'red' | 'yellow'; dir: SpringDirection }>;
  dashPads: DashPadDef[];
  spikes: SpikeDef[];
  monitors: Array<{ x: number; y: number; type: MonitorType }>;
  checkpoints: Array<{ x: number; y: number }>;
  badniks: Array<{
    type: BadnikType;
    x: number;
    y: number;
  }>;
  updatedAt: number;
}

export interface GhostFrame {
  x: number;
  y: number;
  facing: 1 | -1;
  ball: boolean;
}

export interface TerrainSpan {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  curve: 'linear' | 'sine' | 'concave';
  oneWay?: boolean;
  style?: 'ground' | 'bridge' | 'steel' | 'platform';
}

export interface MovingPlatform {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  axis: 'x' | 'y';
  range: number;
  speed: number;
  phase: number;
  currX?: number;
  currY?: number;
  prevX?: number;
  prevY?: number;
}

export interface SolidWall {
  x: number;
  y: number;
  w: number;
  h: number;
  style?: 'earth' | 'stone' | 'steel';
}

export interface LoopDef {
  cx: number;
  cy: number;
  radius: number;
}

export interface RingDef {
  id: number;
  x: number;
  y: number;
  collected: boolean;
}

export interface ScatteredRing {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  pickupDelay: number;
}

export type SpringDirection = 'up' | 'up-right' | 'up-left' | 'right' | 'left';

export interface SpringDef {
  x: number;
  y: number;
  color: 'red' | 'yellow';
  dir: SpringDirection;
  compressTimer: number;
}

export interface DashPadDef {
  x: number;
  y: number;
  dir: 1 | -1;
}

export interface SpikeDef {
  x: number;
  y: number;
  count: number;
}

export type MonitorType =
  | 'rings'
  | 'shield'
  | 'fire-shield'
  | 'bubble-shield'
  | 'lightning-shield'
  | 'speed'
  | 'invincible'
  | 'life';

export interface MonitorDef {
  id: number;
  x: number;
  y: number;
  type: MonitorType;
  broken: boolean;
}

export interface CheckpointDef {
  id: number;
  x: number;
  y: number;
  activated: boolean;
  spinTimer: number;
}

export type BadnikType = 'motobug' | 'buzzbomber' | 'chopper';

export interface BadnikDef {
  id: number;
  type: BadnikType;
  x: number;
  y: number;
  startX: number;
  startY: number;
  minX: number;
  maxX: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  phase: number;
  alive: boolean;
}

export type BossVariant =
  | 'wrecking-ball'
  | 'drill-hopper'
  | 'laser-cruiser'
  | 'frost-crusher'
  | 'vine-spinner'
  | 'magma-core'
  | 'orbital-titan';

export interface BossProjectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  life: number;
  bounces?: boolean;
  element?: 'fire' | 'ice' | 'energy';
}

export interface BossState {
  variant: BossVariant;
  name: string;
  arenaMinX: number;
  arenaMaxX: number;
  floorY: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  phaseTimer: number;
  swingAngle: number;
  active: boolean;
  defeated: boolean;
  defeatTimer: number;
  projectiles: BossProjectile[];
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'dust' | 'smoke' | 'ring' | 'shield' | 'flicky' | 'emerald';
}

export interface ScorePopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
}

export interface ZoneTheme {
  id: ZoneId;
  name: string;
  subtitle: string;
  parTimeSec: number;
  artworkPath: string;
  emeraldName: string;
  emeraldColor: string;
  skyTop: string;
  skyBottom: string;
  accentColor: string;
  groundFill: string;
  groundAlt: string;
  topTrim: string;
  topTrimDark: string;
  waterColor: string;
  bgHillFar: string;
  bgHillNear: string;
}

export interface ZoneLevel {
  theme: ZoneTheme;
  act: ActNumber;
  width: number;
  pitY: number;
  spawnX: number;
  spawnY: number;
  goalX: number;
  goalY: number;
  hasBoss: boolean;
  boss: BossState | null;
  spans: TerrainSpan[];
  walls: SolidWall[];
  movingPlatforms: MovingPlatform[];
  loops: LoopDef[];
  rings: RingDef[];
  springs: SpringDef[];
  dashPads: DashPadDef[];
  spikes: SpikeDef[];
  monitors: MonitorDef[];
  checkpoints: CheckpointDef[];
  badniks: BadnikDef[];
  decorations: Array<{
    x: number;
    y: number;
    kind:
      | 'palm'
      | 'flower'
      | 'totem'
      | 'cactus'
      | 'pillar'
      | 'lamp'
      | 'waterfall'
      | 'crystal'
      | 'vine'
      | 'geyser'
      | 'thruster';
    h?: number;
  }>;
}

export interface PlayerState {
  character: CharacterId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  gsp: number;
  grounded: boolean;
  groundAngle: number;
  facing: 1 | -1;
  rolling: boolean;
  jumping: boolean;
  crouching: boolean;
  lookingUp: boolean;
  spinDashCharge: number;
  peeloutCharge: number;
  peeloutActive: boolean;
  dropDashCharge: number;
  dropDashReady: boolean;
  flying: boolean;
  flyStamina: number;
  gliding: boolean;
  climbing: boolean;
  climbWallSide: 1 | -1 | 0;
  airActionUsed: boolean;
  shieldActionUsed: boolean;
  hammerTimer: number;
  chaosDashTimer: number;
  psychicTimer: number;
  fireSpinTimer: number;
  overdriveTimer: number;
  fireDashingTimer: number;
  bubbleBouncing: boolean;
  isSuper: boolean;
  superRingDrainTimer: number;
  invulnTimer: number;
  invincibleTimer: number;
  speedShoesTimer: number;
  shieldType: ShieldType;
  comboCount: number;
  animTime: number;
  loopState: {
    loopIndex: number;
    angle: number;
    direction: 1 | -1;
    progress: number;
  } | null;
  loopCooldown: number;
  trail: Array<{ x: number; y: number; angle: number; alpha: number }>;
}

export interface HudSnapshot {
  mode: GameMode;
  score: number;
  rings: number;
  lives: number;
  elapsedMs: number;
  speedKmh: number;
  shieldType: ShieldType;
  isSuper: boolean;
  canTransformSuper: boolean;
  speedBoostSec: number;
  invincibleSec: number;
  flyStamina: number;
  peeloutChargePct: number;
  zoneName: string;
  act: ActNumber;
  character: CharacterId;
  progressPct: number;
  bossHp: number | null;
  bossMaxHp: number | null;
  bossName: string | null;
  bossNoDamageStreak: boolean;
  pbTimeMs: number | null;
  splitDeltaMs: number | null;
}

export interface StageRecord {
  bestTimeMs: number | null;
  bestScore: number;
  bestRings: number;
  bestRank: StageRank | null;
  ghost?: GhostFrame[];
}

export type StageKey = `${ZoneId}:act${ActNumber}`;

export interface SaveData {
  stages: Record<StageKey, StageRecord>;
  chaosEmeralds: ZoneId[];
}

export interface ZoneClearStats {
  mode: GameMode;
  zoneId: ZoneId;
  act: ActNumber;
  character: CharacterId;
  elapsedMs: number;
  baseScore: number;
  timeBonus: number;
  ringBonus: number;
  noDamageBonus: number;
  totalScore: number;
  ringsCollected: number;
  deaths: number;
  tookDamageInBoss: boolean;
  earnedEmerald: boolean;
  emeraldName: string | null;
  emeraldColor: string | null;
  rank: StageRank;
  isNewBestTime: boolean;
  isNewHighScore: boolean;
  ghostFrames?: GhostFrame[];
}
