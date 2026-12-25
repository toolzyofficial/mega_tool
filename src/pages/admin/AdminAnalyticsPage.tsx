import React from 'react';
import { BarChart3, Info, TrendingUp } from 'lucide-react';
import { useAppData } from '../../contexts/AppDataContext';
import { formatNumber } from '../../utils/format';

export const AdminAnalyticsPage: React.FC = () => {
  const { categories, tools, advertisements } = useAppData();

  const categoryUsage = categories.map((cat) => {
    const catTools = tools.filter((t) => t.categoryId === cat.id);
    const total = catTools.reduce((sum, t) => sum + t.usageCount, 0);
    return { cat, total, count: catTools.length };
  });

  const maxCatUsage = Math.max(1, ...categoryUsage.map((c) => c.total));

  const weeklySeries = [
    { day: 'Mon', visits: 1240 },
    { day: 'Tue', visits: 1580 },
    { day: 'Wed', visits: 1490 },
    { day: 'Thu', visits: 1860 },
    { day: 'Fri', visits: 2140 },
    { day: 'Sat', visits: 1790 },
    { day: 'Sun', visits: 1620 },
  ];
  const maxWeek = Math.max(...weeklySeries.map((d) => d.visits));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Category engagement, daily volume trends, and ad CTR breakdown (Demo Data).
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <Info className="h-3.5 w-3.5" /> Demo Analytics
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-purple" /> Weekly Tool Sessions (Demo)
          </h2>
          <div className="h-52 flex items-end justify-between gap-2 pt-4">
            {weeklySeries.map((item) => {
              const hPct = Math.round((item.visits / maxWeek) * 100);
              return (
                <div key={item.day} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-mono text-slate-400">{item.visits}</span>
                  <div className="w-full max-w-[40px] rounded-t-xl bg-gradient-to-t from-brand-purple to-brand-blue transition-all" style={{ height: `${hPct}%` }} />
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{item.day}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <h2 className="text-sm font-bold flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-brand-blue" /> Usage by Category (Demo)
          </h2>
          <div className="space-y-3">
            {categoryUsage.map(({ cat, total, count }) => (
              <div key={cat.id} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold">
                    {cat.name} <span className="text-slate-400">({count} tools)</span>
                  </span>
                  <span className="font-mono text-slate-500">{formatNumber(total)}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-100 dark:bg-navy-900 overflow-hidden">
                  <div
                    className={`h-full rounded-full bg-gradient-to-r ${cat.accentGradient}`}
                    style={{ width: `${Math.round((total / maxCatUsage) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-3">
        <h2 className="text-sm font-bold">Campaign Performance Summary</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-4">
            <span className="text-slate-400 block">Total Campaigns</span>
            <span className="text-xl font-extrabold">{advertisements.length}</span>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-4">
            <span className="text-slate-400 block">Total Impressions</span>
            <span className="text-xl font-extrabold">
              {formatNumber(advertisements.reduce((a, b) => a + b.impressions, 0))}
            </span>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-4">
            <span className="text-slate-400 block">Total Clicks</span>
            <span className="text-xl font-extrabold">
              {formatNumber(advertisements.reduce((a, b) => a + b.clicks, 0))}
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
