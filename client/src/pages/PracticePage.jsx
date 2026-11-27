import React, { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import Editor from '@monaco-editor/react';
import {
  RotateCcw,
  ChevronRight,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  Save,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useAuth } from '../context/AuthContext';
import { problemApi } from '../services/problemApi';
import { sessionApi } from '../services/sessionApi';
import { useCodeDraft } from '../hooks/useCodeDraft';
import { useTutor } from '../hooks/useTutor';
import { useExecution } from '../hooks/useExecution';
import { useSubmission } from '../hooks/useSubmission';
import TutorPanel from '../components/tutor/TutorPanel';
import ExecutionPanel from '../components/execution/ExecutionPanel';
import { features } from '../config/features';
import { SAMPLE_PROBLEMS } from '../data/problems';

function difficultyVariant(d) {
  const diff = (d || '').toLowerCase();
  if (diff === 'easy') return 'emerald';
  if (diff === 'medium') return 'amber';
  return 'red';
}

function findMockProblem(slugOrId) {
  return (
    SAMPLE_PROBLEMS.find((p) => p.id === slugOrId || p.slug === slugOrId) ||
    SAMPLE_PROBLEMS[0]
  );
}

function normalizeProblem(p) {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    difficulty: p.difficulty,
    topics: p.topics || [],
    description: p.description || '',
    examples: Array.isArray(p.examples) ? p.examples : [],
    constraints: Array.isArray(p.constraints) ? p.constraints : [],
    starterCode: p.starter_code || '',
    functionName: p.function_name || '',
  };
}

function formatSaveStatus(status, lastSavedAt) {
  if (status === 'saving') return 'Saving…';
  if (status === 'saved' && lastSavedAt) {
    const s = Math.round((Date.now() - lastSavedAt.getTime()) / 1000);
    return `Saved ${s < 5 ? 'just now' : `${s}s ago`}`;
  }
  if (status === 'conflict') return '⚠ Conflict — reload';
  if (status === 'error') return '✕ Save failed';
  return 'Draft saved';
}

