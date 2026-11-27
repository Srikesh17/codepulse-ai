import React from 'react';
import { Sparkles, Brain } from 'lucide-react';

export default function TutorLoading() {
  return (
    <div className="p-3.5 rounded-xl bg-dark-950 border border-emerald-500/20 space-y-2">
      <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium">
        <Sparkles className="w-3.5 h-3.5 animate-spin" />
        <span>Analyzing code and formulating guidance…</span>
      </div>
      <div className="space-y-1.5 animate-pulse">
        <div className="h-2.5 bg-slate-800 rounded w-4/5" />
        <div className="h-2.5 bg-slate-800 rounded w-3/5" />
      </div>
    </div>
  );
}
