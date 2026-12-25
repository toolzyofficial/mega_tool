import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Briefcase,
  Calendar,
  Clock,
  Copy,
  Hash,
  RotateCcw,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { inputClassName } from '../../components/common/FormField';
import { convertBetweenTimeZones, WORLD_CLOCK_CITIES } from '../../utils/timeTools';
import { FestivalEvent, getPublicHolidayMap } from '../../data/calendarService';

function todayIsoDate(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function nowTimeInput(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const UNIQUE_TIMEZONES = (() => {
  const map = new Map<string, string>();
  WORLD_CLOCK_CITIES.forEach((c) => {
    if (!map.has(c.timeZone)) {
      map.set(c.timeZone, `${c.city} (${c.timeZone})`);
    }
  });
  const intlSupported = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] })
    .supportedValuesOf;
  if (typeof intlSupported === 'function') {
    try {
      for (const tz of intlSupported('timeZone')) {
        if (!map.has(tz)) map.set(tz, tz);
      }
    } catch {
      // Fallback to curated list
    }
  }
  return Array.from(map.entries()).map(([value, label]) => ({ value, label }));
})();

/* -------------------------------------------------------------------------- */
/* 6. TIME ZONE CONVERTER                                                     */
/* -------------------------------------------------------------------------- */

export const TimeZoneConverterCard: React.FC = () => {
  const { showToast } = useToast();
  const [sourceTz, setSourceTz] = useState('Asia/Kolkata');
  const [destTz, setDestTz] = useState('America/New_York');
  const [dateStr, setDateStr] = useState(() => todayIsoDate());
  const [timeStr, setTimeStr] = useState(() => nowTimeInput());

  const converted = useMemo(
    () => convertBetweenTimeZones(dateStr, timeStr, sourceTz, destTz),
    [dateStr, timeStr, sourceTz, destTz]
  );

  const copyResult = async () => {
    if (!converted) return;
    const text = `${dateStr} ${timeStr} (${sourceTz}) → ${converted.destFormattedDate}, ${converted.destFormattedTime} (${destTz}, Diff: ${converted.diffLabel})`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Converted timezone copied', 'success');
    } catch {
      showToast('Clipboard unavailable', 'error');
    }
  };

  return (
    <section
      id="timezone-converter"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-indigo-600 text-white shadow-sm">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Time Zone Converter
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Convert date and time across global IANA zones with automatic Daylight Saving Time (DST).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyResult}
            disabled={!converted}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800 disabled:opacity-40"
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceTz('Asia/Kolkata');
              setDestTz('America/New_York');
              setDateStr(todayIsoDate());
              setTimeStr(nowTimeInput());
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Source Timezone
          </label>
          <select
            value={sourceTz}
            onChange={(e) => setSourceTz(e.target.value)}
            className={inputClassName}
          >
            {UNIQUE_TIMEZONES.map((tz) => (
              <option key={`src-${tz.value}`} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Destination Timezone
          </label>
          <select
            value={destTz}
            onChange={(e) => setDestTz(e.target.value)}
            className={inputClassName}
          >
            {UNIQUE_TIMEZONES.map((tz) => (
              <option key={`dst-${tz.value}`} value={tz.value}>
                {tz.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Date
          </label>
          <input
            type="date"
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className={inputClassName}
          />
        </div>

        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Time
            </label>
            <input
              type="time"
              value={timeStr}
              onChange={(e) => setTimeStr(e.target.value)}
              className={inputClassName}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const prevSrc = sourceTz;
              setSourceTz(destTz);
              setDestTz(prevSrc);
            }}
            title="Swap timezones"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-brand-purple/50"
          >
            <ArrowLeftRight className="h-4 w-4 text-brand-purple" />
            Swap
          </button>
        </div>
      </div>

      {converted && (
        <div className="rounded-2xl bg-gradient-to-br from-brand-purple/10 to-brand-blue/10 dark:from-brand-purple/20 dark:to-brand-blue/20 border border-brand-purple/20 p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-purple dark:text-violet-300">
              Converted Date & Time
            </span>
            <span className="rounded-full bg-white/80 dark:bg-navy-900 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200">
              Difference: {converted.diffLabel}
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
            {converted.destFormattedTime}
          </p>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {converted.destFormattedDate}
          </p>
          <div className="flex flex-wrap gap-2 pt-1 text-[11px] text-slate-600 dark:text-slate-300">
            <span>
              Source: {converted.sourceOffset} {converted.dstActiveSource ? '(DST Active)' : ''}
            </span>
            <span>·</span>
            <span>
              Target: {converted.destOffset} {converted.dstActiveDest ? '(DST Active)' : ''}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. DATE CALCULATOR                                                         */
/* -------------------------------------------------------------------------- */

function computeCalendarDiff(startStr: string, endStr: string) {
  const s = new Date(`${startStr}T00:00:00`);
  const e = new Date(`${endStr}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;

  const [from, to] = s <= e ? [s, e] : [e, s];
  const totalDays = Math.round((to.getTime() - from.getTime()) / 86_400_000);
  const totalWeeks = (totalDays / 7).toFixed(2);

  let years = to.getFullYear() - from.getFullYear();
  let months = to.getMonth() - from.getMonth();
  let days = to.getDate() - from.getDate();

  if (days < 0) {
    const prevMonthLastDay = new Date(to.getFullYear(), to.getMonth(), 0).getDate();
    days += prevMonthLastDay;
    months -= 1;
  }
  if (months < 0) {
    months += 12;
    years -= 1;
  }

  return {
    totalDays,
    totalWeeks,
    years,
    months,
    days,
    totalMonthsApprox: years * 12 + months,
  };
}

export const DateCalculatorCard: React.FC = () => {
  const { showToast } = useToast();
  const [tab, setTab] = useState<'between' | 'age' | 'add-sub'>('between');

  // Between two dates
  const [dateA, setDateA] = useState(() => todayIsoDate());
  const [dateB, setDateB] = useState('2027-01-26');

  // Age calculator
  const [dob, setDob] = useState('2000-01-15');
  const [ageAt, setAgeAt] = useState(() => todayIsoDate());

  // Add / Subtract days
  const [baseDate, setBaseDate] = useState(() => todayIsoDate());
  const [operation, setOperation] = useState<'add' | 'sub'>('add');
  const [offsetDays, setOffsetDays] = useState(30);

  const betweenRes = useMemo(() => computeCalendarDiff(dateA, dateB), [dateA, dateB]);

  const ageRes = useMemo(() => {
    const diff = computeCalendarDiff(dob, ageAt);
    if (!diff) return null;
    const birth = new Date(`${dob}T00:00:00`);
    const ref = new Date(`${ageAt}T00:00:00`);
    if (birth > ref) return { invalid: true as const };

    let nextBday = new Date(ref.getFullYear(), birth.getMonth(), birth.getDate());
    if (nextBday <= ref) {
      nextBday = new Date(ref.getFullYear() + 1, birth.getMonth(), birth.getDate());
    }
    const daysToNext = Math.round((nextBday.getTime() - ref.getTime()) / 86_400_000);
    return { invalid: false as const, ...diff, daysToNext };
  }, [dob, ageAt]);

  const addSubRes = useMemo(() => {
    const d = new Date(`${baseDate}T00:00:00`);
    if (Number.isNaN(d.getTime())) return null;
    const delta = operation === 'add' ? offsetDays : -offsetDays;
    d.setDate(d.getDate() + delta);
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(d);
  }, [baseDate, operation, offsetDays]);

  const copyResult = async () => {
    let text = '';
    if (tab === 'between' && betweenRes) {
      text = `${betweenRes.totalDays} total days (${betweenRes.years}y ${betweenRes.months}m ${betweenRes.days}d, ~${betweenRes.totalWeeks} weeks)`;
    } else if (tab === 'age' && ageRes && !ageRes.invalid) {
      text = `Age: ${ageRes.years} years, ${ageRes.months} months, ${ageRes.days} days (${ageRes.totalDays} total days)`;
    } else if (tab === 'add-sub' && addSubRes) {
      text = `${baseDate} ${operation === 'add' ? '+' : '-'} ${offsetDays} days = ${addSubRes}`;
    }
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Date calculation copied', 'success');
    } catch {
      showToast('Clipboard unavailable', 'error');
    }
  };

  return (
    <section
      id="date-calculator"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Date & Age Calculator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Calculate days/weeks/months/years between dates, exact age, or add/subtract days.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyResult}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
          <button
            type="button"
            onClick={() => {
              setDateA(todayIsoDate());
              setDateB('2027-01-26');
              setDob('2000-01-15');
              setAgeAt(todayIsoDate());
              setBaseDate(todayIsoDate());
              setOffsetDays(30);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'between', label: 'Days Between Dates' },
          { id: 'age', label: 'Age Calculator' },
          { id: 'add-sub', label: 'Add / Subtract Days' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as typeof tab)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
              tab === item.id
                ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 text-slate-700 dark:text-slate-200'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'between' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={dateA}
                onChange={(e) => setDateA(e.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={dateB}
                onChange={(e) => setDateB(e.target.value)}
                className={inputClassName}
              />
            </div>
          </div>

          {betweenRes && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Total Days', value: betweenRes.totalDays },
                { label: 'Total Weeks', value: betweenRes.totalWeeks },
                { label: 'Total Months', value: betweenRes.totalMonthsApprox },
                {
                  label: 'Y / M / D',
                  value: `${betweenRes.years}y ${betweenRes.months}m ${betweenRes.days}d`,
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-3.5"
                >
                  <span className="text-[11px] text-slate-400 block">{stat.label}</span>
                  <span className="text-base font-extrabold text-slate-900 dark:text-white">
                    {stat.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'age' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Date of Birth
              </label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Age at Date
              </label>
              <input
                type="date"
                value={ageAt}
                onChange={(e) => setAgeAt(e.target.value)}
                className={inputClassName}
              />
            </div>
          </div>

          {ageRes && (
            ageRes.invalid ? (
              <p className="text-xs font-semibold text-rose-500">
                Date of birth must be earlier than the target date.
              </p>
            ) : (
              <div className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-4 space-y-1">
                <p className="text-xl font-extrabold text-slate-900 dark:text-white">
                  {ageRes.years} years, {ageRes.months} months, {ageRes.days} days
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Total days lived: {ageRes.totalDays.toLocaleString()} · Next birthday in{' '}
                  {ageRes.daysToNext} days
                </p>
              </div>
            )
          )}
        </div>
      )}

      {tab === 'add-sub' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Starting Date
              </label>
              <input
                type="date"
                value={baseDate}
                onChange={(e) => setBaseDate(e.target.value)}
                className={inputClassName}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Operation
              </label>
              <select
                value={operation}
                onChange={(e) => setOperation(e.target.value as 'add' | 'sub')}
                className={inputClassName}
              >
                <option value="add">Add (+) Days</option>
                <option value="sub">Subtract (-) Days</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Number of Days
              </label>
              <input
                type="number"
                min={0}
                max={36500}
                value={offsetDays}
                onChange={(e) => setOffsetDays(Math.max(0, Number(e.target.value) || 0))}
                className={inputClassName}
              />
            </div>
          </div>

          {addSubRes && (
            <div className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-4">
              <span className="text-[11px] text-slate-400 block">Resulting Date</span>
              <p className="text-lg font-extrabold text-slate-900 dark:text-white">{addSubRes}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 8. WORKING DAYS CALCULATOR                                                 */
/* -------------------------------------------------------------------------- */

export const WorkingDaysCalculatorCard: React.FC = () => {
  const { showToast } = useToast();
  const [startDate, setStartDate] = useState(() => todayIsoDate());
  const [endDate, setEndDate] = useState('2027-01-31');
  const [excludeIndianHolidays, setExcludeIndianHolidays] = useState(true);
  const [includeEndDate, setIncludeEndDate] = useState(true);

  const summary = useMemo(() => {
    const s = new Date(`${startDate}T00:00:00`);
    const e = new Date(`${endDate}T00:00:00`);
    if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return null;

    const [from, to] = s <= e ? [new Date(s), new Date(e)] : [new Date(e), new Date(s)];
    if (!includeEndDate) {
      to.setDate(to.getDate() - 1);
    }

    const holidayMaps = new Map<number, Map<string, FestivalEvent>>();
    const excludedHolidays: FestivalEvent[] = [];

    let totalCalendarDays = 0;
    let weekendDays = 0;
    let workingDays = 0;

    const cursor = new Date(from);
    let safety = 0;
    while (cursor <= to && safety < 5000) {
      safety += 1;
      totalCalendarDays += 1;
      const dow = cursor.getDay();
      if (dow === 0 || dow === 6) {
        weekendDays += 1;
      } else {
        const y = cursor.getFullYear();
        let map = holidayMaps.get(y);
        if (!map) {
          map = getPublicHolidayMap(y);
          holidayMaps.set(y, map);
        }
        const key = `${y}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(
          cursor.getDate()
        ).padStart(2, '0')}`;
        const holiday = map.get(key);
        if (excludeIndianHolidays && holiday) {
          excludedHolidays.push(holiday);
        } else {
          workingDays += 1;
        }
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    return { totalCalendarDays, weekendDays, workingDays, excludedHolidays };
  }, [startDate, endDate, excludeIndianHolidays, includeEndDate]);

  const copyResult = async () => {
    if (!summary) return;
    try {
      await navigator.clipboard.writeText(
        `Working Days (${startDate} to ${endDate}): ${summary.workingDays} working days (${summary.weekendDays} weekend days, ${summary.excludedHolidays.length} Indian public holidays excluded)`
      );
      showToast('Working days summary copied', 'success');
    } catch {
      showToast('Clipboard unavailable', 'error');
    }
  };

  return (
    <section
      id="working-days"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-cyan-600 text-white shadow-sm">
            <Briefcase className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Working Days Calculator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Count business days excluding Saturdays, Sundays, and optional Indian public holidays.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyResult}
            disabled={!summary}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
          <button
            type="button"
            onClick={() => {
              setStartDate(todayIsoDate());
              setEndDate('2027-01-31');
              setExcludeIndianHolidays(true);
              setIncludeEndDate(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Start Date
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className={inputClassName}
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            End Date
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className={inputClassName}
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700 dark:text-slate-200">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={excludeIndianHolidays}
            onChange={(e) => setExcludeIndianHolidays(e.target.checked)}
            className="accent-brand-purple rounded"
          />
          Exclude Indian Public Holidays
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={includeEndDate}
            onChange={(e) => setIncludeEndDate(e.target.checked)}
            className="accent-brand-purple rounded"
          />
          Include End Date
        </label>
      </div>

      {summary && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Working Days', value: summary.workingDays },
              { label: 'Calendar Days', value: summary.totalCalendarDays },
              { label: 'Sat & Sun Excluded', value: summary.weekendDays },
              { label: 'Holidays Excluded', value: summary.excludedHolidays.length },
            ].map((s) => (
              <div
                key={s.label}
                className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-3.5"
              >
                <span className="text-[11px] text-slate-400 block">{s.label}</span>
                <span className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {s.value}
                </span>
              </div>
            ))}
          </div>

          {summary.excludedHolidays.length > 0 && (
            <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/60 p-3 text-xs">
              <p className="font-bold text-slate-700 dark:text-slate-200 mb-1">
                Weekday Indian Public Holidays Excluded:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {summary.excludedHolidays.map((h) => (
                  <span
                    key={h.id}
                    className="rounded-lg bg-brand-purple/10 dark:bg-brand-purple/25 px-2 py-0.5 text-[11px] font-semibold text-brand-purple dark:text-violet-300"
                  >
                    {h.date}: {h.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 9. UNIX TIMESTAMP CONVERTER                                                */
/* -------------------------------------------------------------------------- */

export const UnixTimestampConverterCard: React.FC = () => {
  const { showToast } = useToast();
  const [liveUnix, setLiveUnix] = useState(() => Math.floor(Date.now() / 1000));
  const [unit, setUnit] = useState<'seconds' | 'milliseconds'>('seconds');
  const [timestampInput, setTimestampInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [dateTimeInput, setDateTimeInput] = useState(() => `${todayIsoDate()}T${nowTimeInput()}`);

  useEffect(() => {
    const id = setInterval(() => setLiveUnix(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const parsedFromTimestamp = useMemo(() => {
    const num = Number(timestampInput.trim());
    if (!timestampInput.trim() || !Number.isFinite(num)) return null;
    const ms = unit === 'seconds' ? num * 1000 : num;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) return null;
    return {
      utc: d.toUTCString(),
      local: d.toLocaleString(),
      iso: d.toISOString(),
    };
  }, [timestampInput, unit]);

  const parsedFromDate = useMemo(() => {
    const d = new Date(dateTimeInput);
    if (Number.isNaN(d.getTime())) return null;
    return {
      seconds: Math.floor(d.getTime() / 1000),
      milliseconds: d.getTime(),
      utc: d.toUTCString(),
    };
  }, [dateTimeInput]);

  return (
    <section
      id="unix-timestamp"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-sm">
            <Hash className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Unix Timestamp Converter
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Convert Unix epoch seconds/milliseconds to UTC & local dates and back.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const nowSec = Math.floor(Date.now() / 1000);
            setUnit('seconds');
            setTimestampInput(String(nowSec));
            setDateTimeInput(`${todayIsoDate()}T${nowTimeInput()}`);
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      {/* Live Epoch Banner */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 px-4 py-3 text-xs">
        <span className="font-semibold text-slate-600 dark:text-slate-300">
          Current Unix Epoch (seconds):{' '}
          <strong className="font-mono text-sm text-brand-purple dark:text-violet-300">
            {liveUnix}
          </strong>
        </span>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(String(liveUnix));
              showToast('Current Unix timestamp copied', 'success');
            } catch {
              showToast('Clipboard unavailable', 'error');
            }
          }}
          className="inline-flex items-center gap-1 font-bold text-brand-purple dark:text-violet-300 hover:underline"
        >
          <Copy className="h-3.5 w-3.5" /> Copy Now
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Timestamp -> Date */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Timestamp → Date
            </h3>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as 'seconds' | 'milliseconds')}
              className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 px-2 py-1 text-xs font-semibold"
            >
              <option value="seconds">Seconds (s)</option>
              <option value="milliseconds">Milliseconds (ms)</option>
            </select>
          </div>
          <input
            type="text"
            value={timestampInput}
            onChange={(e) => setTimestampInput(e.target.value)}
            placeholder="e.g. 1796880000"
            className={`${inputClassName} font-mono`}
          />
          {parsedFromTimestamp && (
            <div className="space-y-1.5 text-xs bg-slate-50 dark:bg-navy-900 rounded-xl p-3">
              <p>
                <span className="text-slate-400">UTC:</span>{' '}
                <strong className="text-slate-900 dark:text-white">{parsedFromTimestamp.utc}</strong>
              </p>
              <p>
                <span className="text-slate-400">Local:</span>{' '}
                <strong className="text-slate-900 dark:text-white">{parsedFromTimestamp.local}</strong>
              </p>
              <p>
                <span className="text-slate-400">ISO 8601:</span>{' '}
                <code className="text-brand-purple dark:text-violet-300">{parsedFromTimestamp.iso}</code>
              </p>
            </div>
          )}
        </div>

        {/* Date -> Timestamp */}
        <div className="rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Date → Unix Timestamp
          </h3>
          <input
            type="datetime-local"
            value={dateTimeInput}
            onChange={(e) => setDateTimeInput(e.target.value)}
            className={inputClassName}
          />
          {parsedFromDate && (
            <div className="space-y-2 text-xs bg-slate-50 dark:bg-navy-900 rounded-xl p-3">
              <div className="flex items-center justify-between">
                <span>
                  <span className="text-slate-400">Seconds:</span>{' '}
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {parsedFromDate.seconds}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(String(parsedFromDate.seconds));
                      showToast('Seconds copied', 'success');
                    } catch {
                      showToast('Clipboard unavailable', 'error');
                    }
                  }}
                  className="text-brand-purple dark:text-violet-300 font-semibold hover:underline"
                >
                  Copy
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span>
                  <span className="text-slate-400">Milliseconds:</span>{' '}
                  <strong className="font-mono text-slate-900 dark:text-white">
                    {parsedFromDate.milliseconds}
                  </strong>
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(String(parsedFromDate.milliseconds));
                      showToast('Milliseconds copied', 'success');
                    } catch {
                      showToast('Clipboard unavailable', 'error');
                    }
                  }}
                  className="text-brand-purple dark:text-violet-300 font-semibold hover:underline"
                >
                  Copy
                </button>
              </div>
              <p>
                <span className="text-slate-400">UTC:</span> {parsedFromDate.utc}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 10. TIME DIFFERENCE CALCULATOR                                             */
/* -------------------------------------------------------------------------- */

export const TimeDifferenceCalculatorCard: React.FC = () => {
  const { showToast } = useToast();
  const [startTime, setStartTime] = useState('09:30:00');
  const [endTime, setEndTime] = useState('17:45:30');
  const [overnight, setOvernight] = useState(true);

  const diff = useMemo(() => {
    const parseSec = (t: string) => {
      const [h = 0, m = 0, s = 0] = t.split(':').map(Number);
      if (Number.isNaN(h) || Number.isNaN(m) || Number.isNaN(s)) return null;
      return h * 3600 + m * 60 + s;
    };
    const s1 = parseSec(startTime);
    const s2 = parseSec(endTime);
    if (s1 === null || s2 === null) return null;

    let delta = s2 - s1;
    if (delta < 0) {
      delta = overnight ? delta + 86_400 : Math.abs(delta);
    }

    const hours = Math.floor(delta / 3600);
    const minutes = Math.floor((delta % 3600) / 60);
    const seconds = delta % 60;
    const totalMinutes = (delta / 60).toFixed(2);

    return {
      hours,
      minutes,
      seconds,
      totalSeconds: delta,
      totalMinutes,
      formatted: `${hours}h ${minutes}m ${seconds}s`,
    };
  }, [startTime, endTime, overnight]);

  const copyResult = async () => {
    if (!diff) return;
    try {
      await navigator.clipboard.writeText(
        `Duration (${startTime} → ${endTime}): ${diff.formatted} (${diff.totalSeconds} seconds)`
      );
      showToast('Time difference copied', 'success');
    } catch {
      showToast('Clipboard unavailable', 'error');
    }
  };

  return (
    <section
      id="time-difference"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-fuchsia-500 to-brand-purple text-white shadow-sm">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Time Difference Calculator
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Find exact hours, minutes, seconds, and total duration between two clock times.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={copyResult}
            disabled={!diff}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
          <button
            type="button"
            onClick={() => {
              setStartTime('09:30:00');
              setEndTime('17:45:30');
              setOvernight(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Start Time
          </label>
          <input
            type="time"
            step="1"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className={inputClassName}
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            End Time
          </label>
          <input
            type="time"
            step="1"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className={inputClassName}
          />
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer">
        <input
          type="checkbox"
          checked={overnight}
          onChange={(e) => setOvernight(e.target.checked)}
          className="accent-brand-purple rounded"
        />
        Treat end time earlier than start time as next day (overnight shift)
      </label>

      {diff && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'Hours', value: diff.hours },
            { label: 'Minutes', value: diff.minutes },
            { label: 'Seconds', value: diff.seconds },
            { label: 'Total Duration', value: diff.formatted },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-3.5"
            >
              <span className="text-[11px] text-slate-400 block">{item.label}</span>
              <span className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
