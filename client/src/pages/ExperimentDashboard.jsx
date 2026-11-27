import React, { useState, useEffect } from 'react';
import { FlaskConical, CheckCircle2, AlertTriangle, Users, Award, HelpCircle, Loader2 } from 'lucide-react';
import { experimentApi } from '../services/experimentApi';

export default function ExperimentDashboard() {
  const [experiments, setExperiments] = useState([]);
  const [selectedExpId, setSelectedExpId] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    experimentApi.getAvailable()
      .then((data) => {
        if (!cancelled) {
          setExperiments(data);
          if (data.length > 0) {
            setSelectedExpId(data[0].id);
          }
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (!selectedExpId) return;
    let cancelled = false;

    experimentApi.getAdminResults(selectedExpId)
      .then((data) => {
        if (!cancelled) setResults(data);
      })
      .catch(() => {
        if (!cancelled) setResults(null);
      });

    return () => { cancelled = true; };
  }, [selectedExpId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 text-emerald-400 animate-spin" />
      </div>
    );
  }

  const pSoc = results?.participants?.socratic || { assigned: 0, exposed: 0, withdrawn: 0 };
  const pDc = results?.participants?.direct_concept || { assigned: 0, exposed: 0, withdrawn: 0 };
  const primaryComp = results?.primaryMetric?.comparison;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="pb-3 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2.5">
            <FlaskConical className="w-6 h-6 text-indigo-400" />
            <span>Controlled A/B Experimentation Dashboard</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Statistical comparison of Socratic questioning vs Direct-Concept guidance on Day 7 delayed independent recall.
          </p>
        </div>
      </div>

      {experiments.length > 1 && (
        <div className="flex gap-2">
          {experiments.map((e) => (
            <button
              key={e.id}
              onClick={() => setSelectedExpId(e.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${selectedExpId === e.id ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40' : 'bg-dark-900 text-slate-400'}`}
            >
              {e.name}
            </button>
          ))}
        </div>
      )}

      {results && (
        <>
          <div className="p-4 rounded-xl bg-dark-900 border border-slate-800 space-y-2">
            <span className="text-[11px] font-mono text-indigo-400 uppercase font-semibold">Study Hypothesis</span>
            <p className="text-xs text-slate-200 leading-relaxed">{results.experiment?.hypothesis}</p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-900/80 border border-slate-800 text-xs text-slate-400 flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>{results.statusNotes}</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-5 rounded-xl bg-dark-900 border border-emerald-500/30 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-sm">Variant A: Socratic Guidance</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                  Diagnostic Probing
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-dark-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Assigned</span>
                  <span className="text-lg font-bold font-mono text-white">{pSoc.assigned}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-dark-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Exposed</span>
                  <span className="text-lg font-bold font-mono text-white">{pSoc.exposed}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-dark-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Withdrawn</span>
                  <span className="text-lg font-bold font-mono text-slate-400">{pSoc.withdrawn}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1">
                <span className="text-xs text-slate-400">Day 7 Independent Revision Success</span>
                <p className="text-2xl font-bold font-mono text-emerald-400">
                  {primaryComp?.variantA?.rate !== null && primaryComp?.variantA?.rate !== undefined ? `${primaryComp.variantA.rate}%` : '—'}
                </p>
                {primaryComp?.variantA?.ciLower !== null && (
                  <p className="text-[11px] text-slate-500 font-mono">
                    95% CI: [{primaryComp?.variantA?.ciLower}%, {primaryComp?.variantA?.ciUpper}%]
                  </p>
                )}
              </div>
            </div>

            <div className="p-5 rounded-xl bg-dark-900 border border-cyan-500/30 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-sm">Variant B: Direct-Concept</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                  Clear Conceptual Explanation
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-lg bg-dark-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Assigned</span>
                  <span className="text-lg font-bold font-mono text-white">{pDc.assigned}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-dark-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Exposed</span>
                  <span className="text-lg font-bold font-mono text-white">{pDc.exposed}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-dark-950 border border-slate-800">
                  <span className="text-[10px] text-slate-500 uppercase block">Withdrawn</span>
                  <span className="text-lg font-bold font-mono text-slate-400">{pDc.withdrawn}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800 space-y-1">
                <span className="text-xs text-slate-400">Day 7 Independent Revision Success</span>
                <p className="text-2xl font-bold font-mono text-cyan-400">
                  {primaryComp?.variantB?.rate !== null && primaryComp?.variantB?.rate !== undefined ? `${primaryComp.variantB.rate}%` : '—'}
                </p>
                {primaryComp?.variantB?.ciLower !== null && (
                  <p className="text-[11px] text-slate-500 font-mono">
                    95% CI: [{primaryComp?.variantB?.ciLower}%, {primaryComp?.variantB?.ciUpper}%]
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}