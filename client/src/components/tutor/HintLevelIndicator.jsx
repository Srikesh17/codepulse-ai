import React from 'react';
import { Lock, CheckCircle2, ChevronRight } from 'lucide-react';

const LEVELS = [
  { level: 1, name: 'Guided Thinking' },
  { level: 2, name: 'Concept Direction' },
  { level: 3, name: 'Implementation' },
];

export default function HintLevelIndicator({ highestUnlockedLevel = 1, currentLevel = 1, onSelectLevel }) {
  return (
    <div className="flex items-center gap-1.5 p-2 bg-dark-950/80 border-b border-slate-800 text-[11px]">
      {LEVELS.map(({ level, name }, idx) => {
        const isUnlocked = level <= highestUnlockedLevel;
        const isSelected = level === currentLevel;

        return (
          <React.Fragment key={level}>
            {idx > 0 && <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />}
            <button
              type="button"
              disabled={!isUnlocked}
              onClick={() => isUnlocked && onSelectLevel && onSelectLevel(level)}
              className={`flex items-center gap-1 px-2 py-1 rounded transition-colors ${
                isSelected
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                  : isUnlocked
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                  : 'text-slate-600 cursor-not-allowed opacity-60'
              }`}
            >
              {isUnlocked ? (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              ) : (
                <Lock className="w-2.5 h-2.5 text-slate-500" />
              )}
              <span>L{level}: {name}</span>
            </button>
          </React.Fragment>
        );
      })}
    </div>
  );
}
