import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Star, Trash2, ArrowUpRight } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { ToolCard } from '../../components/common/ToolCard';
import { useAppData } from '../../contexts/AppDataContext';
import { formatRelativeTime } from '../../utils/format';
import { useToast } from '../../contexts/ToastContext';

export const HistoryPage: React.FC = () => {
  const { recentActivity, clearHistory, tools, favorites } = useAppData();
  const { showToast } = useToast();

  const favoriteTools = tools.filter((t) => t.enabled && favorites.includes(t.id));

  return (
    <div className="space-y-8">
      <PageHeader
        title="Activity & Favorites"
        subtitle="Quickly jump back into your recently opened tools and pinned favorites."
        backTo="/"
        backLabel="Back to Dashboard"
        rightSlot={
          recentActivity.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                clearHistory();
                showToast('Recent activity cleared', 'info');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 dark:border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-500/20"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear History
            </button>
          ) : undefined
        }
      />

      {/* Favorite Tools */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Favorite Tools ({favoriteTools.length})
          </h2>
        </div>

        {favoriteTools.length === 0 ? (
          <EmptyState
            title="No favorites pinned yet"
            description="Star any tool from the dashboard or categories to keep it pinned here."
            icon={<Star className="h-6 w-6" />}
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {favoriteTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </section>

      {/* Recent Activity */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-brand-blue" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Recent Activity ({recentActivity.length})
          </h2>
        </div>

        {recentActivity.length === 0 ? (
          <EmptyState
            title="No recent activity"
            description="Your tool sessions and calculations will be logged locally here."
            icon={<Clock className="h-6 w-6" />}
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 overflow-hidden">
            {recentActivity.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-4 px-4 py-3.5 hover:bg-slate-50 dark:hover:bg-navy-800/60 transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {item.toolName}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {item.actionSummary || 'Opened tool'} • {formatRelativeTime(item.timestamp)}
                  </p>
                </div>
                <Link
                  to={item.route}
                  className="inline-flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-navy-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-brand-purple hover:text-white transition-colors shrink-0"
                >
                  Open <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
