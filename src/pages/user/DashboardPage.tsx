import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { AdBanner } from '../../components/common/AdBanner';
import { ToolCard } from '../../components/common/ToolCard';
import { ToolIcon } from '../../components/common/ToolIcon';
import { EmptyState } from '../../components/common/EmptyState';
import { useAppData } from '../../contexts/AppDataContext';
import { useTelegram } from '../../hooks/useTelegram';
import { ToolCategoryId } from '../../types';
import { formatRelativeTime } from '../../utils/format';

export const DashboardPage: React.FC = () => {
  const { categories, tools, favorites, recentActivity, recordToolVisit } = useAppData();
  const { user, isInsideTelegram } = useTelegram();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ToolCategoryId | 'all'>('all');

  const enabledTools = useMemo(
    () => tools.filter((t) => t.enabled).sort((a, b) => a.order - b.order),
    [tools]
  );

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.order - b.order),
    [categories]
  );

  const categoryNameMap = useMemo(() => {
    const map = new Map<string, string>();
    categories.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [categories]);

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enabledTools.filter((tool) => {
      const matchesCat = selectedCategory === 'all' || tool.categoryId === selectedCategory;
      if (!matchesCat) return false;
      if (!q) return true;
      const catName = categoryNameMap.get(tool.categoryId)?.toLowerCase() ?? '';
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        catName.includes(q)
      );
    });
  }, [enabledTools, selectedCategory, searchQuery, categoryNameMap]);

  const favoriteToolObjects = useMemo(
    () => enabledTools.filter((t) => favorites.includes(t.id)),
    [enabledTools, favorites]
  );

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(' ');

  return (
    <div className="space-y-6">
      {/* Top Sponsored Advertisement Banner */}
      <AdBanner />

      {/* Welcome Hero Section */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 dark:border-slate-800/90 bg-gradient-to-br from-white via-slate-50 to-indigo-50/70 dark:from-navy-850 dark:via-navy-900 dark:to-indigo-950/60 p-5 sm:p-7 shadow-sm">
        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-brand-purple/10 dark:bg-brand-purple/25 px-3 py-1 text-xs font-semibold text-brand-purple dark:text-violet-300">
              <Sparkles className="h-3.5 w-3.5" />
              {isInsideTelegram ? 'Connected via Telegram Mini App' : 'Telegram Mini App Workspace'}
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Welcome back, {displayName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
              Your all-in-one toolkit for resumes, client-side PDF editing, image optimization,
              scientific calculators, and unit conversions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/resume"
              onClick={() => recordToolVisit('resume-builder', 'Launched from hero')}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-brand-purple/20 hover:opacity-95 active:scale-95 transition-all"
            >
              Build Resume
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/calculators"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-800 px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-navy-700 transition-colors"
            >
              Calculators
            </Link>
          </div>
        </div>
      </section>

      {/* Search Bar */}
      <section aria-label="Search tools">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search all tools by name, feature, or category (e.g. Merge PDF, BMI, Crop)..."
            aria-label="Search all tools by name or category"
            className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 pl-11 pr-10 py-3.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 shadow-sm focus:border-brand-purple focus:outline-none focus:ring-2 focus:ring-brand-purple/20 transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </section>

      {/* Recent & Favorite Tools Row */}
      {!searchQuery && selectedCategory === 'all' && (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recently Opened Tools */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-blue" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Recently Opened
                </h2>
              </div>
              <Link
                to="/history"
                className="text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
              >
                View all
              </Link>
            </div>
            {recentActivity.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Tools you open will appear here for quick access.
              </p>
            ) : (
              <div className="space-y-2">
                {recentActivity.slice(0, 3).map((item) => (
                  <Link
                    key={item.id}
                    to={item.route}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/60 px-3 py-2.5 hover:border-brand-purple/40 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {item.toolName}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.actionSummary || categoryNameMap.get(item.categoryId)}
                      </p>
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      {formatRelativeTime(item.timestamp)}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Favorite Tools */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                  Favorite Tools
                </h2>
              </div>
              <Link
                to="/history"
                className="text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
              >
                Manage
              </Link>
            </div>
            {favoriteToolObjects.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                Tap the star icon on any tool card to pin it here.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {favoriteToolObjects.slice(0, 4).map((tool) => (
                  <Link
                    key={tool.id}
                    to={tool.route}
                    onClick={() => recordToolVisit(tool.id, 'Opened from Favorites')}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/60 px-3 py-2.5 hover:border-brand-purple/40 transition-colors"
                  >
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-purple/10 dark:bg-brand-purple/25 text-brand-purple dark:text-violet-300">
                      <ToolIcon name={tool.iconName} className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {tool.name}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                        {categoryNameMap.get(tool.categoryId)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Tool Categories */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
            Tool Categories
          </h2>
          <Link
            to="/categories"
            className="text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
          >
            Explore all {sortedCategories.length} categories
          </Link>
        </div>

        {/* Category Filter Pills + Directory Shortcuts */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
              selectedCategory === 'all'
                ? 'bg-slate-900 dark:bg-gradient-to-r dark:from-brand-purple dark:to-brand-blue text-white shadow-sm'
                : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800'
            }`}
          >
            All ({enabledTools.length})
          </button>
          {sortedCategories.map((cat) => {
            const active = selectedCategory === cat.id;
            const count = enabledTools.filter((t) => t.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`inline-flex items-center gap-1.5 shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-slate-900 dark:bg-gradient-to-r dark:from-brand-purple dark:to-brand-blue text-white shadow-sm'
                    : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800'
                }`}
              >
                <ToolIcon name={cat.iconName} className="h-3.5 w-3.5" />
                <span>{cat.name}</span>
                <span className="opacity-65">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Category Shortcut Cards */}
        {!searchQuery && selectedCategory === 'all' && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-1">
            {sortedCategories.map((cat) => (
              <Link
                key={cat.id}
                to={cat.route}
                className="group rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-3.5 hover:border-brand-purple/40 hover:-translate-y-0.5 hover:shadow-md transition-all"
              >
                <div
                  className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${cat.accentGradient} text-white shadow-sm`}
                >
                  <ToolIcon name={cat.iconName} className="h-4 w-4" />
                </div>
                <h3 className="mt-2.5 text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-brand-purple dark:group-hover:text-violet-300 transition-colors">
                  {cat.name}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  {cat.description}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Tool Cards Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
            {selectedCategory === 'all'
              ? searchQuery
                ? `Search Results (${filteredTools.length})`
                : `All Tools (${filteredTools.length})`
              : `${categoryNameMap.get(selectedCategory)} (${filteredTools.length})`}
          </h2>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
            >
              Show all categories
            </button>
          )}
        </div>

        {filteredTools.length === 0 ? (
          <EmptyState
            title="No matching tools found"
            description="Try a different keyword or reset the category filter to view all tools."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="rounded-xl bg-brand-purple px-4 py-2 text-xs font-semibold text-white hover:opacity-95"
              >
                Reset filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
