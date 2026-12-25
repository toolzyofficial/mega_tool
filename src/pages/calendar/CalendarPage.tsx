import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  List,
  MapPin,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { EmptyState } from '../../components/common/EmptyState';
import { inputClassName } from '../../components/common/FormField';
import { usePageSeo } from '../../hooks/usePageSeo';
import { useAppData } from '../../contexts/AppDataContext';
import { useToast } from '../../contexts/ToastContext';
import {
  FESTIVAL_DATASET_NOTES,
  FestivalClassification,
  FestivalCommunity,
  FestivalEvent,
  VERIFIED_LUNAR_YEARS,
  getFestivalsForYear,
  isBiharFestival,
} from '../../data/calendarService';
import {
  INDIAN_CITIES,
  calculatePanchangEstimate,
  calculateSunTimesIST,
} from '../../utils/panchang';
import {
  buildGoogleCalendarUrl,
  exportFestivalsToCsv,
  exportFestivalsToIcs,
  exportFestivalsToPdf,
} from '../../utils/calendarExport';
import { CLASSIFICATION_STYLES, FestivalDetailModal } from './FestivalDetailModal';

type CalendarViewMode = 'monthly' | 'weekly' | 'yearly' | 'list';
type QuickPreset = 'all' | 'national' | 'bihar' | 'this-month' | 'upcoming';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const COMMUNITIES: Array<FestivalCommunity | 'All'> = [
  'All',
  'Hindu',
  'Muslim',
  'Sikh',
  'Christian',
  'Buddhist',
  'Jain',
  'National / Secular',
];

const CLASSIFICATIONS: Array<FestivalClassification | 'All'> = [
  'All',
  'Public Holiday',
  'Restricted Holiday',
  'Religious Festival',
  'Cultural Event',
  'Observance',
];

const STATE_OPTIONS = [
  'All',
  'Bihar',
  'Mithila / Kosi / Madhepura',
  'All India',
  'Delhi',
  'Uttar Pradesh',
  'Maharashtra',
  'West Bengal',
  'Tamil Nadu',
  'Punjab',
  'Gujarat',
];

const YEAR_OPTIONS = [2024, 2025, 2026, 2027, 2028, 2029, 2030];

