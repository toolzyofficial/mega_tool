import React, { useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useAppData } from '../../contexts/AppDataContext';
import { formatBytes, formatRelativeTime } from '../../utils/format';
import { EmptyState } from '../../components/common/EmptyState';

export const AdminDownloadsPage: React.FC = () => {
  const { downloads } = useAppData();
  const [search, setSearch] = useState('');

  const filtered = downloads.filter((d) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      d.fileName.toLowerCase().includes(q) ||
      d.toolName.toLowerCase().includes(q) ||
      d.userName.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Download Activity
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tracks demo exports and live downloads triggered from your current session.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by file, tool, user..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 pl-10 pr-3 py-2 text-xs sm:text-sm focus:border-brand-purple focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No download logs match your filter"
          description="Try clearing the search query or export a file using any tool."
          icon={<Download className="h-6 w-6" />}
        />
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-navy-900 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-bold">File Name</th>
                  <th className="px-4 py-3 font-bold">Tool</th>
                  <th className="px-4 py-3 font-bold">User</th>
                  <th className="px-4 py-3 font-bold">Format</th>
                  <th className="px-4 py-3 font-bold">Size</th>
                  <th className="px-4 py-3 font-bold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filtered.map((dl) => (
                  <tr key={dl.id} className="hover:bg-slate-50/60 dark:hover:bg-navy-900/40">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {dl.fileName}
                    </td>
                    <td className="px-4 py-3">{dl.toolName}</td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">{dl.userName}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-brand-purple/10 px-2 py-0.5 text-[10px] font-bold text-brand-purple dark:text-violet-300">
                        {dl.format}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono">{formatBytes(dl.fileSizeBytes)}</td>
                    <td className="px-4 py-3 text-slate-400">{formatRelativeTime(dl.timestamp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
