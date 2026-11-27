import React, { useState } from 'react';
import { Play, Send, Loader2, ChevronDown, Clock, History, Bug, Terminal, FlaskConical } from 'lucide-react';
import Button from '../ui/Button';
import VerdictBadge, { VerdictLoading } from '../submissions/VerdictBadge';
import TestResultCard from './TestResultCard';

function CustomTestInput({ onRun, running, functionName }) {
  const [rawInput, setRawInput] = useState('');
  const [parseError, setParseError] = useState(null);

  const handleRun = () => {
    setParseError(null);
    try {
      const args = JSON.parse(`[${rawInput}]`);
      onRun(args);
    } catch {
      setParseError('Invalid JSON. Enter comma-separated arguments matching the function signature.');
    }
  };

  return (
    <div className="p-3 space-y-2">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <FlaskConical className="w-3.5 h-3.5" />
        <span>Custom Input for <code className="text-emerald-400">{functionName || 'solution'}</code></span>
      </div>
      <textarea
        value={rawInput}
        onChange={(e) => setRawInput(e.target.value)}
        placeholder='e.g. [2, 7, 11, 15], 9'
        rows={2}
        className="w-full px-3 py-2 bg-dark-950 border border-slate-700 rounded-lg text-xs text-slate-200 font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-500 resize-none"
      />
      {parseError && <p className="text-[11px] text-red-400">{parseError}</p>}
      <Button variant="secondary" size="sm" onClick={handleRun} disabled={running || !rawInput.trim()} leftIcon={running ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}>
        Run Custom
      </Button>
    </div>
  );
}

export default function ExecutionPanel({
  running,
  runResult,
  runError,
  submitting,
  submitResult,
  submitError,
  submissions,
  loadingHistory,
  onRun,
  onSubmit,
  onRunCustom,
  onDebugHelp,
  currentCode,
  functionName,
  isDemo,
}) {
  const [activeTab, setActiveTab] = useState('results');
  const [showCustom, setShowCustom] = useState(false);

  const hasResult = runResult || submitResult;
  const displayResult = submitResult || runResult;
  const displayError = submitError || runError;
  const isBusy = running || submitting;

  const lastFailedVerdict = displayResult && displayResult.verdict !== 'Accepted'
    ? displayResult
    : null;

  const tabs = [
    { id: 'results', label: 'Results', icon: Terminal },
    { id: 'submissions', label: 'Submissions', icon: History },
    { id: 'custom', label: 'Custom Test', icon: FlaskConical },
  ];

  return (
    <div className="bg-dark-900 rounded-xl border border-slate-800 flex flex-col overflow-hidden h-full">
      <div className="px-3 py-2 border-b border-slate-800 bg-dark-950/60 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium flex items-center gap-1.5 transition-colors ${
                  activeTab === tab.id
                    ? 'bg-emerald-500/15 text-emerald-400'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                <Icon className="w-3 h-3" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {!isDemo && (
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onRun(currentCode)}
              disabled={isBusy}
              leftIcon={running ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
            >
              Run
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => onSubmit(currentCode)}
              disabled={isBusy}
              leftIcon={submitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <Send className="w-3 h-3" />}
            >
              Submit
            </Button>
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        {activeTab === 'results' && (
          <div className="space-y-3">
            {isBusy && (
              <div className="flex items-center gap-3 p-4 rounded-lg bg-dark-950 border border-slate-800">
                <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
                <span className="text-sm text-slate-300">
                  {submitting ? 'Evaluating submission against all test cases…' : 'Running code against public test cases…'}
                </span>
              </div>
            )}

            {displayError && !isBusy && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {displayError}
              </div>
            )}

            {displayResult && !isBusy && (
              <>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <VerdictBadge verdict={displayResult.verdict} />
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span>{displayResult.passedTests}/{displayResult.totalTests} tests passed</span>
                    {displayResult.runtimeMs != null && (
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {typeof displayResult.runtimeMs === 'number' ? `${displayResult.runtimeMs.toFixed(0)}ms` : displayResult.runtimeMs}
                      </span>
                    )}
                  </div>
                </div>

                {lastFailedVerdict && onDebugHelp && (
                  <button
                    onClick={onDebugHelp}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-300 hover:bg-cyan-500/20 transition-colors w-full text-left"
                  >
                    <Bug className="w-4 h-4 shrink-0" />
                    <span>Help Me Debug — Ask the AI Tutor about this result</span>
                  </button>
                )}

                {Array.isArray(displayResult.results || displayResult.publicResults) && (
                  <div className="space-y-2">
                    {(displayResult.results || displayResult.publicResults).map((r, i) => (
                      <TestResultCard key={r.testCaseId || i} result={r} index={i} />
                    ))}
                  </div>
                )}
              </>
            )}

            {!hasResult && !isBusy && !displayError && (
              <div className="text-center py-8 text-slate-500 text-xs space-y-2">
                <Terminal className="w-8 h-8 mx-auto text-slate-700" />
                <p>Run your code or submit a solution to see results here.</p>
                <p className="text-[11px] text-slate-600">Ctrl+Enter to Run · Ctrl+Shift+Enter to Submit</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'submissions' && (
          <div className="space-y-2">
            {loadingHistory && (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 text-slate-500 animate-spin" />
              </div>
            )}

            {!loadingHistory && submissions.length === 0 && (
              <div className="text-center py-8 text-slate-500 text-xs">
                <History className="w-8 h-8 mx-auto text-slate-700 mb-2" />
                <p>No submissions yet.</p>
              </div>
            )}

            {submissions.map((sub) => (
              <div key={sub.id} className="p-3 rounded-lg bg-dark-950 border border-slate-800 flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <VerdictBadge verdict={sub.verdict} size="sm" />
                  <div className="flex items-center gap-3 text-[11px] text-slate-500">
                    <span>{sub.passedTests}/{sub.totalTests} passed</span>
                    {sub.runtimeMs != null && <span>{sub.runtimeMs}ms</span>}
                    <span>{new Date(sub.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'custom' && (
          <CustomTestInput
            onRun={(args) => onRunCustom(currentCode, args)}
            running={running}
            functionName={functionName}
          />
        )}
      </div>
    </div>
  );
}
