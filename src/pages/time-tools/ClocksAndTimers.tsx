import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlarmClock,
  Bell,
  BellOff,
  Clock,
  Copy,
  Flag,
  Globe,
  Info,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  Square,
  Sun,
  Timer,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import {
  ALARM_TONES,
  AlarmToneId,
  DEFAULT_WORLD_CITY_IDS,
  WORLD_CLOCK_CITIES,
  formatOffsetMinutes,
  formatTimeDifference,
  getTimeZoneOffsetMinutes,
  isDaytimeInZone,
  playToneOnce,
} from '../../utils/timeTools';
import { inputClassName } from '../../components/common/FormField';

/* -------------------------------------------------------------------------- */
/* 1. DIGITAL CLOCK                                                           */
/* -------------------------------------------------------------------------- */

export const DigitalClockCard: React.FC = () => {
  const { showToast } = useToast();
  const [now, setNow] = useState(() => new Date());
  const [use24Hour, setUse24Hour] = useState(false);
  const [showSeconds, setShowSeconds] = useState(true);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 250);
    return () => clearInterval(id);
  }, []);

  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  const offsetLabel = formatOffsetMinutes(-now.getTimezoneOffset());

  const formattedTime = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    ...(showSeconds ? { second: '2-digit' } : {}),
    hour12: !use24Hour,
  }).format(now);

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(now);

  const copyResult = async () => {
    try {
      await navigator.clipboard.writeText(`${formattedTime} — ${formattedDate} (${localTz} ${offsetLabel})`);
      showToast('Current local time copied', 'success');
    } catch {
      showToast('Clipboard unavailable', 'error');
    }
  };

  return (
    <section
      id="digital-clock"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-blue text-white shadow-sm">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Digital Clock
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live local time with 12h/24h toggle, seconds, date, day, and IANA timezone.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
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
              setUse24Hour(false);
              setShowSeconds(true);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-gradient-to-br from-brand-purple/10 via-indigo-500/5 to-brand-blue/10 dark:from-brand-purple/20 dark:via-navy-900 dark:to-brand-blue/20 border border-brand-purple/20 p-6 text-center space-y-2">
        <p className="font-mono text-4xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {formattedTime}
        </p>
        <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-slate-200">
          {formattedDate}
        </p>
        <p className="inline-flex items-center gap-1.5 rounded-full bg-white/80 dark:bg-navy-850/90 px-3 py-1 text-xs font-semibold text-brand-purple dark:text-violet-300 border border-slate-200/70 dark:border-slate-700">
          <Globe className="h-3.5 w-3.5" />
          {localTz} ({offsetLabel})
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setUse24Hour((v) => !v)}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            use24Hour
              ? 'bg-gradient-to-r from-brand-purple to-brand-blue text-white shadow-sm'
              : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 text-slate-700 dark:text-slate-200'
          }`}
        >
          Format: {use24Hour ? '24-Hour' : '12-Hour (AM/PM)'}
        </button>

        <button
          type="button"
          onClick={() => setShowSeconds((v) => !v)}
          className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
            showSeconds
              ? 'bg-slate-900 dark:bg-navy-700 text-white'
              : 'border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 text-slate-700 dark:text-slate-200'
          }`}
        >
          Seconds: {showSeconds ? 'Shown' : 'Hidden'}
        </button>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. WORLD CLOCK                                                             */
/* -------------------------------------------------------------------------- */

