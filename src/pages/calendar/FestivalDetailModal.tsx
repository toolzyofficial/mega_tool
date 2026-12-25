import React from 'react';
import {
  AlertTriangle,
  Calendar,
  CalendarPlus,
  Download,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { Modal } from '../../components/common/Modal';
import { FestivalEvent } from '../../data/calendarService';
import { buildGoogleCalendarUrl, exportFestivalsToIcs } from '../../utils/calendarExport';
import { useToast } from '../../contexts/ToastContext';

interface FestivalDetailModalProps {
  festival: FestivalEvent | null;
  onClose: () => void;
}

export const CLASSIFICATION_STYLES: Record<string, string> = {
  'Public Holiday': 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/30',
  'Restricted Holiday': 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  'Religious Festival': 'bg-brand-purple/15 text-brand-purple dark:text-violet-300 border-brand-purple/30',
  'Cultural Event': 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  Observance: 'bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30',
};

export const FestivalDetailModal: React.FC<FestivalDetailModalProps> = ({ festival, onClose }) => {
  const { showToast } = useToast();

  if (!festival) return null;

  const dateObj = new Date(`${festival.date}T00:00:00`);
  const formattedDate = dateObj.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const dayOfWeek = dateObj.toLocaleDateString('en-US', { weekday: 'long' });

  return (
    <Modal
      open={Boolean(festival)}
      onClose={onClose}
      title={festival.name}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Badges Row */}
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              CLASSIFICATION_STYLES[festival.classification] ?? ''
            }`}
          >
            {festival.classification}
          </span>
          <span className="rounded-full bg-slate-100 dark:bg-navy-800 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
            {festival.community}
          </span>
          <span className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-bold text-indigo-600 dark:text-indigo-300">
            {festival.isFixedDate ? 'Fixed Annual Date' : 'Variable (Lunar / Solar)'}
          </span>
          {festival.states.some((s) => s.toLowerCase().includes('bihar')) && (
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-700 dark:text-amber-300">
              Bihar Special
            </span>
          )}
        </div>

        {/* Date & Tithi Header */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-navy-900 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-blue text-white shrink-0">
              <Calendar className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                {formattedDate}
              </p>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                {dayOfWeek}
                {festival.tithi ? ` · ${festival.tithi}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <a
              href={buildGoogleCalendarUrl(festival)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-3 py-1.5 text-xs font-bold text-white hover:opacity-95"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              Google Calendar
            </a>
            <button
              type="button"
              onClick={() => {
                exportFestivalsToIcs([festival], `${festival.id}.ics`);
                showToast('Event .ics file downloaded', 'success');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-brand-purple/50"
            >
              <Download className="h-3.5 w-3.5" />
              .ICS
            </button>
          </div>
        </div>

        {/* Tentative / Moon Sighting / Regional Variation Notices */}
        {(festival.tentative || festival.moonSighting) && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
            <p>
              <strong>Tentative Date Notice:</strong>{' '}
              {festival.moonSighting
                ? 'This Islamic festival date is tentative and depends on regional crescent moon (Hilal) sighting in India.'
                : 'This cultural/festival date is tentative and subject to annual official announcement or regional calendar confirmation.'}
            </p>
          </div>
        )}

        {festival.regionalVariationNote && (
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 text-xs text-sky-800 dark:text-sky-200">
            <strong>Regional Panchang Note:</strong> {festival.regionalVariationNote}
          </div>
        )}

        {/* Details Grid */}
        <div className="space-y-4 text-xs sm:text-sm leading-relaxed">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
              Overview
            </h3>
            <p className="text-slate-700 dark:text-slate-200">{festival.shortDescription}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-purple dark:text-violet-300 mb-1 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" /> Cultural Significance
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {festival.culturalSignificance}
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-brand-blue mb-1">
                Why It Is Celebrated
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300">{festival.whyCelebrated}</p>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Main Traditions
            </h3>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {festival.traditions.map((tr) => (
                <li
                  key={tr}
                  className="rounded-xl bg-slate-50 dark:bg-navy-900 border border-slate-200/60 dark:border-slate-800 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  • {tr}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-brand-purple" /> Regional Importance
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {festival.regionalImportance}
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {festival.states.map((st) => (
                <span
                  key={st}
                  className="rounded-md bg-slate-100 dark:bg-navy-800 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  {st}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
