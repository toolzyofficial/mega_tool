import rawData from './indianFestivals.json';

export type FestivalCommunity =
  | 'Hindu'
  | 'Muslim'
  | 'Sikh'
  | 'Christian'
  | 'Buddhist'
  | 'Jain'
  | 'National / Secular';

export type FestivalClassification =
  | 'Public Holiday'
  | 'Restricted Holiday'
  | 'Religious Festival'
  | 'Cultural Event'
  | 'Observance';

export interface FestivalEvent {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  community: FestivalCommunity;
  classification: FestivalClassification;
  states: string[];
  tithi?: string;
  isFixedDate: boolean;
  tentative: boolean;
  moonSighting: boolean;
  shortDescription: string;
  culturalSignificance: string;
  whyCelebrated: string;
  traditions: string[];
  regionalImportance: string;
  regionalVariationNote?: string;
}

interface RawFixedEvent {
  id: string;
  name: string;
  month: number;
  day: number;
  community: FestivalCommunity;
  classification: FestivalClassification;
  states: string[];
  tithi?: string;
  shortDescription: string;
  culturalSignificance: string;
  whyCelebrated: string;
  traditions: string[];
  regionalImportance: string;
  regionalVariationNote?: string;
}

interface RawDatedEvent {
  id: string;
  name: string;
  dates: Record<string, string>;
  community: FestivalCommunity;
  classification: FestivalClassification;
  states: string[];
  tithi?: string;
  tentative?: boolean;
  moonSighting?: boolean;
  shortDescription: string;
  culturalSignificance: string;
  whyCelebrated: string;
  traditions: string[];
  regionalImportance: string;
  regionalVariationNote?: string;
}

const dataset = rawData as {
  metadata: {
    version: string;
    verifiedYears: number[];
    notes: string;
  };
  fixedAnnualEvents: RawFixedEvent[];
  datedEvents: RawDatedEvent[];
};

export const VERIFIED_LUNAR_YEARS: number[] = dataset.metadata.verifiedYears;
export const FESTIVAL_DATASET_NOTES: string = dataset.metadata.notes;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function getFestivalsForYear(year: number): FestivalEvent[] {
  const results: FestivalEvent[] = [];

  for (const ev of dataset.fixedAnnualEvents) {
    const dateStr = `${year}-${pad2(ev.month)}-${pad2(ev.day)}`;
    results.push({
      id: `${ev.id}-${year}`,
      name: ev.name,
      date: dateStr,
      year,
      month: ev.month,
      day: ev.day,
      community: ev.community,
      classification: ev.classification,
      states: ev.states,
      tithi: ev.tithi,
      isFixedDate: true,
      tentative: false,
      moonSighting: false,
      shortDescription: ev.shortDescription,
      culturalSignificance: ev.culturalSignificance,
      whyCelebrated: ev.whyCelebrated,
      traditions: ev.traditions,
      regionalImportance: ev.regionalImportance,
      regionalVariationNote: ev.regionalVariationNote,
    });
  }

  const yearKey = String(year);
  for (const ev of dataset.datedEvents) {
    const dateStr = ev.dates[yearKey];
    if (!dateStr) continue;
    const [y, m, d] = dateStr.split('-').map(Number);
    if (!y || !m || !d) continue;
    results.push({
      id: `${ev.id}-${year}`,
      name: ev.name,
      date: dateStr,
      year: y,
      month: m,
      day: d,
      community: ev.community,
      classification: ev.classification,
      states: ev.states,
      tithi: ev.tithi,
      isFixedDate: false,
      tentative: Boolean(ev.tentative),
      moonSighting: Boolean(ev.moonSighting),
      shortDescription: ev.shortDescription,
      culturalSignificance: ev.culturalSignificance,
      whyCelebrated: ev.whyCelebrated,
      traditions: ev.traditions,
      regionalImportance: ev.regionalImportance,
      regionalVariationNote: ev.regionalVariationNote,
    });
  }

  return results.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

export function getPublicHolidayMap(year: number): Map<string, FestivalEvent> {
  const map = new Map<string, FestivalEvent>();
  const events = getFestivalsForYear(year);
  for (const ev of events) {
    if (ev.classification === 'Public Holiday' && !map.has(ev.date)) {
      map.set(ev.date, ev);
    }
  }
  return map;
}

export function isBiharFestival(ev: FestivalEvent): boolean {
  return ev.states.some(
    (s) => s.toLowerCase().includes('bihar') || s.toLowerCase().includes('mithila') || s.toLowerCase().includes('madhepura')
  );
}