function formatIso(year: number, monthIndex0: number, day: number): string {
  return `${year}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export const CalendarPage: React.FC = () => {
  const today = useMemo(() => new Date(), []);
  const todayIso = formatIso(today.getFullYear(), today.getMonth(), today.getDate());

  const [selectedYear, setSelectedYear] = useState<number>(2027);
  const [selectedMonth, setSelectedMonth] = useState<number>(0); // 0..11
  const [selectedDayIso, setSelectedDayIso] = useState<string>('2027-01-14');
  const [viewMode, setViewMode] = useState<CalendarViewMode>('monthly');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [communityFilter, setCommunityFilter] = useState<FestivalCommunity | 'All'>('All');
  const [classificationFilter, setClassificationFilter] = useState<FestivalClassification | 'All'>('All');
  const [stateFilter, setStateFilter] = useState<string>('All');
  const [monthFilter, setMonthFilter] = useState<number | 'all'>('all');
  const [quickPreset, setQuickPreset] = useState<QuickPreset>('all');

  // Panchang Location & Detail Modal
  const [cityId, setCityId] = useState<string>('patna');
  const [activeFestival, setActiveFestival] = useState<FestivalEvent | null>(null);
  const [exportingPdf, setExportingPdf] = useState(false);

  const { recordToolVisit, recordDownload } = useAppData();
  const { showToast } = useToast();

  usePageSeo(
    `Indian Festival Calendar ${selectedYear} – Holidays, Festivals & Important Dates | Toolzy`,
    `Explore the complete ${selectedYear} Indian Festival Calendar with verified Hindu, Bihar Special (Chhath, Sama Chakeva, Jitiya), Muslim, Sikh, Christian, Buddhist, Jain, and National holidays plus Panchang & sunrise/sunset.`
  );

  useEffect(() => {
    recordToolVisit('indian-festival-calendar', `Opened Calendar (${selectedYear})`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allYearFestivals = useMemo(() => getFestivalsForYear(selectedYear), [selectedYear]);
  const isVerifiedLunarYear = VERIFIED_LUNAR_YEARS.includes(selectedYear);

  const filteredFestivals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allYearFestivals.filter((ev) => {
      if (communityFilter !== 'All' && ev.community !== communityFilter) return false;
      if (classificationFilter !== 'All' && ev.classification !== classificationFilter) return false;
      if (stateFilter !== 'All') {
        const matchState = ev.states.some(
          (s) => s.toLowerCase() === stateFilter.toLowerCase() || (stateFilter === 'All India' && s === 'All India')
        );
        if (!matchState) return false;
      }
      if (monthFilter !== 'all' && ev.month !== monthFilter + 1) return false;

      if (quickPreset === 'national' && ev.classification !== 'Public Holiday') return false;
      if (quickPreset === 'bihar' && !isBiharFestival(ev)) return false;
      if (quickPreset === 'this-month' && ev.month !== selectedMonth + 1) return false;
      if (quickPreset === 'upcoming' && ev.date < todayIso) return false;

      if (!q) return true;
      return (
        ev.name.toLowerCase().includes(q) ||
        ev.shortDescription.toLowerCase().includes(q) ||
        ev.community.toLowerCase().includes(q) ||
        ev.states.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [
    allYearFestivals,
    communityFilter,
    classificationFilter,
    stateFilter,
    monthFilter,
    quickPreset,
    selectedMonth,
    todayIso,
    searchQuery,
  ]);

  const eventsByDate = useMemo(() => {
    const map = new Map<string, FestivalEvent[]>();
    for (const ev of filteredFestivals) {
      const list = map.get(ev.date) ?? [];
      list.push(ev);
      map.set(ev.date, list);
    }
    return map;
  }, [filteredFestivals]);

  // Selected day Panchang & Sun times
  const selectedCity = useMemo(
    () => INDIAN_CITIES.find((c) => c.id === cityId) ?? INDIAN_CITIES[0],
    [cityId]
  );

  const selectedDayInfo = useMemo(() => {
    const [y, m, d] = selectedDayIso.split('-').map(Number);
    if (!y || !m || !d) return null;
    const sun = calculateSunTimesIST(y, m, d, selectedCity.lat, selectedCity.lon);
    const panchang = calculatePanchangEstimate(y, m, d);
    const dayEvents = eventsByDate.get(selectedDayIso) ?? [];
    return { year: y, month: m, day: d, sun, panchang, dayEvents };
  }, [selectedDayIso, selectedCity, eventsByDate]);

  // Month grid cells (6 rows x 7 cols or exact weeks)
  const monthCells = useMemo(() => {
    const firstWeekday = new Date(selectedYear, selectedMonth, 1).getDay();
    const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso: string | null }> = [];
    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ day: null, iso: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: formatIso(selectedYear, selectedMonth, d) });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ day: null, iso: null });
    }
    return cells;
  }, [selectedYear, selectedMonth]);

  // Weekly view days anchored around selectedDayIso
  const weekDays = useMemo(() => {
    const [y, m, d] = selectedDayIso.split('-').map(Number);
    const base = y && m && d ? new Date(y, m - 1, d) : new Date(selectedYear, selectedMonth, 1);
    const dow = base.getDay();
    const sunday = new Date(base);
    sunday.setDate(base.getDate() - dow);

    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(sunday);
      dt.setDate(sunday.getDate() + i);
      const iso = formatIso(dt.getFullYear(), dt.getMonth(), dt.getDate());
      return {
        date: dt,
        iso,
        weekday: WEEKDAYS_SHORT[i],
        day: dt.getDate(),
        monthName: MONTH_NAMES[dt.getMonth()],
        year: dt.getFullYear(),
      };
    });
  }, [selectedDayIso, selectedYear, selectedMonth]);

  const navigateMonth = (delta: number) => {
    const next = new Date(selectedYear, selectedMonth + delta, 1);
    setSelectedYear(next.getFullYear());
    setSelectedMonth(next.getMonth());
    setSelectedDayIso(formatIso(next.getFullYear(), next.getMonth(), 1));
  };

  const navigateWeek = (deltaWeeks: number) => {
    const [y, m, d] = selectedDayIso.split('-').map(Number);
    const dt = new Date(y, m - 1, d + deltaWeeks * 7);
    setSelectedYear(dt.getFullYear());
    setSelectedMonth(dt.getMonth());
    setSelectedDayIso(formatIso(dt.getFullYear(), dt.getMonth(), dt.getDate()));
  };

  const jumpToToday = () => {
    setSelectedYear(today.getFullYear());
    setSelectedMonth(today.getMonth());
    setSelectedDayIso(todayIso);
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setCommunityFilter('All');
    setClassificationFilter('All');
    setStateFilter('All');
    setMonthFilter('all');
    setQuickPreset('all');
  };

  const handleExportPdf = async () => {
    setExportingPdf(true);
    try {
      const fileName = `Toolzy-Indian-Festival-Calendar-${selectedYear}.pdf`;
      const size = await exportFestivalsToPdf(
        filteredFestivals,
        `Toolzy Indian Festival Calendar ${selectedYear}`,
        `Generated ${new Date().toLocaleDateString()} | ${filteredFestivals.length} festivals & holidays`,
        fileName
      );
      recordDownload('Indian Festival Calendar', fileName, size, 'PDF');
      showToast('Calendar PDF downloaded', 'success');
    } catch {
      showToast('Could not generate PDF', 'error');
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExportCsv = () => {
    const fileName = `Toolzy-Indian-Festivals-${selectedYear}.csv`;
    exportFestivalsToCsv(filteredFestivals, fileName);
    recordDownload('Indian Festival Calendar', fileName, filteredFestivals.length * 140, 'CSV');
    showToast('Festivals exported to CSV', 'success');
  };

  const handleExportIcs = () => {
    const fileName = `Toolzy-Indian-Festivals-${selectedYear}.ics`;
    exportFestivalsToIcs(filteredFestivals, fileName);
    recordDownload('Indian Festival Calendar', fileName, filteredFestivals.length * 220, 'ICS');
    showToast('Calendar .ics file downloaded', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title={`Indian Festival Calendar ${selectedYear}`}
          subtitle="Holidays, festivals, Bihar special celebrations, Panchang Tithi & Nakshatra, and sunrise/sunset times."
          backTo="/"
          backLabel="Back to Dashboard"
          badge={isVerifiedLunarYear ? 'Verified Panchang Data' : 'Fixed Holidays Mode'}
          rightSlot={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExportPdf}
                disabled={exportingPdf}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-3 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
              >
                <FileText className="h-3.5 w-3.5" />
                {exportingPdf ? 'Generating...' : 'PDF'}
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-brand-purple/50"
              >
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" />
                CSV
              </button>
              <button
                type="button"
                onClick={handleExportIcs}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-brand-purple/50"
              >
                <Download className="h-3.5 w-3.5 text-brand-blue" />
                ICS
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-850 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-brand-purple/50"
              >
                <Printer className="h-3.5 w-3.5" />
                Print
              </button>
            </div>
          }
        />
      </div>

      {/* Warning if user picked a year outside verified lunar dataset */}
      {!isVerifiedLunarYear && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-800 dark:text-amber-200 no-print">
          <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
          <p>
            <strong>Note for {selectedYear}:</strong> Fixed annual national holidays, Bihar Diwas,
            and civic observances are shown for {selectedYear}. Verified lunar Panchang festival
            dates are currently loaded for <strong>{VERIFIED_LUNAR_YEARS.join(', ')}</strong> (dates
            are never randomly guessed).
          </p>
        </div>
      )}

      {/* Navigation, View Mode & Location Bar */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 sm:p-5 shadow-sm space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Month / Year Navigation */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => (viewMode === 'weekly' ? navigateWeek(-1) : navigateMonth(-1))}
              aria-label="Previous"
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <select
              aria-label="Select Month"
              value={selectedMonth}
              onChange={(e) => {
                const m = Number(e.target.value);
                setSelectedMonth(m);
                setSelectedDayIso(formatIso(selectedYear, m, 1));
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
            >
              {MONTH_NAMES.map((m, idx) => (
                <option key={m} value={idx}>
                  {m}
                </option>
              ))}
            </select>

            <select
              aria-label="Select Year"
              value={selectedYear}
              onChange={(e) => {
                const y = Number(e.target.value);
                setSelectedYear(y);
                setSelectedDayIso(formatIso(y, selectedMonth, 1));
              }}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 px-3 py-2 text-xs sm:text-sm font-bold text-slate-900 dark:text-white"
            >
              {YEAR_OPTIONS.map((y) => (
                <option key={y} value={y}>
                  {y} {VERIFIED_LUNAR_YEARS.includes(y) ? '✓' : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => (viewMode === 'weekly' ? navigateWeek(1) : navigateMonth(1))}
              aria-label="Next"
              className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={jumpToToday}
              className="rounded-xl bg-brand-purple/10 dark:bg-brand-purple/25 px-3 py-2 text-xs font-bold text-brand-purple dark:text-violet-300 hover:opacity-90"
            >
              Today ({today.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })})
            </button>
          </div>

          {/* 4 View Mode Switcher */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'monthly', label: 'Monthly' },
                { id: 'weekly', label: 'Weekly' },
                { id: 'yearly', label: 'Yearly' },
                { id: 'list', label: 'List View' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => setViewMode(mode.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  viewMode === mode.id
                    ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 text-slate-700 dark:text-slate-200'
                }`}
              >
                {mode.id === 'list' && <List className="h-3.5 w-3.5" />}
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search festivals (Chhath, Diwali...)"
              className={`${inputClassName} pl-9 py-2 text-xs`}
            />
          </div>

          <select
            aria-label="Filter by community"
            value={communityFilter}
            onChange={(e) => setCommunityFilter(e.target.value as FestivalCommunity | 'All')}
            className={`${inputClassName} py-2 text-xs`}
          >
            {COMMUNITIES.map((c) => (
              <option key={c} value={c}>
                Community: {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by holiday classification"
            value={classificationFilter}
            onChange={(e) =>
              setClassificationFilter(e.target.value as FestivalClassification | 'All')
            }
            className={`${inputClassName} py-2 text-xs`}
          >
            {CLASSIFICATIONS.map((cl) => (
              <option key={cl} value={cl}>
                Type: {cl}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Indian state"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className={`${inputClassName} py-2 text-xs`}
          >
            {STATE_OPTIONS.map((st) => (
              <option key={st} value={st}>
                Region: {st}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by month"
            value={monthFilter}
            onChange={(e) =>
              setMonthFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
            className={`${inputClassName} py-2 text-xs`}
          >
            <option value="all">Month: All ({selectedYear})</option>
            {MONTH_NAMES.map((m, idx) => (
              <option key={m} value={idx}>
                Month: {m}
              </option>
            ))}
          </select>
        </div>

        {/* Quick Preset Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 mr-1">
              <Filter className="h-3 w-3" /> Quick Filters:
            </span>
            {(
              [
                { id: 'all', label: `All (${allYearFestivals.length})` },
                { id: 'national', label: 'Public Holidays' },
                { id: 'bihar', label: 'Bihar Special' },
                { id: 'this-month', label: `In ${MONTH_NAMES[selectedMonth]}` },
                { id: 'upcoming', label: 'Upcoming' },
              ] as const
            ).map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => setQuickPreset(preset.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-bold transition-all ${
                  quickPreset === preset.id
                    ? 'bg-slate-900 dark:bg-brand-purple text-white'
                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 text-slate-600 dark:text-slate-300'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={resetAllFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
          >
            <RotateCcw className="h-3 w-3" /> Reset Filters ({filteredFestivals.length} shown)
          </button>
        </div>
      </section>

      {/* Main Content Layout: Calendar View + Indian Panchang & Location Sidebar */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 space-y-6">
          {/* MONTHLY VIEW */}
          {viewMode === 'monthly' && (
            <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 sm:p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                  {MONTH_NAMES[selectedMonth]} {selectedYear}
                </h2>
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  Click a festival for full details · Click a day for Panchang
                </span>
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center mb-1.5">
                {WEEKDAYS_SHORT.map((day, idx) => (
                  <div
                    key={day}
                    className={`py-1.5 text-[11px] font-bold uppercase tracking-wider ${
                      idx === 0 ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
                {monthCells.map((cell, idx) => {
                  if (!cell.day || !cell.iso) {
                    return (
                      <div
                        key={`empty-${idx}`}
                        className="min-h-[76px] sm:min-h-[96px] rounded-xl bg-slate-50/40 dark:bg-navy-900/30"
                      />
                    );
                  }
                  const dayEvents = eventsByDate.get(cell.iso) ?? [];
                  const isToday = cell.iso === todayIso;
                  const isSelected = cell.iso === selectedDayIso;
                  const pan = calculatePanchangEstimate(selectedYear, selectedMonth + 1, cell.day);

                  return (
                    <div
                      key={cell.iso}
                      onClick={() => setSelectedDayIso(cell.iso!)}
                      className={`min-h-[76px] sm:min-h-[96px] rounded-xl border p-1.5 sm:p-2 cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-brand-purple ring-2 ring-brand-purple/20 bg-brand-purple/5 dark:bg-brand-purple/15'
                          : isToday
                          ? 'border-brand-blue bg-brand-blue/5 dark:bg-brand-blue/15'
                          : 'border-slate-200/70 dark:border-slate-800 hover:border-brand-purple/40 bg-white dark:bg-navy-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-xs font-extrabold ${
                            isToday
                              ? 'bg-gradient-to-br from-brand-purple to-brand-blue text-white'
                              : idx % 7 === 0
                              ? 'text-rose-500'
                              : 'text-slate-800 dark:text-slate-100'
                          }`}
                        >
                          {cell.day}
                        </span>
                        <span className="text-[9px] font-bold text-slate-400">
                          {pan.isPurnima ? '● Pur' : pan.isAmavasya ? '○ Ama' : pan.isEkadashi ? 'Eka' : ''}
                        </span>
                      </div>

                      <div className="mt-1 space-y-1">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedDayIso(cell.iso!);
                              setActiveFestival(ev);
                            }}
                            className={`w-full text-left truncate rounded-md px-1.5 py-0.5 text-[10px] font-bold border ${
                              CLASSIFICATION_STYLES[ev.classification] ?? ''
                            }`}
                            title={ev.name}
                          >
                            {ev.name}
                          </button>
                        ))}
                        {dayEvents.length > 2 && (
                          <span className="block text-[9px] font-bold text-brand-purple dark:text-violet-300 px-1">
                            +{dayEvents.length - 2} more
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* WEEKLY VIEW */}
          {viewMode === 'weekly' && (
            <section className="space-y-3">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                Weekly Schedule ({weekDays[0].monthName} {weekDays[0].day} – {weekDays[6].monthName}{' '}
                {weekDays[6].day}, {weekDays[6].year})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {weekDays.map((wd) => {
                  const evs = eventsByDate.get(wd.iso) ?? [];
                  const pan = calculatePanchangEstimate(
                    wd.date.getFullYear(),
                    wd.date.getMonth() + 1,
                    wd.date.getDate()
                  );
                  const sun = calculateSunTimesIST(
                    wd.date.getFullYear(),
                    wd.date.getMonth() + 1,
                    wd.date.getDate(),
                    selectedCity.lat,
                    selectedCity.lon
                  );
                  const isSelected = wd.iso === selectedDayIso;

                  return (
                    <div
                      key={wd.iso}
                      onClick={() => setSelectedDayIso(wd.iso)}
                      className={`rounded-2xl border p-4 cursor-pointer space-y-2.5 transition-all ${
                        isSelected
                          ? 'border-brand-purple bg-brand-purple/5 dark:bg-brand-purple/15'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-xs font-bold uppercase text-brand-purple dark:text-violet-300">
                            {wd.weekday}
                          </p>
                          <p className="text-base font-extrabold text-slate-900 dark:text-white">
                            {wd.monthName} {wd.day}
                          </p>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {sun.sunrise} / {sun.sunset}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {pan.tithiName} · {pan.nakshatra}
                      </p>
                      {evs.length === 0 ? (
                        <p className="text-xs text-slate-400 italic">No major festivals</p>
                      ) : (
                        <div className="space-y-1.5">
                          {evs.map((ev) => (
                            <button
                              key={ev.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveFestival(ev);
                              }}
                              className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-xs font-bold ${
                                CLASSIFICATION_STYLES[ev.classification] ?? ''
                              }`}
                            >
                              {ev.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* YEARLY VIEW */}
          {viewMode === 'yearly' && (
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {MONTH_NAMES.map((mName, mIdx) => {
                const firstDow = new Date(selectedYear, mIdx, 1).getDay();
                const daysInM = new Date(selectedYear, mIdx + 1, 0).getDate();
                const monthEvents = filteredFestivals.filter((e) => e.month === mIdx + 1);
                return (
                  <div
                    key={mName}
                    onClick={() => {
                      setSelectedMonth(mIdx);
                      setSelectedDayIso(formatIso(selectedYear, mIdx, 1));
                      setViewMode('monthly');
                    }}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 cursor-pointer hover:border-brand-purple/50 hover:shadow-md transition-all space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {mName} {selectedYear}
                      </h3>
                      <span className="rounded-full bg-brand-purple/10 dark:bg-brand-purple/25 px-2 py-0.5 text-[10px] font-bold text-brand-purple dark:text-violet-300">
                        {monthEvents.length} events
                      </span>
                    </div>
                    <div className="grid grid-cols-7 gap-1 text-center text-[10px]">
                      {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                        <span key={`${mName}-${i}`} className="font-bold text-slate-400">
                          {d}
                        </span>
                      ))}
                      {Array.from({ length: firstDow }, (_, i) => (
                        <span key={`pad-${i}`} />
                      ))}
                      {Array.from({ length: daysInM }, (_, i) => {
                        const d = i + 1;
                        const iso = formatIso(selectedYear, mIdx, d);
                        const hasEv = eventsByDate.has(iso);
                        const isTd = iso === todayIso;
                        return (
                          <span
                            key={iso}
                            className={`rounded py-0.5 font-semibold ${
                              isTd
                                ? 'bg-brand-blue text-white'
                                : hasEv
                                ? 'bg-brand-purple/20 text-brand-purple dark:text-violet-300 font-extrabold'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {d}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* LIST VIEW (also shown below Monthly if user wants, or primary in List mode) */}
          {viewMode === 'list' && (
            <section className="space-y-3">
              {filteredFestivals.length === 0 ? (
                <EmptyState
                  title="No matching festivals found"
                  description="Try clearing search or filter criteria to inspect all festivals."
                  action={
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="rounded-xl bg-brand-purple px-4 py-2 text-xs font-bold text-white"
                    >
                      Reset Filters
                    </button>
                  }
                />
              ) : (
                filteredFestivals.map((ev) => {
                  const dt = new Date(`${ev.date}T00:00:00`);
                  return (
                    <div
                      key={ev.id}
                      onClick={() => setActiveFestival(ev)}
                      className="group rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 cursor-pointer hover:border-brand-purple/40 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-blue text-white px-3 py-2 shrink-0 min-w-[64px]">
                          <span className="text-[10px] font-bold uppercase opacity-90">
                            {dt.toLocaleDateString('en-US', { month: 'short' })}
                          </span>
                          <span className="text-lg font-extrabold leading-tight">{ev.day}</span>
                          <span className="text-[10px] opacity-90">
                            {dt.toLocaleDateString('en-US', { weekday: 'short' })}
                          </span>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white group-hover:text-brand-purple dark:group-hover:text-violet-300 transition-colors">
                              {ev.name}
                            </h3>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                CLASSIFICATION_STYLES[ev.classification] ?? ''
                              }`}
                            >
                              {ev.classification}
                            </span>
                            {ev.moonSighting && (
                              <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                                Tentative (Moon Sighting)
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {ev.shortDescription}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-400">
                            {ev.community}
                            {ev.tithi ? ` · ${ev.tithi}` : ''} · {ev.states.slice(0, 3).join(', ')}
                          </p>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-2 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={buildGoogleCalendarUrl(ev)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Add to Google Calendar"
                          className="rounded-xl border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:border-brand-purple/50 hover:text-brand-purple"
                        >
                          <CalendarPlus className="h-4 w-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => setActiveFestival(ev)}
                          className="rounded-xl bg-slate-900 dark:bg-navy-800 px-3 py-2 text-xs font-bold text-white hover:bg-brand-purple transition-colors"
                        >
                          Details
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </section>
          )}
        </div>

        {/* Right Sidebar: Selected Day Panchang, Sunrise/Sunset & Monthly Highlights */}
        <aside className="xl:col-span-4 space-y-5">
          {/* Indian Panchang & Location Card */}
          <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-brand-purple" />
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white">
                  Daily Panchang & Sun Times
                </h2>
              </div>
              <MapPin className="h-4 w-4 text-brand-blue" />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Location (IST Sunrise & Sunset)
              </label>
              <select
                value={cityId}
                onChange={(e) => setCityId(e.target.value)}
                className={`${inputClassName} py-2 text-xs`}
              >
                {INDIAN_CITIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}, {c.state}
                  </option>
                ))}
              </select>
            </div>

            {selectedDayInfo && (
              <div className="space-y-3">
                <div className="rounded-2xl bg-gradient-to-br from-brand-purple/10 to-brand-blue/10 dark:from-brand-purple/20 dark:to-brand-blue/20 border border-brand-purple/20 p-3.5">
                  <p className="text-xs font-bold text-brand-purple dark:text-violet-300">
                    {new Date(`${selectedDayIso}T00:00:00`).toLocaleDateString('en-US', {
                      weekday: 'long',
                      month: 'long',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                    {selectedDayInfo.panchang.tithiName}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Nakshatra: <strong>{selectedDayInfo.panchang.nakshatra}</strong> · Vikram
                    Samvat <strong>{selectedDayInfo.panchang.vikramSamvat}</strong>
                  </p>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedDayInfo.panchang.isPurnima && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                        Purnima
                      </span>
                    )}
                    {selectedDayInfo.panchang.isAmavasya && (
                      <span className="rounded-full bg-slate-900/15 dark:bg-white/15 px-2 py-0.5 text-[10px] font-bold">
                        Amavasya
                      </span>
                    )}
                    {selectedDayInfo.panchang.isEkadashi && (
                      <span className="rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        Ekadashi
                      </span>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      <Sunrise className="h-3.5 w-3.5" /> Sunrise
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                      {selectedDayInfo.sun.sunrise}
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-500 dark:text-indigo-300">
                      <Sunset className="h-3.5 w-3.5" /> Sunset
                    </div>
                    <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                      {selectedDayInfo.sun.sunset}
                    </p>
                  </div>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Daylight duration: {selectedDayInfo.sun.dayLength} ({selectedCity.name}). Daily
                  Tithi & Nakshatra are astronomical IST estimates; verified festival cards carry
                  authoritative Panchang Tithis.
                </p>

                {selectedDayInfo.dayEvents.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      Festivals on This Date:
                    </p>
                    {selectedDayInfo.dayEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setActiveFestival(ev)}
                        className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 px-3 py-2 text-xs font-bold text-slate-900 dark:text-white hover:border-brand-purple"
                      >
                        {ev.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Festivals This Month Quick Panel */}
          <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <CalendarIcon className="h-4 w-4 text-brand-blue" />
                {MONTH_NAMES[selectedMonth]} {selectedYear} Highlights
              </h2>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className="text-xs font-semibold text-brand-purple dark:text-violet-300 hover:underline"
              >
                Full List
              </button>
            </div>

            {(() => {
              const monthList = filteredFestivals.filter((e) => e.month === selectedMonth + 1);
              if (monthList.length === 0) {
                return (
                  <p className="text-xs text-slate-400 py-2">
                    No matching festivals in {MONTH_NAMES[selectedMonth]} {selectedYear}.
                  </p>
                );
              }
              return (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {monthList.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => setActiveFestival(ev)}
                      className="w-full text-left rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/70 px-3 py-2.5 hover:border-brand-purple/40 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {ev.name}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-brand-purple dark:text-violet-300 shrink-0">
                          {MONTH_NAMES[ev.month - 1].slice(0, 3)} {ev.day}
                        </span>
                      </div>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {ev.classification} · {ev.community}
                        {ev.moonSighting ? ' · Tentative' : ''}
                      </p>
                    </button>
                  ))}
                </div>
              );
            })()}
          </section>

          {/* Data Transparency Note */}
          <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/50 p-4 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            <strong className="text-slate-700 dark:text-slate-200 block mb-1">
              Calendar Accuracy & Sources
            </strong>
            {FESTIVAL_DATASET_NOTES}
          </section>
        </aside>
      </div>

      {/* Festival Detail Modal */}
      <FestivalDetailModal
        festival={activeFestival}
        onClose={() => setActiveFestival(null)}
      />
    </div>
  );
};
