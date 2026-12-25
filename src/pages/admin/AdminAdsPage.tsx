import React, { useState } from 'react';
import {
  AlertCircle,
  Edit3,
  Eye,
  MousePointerClick,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAppData } from '../../contexts/AppDataContext';
import { Advertisement } from '../../types';
import { FormField, inputClassName } from '../../components/common/FormField';
import { Modal } from '../../components/common/Modal';
import { EmptyState } from '../../components/common/EmptyState';
import { formatNumber } from '../../utils/format';
import { useToast } from '../../contexts/ToastContext';

const EMPTY_AD_FORM = {
  title: '',
  bannerUrl: '',
  destinationUrl: 'https://',
  startDate: new Date().toISOString().slice(0, 10),
  expiryDate: '2027-12-31',
  enabled: true,
};

export const AdminAdsPage: React.FC = () => {
  const { advertisements, setAdvertisements, settings, setSettings } = useAppData();
  const { showToast } = useToast();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_AD_FORM);
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_AD_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (ad: Advertisement) => {
    setEditingId(ad.id);
    setForm({
      title: ad.title,
      bannerUrl: ad.bannerUrl,
      destinationUrl: ad.destinationUrl,
      startDate: ad.startDate,
      expiryDate: ad.expiryDate,
      enabled: ad.enabled,
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleBannerUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setForm((prev) => ({ ...prev, bannerUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFormError('Advertisement title is required.');
      return;
    }
    if (!form.bannerUrl.trim()) {
      setFormError('Upload a banner image or provide a banner URL.');
      return;
    }

    if (editingId) {
      setAdvertisements((prev) =>
        prev.map((ad) => (ad.id === editingId ? { ...ad, ...form } : ad))
      );
      showToast('Advertisement updated', 'success');
    } else {
      const next: Advertisement = {
        id: `ad-${Date.now()}`,
        title: form.title.trim(),
        bannerUrl: form.bannerUrl.trim(),
        destinationUrl: form.destinationUrl.trim(),
        startDate: form.startDate,
        expiryDate: form.expiryDate,
        enabled: form.enabled,
        impressions: 0,
        clicks: 0,
        createdAt: new Date().toISOString(),
      };
      setAdvertisements((prev) => [next, ...prev]);
      showToast('Advertisement created', 'success');
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            Advertisement Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Upload sponsored banners, schedule dates, toggle campaigns, and inspect CTR.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-sm hover:opacity-95"
        >
          <Plus className="h-4 w-4" /> New Advertisement
        </button>
      </div>

      {advertisements.length === 0 ? (
        <EmptyState
          title="No advertisements configured"
          description="When no advertisements are active, the User Dashboard displays a clean ad placeholder."
          action={
            <button
              type="button"
              onClick={openCreate}
              className="rounded-xl bg-brand-purple px-4 py-2 text-xs font-semibold text-white"
            >
              Create First Banner
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {advertisements.map((ad) => {
            const ctr =
              ad.impressions > 0 ? ((ad.clicks / ad.impressions) * 100).toFixed(2) : '0.00';
            return (
              <div
                key={ad.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 sm:p-5 flex flex-col lg:flex-row gap-4"
              >
                <img
                  src={ad.bannerUrl}
                  alt={ad.title}
                  className="w-full lg:w-72 h-32 object-cover rounded-xl bg-slate-100 dark:bg-navy-900 shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate">
                        {ad.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() =>
                          setAdvertisements((prev) =>
                            prev.map((item) =>
                              item.id === ad.id ? { ...item, enabled: !item.enabled } : item
                            )
                          )
                        }
                        className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                          ad.enabled
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                            : 'bg-slate-200 dark:bg-navy-800 text-slate-500'
                        }`}
                      >
                        {ad.enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-1">
                      Destination: {ad.destinationUrl}
                    </p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Schedule: {ad.startDate} → {ad.expiryDate}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                        <Eye className="h-3.5 w-3.5 text-brand-blue" />
                        <strong>{formatNumber(ad.impressions)}</strong> impressions
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300">
                        <MousePointerClick className="h-3.5 w-3.5 text-brand-purple" />
                        <strong>{formatNumber(ad.clicks)}</strong> clicks ({ctr}% CTR)
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(ad)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-navy-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setAdvertisements((prev) => prev.filter((item) => item.id !== ad.id));
                          showToast('Advertisement deleted', 'info');
                        }}
                        className="inline-flex items-center gap-1 rounded-xl bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Separate Google AdSense Integration Placeholder */}
      <section className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-850 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Google AdSense Integration (Placeholder)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Dedicated slot for future Google AdSense script configuration.
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[11px] font-bold text-amber-600 dark:text-amber-300">
            <AlertCircle className="h-3.5 w-3.5" /> Not Connected
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <FormField
            label="AdSense Publisher ID (ca-pub-...)"
            hint="Stored as configuration placeholder only; no AdSense script is injected yet."
          >
            <input
              type="text"
              value={settings.adsensePublisherIdPlaceholder}
              onChange={(e) =>
                setSettings({ ...settings, adsensePublisherIdPlaceholder: e.target.value })
              }
              placeholder="ca-pub-0000000000000000"
              className={inputClassName}
            />
          </FormField>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.adsenseEnabledPlaceholder}
              onChange={(e) =>
                setSettings({ ...settings, adsenseEnabledPlaceholder: e.target.checked })
              }
              className="accent-brand-purple rounded"
            />
            Reserve AdSense slot when backend & domain verification are ready
          </label>
        </div>
      </section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Advertisement' : 'Create Advertisement'}
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-500/10 p-3 text-xs font-medium text-rose-500">
              {formError}
            </div>
          )}

          <FormField label="Advertisement Title" required>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Summer Pro Suite Promo"
              className={inputClassName}
            />
          </FormField>

          <FormField label="Upload Banner Image">
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 py-3 px-4 text-xs font-semibold cursor-pointer hover:border-brand-purple">
              <Upload className="h-4 w-4 text-brand-purple" />
              Choose image file (PNG, JPG, WebP, SVG)
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleBannerUpload(e.target.files?.[0])}
              />
            </label>
          </FormField>

          <FormField label="Or Banner Image URL">
            <input
              type="text"
              value={form.bannerUrl}
              onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
              placeholder="https://..."
              className={inputClassName}
            />
          </FormField>

          {form.bannerUrl && (
            <div className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-400">Banner Preview</span>
              <img
                src={form.bannerUrl}
                alt="Ad preview"
                className="w-full h-32 object-cover rounded-xl border border-slate-200 dark:border-slate-800"
              />
            </div>
          )}

          <FormField label="Destination URL">
            <input
              type="url"
              value={form.destinationUrl}
              onChange={(e) => setForm({ ...form, destinationUrl: e.target.value })}
              placeholder="https://example.com"
              className={inputClassName}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Start Date">
              <input
                type="date"
                value={form.startDate}
                onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                className={inputClassName}
              />
            </FormField>
            <FormField label="Expiry Date">
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className={inputClassName}
              />
            </FormField>
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={form.enabled}
              onChange={(e) => setForm({ ...form, enabled: e.target.checked })}
              className="accent-brand-purple rounded"
            />
            Campaign enabled immediately
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2 text-xs font-semibold text-white"
            >
              Save Advertisement
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
