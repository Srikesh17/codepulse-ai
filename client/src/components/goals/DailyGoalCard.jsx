import React, { useState } from 'react';
import { Target, CheckCircle2, Edit2, Save, X } from 'lucide-react';
import Button from '../ui/Button';

export default function DailyGoalCard({ goals, onUpdate }) {
  const [editing, setEditing] = useState(false);
  const [probTarget, setProbTarget] = useState(goals?.targets?.problems || 2);
  const [minTarget, setMinTarget] = useState(goals?.targets?.minutes || 30);
  const [revTarget, setRevTarget] = useState(goals?.targets?.revisions || 1);

  const handleSave = () => {
    onUpdate({
      targetProblems: Number(probTarget),
      targetMinutes: Number(minTarget),
      targetRevisions: Number(revTarget),
    });
    setEditing(false);
  };

  const current = goals?.current || { problems: 0, minutes: 0, revisions: 0 };
  const targets = goals?.targets || { problems: 2, minutes: 30, revisions: 1 };
  const percentages = goals?.percentage || { problems: 0, minutes: 0, revisions: 0 };

  return (
    <div className="bg-dark-900 border border-slate-800 rounded-xl p-5 space-y-4 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-bold text-white">Daily Learning Goals</h3>
          {goals?.allCompleted && (
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-semibold border border-emerald-500/30 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              Completed
            </span>
          )}
        </div>
        <button
          onClick={() => setEditing(!editing)}
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1 transition-colors"
        >
          {editing ? <X className="w-3.5 h-3.5" /> : <Edit2 className="w-3.5 h-3.5" />}
          <span>{editing ? 'Cancel' : 'Configure'}</span>
        </button>
      </div>

      {!editing ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Solve Problems</span>
              <span className="text-white font-mono font-semibold">{current.problems} / {targets.problems}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-emerald-400 transition-all duration-300" style={{ width: `${percentages.problems}%` }} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Practice Time</span>
              <span className="text-white font-mono font-semibold">{current.minutes}m / {targets.minutes}m</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-cyan-400 transition-all duration-300" style={{ width: `${percentages.minutes}%` }} />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-slate-400">Spaced Revisions</span>
              <span className="text-white font-mono font-semibold">{current.revisions} / {targets.revisions}</span>
            </div>
            <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
              <div className="h-full bg-indigo-400 transition-all duration-300" style={{ width: `${percentages.revisions}%` }} />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="text-[11px] text-slate-400 font-semibold block mb-1">Problems Target</label>
            <input
              type="number"
              min="1"
              max="20"
              value={probTarget}
              onChange={(e) => setProbTarget(e.target.value)}
              className="w-full px-3 py-1.5 bg-dark-950 border border-slate-700 rounded-lg text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 font-semibold block mb-1">Minutes Target</label>
            <input
              type="number"
              min="10"
              max="180"
              step="5"
              value={minTarget}
              onChange={(e) => setMinTarget(e.target.value)}
              className="w-full px-3 py-1.5 bg-dark-950 border border-slate-700 rounded-lg text-xs text-white"
            />
          </div>
          <div>
            <label className="text-[11px] text-slate-400 font-semibold block mb-1">Revisions Target</label>
            <input
              type="number"
              min="0"
              max="10"
              value={revTarget}
              onChange={(e) => setRevTarget(e.target.value)}
              className="w-full px-3 py-1.5 bg-dark-950 border border-slate-700 rounded-lg text-xs text-white"
            />
          </div>
          <Button variant="primary" size="sm" onClick={handleSave} leftIcon={<Save className="w-3.5 h-3.5" />}>
            Save Goals
          </Button>
        </div>
      )}
    </div>
  );
}