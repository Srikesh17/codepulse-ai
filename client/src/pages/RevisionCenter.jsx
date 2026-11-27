import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  Clock,
  CheckCircle2,
  AlertCircle,
  Play,
  RotateCcw,
  History,
  Layers,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { revisionApi } from '../services/revisionApi';

export default function RevisionCenter() {
  const [dueList, setDueList] = useState([]);
  const [upcomingList, setUpcomingList] = useState([]);
  const [historyList, setHistoryList] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;

    async function fetchData() {
      try {
        const [due, upcoming, hist, sum] = await Promise.all([
          revisionApi.getDue(),
          revisionApi.getUpcoming(),
          revisionApi.getHistory(10),
          revisionApi.getSummary(),
        ]);

        if (!cancelled) {
          setDueList(due);
          setUpcomingList(upcoming);
          setHistoryList(hist);
          setSummary(sum);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, []);

  const handleStartRevision = async (scheduleId, slug) => {
    try {
      await revisionApi.startRevision(scheduleId);
      navigate(`/practice/${slug}`);
    } catch {
      navigate(`/practice/${slug}`);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    );
  }

  const STAGES = ['Day 1', 'Day 3', 'Day 7', 'Day 14', 'Day 30'];

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <CalendarCheck2 className="w-6 h-6 text-emerald-400" />
            <span>Spaced Revision Center</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Consolidate algorithmic recall through progressive spaced repetition intervals (Day 1, 3, 7, 14, 30).
          </p>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Due For Review</span>
          <p className="text-2xl font-bold text-amber-400 font-mono">{dueList.length}</p>
          <p className="text-[10px] text-slate-500">Ready for recall assessment</p>
        </div>

        <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Upcoming Scheduled</span>
          <p className="text-2xl font-bold text-cyan-400 font-mono">{upcomingList.length}</p>
          <p className="text-[10px] text-slate-500">Scheduled in next intervals</p>
        </div>

        <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Independent Success Rate</span>
          <p className="text-2xl font-bold text-emerald-400 font-mono">
            {summary?.independentSuccessRate !== null && summary?.independentSuccessRate !== undefined ? `${summary.independentSuccessRate}%` : '—'}
          </p>
          <p className="text-[10px] text-slate-500">{summary?.totalFinalized || 0} completed reviews</p>
        </div>

        <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-1">
          <span className="text-[11px] font-semibold text-slate-400 uppercase">Completed Cycles</span>
          <p className="text-2xl font-bold text-indigo-400 font-mono">{summary?.completed_cycles || 0}</p>
          <p className="text-[10px] text-slate-500">Mastered through Day 30</p>
        </div>
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white tracking-wide uppercase">Due for Review Today</h2>
          <span className="text-xs text-slate-500 font-mono">{dueList.length} problems</span>
        </div>

        {dueList.length === 0 ? (
          <div className="p-8 rounded-xl bg-dark-900 border border-slate-800 text-center space-y-2">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
            <h3 className="font-semibold text-white text-sm">All caught up!</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              You have no reviews due today. Solve new coding problems from the catalog to initiate new retention cycles.
            </p>
            <div className="pt-2">
              <Link to="/problems">
                <Button variant="secondary" size="sm">Browse Problems Catalog</Button>
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {dueList.map((rev) => (
              <div key={rev.id} className="p-4 rounded-xl bg-dark-900 border border-amber-500/30 flex flex-col justify-between space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white">{rev.problem_title}</span>
                    <Badge variant={rev.problem_difficulty === 'easy' ? 'emerald' : rev.problem_difficulty === 'medium' ? 'amber' : 'red'} size="sm">
                      {rev.problem_difficulty}
                    </Badge>
                  </div>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-semibold border border-amber-500/20">
                    Stage {rev.current_stage + 1} ({STAGES[rev.current_stage] || 'Review'})
                  </span>
                </div>

                <div className="text-xs text-slate-400 flex items-center justify-between pt-2 border-t border-slate-800">
                  <span className="flex items-center gap-1 font-mono text-[11px] text-slate-500">
                    <Clock className="w-3 h-3" />
                    Due now
                  </span>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleStartRevision(rev.id, rev.problem_slug)}
                    leftIcon={<Play className="w-3 h-3" />}
                  >
                    Start Revision
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-4">
        <h2 className="text-sm font-bold text-white tracking-wide uppercase">Upcoming Scheduled Revisions</h2>
        {upcomingList.length === 0 ? (
          <p className="text-xs text-slate-500 italic">No upcoming revisions scheduled yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {upcomingList.map((rev) => (
              <div key={rev.id} className="p-3.5 rounded-xl bg-dark-900 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 truncate">{rev.problem_title}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                    {STAGES[rev.current_stage]}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1">
                  <Clock className="w-3 h-3 text-slate-600" />
                  <span>Scheduled for {new Date(rev.next_review_at).toLocaleDateString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {historyList.length > 0 && (
        <div className="space-y-3 pt-4 border-t border-slate-800">
          <h2 className="text-sm font-bold text-white tracking-wide uppercase">Revision Assessment History</h2>
          <div className="space-y-2">
            {historyList.map((att) => (
              <div key={att.id} className="p-3 rounded-lg bg-dark-900 border border-slate-800 flex items-center justify-between gap-3 text-xs">
                <div>
                  <span className="font-semibold text-white">{att.problem_title}</span>
                  <span className="ml-2 font-mono text-[11px] text-slate-500">Stage {att.revision_stage + 1}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span
                    className={`font-semibold font-mono text-[11px] px-2 py-0.5 rounded ${
                      att.outcome === 'independent_success'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : att.outcome === 'assisted_success'
                        ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        : 'bg-red-500/15 text-red-300 border border-red-500/30'
                    }`}
                  >
                    {att.outcome.replace('_', ' ').toUpperCase()}
                  </span>
                  <span className="text-[11px] text-slate-500 font-mono">
                    {new Date(att.completed_at || att.started_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}