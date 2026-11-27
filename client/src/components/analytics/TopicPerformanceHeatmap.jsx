import React from 'react';

export default function TopicPerformanceHeatmap({ topics = [] }) {
  const getScoreColor = (score, hasData) => {
    if (!hasData || score === null) return 'bg-slate-800/80 text-slate-400 border-slate-700/60';
    if (score >= 80) return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    if (score >= 50) return 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40';
    if (score >= 30) return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    return 'bg-red-500/20 text-red-300 border-red-500/40';
  };

  return (
    <div className="bg-dark-900 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-bold text-white tracking-tight">Topic Performance Heatmap</h3>
          <p className="text-xs text-slate-400">Rule-based practice performance score (40% independent solve + 30% completion + 30% accuracy)</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {topics.map((t) => {
          const colorClass = getScoreColor(t.masteryScore, t.hasSufficientData);
          return (
            <div
              key={t.topic}
              className={`p-3.5 rounded-xl border flex flex-col justify-between transition-transform hover:-translate-y-0.5 ${colorClass}`}
            >
              <span className="font-semibold text-xs tracking-tight truncate">{t.topic}</span>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-lg font-bold font-mono">
                  {t.hasSufficientData && t.masteryScore !== null ? `${t.masteryScore}` : '—'}
                </span>
                <span className="text-[10px] opacity-75 font-mono">
                  {t.solved}/{t.attempted} solved
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}