export default function PracticePage() {
  const { problemId: slugOrId } = useParams();
  const { isDemo } = useAuth();

  const [problem, setProblem] = useState(null);
  const [problemLoading, setProblemLoading] = useState(true);
  const [sessionId, setSessionId] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [tickSecond, setTickSecond] = useState(0);
  const [solvedStatus, setSolvedStatus] = useState(null);

  const {
    code,
    version,
    saveStatus,
    lastSavedAt,
    conflictError,
    handleCodeChange,
    loadDraft,
    resetCode,
  } = useCodeDraft(sessionId, problem?.starterCode || '', isDemo);

  const tutor = useTutor({
    sessionId,
    currentCode: code,
    isDemo,
    initialProblem: problem,
  });

  const execution = useExecution(sessionId);
  const submission = useSubmission(sessionId);

  useEffect(() => {
    const id = setInterval(() => setTickSecond((t) => t + 1), 5000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setProblemLoading(true);
    setSessionId(null);
    setSolvedStatus(null);

    async function load() {
      if (isDemo) {
        const mock = findMockProblem(slugOrId);
        const normalized = {
          ...mock,
          difficulty: (mock.difficulty || '').toLowerCase(),
          topics: mock.topic ? [mock.topic] : [],
          constraints: [],
          starterCode: mock.starterCode || '',
          functionName: '',
        };
        if (!cancelled) {
          setProblem(normalized);
          setProblemLoading(false);
        }
        return;
      }

      try {
        const res = await problemApi.getProblem(slugOrId);
        if (!cancelled) {
          const normalized = normalizeProblem(res.data);
          setProblem(normalized);
          setProblemLoading(false);
        }
      } catch {
        const mock = findMockProblem(slugOrId);
        if (!cancelled) {
          setProblem({
            ...mock,
            difficulty: (mock.difficulty || '').toLowerCase(),
            topics: mock.topic ? [mock.topic] : [],
            constraints: [],
            starterCode: mock.starterCode || '',
            functionName: '',
          });
          setProblemLoading(false);
        }
      }
    }

    load();
    return () => { cancelled = true; };
  }, [slugOrId, isDemo]);

  useEffect(() => {
    if (!problem || isDemo || sessionId) return;

    let cancelled = false;
    setSessionLoading(true);

    async function startSession() {
      try {
        const res = await sessionApi.startSession(problem.id);
        if (!cancelled) {
          const { session, draft } = res.data;
          setSessionId(session.id);
          loadDraft(draft.code, draft.version);
        }
      } catch {
        if (!cancelled) {
          const saved = localStorage.getItem(`codepulse_draft_${slugOrId}`);
          if (saved) loadDraft(saved, 0);
          else loadDraft(problem.starterCode, 0);
        }
      } finally {
        if (!cancelled) setSessionLoading(false);
      }
    }

    startSession();
    return () => { cancelled = true; };
  }, [problem, isDemo, sessionId, slugOrId, loadDraft]);

  useEffect(() => {
    if (submission.submitResult?.verdict === 'Accepted') {
      setSolvedStatus('solved');
    }
  }, [submission.submitResult]);

  const handleResetCode = () => {
    setShowResetConfirm(false);
    resetCode();
  };

  const handleKeyDown = useCallback((e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!execution.running && !submission.submitting && sessionId && !isDemo) {
        execution.runCode(code);
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'Enter') {
      e.preventDefault();
      if (!execution.running && !submission.submitting && sessionId && !isDemo) {
        submission.submitCode(code);
      }
    }
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
    }
  }, [code, sessionId, isDemo, execution, submission]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  const handleDebugHelp = useCallback(() => {
    const result = submission.submitResult || execution.runResult;
    if (!result || !tutor.requestHint) return;

    const failingPublic = Array.isArray(result.results || result.publicResults)
      ? (result.results || result.publicResults).find((r) => !r.passed && r.visibility === 'public')
      : null;

    const debugMsg = failingPublic
      ? `My code got "${result.verdict}" on test case with input ${JSON.stringify(failingPublic.input?.args || failingPublic.input)}. Expected ${JSON.stringify(failingPublic.expected)} but got ${JSON.stringify(failingPublic.actual)}. What am I doing wrong?`
      : `My code got "${result.verdict}" with ${result.passedTests}/${result.totalTests} tests passing. Can you help me understand why?`;

    tutor.requestHint({
      message: debugMsg,
      hintLevel: 1,
      executionId: execution.runResult?.executionId,
      submissionId: submission.submitResult?.id,
    });
  }, [execution.runResult, submission.submitResult, tutor]);

  if (problemLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh] gap-3">
        <Loader2 className="w-6 h-6 text-emerald-400 animate-spin" />
        <span className="text-slate-400 text-sm">Loading problem…</span>
      </div>
    );
  }

  if (!problem) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] gap-4 text-center">
        <AlertTriangle className="w-10 h-10 text-amber-400" />
        <p className="text-slate-300 font-semibold">Problem not found</p>
        <Link to="/problems">
          <Button variant="primary" size="sm">← Back to Problems</Button>
        </Link>
      </div>
    );
  }

  const saveLabel = formatSaveStatus(saveStatus, lastSavedAt);

  return (
    <div className="space-y-4 max-w-[1800px] mx-auto h-[calc(100vh-5rem)] flex flex-col">
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
          <div className="bg-dark-900 border border-slate-700 rounded-2xl p-6 max-w-sm w-full mx-4 space-y-4 shadow-2xl">
            <h3 className="font-bold text-white">Reset code?</h3>
            <p className="text-xs text-slate-400">
              This will replace your current code with the starter template.
            </p>
            <div className="flex gap-3 justify-end">
              <Button variant="ghost" size="sm" onClick={() => setShowResetConfirm(false)}>Cancel</Button>
              <Button variant="danger" size="sm" onClick={handleResetCode}>Reset</Button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-3">
          <Link to="/problems" className="text-xs text-slate-400 hover:text-white flex items-center gap-1">
            <span>Problems</span>
            <ChevronRight className="w-3 h-3" />
          </Link>
          <h1 className="text-lg font-bold text-white flex items-center gap-2">
            <span>{problem.title}</span>
            <Badge variant={difficultyVariant(problem.difficulty)} size="sm">
              {problem.difficulty.charAt(0).toUpperCase() + problem.difficulty.slice(1)}
            </Badge>
            {solvedStatus === 'solved' && (
              <span className="flex items-center gap-1 text-xs text-emerald-400 font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Solved
              </span>
            )}
            {problem.topics.map((t) => (
              <span key={t} className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 font-mono">{t}</span>
            ))}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="px-3 py-1.5 rounded-lg bg-dark-900 border border-slate-800 text-xs text-slate-300 font-mono flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>Python 3</span>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowResetConfirm(true)}
            leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
          >
            Reset
          </Button>
        </div>
      </div>

      {conflictError && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{conflictError}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
        <div className="lg:col-span-3 bg-dark-900 rounded-xl border border-slate-800 flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 bg-dark-950/60 font-semibold text-xs text-slate-300 uppercase tracking-wider flex items-center justify-between">
            <span>Description</span>
            {problem.topics[0] && (
              <span className="text-[11px] font-mono text-emerald-400">{problem.topics[0]}</span>
            )}
          </div>
          <div className="p-4 overflow-y-auto space-y-4 text-xs text-slate-300 leading-relaxed flex-1">
            <p className="whitespace-pre-line">{problem.description}</p>

            {problem.examples.length > 0 && (
              <div className="space-y-3 pt-2">
                <h4 className="font-bold text-white text-xs uppercase tracking-wide">Examples:</h4>
                {problem.examples.map((ex, i) => (
                  <div key={i} className="p-3 rounded-lg bg-dark-950 border border-slate-800 space-y-1 font-mono text-[11px]">
                    <div><strong className="text-slate-400">Input:</strong> <span className="text-emerald-300">{ex.input}</span></div>
                    <div><strong className="text-slate-400">Output:</strong> <span className="text-cyan-300">{ex.output}</span></div>
                    {ex.explanation && (
                      <div className="pt-1 text-slate-400 font-sans text-xs">
                        <strong className="font-mono">Explanation:</strong> {ex.explanation}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {problem.constraints.length > 0 && (
              <div className="pt-3 border-t border-slate-800 space-y-2">
                <h4 className="font-bold text-white text-xs uppercase tracking-wide">Constraints:</h4>
                <ul className="space-y-1">
                  {problem.constraints.map((c, i) => (
                    <li key={i} className="font-mono text-[11px] text-slate-400">• {c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-4 bg-dark-900 rounded-xl border border-slate-800 flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-800 bg-dark-950/60 flex items-center justify-between text-xs text-slate-400">
            <span className="font-mono text-emerald-400 font-medium">solution.py</span>
            <div className="flex items-center gap-2">
              {sessionLoading && (
                <Loader2 className="w-3 h-3 animate-spin text-slate-500" />
              )}
              <span
                className={`text-[11px] transition-colors ${
                  saveStatus === 'saved' ? 'text-emerald-500' :
                  saveStatus === 'saving' ? 'text-amber-400' :
                  saveStatus === 'conflict' || saveStatus === 'error' ? 'text-red-400' :
                  'text-slate-500'
                }`}
              >
                {saveLabel}
              </span>
              {version > 0 && (
                <span className="text-[10px] font-mono text-slate-600">v{version}</span>
              )}
            </div>
          </div>
          <div className="flex-1 min-h-[350px]">
            <Editor
              height="100%"
              defaultLanguage="python"
              theme="vs-dark"
              value={code}
              onChange={handleCodeChange}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                fontFamily: 'Fira Code, Menlo, Monaco, monospace',
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
                tabSize: 4,
              }}
            />
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-rows-2 gap-4 min-h-0">
          <ExecutionPanel
            running={execution.running}
            runResult={execution.runResult}
            runError={execution.runError}
            submitting={submission.submitting}
            submitResult={submission.submitResult}
            submitError={submission.submitError}
            submissions={submission.submissions}
            loadingHistory={submission.loadingHistory}
            onRun={execution.runCode}
            onSubmit={submission.submitCode}
            onRunCustom={execution.runCustom}
            onDebugHelp={handleDebugHelp}
            currentCode={code}
            functionName={problem.functionName}
            isDemo={isDemo}
          />
          <TutorPanel tutor={tutor} />
        </div>
      </div>
    </div>
  );
}
