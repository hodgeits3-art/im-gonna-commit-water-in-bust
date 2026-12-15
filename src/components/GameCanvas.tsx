import { useEffect, useRef } from 'react';
import { soundEngine } from '../game/audio';
import { GameEngine, InputState } from '../game/engine';
import { VIEW_H, VIEW_W } from '../game/renderer';
import {
  ActNumber,
  CharacterId,
  GameMode,
  GhostFrame,
  HudSnapshot,
  ZoneClearStats,
  ZoneId,
  ZoneLevel,
} from '../game/types';
import { TouchInputRef } from './TouchControls';

interface GameCanvasProps {
  zoneId: ZoneId;
  act: ActNumber;
  character: CharacterId;
  trioPartners?: CharacterId[];
  mode: GameMode;
  unlockedEmeraldsCount: number;
  pbTimeMs: number | null;
  pbGhost?: GhostFrame[];
  customLevel?: ZoneLevel;
  superTriggerKey: number;
  runKey: number;
  paused: boolean;
  touchRef: React.MutableRefObject<TouchInputRef>;
  onHudUpdate: (hud: HudSnapshot) => void;
  onTogglePause: () => void;
  onOpenCharSelect: () => void;
  onTagSwap?: (slotIndex?: number) => void;
  onRestart: () => void;
  onZoneClear: (stats: Omit<ZoneClearStats, 'isNewBestTime' | 'isNewHighScore'>) => void;
  onGameOver: () => void;
}

export function GameCanvas({
  zoneId,
  act,
  character,
  trioPartners,
  mode,
  unlockedEmeraldsCount,
  pbTimeMs,
  pbGhost,
  customLevel,
  superTriggerKey,
  runKey,
  paused,
  touchRef,
  onHudUpdate,
  onTogglePause,
  onOpenCharSelect,
  onTagSwap,
  onRestart,
  onZoneClear,
  onGameOver,
}: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const trioPartnersRef = useRef(trioPartners ?? []);
  trioPartnersRef.current = trioPartners ?? [];

  const callbacksRef = useRef({
    onHudUpdate,
    onTogglePause,
    onOpenCharSelect,
    onTagSwap,
    onRestart,
    onZoneClear,
    onGameOver,
  });
  callbacksRef.current = {
    onHudUpdate,
    onTogglePause,
    onOpenCharSelect,
    onTagSwap,
    onRestart,
    onZoneClear,
    onGameOver,
  };

  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setSquad(character, trioPartners ?? [], modeRef.current === 'trio');
      callbacksRef.current.onHudUpdate(engineRef.current.getHudSnapshot());
    }
  }, [character, trioPartners]);

  useEffect(() => {
    if (superTriggerKey > 0 && engineRef.current) {
      if (engineRef.current.tryTransformSuper()) {
        callbacksRef.current.onHudUpdate(engineRef.current.getHudSnapshot());
      }
    }
  }, [superTriggerKey]);

  useEffect(() => {
    const engine = new GameEngine(
      zoneId,
      act,
      character,
      (stats) => callbacksRef.current.onZoneClear(stats),
      () => callbacksRef.current.onGameOver(),
      {
        mode,
        unlockedEmeraldsCount,
        pbTimeMs,
        pbGhost,
        customLevel,
        trioPartners: trioPartnersRef.current,
      }
    );
    engineRef.current = engine;
    callbacksRef.current.onHudUpdate(engine.getHudSnapshot());

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }

    const keys = new Set<string>();
    let prevJump = false;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) ||
        (e.code === 'Tab' && modeRef.current === 'trio')
      ) {
        e.preventDefault();
      }
      soundEngine.unlock();

      if (e.code === 'KeyQ' && !e.repeat) {
        callbacksRef.current.onOpenCharSelect();
        return;
      }
      if (modeRef.current === 'trio' && !e.repeat && !pausedRef.current) {
        if (e.code === 'Tab' || e.code === 'KeyC') {
          callbacksRef.current.onTagSwap?.();
          return;
        }
        if (e.code === 'Digit1') {
          callbacksRef.current.onTagSwap?.(0);
          return;
        }
        if (e.code === 'Digit2') {
          callbacksRef.current.onTagSwap?.(1);
          return;
        }
        if (e.code === 'Digit3') {
          callbacksRef.current.onTagSwap?.(2);
          return;
        }
      }
      if ((e.code === 'KeyE' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat) {
        if (!pausedRef.current && engineRef.current?.tryTransformSuper()) {
          callbacksRef.current.onHudUpdate(engineRef.current.getHudSnapshot());
        }
        return;
      }
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
        callbacksRef.current.onTogglePause();
        return;
      }
      if (e.code === 'KeyR' && !e.repeat) {
        callbacksRef.current.onRestart();
        return;
      }

      keys.add(e.code);
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const handleBlur = () => {
      keys.clear();
    };

    window.addEventListener('keydown', handleKeyDown, { passive: false });
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);

    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;
    const STEP_MS = 1000 / 60;
    let hudFrameCounter = 0;

    const loop = (now: number) => {
      const delta = Math.min(64, now - lastTime);
      lastTime = now;

      if (!pausedRef.current) {
        accumulator += delta;
        while (accumulator >= STEP_MS) {
          const touch = touchRef.current;
          const jumpNow =
            keys.has('Space') ||
            keys.has('KeyZ') ||
            keys.has('KeyJ') ||
            keys.has('KeyK') ||
            touch.jump;

          const input: InputState = {
            left: keys.has('ArrowLeft') || keys.has('KeyA') || touch.left,
            right: keys.has('ArrowRight') || keys.has('KeyD') || touch.right,
            up: keys.has('ArrowUp') || keys.has('KeyW') || touch.up,
            down: keys.has('ArrowDown') || keys.has('KeyS') || touch.down,
            jump: jumpNow,
            jumpJustPressed: jumpNow && !prevJump,
            jumpJustReleased: !jumpNow && prevJump,
          };
          prevJump = jumpNow;

          engine.step(input);
          accumulator -= STEP_MS;
          hudFrameCounter++;
        }

        if (hudFrameCounter >= 4) {
          hudFrameCounter = 0;
          callbacksRef.current.onHudUpdate(engine.getHudSnapshot());
        }
      }

      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        engine.render(ctx);
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, [zoneId, act, mode, runKey, touchRef, customLevel]);

  return (
    <canvas
      ref={canvasRef}
      width={VIEW_W}
      height={VIEW_H}
      className="w-full h-full block bg-slate-950 select-none"
    />
  );
}
