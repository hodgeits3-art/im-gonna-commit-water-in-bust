import { soundEngine } from './audio';
import { cloneZoneLevel } from './customLevels';
import { createZoneLevel, evaluateSpan } from './levels';
import { renderGameFrame, VIEW_H, VIEW_W } from './renderer';
import {
  ActNumber,
  CharacterId,
  GameMode,
  GhostFrame,
  HudSnapshot,
  Particle,
  PlayerState,
  ScatteredRing,
  ScorePopup,
  StageRank,
  TerrainSpan,
  ZoneClearStats,
  ZoneId,
  ZoneLevel,
} from './types';

export interface InputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  jumpJustReleased: boolean;
}

export interface EngineOptions {
  mode?: GameMode;
  unlockedEmeraldsCount?: number;
  pbTimeMs?: number | null;
  pbGhost?: GhostFrame[];
  customLevel?: ZoneLevel;
  trioPartners?: CharacterId[];
}

interface PartnerMotionFrame {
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
  spinDashCharge: number;
  peeloutCharge: number;
  peeloutActive: boolean;
  flying: boolean;
  gliding: boolean;
  animTime: number;
}

const PLAYER_RADIUS = 16;

export class GameEngine {
  public level: ZoneLevel;
  public player: PlayerState;
  public partnerBodies: PlayerState[] = [];
  private playerHistory: PartnerMotionFrame[] = [];
  public scatteredRings: ScatteredRing[] = [];
  public particles: Particle[] = [];
  public popups: ScorePopup[] = [];

  public mode: GameMode;
  public unlockedEmeraldsCount: number;
  public pbTimeMs: number | null;
  public pbGhost: GhostFrame[];
  public recordedGhost: GhostFrame[] = [];

  public score = 0;
  public rings = 0;
  public nextLifeRingMilestone = 100;
  public lives = 3;
  public deaths = 0;
  public elapsedMs = 0;
  public tick = 0;
  public camX = 0;
  public camY = 0;
  public respawnX = 120;
  public respawnY = 400;

  public deathTimer = 0;
  public goalTriggered = false;
  public goalSpinTimer = 0;
  public goalFinishTimer = 0;
  public tookDamageInBoss = false;
  public emeraldDisplayTimer = 0;

  private onZoneClear: (stats: Omit<ZoneClearStats, 'isNewBestTime' | 'isNewHighScore'>) => void;
  private onGameOver: () => void;

  constructor(
    zoneId: ZoneId,
    act: ActNumber,
    character: CharacterId,
    onZoneClear: (stats: Omit<ZoneClearStats, 'isNewBestTime' | 'isNewHighScore'>) => void,
    onGameOver: () => void,
    options: EngineOptions = {}
  ) {
    this.level = options.customLevel
      ? cloneZoneLevel(options.customLevel)
      : createZoneLevel(zoneId, act);
    this.mode = options.mode ?? 'adventure';
    this.unlockedEmeraldsCount = options.unlockedEmeraldsCount ?? 0;
    this.pbTimeMs = options.pbTimeMs ?? null;
    this.pbGhost = options.pbGhost ?? [];

    this.respawnX = this.level.spawnX;
    this.respawnY = this.level.spawnY;
    this.player = this.createPlayer(character, this.respawnX, this.respawnY);
    this.initPartners(options.trioPartners ?? []);
    this.onZoneClear = onZoneClear;
    this.onGameOver = onGameOver;
    this.camX = Math.max(0, this.player.x - VIEW_W * 0.35);
    this.camY = Math.max(0, this.player.y - VIEW_H * 0.55);
  }

  private initPartners(partners: CharacterId[]) {
    this.playerHistory = [];
    this.partnerBodies = partners.map((charId, idx) => {
      const body = this.createPlayer(
        charId,
        Math.max(24, this.player.x - 28 * (idx + 1)),
        this.player.y
      );
      body.grounded = true;
      return body;
    });
  }

  public setSquad(character: CharacterId, partners: CharacterId[], withTagEffect = false) {
    const prevLeader = this.player.character;
    const leaderChanged = prevLeader !== character;

    if (leaderChanged) {
      const incomingPartner = this.partnerBodies.find((b) => b.character === character);
      const swapSpot = incomingPartner
        ? {
            x: incomingPartner.x,
            y: incomingPartner.y,
            facing: incomingPartner.facing,
            groundAngle: incomingPartner.groundAngle,
          }
        : null;

      this.setCharacter(character, withTagEffect);

      const oldBodies = this.partnerBodies;
      this.partnerBodies = partners.map((partnerId, idx) => {
        if (partnerId === prevLeader && swapSpot) {
          const body = this.createPlayer(partnerId, swapSpot.x, swapSpot.y);
          body.facing = swapSpot.facing;
          body.groundAngle = swapSpot.groundAngle;
          body.grounded = this.player.grounded;
          if (withTagEffect && !this.goalTriggered && this.deathTimer <= 0) {
            for (let i = 0; i < 8; i++) {
              const a = (i / 8) * Math.PI * 2;
              this.particles.push({
                x: body.x,
                y: body.y,
                vx: Math.cos(a) * 2.2,
                vy: Math.sin(a) * 2.2,
                life: 14,
                maxLife: 14,
                size: 3,
                color: '#38BDF8',
                kind: 'spark',
              });
            }
          }
          return body;
        }
        const existing = oldBodies.find((b) => b.character === partnerId);
        if (existing) return existing;
        const body = this.createPlayer(
          partnerId,
          Math.max(24, this.player.x - 28 * (idx + 1)),
          this.player.y
        );
        body.grounded = this.player.grounded;
        return body;
      });
      return;
    }

    const oldBodies = this.partnerBodies;
    const sameOrder =
      oldBodies.length === partners.length &&
      oldBodies.every((b, idx) => b.character === partners[idx]);
    if (!sameOrder) {
      this.partnerBodies = partners.map((partnerId, idx) => {
        const existing = oldBodies.find((b) => b.character === partnerId);
        if (existing) return existing;
        const body = this.createPlayer(
          partnerId,
          Math.max(24, this.player.x - 28 * (idx + 1)),
          this.player.y
        );
        body.grounded = this.player.grounded;
        return body;
      });
    }
  }

