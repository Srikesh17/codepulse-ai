import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ArrowRight, RotateCcw, AlertCircle, Loader2, CheckCircle2, Circle, MinusCircle } from 'lucide-react';
import Card from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import DemoNoticeBanner from '../components/ui/DemoNoticeBanner';
import { useAuth } from '../context/AuthContext';
import { problemApi } from '../services/problemApi';
import { SAMPLE_PROBLEMS } from '../data/problems';

const TOPICS = ['All', 'Arrays', 'Strings', 'Hashing', 'Two Pointers', 'Sliding Window', 'Binary Search', 'Stack', 'Recursion', 'Trees', 'Dynamic Programming'];
const DIFFICULTIES = ['All', 'easy', 'medium', 'hard'];
const STATUS_FILTERS = ['All', 'Not Attempted', 'Attempted', 'Solved'];

function difficultyLabel(d) {
  if (!d) return '';
  return d.charAt(0).toUpperCase() + d.slice(1);
}

function difficultyVariant(d) {
  if (d === 'easy') return 'emerald';
  if (d === 'medium') return 'amber';
  return 'red';
}

function normalize(p) {
  return {
    id: p.slug || p.id,
    slug: p.slug || p.id,
    title: p.title,
    difficulty: (p.difficulty || '').toLowerCase(),
    topic: Array.isArray(p.topics) ? p.topics[0] : (p.topic || ''),
    topics: p.topics || (p.topic ? [p.topic] : []),
    description: p.description || '',
    acceptance: p.acceptance || null,
  };
}

function StatusIndicator({ status }) {
  if (status === 'solved') {
    return <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />;
  }
  if (status === 'attempted') {
    return <MinusCircle className="w-4 h-4 text-amber-400 shrink-0" />;
  }
  return <Circle className="w-4 h-4 text-slate-700 shrink-0" />;
}

