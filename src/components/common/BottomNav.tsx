import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Grid2x2, History, Home, User } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const location = useLocation();

  const items = [
    { label: 'Home', to: '/', icon: Home, matchExact: true },
    { label: 'Categories', to: '/categories', icon: Grid2x2, matchExact: false },
    { label: 'History', to: '/history', icon: History, matchExact: false },
    { label: 'Profile', to: '/profile', icon: User, matchExact: false },
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-slate-200/90 dark:border-slate-800/90 bg-white/95 dark:bg-navy-950/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] no-print"
    >
      <div className="grid grid-cols-4 px-2 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = item.matchExact
            ? location.pathname === item.to
            : location.pathname.startsWith(item.to);

          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-all active:scale-95 ${
                isActive
                  ? 'text-brand-purple dark:text-violet-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              <div
                className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                  isActive ? 'bg-brand-purple/12 dark:bg-brand-purple/25' : ''
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
