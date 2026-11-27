import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, CalendarCheck2, Flame, AlertCircle } from 'lucide-react';
import Badge from '../ui/Badge';

export default function RecommendationCard({ recommendation }) {
  const { problemTitle, problemSlug, difficulty, topic, reason, type } = recommendation;

  const typeConfig = {
    revision_due: {
      badge: 'Due for Review',
      badgeVariant: 'amber',
      icon: CalendarCheck2,
      borderColor: 'border-amber-500/30 bg-amber-500/5',
    },
    topic_weakness: {
      badge: 'Reinforcement',
      badgeVariant: 'red',
      icon: AlertCircle,
      borderColor: 'border-red-500/30 bg-red-500/5',
    },
    next_progression: {
      badge: 'Recommended',
      badgeVariant: 'emerald',
      icon: Sparkles,
      borderColor: 'border-emerald-500/30 bg-emerald-500/5',
    },
  };

  const config = typeConfig[type] || typeConfig.next_progression;
  const Icon = config.icon;

  return (
    <div className={`p-4 rounded-xl border flex flex-col justify-between transition-all hover:border-slate-700 ${config.borderColor}`}>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
            <Icon className="w-3.5 h-3.5" />
            <span>{topic}</span>
          </span>
          <Badge variant={config.badgeVariant} size="sm">
            {config.badge}
          </Badge>
        </div>

        <h4 className="font-bold text-sm text-white">{problemTitle}</h4>
        <p className="text-xs text-slate-400 leading-relaxed">{reason}</p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
        <span className="text-[11px] font-mono text-slate-500 uppercase">{difficulty}</span>
        <Link
          to={`/practice/${problemSlug}`}
          className="text-xs font-medium text-emerald-400 hover:text-emerald-300 flex items-center gap-1 transition-colors"
        >
          <span>Practice Now</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}