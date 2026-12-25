import React from 'react';

export const SkeletonLoader: React.FC<{ count?: number; className?: string }> = ({
  count = 3,
  className = '',
}) => (
  <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 ${className}`}>
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="animate-pulse rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 space-y-3"
      >
        <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-navy-700" />
        <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-navy-700" />
        <div className="h-3 w-full rounded bg-slate-100 dark:bg-navy-800" />
        <div className="h-3 w-4/5 rounded bg-slate-100 dark:bg-navy-800" />
      </div>
    ))}
  </div>
);