export default function ProblemsPage() {
  const { isDemo } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [selectedTopic, setSelectedTopic] = useState(searchParams.get('topic') || 'All');
  const [selectedDifficulty, setSelectedDifficulty] = useState(searchParams.get('difficulty') || 'All');
  const [selectedStatus, setSelectedStatus] = useState('All');

  const [problems, setProblems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [usingMockData, setUsingMockData] = useState(false);
  const [progressMap, setProgressMap] = useState({});

  const fetchProblems = useCallback(async () => {
    setLoading(true);
    setError(null);

    if (isDemo) {
      const filtered = SAMPLE_PROBLEMS.filter((p) => {
        const diff = p.difficulty?.toLowerCase() || '';
        const sel = selectedDifficulty.toLowerCase();
        const matchSearch =
          !search ||
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          (p.topic || '').toLowerCase().includes(search.toLowerCase());
        const matchTopic = selectedTopic === 'All' || p.topic === selectedTopic;
        const matchDiff = selectedDifficulty === 'All' || diff === sel;
        return matchSearch && matchTopic && matchDiff;
      });
      setProblems(filtered.map(normalize));
      setTotal(filtered.length);
      setUsingMockData(true);
      setLoading(false);
      return;
    }

    try {
      const res = await problemApi.listProblems({
        search: search || undefined,
        difficulty: selectedDifficulty !== 'All' ? selectedDifficulty : undefined,
        topic: selectedTopic !== 'All' ? selectedTopic : undefined,
      });

      const list = res?.data?.problems || [];
      setProblems(list.map(normalize));
      setTotal(res?.data?.total ?? list.length);
      setUsingMockData(false);
    } catch {
      const filtered = SAMPLE_PROBLEMS.filter((p) => {
        const diff = p.difficulty?.toLowerCase() || '';
        const sel = selectedDifficulty.toLowerCase();
        const matchSearch =
          !search ||
          p.title.toLowerCase().includes(search.toLowerCase()) ||
          (p.topic || '').toLowerCase().includes(search.toLowerCase());
        const matchTopic = selectedTopic === 'All' || p.topic === selectedTopic;
        const matchDiff = selectedDifficulty === 'All' || diff === sel;
        return matchSearch && matchTopic && matchDiff;
      });
      setProblems(filtered.map(normalize));
      setTotal(filtered.length);
      setUsingMockData(true);
    } finally {
      setLoading(false);
    }
  }, [isDemo, search, selectedTopic, selectedDifficulty]);

  useEffect(() => {
    if (isDemo) return;
    problemApi.getProgress().then((res) => {
      const map = {};
      (res?.data || []).forEach((p) => {
        map[p.slug] = p.status;
      });
      setProgressMap(map);
    }).catch(() => {});
  }, [isDemo]);

  useEffect(() => {
    const p = {};
    if (search) p.search = search;
    if (selectedTopic !== 'All') p.topic = selectedTopic;
    if (selectedDifficulty !== 'All') p.difficulty = selectedDifficulty;
    setSearchParams(p, { replace: true });
  }, [search, selectedTopic, selectedDifficulty, setSearchParams]);

  useEffect(() => {
    const timer = setTimeout(fetchProblems, 300);
    return () => clearTimeout(timer);
  }, [fetchProblems]);

  const resetFilters = () => {
    setSearch('');
    setSelectedTopic('All');
    setSelectedDifficulty('All');
    setSelectedStatus('All');
  };

  const filteredProblems = selectedStatus === 'All'
    ? problems
    : problems.filter((p) => {
        const status = progressMap[p.slug];
        if (selectedStatus === 'Solved') return status === 'solved';
        if (selectedStatus === 'Attempted') return status === 'attempted';
        if (selectedStatus === 'Not Attempted') return !status;
        return true;
      });

  const solvedCount = Object.values(progressMap).filter(s => s === 'solved').length;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Curated Problem Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 mt-1">
            Master core algorithmic patterns with progressive Socratic coaching.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!isDemo && solvedCount > 0 && (
            <Badge variant="emerald" size="sm">
              <CheckCircle2 className="w-3 h-3 mr-1" />
              {solvedCount} Solved
            </Badge>
          )}
          {usingMockData && (
            <Badge variant="amber" size="sm" dot>Demo Data</Badge>
          )}
          <Badge variant="cyan" size="md">
            {loading ? '…' : `${total} Problem${total !== 1 ? 's' : ''}`}
          </Badge>
        </div>
      </div>

      <DemoNoticeBanner />

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-dark-900 p-4 rounded-xl border border-slate-800">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by title or topic…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-dark-950 border border-slate-700/80 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 shrink-0">
          {DIFFICULTIES.map((d) => (
            <button
              key={d}
              onClick={() => setSelectedDifficulty(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                selectedDifficulty === d
                  ? 'bg-emerald-500 text-dark-950 font-semibold'
                  : 'bg-dark-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {d === 'All' ? 'All' : difficultyLabel(d)}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 shrink-0">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setSelectedStatus(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                selectedStatus === s
                  ? 'bg-cyan-500 text-dark-950 font-semibold'
                  : 'bg-dark-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {TOPICS.map((t) => (
            <button
              key={t}
              onClick={() => setSelectedTopic(t)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                selectedTopic === t
                  ? 'bg-cyan-500 text-dark-950 font-semibold'
                  : 'bg-dark-950 text-slate-400 hover:text-white border border-slate-800'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
          <span className="ml-3 text-sm text-slate-400">Loading problems…</span>
        </div>
      )}

      {error && !loading && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-red-300">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
          <Button variant="danger" size="sm" onClick={fetchProblems} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
            Retry
          </Button>
        </div>
      )}

      {!loading && (
        <div className="space-y-3">
          {filteredProblems.length === 0 ? (
            <div className="text-center py-16 bg-dark-900 rounded-xl border border-slate-800 space-y-2">
              <p className="text-slate-400 text-sm">No problems match your criteria.</p>
              <button onClick={resetFilters} className="text-xs text-emerald-400 hover:underline">
                Reset all filters
              </button>
            </div>
          ) : (
            filteredProblems.map((problem) => (
              <Card
                key={problem.slug}
                hoverEffect
                className="p-5 bg-dark-900 border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3">
                  <StatusIndicator status={progressMap[problem.slug]} />
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 flex-wrap">
                      <h3 className="text-base font-bold text-white hover:text-emerald-400 transition-colors">
                        {problem.title}
                      </h3>
                      <Badge variant={difficultyVariant(problem.difficulty)} size="sm">
                        {difficultyLabel(problem.difficulty)}
                      </Badge>
                      {problem.topics.map((t) => (
                        <span key={t} className="text-xs px-2 py-0.5 rounded bg-slate-800/80 text-slate-300 font-mono">
                          {t}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 line-clamp-1">
                      {(problem.description || '').replace(/[`\n]/g, ' ')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <Link to={`/practice/${problem.slug}`}>
                    <Button variant="primary" size="sm" rightIcon={<ArrowRight className="w-3.5 h-3.5" />}>
                      {progressMap[problem.slug] === 'solved' ? 'Review' : 'Solve'}
                    </Button>
                  </Link>
                </div>
              </Card>
            ))
          )}
        </div>
      )}
    </div>
  );
}