  public setCharacter(character: CharacterId, withTagEffect = false) {
    if (this.player.character === character) return;
    this.player.character = character;
    this.player.flying = false;
    this.player.gliding = false;
    this.player.climbing = false;
    this.player.airActionUsed = false;
    this.player.shieldActionUsed = false;
    this.player.flyStamina = 1;
    this.player.hammerTimer = 0;
    this.player.chaosDashTimer = 0;
    this.player.psychicTimer = 0;
    this.player.fireSpinTimer = 0;
    this.player.overdriveTimer = 0;
    this.player.fireDashingTimer = 0;
    this.player.bubbleBouncing = false;
    this.player.dropDashCharge = 0;
    this.player.dropDashReady = false;

    if (withTagEffect && !this.goalTriggered && this.deathTimer <= 0) {
      soundEngine.playTagSwap();
      this.popups.push({
        x: this.player.x,
        y: this.player.y - 34,
        text: 'TAG!',
        color: '#38BDF8',
        life: 36,
      });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        this.particles.push({
          x: this.player.x,
          y: this.player.y,
          vx: Math.cos(a) * (2.6 + Math.random() * 2),
          vy: Math.sin(a) * (2.6 + Math.random() * 2),
          life: 18,
          maxLife: 18,
          size: 3.5,
          color: i % 2 === 0 ? '#38BDF8' : '#FACC15',
          kind: 'spark',
        });
      }
    }
  }

  public tryTransformSuper(): boolean {
    const p = this.player;
    if (
      p.isSuper ||
      this.unlockedEmeraldsCount < 7 ||
      this.rings < 50 ||
      this.goalTriggered ||
      this.deathTimer > 0
    ) {
      return false;
    }

    p.isSuper = true;
    p.superRingDrainTimer = 0;
    p.flyStamina = 1;
    p.airActionUsed = false;
    p.shieldActionUsed = false;
    if (p.grounded) {
      p.vy = -4.2;
      p.grounded = false;
      p.jumping = true;
    }

    soundEngine.playSuperTransform();
    this.popups.push({
      x: p.x,
      y: p.y - 36,
      text: 'SUPER FORM!',
      color: '#FDE047',
      life: 65,
    });
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: Math.cos(a) * (3 + Math.random() * 2),
        vy: Math.sin(a) * (3 + Math.random() * 2),
        life: 28,
        maxLife: 28,
        size: 4,
        color: i % 2 === 0 ? '#FDE047' : '#FFFFFF',
        kind: 'spark',
      });
    }
    return true;
  }

  private createPlayer(character: CharacterId, x: number, y: number): PlayerState {
    return {
      character,
      x,
      y,
      vx: 0,
      vy: 0,
      gsp: 0,
      grounded: false,
      groundAngle: 0,
      facing: 1,
      rolling: false,
      jumping: false,
      crouching: false,
      lookingUp: false,
      spinDashCharge: 0,
      peeloutCharge: 0,
      peeloutActive: false,
      dropDashCharge: 0,
      dropDashReady: false,
      flying: false,
      flyStamina: 1,
      gliding: false,
      climbing: false,
      climbWallSide: 0,
      airActionUsed: false,
      shieldActionUsed: false,
      hammerTimer: 0,
      chaosDashTimer: 0,
      psychicTimer: 0,
      fireSpinTimer: 0,
      overdriveTimer: 0,
      fireDashingTimer: 0,
      bubbleBouncing: false,
      isSuper: false,
      superRingDrainTimer: 0,
      invulnTimer: 0,
      invincibleTimer: 0,
      speedShoesTimer: 0,
      shieldType: 'none',
      comboCount: 0,
      animTime: 0,
      loopState: null,
      loopCooldown: 0,
      trail: [],
    };
  }

  private computeSplitDeltaMs(): number | null {
    if (this.mode !== 'time-attack' || this.pbTimeMs === null) return null;
    if (this.pbGhost.length > 0) {
      const p = this.player;
      for (let i = 0; i < this.pbGhost.length; i++) {
        if (this.pbGhost[i].x >= p.x) {
          const ghostTimeAtX = i * 3 * (1000 / 60);
          return Math.round(this.elapsedMs - ghostTimeAtX);
        }
      }
      return Math.round(this.elapsedMs - this.pbTimeMs);
    }
    return Math.round(this.elapsedMs - this.pbTimeMs);
  }

  public getHudSnapshot(): HudSnapshot {
    const rawSpeed = this.player.grounded
      ? Math.abs(this.player.gsp)
      : Math.hypot(this.player.vx, this.player.vy);
    const boss = this.level.boss;
    const canTransformSuper =
      !this.player.isSuper &&
      this.unlockedEmeraldsCount >= 7 &&
      this.rings >= 50 &&
      !this.goalTriggered &&
      this.deathTimer === 0;

    return {
      mode: this.mode,
      score: this.score,
      rings: this.rings,
      lives: this.lives,
      elapsedMs: this.elapsedMs,
      speedKmh: Math.round(rawSpeed * 12),
      shieldType: this.player.shieldType,
      isSuper: this.player.isSuper,
      canTransformSuper,
      speedBoostSec: Math.ceil(this.player.speedShoesTimer / 60),
      invincibleSec: Math.ceil(this.player.invincibleTimer / 60),
      flyStamina: this.player.flyStamina,
      peeloutChargePct: Math.min(100, Math.round((this.player.peeloutCharge / 10) * 100)),
      zoneName: this.level.theme.name,
      act: this.level.act,
      character: this.player.character,
      progressPct: Math.max(0, Math.min(100, Math.round((this.player.x / this.level.goalX) * 100))),
      bossHp: boss && boss.active ? boss.hp : null,
      bossMaxHp: boss && boss.active ? boss.maxHp : null,
      bossName: boss && boss.active ? boss.name : null,
      bossNoDamageStreak: !this.tookDamageInBoss,
      pbTimeMs: this.pbTimeMs,
      splitDeltaMs: this.computeSplitDeltaMs(),
    };
  }

  public step(input: InputState) {
    this.tick++;

    // Handle dying animation state
    if (this.deathTimer > 0) {
      this.deathTimer--;
      this.player.vy += 0.28;
      this.player.y += this.player.vy;
      this.updateParticles();
      if (this.deathTimer === 0) {
        if (this.lives <= 0) {
          soundEngine.stopMusic();
          this.onGameOver();
        } else {
          this.respawnAtCheckpoint();
        }
      }
      return;
    }

    // Handle goal signpost completion sequence
    if (this.goalTriggered) {
      this.goalSpinTimer = Math.max(0, this.goalSpinTimer - 1);
      this.goalFinishTimer--;
      this.player.gsp *= 0.92;
      this.player.vx = this.player.gsp;
      this.player.x += this.player.vx;
      this.updateMovingPlatforms();
      this.updatePartners();
      this.updateParticles();
      this.updatePopups();
      if (this.goalFinishTimer === 0) {
        this.finishZone();
      }
      return;
    }

    this.elapsedMs += 1000 / 60;

    if (this.player.invulnTimer > 0) this.player.invulnTimer--;
    if (this.player.invincibleTimer > 0) this.player.invincibleTimer--;
    if (this.player.speedShoesTimer > 0) this.player.speedShoesTimer--;
    if (this.player.loopCooldown > 0) this.player.loopCooldown--;
    if (this.player.hammerTimer > 0) this.player.hammerTimer--;
    if (this.player.chaosDashTimer > 0) this.player.chaosDashTimer--;
    if (this.player.psychicTimer > 0) this.player.psychicTimer--;
    if (this.player.fireSpinTimer > 0) this.player.fireSpinTimer--;
    if (this.player.overdriveTimer > 0) this.player.overdriveTimer--;
    if (this.player.fireDashingTimer > 0) this.player.fireDashingTimer--;

    // Super Form ring drain (1 ring per second)
    if (this.player.isSuper) {
      this.player.superRingDrainTimer++;
      if (this.tick % 4 === 0) {
        this.particles.push({
          x: this.player.x + (Math.random() - 0.5) * 26,
          y: this.player.y + (Math.random() - 0.5) * 26,
          vx: (Math.random() - 0.5) * 1.2,
          vy: -0.8 - Math.random() * 1.2,
          life: 16,
          maxLife: 16,
          size: 2.8,
          color: '#FDE047',
          kind: 'spark',
        });
      }
      if (this.player.superRingDrainTimer >= 60) {
        this.player.superRingDrainTimer = 0;
        this.rings = Math.max(0, this.rings - 1);
        if (this.rings === 0) {
          this.player.isSuper = false;
          this.popups.push({
            x: this.player.x,
            y: this.player.y - 28,
            text: 'SUPER ENDED',
            color: '#94A3B8',
            life: 40,
          });
        }
      }
    }

    for (const s of this.level.springs) {
      if (s.compressTimer > 0) s.compressTimer--;
    }
    for (const cp of this.level.checkpoints) {
      if (cp.spinTimer > 0) cp.spinTimer--;
    }

    this.updateMovingPlatforms();
    this.updatePlayerPhysics(input);
    this.updatePartners();
    this.updateBadniks();
    this.updateBoss();
    this.updateScatteredRings();
    this.checkEntityCollisions();
    this.updateParticles();
    this.updatePopups();
    this.updateCamera();

    // Record PB ghost frame every 3 ticks (20Hz)
    if (this.tick % 3 === 0 && this.recordedGhost.length < 12000) {
      const p = this.player;
      this.recordedGhost.push({
        x: Math.round(p.x),
        y: Math.round(p.y),
        facing: p.facing,
        ball: p.jumping || p.rolling || p.spinDashCharge > 0,
      });
    }
  }

  private updatePartners() {
    if (this.partnerBodies.length === 0) return;

    const p = this.player;
    this.playerHistory.push({
      x: p.x,
      y: p.y,
      vx: p.vx,
      vy: p.vy,
      gsp: p.gsp,
      grounded: p.grounded,
      groundAngle: p.groundAngle,
      facing: p.facing,
      rolling: p.rolling,
      jumping: p.jumping,
      crouching: p.crouching,
      spinDashCharge: p.spinDashCharge,
      peeloutCharge: p.peeloutCharge,
      peeloutActive: p.peeloutActive,
      flying: p.flying,
      gliding: p.gliding,
      animTime: p.animTime,
    });
    if (this.playerHistory.length > 48) {
      this.playerHistory.shift();
    }

    const leaderMoving =
      Math.hypot(p.vx, p.vy) > 0.65 ||
      !p.grounded ||
      p.spinDashCharge > 0 ||
      p.peeloutCharge > 0;

    for (let idx = 0; idx < this.partnerBodies.length; idx++) {
      const partner = this.partnerBodies[idx];
      const delay = (idx + 1) * 9;
      const histIdx = Math.max(0, this.playerHistory.length - 1 - delay);
      const target = this.playerHistory[histIdx];

      if (leaderMoving) {
        const dist = Math.hypot(target.x - partner.x, target.y - partner.y);
        if (dist > 260) {
          partner.x = target.x;
          partner.y = target.y;
        } else {
          partner.x += (target.x - partner.x) * 0.68;
          partner.y += (target.y - partner.y) * 0.72;
        }
        partner.vx = target.vx;
        partner.vy = target.vy;
        partner.gsp = target.gsp;
        partner.grounded = target.grounded;
        partner.groundAngle = target.groundAngle;
        partner.facing = target.facing;
        partner.rolling = target.rolling;
        partner.jumping = target.jumping;
        partner.crouching = target.crouching;
        partner.spinDashCharge = target.spinDashCharge;
        partner.peeloutCharge = target.peeloutCharge;
        partner.peeloutActive = target.peeloutActive;
        partner.flying = target.flying;
        partner.gliding = target.gliding;
        partner.animTime = target.animTime;
      } else {
        const restX = Math.max(24, p.x - p.facing * 26 * (idx + 1));
        const dx = restX - partner.x;
        if (Math.abs(dx) > 2.5) {
          partner.x += dx * 0.16;
          partner.y += (p.y - partner.y) * 0.25;
          partner.facing = dx >= 0 ? 1 : -1;
          partner.gsp = partner.facing * 2.4;
          partner.vx = partner.gsp;
          partner.vy = 0;
          partner.grounded = true;
          partner.groundAngle = p.groundAngle;
          partner.rolling = false;
          partner.jumping = false;
          partner.crouching = false;
          partner.spinDashCharge = 0;
          partner.peeloutCharge = 0;
          partner.peeloutActive = false;
          partner.flying = false;
          partner.gliding = false;
          partner.animTime += 1;
        } else {
          partner.x = restX;
          partner.y += (p.y - partner.y) * 0.3;
          partner.facing = p.facing;
          partner.groundAngle = p.groundAngle;
          partner.gsp = 0;
          partner.vx = 0;
          partner.vy = 0;
          partner.grounded = p.grounded;
          partner.rolling = false;
          partner.jumping = false;
          partner.crouching = p.crouching;
          partner.spinDashCharge = 0;
          partner.peeloutCharge = 0;
          partner.peeloutActive = false;
          partner.flying = false;
          partner.gliding = false;
        }
      }
    }
  }

  private updateMovingPlatforms() {
    for (const mp of this.level.movingPlatforms) {
      mp.prevX = mp.currX ?? mp.x;
      mp.prevY = mp.currY ?? mp.y;
      const offset = Math.sin(this.tick * mp.speed + mp.phase) * mp.range;
      mp.currX = mp.axis === 'x' ? mp.x + offset : mp.x;
      mp.currY = mp.axis === 'y' ? mp.y + offset : mp.y;
    }
  }

  private updatePlayerPhysics(input: InputState) {
    const p = this.player;
    const speedMult = p.speedShoesTimer > 0 ? 1.45 : 1;
    const superMult = p.isSuper ? 1.45 : 1;
    const charTopMult =
      p.character === 'sonic' || p.character === 'shadow' || p.character === 'metal'
        ? 1.07
        : p.character === 'blaze'
          ? 1.03
          : p.character === 'amy' || p.character === 'rouge'
            ? 1.0
            : p.character === 'silver'
              ? 0.97
              : p.character === 'tails'
                ? 0.96
                : 0.98;
    const charAccMult = p.character === 'metal' ? 1.12 : 1;
    const topSpeed = 7.6 * charTopMult * speedMult * superMult;
    const acc = 0.085 * charAccMult * speedMult * (p.isSuper ? 1.45 : 1);
    const dec = 0.45;
    const frc = 0.055;
    const rollFrc = 0.022;
    const gravity = 0.24;
    const jumpForce = p.isSuper ? -8.35 : -7.35;

    const currSpeed = p.grounded ? Math.abs(p.gsp) : Math.hypot(p.vx, p.vy);
    if (currSpeed < 6.4) {
      p.peeloutActive = false;
    }
    if (
      currSpeed > 6.8 ||
      p.invincibleTimer > 0 ||
      p.speedShoesTimer > 0 ||
      p.peeloutActive ||
      p.isSuper ||
      p.fireDashingTimer > 0 ||
      p.overdriveTimer > 0 ||
      p.psychicTimer > 0 ||
      p.fireSpinTimer > 0
    ) {
      if (this.tick % 2 === 0) {
        p.trail.push({ x: p.x, y: p.y, angle: p.groundAngle, alpha: 1 });
        if (p.trail.length > 5) p.trail.shift();
      }
    }
    for (let i = p.trail.length - 1; i >= 0; i--) {
      p.trail[i].alpha -= 0.16;
      if (p.trail[i].alpha <= 0) p.trail.splice(i, 1);
    }

    // 1. LOOP-DE-LOOP STATE
    if (p.loopState) {
      const loop = this.level.loops[p.loopState.loopIndex];
      const R = loop.radius - PLAYER_RADIUS;

      const tangGravity = -gravity * 0.62 * Math.cos(p.loopState.angle);
      p.gsp += tangGravity;

      if (input.right) p.gsp += acc * 0.55;
      if (input.left) p.gsp -= acc * 0.55;

      const dAngle = -p.gsp / R;
      p.loopState.angle += dAngle;
      p.loopState.progress += Math.abs(dAngle);

      p.x = loop.cx + Math.cos(p.loopState.angle) * R;
      p.y = loop.cy + Math.sin(p.loopState.angle) * R;
      p.groundAngle = p.loopState.angle - Math.PI / 2;
      p.animTime += Math.abs(p.gsp) * 0.3;

      if (input.jumpJustPressed) {
        const nx = -Math.cos(p.loopState.angle);
        const ny = -Math.sin(p.loopState.angle);
        p.vx = p.gsp * Math.sin(p.loopState.angle) + nx * 6.0;
        p.vy = -p.gsp * Math.cos(p.loopState.angle) + ny * 6.0;
        p.loopState = null;
        p.grounded = false;
        p.jumping = true;
        p.groundAngle = 0;
        p.loopCooldown = 25;
        soundEngine.playJump();
        return;
      }

      if (Math.sin(p.loopState.angle) < -0.25 && Math.abs(p.gsp) < 2.2) {
        p.vx = p.gsp * Math.sin(p.loopState.angle);
        p.vy = -p.gsp * Math.cos(p.loopState.angle);
        p.loopState = null;
        p.grounded = false;
        p.groundAngle = 0;
        p.loopCooldown = 25;
        return;
      }

      if (p.loopState.progress >= Math.PI * 2) {
        p.loopState = null;
        p.loopCooldown = 30;
        p.x = loop.cx + (p.gsp >= 0 ? 10 : -10);
        p.y = loop.cy + loop.radius - PLAYER_RADIUS;
        p.groundAngle = 0;
        p.grounded = true;
        if (Math.abs(p.gsp) < 5.2) {
          p.gsp = p.gsp >= 0 ? 5.2 : -5.2;
        }
      }
      return;
    }

    // 2. KNUCKLES / TRIP WALL CLIMBING
    if (p.climbing) {
      p.vx = 0;
      p.vy = 0;
      p.gsp = 0;
      p.groundAngle = 0;
      if (input.up) p.vy = -2.8;
      if (input.down) p.vy = 2.8;
      p.y += p.vy;

      const probeX = p.x + p.climbWallSide * (PLAYER_RADIUS + 4);
      const stillOnWall = this.level.walls.some(
        (w) => probeX >= w.x && probeX <= w.x + w.w && p.y >= w.y - 4 && p.y <= w.y + w.h
      );

      const toppedWall = this.level.walls.find(
        (w) => probeX >= w.x && probeX <= w.x + w.w && p.y < w.y
      );
      if (toppedWall) {
        p.climbing = false;
        p.y = toppedWall.y - PLAYER_RADIUS;
        p.x += p.climbWallSide * 14;
        p.grounded = true;
        return;
      }

      if (!stillOnWall) {
        p.climbing = false;
      }

      if (input.jumpJustPressed) {
        p.climbing = false;
        p.vx = -p.climbWallSide * 4.2;
        p.vy = -5.8;
        p.facing = p.climbWallSide === 1 ? -1 : 1;
        p.jumping = true;
        soundEngine.playJump();
      }
      return;
    }

    // 3. GROUNDED MOVEMENT, SUPER PEEL-OUT (UP + JUMP), & SPIN DASH
    if (p.grounded) {
      p.flying = false;
      p.gliding = false;
      p.airActionUsed = false;
      p.shieldActionUsed = false;
      p.bubbleBouncing = false;
      p.psychicTimer = 0;
      p.fireSpinTimer = 0;
      p.overdriveTimer = 0;
      p.flyStamina = 1;
      p.comboCount = 0;

      if (p.dropDashReady) {
        p.dropDashReady = false;
        p.dropDashCharge = 0;
        p.rolling = true;
        p.jumping = false;
        const burst = 9.2 * speedMult * (p.isSuper ? 1.25 : 1);
        p.gsp = p.facing * Math.max(Math.abs(p.gsp), burst);
        soundEngine.playDropDash();
        this.spawnDust(p.x, p.y + PLAYER_RADIUS, 8);
      }

      // Super Peel-Out: Up Arrow + Jump auto-charges!
      if (p.peeloutCharge > 0) {
        if (!input.up || !input.jump) {
          const launchSpeed = (8.8 + Math.min(p.peeloutCharge, 10) * 0.36) * speedMult * (p.isSuper ? 1.2 : 1);
          p.gsp = p.facing * launchSpeed;
          p.peeloutActive = true;
          p.lookingUp = false;
          p.peeloutCharge = 0;
          soundEngine.playPeeloutRelease();
          this.spawnDust(p.x - p.facing * 14, p.y + PLAYER_RADIUS, 10);
        } else {
          p.peeloutCharge = Math.min(10, p.peeloutCharge + 0.34);
          p.lookingUp = true;
          p.gsp = 0;
          if (input.left) p.facing = -1;
          if (input.right) p.facing = 1;
          if (this.tick % 5 === 0) {
            soundEngine.playPeeloutCharge(p.peeloutCharge);
            this.spawnDust(p.x - p.facing * 14, p.y + PLAYER_RADIUS, 2);
          }
          return;
        }
      }

      // Spin Dash charging while crouching & stationary
      if (p.spinDashCharge > 0) {
        if (!input.down) {
          const launchSpeed = (7.8 + Math.min(p.spinDashCharge, 8) * 0.55) * speedMult * (p.isSuper ? 1.2 : 1);
          p.gsp = p.facing * launchSpeed;
          p.rolling = true;
          p.crouching = false;
          p.spinDashCharge = 0;
          soundEngine.playSpinDashRelease();
          this.spawnDust(p.x - p.facing * 12, p.y + PLAYER_RADIUS, 10);
        } else {
          if (input.jumpJustPressed) {
            p.spinDashCharge = Math.min(8, p.spinDashCharge + 2);
            soundEngine.playSpinDashCharge(p.spinDashCharge);
            this.spawnDust(p.x - p.facing * 14, p.y + PLAYER_RADIUS, 3);
          }
          p.spinDashCharge = Math.max(0.5, p.spinDashCharge - 0.03);
          return;
        }
      }

      // Start Super Peel-Out when standing & holding Up + Jump
      if (input.up && Math.abs(p.gsp) < 1.5 && !p.rolling) {
        p.lookingUp = true;
        p.gsp = 0;
        if (input.jump) {
          p.peeloutCharge = 1.5;
          soundEngine.playPeeloutCharge(1);
          this.spawnDust(p.x - p.facing * 14, p.y + PLAYER_RADIUS, 4);
          return;
        }
      } else {
        p.lookingUp = false;
      }

      // Initiate crouch or roll
      if (input.down && !p.rolling) {
        if (Math.abs(p.gsp) > 1.2) {
          p.rolling = true;
          p.crouching = false;
          soundEngine.playSpinDashCharge(1);
        } else {
          p.crouching = true;
          p.gsp = 0;
          if (input.jumpJustPressed) {
            p.spinDashCharge = 2.5;
            soundEngine.playSpinDashCharge(2);
            this.spawnDust(p.x - p.facing * 12, p.y + PLAYER_RADIUS, 4);
            return;
          }
        }
      } else {
        p.crouching = false;
      }

      const slopeFactor = p.rolling ? 0.22 : 0.14;
      p.gsp += slopeFactor * Math.sin(p.groundAngle);

      if (!p.rolling && !p.crouching && !p.lookingUp) {
        if (input.left) {
          if (p.gsp > 0) {
            p.gsp -= dec;
            if (p.gsp <= 0) p.gsp = -0.5;
          } else if (p.gsp > -topSpeed) {
            p.gsp = Math.max(-topSpeed, p.gsp - acc);
          }
          p.facing = -1;
        } else if (input.right) {
          if (p.gsp < 0) {
            p.gsp += dec;
            if (p.gsp >= 0) p.gsp = 0.5;
          } else if (p.gsp < topSpeed) {
            p.gsp = Math.min(topSpeed, p.gsp + acc);
          }
          p.facing = 1;
        } else {
          p.gsp -= Math.min(Math.abs(p.gsp), frc) * Math.sign(p.gsp);
        }
      } else if (p.rolling) {
        if (input.left && p.gsp > 0) p.gsp -= 0.14;
        if (input.right && p.gsp < 0) p.gsp += 0.14;
        p.gsp -= Math.min(Math.abs(p.gsp), rollFrc) * Math.sign(p.gsp);
        if (Math.abs(p.gsp) < 0.45 && !input.down) {
          p.rolling = false;
        }
      }

      // Jump!
      if (input.jumpJustPressed && !p.crouching && !p.lookingUp) {
        p.vx = p.gsp * Math.cos(p.groundAngle) - jumpForce * Math.sin(p.groundAngle) * 0.25;
        p.vy = Math.min(-5.8, p.gsp * Math.sin(p.groundAngle) * 0.45 + jumpForce * Math.cos(p.groundAngle));
        p.grounded = false;
        p.jumping = true;
        p.rolling = false;
        p.peeloutActive = false;
        p.groundAngle = 0;
        p.x += p.vx;
        p.y += p.vy;
        soundEngine.playJump();
      } else {
        p.vx = p.gsp * Math.cos(p.groundAngle);
        p.vy = p.gsp * Math.sin(p.groundAngle);
        p.x += p.vx;
        p.y += p.vy;
        p.animTime += Math.abs(p.gsp);

        if (p.loopCooldown === 0 && Math.abs(p.gsp) >= 3.0) {
          for (let i = 0; i < this.level.loops.length; i++) {
            const loop = this.level.loops[i];
            const bottomY = loop.cy + loop.radius - PLAYER_RADIUS;
            if (Math.abs(p.x - loop.cx) < 22 && Math.abs(p.y - bottomY) < 26) {
              p.loopState = {
                loopIndex: i,
                angle: Math.PI / 2,
                direction: p.gsp >= 0 ? 1 : -1,
                progress: 0,
              };
              return;
            }
          }
        }
      }
    } else {
      // 4. AIRBORNE PHYSICS & CHARACTER + ELEMENTAL SHIELD ABILITIES
      if (input.left) {
        p.vx = Math.max(-topSpeed, p.vx - acc * 1.45);
        if (!p.gliding) p.facing = -1;
      }
      if (input.right) {
        p.vx = Math.min(topSpeed, p.vx + acc * 1.45);
        if (!p.gliding) p.facing = 1;
      }

      if (p.jumping && input.jumpJustReleased && p.vy < -3.4) {
        p.vy = -3.4;
      }

      // Check Elemental Shield Mid-Air Action first:
      // - Sonic: Space in mid-air triggers Elemental Shield ability
      // - Other heroes: Down + Space (or Space after character air action) triggers Elemental Shield ability
      const hasElemental =
        p.shieldType === 'fire' || p.shieldType === 'bubble' || p.shieldType === 'lightning';
      const triggerShieldAction =
        hasElemental &&
        input.jumpJustPressed &&
        !p.shieldActionUsed &&
        (p.character === 'sonic' || input.down || (p.airActionUsed && !p.flying && !p.gliding));

      if (triggerShieldAction) {
        p.shieldActionUsed = true;
        if (p.shieldType === 'fire') {
          p.fireDashingTimer = 20;
          p.vx = p.facing * 10.6 * (p.isSuper ? 1.2 : 1);
          p.vy = 0;
          p.jumping = true;
          soundEngine.playFireDash();
          for (let k = 0; k < 10; k++) {
            this.particles.push({
              x: p.x - p.facing * 8,
              y: p.y + (Math.random() - 0.5) * 14,
              vx: -p.facing * (2 + Math.random() * 2.5),
              vy: (Math.random() - 0.5) * 2,
              life: 18,
              maxLife: 18,
              size: 4,
              color: k % 2 === 0 ? '#FB923C' : '#FACC15',
              kind: 'spark',
            });
          }
        } else if (p.shieldType === 'bubble') {
          p.bubbleBouncing = true;
          p.vx *= 0.35;
          p.vy = 9.8;
          p.jumping = true;
          soundEngine.playBubbleBounce();
        } else if (p.shieldType === 'lightning') {
          p.vy = -7.3;
          p.jumping = true;
          soundEngine.playLightningJump();
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            this.particles.push({
              x: p.x,
              y: p.y + 8,
              vx: Math.cos(a) * 2.8,
              vy: Math.sin(a) * 2.8,
              life: 16,
              maxLife: 16,
              size: 3,
              color: k % 2 === 0 ? '#FACC15' : '#38BDF8',
              kind: 'spark',
            });
          }
        }
      } else {
        // Character Signature Air Abilities
        if (p.character === 'sonic' && p.jumping && !hasElemental) {
          if (input.jump && !input.jumpJustPressed) {
            p.dropDashCharge++;
            if (p.dropDashCharge >= 16) {
              p.dropDashReady = true;
            }
          } else if (!input.jump) {
            p.dropDashCharge = 0;
            p.dropDashReady = false;
          }
        }

        if (p.character === 'tails') {
          if (input.jumpJustPressed && p.flyStamina > 0 && !p.flying && p.vy > -4.5) {
            p.flying = true;
            p.jumping = false;
            p.vy = Math.min(p.vy, -1.8);
            soundEngine.playFlyTick();
          } else if (p.flying) {
            if (input.jumpJustPressed && (p.flyStamina > 0.05 || p.isSuper)) {
              p.vy = -3.6;
              soundEngine.playFlyTick();
            }
            if (!p.isSuper) {
              p.flyStamina = Math.max(0, p.flyStamina - 0.0042);
            }
            p.vy = Math.min(p.vy + 0.11, p.flyStamina > 0 || p.isSuper ? 1.4 : 4.5);
            if (this.tick % 8 === 0 && (p.flyStamina > 0 || p.isSuper)) {
              soundEngine.playFlyTick();
            }
          }
        }

        if (p.character === 'knuckles' || p.character === 'rouge') {
          if (input.jumpJustPressed && !p.gliding && p.vy > -3.5) {
            p.gliding = true;
            p.jumping = false;
            p.vx = p.facing * (p.isSuper ? 7.2 : p.character === 'rouge' ? 5.5 : 5.2);
            p.vy = p.character === 'rouge' ? -0.8 : 0.6;
          } else if (p.gliding) {
            if (!input.jump) {
              p.gliding = false;
            } else {
              p.vx += p.facing * 0.12;
              p.vx = Math.max(-9.5, Math.min(9.5, p.vx));
              p.vy = p.character === 'rouge' ? 0.72 : 0.85;
            }
          }
        }

        if (p.character === 'amy' && input.jumpJustPressed && !p.airActionUsed) {
          p.airActionUsed = true;
          p.hammerTimer = 22;
          p.jumping = true;
          p.vy = Math.min(p.vy, -5.8);
          soundEngine.playHammerSwing();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            this.particles.push({
              x: p.x + p.facing * 12,
              y: p.y,
              vx: Math.cos(a) * 2.4,
              vy: Math.sin(a) * 2.4,
              life: 14,
              maxLife: 14,
              size: 3,
              color: '#F472B6',
              kind: 'spark',
            });
          }
        }

        if (p.character === 'shadow' && input.jumpJustPressed && !p.airActionUsed) {
          p.airActionUsed = true;
          p.chaosDashTimer = 18;
          p.jumping = true;
          soundEngine.playChaosDash();

          let target: { x: number; y: number } | null = null;
          let bestDist = 230;
          for (const b of this.level.badniks) {
            if (!b.alive) continue;
            const by = b.type === 'chopper' ? b.y : b.y - 10;
            const d = Math.hypot(b.x - p.x, by - p.y);
            if (d < bestDist && Math.sign(b.x - p.x) === p.facing) {
              bestDist = d;
              target = { x: b.x, y: by };
            }
          }
          const activeBoss = this.level.boss;
          if (activeBoss && activeBoss.active && !activeBoss.defeated) {
            const d = Math.hypot(activeBoss.x - p.x, activeBoss.y - p.y);
            if (d < bestDist + 40) {
              target = { x: activeBoss.x, y: activeBoss.y };
            }
          }

          if (target) {
            const dx = target.x - p.x;
            const dy = target.y - p.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            p.vx = (dx / len) * 10.5;
            p.vy = (dy / len) * 10.5;
            p.facing = dx >= 0 ? 1 : -1;
          } else {
            p.vx = p.facing * 9.8;
            p.vy = -1.3;
          }

          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            this.particles.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * 2.8,
              vy: Math.sin(a) * 2.8,
              life: 16,
              maxLife: 16,
              size: 3.5,
              color: k % 2 === 0 ? '#FACC15' : '#EF4444',
              kind: 'spark',
            });
          }
        }

        if (p.character === 'trip' && input.jumpJustPressed && !p.airActionUsed) {
          p.airActionUsed = true;
          p.jumping = true;
          p.vy = -6.9;
          soundEngine.playJump();
          for (let k = 0; k < 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            this.particles.push({
              x: p.x,
              y: p.y + 8,
              vx: Math.cos(a) * 2.2,
              vy: Math.sin(a) * 2.2,
              life: 15,
              maxLife: 15,
              size: 3,
              color: '#F59E0B',
              kind: 'spark',
            });
          }
        }
        if (p.character === 'silver' && input.jumpJustPressed && !p.airActionUsed) {
          p.airActionUsed = true;
          p.psychicTimer = 26;
          p.jumping = true;
          p.vx = p.facing * (p.isSuper ? 9.8 : 8.2);
          p.vy = -1.6;
          soundEngine.playPsychicDash();
          for (let k = 0; k < 8; k++) {
            const a = (k / 8) * Math.PI * 2;
            this.particles.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * 2.6,
              vy: Math.sin(a) * 2.6,
              life: 16,
              maxLife: 16,
              size: 3.2,
              color: k % 2 === 0 ? '#22D3EE' : '#A5F3FC',
              kind: 'spark',
            });
          }
        }

        if (p.character === 'blaze' && input.jumpJustPressed && !p.airActionUsed) {
          p.airActionUsed = true;
          p.fireSpinTimer = 22;
          p.jumping = true;
          p.vy = -6.8;
          p.vx = Math.max(-9.5, Math.min(9.5, p.vx + p.facing * 2.5));
          soundEngine.playBlazeSpin();
          for (let k = 0; k < 10; k++) {
            const a = (k / 10) * Math.PI * 2;
            this.particles.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(a) * 3.1,
              vy: Math.sin(a) * 3.1,
              life: 16,
              maxLife: 16,
              size: 3.5,
              color: k % 2 === 0 ? '#F97316' : '#C084FC',
              kind: 'spark',
            });
          }
        }

        if (p.character === 'metal' && input.jumpJustPressed && !p.airActionUsed) {
          p.airActionUsed = true;
          p.overdriveTimer = 22;
          p.jumping = true;
          p.vx = p.facing * (p.isSuper ? 13.0 : 11.4);
          p.vy = 0;
          soundEngine.playOverdrive();
          for (let k = 0; k < 10; k++) {
            this.particles.push({
              x: p.x - p.facing * 10,
              y: p.y + (Math.random() - 0.5) * 14,
              vx: -p.facing * (2.5 + Math.random() * 2.2),
              vy: (Math.random() - 0.5) * 2.2,
              life: 16,
              maxLife: 16,
              size: 3.6,
              color: k % 2 === 0 ? '#38BDF8' : '#FACC15',
              kind: 'spark',
            });
          }
        }
      }

      if (p.fireDashingTimer > 0 && this.tick % 2 === 0) {
        this.particles.push({
          x: p.x - p.facing * 12,
          y: p.y + (Math.random() - 0.5) * 10,
          vx: -p.facing * 1.5,
          vy: (Math.random() - 0.5) * 1.5,
          life: 12,
          maxLife: 12,
          size: 4,
          color: '#FB923C',
          kind: 'spark',
        });
      }
      if (p.psychicTimer > 0 && this.tick % 2 === 0) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 16,
          y: p.y + (Math.random() - 0.5) * 16,
          vx: -p.facing * 1.1,
          vy: (Math.random() - 0.5) * 0.8,
          life: 12,
          maxLife: 12,
          size: 3,
          color: '#22D3EE',
          kind: 'spark',
        });
      }
      if (p.fireSpinTimer > 0 && this.tick % 2 === 0) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 18,
          y: p.y + 4,
          vx: (Math.random() - 0.5) * 2.2,
          vy: 1.4,
          life: 12,
          maxLife: 12,
          size: 3.5,
          color: this.tick % 4 === 0 ? '#FB923C' : '#FDE047',
          kind: 'spark',
        });
      }
      if (p.overdriveTimer > 0 && this.tick % 2 === 0) {
        this.particles.push({
          x: p.x - p.facing * 14,
          y: p.y + (Math.random() - 0.5) * 10,
          vx: -p.facing * 2.2,
          vy: (Math.random() - 0.5) * 1.2,
          life: 12,
          maxLife: 12,
          size: 3.8,
          color: '#38BDF8',
          kind: 'spark',
        });
      }

      if (p.psychicTimer > 0) {
        p.vy = Math.min(1.4, p.vy + 0.05);
      } else if (
        !p.flying &&
        !p.gliding &&
        p.chaosDashTimer === 0 &&
        p.fireDashingTimer === 0 &&
        p.overdriveTimer === 0
      ) {
        p.vy = Math.min(11.5, p.vy + gravity);
      }

      p.x += p.vx;
      p.y += p.vy;
    }

    // Arena lock bounds during boss battle
    const boss = this.level.boss;
    const minX = boss && boss.active && !boss.defeated ? boss.arenaMinX + PLAYER_RADIUS : PLAYER_RADIUS;
    const maxX =
      boss && boss.active && !boss.defeated
        ? boss.arenaMaxX - PLAYER_RADIUS
        : this.level.width - PLAYER_RADIUS;

    if (p.x < minX) {
      p.x = minX;
      p.vx = Math.max(0, p.vx);
      p.gsp = Math.max(0, p.gsp);
    }
    if (p.x > maxX) {
      p.x = maxX;
      p.vx = Math.min(0, p.vx);
      p.gsp = Math.min(0, p.gsp);
    }

    this.resolveCollisions();

    if (p.y > this.level.pitY) {
      this.triggerDeath();
    }
  }

  private resolveCollisions() {
    const p = this.player;
    const prevY = p.y - p.vy;

    for (const w of this.level.walls) {
      const nearestX = Math.max(w.x, Math.min(p.x, w.x + w.w));
      const nearestY = Math.max(w.y, Math.min(p.y, w.y + w.h));
      const dx = p.x - nearestX;
      const dy = p.y - nearestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < PLAYER_RADIUS * PLAYER_RADIUS) {
        if (prevY + PLAYER_RADIUS <= w.y + 10 && p.vy >= 0) {
          p.y = w.y - PLAYER_RADIUS;
          if (p.bubbleBouncing) {
            p.bubbleBouncing = false;
            p.shieldActionUsed = false;
            p.vy = -9.6;
            p.grounded = false;
            p.jumping = true;
            soundEngine.playBubbleBounce();
            return;
          }
          p.vy = 0;
          if (!p.grounded) {
            p.grounded = true;
            p.jumping = false;
            p.gsp = p.vx;
            p.groundAngle = 0;
          }
        } else if (p.y > w.y + 6) {
          const canLatch =
            (p.gliding && (p.character === 'knuckles' || p.character === 'rouge')) ||
            (!p.grounded && p.character === 'trip');
          if (p.x < w.x + w.w / 2) {
            p.x = w.x - PLAYER_RADIUS;
            if (canLatch) {
              p.gliding = false;
              p.climbing = true;
              p.climbWallSide = 1;
              p.facing = 1;
              return;
            }
          } else {
            p.x = w.x + w.w + PLAYER_RADIUS;
            if (canLatch) {
              p.gliding = false;
              p.climbing = true;
              p.climbWallSide = -1;
              p.facing = -1;
              return;
            }
          }
          p.vx = 0;
          p.gsp = 0;
        }
      }
    }

    for (const mp of this.level.movingPlatforms) {
      const mx = mp.currX ?? mp.x;
      const my = mp.currY ?? mp.y;
      const deltaX = mx - (mp.prevX ?? mx);
      const deltaY = my - (mp.prevY ?? my);

      if (p.x >= mx - 6 && p.x <= mx + mp.w + 6 && p.vy >= -0.5) {
        const feet = p.y + PLAYER_RADIUS;
        if (prevY + PLAYER_RADIUS <= my + 12 && feet >= my - 4) {
          p.y = my - PLAYER_RADIUS;
          p.x += deltaX;
          p.y += deltaY;
          if (p.bubbleBouncing) {
            p.bubbleBouncing = false;
            p.shieldActionUsed = false;
            p.vy = -9.6;
            p.grounded = false;
            p.jumping = true;
            soundEngine.playBubbleBounce();
            return;
          }
          p.vy = 0;
          if (!p.grounded) {
            p.grounded = true;
            p.jumping = false;
            p.gsp = p.vx;
            p.groundAngle = 0;
          }
          return;
        }
      }
    }

    let bestSpan: TerrainSpan | null = null;
    let bestY = Infinity;
    let bestSlope = 0;

    for (const span of this.level.spans) {
      if (p.x < span.x1 - 2 || p.x > span.x2 + 2) continue;
      const { y, slope } = evaluateSpan(span, p.x);

      if (span.oneWay) {
        if (p.vy >= -0.5 && prevY + PLAYER_RADIUS <= y + 12 && p.y + PLAYER_RADIUS >= y - 4) {
          if (y < bestY) {
            bestY = y;
            bestSlope = slope;
            bestSpan = span;
          }
        }
      } else if (p.grounded || p.vy >= 0) {
        const feet = p.y + PLAYER_RADIUS;
        const snapRange = p.grounded ? 18 : 12;
        if (feet >= y - 6 && (p.grounded ? Math.abs(feet - y) <= snapRange : prevY + PLAYER_RADIUS <= y + 18)) {
          if (y < bestY) {
            bestY = y;
            bestSlope = slope;
            bestSpan = span;
          }
        }
      }
    }

    if (bestSpan) {
      p.y = bestY - PLAYER_RADIUS;
      p.groundAngle = bestSlope;
      if (p.bubbleBouncing) {
        p.bubbleBouncing = false;
        p.shieldActionUsed = false;
        p.vy = -9.6;
        p.grounded = false;
        p.jumping = true;
        p.groundAngle = 0;
        soundEngine.playBubbleBounce();
        this.spawnDust(p.x, bestY, 6);
        return;
      }
      if (!p.grounded) {
        p.grounded = true;
        p.jumping = false;
        p.gsp = p.vx * Math.cos(bestSlope) + p.vy * Math.sin(bestSlope) * 0.5;
      }
      p.vy = 0;
    } else if (p.grounded) {
      p.grounded = false;
      p.vx = p.gsp * Math.cos(p.groundAngle);
      p.vy = p.gsp * Math.sin(p.groundAngle);
      p.groundAngle = 0;
    }
  }

  private updateBadniks() {
    for (const b of this.level.badniks) {
      if (!b.alive) continue;
      if (b.type === 'motobug') {
        b.x += b.vx;
        if (b.x <= b.minX) {
          b.x = b.minX;
          b.vx = Math.abs(b.vx);
          b.dir = 1;
        } else if (b.x >= b.maxX) {
          b.x = b.maxX;
          b.vx = -Math.abs(b.vx);
          b.dir = -1;
        }
        for (const span of this.level.spans) {
          if (!span.oneWay && b.x >= span.x1 && b.x <= span.x2) {
            b.y = evaluateSpan(span, b.x).y;
            break;
          }
        }
      } else if (b.type === 'buzzbomber') {
        b.x += b.vx;
        if (b.x <= b.minX) {
          b.x = b.minX;
          b.vx = Math.abs(b.vx);
          b.dir = 1;
        } else if (b.x >= b.maxX) {
          b.x = b.maxX;
          b.vx = -Math.abs(b.vx);
          b.dir = -1;
        }
      } else if (b.type === 'chopper') {
        const cycle = (this.tick * 0.04 + b.phase * Math.PI) % (Math.PI * 2);
        const leap = Math.max(0, Math.sin(cycle));
        b.y = b.startY - leap * 135;
      }
    }
  }

  private updateBoss() {
    const boss = this.level.boss;
    const p = this.player;
    if (!boss) return;

    if (!boss.active && p.x >= boss.arenaMinX + 60) {
      boss.active = true;
      this.popups.push({
        x: boss.x,
        y: boss.y - 54,
        text: boss.name.toUpperCase(),
        color: '#FACC15',
        life: 65,
      });
    }
    if (!boss.active) return;

    if (boss.defeated) {
      boss.defeatTimer--;
      boss.y -= 0.7;
      boss.x += 1.6;
      if (boss.defeatTimer % 8 === 0) {
        this.spawnSmoke(
          boss.x + (Math.random() - 0.5) * 44,
          boss.y + (Math.random() - 0.5) * 32,
          5
        );
      }
      if (boss.defeatTimer === 45 && !this.tookDamageInBoss) {
        this.emeraldDisplayTimer = 60;
        soundEngine.playEmeraldGet();
        this.popups.push({
          x: p.x,
          y: p.y - 56,
          text: `${this.level.theme.emeraldName.toUpperCase()}!`,
          color: this.level.theme.emeraldColor,
          life: 80,
        });
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          this.particles.push({
            x: p.x,
            y: p.y - 26,
            vx: Math.cos(a) * 3.5,
            vy: Math.sin(a) * 3.5,
            life: 40,
            maxLife: 40,
            size: 4,
            color: this.level.theme.emeraldColor,
            kind: 'emerald',
          });
        }
      }
      if (boss.defeatTimer <= 0 && !this.goalTriggered) {
        this.goalTriggered = true;
        this.goalSpinTimer = 0;
        this.goalFinishTimer = 25;
      }
      return;
    }

    if (boss.invulnTimer > 0) boss.invulnTimer--;
    boss.phaseTimer++;

    const leftBound = boss.arenaMinX + 90;
    const rightBound = boss.arenaMaxX - 90;

    if (boss.variant === 'wrecking-ball') {
      boss.x += boss.vx;
      if (boss.x < leftBound) {
        boss.x = leftBound;
        boss.vx = Math.abs(boss.vx);
      } else if (boss.x > rightBound) {
        boss.x = rightBound;
        boss.vx = -Math.abs(boss.vx);
      }
      boss.y = 265 + Math.sin(boss.phaseTimer * 0.045) * 32;
      boss.swingAngle = Math.sin(boss.phaseTimer * 0.055) * 1.15;

      const ballX = boss.x + Math.sin(boss.swingAngle) * 115;
      const ballY = boss.y + Math.cos(boss.swingAngle) * 115;
      if (Math.hypot(p.x - ballX, p.y - ballY) < 34) {
        this.hurtPlayer(ballX);
      }
    } else if (boss.variant === 'drill-hopper') {
      const cycle = boss.phaseTimer % 180;
      if (cycle < 110) {
        boss.x += boss.vx * 1.15;
        if (boss.x < leftBound) {
          boss.x = leftBound;
          boss.vx = Math.abs(boss.vx);
        } else if (boss.x > rightBound) {
          boss.x = rightBound;
          boss.vx = -Math.abs(boss.vx);
        }
        boss.y = 260 + Math.sin(boss.phaseTimer * 0.06) * 24;
      } else if (cycle < 135) {
        boss.y = Math.min(boss.floorY - 36, boss.y + 8.5);
        if (cycle === 132) {
          this.spawnDust(boss.x, boss.floorY, 8);
          boss.projectiles.push(
            { x: boss.x - 16, y: boss.y + 12, vx: -3.6, vy: -4.2, radius: 9, color: '#F59E0B', life: 160, bounces: true },
            { x: boss.x + 16, y: boss.y + 12, vx: 3.6, vy: -4.2, radius: 9, color: '#F59E0B', life: 160, bounces: true }
          );
        }
      } else {
        boss.y = Math.max(260, boss.y - 4.8);
      }
    } else if (boss.variant === 'laser-cruiser') {
      boss.x += boss.vx * 1.3;
      if (boss.x < leftBound) {
        boss.x = leftBound;
        boss.vx = Math.abs(boss.vx);
      } else if (boss.x > rightBound) {
        boss.x = rightBound;
        boss.vx = -Math.abs(boss.vx);
      }
      boss.y = 240 + Math.sin(boss.phaseTimer * 0.05) * 28;
      if (boss.phaseTimer % 70 === 0) {
        const dx = p.x - boss.x;
        const dy = p.y - boss.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        boss.projectiles.push({
          x: boss.x,
          y: boss.y + 20,
          vx: (dx / len) * 4.5,
          vy: (dy / len) * 4.5,
          radius: 8,
          color: '#38BDF8',
          life: 160,
          element: 'energy',
        });
      }
    } else if (boss.variant === 'frost-crusher') {
      boss.x += boss.vx * 1.25;
      if (boss.x < leftBound) {
        boss.x = leftBound;
        boss.vx = Math.abs(boss.vx);
      } else if (boss.x > rightBound) {
        boss.x = rightBound;
        boss.vx = -Math.abs(boss.vx);
      }
      boss.y = 245 + Math.sin(boss.phaseTimer * 0.055) * 30;
      if (boss.phaseTimer % 65 === 0) {
        boss.projectiles.push(
          { x: boss.x - 14, y: boss.y + 18, vx: -1.6, vy: 3.4, radius: 8, color: '#BAE6FD', life: 140, element: 'ice' },
          { x: boss.x + 14, y: boss.y + 18, vx: 1.6, vy: 3.4, radius: 8, color: '#BAE6FD', life: 140, element: 'ice' }
        );
      }
    } else if (boss.variant === 'vine-spinner') {
      const centerX = (leftBound + rightBound) * 0.5;
      const ampX = (rightBound - leftBound) * 0.48;
      boss.x = centerX + Math.sin(boss.phaseTimer * 0.032) * ampX;
      boss.vx = Math.cos(boss.phaseTimer * 0.032) * ampX * 0.032;
      boss.y = 275 + Math.sin(boss.phaseTimer * 0.064) * 58;
      if (boss.phaseTimer % 72 === 0) {
        boss.projectiles.push({
          x: boss.x,
          y: boss.y + 16,
          vx: p.x < boss.x ? -3.4 : 3.4,
          vy: -3.2,
          radius: 9,
          color: '#A855F7',
          life: 170,
          bounces: true,
        });
      }
    } else if (boss.variant === 'magma-core') {
      boss.x += boss.vx * 1.35;
      if (boss.x < leftBound) {
        boss.x = leftBound;
        boss.vx = Math.abs(boss.vx);
      } else if (boss.x > rightBound) {
        boss.x = rightBound;
        boss.vx = -Math.abs(boss.vx);
      }
      boss.y = 250 + Math.sin(boss.phaseTimer * 0.06) * 32;
      if (boss.phaseTimer % 78 === 0) {
        for (let spread = -1; spread <= 1; spread++) {
          boss.projectiles.push({
            x: boss.x,
            y: boss.y + 18,
            vx: spread * 2.5,
            vy: 3.8,
            radius: 9,
            color: '#F97316',
            life: 140,
            element: 'fire',
          });
        }
      }
    } else {
      // orbital-titan
      const cycle = boss.phaseTimer % 200;
      if (cycle < 140) {
        boss.x += boss.vx * 1.5;
        if (boss.x < leftBound) {
          boss.x = leftBound;
          boss.vx = Math.abs(boss.vx);
        } else if (boss.x > rightBound) {
          boss.x = rightBound;
          boss.vx = -Math.abs(boss.vx);
        }
        boss.y = 235 + Math.sin(boss.phaseTimer * 0.07) * 34;
        if (boss.phaseTimer % 52 === 0) {
          const dx = p.x - boss.x;
          const dy = p.y - boss.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          boss.projectiles.push({
            x: boss.x,
            y: boss.y + 18,
            vx: (dx / len) * 5.2,
            vy: (dy / len) * 5.2,
            radius: 8,
            color: '#60A5FA',
            life: 150,
            element: 'energy',
          });
        }
      } else {
        // Low swoop sweep
        boss.y = 415;
        boss.x += boss.vx * 2.2;
        if (boss.x < leftBound) {
          boss.x = leftBound;
          boss.vx = Math.abs(boss.vx);
        } else if (boss.x > rightBound) {
          boss.x = rightBound;
          boss.vx = -Math.abs(boss.vx);
        }
      }
    }

    // Update boss projectiles
    for (let i = boss.projectiles.length - 1; i >= 0; i--) {
      const proj = boss.projectiles[i];
      proj.life--;
      if (proj.bounces) {
        proj.vy += 0.2;
      }
      proj.x += proj.vx;
      proj.y += proj.vy;

      if (proj.bounces && proj.y + proj.radius >= boss.floorY) {
        proj.y = boss.floorY - proj.radius;
        proj.vy = -5.4;
      }

      if (Math.hypot(p.x - proj.x, p.y - proj.y) < proj.radius + PLAYER_RADIUS - 3) {
        // Fire Shield absorbs fire projectiles harmlessly!
        if (proj.element === 'fire' && p.shieldType === 'fire') {
          this.spawnSmoke(proj.x, proj.y, 4);
          boss.projectiles.splice(i, 1);
          continue;
        }
        this.hurtPlayer(proj.x);
        boss.projectiles.splice(i, 1);
        continue;
      }

      if (proj.life <= 0 || proj.x < boss.arenaMinX - 40 || proj.x > boss.arenaMaxX + 40) {
        boss.projectiles.splice(i, 1);
      }
    }

    // Player attacking boss Egg Mobile!
    const bossHitDist = p.hammerTimer > 0 ? 54 : 42;
    if (Math.hypot(p.x - boss.x, p.y - boss.y) < bossHitDist) {
      const isAttacking =
        p.isSuper ||
        p.jumping ||
        p.rolling ||
        p.spinDashCharge > 0 ||
        p.gliding ||
        p.invincibleTimer > 0 ||
        p.peeloutActive ||
        p.hammerTimer > 0 ||
        p.chaosDashTimer > 0 ||
        p.psychicTimer > 0 ||
        p.fireSpinTimer > 0 ||
        p.overdriveTimer > 0 ||
        p.fireDashingTimer > 0;

      if (isAttacking && boss.invulnTimer === 0) {
        boss.hp--;
        boss.invulnTimer = 34;
        this.score += 250;
        soundEngine.playBossHit();
        this.spawnSmoke(boss.x, boss.y, 10);
        this.popups.push({ x: boss.x, y: boss.y - 36, text: '+250', color: '#FEF08A', life: 36 });

        p.vy = p.y < boss.y ? -6.4 : 4.2;
        p.vx = p.x < boss.x ? -4.5 : 4.5;
        p.grounded = false;

        if (boss.hp <= 0) {
          boss.defeated = true;
          boss.defeatTimer = 110;
          boss.projectiles = [];
          this.score += 1000;
          soundEngine.playBossDefeat();
          this.popups.push({ x: boss.x, y: boss.y - 54, text: '+1000', color: '#22C55E', life: 55 });
        }
      } else if (!isAttacking && boss.invulnTimer === 0) {
        this.hurtPlayer(boss.x);
      }
    }
  }

  private updateScatteredRings() {
    const p = this.player;
    for (let i = this.scatteredRings.length - 1; i >= 0; i--) {
      const sr = this.scatteredRings[i];
      sr.life--;
      if (sr.pickupDelay > 0) sr.pickupDelay--;

      if (p.shieldType === 'lightning' && sr.pickupDelay === 0) {
        const dx = p.x - sr.x;
        const dy = p.y - sr.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1 && dist < 120) {
          sr.vx = (dx / dist) * 6.5;
          sr.vy = (dy / dist) * 6.5;
        } else {
          sr.vy += 0.18;
        }
      } else {
        sr.vy += 0.18;
      }

      sr.x += sr.vx;
      sr.y += sr.vy;

      for (const span of this.level.spans) {
        if (span.oneWay) continue;
        if (sr.x >= span.x1 && sr.x <= span.x2) {
          const groundY = evaluateSpan(span, sr.x).y;
          if (sr.y + 10 >= groundY && sr.vy > 0) {
            sr.y = groundY - 10;
            sr.vy = -Math.abs(sr.vy) * 0.75;
            sr.vx *= 0.92;
          }
          break;
        }
      }

      if (sr.pickupDelay === 0 && Math.hypot(p.x - sr.x, p.y - sr.y) < 26) {
        this.collectRing(sr.x, sr.y);
        this.scatteredRings.splice(i, 1);
        continue;
      }

      if (sr.life <= 0) {
        this.scatteredRings.splice(i, 1);
      }
    }
  }

  private collectRing(x: number, y: number) {
    this.rings++;
    this.score += 10;
    if (this.rings >= this.nextLifeRingMilestone) {
      this.lives++;
      this.nextLifeRingMilestone += 100;
      this.popups.push({ x, y: y - 24, text: '1UP!', color: '#22C55E', life: 45 });
    }
    soundEngine.playRing();
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * 2.2,
        vy: Math.sin(a) * 2.2,
        life: 16,
        maxLife: 16,
        size: 2.5,
        color: '#FEF08A',
        kind: 'spark',
      });
    }
  }

  private checkEntityCollisions() {
    const p = this.player;

    for (const r of this.level.rings) {
      if (r.collected) continue;
      const dist = Math.hypot(p.x - r.x, p.y - r.y);
      // Lightning Shield magnetic ring attraction!
      if (p.shieldType === 'lightning' && dist > 1 && dist < 135) {
        r.x += ((p.x - r.x) / dist) * 6.2;
        r.y += ((p.y - r.y) / dist) * 6.2;
      }
      if (Math.hypot(p.x - r.x, p.y - r.y) < 25) {
        r.collected = true;
        this.collectRing(r.x, r.y);
      }
    }

    for (const sp of this.level.springs) {
      if (Math.abs(p.x - sp.x) < 24 && Math.abs(p.y - sp.y) < 22) {
        sp.compressTimer = 10;
        p.grounded = false;
        p.loopState = null;
        p.rolling = false;
        p.jumping = false;
        p.flying = false;
        p.gliding = false;
        p.peeloutActive = false;
        p.bubbleBouncing = false;
        const power = sp.color === 'red' ? 11.4 : 8.6;
        if (sp.dir === 'up') {
          p.vy = -power;
        } else if (sp.dir === 'up-right') {
          p.vy = -power * 0.82;
          p.vx = power * 0.72;
          p.facing = 1;
        } else if (sp.dir === 'up-left') {
          p.vy = -power * 0.82;
          p.vx = -power * 0.72;
          p.facing = -1;
        }
        soundEngine.playSpring();
      }
    }

    for (const pad of this.level.dashPads) {
      if (p.grounded && Math.abs(p.x - pad.x) < 28 && Math.abs(p.y + PLAYER_RADIUS - pad.y) < 18) {
        const boost = 10.6 * (p.speedShoesTimer > 0 ? 1.3 : 1) * (p.isSuper ? 1.2 : 1);
        if (Math.abs(p.gsp) < boost || Math.sign(p.gsp) !== pad.dir) {
          p.gsp = pad.dir * boost;
          p.facing = pad.dir;
          soundEngine.playDashPad();
          this.spawnDust(p.x, p.y + PLAYER_RADIUS, 6);
        }
      }
    }

    for (const m of this.level.monitors) {
      if (m.broken) continue;
      if (Math.abs(p.x - m.x) < 28 && Math.abs(p.y - m.y) < 28) {
        const canBreak =
          p.isSuper ||
          p.jumping ||
          p.rolling ||
          p.spinDashCharge > 0 ||
          p.gliding ||
          p.vy > 0 ||
          p.peeloutActive ||
          p.psychicTimer > 0 ||
          p.fireSpinTimer > 0 ||
          p.overdriveTimer > 0 ||
          p.fireDashingTimer > 0;
        if (canBreak) {
          m.broken = true;
          if (!p.grounded && p.vy > 0) p.vy = -5.6;
          soundEngine.playMonitorBreak();
          this.spawnSmoke(m.x, m.y, 10);

          if (m.type === 'rings') {
            this.rings += 10;
            this.score += 100;
            this.popups.push({ x: m.x, y: m.y - 24, text: '+10 RINGS', color: '#FACC15', life: 45 });
          } else if (m.type === 'shield') {
            p.shieldType = 'normal';
            p.shieldActionUsed = false;
            this.popups.push({ x: m.x, y: m.y - 24, text: 'SHIELD', color: '#38BDF8', life: 45 });
          } else if (m.type === 'fire-shield') {
            p.shieldType = 'fire';
            p.shieldActionUsed = false;
            this.popups.push({ x: m.x, y: m.y - 24, text: 'FIRE SHIELD', color: '#FB923C', life: 45 });
          } else if (m.type === 'bubble-shield') {
            p.shieldType = 'bubble';
            p.shieldActionUsed = false;
            this.popups.push({ x: m.x, y: m.y - 24, text: 'BUBBLE SHIELD', color: '#38BDF8', life: 45 });
          } else if (m.type === 'lightning-shield') {
            p.shieldType = 'lightning';
            p.shieldActionUsed = false;
            this.popups.push({ x: m.x, y: m.y - 24, text: 'LIGHTNING SHIELD', color: '#FACC15', life: 45 });
          } else if (m.type === 'speed') {
            p.speedShoesTimer = 600;
            this.popups.push({ x: m.x, y: m.y - 24, text: 'SPEED UP!', color: '#F97316', life: 45 });
          } else if (m.type === 'invincible') {
            p.invincibleTimer = 600;
            this.popups.push({ x: m.x, y: m.y - 24, text: 'INVINCIBLE!', color: '#FEF08A', life: 45 });
          } else if (m.type === 'life') {
            this.lives++;
            this.popups.push({ x: m.x, y: m.y - 24, text: '1UP!', color: '#22C55E', life: 45 });
          }
        }
      }
    }

    for (const cp of this.level.checkpoints) {
      if (!cp.activated && Math.abs(p.x - cp.x) < 24 && Math.abs(p.y - cp.y) < 60) {
        cp.activated = true;
        cp.spinTimer = 45;
        this.respawnX = cp.x;
        this.respawnY = cp.y - 36;
        soundEngine.playCheckpoint();
        this.popups.push({ x: cp.x, y: cp.y - 68, text: 'CHECKPOINT', color: '#38BDF8', life: 45 });
      }
    }

    const isAttacking =
      p.isSuper ||
      p.jumping ||
      p.rolling ||
      p.spinDashCharge > 0 ||
      p.gliding ||
      p.invincibleTimer > 0 ||
      p.peeloutActive ||
      p.hammerTimer > 0 ||
      p.chaosDashTimer > 0 ||
      p.psychicTimer > 0 ||
      p.fireSpinTimer > 0 ||
      p.overdriveTimer > 0 ||
      p.fireDashingTimer > 0;

    const badnikHitRadius = p.hammerTimer > 0 ? 44 : 26;
    for (const b of this.level.badniks) {
      if (!b.alive) continue;
      const bx = b.x;
      const by = b.type === 'chopper' ? b.y : b.y - 10;
      if (Math.hypot(p.x - bx, p.y - by) < badnikHitRadius) {
        if (isAttacking) {
          b.alive = false;
          p.comboCount++;
          const pts = p.comboCount === 1 ? 100 : p.comboCount === 2 ? 200 : 500;
          this.score += pts;
          soundEngine.playPopBadnik();
          this.spawnSmoke(bx, by, 10);
          this.particles.push({
            x: bx,
            y: by,
            vx: (Math.random() - 0.5) * 2.5,
            vy: -3.2,
            life: 70,
            maxLife: 70,
            size: 4,
            color: '#38BDF8',
            kind: 'flicky',
          });
          this.popups.push({ x: bx, y: by - 20, text: `+${pts}`, color: '#FFFFFF', life: 36 });

          if (!p.grounded && p.vy > 0 && p.invincibleTimer === 0 && !p.isSuper) {
            p.vy = -6.2;
          }
        } else {
          this.hurtPlayer(bx);
          break;
        }
      }
    }

    for (const sp of this.level.spikes) {
      const width = sp.count * 20;
      if (
        p.x + 10 > sp.x &&
        p.x - 10 < sp.x + width &&
        p.y + PLAYER_RADIUS > sp.y - 10 &&
        p.y - PLAYER_RADIUS < sp.y + 14
      ) {
        this.hurtPlayer(sp.x + width / 2);
        break;
      }
    }

    if (!this.level.hasBoss && !this.goalTriggered && p.x >= this.level.goalX) {
      this.goalTriggered = true;
      this.goalSpinTimer = 75;
      this.goalFinishTimer = 95;
      soundEngine.playGoal();
      this.spawnDust(this.level.goalX, this.level.goalY - 50, 14);
    }
  }

  private hurtPlayer(hazardX: number) {
    const p = this.player;
    if (p.isSuper || p.invulnTimer > 0 || p.invincibleTimer > 0) return;

    if (this.level.boss?.active && !this.level.boss.defeated) {
      this.tookDamageInBoss = true;
    }

    if (p.shieldType !== 'none') {
      const oldColor =
        p.shieldType === 'fire'
          ? '#FB923C'
          : p.shieldType === 'lightning'
            ? '#FACC15'
            : '#38BDF8';
      p.shieldType = 'none';
      p.bubbleBouncing = false;
      p.fireDashingTimer = 0;
      p.invulnTimer = 100;
      p.grounded = false;
      p.loopState = null;
      p.rolling = false;
      p.jumping = false;
      p.flying = false;
      p.gliding = false;
      p.peeloutActive = false;
      const knockDir = p.x < hazardX ? -1 : 1;
      p.vx = knockDir * 3.4;
      p.vy = -5.4;
      soundEngine.playHurt();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        this.particles.push({
          x: p.x,
          y: p.y,
          vx: Math.cos(a) * 3.5,
          vy: Math.sin(a) * 3.5,
          life: 24,
          maxLife: 24,
          size: 3.5,
          color: oldColor,
          kind: 'shield',
        });
      }
      return;
    }

    if (this.rings > 0) {
      const scatterCount = Math.min(this.rings, 24);
      this.rings = 0;
      for (let i = 0; i < scatterCount; i++) {
        const ringSpeed = i % 2 === 0 ? 4.4 : 2.9;
        const spread = (i / scatterCount - 0.5) * Math.PI * 0.9;
        const angle = -Math.PI / 2 + spread;
        this.scatteredRings.push({
          x: p.x,
          y: p.y - 6,
          vx: Math.cos(angle) * ringSpeed * 1.35,
          vy: Math.sin(angle) * ringSpeed * 1.45 - 1.5,
          life: 270,
          pickupDelay: 35,
        });
      }

      p.invulnTimer = 110;
      p.grounded = false;
      p.loopState = null;
      p.rolling = false;
      p.jumping = false;
      p.flying = false;
      p.gliding = false;
      p.spinDashCharge = 0;
      p.peeloutCharge = 0;
      p.peeloutActive = false;
      const knockDir = p.x < hazardX ? -1 : 1;
      p.vx = knockDir * 3.6;
      p.vy = -5.8;
      soundEngine.playRingScatter();
      return;
    }

    this.triggerDeath();
  }

  private triggerDeath() {
    if (this.deathTimer > 0) return;
    if (this.level.boss?.active) {
      this.tookDamageInBoss = true;
    }
    this.deaths++;
    this.lives = Math.max(0, this.lives - 1);
    this.deathTimer = 75;
    this.player.vx = 0;
    this.player.vy = -7.8;
    this.player.gsp = 0;
    this.player.grounded = false;
    this.player.loopState = null;
    this.player.shieldType = 'none';
    this.player.isSuper = false;
    this.player.peeloutActive = false;
    this.player.peeloutCharge = 0;
    soundEngine.playHurt();
  }

  private respawnAtCheckpoint() {
    const char = this.player.character;
    const partnerChars = this.partnerBodies.map((b) => b.character);
    this.player = this.createPlayer(char, this.respawnX, this.respawnY);
    this.player.invulnTimer = 90;
    this.initPartners(partnerChars);
    this.rings = 0;
    this.scatteredRings = [];
    this.camX = Math.max(0, this.player.x - VIEW_W * 0.35);
    this.camY = Math.max(0, this.player.y - VIEW_H * 0.55);
  }

  private computeRank(sec: number): StageRank {
    const par = this.level.theme.parTimeSec;
    if (this.level.hasBoss) {
      if (!this.tookDamageInBoss && sec <= par * 1.1 && this.deaths === 0) return 'E';
      if (!this.tookDamageInBoss && this.deaths === 0) return 'P';
      if (this.deaths === 0 && sec <= par * 1.25 && this.rings >= 10) return 'S';
      if (this.deaths === 0) return 'A';
      if (this.deaths === 1) return 'B';
      if (this.deaths === 2) return 'C';
      if (this.deaths === 3) return 'D';
      return 'F';
    }

    if (this.deaths === 0 && sec <= par * 0.85 && this.rings >= 35) return 'E';
    if (this.deaths === 0 && sec <= par && this.rings >= 25) return 'P';
    if (this.deaths <= 1 && sec <= par * 1.15 && this.rings >= 20) return 'S';
    if (sec <= par * 1.4 && this.rings >= 10) return 'A';
    if (sec <= par * 1.75) return 'B';
    if (sec <= par * 2.2) return 'C';
    if (sec <= par * 2.8) return 'D';
    return 'F';
  }

  private finishZone() {
    const sec = Math.floor(this.elapsedMs / 1000);
    const timeBonus =
      sec <= 45 ? 5000 : sec <= 60 ? 3500 : sec <= 90 ? 2000 : sec <= 120 ? 1000 : 300;
    const ringBonus = this.rings * 100;
    const earnedEmerald = Boolean(this.level.hasBoss && !this.tookDamageInBoss);
    const noDamageBonus = earnedEmerald ? 5000 : 0;
    const totalScore = this.score + timeBonus + ringBonus + noDamageBonus;
    const rank = this.computeRank(sec);

    this.onZoneClear({
      mode: this.mode,
      zoneId: this.level.theme.id,
      act: this.level.act,
      character: this.player.character,
      elapsedMs: this.elapsedMs,
      baseScore: this.score,
      timeBonus,
      ringBonus,
      noDamageBonus,
      totalScore,
      ringsCollected: this.rings,
      deaths: this.deaths,
      tookDamageInBoss: this.tookDamageInBoss,
      earnedEmerald,
      emeraldName: earnedEmerald ? this.level.theme.emeraldName : null,
      emeraldColor: earnedEmerald ? this.level.theme.emeraldColor : null,
      rank,
      ghostFrames: this.recordedGhost,
    });
  }

  private spawnDust(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y - Math.random() * 6,
        vx: (Math.random() - 0.5) * 3.2,
        vy: -Math.random() * 2.2 - 0.5,
        life: 18,
        maxLife: 18,
        size: 3 + Math.random() * 2.5,
        color: '#E2E8F0',
        kind: 'dust',
      });
    }
  }

  private spawnSmoke(x: number, y: number, count: number) {
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * (1.5 + Math.random() * 2.2),
        vy: Math.sin(a) * (1.5 + Math.random() * 2.2),
        life: 24,
        maxLife: 24,
        size: 4 + Math.random() * 3,
        color: '#F1F5F9',
        kind: 'smoke',
      });
    }
  }

  private updateParticles() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'flicky') {
        p.vy += Math.sin(this.tick * 0.25) * 0.08;
      }
      p.life--;
      if (p.life <= 0) this.particles.splice(i, 1);
    }
  }

  private updatePopups() {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].y -= 0.7;
      this.popups[i].life--;
      if (this.popups[i].life <= 0) this.popups.splice(i, 1);
    }
  }

  private updateCamera() {
    const p = this.player;
    const boss = this.level.boss;

    if (boss && boss.active) {
      const arenaCamX = boss.arenaMinX - 10;
      this.camX += (arenaCamX - this.camX) * 0.12;
      this.camY += (70 - this.camY) * 0.12;
      return;
    }

    const lookAhead =
      p.spinDashCharge > 0 || p.peeloutCharge > 0
        ? p.facing * 95
        : p.facing * 45 + p.vx * 6;
    const targetX = Math.max(
      0,
      Math.min(this.level.width - VIEW_W, p.x - VIEW_W * 0.42 + lookAhead)
    );
    const targetY = Math.max(-60, Math.min(240, p.y - VIEW_H * 0.56));

    this.camX += (targetX - this.camX) * 0.14;
    this.camY += (targetY - this.camY) * 0.12;
  }

  public render(ctx: CanvasRenderingContext2D) {
    const ghostIdx = Math.floor(this.tick / 3);
    const ghostPose =
      this.mode === 'time-attack' && ghostIdx < this.pbGhost.length
        ? this.pbGhost[ghostIdx]
        : null;

    renderGameFrame(
      ctx,
      this.level,
      this.player,
      this.camX,
      this.camY,
      this.scatteredRings,
      this.particles,
      this.popups,
      this.tick,
      this.goalSpinTimer,
      this.emeraldDisplayTimer,
      ghostPose,
      this.deathTimer > 0 ? [] : this.partnerBodies
    );
    if (this.emeraldDisplayTimer > 0) this.emeraldDisplayTimer--;
  }
}
