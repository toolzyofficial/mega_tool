import React, { useState } from 'react';
import { Megaphone, Plus, Power, Trash2 } from 'lucide-react';
import { useAppData } from '../../contexts/AppDataContext';
import { FormField, inputClassName } from '../../components/common/FormField';
import { AnnouncementItem } from '../../types';
import { formatRelativeTime } from '../../utils/format';
import { useToast } from '../../contexts/ToastContext';

export const AdminAnnouncementsPage: React.FC = () => {
  const { announcements, setAnnouncements } = useAppData();
  const { showToast } = useToast();
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [type, setType] = useState<'info' | 'success' | 'warning'>('info');

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      showToast('Title and message are required', 'error');
      return;
    }
    const next: AnnouncementItem = {
      id: `ann-${Date.now()}`,
      title: title.trim(),
      message: message.trim(),
      type,
      active: true,
      createdAt: new Date().toISOString(),
    };
    setAnnouncements((prev) => [next, ...prev]);
    setTitle('');
    setMessage('');
    showToast('Announcement published to notification bell', 'success');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
          Announcements
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Broadcast updates to the user notification bell in real time.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAdd}
          className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4 h-fit"
        >
          <h2 className="text-sm font-bold flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-brand-purple" /> Create Announcement
          </h2>

          <FormField label="Title" required>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. New PDF Watermark Tool"
              className={inputClassName}
            />
          </FormField>

          <FormField label="Message" required>
            <textarea
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write announcement details..."
              className={inputClassName}
            />
          </FormField>

          <FormField label="Severity">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as typeof type)}
              className={inputClassName}
            >
              <option value="info">Info</option>
              <option value="success">Feature / Success</option>
              <option value="warning">Notice / Warning</option>
            </select>
          </FormField>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2.5 text-xs sm:text-sm font-semibold text-white"
          >
            <Plus className="h-4 w-4" /> Publish Announcement
          </button>
        </form>

        <div className="lg:col-span-7 space-y-3">
          {announcements.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </span>
                  <span className="rounded-full bg-slate-100 dark:bg-navy-800 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-500">
                    {item.type}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{item.message}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setAnnouncements((prev) =>
                      prev.map((a) => (a.id === item.id ? { ...a, active: !a.active } : a))
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                    item.active
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-slate-200 dark:bg-navy-800 text-slate-500'
                  }`}
                >
                  <Power className="h-3.5 w-3.5" />
                  {item.active ? 'Active' : 'Paused'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAnnouncements((prev) => prev.filter((a) => a.id !== item.id))
                  }
                  aria-label="Delete announcement"
                  className="rounded-xl bg-rose-500/10 p-2 text-rose-500 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
