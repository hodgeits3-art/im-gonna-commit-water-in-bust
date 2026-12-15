import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

export interface TouchInputRef {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jump: boolean;
}

interface TouchControlsProps {
  touchRef: React.MutableRefObject<TouchInputRef>;
}

export function TouchControls({ touchRef }: TouchControlsProps) {
  const bindDir = (key: keyof TouchInputRef) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      touchRef.current[key] = true;
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      touchRef.current[key] = false;
    },
    onPointerLeave: () => {
      touchRef.current[key] = false;
    },
    onPointerCancel: () => {
      touchRef.current[key] = false;
    },
  });

  return (
    <div className="flex items-center justify-between gap-4 pt-3 select-none touch-none">
      {/* D-Pad */}
      <div className="grid grid-cols-3 gap-1.5 w-36">
        <div />
        <button
          type="button"
          aria-label="Move Up"
          {...bindDir('up')}
          className="h-11 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 active:bg-blue-600 flex items-center justify-center"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button
          type="button"
          aria-label="Move Left"
          {...bindDir('left')}
          className="h-11 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 active:bg-blue-600 flex items-center justify-center"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Crouch or Spin Dash"
          {...bindDir('down')}
          className="h-11 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 active:bg-blue-600 flex items-center justify-center"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          aria-label="Move Right"
          {...bindDir('right')}
          className="h-11 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 active:bg-blue-600 flex items-center justify-center"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>

      {/* Action Jump Button */}
      <button
        type="button"
        {...bindDir('jump')}
        className="h-16 px-8 rounded-xl bg-blue-600 hover:bg-blue-500 active:bg-blue-700 text-white font-display font-bold text-base tracking-wide border border-blue-400/40 shadow-lg whitespace-nowrap shrink-0"
      >
        Jump / Dash
      </button>
    </div>
  );
}
