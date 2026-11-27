import React from 'react';

export default function TeachingModeSelector({ mode = 'socratic', onChangeMode, disabled = false }) {
  return (
    <div className="p-2 bg-dark-950/80 border-b border-slate-800 grid grid-cols-2 gap-1 text-[11px]">
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChangeMode && onChangeMode('socratic')}
        className={`py-1.5 rounded font-medium transition-colors ${
          mode === 'socratic'
            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        Socratic Guided
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChangeMode && onChangeMode('direct_concept')}
        className={`py-1.5 rounded font-medium transition-colors ${
          mode === 'direct_concept'
            ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-semibold'
            : 'text-slate-400 hover:text-white'
        }`}
      >
        Direct Concept
      </button>
    </div>
  );
}
