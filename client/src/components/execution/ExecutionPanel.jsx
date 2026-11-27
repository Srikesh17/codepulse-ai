import React, { useState, useEffect } from 'react';
import { Play, Send, Loader2, Clock, Bug, Terminal, CheckCircle2, XCircle, Code2, Layers } from 'lucide-react';
import Button from '../ui/Button';
import VerdictBadge from '../submissions/VerdictBadge';
import TestResultCard from './TestResultCard';

export default function ExecutionPanel({
  running,
  runResult,
  runError,
  submitting,
  submitResult,
  submitError,
  onRun,
  onSubmit,
  onRunCustom,
  onDebugHelp,
  currentCode,
  functionName,
  examples = [],
  isDemo,
}) {  const [activeMainTab, setActiveMainTab] = useState('testcase');
  const [selectedCaseIdx, setSelectedCaseIdx] = useState(0);
  const [customInput, setCustomInput] = useState('');
  const [customError, setCustomError] = useState(null);

  const isBusy = running || submitting;
  const displayResult = submitResult || runResult;
  const displayError = submitError || runError;

  useEffect(() => {
    if (displayResult || displayError) {
      setActiveMainTab('result');
    }
  }, [displayResult, displayError]);

  const defaultCases = examples.length > 0 ? examples : [
    { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]' },
    { input: 'nums = [3,2,4], target = 6', output: '[1,2]' },
    { input: 'nums = [3,3], target = 6', output: '[0,1]' },
  ];

  const handleRunCustom = () => {
    setCustomError(null);
    try {
      const args = JSON.parse(`[${customInput}]`);
      onRunCustom(currentCode, args);
      setActiveMainTab('result');
    } catch {
      setCustomError('Invalid JSON format. Provide comma-separated argument values.');
    }
  };

  const resultsList = displayResult?.results || displayResult?.publicResults || [];
  const lastFailedVerdict = displayResult && displayResult.verdict !== 'Accepted';

  return (
    <div className="bg-dark-900 border border-slate-800 rounded-xl flex flex-col h-full overflow-hidden shadow-lg">
      <div className="px-3 py-2 border-b border-slate-800 bg-dark-950/80 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setActiveMainTab('testcase')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              activeMainTab === 'testcase'
                ? 'bg-slate-800 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-slate-400" />
            <span>Testcase</span>
          </button>
          <button
            onClick={() => setActiveMainTab('result')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              activeMainTab === 'result'
                ? 'bg-slate-800 text-white font-semibold'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5 text-slate-400" />
            <span>Test Result</span>
            {displayResult && (
              <span className={`w-2 h-2 rounded-full ${displayResult.verdict === 'Accepted' ? 'bg-emerald-400' : 'bg-red-400'}`} />
            )}
          </button>
        </div>

        {displayResult && !isBusy && (
          <div className="flex items-center gap-3 text-[11px] text-slate-400">
            <span>{displayResult.passedTests}/{displayResult.totalTests} Passed</span>
            {displayResult.runtimeMs != null && (
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3 text-slate-500" />
                {typeof displayResult.runtimeMs === 'number' ? `${displayResult.runtimeMs.toFixed(0)}ms` : displayResult.runtimeMs}
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 min-h-0 bg-dark-950/40">
        {activeMainTab === 'testcase' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {defaultCases.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedCaseIdx(idx)}
                  className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                    selectedCaseIdx === idx
                      ? 'bg-slate-800 text-emerald-400 font-semibold border border-slate-700'
                      : 'text-slate-400 hover:text-slate-300 bg-dark-900/60'
                  }`}
                >
                  Case {idx + 1}
                </button>
              ))}
              <button
                onClick={() => setSelectedCaseIdx('custom')}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  selectedCaseIdx === 'custom'
                    ? 'bg-slate-800 text-cyan-400 font-semibold border border-slate-700'
                    : 'text-slate-400 hover:text-slate-300 bg-dark-900/60'
                }`}
              >
                + Custom
              </button>
            </div>

            {selectedCaseIdx !== 'custom' ? (
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 uppercase font-mono">Input:</span>
                  <div className="mt-1 p-2.5 rounded-lg bg-dark-950 border border-slate-800 font-mono text-emerald-300 text-xs whitespace-pre-wrap">
                    {defaultCases[selectedCaseIdx]?.input || ''}
                  </div>
                </div>
                {defaultCases[selectedCaseIdx]?.output && (
                  <div>
                    <span className="text-[11px] font-semibold text-slate-500 uppercase font-mono">Expected Output:</span>
                    <div className="mt-1 p-2.5 rounded-lg bg-dark-950 border border-slate-800 font-mono text-cyan-300 text-xs">
                      {defaultCases[selectedCaseIdx]?.output}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <span className="text-[11px] font-semibold text-slate-400 uppercase font-mono">Custom Input Arguments:</span>
                <textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder='e.g. [2, 7, 11, 15], 9'
                  rows={3}
                  className="w-full px-3 py-2 bg-dark-950 border border-slate-700 rounded-lg text-xs text-slate-200 font-mono placeholder-slate-600 focus:outline-none focus:border-emerald-500 resize-none"
                />
                {customError && <p className="text-[11px] text-red-400">{customError}</p>}
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleRunCustom}
                  disabled={isBusy || !customInput.trim()}
                  leftIcon={running ? <Loader2 className="w-3 h-3 animate-spin" /> : <Play className="w-3 h-3" />}
                >
                  Run Custom Input
                </Button>
              </div>
            )}
          </div>
        )}

        {activeMainTab === 'result' && (
          <div className="space-y-3">
            {isBusy && (
              <div className="flex items-center gap-3 p-4 rounded-lg bg-dark-950 border border-slate-800">
                <Loader2 className="w-5 h-5 text-emerald-400 animate-spin" />
                <span className="text-xs text-slate-300">
                  {submitting ? 'Running solution against all test cases (including hidden)…' : 'Executing code against public test cases…'}
                </span>
              </div>
            )}

            {displayError && !isBusy && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-300">
                {displayError}
              </div>
            )}

            {displayResult && !isBusy && (
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <VerdictBadge verdict={displayResult.verdict} />
                  <div className="flex items-center gap-3 text-xs text-slate-400">
                    <span>{displayResult.passedTests}/{displayResult.totalTests} Testcases Passed</span>
                  </div>
                </div>

                {lastFailedVerdict && onDebugHelp && (
                  <button
                    onClick={onDebugHelp}
                    className="flex items-center gap-2 px-3 py-2 rounded-lg bg-cyan-500/10 border border-cyan-500/30 text-xs text-cyan-300 hover:bg-cyan-500/20 transition-colors w-full text-left"
                  >
                    <Bug className="w-4 h-4 shrink-0 text-cyan-400" />
                    <span>Ask AI Tutor to Explain this Error</span>
                  </button>
                )}

                {resultsList.length > 0 && (
                  <div className="space-y-2">
                    {resultsList.map((r, i) => (
                      <TestResultCard key={r.testCaseId || i} result={r} index={i} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {!displayResult && !isBusy && !displayError && (
              <div className="text-center py-8 text-slate-500 text-xs space-y-2">
                <Terminal className="w-7 h-7 mx-auto text-slate-600" />
                <p>Run your code or submit a solution to inspect execution output.</p>
                <p className="text-[11px] text-slate-600">Ctrl+Enter to Run · Ctrl+Shift+Enter to Submit</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-3.5 py-2.5 border-t border-slate-800 bg-dark-950 flex items-center justify-between gap-3 shrink-0">
        {isDemo ? (
          <div className="flex-1 text-center text-xs text-slate-400 py-1">
            <span className="text-amber-400 font-medium">Sign in</span> to run code and submit solutions
          </div>
        ) : (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onRun(currentCode)}
              disabled={isBusy}
              leftIcon={running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
            >
              <span>Run</span>
              <span className="hidden sm:inline text-[10px] text-slate-500 font-mono ml-1">Ctrl+Enter</span>
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={() => onSubmit(currentCode)}
              disabled={isBusy}
              leftIcon={submitting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
              className="shadow-glow-emerald"
            >
              <span>Submit</span>
              <span className="hidden sm:inline text-[10px] text-emerald-200 font-mono ml-1">Ctrl+Shift+Enter</span>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}