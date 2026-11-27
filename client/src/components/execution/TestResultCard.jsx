import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import VerdictBadge from '../submissions/VerdictBadge';

export default function TestResultCard({ result, index }) {
  if (!result) return null;

  const isPublic = result.visibility === 'public';

  return (
    <div className={`p-3 rounded-lg border text-xs ${
      result.passed
        ? 'bg-emerald-500/5 border-emerald-500/20'
        : 'bg-red-500/5 border-red-500/20'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {result.passed
            ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            : <XCircle className="w-3.5 h-3.5 text-red-400" />}
          <span className="font-medium text-slate-200">
            {isPublic ? `Test Case ${index + 1}` : `Hidden Test ${index + 1}`}
          </span>
        </div>
        <VerdictBadge verdict={result.verdict} size="sm" />
      </div>

      {isPublic && (
        <div className="space-y-1.5 font-mono text-[11px]">
          {result.input && (
            <div className="flex gap-2">
              <span className="text-slate-500 shrink-0">Input:</span>
              <span className="text-slate-300 break-all">{JSON.stringify(result.input?.args || result.input)}</span>
            </div>
          )}
          {result.expected !== undefined && (
            <div className="flex gap-2">
              <span className="text-slate-500 shrink-0">Expected:</span>
              <span className="text-emerald-300 break-all">{JSON.stringify(result.expected)}</span>
            </div>
          )}
          {result.actual !== undefined && (
            <div className="flex gap-2">
              <span className="text-slate-500 shrink-0">Actual:</span>
              <span className={`break-all ${result.passed ? 'text-emerald-300' : 'text-red-300'}`}>{JSON.stringify(result.actual)}</span>
            </div>
          )}
          {result.stdout && (
            <div className="flex gap-2">
              <span className="text-slate-500 shrink-0">stdout:</span>
              <span className="text-slate-400 break-all">{result.stdout}</span>
            </div>
          )}
          {result.stderr && !result.passed && (
            <div className="mt-1 p-2 rounded bg-red-500/10 text-red-300 break-all">
              {result.stderr}
            </div>
          )}
        </div>
      )}

      {!isPublic && !result.passed && (
        <p className="text-slate-500 text-[11px] mt-1">Hidden test case details are not shown.</p>
      )}
    </div>
  );
}
