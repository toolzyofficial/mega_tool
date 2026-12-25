import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell, ShieldCheck, X } from 'lucide-react';
import { MegaToolsLogo } from '../../assets/logo';
import { ThemeToggle } from './ThemeToggle';
import { useAppData } from '../../contexts/AppDataContext';
import { useTelegram } from '../../hooks/useTelegram';
import { formatRelativeTime } from '../../utils/format';

export const Header: React.FC = () => {
  const { settings, announcements } = useAppData();
  const { user } = useTelegram();
  const location = useLocation();
  const [notifOpen, setNotifOpen] = useState(false);

  const activeAnnouncements = announcements.filter((a) => a.active);
  const initials = `${user.firstName?.[0] ?? 'M'}${user.lastName?.[0] ?? ''}`.toUpperCase();

  const navLinks = [
    { label: 'Home', to: '/' },
    { label: 'Categories', to: '/categories' },
    { label: 'History', to: '/history' },
    { label: 'Profile', to: '/profile' },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-navy-950/85 backdrop-blur-xl no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/" className="flex items-center gap-2.5 group focus:outline-none">
            <MegaToolsLogo size="md" colorScheme={settings.logoColor} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                  {settings.appName}
                </span>
                <span className="hidden sm:inline-flex rounded-md bg-brand-purple/10 dark:bg-brand-purple/20 px-1.5 py-0.5 text-[10px] font-semibold text-brand-purple dark:text-violet-300">
                  MINI APP
                </span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                {settings.logoSubtitle}
              </p>
            </div>
          </Link>
        </div>

        {/* Desktop quick nav */}
        <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
          {navLinks.map((item) => {
            const active =
              item.to === '/'
                ? location.pathname === '/'
                : location.pathname.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`rounded-xl px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-brand-purple/10 text-brand-purple dark:bg-brand-purple/20 dark:text-violet-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-navy-800 dark:hover:text-white'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            to="/admin/login"
            className="ml-1 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700/70 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 transition-colors"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-brand-blue" />
            Admin
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          {/* Notification button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              aria-label="Notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-navy-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-700 transition-all active:scale-95"
            >
              <Bell className="h-4 w-4" />
              {activeAnnouncements.length > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-brand-purple ring-2 ring-white dark:ring-navy-800" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 dark:border-slate-700/70 bg-white dark:bg-navy-850 p-3 shadow-2xl animate-scale-in z-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Notifications ({activeAnnouncements.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                {activeAnnouncements.length === 0 ? (
                  <p className="py-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    No active announcements right now.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {activeAnnouncements.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl bg-slate-50 dark:bg-navy-800/80 p-2.5 border border-slate-100 dark:border-slate-700/50"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatRelativeTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                          {item.message}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <ThemeToggle />

          <Link
            to="/profile"
            aria-label="Open user profile"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-navy-800/80 p-1 pr-2.5 hover:bg-slate-100 dark:hover:bg-navy-700 transition-colors"
          >
            {user.photoUrl ? (
              <img
                src={user.photoUrl}
                alt={user.firstName}
                className="h-7 w-7 rounded-lg object-cover"
              />
            ) : (
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-brand-purple to-brand-blue text-xs font-bold text-white">
                {initials}
              </span>
            )}
            <span className="hidden sm:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[90px] truncate">
              {user.firstName}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
};
