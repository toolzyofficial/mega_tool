import React, { useEffect, useRef } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import { useAppData } from '../../contexts/AppDataContext';

export const AdBanner: React.FC = () => {
  const { advertisements, trackAdImpression, trackAdClick } = useAppData();
  const trackedRef = useRef<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);
  const activeAd = advertisements.find((ad) => {
    if (!ad.enabled) return false;
    if (ad.startDate && today < ad.startDate) return false;
    if (ad.expiryDate && today > ad.expiryDate) return false;
    return true;
  });

  useEffect(() => {
    if (activeAd && trackedRef.current !== activeAd.id) {
      trackedRef.current = activeAd.id;
      trackAdImpression(activeAd.id);
    }
  }, [activeAd, trackAdImpression]);

  if (!activeAd) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700/80 bg-slate-50/80 dark:bg-navy-850/60 px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-200/80 dark:bg-navy-800 text-slate-500 dark:text-slate-400">
            <Megaphone className="h-5 w-5" />
          </div>
          <div>
            <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Sponsored Slot • Ad Placeholder
            </span>
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No active advertisement campaign configured
            </p>
          </div>
        </div>
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Manage banners in Admin → Advertisements
        </span>
      </div>
    );
  }

  return (
    <div className="group relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-700/60 bg-white dark:bg-navy-850 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/70 dark:bg-navy-900/70">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span className="h-1.5 w-1.5 rounded-full bg-brand-purple" />
          Sponsored
        </span>
        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[220px] sm:max-w-md">
          {activeAd.title}
        </span>
      </div>

      <a
        href={activeAd.destinationUrl || '#'}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => trackAdClick(activeAd.id)}
        className="block relative overflow-hidden"
      >
        <img
          src={activeAd.bannerUrl}
          alt={activeAd.title}
          className="w-full h-32 sm:h-40 md:h-44 object-cover transition-transform duration-300 group-hover:scale-[1.01]"
        />
        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-slate-950/70 backdrop-blur-md px-3 py-1 text-xs font-semibold text-white opacity-90 group-hover:opacity-100 transition-opacity">
          Visit <ExternalLink className="h-3 w-3" />
        </span>
      </a>
    </div>
  );
};
