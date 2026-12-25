import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { PageHeader } from '../../components/common/PageHeader';
import { usePageSeo } from '../../hooks/usePageSeo';
import { useAppData } from '../../contexts/AppDataContext';
import {
  AlarmClockCard,
  CountdownTimerCard,
  DigitalClockCard,
  StopwatchCard,
  WorldClockCard,
} from './ClocksAndTimers';
import {
  DateCalculatorCard,
  TimeDifferenceCalculatorCard,
  TimeZoneConverterCard,
  UnixTimestampConverterCard,
  WorkingDaysCalculatorCard,
} from './CalculatorsAndConverters';

type TimeToolGroup = 'all' | 'clocks' | 'timers' | 'calculators';

const TOOL_JUMP_LIST: { id: string; label: string; group: Exclude<TimeToolGroup, 'all'> }[] = [
  { id: 'digital-clock', label: 'Digital Clock', group: 'clocks' },
  { id: 'world-clock', label: 'World Clock', group: 'clocks' },
  { id: 'alarm-clock', label: 'Alarm Clock', group: 'timers' },
  { id: 'stopwatch', label: 'Stopwatch', group: 'timers' },
  { id: 'countdown-timer', label: 'Countdown Timer', group: 'timers' },
  { id: 'timezone-converter', label: 'Time Zone Converter', group: 'calculators' },
  { id: 'date-calculator', label: 'Date & Age Calculator', group: 'calculators' },
  { id: 'working-days', label: 'Working Days', group: 'calculators' },
  { id: 'unix-timestamp', label: 'Unix Timestamp', group: 'calculators' },
  { id: 'time-difference', label: 'Time Difference', group: 'calculators' },
];

export const TimeToolsPage: React.FC = () => {
  usePageSeo(
    'Free Online Time Tools – Toolzy',
    'Digital clock, world clock with IANA cities, alarm clock, millisecond stopwatch, countdown timer, DST timezone converter, date & working days calculators, and Unix epoch converter.'
  );

  const { recordToolVisit } = useAppData();
  const [group, setGroup] = useState<TimeToolGroup>('all');

  useEffect(() => {
    recordToolVisit('time-tools-suite', 'Opened Time Tools dashboard');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const jumpTo = (id: string, toolGroup: Exclude<TimeToolGroup, 'all'>) => {
    if (group !== 'all' && group !== toolGroup) {
      setGroup('all');
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const showClocks = group === 'all' || group === 'clocks';
  const showTimers = group === 'all' || group === 'timers';
  const showCalcs = group === 'all' || group === 'calculators';

  return (
    <div className="space-y-6">
      <PageHeader
        title="Time Tools Dashboard"
        subtitle="10 precision clocks, alarms, timers, timezone converters, and date calculators powered by your browser's Intl API."
        backTo="/"
        backLabel="Back to Dashboard"
        badge="10 Tools"
      />

      {/* Quick Group Filter + Jump Navigation */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-4 sm:p-5 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'all', label: 'All 10 Tools' },
              { id: 'clocks', label: 'Clocks (2)' },
              { id: 'timers', label: 'Alarms & Timers (3)' },
              { id: 'calculators', label: 'Converters & Calculators (5)' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setGroup(item.id as TimeToolGroup)}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
                  group === item.id
                    ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
                    : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 text-slate-700 dark:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Clock className="h-3.5 w-3.5 text-brand-purple" />
            Quick Jump
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-1">
          {TOOL_JUMP_LIST.map((tool) => (
            <button
              key={tool.id}
              type="button"
              onClick={() => jumpTo(tool.id, tool.group)}
              className="rounded-full border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/70 px-3 py-1 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:border-brand-purple/50 hover:text-brand-purple dark:hover:text-violet-300 transition-colors"
            >
              {tool.label}
            </button>
          ))}
        </div>
      </section>

      {/* Clocks */}
      {showClocks && (
        <div className="space-y-6">
          <DigitalClockCard />
          <WorldClockCard />
        </div>
      )}

      {/* Alarms, Stopwatch & Countdown */}
      {showTimers && (
        <div className="space-y-6">
          <AlarmClockCard />
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <StopwatchCard />
            <CountdownTimerCard />
          </div>
        </div>
      )}

      {/* Calculators & Converters */}
      {showCalcs && (
        <div className="space-y-6">
          <TimeZoneConverterCard />
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <DateCalculatorCard />
            <WorkingDaysCalculatorCard />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
            <UnixTimestampConverterCard />
            <TimeDifferenceCalculatorCard />
          </div>
        </div>
      )}

      {/* SEO Overview Section */}
      <section className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-2">
        <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
          About Toolzy Free Online Time Tools
        </h2>
        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
          All Toolzy time utilities run directly in your browser using the native Internationalization
          (Intl) IANA timezone database and Web Audio API. Track live clocks across New Delhi, Patna,
          Mumbai, London, New York, Dubai, Singapore, Tokyo, Sydney, Los Angeles, Toronto, and Paris,
          calculate working days with Indian public holidays, or convert DST-aware timezones and Unix
          timestamps without server delays.
        </p>
      </section>
    </div>
  );
};
