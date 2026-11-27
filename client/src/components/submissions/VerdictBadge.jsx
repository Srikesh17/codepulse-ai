import React from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Clock, Loader2 } from 'lucide-react';

const VERDICT_CONFIG = {
  Accepted: { icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30' },
  'Wrong Answer': { icon: XCircle, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30' },
  'Syntax Error': { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30' },
  'Runtime Error': { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30' },
  'Time Limit Exceeded': { icon: Clock, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30' },
  'Memory Limit Exceeded': { icon: AlertTriangle, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/30' },
  'Execution Error': { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/30' },
};

export default function VerdictBadge({ verdict, size = 'md' }) {
  if (!verdict) return null;

  const config = VERDICT_CONFIG[verdict] || { icon: AlertTriangle, color: 'text-slate-400', bg: 'bg-slate-800 border-slate-700' };
  const Icon = config.icon;

  const sizeClasses = size === 'sm' ? 'text-[11px] px-2 py-0.5' : 'text-xs px-2.5 py-1';

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg border font-medium ${config.bg} ${config.color} ${sizeClasses}`}>
      <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
      {verdict}
    </span>
  );
}

export function VerdictLoading() {
  return (
    <span className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-slate-400">
      <Loader2 className="w-3.5 h-3.5 animate-spin" />
      Evaluating…
    </span>
  );
}
