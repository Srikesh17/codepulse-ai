import React from 'react';

export default function ConceptTags({ concepts = [] }) {
  if (!concepts || concepts.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5 pt-1">
      {concepts.map((concept, idx) => (
        <span
          key={idx}
          className="px-2 py-0.5 rounded text-[10px] font-mono bg-dark-900 border border-slate-700/70 text-emerald-300"
        >
          #{concept}
        </span>
      ))}
    </div>
  );
}
