import React from 'react';
import { HelpCircle, ArrowRight, AlertCircle, Bot, User } from 'lucide-react';
import ConceptTags from './ConceptTags';

export default function TutorMessage({ item }) {
  const isStudent = item.sender === 'student';

  if (isStudent) {
    return (
      <div className="flex items-start gap-2 max-w-[85%] ml-auto justify-end">
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-100 shadow-sm space-y-1">
          <p className="whitespace-pre-line leading-relaxed">{item.text}</p>
          {item.timestamp && (
            <div className="text-[10px] text-emerald-400/70 font-mono text-right">{item.timestamp}</div>
          )}
        </div>
        <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
          <User className="w-3.5 h-3.5" />
        </div>
      </div>
    );
  }

  const {
    hint,
    guidingQuestion,
    concepts = [],
    nextAction,
    suspectedIssue,
    hintLevel = 1,
    source,
    timestamp,
  } = item;

  const levelName = hintLevel === 1 ? 'Guided Thinking' : hintLevel === 2 ? 'Concept Direction' : 'Implementation Guidance';

  return (
    <div className="flex items-start gap-2 max-w-[95%]">
      <div className="w-6 h-6 rounded-full bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300 shrink-0 mt-0.5">
        <Bot className="w-3.5 h-3.5" />
      </div>
      <div className="p-3.5 rounded-xl bg-dark-950 border border-emerald-500/20 space-y-2.5 shadow-sm text-xs flex-1">
        <div className="flex items-center justify-between pb-1 border-b border-slate-800/80">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-emerald-400 text-[11px]">Level {hintLevel}: {levelName}</span>
            {source === 'curated_fallback' && (
              <span className="px-1.5 py-0.2 rounded bg-slate-800 text-[9px] font-mono text-slate-400">Curated</span>
            )}
          </div>
          {timestamp && <span className="text-[10px] text-slate-500 font-mono">{timestamp}</span>}
        </div>

        <p className="text-slate-200 leading-relaxed whitespace-pre-line">{hint}</p>

        {guidingQuestion && (
          <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 space-y-1">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-300">
              <HelpCircle className="w-3 h-3 text-emerald-400 shrink-0" />
              <span>Diagnostic Question</span>
            </div>
            <p className="text-emerald-100 text-[11px] leading-relaxed">{guidingQuestion}</p>
          </div>
        )}

        {suspectedIssue && (
          <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200 flex items-start gap-1.5">
            <AlertCircle className="w-3 h-3 text-amber-400 shrink-0 mt-0.5" />
            <span><strong>Suspected Issue:</strong> {suspectedIssue}</span>
          </div>
        )}

        {nextAction && (
          <div className="flex items-start gap-1.5 text-[11px] text-slate-300 pt-0.5">
            <ArrowRight className="w-3 h-3 text-emerald-400 shrink-0 mt-0.5" />
            <span><strong>Suggested Next Step:</strong> {nextAction}</span>
          </div>
        )}

        <ConceptTags concepts={concepts} />
      </div>
    </div>
  );
}
