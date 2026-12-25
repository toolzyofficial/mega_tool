import React, { useMemo, useState } from 'react';
import { Ban, CheckCircle2, ChevronLeft, ChevronRight, Eye, Search } from 'lucide-react';
import { useAppData } from '../../contexts/AppDataContext';
import { DemoUserRecord } from '../../types';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { formatRelativeTime } from '../../utils/format';
import { useToast } from '../../contexts/ToastContext';

const PAGE_SIZE = 5;

export const AdminUsersPage: React.FC = () => {
  const { users, setUsers } = useAppData();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<DemoUserRecord | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        String(u.telegramId).includes(q)
    );
  }, [search, users]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const toggleBlockUser = (user: DemoUserRecord) => {
    const nextStatus = user.status === 'active' ? 'blocked' : 'active';
    setUsers((prev) =>
      prev.map((u) => (u.id === user.id ? { ...u, status: nextStatus } : u))
    );
    if (selectedUser?.id === user.id) {
      setSelectedUser({ ...user, status: nextStatus });
    }
    showToast(
      nextStatus === 'blocked' ? `${user.name} blocked (Demo)` : `${user.name} unblocked (Demo)`,
      nextStatus === 'blocked' ? 'info' : 'success'
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            User Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Search Telegram users, inspect activity, and manage access (Demo Data).
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, @username, ID..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 pl-10 pr-3 py-2 text-xs sm:text-sm focus:border-brand-purple focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No matching users"
          description="Try another name, Telegram username, or Telegram ID."
        />
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 overflow-hidden shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-navy-900 text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-bold">User</th>
                  <th className="px-4 py-3 font-bold">Telegram ID</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 font-bold">Usage</th>
                  <th className="px-4 py-3 font-bold">Last Active</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {paginated.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-navy-900/40">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900 dark:text-white">{u.name}</p>
                      <p className="text-slate-400">@{u.username}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-600 dark:text-slate-300">
                      {u.telegramId}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          u.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                        }`}
                      >
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {u.toolsUsedCount} tools • {u.downloadsCount} downloads
                    </td>
                    <td className="px-4 py-3 text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(u.lastActiveAt)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedUser(u)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 font-semibold hover:bg-slate-100 dark:hover:bg-navy-800"
                        >
                          <Eye className="h-3.5 w-3.5" /> Details
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleBlockUser(u)}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 font-semibold ${
                            u.status === 'active'
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20'
                              : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-500/20'
                          }`}
                        >
                          {u.status === 'active' ? (
                            <>
                              <Ban className="h-3.5 w-3.5" /> Block
                            </>
                          ) : (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Unblock
                            </>
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Responsive User Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {paginated.map((u) => (
              <div
                key={u.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{u.name}</p>
                    <p className="text-xs text-slate-400">
                      @{u.username} • ID {u.telegramId}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      u.status === 'active'
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {u.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{u.toolsUsedCount} tools used</span>
                  <span>{formatRelativeTime(u.lastActiveAt)}</span>
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedUser(u)}
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 py-2 text-xs font-semibold"
                  >
                    Details & Activity
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleBlockUser(u)}
                    className={`flex-1 rounded-xl py-2 text-xs font-semibold ${
                      u.status === 'active'
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                        : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                    }`}
                  >
                    {u.status === 'active' ? 'Block User' : 'Unblock User'}
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              Showing {(currentPage - 1) * PAGE_SIZE + 1}–
              {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} users
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Prev
              </button>
              <span className="font-semibold">
                Page {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold disabled:opacity-40"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </>
      )}

      <Modal
        open={Boolean(selectedUser)}
        onClose={() => setSelectedUser(null)}
        title="User Details & Activity (Demo)"
      >
        {selectedUser && (
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {selectedUser.name}
                </h3>
                <p className="text-slate-400">
                  @{selectedUser.username} • Telegram ID {selectedUser.telegramId}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 font-bold ${
                  selectedUser.status === 'active'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-rose-500/15 text-rose-500'
                }`}
              >
                {selectedUser.status}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3">
                <span className="text-slate-400 block">Joined</span>
                <span className="font-bold">
                  {new Date(selectedUser.joinedAt).toLocaleDateString()}
                </span>
              </div>
              <div className="rounded-xl bg-slate-50 dark:bg-navy-900 p-3">
                <span className="text-slate-400 block">Downloads</span>
                <span className="font-bold">{selectedUser.downloadsCount} files</span>
              </div>
            </div>

            <div>
              <p className="font-bold text-slate-500 uppercase tracking-wider mb-2">
                Recent Tools Activity
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedUser.recentTools.map((t, i) => (
                  <span
                    key={i}
                    className="rounded-lg bg-brand-purple/10 text-brand-purple dark:text-violet-300 px-2.5 py-1 font-semibold"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => toggleBlockUser(selectedUser)}
                className={`rounded-xl px-4 py-2 font-semibold text-white ${
                  selectedUser.status === 'active' ? 'bg-rose-600' : 'bg-emerald-600'
                }`}
              >
                {selectedUser.status === 'active' ? 'Block User' : 'Unblock User'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
