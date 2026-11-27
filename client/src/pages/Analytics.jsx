import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Brain,
  Clock,
  Flame,
  Download,
  Calendar,
  Sparkles,
  TrendingUp,
  FileSpreadsheet,
  FileText,
  Loader2,
  CalendarCheck2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import MetricCard from '../components/analytics/MetricCard';
import TopicPerformanceHeatmap from '../components/analytics/TopicPerformanceHeatmap';
import DailyGoalCard from '../components/goals/DailyGoalCard';
import RecommendationCard from '../components/recommendations/RecommendationCard';
import Button from '../components/ui/Button';
import { analyticsApi } from '../services/analyticsApi';
import { goalApi, recommendationApi } from '../services/goalApi';

export default function Analytics() {
  const [range, setRange] = useState('30d');
  const [overview, setOverview] = useState(null);
  const [topics, setTopics] = useState([]);
  const [trends, setTrends] = useState([]);
  const [goals, setGoals] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);

    async function fetchData() {
      try {
        const [ovData, topData, trData, gData, recData] = await Promise.all([
          analyticsApi.getOverview(range),
          analyticsApi.getTopics(range),
          analyticsApi.getTrends(range === '7d' ? 7 : range === '90d' ? 90 : 30),
          goalApi.getGoals().catch(() => null),
          recommendationApi.getRecommendations(3).catch(() => []),
        ]);

        if (!cancelled) {
          setOverview(ovData);
          setTopics(topData);
          setTrends(trData);
          setGoals(gData);
          setRecommendations(recData);
          setLoading(false);
        }
      } catch {
        if (!cancelled) setLoading(false);
      }
    }

    fetchData();
    return () => { cancelled = true; };
  }, [range]);

  const handleGoalUpdate = async (targets) => {
    try {
      const updated = await goalApi.updateGoals(targets);
      setGoals(updated);
    } catch {}
  };

  const handleExport = async (format) => {
    setExporting(true);
    try {
      const blob = await analyticsApi.exportData(format, range);
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `codepulse_learning_analytics_${range}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch {}
    setExporting(false);
  };

  if (loading && !overview) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    );
  }

  const hintData = [
    { name: 'Level 1 (Guided)', count: overview?.hintDistribution?.level1 || 0 },
    { name: 'Level 2 (Concept)', count: overview?.hintDistribution?.level2 || 0 },
    { name: 'Level 3 (Impl)', count: overview?.hintDistribution?.level3 || 0 },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">Learning Analytics & Retention</h1>
          <p className="text-xs text-slate-400 mt-1">Real database-backed measurements of problem-solving independence and recall.</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="bg-dark-900 border border-slate-800 rounded-lg p-1 flex items-center gap-1">
            {['7d', '30d', '90d', 'all'].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  range === r
                    ? 'bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {r.toUpperCase()}
              </button>
            ))}
          </div>

          <Link to="/weekly-report">
            <Button variant="secondary" size="sm" leftIcon={<FileText className="w-3.5 h-3.5" />}>
              Weekly Report
            </Button>
          </Link>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleExport('csv')}
            disabled={exporting}
            leftIcon={<Download className="w-3.5 h-3.5" />}
          >
            Export CSV
          </Button>
        </div>
      </div>

      <DailyGoalCard goals={goals} onUpdate={handleGoalUpdate} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <MetricCard
          title="Problems Solved"
          value={overview?.problemsSolved}
          subtitle="Unique accepted solutions"
          icon={CheckCircle2}
          color="emerald"
        />
        <MetricCard
          title="Independent Solve Rate"
          value={overview?.independentSolveRate}
          unit="%"
          subtitle={`${overview?.independentSolveSampleSize || 0} eligible sessions`}
          icon={Brain}
          color="cyan"
        />
        <MetricCard
          title="Submission Accuracy"
          value={overview?.acceptanceRate}
          unit="%"
          subtitle={`${overview?.acceptedSubmissions || 0} / ${overview?.evaluatedSubmissions || 0} accepted`}
          icon={TrendingUp}
          color="emerald"
        />
        <MetricCard
          title="Active Practice"
          value={overview?.activePracticeMinutes}
          unit="mins"
          subtitle="Heartbeat verified editor time"
          icon={Clock}
          color="amber"
        />
        <MetricCard
          title="Avg Hints / Solve"
          value={overview?.averageHintsPerSolvedProblem}
          subtitle="Delivered AI tutor hints"
          icon={Sparkles}
          color="indigo"
        />
        <MetricCard
          title="Revision Success"
          value={overview?.revisionSuccessRate}
          unit="%"
          subtitle={`${overview?.revisionSampleSize || 0} completed reviews`}
          icon={CalendarCheck2}
          color="cyan"
        />
      </div>

      {recommendations.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white tracking-tight">Personalized Recommendations</h3>
            <span className="text-xs text-slate-500 font-mono">Rule-based from your learning data</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recommendations.map((rec) => (
              <RecommendationCard key={rec.id} recommendation={rec} />
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-dark-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Daily Practice Trends</h3>
              <p className="text-xs text-slate-400">Solved problems and verified active practice time</p>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trends} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorMinutes" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '0.5rem', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="practiceMinutes" name="Active Practice (mins)" stroke="#10b981" fillOpacity={1} fill="url(#colorMinutes)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-dark-900 border border-slate-800 rounded-xl p-5 space-y-4">
          <div>
            <h3 className="text-sm font-bold text-white">Hint Level Distribution</h3>
            <p className="text-xs text-slate-400">Socratic guidance tier breakdown</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hintData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '0.5rem', fontSize: '12px' }}
                />
                <Bar dataKey="count" name="Hints Delivered" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <TopicPerformanceHeatmap topics={topics} />
    </div>
  );
}