export interface WorldCityOption {
  id: string;
  city: string;
  country: string;
  timeZone: string;
}

export const WORLD_CLOCK_CITIES: WorldCityOption[] = [
  { id: 'new-delhi', city: 'New Delhi', country: 'India', timeZone: 'Asia/Kolkata' },
  { id: 'mumbai', city: 'Mumbai', country: 'India', timeZone: 'Asia/Kolkata' },
  { id: 'patna', city: 'Patna', country: 'India', timeZone: 'Asia/Kolkata' },
  { id: 'london', city: 'London', country: 'United Kingdom', timeZone: 'Europe/London' },
  { id: 'new-york', city: 'New York', country: 'United States', timeZone: 'America/New_York' },
  { id: 'dubai', city: 'Dubai', country: 'UAE', timeZone: 'Asia/Dubai' },
  { id: 'singapore', city: 'Singapore', country: 'Singapore', timeZone: 'Asia/Singapore' },
  { id: 'tokyo', city: 'Tokyo', country: 'Japan', timeZone: 'Asia/Tokyo' },
  { id: 'sydney', city: 'Sydney', country: 'Australia', timeZone: 'Australia/Sydney' },
  { id: 'los-angeles', city: 'Los Angeles', country: 'United States', timeZone: 'America/Los_Angeles' },
  { id: 'toronto', city: 'Toronto', country: 'Canada', timeZone: 'America/Toronto' },
  { id: 'paris', city: 'Paris', country: 'France', timeZone: 'Europe/Paris' },
  // Additional searchable cities
  { id: 'berlin', city: 'Berlin', country: 'Germany', timeZone: 'Europe/Berlin' },
  { id: 'seoul', city: 'Seoul', country: 'South Korea', timeZone: 'Asia/Seoul' },
  { id: 'hong-kong', city: 'Hong Kong', country: 'China', timeZone: 'Asia/Hong_Kong' },
  { id: 'chicago', city: 'Chicago', country: 'United States', timeZone: 'America/Chicago' },
  { id: 'riyadh', city: 'Riyadh', country: 'Saudi Arabia', timeZone: 'Asia/Riyadh' },
  { id: 'kathmandu', city: 'Kathmandu', country: 'Nepal', timeZone: 'Asia/Kathmandu' },
  { id: 'dhaka', city: 'Dhaka', country: 'Bangladesh', timeZone: 'Asia/Dhaka' },
  { id: 'auckland', city: 'Auckland', country: 'New Zealand', timeZone: 'Pacific/Auckland' },
];

export const DEFAULT_WORLD_CITY_IDS = [
  'new-delhi',
  'mumbai',
  'patna',
  'london',
  'new-york',
  'dubai',
  'singapore',
  'tokyo',
  'sydney',
  'los-angeles',
  'toronto',
  'paris',
];

/**
 * Computes exact UTC offset in minutes for an instant in any IANA timezone via Intl.DateTimeFormat.
 */
export function getTimeZoneOffsetMinutes(date: Date, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const parts = formatter.formatToParts(date);
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const utcMillis = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
  return Math.round((utcMillis - date.getTime()) / 60_000);
}

export function formatOffsetMinutes(offsetMinutes: number): string {
  const sign = offsetMinutes >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTimeDifference(diffMinutes: number): string {
  if (diffMinutes === 0) return 'Same time';
  const sign = diffMinutes > 0 ? '+' : '-';
  const abs = Math.abs(diffMinutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  if (m === 0) return `${sign}${h}h`;
  return `${sign}${h}h ${m}m`;
}

export function isDaytimeInZone(date: Date, timeZone: string): boolean {
  const hourStr = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour: 'numeric',
    hour12: false,
  }).format(date);
  const hour = Number(hourStr) % 24;
  return hour >= 6 && hour < 18;
}

/**
 * Converts a local wall-clock date/time from sourceTz into destinationTz using iterative DST resolution.
 */
