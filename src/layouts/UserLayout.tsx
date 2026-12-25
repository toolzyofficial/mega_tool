import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { AlertTriangle, Megaphone, ShieldCheck } from 'lucide-react';
import { Header } from '../components/common/Header';
import { BottomNav } from '../components/common/BottomNav';
import { useAppData } from '../contexts/AppDataContext';
import { MegaToolsLogo } from '../assets/logo';

export const UserLayout: React.FC = () => {
  const { settings } = useAppData();

  if (settings.maintenanceMode) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-navy-950 flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-8 text-center shadow-xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500">
              <AlertTriangle className="h-7 w-7" />
            </div>
            <div className="mt-4 flex justify-center">
              <MegaToolsLogo size="sm" colorScheme={settings.logoColor} />
            </div>
            <h1 className="mt-4 text-xl font-extrabold text-slate-900 dark:text-white">
              Scheduled Maintenance
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              {settings.maintenanceMessage}
            </p>
            <Link
              to="/admin/login"
              className="mt-6 inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              <ShieldCheck className="h-4 w-4 text-brand-purple" />
              Admin Portal
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50/70 dark:bg-navy-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Header />

      {settings.announcementBannerEnabled && settings.announcementBannerText.trim() && (
        <div className="bg-gradient-to-r from-brand-purple/10 via-brand-blue/10 to-brand-purple/10 dark:from-brand-purple/20 dark:via-brand-blue/15 dark:to-brand-purple/20 border-b border-brand-purple/15 px-4 py-2 no-print">
          <div className="mx-auto max-w-7xl flex items-center justify-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200">
            <Megaphone className="h-3.5 w-3.5 text-brand-purple dark:text-violet-300 shrink-0" />
            <span className="truncate">{settings.announcementBannerText}</span>
          </div>
        </div>
      )}

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-5 pb-24 sm:px-6 md:pb-10 animate-fade-in">
        <Outlet />
      </main>

      <BottomNav />
    </div>
  );
};
