import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eraser,
  Flag,
  Grid,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  buildBaseTerrainSpans,
  createBlankCustomStage,
  createStarterCustomStage,
  customStageToZoneLevel,
  findGroundYAt,
} from '../game/customLevels';
import { ZONE_THEMES } from '../game/levels';
import { renderEditorFrame, VIEW_H, VIEW_W } from '../game/renderer';
import { ALL_ZONES } from '../game/storage';
import { CharacterId, CustomStageData, EditorToolId, ZoneId } from '../game/types';

interface LevelEditorProps {
  stages: CustomStageData[];
  activeStageId: string;
  selectedChar: CharacterId;
  onSelectStage: (id: string) => void;
  onUpdateStage: (stage: CustomStageData) => void;
  onCreateStage: (stage: CustomStageData) => void;
  onDeleteStage: (id: string) => void;
  onTestStage: (stage: CustomStageData) => void;
  onBackToMenu: () => void;
}

interface ToolDef {
  id: EditorToolId;
  label: string;
  hint: string;
  group: 'speed' | 'items' | 'enemies' | 'stage';
}

const TOOLS: ToolDef[] = [
  { id: 'loop', label: 'Loop', hint: 'Full 360° speed loop', group: 'speed' },
  { id: 'spring-yellow', label: 'Yellow Spring', hint: 'Standard upward bounce', group: 'speed' },
  { id: 'spring-red', label: 'Red Spring', hint: 'High-power launch spring', group: 'speed' },
  { id: 'spring-right', label: 'Diagonal Spring', hint: 'Launches up-right', group: 'speed' },
  { id: 'dash-pad', label: 'Dash Pad', hint: 'Ground speed booster', group: 'speed' },
  { id: 'platform', label: 'Bridge Platform', hint: 'One-way floating bridge', group: 'speed' },
  { id: 'ring', label: 'Ring', hint: 'Single collectible ring', group: 'items' },
  { id: 'ring-line', label: '5× Ring Row', hint: 'Places 5 rings in a row', group: 'items' },
  { id: 'monitor-fire', label: 'Fire Shield', hint: 'Flame air-dash monitor', group: 'items' },
  { id: 'monitor-bubble', label: 'Bubble Shield', hint: 'Bounce slam monitor', group: 'items' },
  { id: 'monitor-lightning', label: 'Lightning Shield', hint: 'Ring magnet monitor', group: 'items' },
  { id: 'monitor-rings', label: '10 Rings Box', hint: 'Grants +10 rings', group: 'items' },
  { id: 'motobug', label: 'Moto Bug', hint: 'Ground patrol badnik', group: 'enemies' },
  { id: 'buzzbomber', label: 'Buzz Bomber', hint: 'Flying sky badnik', group: 'enemies' },
  { id: 'chopper', label: 'Chopper', hint: 'Leaping piranha badnik', group: 'enemies' },
  { id: 'spikes', label: 'Spikes', hint: '3-spike ground hazard', group: 'enemies' },
  { id: 'checkpoint', label: 'Checkpoint', hint: 'Mid-stage respawn post', group: 'stage' },
  { id: 'spawn', label: 'Start Point', hint: 'Set hero spawn point', group: 'stage' },
  { id: 'goal', label: 'Goal Sign', hint: 'Set stage finish signpost', group: 'stage' },
  { id: 'erase', label: 'Eraser', hint: 'Click or right-click to remove', group: 'stage' },
];

