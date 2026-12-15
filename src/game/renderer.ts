import { evaluateSpan } from './levels';
import {
  BadnikDef,
  BossState,
  CharacterId,
  CheckpointDef,
  EditorToolId,
  GhostFrame,
  LoopDef,
  MonitorDef,
  Particle,
  PlayerState,
  ScatteredRing,
  ScorePopup,
  SpringDef,
  TerrainSpan,
  ZoneLevel,
} from './types';

export const VIEW_W = 960;
export const VIEW_H = 540;

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  level: ZoneLevel,
  player: PlayerState,
  camX: number,
  camY: number,
  scatteredRings: ScatteredRing[],
  particles: Particle[],
  popups: ScorePopup[],
  tick: number,
  goalSpinTimer: number,
  emeraldDisplayTimer = 0,
  ghostPose: GhostFrame | null = null,
  partners: PlayerState[] = []
) {
  ctx.save();

  // 1. Parallax Sky & Backdrop
  drawBackdrop(ctx, level, camX, tick);

  // World space transform
  ctx.save();
  ctx.translate(-Math.round(camX), -Math.round(camY));

  // 2. Background Decorations
  drawDecorations(ctx, level, camX, tick);

  // 3. Loops (back layer)
  for (const loop of level.loops) {
    if (loop.cx + loop.radius + 120 < camX || loop.cx - loop.radius - 120 > camX + VIEW_W) continue;
    drawLoop(ctx, level, loop);
  }

  // 4. Terrain Spans & Solid Walls & Moving Platforms
  for (const span of level.spans) {
    if (span.x2 < camX - 40 || span.x1 > camX + VIEW_W + 40) continue;
    drawTerrainSpan(ctx, level, span);
  }

  for (const wall of level.walls) {
    if (wall.x + wall.w < camX || wall.x > camX + VIEW_W) continue;
    drawSolidWall(ctx, level, wall);
  }

  for (const mp of level.movingPlatforms) {
    const mx = mp.currX ?? mp.x;
    const my = mp.currY ?? mp.y;
    if (mx + mp.w < camX || mx > camX + VIEW_W) continue;
    drawMovingPlatform(ctx, level, mx, my, mp.w, mp.h);
  }

  // 5. Dash Pads, Spikes, Springs, Checkpoints, Goal Signpost
  for (const pad of level.dashPads) {
    if (pad.x < camX - 80 || pad.x > camX + VIEW_W + 80) continue;
    drawDashPad(ctx, pad.x, pad.y, pad.dir, tick);
  }

  for (const spike of level.spikes) {
    if (spike.x + spike.count * 20 < camX || spike.x > camX + VIEW_W) continue;
    drawSpikes(ctx, spike.x, spike.y, spike.count);
  }

  for (const spring of level.springs) {
    if (spring.x < camX - 60 || spring.x > camX + VIEW_W + 60) continue;
    drawSpring(ctx, spring);
  }

  for (const cp of level.checkpoints) {
    if (cp.x < camX - 60 || cp.x > camX + VIEW_W + 60) continue;
    drawCheckpoint(ctx, cp, tick);
  }

  if (!level.hasBoss) {
    drawGoalSignpost(ctx, level.goalX, level.goalY, player.character, goalSpinTimer, tick);
  }

  // 6. Monitors
  for (const mon of level.monitors) {
    if (mon.broken || mon.x < camX - 50 || mon.x > camX + VIEW_W + 50) continue;
    drawMonitor(ctx, mon, tick);
  }

  // 7. Rings & Scattered Rings
  for (const ring of level.rings) {
    if (ring.collected || ring.x < camX - 30 || ring.x > camX + VIEW_W + 30) continue;
    drawRing(ctx, ring.x, ring.y, tick, 1);
  }

  for (const sr of scatteredRings) {
    if (sr.life < 60 && Math.floor(sr.life / 3) % 2 === 0) continue;
    drawRing(ctx, sr.x, sr.y, tick * 1.4, Math.min(1, sr.life / 40));
  }

  // 8. Badniks & Boss
  for (const badnik of level.badniks) {
    if (!badnik.alive || badnik.x < camX - 80 || badnik.x > camX + VIEW_W + 80) continue;
    drawBadnik(ctx, badnik, tick);
  }

  if (level.boss && level.boss.active) {
    drawBoss(ctx, level.boss, tick);
  }

  // 8b. Time Attack PB Ghost Replay Silhouette
  if (ghostPose) {
    drawGhostPose(ctx, ghostPose, tick);
  }

  // 8c. 3 Mode Following Teammates (back-to-front)
  for (let i = partners.length - 1; i >= 0; i--) {
    drawPlayer(ctx, partners[i], tick);
  }

  // 9. Player Speed Trail & Character Sprite
  for (const t of player.trail) {
    ctx.save();
    ctx.globalAlpha = t.alpha * 0.35;
    drawPlayerBall(ctx, t.x, t.y, player.character, tick, t.angle, player.isSuper);
    ctx.restore();
  }

  drawPlayer(ctx, player, tick);

  if (emeraldDisplayTimer > 0) {
    drawChaosEmerald(
      ctx,
      player.x,
      player.y - 44 - Math.sin(tick * 0.15) * 4,
      level.theme.emeraldColor,
      tick
    );
  }

  // 10. Particles & Score Popups
  for (const p of particles) {
    drawParticle(ctx, p);
  }
  for (const pop of popups) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, pop.life / 20);
    ctx.font = '700 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0F172A';
    ctx.fillText(pop.text, pop.x + 1, pop.y + 1);
    ctx.fillStyle = pop.color;
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  ctx.restore(); // end world space
  ctx.restore();
}

