import React from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Clock,
  Lock,
  Moon,
  Palette,
  RefreshCw,
  Shield,
  Star,
  Sun,
  UserCheck,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { useTelegram } from '../../hooks/useTelegram';
import { useAppData } from '../../contexts/AppDataContext';
import { useTheme } from '../../contexts/ThemeContext';
import { formatRelativeTime } from '../../utils/format';

export const ProfilePage: React.FC = () => {
  const { user, isInsideTelegram } = useTelegram();
  const { tools, favorites, recentActivity, settings } = useAppData();
  const { theme, setTheme, themeSource, resetToTelegramOrSystem } = useTheme();

  const favoriteTools = tools.filter((t) => favorites.includes(t.id));
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');
  const initials = `${user.firstName?.[0] ?? 'M'}${user.lastName?.[0] ?? ''}`.toUpperCase();

  return (
    <div className="space-y-6">
      <PageHeader
        title="User Profile"
        subtitle="Your Telegram Mini App identity, preferences, and local privacy overview."
        backTo="/"
        backLabel="Back to Dashboard"
      />

      {/* Telegram Profile Card */}
      <section className="rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          {user.photoUrl ? (
            <img
              src={user.photoUrl}
              alt={fullName}
              className="h-20 w-20 rounded-2xl object-cover ring-4 ring-brand-purple/20"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-purple to-brand-blue text-2xl font-extrabold text-white shadow-md">
              {initials}
            </div>
          )}

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900 dark:text-white truncate">
                {fullName}
              </h2>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isInsideTelegram
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                    : 'bg-amber-500/15 text-amber-600 dark:text-amber-300'
                }`}
              >
                <UserCheck className="h-3 w-3" />
                {isInsideTelegram ? 'Telegram Verified SDK' : 'Browser Preview Profile'}
              </span>
              {user.isPremium && (
                <span className="rounded-full bg-brand-purple/15 px-2.5 py-0.5 text-[11px] font-semibold text-brand-purple dark:text-violet-300">
                  Telegram Premium
                </span>
              )}
            </div>

            <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900/70 px-3 py-2 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block">Username</span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {user.username ? `@${user.username}` : 'Not set'}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900/70 px-3 py-2 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block">Telegram User ID</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                  {user.id}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900/70 px-3 py-2 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Account / Session Date
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-100">
                  {user.accountCreatedAt
                    ? new Date(user.accountCreatedAt).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })
                    : 'Not provided by Telegram'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Theme Preference */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-brand-purple" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Theme Preference</h3>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              Source: {themeSource === 'user-saved' ? 'Saved locally' : themeSource}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition-all ${
                theme === 'dark'
                  ? 'border-brand-purple bg-brand-purple/10 text-brand-purple dark:text-violet-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800'
              }`}
            >
              <Moon className="h-4 w-4" />
              Dark Navy
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold transition-all ${
                theme === 'light'
                  ? 'border-brand-blue bg-brand-blue/10 text-brand-blue'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-navy-800'
              }`}
            >
              <Sun className="h-4 w-4" />
              Light Clean
            </button>
          </div>

          <button
            type="button"
            onClick={resetToTelegramOrSystem}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400 hover:text-brand-purple dark:hover:text-violet-300"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Sync with Telegram / System Theme
          </button>
        </section>

        {/* Privacy Information */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-emerald-500" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Privacy & Security Information
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {settings.privacyPolicyText}
          </p>
          <div className="flex items-center gap-2 rounded-xl bg-emerald-500/10 px-3 py-2 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>Private auth signatures, bot tokens, and initData hashes are never exposed in UI state.</span>
          </div>
        </section>

        {/* Favorite Tools */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Favorite Tools ({favoriteTools.length})
              </h3>
            </div>
            <Link to="/history" className="text-xs font-semibold text-brand-purple dark:text-violet-300">
              Manage
            </Link>
          </div>
          {favoriteTools.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No favorite tools pinned yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {favoriteTools.map((t) => (
                <Link
                  key={t.id}
                  to={t.route}
                  className="rounded-xl border border-slate-200 dark:border-slate-700/70 bg-slate-50 dark:bg-navy-900 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-brand-purple"
                >
                  {t.name}
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Recent Activity */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-brand-blue" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Recent Activity
              </h3>
            </div>
            <Link to="/history" className="text-xs font-semibold text-brand-purple dark:text-violet-300">
              Full history
            </Link>
          </div>
          {recentActivity.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No recent activity recorded.</p>
          ) : (
            <ul className="space-y-2">
              {recentActivity.slice(0, 4).map((act) => (
                <li
                  key={act.id}
                  className="flex items-center justify-between text-xs border-b last:border-0 border-slate-100 dark:border-slate-800 pb-2 last:pb-0"
                >
                  <Link
                    to={act.route}
                    className="font-semibold text-slate-800 dark:text-slate-200 hover:text-brand-purple truncate"
                  >
                    {act.toolName}
                  </Link>
                  <span className="text-slate-400 shrink-0">{formatRelativeTime(act.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