export function LevelEditor({
  stages,
  activeStageId,
  selectedChar,
  onSelectStage,
  onUpdateStage,
  onCreateStage,
  onDeleteStage,
  onTestStage,
  onBackToMenu,
}: LevelEditorProps) {
  const stage = stages.find((s) => s.id === activeStageId) ?? stages[0];

  const [activeTool, setActiveTool] = useState<EditorToolId>('loop');
  const [toolGroup, setToolGroup] = useState<'all' | 'speed' | 'items' | 'enemies' | 'stage'>('all');
  const [gridSnap, setGridSnap] = useState(true);
  const [camX, setCamX] = useState(0);
  const [undoStack, setUndoStack] = useState<CustomStageData[]>([]);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const hoverWorldRef = useRef<{ x: number | null; y: number | null }>({ x: null, y: null });
  const panDragRef = useRef<{ active: boolean; startClientX: number; startCamX: number }>({
    active: false,
    startClientX: 0,
    startCamX: 0,
  });

  const maxCamX = Math.max(0, stage.width - VIEW_W);

  // Reset camera & undo stack when switching custom stage slots
  useEffect(() => {
    setCamX(0);
    setUndoStack([]);
  }, [stage.id]);

  const previewLevel = useMemo(() => customStageToZoneLevel(stage), [stage]);

  const baseSpans = useMemo(
    () => buildBaseTerrainSpans(stage.groundPreset, stage.width, stage.themeId),
    [stage.groundPreset, stage.width, stage.themeId]
  );

  const commitChange = useCallback(
    (updater: (prev: CustomStageData) => CustomStageData) => {
      setUndoStack((stack) => [...stack.slice(-24), stage]);
      const next = updater(stage);
      onUpdateStage({ ...next, updatedAt: Date.now() });
    },
    [stage, onUpdateStage]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((stack) => {
      if (stack.length === 0) return stack;
      const prev = stack[stack.length - 1];
      onUpdateStage(prev);
      return stack.slice(0, -1);
    });
  }, [onUpdateStage]);

  // Arrow keys / A & D pan the editor camera when not typing in inputs
  useEffect(() => {
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') {
        keys.add(e.code);
      } else if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ') {
        e.preventDefault();
        handleUndo();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    const stepPan = () => {
      let dir = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) dir -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) dir += 1;
      if (dir !== 0) {
        setCamX((c) => Math.max(0, Math.min(maxCamX, c + dir * 14)));
      }
      raf = requestAnimationFrame(stepPan);
    };
    raf = requestAnimationFrame(stepPan);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [maxCamX, handleUndo]);

  // Continuous editor preview rendering
  useEffect(() => {
    let raf = 0;
    let tick = 0;
    const draw = () => {
      tick++;
      const canvas = canvasRef.current;
      const ctx = canvas?.getContext('2d');
      if (ctx) {
        renderEditorFrame(ctx, previewLevel, selectedChar, camX, 60, tick, {
          showGrid: gridSnap,
          gridSize: 40,
          activeTool,
          hoverX: hoverWorldRef.current.x,
          hoverY: hoverWorldRef.current.y,
        });
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [previewLevel, selectedChar, camX, gridSnap, activeTool]);

  const getGroundSnapY = useCallback(
    (wx: number, wy: number): number | null => {
      // Check one-way placed platforms first, then base terrain
      let best: number | null = null;
      for (const p of stage.platforms) {
        if (wx >= p.x1 && wx <= p.x2 && wy <= p.y1 + 25) {
          if (best === null || Math.abs(p.y1 - wy) < Math.abs(best - wy)) {
            best = p.y1;
          }
        }
      }
      const gy = findGroundYAt(baseSpans, wx);
      if (gy !== null && (best === null || Math.abs(gy - wy) < Math.abs(best - wy))) {
        best = gy;
      }
      if (best !== null && Math.abs(best - wy) <= 95) {
        return best;
      }
      return null;
    },
    [stage.platforms, baseSpans]
  );

  const clientToWorld = useCallback(
    (clientX: number, clientY: number, tool: EditorToolId) => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const sx = ((clientX - rect.left) / rect.width) * VIEW_W;
      const sy = ((clientY - rect.top) / rect.height) * VIEW_H;
      let wx = Math.max(20, Math.min(stage.width - 20, sx + camX));
      let wy = Math.max(30, Math.min(580, sy + 60));

      if (gridSnap && tool !== 'erase') {
        wx = Math.round(wx / 20) * 20;
        wy = Math.round(wy / 20) * 20;
      }

      // Smart ground snapping for ground-aligned objects
      const snapY = getGroundSnapY(wx, wy);
      if (snapY !== null) {
        if (tool === 'loop') {
          wy = Math.round(snapY - 135);
        } else if (tool === 'spring-yellow' || tool === 'spring-red' || tool === 'spring-right') {
          wy = Math.round(snapY - 14);
        } else if (tool === 'dash-pad') {
          wy = Math.round(snapY - 4);
        } else if (tool === 'spikes') {
          wy = Math.round(snapY - 14);
        } else if (
          tool === 'monitor-fire' ||
          tool === 'monitor-bubble' ||
          tool === 'monitor-lightning' ||
          tool === 'monitor-rings'
        ) {
          wy = Math.round(snapY - 18);
        } else if (tool === 'checkpoint' || tool === 'goal') {
          wy = Math.round(snapY);
        } else if (tool === 'motobug') {
          wy = Math.round(snapY);
        } else if (tool === 'spawn') {
          wy = Math.round(snapY - 24);
        }
      }
      return { x: Math.round(wx), y: Math.round(wy) };
    },
    [stage.width, camX, gridSnap, getGroundSnapY]
  );

  const eraseNearestAt = useCallback(
    (wx: number, wy: number) => {
      type Candidate = { kind: string; index: number; dist: number };
      const candidates: Candidate[] = [];

      stage.rings.forEach((r, i) => {
        const d = Math.hypot(r.x - wx, r.y - wy);
        if (d < 26) candidates.push({ kind: 'ring', index: i, dist: d });
      });
      stage.springs.forEach((s, i) => {
        const d = Math.hypot(s.x - wx, s.y - wy);
        if (d < 32) candidates.push({ kind: 'spring', index: i, dist: d });
      });
      stage.badniks.forEach((b, i) => {
        const d = Math.hypot(b.x - wx, b.y - 8 - wy);
        if (d < 34) candidates.push({ kind: 'badnik', index: i, dist: d });
      });
      stage.loops.forEach((l, i) => {
        const dRing = Math.abs(Math.hypot(l.cx - wx, l.cy - wy) - l.radius);
        const dCenter = Math.hypot(l.cx - wx, l.cy - wy);
        if (dRing < 36 || dCenter < 50) {
          candidates.push({ kind: 'loop', index: i, dist: Math.min(dRing, dCenter) });
        }
      });
      stage.platforms.forEach((p, i) => {
        const cx = (p.x1 + p.x2) / 2;
        if (wx >= p.x1 - 12 && wx <= p.x2 + 12 && Math.abs(p.y1 - wy) < 24) {
          candidates.push({ kind: 'platform', index: i, dist: Math.abs(p.y1 - wy) + Math.abs(cx - wx) * 0.05 });
        }
      });
      stage.dashPads.forEach((dp, i) => {
        const d = Math.hypot(dp.x - wx, dp.y - wy);
        if (d < 32) candidates.push({ kind: 'dashPad', index: i, dist: d });
      });
      stage.spikes.forEach((sp, i) => {
        const cx = sp.x + (sp.count * 20) / 2;
        const d = Math.hypot(cx - wx, sp.y - wy);
        if (d < 36) candidates.push({ kind: 'spikes', index: i, dist: d });
      });
      stage.monitors.forEach((m, i) => {
        const d = Math.hypot(m.x - wx, m.y - wy);
        if (d < 30) candidates.push({ kind: 'monitor', index: i, dist: d });
      });
      stage.checkpoints.forEach((cp, i) => {
        const d = Math.hypot(cp.x - wx, cp.y - 24 - wy);
        if (d < 36) candidates.push({ kind: 'checkpoint', index: i, dist: d });
      });

      if (candidates.length === 0) return;
      candidates.sort((a, b) => a.dist - b.dist);
      const hit = candidates[0];

      commitChange((prev) => {
        if (hit.kind === 'ring') return { ...prev, rings: prev.rings.filter((_, idx) => idx !== hit.index) };
        if (hit.kind === 'spring') return { ...prev, springs: prev.springs.filter((_, idx) => idx !== hit.index) };
        if (hit.kind === 'badnik') return { ...prev, badniks: prev.badniks.filter((_, idx) => idx !== hit.index) };
        if (hit.kind === 'loop') return { ...prev, loops: prev.loops.filter((_, idx) => idx !== hit.index) };
        if (hit.kind === 'platform') return { ...prev, platforms: prev.platforms.filter((_, idx) => idx !== hit.index) };
        if (hit.kind === 'dashPad') return { ...prev, dashPads: prev.dashPads.filter((_, idx) => idx !== hit.index) };
        if (hit.kind === 'spikes') return { ...prev, spikes: prev.spikes.filter((_, idx) => idx !== hit.index) };
        if (hit.kind === 'monitor') return { ...prev, monitors: prev.monitors.filter((_, idx) => idx !== hit.index) };
        if (hit.kind === 'checkpoint') return { ...prev, checkpoints: prev.checkpoints.filter((_, idx) => idx !== hit.index) };
        return prev;
      });
    },
    [stage, commitChange]
  );

  const placeAt = useCallback(
    (wx: number, wy: number) => {
      if (activeTool === 'erase') {
        eraseNearestAt(wx, wy);
        return;
      }

      commitChange((prev) => {
        switch (activeTool) {
          case 'loop':
            return { ...prev, loops: [...prev.loops, { cx: wx, cy: wy, radius: 135 }] };
          case 'spring-yellow':
            return { ...prev, springs: [...prev.springs, { x: wx, y: wy, color: 'yellow', dir: 'up' }] };
          case 'spring-red':
            return { ...prev, springs: [...prev.springs, { x: wx, y: wy, color: 'red', dir: 'up' }] };
          case 'spring-right':
            return { ...prev, springs: [...prev.springs, { x: wx, y: wy, color: 'yellow', dir: 'up-right' }] };
          case 'ring':
            return { ...prev, rings: [...prev.rings, { x: wx, y: wy }] };
          case 'ring-line': {
            const added = Array.from({ length: 5 }, (_, i) => ({
              x: Math.min(prev.width - 24, wx + i * 38),
              y: wy,
            }));
            return { ...prev, rings: [...prev.rings, ...added] };
          }
          case 'motobug':
          case 'buzzbomber':
          case 'chopper':
            return { ...prev, badniks: [...prev.badniks, { type: activeTool, x: wx, y: wy }] };
          case 'dash-pad':
            return { ...prev, dashPads: [...prev.dashPads, { x: wx, y: wy, dir: 1 }] };
          case 'platform':
            return {
              ...prev,
              platforms: [
                ...prev.platforms,
                {
                  x1: Math.max(0, wx - 80),
                  y1: wy,
                  x2: Math.min(prev.width, wx + 80),
                  y2: wy,
                  curve: 'linear',
                  oneWay: true,
                  style: 'bridge',
                },
              ],
            };
          case 'spikes':
            return { ...prev, spikes: [...prev.spikes, { x: Math.max(0, wx - 30), y: wy, count: 3 }] };
          case 'monitor-fire':
            return { ...prev, monitors: [...prev.monitors, { x: wx, y: wy, type: 'fire-shield' }] };
          case 'monitor-bubble':
            return { ...prev, monitors: [...prev.monitors, { x: wx, y: wy, type: 'bubble-shield' }] };
          case 'monitor-lightning':
            return { ...prev, monitors: [...prev.monitors, { x: wx, y: wy, type: 'lightning-shield' }] };
          case 'monitor-rings':
            return { ...prev, monitors: [...prev.monitors, { x: wx, y: wy, type: 'rings' }] };
          case 'checkpoint':
            return { ...prev, checkpoints: [...prev.checkpoints, { x: wx, y: wy }] };
          case 'spawn':
            return { ...prev, spawnX: wx, spawnY: wy };
          case 'goal':
            return { ...prev, goalX: wx, goalY: wy };
          default:
            return prev;
        }
      });
    },
    [activeTool, commitChange, eraseNearestAt]
  );

  const visibleTools =
    toolGroup === 'all' ? TOOLS : TOOLS.filter((t) => t.group === toolGroup);
  const currentToolMeta = TOOLS.find((t) => t.id === activeTool) ?? TOOLS[0];

  const handleNewStage = (starter: boolean) => {
    const created = starter
      ? createStarterCustomStage(`Custom Zone ${stages.length + 1}`)
      : createBlankCustomStage(`Custom Zone ${stages.length + 1}`);
    onCreateStage(created);
  };

  return (
    <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-5 space-y-4">
      {/* Top Editor Controls Bar */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBackToMenu}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-700 hover:bg-slate-800 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Menu
          </button>

          <select
            aria-label="Custom Stage Slot"
            value={stage.id}
            onChange={(e) => onSelectStage(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white max-w-[180px]"
          >
            {stages.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            aria-label="Stage Name"
            value={stage.name}
            maxLength={32}
            onChange={(e) => onUpdateStage({ ...stage, name: e.target.value, updatedAt: Date.now() })}
            placeholder="Zone Name"
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white w-40 focus:outline-none focus:border-blue-500"
          />

          <select
            aria-label="Zone Theme"
            value={stage.themeId}
            onChange={(e) =>
              commitChange((prev) => ({ ...prev, themeId: e.target.value as ZoneId }))
            }
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-medium text-slate-200"
          >
            {ALL_ZONES.map((zId) => (
              <option key={zId} value={zId}>
                {ZONE_THEMES[zId].name}
              </option>
            ))}
          </select>

          <select
            aria-label="Terrain Layout"
            value={stage.groundPreset}
            onChange={(e) =>
              commitChange((prev) => ({
                ...prev,
                groundPreset: e.target.value as CustomStageData['groundPreset'],
              }))
            }
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-medium text-slate-200"
          >
            <option value="hills">Rolling Hills</option>
            <option value="flat">Flat Speedway</option>
            <option value="canyon">Canyon Gaps</option>
          </select>

          <select
            aria-label="Stage Length"
            value={stage.width}
            onChange={(e) => {
              const nextW = Number(e.target.value);
              commitChange((prev) => ({
                ...prev,
                width: nextW,
                goalX: Math.min(prev.goalX, nextW - 180),
              }));
            }}
            className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-medium text-slate-200"
          >
            <option value={3200}>Short (3200px)</option>
            <option value={4400}>Medium (4400px)</option>
            <option value={6000}>Long (6000px)</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleNewStage(false)}
            title="Create Blank Stage"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
          <button
            type="button"
            onClick={() => handleNewStage(true)}
            title="New Template Stage"
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            Template
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={undoStack.length === 0}
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={() => setGridSnap((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              gridSnap
                ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            Snap
          </button>
          <button
            type="button"
            onClick={() =>
              commitChange((prev) => ({
                ...prev,
                platforms: [],
                loops: [],
                rings: [],
                springs: [],
                dashPads: [],
                spikes: [],
                monitors: [],
                checkpoints: [],
                badniks: [],
              }))
            }
            className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-red-950/70 hover:text-red-300 text-slate-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear
          </button>
          {stages.length > 1 && (
            <button
              type="button"
              onClick={() => onDeleteStage(stage.id)}
              className="px-2.5 py-2 rounded-lg border border-red-900/60 hover:bg-red-950 text-red-300 text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              Delete
            </button>
          )}
          <button
            type="button"
            onClick={() => onTestStage(stage)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors shadow-lg whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            Test Stage
          </button>
        </div>
      </div>

      {/* Tool Palette */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800 text-xs font-medium">
            {(['all', 'speed', 'items', 'enemies', 'stage'] as const).map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setToolGroup(grp)}
                className={`px-2.5 py-1 rounded-md capitalize transition-colors whitespace-nowrap ${
                  toolGroup === grp
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {grp === 'all' ? 'All Tools' : grp}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-400 flex flex-wrap items-center gap-2">
            <span className="font-semibold text-amber-300">{currentToolMeta.label}</span>
            <span aria-hidden="true">·</span>
            <span>{currentToolMeta.hint}</span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">Left-Click: Place · Right-Click: Erase · ← → Pan</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {visibleTools.map((tool) => {
            const active = activeTool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => setActiveTool(tool.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? tool.id === 'erase'
                      ? 'bg-red-600/20 border-red-500 text-red-300'
                      : 'bg-blue-600 border-blue-400 text-white'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {tool.id === 'erase' && <Eraser className="w-3.5 h-3.5" />}
                {tool.id === 'goal' && <Flag className="w-3.5 h-3.5" />}
                {tool.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Editor Canvas */}
      <div className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-800 bg-slate-950 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={VIEW_W}
          height={VIEW_H}
          onContextMenu={(e) => {
            e.preventDefault();
            const pos = clientToWorld(e.clientX, e.clientY, 'erase');
            if (pos) eraseNearestAt(pos.x, pos.y);
          }}
          onMouseMove={(e) => {
            if (panDragRef.current.active) {
              const rect = e.currentTarget.getBoundingClientRect();
              const dx = ((e.clientX - panDragRef.current.startClientX) / rect.width) * VIEW_W;
              setCamX(Math.max(0, Math.min(maxCamX, panDragRef.current.startCamX - dx)));
              return;
            }
            const pos = clientToWorld(e.clientX, e.clientY, activeTool);
            hoverWorldRef.current = pos ? { x: pos.x, y: pos.y } : { x: null, y: null };
          }}
          onMouseLeave={() => {
            hoverWorldRef.current = { x: null, y: null };
            panDragRef.current.active = false;
          }}
          onMouseDown={(e) => {
            if (e.button === 1 || (e.button === 0 && e.altKey)) {
              e.preventDefault();
              panDragRef.current = {
                active: true,
                startClientX: e.clientX,
                startCamX: camX,
              };
              return;
            }
            if (e.button === 0) {
              const pos = clientToWorld(e.clientX, e.clientY, activeTool);
              if (pos) placeAt(pos.x, pos.y);
            }
          }}
          onMouseUp={() => {
            panDragRef.current.active = false;
          }}
          className={`w-full h-full block select-none ${
            activeTool === 'erase' ? 'cursor-crosshair' : 'cursor-cell'
          }`}
        />
      </div>

      {/* Camera Pan Bar + Object Summary */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex items-center gap-2 flex-1 min-w-[240px]">
          <button
            type="button"
            onClick={() => setCamX((c) => Math.max(0, c - 360))}
            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Pan Left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <input
            type="range"
            aria-label="Stage Horizontal Scroll"
            min={0}
            max={Math.max(1, maxCamX)}
            value={camX}
            onChange={(e) => setCamX(Number(e.target.value))}
            className="flex-1 accent-blue-500 cursor-pointer"
          />
          <button
            type="button"
            onClick={() => setCamX((c) => Math.min(maxCamX, c + 360))}
            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Pan Right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="font-mono text-slate-400 tabular-nums w-24 text-right">
            X: {Math.round(camX)}px
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-slate-400 font-mono tabular-nums">
          <span>Loops: <strong className="text-slate-200">{stage.loops.length}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Springs: <strong className="text-slate-200">{stage.springs.length}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Rings: <strong className="text-slate-200">{stage.rings.length}</strong></span>
          <span aria-hidden="true">·</span>
          <span>Badniks: <strong className="text-slate-200">{stage.badniks.length}</strong></span>
        </div>
      </div>
    </main>
  );
}
