import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FileText, CheckCircle2, Clock, Sparkles, TrendingUp, ArrowLeft, Loader2 } from 'lucide-react';
import Button from '../components/ui/Button';
import { analyticsApi } from '../services/analyticsApi';

export default function WeeklyReport() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    analyticsApi.getWeeklyReport()
      .then((data) => {
        if (!cancelled) {
          setReport(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    );
  }

  const curr = report?.currentWeek || {};
  const prev = report?.previousWeekComparison || {};

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <Link to="/analytics">
            <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}>
              Back to Analytics
            </Button>
          </Link>
          <h1 className="text-xl font-bold text-white tracking-tight">Weekly Learning Report</h1>
        </div>
        <span className="text-xs text-slate-400 font-mono">
          {report?.period?.startDate} → {report?.period?.endDate}
        </span>
      </div>

      <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-200 leading-relaxed flex items-start gap-3">
        <Sparkles className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold block text-emerald-300">Executive Retrospective</span>
          <p className="mt-1">{report?.summaryAction}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Problems Solved</span>
          <p className="text-2xl font-bold text-white font-mono">{curr.problemsSolved || 0}</p>
          {prev.hasPriorActivity && (
            <p className={`text-[11px] font-mono ${prev.problemsSolvedDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {prev.problemsSolvedDelta >= 0 ? `+${prev.problemsSolvedDelta}` : prev.problemsSolvedDelta} vs last week
            </p>
          )}
        </div>

        <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Active Practice</span>
          <p className="text-2xl font-bold text-white font-mono">{curr.activePracticeMinutes || 0}m</p>
          {prev.hasPriorActivity && (
            <p className={`text-[11px] font-mono ${prev.practiceMinutesDelta >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
              {prev.practiceMinutesDelta >= 0 ? `+${prev.practiceMinutesDelta}m` : `${prev.practiceMinutesDelta}m`} vs last week
            </p>
          )}
        </div>

        <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Independent Solves</span>
          <p className="text-2xl font-bold text-cyan-400 font-mono">{curr.independentSolves || 0}</p>
          <p className="text-[10px] text-slate-500">Zero AI hints before solve</p>
        </div>

        <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Revisions Finished</span>
          <p className="text-2xl font-bold text-indigo-400 font-mono">{curr.revisionsCompleted || 0}</p>
          <p className="text-[10px] text-slate-500">Spaced recall checks</p>
        </div>
      </div>

      {report?.focusTopics && report.focusTopics.length > 0 && (
        <div className="p-5 rounded-xl bg-dark-900 border border-slate-800 space-y-3">
          <h3 className="text-sm font-bold text-white">Most Practiced Topics This Week</h3>
          <div className="flex gap-2 flex-wrap">
            {report.focusTopics.map((topic) => (
              <span key={topic} className="px-3 py-1 rounded-lg bg-dark-950 border border-slate-700 text-xs font-mono text-emerald-400">
                {topic}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}