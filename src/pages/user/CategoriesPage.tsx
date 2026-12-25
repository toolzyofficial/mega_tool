import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { ToolIcon } from '../../components/common/ToolIcon';
import { ToolCard } from '../../components/common/ToolCard';
import { useAppData } from '../../contexts/AppDataContext';
import { ToolCategoryId } from '../../types';

export const CategoriesPage: React.FC = () => {
  const { categories, tools } = useAppData();
  const [activeCat, setActiveCat] = useState<ToolCategoryId | 'all'>('all');

  const sortedCategories = [...categories].sort((a, b) => a.order - b.order);
  const enabledTools = tools.filter((t) => t.enabled).sort((a, b) => a.order - b.order);

  const visibleCategories =
    activeCat === 'all' ? sortedCategories : sortedCategories.filter((c) => c.id === activeCat);

  return (
    <div className="space-y-6">
      <PageHeader
        title="All Tool Categories"
        subtitle={`Browse all ${sortedCategories.length} specialized tool suites in MEGA TOOLS.`}
        backTo="/"
        backLabel="Back to Dashboard"
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveCat('all')}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
            activeCat === 'all'
              ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
              : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300'
          }`}
        >
          All Categories
        </button>
        {sortedCategories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setActiveCat(cat.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
              activeCat === cat.id
                ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300'
            }`}
          >
            <ToolIcon name={cat.iconName} className="h-3.5 w-3.5" />
            {cat.name}
          </button>
        ))}
      </div>

      <div className="space-y-8">
        {visibleCategories.map((cat) => {
          const catTools = enabledTools.filter((t) => t.categoryId === cat.id);
          return (
            <section key={cat.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${cat.accentGradient} text-white`}
                  >
                    <ToolIcon name={cat.iconName} className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      {cat.name}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{cat.description}</p>
                  </div>
                </div>
                <Link
                  to={cat.route}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 dark:bg-navy-800 px-3 py-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-brand-purple hover:text-white transition-colors"
                >
                  Open Suite <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              {catTools.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {catTools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
};
