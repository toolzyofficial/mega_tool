import React from 'react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  action,
}) => (
  <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/70 bg-slate-50/70 dark:bg-navy-900/40 px-6 py-10 text-center">
    <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-200/70 dark:bg-navy-800 text-slate-500 dark:text-slate-400">
      {icon ?? <Inbox className="h-6 w-6" />}
    </div>
    <h3 className="mt-3 text-sm font-bold text-slate-900 dark:text-white">{title}</h3>
    <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
      {description}
    </p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
