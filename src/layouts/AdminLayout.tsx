import React, { useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Download,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MonitorPlay,
  Settings,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { useAppData } from '../contexts/AppDataContext';
import { MegaToolsLogo } from '../assets/logo';
import { ThemeToggle } from '../components/common/ThemeToggle';
import { useToast } from '../contexts/ToastContext';

const ADMIN_NAV_ITEMS = [
  { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Users', to: '/admin/users', icon: Users, end: false },
  { label: 'Advertisements', to: '/admin/ads', icon: MonitorPlay, end: false },
  { label: 'Tools Management', to: '/admin/tools', icon: Wrench, end: false },
  { label: 'Analytics', to: '/admin/analytics', icon: BarChart3, end: false },
  { label: 'Download Activity', to: '/admin/downloads', icon: Download, end: false },
  { label: 'Announcements', to: '/admin/announcements', icon: Megaphone, end: false },
  { label: 'Settings', to: '/admin/settings', icon: Settings, end: false },
];

export const AdminLayout: React.FC = () => {
  const { adminSession, logoutAdmin, settings } = useAppData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!adminSession.isAuthenticated) {
    return <Navigate to="/admin/login" replace />;
  }

  const handleLogout = () => {
    logoutAdmin();
    showToast('Signed out of Admin Demo', 'info');
    navigate('/admin/login');
  };

  const renderNavLinks = (onNavigate?: () => void) => (
    <div className="flex flex-col h-full justify-between">
      <div className="space-y-1">
        {ADMIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-navy-800 hover:text-slate-900 dark:hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </div>

      <div className="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <Link
          to="/"
          className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-700/70 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
        >
          <span>Open User App</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-navy-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-navy-900 p-4 sticky top-0 h-screen">
        <div className="flex items-center gap-2.5 px-2 pb-5 mb-4 border-b border-slate-100 dark:border-slate-800">
          <MegaToolsLogo size="md" colorScheme={settings.logoColor} />
          <div className="min-w-0">
            <p className="text-sm font-extrabold tracking-tight truncate">{settings.appName}</p>
            <p className="text-[11px] font-semibold text-brand-purple dark:text-violet-300">
              Admin Console
            </p>
          </div>
        </div>
        {renderNavLinks()}
      </aside>

      {/* Mobile Collapsible Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-slate-950/60 backdrop-blur-sm animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white dark:bg-navy-900 h-full p-4 flex flex-col shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <MegaToolsLogo size="sm" colorScheme={settings.logoColor} />
                <span className="text-sm font-extrabold">{settings.appName} Admin</span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close admin menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-navy-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">
              {renderNavLinks(() => setSidebarOpen(false))}
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/90 bg-white/85 dark:bg-navy-950/85 backdrop-blur-xl px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-800"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                FRONTEND DEMO STATE
              </span>
              <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 truncate">
                Signed in as <strong>{adminSession.username}</strong> • Backend auth pending
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto animate-fade-in">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
