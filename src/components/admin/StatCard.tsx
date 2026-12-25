import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  accentClass?: string;
  badgeText?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  accentClass = 'from-brand-purple to-brand-blue',
  badgeText = 'Demo',
}) => (
  <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 sm:p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div
        className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accentClass} text-white shadow-sm`}
      >
        <Icon className="h-5 w-5" />
      </div>
      <span className="rounded-full bg-slate-100 dark:bg-navy-800 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {badgeText}
      </span>
    </div>
    <p className="mt-3 text-xs font-medium text-slate-500 dark:text-slate-400">{title}</p>
    <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
      {value}
    </p>
    {subtitle && (
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
    )}
  </div>
);