function drawGhostPose(ctx: CanvasRenderingContext2D, ghost: GhostFrame, tick: number) {
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.translate(ghost.x, ghost.y);

  ctx.strokeStyle = '#38BDF8';
  ctx.fillStyle = 'rgba(125, 211, 252, 0.55)';
  ctx.lineWidth = 2;

  if (ghost.ball) {
    ctx.rotate(tick * 0.45);
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.scale(ghost.facing, 1);
    ctx.beginPath();
    ctx.ellipse(0, 2, 8, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(1, -10, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.85;
  ctx.font = '700 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#7DD3FC';
  ctx.fillText('PB', ghost.x, ghost.y - 26);
  ctx.restore();
}

function drawBackdrop(ctx: CanvasRenderingContext2D, level: ZoneLevel, camX: number, tick: number) {
  const { theme } = level;
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, theme.skyTop);
  grad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  if (theme.id === 'emerald-coast') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 240 - camX * 0.12 + tick * 0.15) % (VIEW_W + 260)) - 130;
      const cy = 65 + (i % 3) * 38;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.arc(cx + 22, cy - 8, 28, 0, Math.PI * 2);
      ctx.arc(cx + 48, cy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = '#0284C7';
    ctx.fillRect(0, 320, VIEW_W, 220);
    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    for (let s = 0; s < 5; s++) {
      const sy = 335 + s * 22;
      const offset = Math.sin(tick * 0.04 + s) * 18;
      ctx.fillRect(60 + offset, sy, 140, 3);
      ctx.fillRect(420 - offset, sy + 6, 180, 3);
      ctx.fillRect(740 + offset, sy + 2, 120, 3);
    }

    ctx.fillStyle = '#047857';
    ctx.beginPath();
    ctx.moveTo(0, 340);
    for (let x = 0; x <= VIEW_W + 80; x += 80) {
      const wx = x + camX * 0.22;
      const peak = Math.sin(wx * 0.005) * 45 + Math.cos(wx * 0.011) * 20;
      ctx.lineTo(x, 290 - peak);
    }
    ctx.lineTo(VIEW_W, 350);
    ctx.lineTo(0, 350);
    ctx.closePath();
    ctx.fill();
  } else if (theme.id === 'sunset-canyon') {
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(690 - (camX * 0.02) % 120, 175, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(253, 224, 71, 0.22)';
    ctx.beginPath();
    ctx.arc(690 - (camX * 0.02) % 120, 175, 86, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5B21B6';
    for (let i = 0; i < 7; i++) {
      const mx = ((i * 220 - camX * 0.14) % (VIEW_W + 240)) - 120;
      const h = 110 + (i % 3) * 45;
      ctx.fillRect(mx, 360 - h, 140, h + 180);
    }

    ctx.fillStyle = '#9A3412';
    for (let i = 0; i < 8; i++) {
      const mx = ((i * 190 - camX * 0.28) % (VIEW_W + 220)) - 100;
      const h = 90 + (i % 4) * 30;
      ctx.fillRect(mx, 410 - h, 95, h + 140);
    }
  } else if (theme.id === 'glacier-peaks') {
    // Aurora Borealis ribbons
    for (let band = 0; band < 2; band++) {
      ctx.fillStyle = band === 0 ? 'rgba(52, 211, 153, 0.22)' : 'rgba(56, 189, 248, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, 90 + band * 35);
      for (let x = 0; x <= VIEW_W; x += 60) {
        const y = 85 + band * 35 + Math.sin(x * 0.012 + tick * 0.025 + band) * 26;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(VIEW_W, 180 + band * 30);
      ctx.lineTo(0, 180 + band * 30);
      ctx.closePath();
      ctx.fill();
    }
    // Jagged ice mountains
    ctx.fillStyle = '#0C4A6E';
    ctx.beginPath();
    ctx.moveTo(0, 420);
    for (let x = 0; x <= VIEW_W + 80; x += 80) {
      const wx = x + camX * 0.16;
      const peak = Math.abs(Math.sin(wx * 0.0045)) * 130 + 30;
      ctx.lineTo(x, 380 - peak);
    }
    ctx.lineTo(VIEW_W, 540);
    ctx.lineTo(0, 540);
    ctx.closePath();
    ctx.fill();
    // Snowfall particles
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 28; i++) {
      const sx = ((i * 137 - camX * 0.2 + tick * 0.6) % VIEW_W + VIEW_W) % VIEW_W;
      const sy = (i * 53 + tick * 1.1) % VIEW_H;
      ctx.fillRect(sx, sy, 3, 3);
    }
  } else if (theme.id === 'mystic-canopy') {
    // Giant ancient tree silhouettes
    ctx.fillStyle = '#064E3B';
    for (let i = 0; i < 9; i++) {
      const tx = ((i * 170 - camX * 0.16) % (VIEW_W + 200)) - 100;
      ctx.fillRect(tx, 0, 54, VIEW_H);
    }
    // Glowing canopy fireflies
    for (let i = 0; i < 22; i++) {
      const fx = ((i * 163 - camX * 0.12 + Math.sin(tick * 0.03 + i) * 18) % VIEW_W + VIEW_W) % VIEW_W;
      const fy = 90 + ((i * 71) % 340) + Math.cos(tick * 0.04 + i) * 12;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(168, 85, 247, 0.7)' : 'rgba(163, 230, 53, 0.75)';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (theme.id === 'magma-core') {
    // Volcanic rock arches & glowing magma sea
    ctx.fillStyle = '#450A0A';
    for (let i = 0; i < 8; i++) {
      const rx = ((i * 180 - camX * 0.15) % (VIEW_W + 200)) - 100;
      ctx.beginPath();
      ctx.moveTo(rx, 0);
      ctx.lineTo(rx + 60, 0);
      ctx.lineTo(rx + 30, 120 + (i % 3) * 35);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(0, 445, VIEW_W, 95);
    ctx.fillStyle = 'rgba(253, 224, 71, 0.45)';
    for (let i = 0; i < 8; i++) {
      const lx = ((i * 160 - camX * 0.25 + tick * 0.7) % (VIEW_W + 120)) - 60;
      ctx.fillRect(lx, 460 + (i % 2) * 14, 70, 5);
    }
  } else if (theme.id === 'orbital-colony') {
    // Deep space stars
    ctx.fillStyle = '#E2E8F0';
    for (let i = 0; i < 55; i++) {
      const sx = ((i * 179 - camX * 0.04) % VIEW_W + VIEW_W) % VIEW_W;
      const sy = (i * 83) % 360;
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(tick * 0.03 + i));
      ctx.fillRect(sx, sy, i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
    }
    ctx.globalAlpha = 1;
    // Glowing blue Earth arc below horizon
    ctx.fillStyle = '#1D4ED8';
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.5, 920, 560, Math.PI * 1.1, Math.PI * 1.9);
    ctx.fill();
    ctx.strokeStyle = 'rgba(96, 165, 250, 0.65)';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(VIEW_W * 0.5, 920, 560, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    // Orbital station girders
    ctx.fillStyle = 'rgba(30, 41, 59, 0.65)';
    for (let i = 0; i < 6; i++) {
      const gx = ((i * 220 - camX * 0.14) % (VIEW_W + 220)) - 110;
      ctx.fillRect(gx, 40, 14, 340);
    }
  } else {
    // Starlight Foundry
    ctx.fillStyle = '#E2E8F0';
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 173 - camX * 0.05) % VIEW_W + VIEW_W) % VIEW_W;
      const sy = (i * 89) % 270;
      const blink = 0.4 + 0.6 * Math.abs(Math.sin(tick * 0.04 + i));
      ctx.globalAlpha = blink;
      ctx.fillRect(sx, sy, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 3 : 2);
    }
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(760, 95, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = theme.skyTop;
    ctx.beginPath();
    ctx.arc(772, 88, 26, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 14; i++) {
      const bx = ((i * 95 - camX * 0.16) % (VIEW_W + 140)) - 70;
      const bh = 90 + ((i * 53) % 130);
      ctx.fillStyle = '#1E1B4B';
      ctx.fillRect(bx, 420 - bh, 74, bh + 120);
      ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.35)' : 'rgba(251, 191, 36, 0.35)';
      for (let wy = 435 - bh; wy < 400; wy += 18) {
        ctx.fillRect(bx + 12, wy, 10, 8);
        ctx.fillRect(bx + 34, wy, 10, 8);
        ctx.fillRect(bx + 54, wy, 10, 8);
      }
    }
  }
}

function drawDecorations(ctx: CanvasRenderingContext2D, level: ZoneLevel, camX: number, tick: number) {
  for (const dec of level.decorations) {
    if (dec.x < camX - 160 || dec.x > camX + VIEW_W + 160) continue;
    if (dec.kind === 'palm') {
      const h = dec.h ?? 120;
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(dec.x, dec.y);
      ctx.quadraticCurveTo(dec.x + 10, dec.y - h * 0.5, dec.x + 4, dec.y - h);
      ctx.stroke();
      const tx = dec.x + 4;
      const ty = dec.y - h;
      const sway = Math.sin(tick * 0.04 + dec.x) * 3;
      ctx.fillStyle = '#16A34A';
      for (let a = -2; a <= 2; a++) {
        ctx.beginPath();
        ctx.ellipse(tx + a * 18, ty + Math.abs(a) * 5 + sway, 22, 8, a * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (dec.kind === 'flower') {
      const petalSpin = Math.sin(tick * 0.08 + dec.x) * 2;
      ctx.fillStyle = '#15803D';
      ctx.fillRect(dec.x - 2, dec.y - 22, 4, 22);
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y - 26 + petalSpin * 0.3, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y - 26 + petalSpin * 0.3, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (dec.kind === 'totem') {
      ctx.fillStyle = '#713F12';
      ctx.fillRect(dec.x - 12, dec.y - 52, 24, 52);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(dec.x - 8, dec.y - 42, 6, 6);
      ctx.fillRect(dec.x + 2, dec.y - 42, 6, 6);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(dec.x - 7, dec.y - 26, 14, 5);
    } else if (dec.kind === 'waterfall') {
      const h = dec.h ?? 180;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
      ctx.fillRect(dec.x - 26, dec.y - h, 52, h + 140);
      ctx.fillStyle = 'rgba(224, 242, 254, 0.7)';
      const offset = (tick * 4) % 32;
      for (let y = dec.y - h + offset; y < dec.y + 80; y += 32) {
        ctx.fillRect(dec.x - 18, y, 8, 16);
        ctx.fillRect(dec.x + 8, y + 10, 8, 16);
      }
    } else if (dec.kind === 'cactus') {
      ctx.fillStyle = '#15803D';
      ctx.fillRect(dec.x - 6, dec.y - 46, 12, 46);
      ctx.fillRect(dec.x - 18, dec.y - 34, 12, 8);
      ctx.fillRect(dec.x - 18, dec.y - 44, 7, 14);
      ctx.fillRect(dec.x + 6, dec.y - 28, 12, 8);
      ctx.fillRect(dec.x + 11, dec.y - 38, 7, 14);
    } else if (dec.kind === 'pillar') {
      ctx.fillStyle = '#B45309';
      ctx.fillRect(dec.x - 14, dec.y - 70, 28, 70);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(dec.x - 18, dec.y - 74, 36, 8);
    } else if (dec.kind === 'lamp') {
      ctx.fillStyle = '#475569';
      ctx.fillRect(dec.x - 3, dec.y - 78, 6, 78);
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y - 80, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.18)';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y - 80, 24, 0, Math.PI * 2);
      ctx.fill();
    } else if (dec.kind === 'crystal') {
      ctx.fillStyle = '#67E8F9';
      ctx.beginPath();
      ctx.moveTo(dec.x - 14, dec.y);
      ctx.lineTo(dec.x - 4, dec.y - 52);
      ctx.lineTo(dec.x + 8, dec.y);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#E0F2FE';
      ctx.beginPath();
      ctx.moveTo(dec.x, dec.y);
      ctx.lineTo(dec.x + 14, dec.y - 36);
      ctx.lineTo(dec.x + 22, dec.y);
      ctx.closePath();
      ctx.fill();
    } else if (dec.kind === 'vine') {
      const h = dec.h ?? 130;
      ctx.strokeStyle = '#22C55E';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(dec.x, dec.y - h);
      ctx.quadraticCurveTo(dec.x + Math.sin(tick * 0.05) * 8, dec.y - h * 0.5, dec.x, dec.y);
      ctx.stroke();
      ctx.fillStyle = '#A855F7';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y - h * 0.6, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (dec.kind === 'geyser') {
      ctx.fillStyle = '#7C2D12';
      ctx.fillRect(dec.x - 16, dec.y - 18, 32, 18);
      ctx.fillStyle = Math.floor(tick / 4) % 2 === 0 ? '#F97316' : '#FDE047';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y - 20, 10, Math.PI, 0);
      ctx.fill();
    } else if (dec.kind === 'thruster') {
      ctx.fillStyle = '#334155';
      ctx.fillRect(dec.x - 8, dec.y - 68, 16, 68);
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(dec.x, dec.y - 74, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawLoop(ctx: CanvasRenderingContext2D, level: ZoneLevel, loop: LoopDef) {
  const { theme } = level;
  ctx.save();

  ctx.beginPath();
  ctx.arc(loop.cx, loop.cy, loop.radius + 22, 0, Math.PI * 2);
  ctx.arc(loop.cx, loop.cy, loop.radius - 2, 0, Math.PI * 2, true);
  ctx.fillStyle = theme.groundFill;
  ctx.fill();

  const segments = 24;
  for (let i = 0; i < segments; i++) {
    const a1 = (i / segments) * Math.PI * 2;
    const a2 = ((i + 0.5) / segments) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(loop.cx, loop.cy, loop.radius + 20, a1, a2);
    ctx.arc(loop.cx, loop.cy, loop.radius + 2, a2, a1, true);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? theme.topTrim : theme.groundAlt;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(loop.cx, loop.cy, loop.radius, 0, Math.PI * 2);
  ctx.strokeStyle = theme.topTrimDark;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.beginPath();
  ctx.moveTo(loop.cx - 10, loop.cy + loop.radius + 14);
  ctx.lineTo(loop.cx + 10, loop.cy + loop.radius + 14);
  ctx.lineTo(loop.cx + 16, loop.cy + loop.radius + 8);
  ctx.lineTo(loop.cx + 10, loop.cy + loop.radius + 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawTerrainSpan(ctx: CanvasRenderingContext2D, level: ZoneLevel, span: TerrainSpan) {
  const { theme } = level;
  const step = 24;
  const pts: Array<{ x: number; y: number }> = [];
  for (let x = span.x1; x <= span.x2; x += step) {
    const { y } = evaluateSpan(span, x);
    pts.push({ x, y });
  }
  if (pts[pts.length - 1]?.x !== span.x2) {
    pts.push({ x: span.x2, y: evaluateSpan(span, span.x2).y });
  }

  if (span.oneWay) {
    ctx.save();
    if (span.style === 'bridge') {
      for (let i = 0; i < pts.length - 1; i++) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        ctx.fillStyle = i % 2 === 0 ? '#92400E' : '#B45309';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.lineTo(p2.x, p2.y + 14);
        ctx.lineTo(p1.x, p1.y + 14);
        ctx.closePath();
        ctx.fill();
      }
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    } else {
      ctx.fillStyle = theme.groundAlt;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      for (let i = pts.length - 1; i >= 0; i--) {
        ctx.lineTo(pts[i].x, pts[i].y + 16);
      }
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = theme.topTrim;
      ctx.lineWidth = 5;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y + 2) : ctx.lineTo(p.x, p.y + 2)));
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  const bottomY = level.pitY + 120;
  ctx.save();
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.lineTo(span.x2, bottomY);
  ctx.lineTo(span.x1, bottomY);
  ctx.closePath();
  ctx.fillStyle = theme.groundFill;
  ctx.fill();

  ctx.clip();
  ctx.fillStyle = theme.groundAlt;
  const tileSize = 32;
  const startTileX = Math.floor(span.x1 / tileSize) * tileSize;
  const minY = Math.min(span.y1, span.y2) - 20;
  for (let gx = startTileX; gx < span.x2; gx += tileSize) {
    for (let gy = Math.floor(minY / tileSize) * tileSize; gy < bottomY; gy += tileSize) {
      if (((gx / tileSize + gy / tileSize) & 1) === 0) {
        ctx.fillRect(gx, gy, tileSize, tileSize);
      }
    }
  }
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = theme.topTrimDark;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y + 6) : ctx.lineTo(p.x, p.y + 6)));
  ctx.stroke();

  ctx.strokeStyle = theme.topTrim;
  ctx.lineWidth = 9;
  ctx.beginPath();
  pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y + 3) : ctx.lineTo(p.x, p.y + 3)));
  ctx.stroke();
  ctx.restore();
}

function drawSolidWall(
  ctx: CanvasRenderingContext2D,
  level: ZoneLevel,
  wall: { x: number; y: number; w: number; h: number }
) {
  const { theme } = level;
  ctx.fillStyle = theme.groundFill;
  ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
  ctx.fillStyle = theme.groundAlt;
  for (let y = wall.y; y < wall.y + wall.h; y += 24) {
    ctx.fillRect(wall.x, y, wall.w / 2, 12);
    ctx.fillRect(wall.x + wall.w / 2, y + 12, wall.w / 2, 12);
  }
  ctx.fillStyle = theme.topTrim;
  ctx.fillRect(wall.x, wall.y, wall.w, 8);
  ctx.strokeStyle = theme.topTrimDark;
  ctx.lineWidth = 2;
  ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
}

function drawMovingPlatform(
  ctx: CanvasRenderingContext2D,
  level: ZoneLevel,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.fillStyle = '#334155';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = level.theme.topTrim;
  ctx.fillRect(x, y, w, 6);
  ctx.fillStyle = '#FACC15';
  ctx.fillRect(x + 8, y + 10, 12, 4);
  ctx.fillRect(x + w - 20, y + 10, 12, 4);
}

function drawDashPad(ctx: CanvasRenderingContext2D, x: number, y: number, dir: 1 | -1, tick: number) {
  ctx.save();
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(x - 28, y - 6, 56, 10);
  const flash = Math.floor(tick / 4) % 3;
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i === flash ? '#FEF08A' : '#F97316';
    const cx = x - 16 + i * 16;
    ctx.beginPath();
    if (dir === 1) {
      ctx.moveTo(cx - 5, y - 4);
      ctx.lineTo(cx + 5, y - 1);
      ctx.lineTo(cx - 5, y + 2);
    } else {
      ctx.moveTo(cx + 5, y - 4);
      ctx.lineTo(cx - 5, y - 1);
      ctx.lineTo(cx + 5, y + 2);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSpikes(ctx: CanvasRenderingContext2D, x: number, y: number, count: number) {
  ctx.save();
  for (let i = 0; i < count; i++) {
    const sx = x + i * 20;
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(sx, y + 14);
    ctx.lineTo(sx + 10, y - 12);
    ctx.lineTo(sx + 20, y + 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#64748B';
    ctx.beginPath();
    ctx.moveTo(sx + 10, y - 12);
    ctx.lineTo(sx + 20, y + 14);
    ctx.lineTo(sx + 10, y + 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSpring(ctx: CanvasRenderingContext2D, spring: SpringDef) {
  ctx.save();
  ctx.translate(spring.x, spring.y);
  if (spring.dir === 'up-right') ctx.rotate(Math.PI * 0.22);
  if (spring.dir === 'up-left') ctx.rotate(-Math.PI * 0.22);

  const comp = spring.compressTimer > 0 ? 6 : 0;
  ctx.fillStyle = '#475569';
  ctx.fillRect(-16, 6, 32, 8);
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, 6);
  ctx.lineTo(8, 2 + comp * 0.5);
  ctx.lineTo(-8, -2 + comp);
  ctx.stroke();
  ctx.fillStyle = spring.color === 'red' ? '#EF4444' : '#FACC15';
  ctx.fillRect(-18, -10 + comp, 36, 9);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-14, -9 + comp, 10, 3);
  ctx.restore();
}

function drawCheckpoint(ctx: CanvasRenderingContext2D, cp: CheckpointDef, tick: number) {
  ctx.save();
  ctx.fillStyle = '#94A3B8';
  ctx.fillRect(cp.x - 4, cp.y - 48, 8, 48);
  ctx.fillStyle = '#334155';
  ctx.fillRect(cp.x - 10, cp.y - 6, 20, 6);

  const wobble = cp.spinTimer > 0 ? Math.sin(cp.spinTimer * 0.6) * 14 : 0;
  ctx.beginPath();
  ctx.arc(cp.x + wobble, cp.y - 54, 11, 0, Math.PI * 2);
  ctx.fillStyle = cp.activated ? (Math.floor(tick / 6) % 2 === 0 ? '#38BDF8' : '#FACC15') : '#EF4444';
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawGoalSignpost(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  character: CharacterId,
  spinTimer: number,
  tick: number
) {
  ctx.save();
  ctx.fillStyle = '#CBD5E1';
  ctx.fillRect(x - 4, y - 72, 8, 72);
  ctx.fillStyle = '#334155';
  ctx.fillRect(x - 16, y - 6, 32, 6);

  const scaleX = spinTimer > 0 ? Math.cos(spinTimer * 0.55) : 1;
  ctx.translate(x, y - 82);
  ctx.scale(Math.max(0.15, Math.abs(scaleX)), 1);

  ctx.fillStyle = '#1E293B';
  ctx.fillRect(-24, -22, 48, 44);
  ctx.strokeStyle = '#FACC15';
  ctx.lineWidth = 3;
  ctx.strokeRect(-24, -22, 48, 44);

  if (scaleX >= 0) {
    const emblemBg: Record<CharacterId, string> = {
      sonic: '#2563EB',
      tails: '#F97316',
      knuckles: '#DC2626',
      amy: '#EC4899',
      shadow: '#0F172A',
      trip: '#D97706',
      silver: '#64748B',
      blaze: '#9333EA',
      metal: '#1E40AF',
      rouge: '#334155',
    };
    const emblemText: Record<CharacterId, string> = {
      sonic: 'S',
      tails: 'T',
      knuckles: 'K',
      amy: 'A',
      shadow: 'SH',
      trip: 'TR',
      silver: 'SV',
      blaze: 'BZ',
      metal: 'MS',
      rouge: 'RG',
    };
    ctx.fillStyle = emblemBg[character];
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle =
      character === 'shadow' || character === 'metal'
        ? '#EF4444'
        : character === 'silver'
          ? '#67E8F9'
          : character === 'rouge'
            ? '#F472B6'
            : '#FFFFFF';
    ctx.font = '800 11px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emblemText[character], 0, 1);
  } else {
    ctx.fillStyle = Math.floor(tick / 8) % 2 === 0 ? '#FACC15' : '#38BDF8';
    ctx.fillRect(-14, -14, 28, 28);
  }
  ctx.restore();
}

function drawMonitor(ctx: CanvasRenderingContext2D, mon: MonitorDef, tick: number) {
  ctx.save();
  ctx.translate(mon.x, mon.y);
  ctx.fillStyle = '#475569';
  ctx.fillRect(-18, -18, 36, 36);
  ctx.strokeStyle = '#94A3B8';
  ctx.lineWidth = 2;
  ctx.strokeRect(-18, -18, 36, 36);

  ctx.fillStyle = Math.floor(tick / 12) % 4 === 0 ? '#1E293B' : '#0F172A';
  ctx.fillRect(-13, -13, 26, 22);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 11px "JetBrains Mono", monospace';
  if (mon.type === 'rings') {
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(-4, -2, 5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillText('10', 7, -1);
  } else if (mon.type === 'shield') {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0, Math.PI * 2);
    ctx.stroke();
  } else if (mon.type === 'fire-shield') {
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FEF08A';
    ctx.fillText('F', 0, -1);
  } else if (mon.type === 'bubble-shield') {
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E0F2FE';
    ctx.fillText('B', 0, -1);
  } else if (mon.type === 'lightning-shield') {
    ctx.fillStyle = '#EAB308';
    ctx.beginPath();
    ctx.arc(0, -2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.fillText('⚡', 0, -1);
  } else if (mon.type === 'speed') {
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-7, -6, 14, 8);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-7, -1, 14, 3);
  } else if (mon.type === 'invincible') {
    ctx.fillStyle = '#FDE047';
    ctx.fillText('★', 0, -1);
  } else {
    ctx.fillStyle = '#22C55E';
    ctx.fillText('1UP', 0, -1);
  }

  ctx.fillStyle = '#334155';
  ctx.fillRect(-14, 15, 28, 5);
  ctx.restore();
}

function drawRing(ctx: CanvasRenderingContext2D, x: number, y: number, tick: number, alpha: number) {
  const spin = Math.abs(Math.cos(tick * 0.12 + x * 0.02));
  const rx = Math.max(2.5, 10 * spin);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#EAB308';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, 10, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.ellipse(x - 1, y - 1, Math.max(1.5, rx * 0.8), 8, 0, -Math.PI * 0.8, 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawBadnik(ctx: CanvasRenderingContext2D, b: BadnikDef, tick: number) {
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.dir === -1) ctx.scale(-1, 1);

  if (b.type === 'motobug') {
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(0, -10, 16, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-6, -16, 3.5, 0, Math.PI * 2);
    ctx.arc(4, -18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(13, -10, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(16, -12, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(0, -5, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(Math.cos(tick * 0.3) * 3, -5 + Math.sin(tick * 0.3) * 3, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (b.type === 'buzzbomber') {
    const hover = Math.sin(tick * 0.18 + b.phase) * 3;
    ctx.translate(0, hover);
    const wingY = Math.sin(tick * 0.9) * 5;
    ctx.fillStyle = 'rgba(224, 242, 254, 0.8)';
    ctx.beginPath();
    ctx.ellipse(-4, -16 + wingY, 10, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.ellipse(-10, -2, 11, 7, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(-14, -8, 4, 12);
    ctx.fillStyle = '#2563EB';
    ctx.beginPath();
    ctx.arc(5, -6, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(10, -7, 3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FDE047';
    ctx.beginPath();
    ctx.arc(0, 8, 7, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(5, -6, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(6, -6, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawPlayerBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  character: CharacterId,
  tick: number,
  angle: number,
  isSuper = false
) {
  const primaryMap: Record<CharacterId, string> = {
    sonic: '#2563EB',
    tails: '#F97316',
    knuckles: '#DC2626',
    amy: '#EC4899',
    shadow: '#0F172A',
    trip: '#D97706',
    silver: '#CBD5E1',
    blaze: '#9333EA',
    metal: '#1E40AF',
    rouge: '#1E293B',
  };
  const highlightMap: Record<CharacterId, string> = {
    sonic: '#60A5FA',
    tails: '#FDBA74',
    knuckles: '#FCA5A5',
    amy: '#F9A8D4',
    shadow: '#EF4444',
    trip: '#FDE047',
    silver: '#22D3EE',
    blaze: '#FB923C',
    metal: '#60A5FA',
    rouge: '#F472B6',
  };
  const primary = isSuper ? '#FACC15' : primaryMap[character];
  const highlight = isSuper ? '#FEF9C3' : highlightMap[character];

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle + tick * 0.55);

  ctx.fillStyle = primary;
  ctx.beginPath();
  ctx.arc(0, 0, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  if (character === 'trip' || character === 'metal') {
    ctx.fillStyle = isSuper ? '#FDE047' : character === 'metal' ? '#94A3B8' : '#F59E0B';
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - 0.22) * 13, Math.sin(a - 0.22) * 13);
      ctx.lineTo(Math.cos(a) * 19, Math.sin(a) * 19);
      ctx.lineTo(Math.cos(a + 0.22) * 13, Math.sin(a + 0.22) * 13);
      ctx.closePath();
      ctx.fill();
    }
  }

  ctx.fillStyle = highlight;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 9, Math.sin(a) * 9, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: PlayerState, tick: number) {
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer / 3) % 2 === 0) return;

  const isBall = p.jumping || p.rolling || p.spinDashCharge > 0;
  const speed = Math.abs(p.grounded ? p.gsp : p.vx);

  ctx.save();

  // Super Form Golden Aura
  if (p.isSuper) {
    ctx.save();
    const pulse = 27 + Math.sin(tick * 0.4) * 3;
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)';
    ctx.strokeStyle = '#FEF08A';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 2, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Elemental & Normal Shields
  if (p.shieldType !== 'none') {
    ctx.save();
    const r = 24 + Math.sin(tick * 0.25) * 1.5;
    if (p.shieldType === 'normal') {
      ctx.strokeStyle = '#38BDF8';
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (p.shieldType === 'fire') {
      ctx.strokeStyle = '#F97316';
      ctx.fillStyle = 'rgba(249, 115, 22, 0.2)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let f = 0; f < 4; f++) {
        const a = tick * 0.2 + (f * Math.PI) / 2;
        ctx.fillStyle = f % 2 === 0 ? '#FEF08A' : '#FB923C';
        ctx.beginPath();
        ctx.arc(p.x + Math.cos(a) * r, p.y - 2 + Math.sin(a) * r, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (p.shieldType === 'bubble') {
      ctx.strokeStyle = '#0EA5E9';
      ctx.fillStyle = 'rgba(14, 165, 233, 0.24)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y - 2, p.bubbleBouncing ? r * 1.15 : r, p.bubbleBouncing ? r * 0.8 : r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.beginPath();
      ctx.arc(p.x - 8, p.y - 10, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.shieldType === 'lightning') {
      ctx.strokeStyle = '#FACC15';
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y - 2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Orbiting electric sparks
      for (let e = 0; e < 3; e++) {
        const a = -tick * 0.32 + (e * Math.PI * 2) / 3;
        ctx.fillStyle = '#38BDF8';
        ctx.fillRect(p.x + Math.cos(a) * r - 2, p.y - 2 + Math.sin(a) * r - 2, 5, 5);
      }
    }
    ctx.restore();
  }

  // Invincibility Sparkle Orbit
  if (p.invincibleTimer > 0) {
    for (let i = 0; i < 5; i++) {
      const a = tick * 0.22 + (i * Math.PI * 2) / 5;
      ctx.fillStyle = i % 2 === 0 ? '#FEF08A' : '#FFFFFF';
      ctx.beginPath();
      ctx.arc(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 26, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Drop Dash Ready halo
  if (p.dropDashReady) {
    ctx.strokeStyle = '#93C5FD';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 19 + (tick % 4), 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shadow Chaos Dash Aura
  if (p.chaosDashTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#FACC15';
    ctx.fillStyle = 'rgba(239, 68, 68, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Silver Telekinetic Levitation Aura
  if (p.psychicTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#22D3EE';
    ctx.fillStyle = 'rgba(34, 211, 238, 0.22)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 23 + Math.sin(tick * 0.5) * 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Blaze Sol Flame Axel Spin Aura
  if (p.fireSpinTimer > 0) {
    ctx.save();
    ctx.strokeStyle = '#FB923C';
    ctx.fillStyle = 'rgba(168, 85, 247, 0.2)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 24, tick * 0.4, tick * 0.4 + Math.PI * 1.65);
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  // Metal Sonic V. Maximum Overdrive Jet Cone
  if (p.overdriveTimer > 0) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.facing, 1);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(-22, -16);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-22, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Amy Piko Piko Hammer Swing Overlay
  if (p.hammerTimer > 0) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.scale(p.facing, 1);
    const swingAngle = ((22 - p.hammerTimer) / 22) * Math.PI * 2;
    ctx.rotate(swingAngle);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.7)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 31, -0.7, 0.7);
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(6, -2.5, 22, 5);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(22, -11, 14, 22);
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(22, -11, 14, 4);
    ctx.fillRect(22, 7, 14, 4);
    ctx.restore();
  }

  if (isBall) {
    drawPlayerBall(ctx, p.x, p.y, p.character, tick, p.groundAngle, p.isSuper);
    ctx.restore();
    return;
  }

  ctx.translate(p.x, p.y);
  ctx.rotate(p.groundAngle);
  ctx.scale(p.facing, 1);

  const primaryMap: Record<CharacterId, string> = {
    sonic: '#2563EB',
    tails: '#F97316',
    knuckles: '#DC2626',
    amy: '#F472B6',
    shadow: '#0F172A',
    trip: '#D97706',
    silver: '#E2E8F0',
    blaze: '#A855F7',
    metal: '#1D4ED8',
    rouge: '#FDE68A',
  };
  const muzzleMap: Record<CharacterId, string> = {
    sonic: '#FDE68A',
    tails: '#FFFFFF',
    knuckles: '#FDE68A',
    amy: '#FDE68A',
    shadow: '#FDE68A',
    trip: '#FEF3C7',
    silver: '#FDE68A',
    blaze: '#F3E8FF',
    metal: '#94A3B8',
    rouge: '#FDE68A',
  };
  const shoeMap: Record<CharacterId, string> = {
    sonic: '#EF4444',
    tails: '#EF4444',
    knuckles: '#EF4444',
    amy: '#EF4444',
    shadow: '#FFFFFF',
    trip: '#10B981',
    silver: '#1E3A8A',
    blaze: '#EC4899',
    metal: '#EF4444',
    rouge: '#F8FAFC',
  };

  const primary = p.isSuper
    ? Math.floor(tick / 4) % 2 === 0
      ? '#FACC15'
      : '#FEF08A'
    : primaryMap[p.character];
  const muzzle = p.isSuper ? '#FEF9C3' : muzzleMap[p.character];
  const shoeColor = shoeMap[p.character];
  const outline = 'rgba(15, 23, 42, 0.72)';

  if (p.crouching) {
    ctx.translate(0, 6);
    ctx.scale(1.08, 0.74);
  }

  // === 1. BACK APPENDAGES (Tails, Wings, Sungazer Tail, Feline Tail) ===
  if (p.character === 'tails') {
    const tailAngle = p.flying ? tick * 0.95 : Math.sin(tick * 0.18) * 0.35;
    ctx.save();
    ctx.translate(-7, 4);
    for (let t = -1; t <= 1; t += 2) {
      ctx.save();
      ctx.rotate(p.flying ? -Math.PI / 2 + Math.sin(tailAngle + t) * 0.65 : t * 0.28 + tailAngle);
      ctx.fillStyle = primary;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(-11, 0, 12, 5.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(-16, -4);
      ctx.lineTo(-24, 0);
      ctx.lineTo(-16, 4);
      ctx.lineTo(-14, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  if (p.character === 'rouge') {
    const flap = p.gliding ? Math.sin(tick * 0.45) * 4 : Math.sin(tick * 0.15) * 1.8;
    ctx.save();
    ctx.fillStyle = p.isSuper ? '#F59E0B' : '#334155';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-4, -2);
    ctx.lineTo(p.gliding ? -26 : -20, -12 + flap);
    ctx.lineTo(p.gliding ? -22 : -17, -2 + flap * 0.6);
    ctx.lineTo(p.gliding ? -16 : -13, 6 + flap * 0.4);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  if (p.character === 'blaze') {
    const sway = Math.sin(tick * 0.18) * 3;
    ctx.save();
    ctx.strokeStyle = primary;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, 5);
    ctx.quadraticCurveTo(-18, 8 + sway, -22, -1 + sway);
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(-22, -1 + sway, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (p.character === 'trip') {
    ctx.save();
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, 5);
    ctx.lineTo(-23, 10);
    ctx.lineTo(-7, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.isSuper ? '#FEF08A' : '#10B981';
    ctx.beginPath();
    ctx.moveTo(-15, 7);
    ctx.lineTo(-18, 1);
    ctx.lineTo(-11, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // === 2. LEGS & CHARACTER-SPECIFIC SHOES ===
  if ((speed > 6.4 && p.grounded) || p.peeloutCharge > 0 || p.peeloutActive) {
    ctx.strokeStyle = p.peeloutCharge > 0 || p.isSuper ? '#FEF08A' : shoeColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(-4, 13, 11, 5, Math.sin(tick * 0.9) * 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(5, 13, 11, 5, -Math.sin(tick * 0.9) * 0.3, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    const stride = p.grounded ? Math.sin(p.animTime * 0.45) * Math.min(1, speed / 3) * 8 : 4;
    const legColor =
      p.character === 'rouge' || p.character === 'blaze'
        ? '#1E293B'
        : p.character === 'metal'
          ? '#64748B'
          : primary;

    for (let leg = 0; leg < 2; leg++) {
      const sx = leg === 0 ? -stride : stride;
      const hipX = leg === 0 ? -2 : 2;
      ctx.strokeStyle = legColor;
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(hipX, 6);
      ctx.lineTo(sx, 14);
      ctx.stroke();

      // Sock cuff
      ctx.fillStyle =
        p.character === 'knuckles'
          ? '#16A34A'
          : p.character === 'silver'
            ? '#22D3EE'
            : p.character === 'blaze'
              ? '#FFFFFF'
              : p.character === 'shadow'
                ? '#FACC15'
                : '#FFFFFF';
      ctx.fillRect(sx - 3.5, 11, 7, 3);

      // Boot / Sneaker
      ctx.fillStyle = shoeColor;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1;
      ctx.fillRect(sx - 4, 13.5, 11, 5.5);
      ctx.strokeRect(sx - 4, 13.5, 11, 5.5);

      // Shoe stripe / detail
      if (p.character === 'sonic' || p.character === 'tails') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 2, 15.5, 8, 2);
        if (p.character === 'sonic') {
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(sx - 3, 15, 2.5, 2.5);
        }
      } else if (p.character === 'knuckles') {
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(sx - 2, 14.5, 6, 2);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(sx + 3, 15.5, 3, 2);
      } else if (p.character === 'shadow') {
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(sx - 4, 13.5, 5, 5.5);
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(sx + 2, 16, 5, 3);
      } else if (p.character === 'silver') {
        ctx.fillStyle = '#22D3EE';
        ctx.fillRect(sx - 1, 15.5, 7, 2);
      } else if (p.character === 'blaze') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(sx - 2, 15.5, 8, 1.8);
      } else if (p.character === 'rouge') {
        ctx.fillStyle = '#EC4899';
        ctx.fillRect(sx + 1, 14, 4, 3);
      }
    }

    if (p.character === 'shadow' && speed > 1.2) {
      ctx.fillStyle = Math.floor(tick / 2) % 2 === 0 ? '#F97316' : '#FEF08A';
      ctx.beginPath();
      ctx.moveTo(-stride - 4, 16);
      ctx.lineTo(-stride - 12, 18);
      ctx.lineTo(-stride - 4, 19);
      ctx.fill();
    }
  }

  // === 3. TORSO & SIGNATURE OUTFITS / CHEST EMBLEMS ===
  if (p.character === 'amy') {
    ctx.fillStyle = p.isSuper ? '#F59E0B' : '#EF4444';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(6, -3);
    ctx.lineTo(11, 11);
    ctx.lineTo(-11, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(-10, 8.5, 20, 2.8);
  } else if (p.character === 'blaze') {
    // Purple royal tailcoat with gold trim
    ctx.fillStyle = p.isSuper ? '#F59E0B' : '#7E22CE';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6, -3);
    ctx.lineTo(6, -3);
    ctx.lineTo(9, 10);
    ctx.lineTo(-10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(-5, -3, 10, 2.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(2, -1, 4, 8);
  } else if (p.character === 'rouge') {
    // Black stealth jumpsuit with pink heart chest plate
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 2, 7.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.moveTo(1, -2);
    ctx.lineTo(7, -2);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.fill();
  } else if (p.character === 'metal') {
    ctx.fillStyle = primary;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 2, 8.2, 9.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Circular chest turbine
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(3, 1, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(3.5, 1, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.ellipse(0, 2, 8, 9.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (p.character === 'knuckles') {
      // White crescent moon on chest
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(3, 1, 4.2, 0.25, Math.PI - 0.25);
      ctx.stroke();
    } else if (p.character === 'shadow' || p.character === 'silver' || p.character === 'tails') {
      // Fluffy white chest fur tuft
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.moveTo(0, -4);
      ctx.lineTo(7, -1);
      ctx.lineTo(4, 5);
      ctx.lineTo(0, 3);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = muzzle;
      ctx.beginPath();
      ctx.ellipse(3, 2, 4.5, 6.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === 4. HEAD, EARS, QUILLS, DREADS, PONYTAILS & CRESTS ===
  const quillUp = p.isSuper ? -5 : 0;

  // Back ear (behind head)
  if (p.character !== 'metal') {
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    if (p.character === 'tails' || p.character === 'blaze' || p.character === 'rouge') {
      ctx.beginPath();
      ctx.moveTo(3, -18);
      ctx.lineTo(8, p.character === 'rouge' ? -29 : -27);
      ctx.lineTo(9, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (p.character === 'sonic' || p.character === 'shadow' || p.character === 'silver' || p.character === 'amy') {
      ctx.beginPath();
      ctx.moveTo(2, -18);
      ctx.lineTo(6, -24);
      ctx.lineTo(8, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Back Quills / Hair / Crest BEFORE Head Circle
  if (p.character === 'sonic') {
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    for (let q = 0; q < 3; q++) {
      ctx.beginPath();
      ctx.moveTo(-2, -17 + q * 4.8);
      ctx.quadraticCurveTo(-11, -18 + q * 5.2 + quillUp, -19 + q * 2, -12 + q * 5.5 + quillUp);
      ctx.lineTo(-4, -9 + q * 4.8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (p.character === 'shadow') {
    for (let q = 0; q < 3; q++) {
      ctx.fillStyle = primary;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-2, -17 + q * 4.5);
      ctx.lineTo(-19 + q * 2, -21 + q * 5.5 + quillUp);
      ctx.lineTo(-4, -10 + q * 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.moveTo(-5, -16 + q * 4.5);
      ctx.lineTo(-16 + q * 2, -19 + q * 5.5 + quillUp);
      ctx.lineTo(-14 + q * 2, -16 + q * 5.5 + quillUp);
      ctx.closePath();
      ctx.fill();
    }
  } else if (p.character === 'silver') {
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    // Back quills
    for (let q = 0; q < 2; q++) {
      ctx.beginPath();
      ctx.moveTo(-3, -15 + q * 6);
      ctx.lineTo(-17, -14 + q * 7 + quillUp);
      ctx.lineTo(-4, -8 + q * 6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (p.character === 'blaze') {
    // High swept ponytail + red tie
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(-6, -15);
    ctx.quadraticCurveTo(-17, -18, -21, -5);
    ctx.quadraticCurveTo(-13, -6, -7, -11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EC4899';
    ctx.beginPath();
    ctx.arc(-20, -6, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-8, -16, 3, 5);
  } else if (p.character === 'metal') {
    // 3 Sharp metallic swept head fins
    for (let q = 0; q < 3; q++) {
      ctx.fillStyle = primary;
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-2, -17 + q * 4.5);
      ctx.lineTo(-19 + q * 2, -19 + q * 5.2 + quillUp);
      ctx.lineTo(-4, -10 + q * 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (p.character === 'trip') {
    ctx.fillStyle = p.isSuper ? '#FEF08A' : '#F59E0B';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    for (let s = 0; s < 3; s++) {
      ctx.beginPath();
      ctx.moveTo(-4 - s * 2, -18 + s * 4);
      ctx.lineTo(-16 - s * 2, -21 + s * 5 + quillUp);
      ctx.lineTo(-4 - s * 2, -12 + s * 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Head Base Sphere
  ctx.fillStyle = primary;
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(1, -10, 10.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front Quills / Dreads / Hair / Crest OVER Head
  if (p.character === 'knuckles') {
    // Heavy hanging crimson dreadlocks
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    for (let d = 0; d < 3; d++) {
      ctx.beginPath();
      ctx.ellipse(-6 + d * 3, -4 + d * 2, 3.8, 8.5, 0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (p.character === 'amy') {
    // Bobbed pink quills + iconic red headband
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    for (let q = 0; q < 2; q++) {
      ctx.beginPath();
      ctx.ellipse(-7, -10 + q * 5, 6, 3.8, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-8, -18.5, 18, 3.6);
  } else if (p.character === 'tails') {
    // Front fox ear + 3 forehead hair tufts
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, -17);
    ctx.lineTo(-10, -28);
    ctx.lineTo(1, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(-5, -18);
    ctx.lineTo(-8, -25);
    ctx.lineTo(-1, -20);
    ctx.closePath();
    ctx.fill();
    // 3 forehead bangs
    ctx.fillStyle = primary;
    ctx.beginPath();
    ctx.moveTo(4, -19);
    ctx.lineTo(11, -23);
    ctx.lineTo(7, -16);
    ctx.lineTo(12, -17);
    ctx.lineTo(7, -13);
    ctx.closePath();
    ctx.fill();
  } else if (p.character === 'silver') {
    // Signature 5-quill fanned maple crest over forehead!
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    for (let f = -1; f <= 2; f++) {
      ctx.beginPath();
      ctx.moveTo(2, -17);
      ctx.lineTo(4 + f * 4.5, -28 + Math.abs(f) * 2 + quillUp);
      ctx.lineTo(6, -15);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (p.character === 'rouge') {
    // Front bat ear + swooped white bangs
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, -17);
    ctx.lineTo(-10, -30);
    ctx.lineTo(1, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.moveTo(-3, -19);
    ctx.quadraticCurveTo(6, -22, 11, -14);
    ctx.lineTo(1, -14);
    ctx.closePath();
    ctx.fill();
  } else if (p.character === 'blaze') {
    // Front cat ear with dark purple inner + crimson bindi gem
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-5, -17);
    ctx.lineTo(-9, -28);
    ctx.lineTo(1, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(8, -16, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.character === 'sonic' || p.character === 'shadow') {
    // Front ear with peach inner triangle
    ctx.fillStyle = primary;
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -17);
    ctx.lineTo(-7, -25);
    ctx.lineTo(1, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.character === 'metal') {
    // Tall angular metallic ears
    ctx.fillStyle = primary;
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-4, -17);
    ctx.lineTo(-8, -27);
    ctx.lineTo(1, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (p.character === 'trip') {
    ctx.fillStyle = '#10B981';
    ctx.fillRect(-1, -18, 11, 3);
  }

  // === 5. FACE, MUZZLE, EYES & NOSE ===
  if (p.character === 'metal') {
    // Silver metallic muzzle plate
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.ellipse(7.5, -6.5, 5.5, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Black visor screen + glowing crimson LED eyes
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(3, -15.5, 8.5, 7);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(5.5, -13.5, 4.5, 2.5);
    ctx.fillStyle = '#FCA5A5';
    ctx.fillRect(7.5, -13.5, 1.5, 1.5);
    // Pointed metal nose
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.moveTo(11, -8.5);
    ctx.lineTo(14.5, -7);
    ctx.lineTo(11, -5.5);
    ctx.closePath();
    ctx.fill();
  } else {
    // Muzzle
    ctx.fillStyle = muzzle;
    ctx.beginPath();
    ctx.ellipse(7, -7, 6.2, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (p.character === 'rouge') {
      // Teal eyeshadow
      ctx.fillStyle = '#14B8A6';
      ctx.beginPath();
      ctx.ellipse(6.5, -14.5, 3.6, 2.2, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Eye Sclera
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(6.5, -12, 3.6, 4.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Iris / Pupil matching actual character eye colors!
    const irisColor = p.isSuper
      ? '#EF4444'
      : p.character === 'sonic' || p.character === 'amy'
        ? '#10B981'
        : p.character === 'tails'
          ? '#38BDF8'
          : p.character === 'knuckles'
            ? '#9333EA'
            : p.character === 'shadow'
              ? '#EF4444'
              : p.character === 'silver' || p.character === 'blaze' || p.character === 'trip'
                ? '#F59E0B'
                : '#14B8A6';

    ctx.fillStyle = irisColor;
    ctx.beginPath();
    ctx.ellipse(7.8, -12, 1.8, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(8.2, -12, 0.9, 1.4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Nose
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(12.2, -8, 1.9, 0, Math.PI * 2);
    ctx.fill();
  }

  // === 6. WRIST RINGS / CUFFS & GLOVED HANDS ===
  if (p.character === 'shadow' || p.character === 'amy') {
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(2, -1, 4, 5.5);
  } else if (p.character === 'silver') {
    ctx.fillStyle = '#22D3EE';
    ctx.fillRect(2, -1, 4, 5.5);
  } else if (p.character === 'rouge') {
    ctx.fillStyle = '#EC4899';
    ctx.fillRect(2, -1, 4, 5.5);
  }

  ctx.fillStyle =
    p.character === 'trip'
      ? '#10B981'
      : p.character === 'metal'
        ? '#94A3B8'
        : '#FFFFFF';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  const handX = p.gliding ? 11 : 6.5;
  const handY = p.gliding ? -2 : 2;
  ctx.beginPath();
  ctx.arc(handX, handY, p.character === 'knuckles' ? 5.5 : 4.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  if (p.character === 'knuckles') {
    // Spikes on boxing mitten
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.moveTo(handX + 4, handY - 3);
    ctx.lineTo(handX + 8.5, handY - 2);
    ctx.lineTo(handX + 4, handY);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(handX + 4, handY + 1);
    ctx.lineTo(handX + 8.5, handY + 2);
    ctx.lineTo(handX + 4, handY + 4);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

function drawBoss(ctx: CanvasRenderingContext2D, boss: BossState, tick: number) {
  if (boss.variant === 'wrecking-ball' && !boss.defeated) {
    const ballX = boss.x + Math.sin(boss.swingAngle) * 115;
    const ballY = boss.y + Math.cos(boss.swingAngle) * 115;
    ctx.save();
    for (let i = 1; i <= 5; i++) {
      const lx = boss.x + (ballX - boss.x) * (i / 6);
      const ly = boss.y + (ballY - boss.y) * (i / 6);
      ctx.fillStyle = '#94A3B8';
      ctx.beginPath();
      ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#EF4444';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(ballX - 6, ballY - 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  for (const proj of boss.projectiles) {
    ctx.save();
    ctx.fillStyle = proj.color;
    ctx.beginPath();
    ctx.arc(proj.x, proj.y, proj.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(proj.x - 2, proj.y - 2, proj.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const flash = boss.invulnTimer > 0 && Math.floor(boss.invulnTimer / 3) % 2 === 0;
  ctx.save();
  ctx.translate(boss.x, boss.y);
  if (boss.vx > 0) ctx.scale(-1, 1);

  if (boss.variant === 'drill-hopper') {
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.moveTo(-14, 18);
    ctx.lineTo(0, 42);
    ctx.lineTo(14, 18);
    ctx.closePath();
    ctx.fill();
  } else if (boss.variant === 'frost-crusher') {
    ctx.fillStyle = '#67E8F9';
    ctx.beginPath();
    ctx.moveTo(-24, 14);
    ctx.lineTo(-10, 32);
    ctx.lineTo(0, 22);
    ctx.lineTo(10, 32);
    ctx.lineTo(24, 14);
    ctx.closePath();
    ctx.fill();
  } else if (boss.variant === 'vine-spinner') {
    ctx.strokeStyle = '#4ADE80';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 4, 34, tick * 0.1, tick * 0.1 + Math.PI * 1.3);
    ctx.stroke();
  } else if (boss.variant === 'magma-core') {
    ctx.fillStyle = '#EA580C';
    ctx.fillRect(-20, 18, 12, 14);
    ctx.fillRect(8, 18, 12, 14);
    ctx.fillStyle = '#FDE047';
    ctx.fillRect(-16, 28, 4, 6);
    ctx.fillRect(12, 28, 4, 6);
  } else if (boss.variant === 'orbital-titan') {
    ctx.fillStyle = '#60A5FA';
    ctx.fillRect(-36, -6, 12, 18);
    ctx.fillRect(24, -6, 12, 18);
  }

  ctx.fillStyle = Math.floor(tick / 3) % 2 === 0 ? '#F97316' : '#FDE047';
  ctx.beginPath();
  ctx.moveTo(26, 2);
  ctx.lineTo(42 + (tick % 6), 8);
  ctx.lineTo(26, 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(186, 230, 253, 0.75)';
  ctx.beginPath();
  ctx.arc(0, -14, 18, Math.PI, 0);
  ctx.fill();

  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.arc(0, -14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(-6, -18, 10, 4);

  ctx.fillStyle = flash ? '#FFFFFF' : '#334155';
  ctx.beginPath();
  ctx.ellipse(0, 4, 28, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flash ? '#FEF08A' : '#FACC15';
  ctx.fillRect(-26, -2, 52, 7);
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(-18, -2, 8, 7);
  ctx.fillRect(10, -2, 8, 7);

  ctx.restore();
}

function drawChaosEmerald(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  tick: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.beginPath();
  ctx.arc(0, 0, 22 + Math.sin(tick * 0.25) * 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-10, -12);
  ctx.lineTo(10, -12);
  ctx.lineTo(16, -2);
  ctx.lineTo(0, 16);
  ctx.lineTo(-16, -2);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(-5, -9);
  ctx.lineTo(5, -9);
  ctx.lineTo(0, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawParticle(ctx: CanvasRenderingContext2D, p: Particle) {
  const alpha = Math.max(0, p.life / p.maxLife);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = p.color;
  if (p.kind === 'flicky') {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(p.x + 3, p.y - 1, 3, 2);
  } else {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function renderEditorFrame(
  ctx: CanvasRenderingContext2D,
  level: ZoneLevel,
  character: CharacterId,
  camX: number,
  camY: number,
  tick: number,
  options: {
    showGrid: boolean;
    gridSize: number;
    activeTool: EditorToolId;
    hoverX: number | null;
    hoverY: number | null;
  }
) {
  ctx.save();
  drawBackdrop(ctx, level, camX, tick);

  ctx.save();
  ctx.translate(-Math.round(camX), -Math.round(camY));

  if (options.showGrid) {
    const g = options.gridSize;
    const startX = Math.floor(camX / g) * g;
    const endX = camX + VIEW_W + g;
    const startY = Math.floor(camY / g) * g;
    const endY = camY + VIEW_H + g;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = startX; x <= endX; x += g) {
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
    }
    for (let y = startY; y <= endY; y += g) {
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
    }
    ctx.stroke();
  }

  drawDecorations(ctx, level, camX, tick);

  for (const loop of level.loops) {
    if (loop.cx + loop.radius + 120 < camX || loop.cx - loop.radius - 120 > camX + VIEW_W) continue;
    drawLoop(ctx, level, loop);
  }

  for (const span of level.spans) {
    if (span.x2 < camX - 40 || span.x1 > camX + VIEW_W + 40) continue;
    drawTerrainSpan(ctx, level, span);
  }

  for (const pad of level.dashPads) {
    if (pad.x < camX - 80 || pad.x > camX + VIEW_W + 80) continue;
    drawDashPad(ctx, pad.x, pad.y, pad.dir, tick);
  }

  for (const spike of level.spikes) {
    if (spike.x + spike.count * 20 < camX || spike.x > camX + VIEW_W) continue;
    drawSpikes(ctx, spike.x, spike.y, spike.count);
  }

  for (const spring of level.springs) {
    if (spring.x < camX - 60 || spring.x > camX + VIEW_W + 60) continue;
    drawSpring(ctx, spring);
  }

  for (const cp of level.checkpoints) {
    if (cp.x < camX - 60 || cp.x > camX + VIEW_W + 60) continue;
    drawCheckpoint(ctx, cp, tick);
  }

  drawGoalSignpost(ctx, level.goalX, level.goalY, character, 0, tick);

  for (const mon of level.monitors) {
    if (mon.x < camX - 50 || mon.x > camX + VIEW_W + 50) continue;
    drawMonitor(ctx, mon, tick);
  }

  for (const ring of level.rings) {
    if (ring.x < camX - 30 || ring.x > camX + VIEW_W + 30) continue;
    drawRing(ctx, ring.x, ring.y, tick, 1);
  }

  for (const badnik of level.badniks) {
    if (badnik.x < camX - 80 || badnik.x > camX + VIEW_W + 80) continue;
    drawBadnik(ctx, badnik, tick);
  }

  // Spawn Beacon
  ctx.save();
  ctx.translate(level.spawnX, level.spawnY);
  ctx.fillStyle = 'rgba(34, 197, 94, 0.25)';
  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4ADE80';
  ctx.font = '800 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('START', 0, -24);
  ctx.restore();

  // Stage right boundary wall marker
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.55)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(level.width - 16, 0);
  ctx.lineTo(level.width - 16, VIEW_H + 180);
  ctx.stroke();
  ctx.restore();

  // Placement ghost at cursor
  if (options.hoverX !== null && options.hoverY !== null) {
    const hx = options.hoverX;
    const hy = options.hoverY;
    ctx.save();
    ctx.globalAlpha = 0.65;
    if (options.activeTool === 'erase') {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hx, hy, 22, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hx - 10, hy - 10);
      ctx.lineTo(hx + 10, hy + 10);
      ctx.moveTo(hx + 10, hy - 10);
      ctx.lineTo(hx - 10, hy + 10);
      ctx.stroke();
    } else if (options.activeTool === 'loop') {
      drawLoop(ctx, level, { cx: hx, cy: hy, radius: 135 });
    } else if (options.activeTool === 'spring-yellow') {
      drawSpring(ctx, { x: hx, y: hy, color: 'yellow', dir: 'up', compressTimer: 0 });
    } else if (options.activeTool === 'spring-red') {
      drawSpring(ctx, { x: hx, y: hy, color: 'red', dir: 'up', compressTimer: 0 });
    } else if (options.activeTool === 'spring-right') {
      drawSpring(ctx, { x: hx, y: hy, color: 'yellow', dir: 'up-right', compressTimer: 0 });
    } else if (options.activeTool === 'ring') {
      drawRing(ctx, hx, hy, tick, 0.75);
    } else if (options.activeTool === 'ring-line') {
      for (let i = 0; i < 5; i++) {
        drawRing(ctx, hx + i * 38, hy, tick, 0.75);
      }
    } else if (
      options.activeTool === 'motobug' ||
      options.activeTool === 'buzzbomber' ||
      options.activeTool === 'chopper'
    ) {
      drawBadnik(
        ctx,
        {
          id: 0,
          type: options.activeTool,
          x: hx,
          y: hy,
          startX: hx,
          startY: hy,
          minX: hx - 100,
          maxX: hx + 100,
          vx: 1,
          vy: 0,
          dir: 1,
          phase: 0,
          alive: true,
        },
        tick
      );
    } else if (options.activeTool === 'dash-pad') {
      drawDashPad(ctx, hx, hy, 1, tick);
    } else if (options.activeTool === 'platform') {
      drawTerrainSpan(ctx, level, {
        x1: hx - 80,
        y1: hy,
        x2: hx + 80,
        y2: hy,
        curve: 'linear',
        oneWay: true,
        style: 'bridge',
      });
    } else if (options.activeTool === 'spikes') {
      drawSpikes(ctx, hx - 30, hy, 3);
    } else if (options.activeTool === 'monitor-fire') {
      drawMonitor(ctx, { id: 0, x: hx, y: hy, type: 'fire-shield', broken: false }, tick);
    } else if (options.activeTool === 'monitor-bubble') {
      drawMonitor(ctx, { id: 0, x: hx, y: hy, type: 'bubble-shield', broken: false }, tick);
    } else if (options.activeTool === 'monitor-lightning') {
      drawMonitor(ctx, { id: 0, x: hx, y: hy, type: 'lightning-shield', broken: false }, tick);
    } else if (options.activeTool === 'monitor-rings') {
      drawMonitor(ctx, { id: 0, x: hx, y: hy, type: 'rings', broken: false }, tick);
    } else if (options.activeTool === 'checkpoint') {
      drawCheckpoint(ctx, { id: 0, x: hx, y: hy, activated: false, spinTimer: 0 }, tick);
    } else if (options.activeTool === 'goal') {
      drawGoalSignpost(ctx, hx, hy, character, 0, tick);
    } else if (options.activeTool === 'spawn') {
      ctx.strokeStyle = '#4ADE80';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(hx, hy, 16, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  ctx.restore();
  ctx.restore();
}
