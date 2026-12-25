import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Star } from 'lucide-react';
import { ToolItem } from '../../types';
import { ToolIcon } from './ToolIcon';
import { useAppData } from '../../contexts/AppDataContext';

interface ToolCardProps {
  tool: ToolItem;
  compact?: boolean;
}

export const ToolCard: React.FC<ToolCardProps> = ({ tool, compact = false }) => {
  const { favorites, toggleFavorite, recordToolVisit, categories } = useAppData();
  const isFav = favorites.includes(tool.id);
  const category = categories.find((c) => c.id === tool.categoryId);

  return (
    <div className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 dark:border-slate-800/90 bg-white dark:bg-navy-850 p-4 shadow-sm hover:shadow-lg hover:-translate-y-0.5 hover:border-brand-purple/40 dark:hover:border-violet-500/40 transition-all duration-200">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${
              category?.accentGradient ?? 'from-brand-purple to-brand-blue'
            } text-white shadow-sm`}
          >
            <ToolIcon name={tool.iconName} className="h-5 w-5" />
          </div>

          <div className="flex items-center gap-1.5">
            {tool.badge && (
              <span className="rounded-full bg-brand-purple/10 dark:bg-brand-purple/25 px-2 py-0.5 text-[10px] font-bold text-brand-purple dark:text-violet-300">
                {tool.badge}
              </span>
            )}
            <button
              type="button"
              onClick={() => toggleFavorite(tool.id)}
              aria-label={isFav ? `Remove ${tool.name} from favorites` : `Add ${tool.name} to favorites`}
              className={`rounded-lg p-1.5 transition-colors ${
                isFav
                  ? 'text-amber-400 bg-amber-400/10'
                  : 'text-slate-400 hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-navy-800'
              }`}
            >
              <Star className={`h-4 w-4 ${isFav ? 'fill-amber-400' : ''}`} />
            </button>
          </div>
        </div>

        <h3 className="mt-3 text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-brand-purple dark:group-hover:text-violet-300 transition-colors">
          {tool.name}
        </h3>
        {!compact && (
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
            {tool.description}
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800/80">
        <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500 truncate max-w-[130px]">
          {category?.name ?? 'Utility'}
        </span>
        <Link
          to={tool.route}
          onClick={() => recordToolVisit(tool.id, 'Opened from directory')}
          className="inline-flex items-center gap-1 rounded-xl bg-slate-900 dark:bg-gradient-to-r dark:from-brand-purple dark:to-brand-blue px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 active:scale-95 transition-all"
        >
          Open
          <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
        </Link>
      </div>
    </div>
  );
};
