import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { useAppData } from '../../contexts/AppDataContext';
import { useTheme } from '../../contexts/ThemeContext';
import { FormField, inputClassName } from '../../components/common/FormField';
import { MegaToolsLogo } from '../../assets/logo';
import { AppSettings } from '../../types';
import { useToast } from '../../contexts/ToastContext';

export const AdminSettingsPage: React.FC = () => {
  const { settings, setSettings } = useAppData();
  const { setTheme, resetToTelegramOrSystem } = useTheme();
  const { showToast } = useToast();
  const [draft, setDraft] = useState<AppSettings>(settings);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSettings(draft);
    if (draft.defaultTheme === 'dark' || draft.defaultTheme === 'light') {
      setTheme(draft.defaultTheme);
    } else {
      resetToTelegramOrSystem();
    }
    showToast('App settings saved locally', 'success');
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            App Settings
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Configure branding, theme defaults, maintenance mode, announcements, upload limits, and policies.
          </p>
        </div>

        <button
          type="submit"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95"
        >
          <Save className="h-4 w-4" /> Save Settings
        </button>
      </div>

      {/* Branding & Logo */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          App Name & Logo Settings
        </h2>
        <div className="flex items-center gap-4 rounded-xl bg-slate-50 dark:bg-navy-900 p-3.5 border border-slate-100 dark:border-slate-800">
          <MegaToolsLogo size="lg" colorScheme={draft.logoColor} />
          <div>
            <p className="text-sm font-extrabold">{draft.appName || 'MEGA TOOLS'}</p>
            <p className="text-xs text-slate-400">{draft.logoSubtitle}</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="App Name">
            <input
              type="text"
              value={draft.appName}
              onChange={(e) => setDraft({ ...draft, appName: e.target.value })}
              className={inputClassName}
            />
          </FormField>
          <FormField label="Logo Subtitle">
            <input
              type="text"
              value={draft.logoSubtitle}
              onChange={(e) => setDraft({ ...draft, logoSubtitle: e.target.value })}
              className={inputClassName}
            />
          </FormField>
          <FormField label="Logo Accent Scheme">
            <select
              value={draft.logoColor}
              onChange={(e) =>
                setDraft({ ...draft, logoColor: e.target.value as AppSettings['logoColor'] })
              }
              className={inputClassName}
            >
              <option value="purple-blue">Purple → Blue (Default)</option>
              <option value="indigo-cyan">Indigo → Cyan</option>
              <option value="emerald-blue">Emerald → Blue</option>
            </select>
          </FormField>
        </div>
      </section>

      {/* Theme & Maintenance */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Theme & Maintenance Mode
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Default Theme Behavior">
            <select
              value={draft.defaultTheme}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  defaultTheme: e.target.value as AppSettings['defaultTheme'],
                })
              }
              className={inputClassName}
            >
              <option value="system">Respect Telegram / System Theme</option>
              <option value="dark">Force Dark Navy Theme</option>
              <option value="light">Force Light Clean Theme</option>
            </select>
          </FormField>

          <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3">
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">Maintenance Mode</p>
              <p className="text-[11px] text-slate-400">
                Pauses user dashboard and shows maintenance notice
              </p>
            </div>
            <input
              type="checkbox"
              checked={draft.maintenanceMode}
              onChange={(e) => setDraft({ ...draft, maintenanceMode: e.target.checked })}
              aria-label="Toggle maintenance mode"
              className="h-4 w-4 accent-brand-purple"
            />
          </div>
        </div>

        <FormField label="Maintenance Mode Message">
          <input
            type="text"
            value={draft.maintenanceMessage}
            onChange={(e) => setDraft({ ...draft, maintenanceMessage: e.target.value })}
            className={inputClassName}
          />
        </FormField>
      </section>

      {/* Announcement Banner & Upload Limits */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Announcement Banner & File Upload Limits
        </h2>
        <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
          <input
            type="checkbox"
            checked={draft.announcementBannerEnabled}
            onChange={(e) =>
              setDraft({ ...draft, announcementBannerEnabled: e.target.checked })
            }
            className="accent-brand-purple"
          />
          Show top announcement strip in User App
        </label>
        <FormField label="Banner Announcement Text">
          <input
            type="text"
            value={draft.announcementBannerText}
            onChange={(e) => setDraft({ ...draft, announcementBannerText: e.target.value })}
            className={inputClassName}
          />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Max Upload Size (MB)">
            <input
              type="number"
              min={1}
              max={500}
              value={draft.maxUploadSizeMb}
              onChange={(e) =>
                setDraft({ ...draft, maxUploadSizeMb: Math.max(1, Number(e.target.value) || 25) })
              }
              className={inputClassName}
            />
          </FormField>
          <FormField label="Allowed File Types Label">
            <input
              type="text"
              value={draft.allowedFileTypesLabel}
              onChange={(e) => setDraft({ ...draft, allowedFileTypesLabel: e.target.value })}
              className={inputClassName}
            />
          </FormField>
        </div>
      </section>

      {/* Legal Policies */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 space-y-4">
        <h2 className="text-sm font-bold text-slate-900 dark:text-white">
          Privacy Policy & Terms of Service
        </h2>
        <FormField label="Privacy Policy">
          <textarea
            rows={4}
            value={draft.privacyPolicyText}
            onChange={(e) => setDraft({ ...draft, privacyPolicyText: e.target.value })}
            className={inputClassName}
          />
        </FormField>
        <FormField label="Terms of Service">
          <textarea
            rows={4}
            value={draft.termsOfServiceText}
            onChange={(e) => setDraft({ ...draft, termsOfServiceText: e.target.value })}
            className={inputClassName}
          />
        </FormField>
      </section>
    </form>
  );
};