export const WorldClockCard: React.FC = () => {
  const { showToast } = useToast();
  const [selectedCityIds, setSelectedCityIds] = useLocalStorage<string[]>(
    'toolzy_world_cities_v1',
    DEFAULT_WORLD_CITY_IDS
  );
  const [search, setSearch] = useState('');
  const [compareOffsetHours, setCompareOffsetHours] = useState(0);
  const [use24Hour, setUse24Hour] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const referenceInstant = useMemo(
    () => new Date(now.getTime() + compareOffsetHours * 3600_000),
    [now, compareOffsetHours]
  );

  const localOffsetMin = -referenceInstant.getTimezoneOffset();

  const activeCities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return selectedCityIds
      .map((id) => WORLD_CLOCK_CITIES.find((c) => c.id === id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c))
      .filter((c) => !q || c.city.toLowerCase().includes(q) || c.country.toLowerCase().includes(q));
  }, [selectedCityIds, search]);

  const addableCities = useMemo(() => {
    const q = search.trim().toLowerCase();
    return WORLD_CLOCK_CITIES.filter(
      (c) =>
        !selectedCityIds.includes(c.id) &&
        (!q ||
          c.city.toLowerCase().includes(q) ||
          c.country.toLowerCase().includes(q) ||
          c.timeZone.toLowerCase().includes(q))
    );
  }, [selectedCityIds, search]);

  const addCity = (id: string) => {
    if (!selectedCityIds.includes(id)) {
      setSelectedCityIds((prev) => [...prev, id]);
    }
  };

  const removeCity = (id: string) => {
    setSelectedCityIds((prev) => prev.filter((item) => item !== id));
  };

  const copySummary = async () => {
    const lines = activeCities.map((c) => {
      const t = new Intl.DateTimeFormat('en-US', {
        timeZone: c.timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: !use24Hour,
      }).format(referenceInstant);
      const d = new Intl.DateTimeFormat('en-US', {
        timeZone: c.timeZone,
        month: 'short',
        day: 'numeric',
      }).format(referenceInstant);
      return `${c.city}: ${t} (${d})`;
    });
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('World clock comparison copied', 'success');
    } catch {
      showToast('Clipboard unavailable', 'error');
    }
  };

  return (
    <section
      id="world-clock"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 text-white shadow-sm">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              World Clock & Zone Comparison
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Live IANA city clocks with day/night badges, timezone differences, and comparison slider.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUse24Hour((v) => !v)}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            {use24Hour ? '24h' : '12h'}
          </button>
          <button
            type="button"
            onClick={copySummary}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <Copy className="h-3.5 w-3.5" /> Copy
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCityIds(DEFAULT_WORLD_CITY_IDS);
              setSearch('');
              setCompareOffsetHours(0);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* Search & Compare Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search cities (New Delhi, Patna, London, Tokyo...)"
            className={`${inputClassName} pl-10`}
          />
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-navy-900 px-3.5 py-2">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 shrink-0">
            Compare Offset: {compareOffsetHours === 0 ? 'Live Now' : `${compareOffsetHours > 0 ? '+' : ''}${compareOffsetHours}h`}
          </span>
          <input
            type="range"
            min={-12}
            max={12}
            step={1}
            value={compareOffsetHours}
            onChange={(e) => setCompareOffsetHours(Number(e.target.value))}
            aria-label="Compare timezone offset in hours"
            className="w-full accent-brand-purple"
          />
        </div>
      </div>

      {/* Addable Cities Chips */}
      {addableCities.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mr-1">
            Add city:
          </span>
          {addableCities.slice(0, 8).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => addCity(c.id)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-brand-purple/50 hover:text-brand-purple transition-colors"
            >
              <Plus className="h-3 w-3" />
              {c.city}
            </button>
          ))}
        </div>
      )}

      {/* City Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {activeCities.map((city) => {
          const isDay = isDaytimeInZone(referenceInstant, city.timeZone);
          const cityOffsetMin = getTimeZoneOffsetMinutes(referenceInstant, city.timeZone);
          const diffStr = formatTimeDifference(cityOffsetMin - localOffsetMin);

          const timeStr = new Intl.DateTimeFormat('en-US', {
            timeZone: city.timeZone,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
            hour12: !use24Hour,
          }).format(referenceInstant);

          const dateStr = new Intl.DateTimeFormat('en-US', {
            timeZone: city.timeZone,
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          }).format(referenceInstant);

          return (
            <div
              key={city.id}
              className="group relative rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-navy-900/70 p-3.5 hover:border-brand-purple/40 transition-all"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                      {city.city}
                    </h3>
                    {isDay ? (
                      <Sun className="h-3.5 w-3.5 text-amber-500 shrink-0" aria-label="Daytime" />
                    ) : (
                      <Moon className="h-3.5 w-3.5 text-indigo-400 shrink-0" aria-label="Nighttime" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {city.country} · {diffStr}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => removeCity(city.id)}
                  aria-label={`Remove ${city.city}`}
                  className="rounded-lg p-1 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <p className="mt-2 font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                {timeStr}
              </p>
              <div className="mt-0.5 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                <span>{dateStr}</span>
                <span>{isDay ? 'Day' : 'Night'}</span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. ALARM CLOCK                                                             */
/* -------------------------------------------------------------------------- */

interface AlarmItem {
  id: string;
  hour24: number;
  minute: number;
  label: string;
  tone: AlarmToneId;
  enabled: boolean;
  lastTriggeredKey?: string;
}

export const AlarmClockCard: React.FC = () => {
  const { showToast } = useToast();
  const [alarms, setAlarms] = useLocalStorage<AlarmItem[]>('toolzy_alarms_v1', []);
  const [inputMode, setInputMode] = useState<'12h' | '24h'>('12h');
  const [hourInput, setHourInput] = useState('07');
  const [minuteInput, setMinuteInput] = useState('00');
  const [ampm, setAmpm] = useState<'AM' | 'PM'>('AM');
  const [labelInput, setLabelInput] = useState('Morning Reminder');
  const [toneInput, setToneInput] = useState<AlarmToneId>('chime');
  const [ringingAlarm, setRingingAlarm] = useState<AlarmItem | null>(null);
  const [notifPerm, setNotifPerm] = useState<string>(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  // Check alarms every second
  useEffect(() => {
    const id = setInterval(() => {
      const now = new Date();
      if (now.getSeconds() > 2) return;
      const curH = now.getHours();
      const curM = now.getMinutes();
      const triggerKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${curH}-${curM}`;

      setAlarms((prev) => {
        let changed = false;
        const next = prev.map((alarm) => {
          if (
            alarm.enabled &&
            alarm.hour24 === curH &&
            alarm.minute === curM &&
            alarm.lastTriggeredKey !== triggerKey
          ) {
            changed = true;
            setRingingAlarm(alarm);
            if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
              try {
                new Notification(`Alarm: ${alarm.label || 'Toolzy Alarm'}`, {
                  body: `It is ${String(curH).padStart(2, '0')}:${String(curM).padStart(2, '0')}`,
                });
              } catch {
                // Ignore browser notification error
              }
            }
            return { ...alarm, lastTriggeredKey: triggerKey };
          }
          return alarm;
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [setAlarms]);

  // Repeat alarm audio while ringing
  useEffect(() => {
    if (!ringingAlarm) return;
    playToneOnce(ringingAlarm.tone);
    const loop = setInterval(() => {
      playToneOnce(ringingAlarm.tone);
    }, 2200);
    return () => clearInterval(loop);
  }, [ringingAlarm]);

  const requestNotifPermission = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Browser notifications are not supported here', 'error');
      return;
    }
    try {
      const res = await Notification.requestPermission();
      setNotifPerm(res);
      showToast(
        res === 'granted' ? 'Browser notifications enabled' : `Notification status: ${res}`,
        res === 'granted' ? 'success' : 'info'
      );
    } catch {
      showToast('Could not request notification permission', 'error');
    }
  };

  const handleAddAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    let h = parseInt(hourInput, 10);
    const m = parseInt(minuteInput, 10);

    if (Number.isNaN(m) || m < 0 || m > 59) {
      showToast('Minutes must be between 00 and 59', 'error');
      return;
    }

    if (inputMode === '12h') {
      if (Number.isNaN(h) || h < 1 || h > 12) {
        showToast('Hour must be between 1 and 12 in 12-hour mode', 'error');
        return;
      }
      if (ampm === 'AM') {
        h = h === 12 ? 0 : h;
      } else {
        h = h === 12 ? 12 : h + 12;
      }
    } else if (Number.isNaN(h) || h < 0 || h > 23) {
      showToast('Hour must be between 00 and 23 in 24-hour mode', 'error');
      return;
    }

    const newAlarm: AlarmItem = {
      id: `alm-${Date.now()}`,
      hour24: h,
      minute: m,
      label: labelInput.trim() || 'Alarm',
      tone: toneInput,
      enabled: true,
    };
    setAlarms((prev) => [...prev, newAlarm]);
    showToast('Alarm added', 'success');
  };

  const handleSnooze = () => {
    if (!ringingAlarm) return;
    const snoozeDate = new Date(Date.now() + 5 * 60_000);
    const snoozed: AlarmItem = {
      id: `alm-snooze-${Date.now()}`,
      hour24: snoozeDate.getHours(),
      minute: snoozeDate.getMinutes(),
      label: `${ringingAlarm.label} (Snoozed +5m)`,
      tone: ringingAlarm.tone,
      enabled: true,
    };
    setAlarms((prev) => [...prev, snoozed]);
    setRingingAlarm(null);
    showToast('Snoozed for 5 minutes', 'info');
  };

  const formatAlarmDisplay = (alarm: AlarmItem) => {
    if (inputMode === '24h') {
      return `${String(alarm.hour24).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')}`;
    }
    const period = alarm.hour24 >= 12 ? 'PM' : 'AM';
    const h12 = alarm.hour24 % 12 === 0 ? 12 : alarm.hour24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(alarm.minute).padStart(2, '0')} ${period}`;
  };

  return (
    <section
      id="alarm-clock"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 to-purple-600 text-white shadow-sm">
            <AlarmClock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Alarm Clock
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Multiple alarms with 12h/24h input, custom Web Audio tones, snooze, and stop controls.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setAlarms([]);
            setRingingAlarm(null);
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset All
        </button>
      </div>

      {/* Required Browser Alarm Limitation Notice */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-200">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-500" />
          <p>
            <strong>Browser Alarm Requirement:</strong> Browser-based alarms require this page/tab
            to remain open and your browser/device to permit audio playback and notifications.
          </p>
        </div>
        {notifPerm !== 'granted' && notifPerm !== 'unsupported' && (
          <button
            type="button"
            onClick={requestNotifPermission}
            className="shrink-0 rounded-xl bg-amber-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-600"
          >
            Allow Notifications
          </button>
        )}
      </div>

      {/* Ringing Banner */}
      {ringingAlarm && (
        <div className="rounded-2xl border border-rose-500 bg-gradient-to-r from-rose-500/15 to-brand-purple/15 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pulse">
          <div>
            <p className="text-sm font-extrabold text-rose-600 dark:text-rose-300">
              Alarm Ringing: {ringingAlarm.label}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {formatAlarmDisplay(ringingAlarm)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleSnooze}
              className="rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-navy-900 px-4 py-2 text-xs font-bold text-slate-800 dark:text-white"
            >
              Snooze (+5m)
            </button>
            <button
              type="button"
              onClick={() => setRingingAlarm(null)}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500"
            >
              Stop Alarm
            </button>
          </div>
        </div>
      )}

      {/* Add Alarm Form */}
      <form onSubmit={handleAddAlarm} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Format
          </label>
          <select
            value={inputMode}
            onChange={(e) => {
              const mode = e.target.value as '12h' | '24h';
              setInputMode(mode);
              setHourInput(mode === '12h' ? '07' : '07');
            }}
            className={inputClassName}
          >
            <option value="12h">12-Hour (AM/PM)</option>
            <option value="24h">24-Hour</option>
          </select>
        </div>

        <div className="flex gap-2">
          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Hour
            </label>
            <input
              type="number"
              min={inputMode === '12h' ? 1 : 0}
              max={inputMode === '12h' ? 12 : 23}
              value={hourInput}
              onChange={(e) => setHourInput(e.target.value)}
              className={inputClassName}
            />
          </div>
          <div className="flex-1">
            <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Min
            </label>
            <input
              type="number"
              min={0}
              max={59}
              value={minuteInput}
              onChange={(e) => setMinuteInput(e.target.value)}
              className={inputClassName}
            />
          </div>
          {inputMode === '12h' && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                AM/PM
              </label>
              <select
                value={ampm}
                onChange={(e) => setAmpm(e.target.value as 'AM' | 'PM')}
                className={inputClassName}
              >
                <option value="AM">AM</option>
                <option value="PM">PM</option>
              </select>
            </div>
          )}
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Label
          </label>
          <input
            type="text"
            value={labelInput}
            onChange={(e) => setLabelInput(e.target.value)}
            placeholder="Alarm label"
            className={inputClassName}
          />
        </div>

        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Alarm Sound
          </label>
          <div className="flex gap-1.5">
            <select
              value={toneInput}
              onChange={(e) => setToneInput(e.target.value as AlarmToneId)}
              className={inputClassName}
            >
              {ALARM_TONES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => playToneOnce(toneInput)}
              title="Preview alarm sound"
              aria-label="Preview alarm sound"
              className="rounded-xl border border-slate-200 dark:border-slate-700 px-3 hover:bg-slate-100 dark:hover:bg-navy-800"
            >
              <Volume2 className="h-4 w-4 text-brand-purple" />
            </button>
          </div>
        </div>

        <button
          type="submit"
          className="sm:col-span-2 lg:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2.5 text-sm font-bold text-white hover:opacity-95"
        >
          <Plus className="h-4 w-4" />
          Add Alarm
        </button>
      </form>

      {/* Alarms List */}
      {alarms.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
          No alarms scheduled yet. Add one above to get started.
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {alarms.map((alarm) => (
            <div
              key={alarm.id}
              className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 transition-all ${
                alarm.enabled
                  ? 'border-brand-purple/30 bg-slate-50/70 dark:bg-navy-900/70'
                  : 'border-slate-200 dark:border-slate-800 opacity-60'
              }`}
            >
              <div>
                <p className="font-mono text-xl font-extrabold text-slate-900 dark:text-white">
                  {formatAlarmDisplay(alarm)}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {alarm.label} · {ALARM_TONES.find((t) => t.id === alarm.tone)?.label}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setAlarms((prev) =>
                      prev.map((a) => (a.id === alarm.id ? { ...a, enabled: !a.enabled } : a))
                    )
                  }
                  aria-label={alarm.enabled ? 'Disable alarm' : 'Enable alarm'}
                  className={`rounded-xl px-3 py-1.5 text-xs font-bold inline-flex items-center gap-1 ${
                    alarm.enabled
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-slate-200 dark:bg-navy-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {alarm.enabled ? <Bell className="h-3.5 w-3.5" /> : <BellOff className="h-3.5 w-3.5" />}
                  {alarm.enabled ? 'On' : 'Off'}
                </button>
                <button
                  type="button"
                  onClick={() => setAlarms((prev) => prev.filter((a) => a.id !== alarm.id))}
                  aria-label="Delete alarm"
                  className="rounded-xl p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. STOPWATCH                                                               */
/* -------------------------------------------------------------------------- */

function formatStopwatchMs(ms: number): string {
  const totalMs = Math.max(0, Math.floor(ms));
  const hrs = Math.floor(totalMs / 3_600_000);
  const mins = Math.floor((totalMs % 3_600_000) / 60_000);
  const secs = Math.floor((totalMs % 60_000) / 1000);
  const millis = totalMs % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(
    2,
    '0'
  )}.${String(millis).padStart(3, '0')}`;
}

export const StopwatchCard: React.FC = () => {
  const { showToast } = useToast();
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<{ index: number; lapMs: number; totalMs: number }[]>([]);
  const baseElapsedRef = useRef(0);
  const startTimeRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    startTimeRef.current = performance.now();
    const id = setInterval(() => {
      setElapsedMs(baseElapsedRef.current + (performance.now() - startTimeRef.current));
    }, 31);
    return () => clearInterval(id);
  }, [running]);

  const handleStartPause = () => {
    if (running) {
      baseElapsedRef.current = elapsedMs;
      setRunning(false);
    } else {
      setRunning(true);
    }
  };

  const handleReset = () => {
    setRunning(false);
    baseElapsedRef.current = 0;
    setElapsedMs(0);
    setLaps([]);
  };

  const handleLap = () => {
    const prevTotal = laps.length > 0 ? laps[0].totalMs : 0;
    const lapMs = Math.max(0, elapsedMs - prevTotal);
    setLaps((prev) => [{ index: prev.length + 1, lapMs, totalMs: elapsedMs }, ...prev]);
  };

  const copyLaps = async () => {
    const summary = [
      `Stopwatch: ${formatStopwatchMs(elapsedMs)}`,
      ...laps.map((l) => `Lap #${l.index}: ${formatStopwatchMs(l.lapMs)} (Total ${formatStopwatchMs(l.totalMs)})`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      showToast('Stopwatch & lap times copied', 'success');
    } catch {
      showToast('Clipboard unavailable', 'error');
    }
  };

  return (
    <section
      id="stopwatch"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
            <Timer className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Stopwatch
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Millisecond-accurate stopwatch with unlimited lap records.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={copyLaps}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
        >
          <Copy className="h-3.5 w-3.5" /> Copy
        </button>
      </div>

      <div className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-5 text-center">
        <p className="font-mono text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {formatStopwatchMs(elapsedMs)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleStartPause}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:opacity-95"
        >
          {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {running ? 'Pause' : elapsedMs > 0 ? 'Resume' : 'Start'}
        </button>
        <button
          type="button"
          onClick={handleLap}
          disabled={!running && elapsedMs === 0}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200 disabled:opacity-40"
        >
          <Flag className="h-4 w-4 text-brand-blue" />
          Lap
        </button>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200"
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </button>
      </div>

      {laps.length > 0 && (
        <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-navy-900/50">
          {laps.map((lap) => (
            <div key={lap.index} className="flex items-center justify-between px-3.5 py-2 text-xs">
              <span className="font-bold text-slate-500 dark:text-slate-400">Lap #{lap.index}</span>
              <span className="font-mono font-semibold text-brand-purple dark:text-violet-300">
                +{formatStopwatchMs(lap.lapMs)}
              </span>
              <span className="font-mono text-slate-700 dark:text-slate-200">
                {formatStopwatchMs(lap.totalMs)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. COUNTDOWN TIMER                                                         */
/* -------------------------------------------------------------------------- */

const TIMER_PRESETS = [
  { label: '1 min', seconds: 60 },
  { label: '5 min', seconds: 300 },
  { label: '10 min', seconds: 600 },
  { label: '15 min', seconds: 900 },
  { label: '30 min', seconds: 1800 },
  { label: '1 hour', seconds: 3600 },
];

export const CountdownTimerCard: React.FC = () => {
  const { showToast } = useToast();
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(5);
  const [seconds, setSeconds] = useState(0);

  const [totalSeconds, setTotalSeconds] = useState(300);
  const [remainingMs, setRemainingMs] = useState(300_000);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'completed'>('idle');
  const endTimestampRef = useRef(0);

  useEffect(() => {
    if (status !== 'running') return;
    endTimestampRef.current = Date.now() + remainingMs;
    const id = setInterval(() => {
      const left = Math.max(0, endTimestampRef.current - Date.now());
      setRemainingMs(left);
      if (left <= 0) {
        setStatus('completed');
        playToneOnce('chime');
        showToast('Countdown Timer completed!', 'success');
      }
    }, 100);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  useEffect(() => {
    if (status !== 'completed') return;
    const loop = setInterval(() => playToneOnce('chime'), 2500);
    return () => clearInterval(loop);
  }, [status]);

  const applyPreset = (secs: number) => {
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    setHours(h);
    setMinutes(m);
    setSeconds(s);
    setTotalSeconds(secs);
    setRemainingMs(secs * 1000);
    setStatus('idle');
  };

  const startFromInputs = () => {
    const computed = Math.max(0, hours * 3600 + minutes * 60 + seconds);
    if (computed <= 0) {
      showToast('Enter a duration greater than 0 seconds', 'error');
      return;
    }
    if (status === 'idle' || status === 'completed') {
      setTotalSeconds(computed);
      setRemainingMs(computed * 1000);
    }
    setStatus('running');
  };

  const resetTimer = () => {
    const computed = Math.max(0, hours * 3600 + minutes * 60 + seconds);
    setTotalSeconds(computed);
    setRemainingMs(computed * 1000);
    setStatus('idle');
  };

  const dispSec = Math.ceil(remainingMs / 1000);
  const dispH = Math.floor(dispSec / 3600);
  const dispM = Math.floor((dispSec % 3600) / 60);
  const dispS = dispSec % 60;
  const displayStr = `${String(dispH).padStart(2, '0')}:${String(dispM).padStart(2, '0')}:${String(dispS).padStart(2, '0')}`;
  const pct = totalSeconds > 0 ? Math.min(100, Math.max(0, (remainingMs / (totalSeconds * 1000)) * 100)) : 0;

  return (
    <section
      id="countdown-timer"
      className="rounded-3xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-navy-850 p-5 sm:p-6 shadow-sm space-y-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
              Countdown Timer
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Custom H/M/S countdown with quick presets and audio completion alert.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(displayStr);
              showToast('Remaining time copied', 'success');
            } catch {
              showToast('Clipboard unavailable', 'error');
            }
          }}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-navy-800"
        >
          <Copy className="h-3.5 w-3.5" /> Copy
        </button>
      </div>

      {/* Presets */}
      <div className="flex flex-wrap gap-1.5">
        {TIMER_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => applyPreset(p.seconds)}
            className="rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-navy-900 px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-brand-purple/50 hover:text-brand-purple transition-colors"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Display + Progress */}
      <div className="rounded-2xl bg-slate-50 dark:bg-navy-900 border border-slate-200/70 dark:border-slate-800 p-5 text-center space-y-3">
        <p
          className={`font-mono text-3xl sm:text-4xl font-extrabold tracking-tight ${
            status === 'completed' ? 'text-rose-500 animate-pulse' : 'text-slate-900 dark:text-white'
          }`}
        >
          {displayStr}
        </p>
        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-navy-800 overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-brand-purple to-brand-blue transition-all duration-150"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* H/M/S Inputs */}
      <div className="grid grid-cols-3 gap-2.5">
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Hours
          </label>
          <input
            type="number"
            min={0}
            max={99}
            disabled={status === 'running'}
            value={hours}
            onChange={(e) => {
              const v = Math.max(0, Number(e.target.value) || 0);
              setHours(v);
              if (status === 'idle') {
                const tot = v * 3600 + minutes * 60 + seconds;
                setTotalSeconds(tot);
                setRemainingMs(tot * 1000);
              }
            }}
            className={inputClassName}
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Minutes
          </label>
          <input
            type="number"
            min={0}
            max={59}
            disabled={status === 'running'}
            value={minutes}
            onChange={(e) => {
              const v = Math.min(59, Math.max(0, Number(e.target.value) || 0));
              setMinutes(v);
              if (status === 'idle') {
                const tot = hours * 3600 + v * 60 + seconds;
                setTotalSeconds(tot);
                setRemainingMs(tot * 1000);
              }
            }}
            className={inputClassName}
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
            Seconds
          </label>
          <input
            type="number"
            min={0}
            max={59}
            disabled={status === 'running'}
            value={seconds}
            onChange={(e) => {
              const v = Math.min(59, Math.max(0, Number(e.target.value) || 0));
              setSeconds(v);
              if (status === 'idle') {
                const tot = hours * 3600 + minutes * 60 + v;
                setTotalSeconds(tot);
                setRemainingMs(tot * 1000);
              }
            }}
            className={inputClassName}
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-wrap gap-2">
        {status === 'running' ? (
          <button
            type="button"
            onClick={() => setStatus('paused')}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-amber-600"
          >
            <Pause className="h-4 w-4" /> Pause
          </button>
        ) : status === 'completed' ? (
          <button
            type="button"
            onClick={resetTimer}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-rose-500"
          >
            <Square className="h-4 w-4" /> Stop Sound
          </button>
        ) : (
          <button
            type="button"
            onClick={startFromInputs}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-brand-purple to-brand-blue px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:opacity-95"
          >
            <Play className="h-4 w-4" /> {status === 'paused' ? 'Resume' : 'Start'}
          </button>
        )}

        <button
          type="button"
          onClick={resetTimer}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200"
        >
          <RotateCcw className="h-4 w-4" /> Reset
        </button>
      </div>
    </section>
  );
};