export function convertBetweenTimeZones(
  dateStr: string,
  timeStr: string,
  sourceTz: string,
  destTz: string
): {
  utcDate: Date;
  destFormattedDate: string;
  destFormattedTime: string;
  sourceOffset: string;
  destOffset: string;
  diffLabel: string;
  dstActiveSource: boolean;
  dstActiveDest: boolean;
} | null {
  const dateParts = dateStr.split('-').map(Number);
  const timeParts = timeStr.split(':').map(Number);
  if (dateParts.length !== 3 || timeParts.length < 2) return null;

  const [year, month, day] = dateParts;
  const [hour, minute, second = 0] = timeParts;
  if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) return null;

  // Initial UTC guess treating wall-clock as UTC, then refine twice for DST boundaries
  const wallUtcGuess = Date.UTC(year, month - 1, day, hour, minute, second);
  let offsetMin = getTimeZoneOffsetMinutes(new Date(wallUtcGuess), sourceTz);
  let resolved = new Date(wallUtcGuess - offsetMin * 60_000);
  const refinedOffset = getTimeZoneOffsetMinutes(resolved, sourceTz);
  if (refinedOffset !== offsetMin) {
    offsetMin = refinedOffset;
    resolved = new Date(wallUtcGuess - offsetMin * 60_000);
  }

  const destOffsetMin = getTimeZoneOffsetMinutes(resolved, destTz);
  const janOffsetSource = getTimeZoneOffsetMinutes(new Date(Date.UTC(year, 0, 1)), sourceTz);
  const julOffsetSource = getTimeZoneOffsetMinutes(new Date(Date.UTC(year, 6, 1)), sourceTz);
  const janOffsetDest = getTimeZoneOffsetMinutes(new Date(Date.UTC(year, 0, 1)), destTz);
  const julOffsetDest = getTimeZoneOffsetMinutes(new Date(Date.UTC(year, 6, 1)), destTz);

  const dstActiveSource =
    janOffsetSource !== julOffsetSource && offsetMin === Math.max(janOffsetSource, julOffsetSource);
  const dstActiveDest =
    janOffsetDest !== julOffsetDest && destOffsetMin === Math.max(janOffsetDest, julOffsetDest);

  const destFormattedDate = new Intl.DateTimeFormat('en-US', {
    timeZone: destTz,
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(resolved);

  const destFormattedTime = new Intl.DateTimeFormat('en-US', {
    timeZone: destTz,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  }).format(resolved);

  return {
    utcDate: resolved,
    destFormattedDate,
    destFormattedTime,
    sourceOffset: formatOffsetMinutes(offsetMin),
    destOffset: formatOffsetMinutes(destOffsetMin),
    diffLabel: formatTimeDifference(destOffsetMin - offsetMin),
    dstActiveSource,
    dstActiveDest,
  };
}

export type AlarmToneId = 'chime' | 'beep' | 'bell' | 'pulse';

export const ALARM_TONES: { id: AlarmToneId; label: string }[] = [
  { id: 'chime', label: 'Classic Chime' },
  { id: 'beep', label: 'Digital Beep' },
  { id: 'bell', label: 'Gentle Bell' },
  { id: 'pulse', label: 'Urgent Pulse' },
];

/**
 * Plays a short synthesized tone via Web Audio API so alarms and timers work offline with no external MP3s.
 */
export function playToneOnce(tone: AlarmToneId = 'chime'): void {
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const scheduleNote = (freq: number, startOffset: number, dur: number, type: OscillatorType, gainPeak = 0.22) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + dur + 0.02);
    };

    if (tone === 'chime') {
      scheduleNote(523.25, 0, 0.25, 'sine');
      scheduleNote(659.25, 0.2, 0.25, 'sine');
      scheduleNote(783.99, 0.4, 0.4, 'sine');
    } else if (tone === 'beep') {
      scheduleNote(880, 0, 0.14, 'square', 0.12);
      scheduleNote(880, 0.2, 0.14, 'square', 0.12);
      scheduleNote(880, 0.4, 0.14, 'square', 0.12);
    } else if (tone === 'bell') {
      scheduleNote(660, 0, 0.7, 'triangle', 0.24);
      scheduleNote(990, 0.03, 0.5, 'sine', 0.12);
    } else {
      scheduleNote(740, 0, 0.12, 'sawtooth', 0.12);
      scheduleNote(987.77, 0.15, 0.12, 'sawtooth', 0.12);
      scheduleNote(740, 0.3, 0.12, 'sawtooth', 0.12);
      scheduleNote(987.77, 0.45, 0.18, 'sawtooth', 0.12);
    }

    setTimeout(() => {
      ctx.close().catch(() => undefined);
    }, 1500);
  } catch {
    // Browser autoplay policy may block audio before user gesture
  }
}
