import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowUpRight,
  Eye,
  Info,
  MousePointerClick,
  UserCheck,
  Users,
} from 'lucide-react';
import { StatCard } from '../../components/admin/StatCard';
import { useAppData } from '../../contexts/AppDataContext';
import { formatBytes, formatNumber, formatRelativeTime } from '../../utils/format';

export const AdminDashboardPage: React.FC = () => {
  const { users, tools, advertisements, downloads } = useAppData();

  const totalUsers = users.length;
  const activeUsers = users.filter((u) => u.status === 'active').length;
  const totalToolUsage = tools.reduce((acc, t) => acc + t.usageCount, 0);
  const totalImpressions = advertisements.reduce((acc, ad) => acc + ad.impressions, 0);
  const totalClicks = advertisements.reduce((acc, ad) => acc + ad.clicks, 0);
  const ctr = totalImpressions > 0 ? ((totalClicks / totalImpressions) * 100).toFixed(2) : '0.00';

  const topTools = [...tools].sort((a, b) => b.usageCount - a.usageCount).slice(0, 6);
  const maxUsage = topTools[0]?.usageCount || 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Admin Overview
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Platform metrics, ad performance, and tool usage telemetry.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
          <Info className="h-4 w-4 shrink-0" />
          Clearly Labeled Demo Data (Local State)
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="Total Users (Demo)"
          value={formatNumber(totalUsers)}
          subtitle="Registered preview profiles"
          icon={Users}
          accentClass="from-indigo-500 to-blue-600"
        />
        <StatCard
          title="Active Users (Demo)"
          value={formatNumber(activeUsers)}
          subtitle={`${totalUsers - activeUsers} blocked`}
          icon={UserCheck}
          accentClass="from-emerald-500 to-teal-600"
        />
        <StatCard
          title="Total Tool Usage (Demo)"
          value={formatNumber(totalToolUsage)}
          subtitle={`${tools.filter((t) => t.enabled).length} active tools`}
          icon={Activity}
          accentClass="from-purple-500 to-indigo-600"
        />
        <StatCard
          title="Ad Impressions (Demo)"
          value={formatNumber(totalImpressions)}
          subtitle={`${advertisements.filter((a) => a.enabled).length} enabled campaign(s)`}
          icon={Eye}
          accentClass="from-sky-500 to-blue-600"
        />
        <StatCard
          title="Ad Clicks (Demo)"
          value={formatNumber(totalClicks)}
          subtitle={`CTR: ${ctr}%`}
          icon={MousePointerClick}
          accentClass="from-fuchsia-500 to-purple-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Tools Bar List */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Most Used Tools (Demo Telemetry)
            </h2>
            <Link
              to="/admin/tools"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
            >
              Manage Tools <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {topTools.map((tool) => {
              const pct = Math.round((tool.usageCount / maxUsage) * 100);
              return (
                <div key={tool.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-slate-800 dark:text-slate-100">
                      {tool.name}
                    </span>
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {formatNumber(tool.usageCount)} runs
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-100 dark:bg-navy-900 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-brand-purple to-brand-blue"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Recent Download Activity */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Recent Downloads (Demo)
            </h2>
            <Link
              to="/admin/downloads"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
            >
              View all <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {downloads.slice(0, 5).map((dl) => (
              <div key={dl.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                    {dl.fileName}
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 truncate">
                    {dl.toolName} • {dl.userName}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-semibold text-slate-700 dark:text-slate-200 block">
                    {formatBytes(dl.fileSizeBytes)}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatRelativeTime(dl.timestamp)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
