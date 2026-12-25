export interface IndianCityLocation {
  id: string;
  name: string;
  state: string;
  lat: number;
  lon: number;
}

export const INDIAN_CITIES: IndianCityLocation[] = [
  { id: 'patna', name: 'Patna', state: 'Bihar', lat: 25.5941, lon: 85.1376 },
  { id: 'madhepura', name: 'Madhepura (Kosi)', state: 'Bihar', lat: 25.9212, lon: 86.7945 },
  { id: 'gaya', name: 'Gaya', state: 'Bihar', lat: 24.7914, lon: 85.0002 },
  { id: 'darbhanga', name: 'Darbhanga (Mithila)', state: 'Bihar', lat: 26.1542, lon: 85.8918 },
  { id: 'delhi', name: 'New Delhi', state: 'Delhi', lat: 28.6139, lon: 77.209 },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', lat: 19.076, lon: 72.8777 },
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal', lat: 22.5726, lon: 88.3639 },
  { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lon: 82.9739 },
  { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lon: 77.5946 },
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lon: 80.2707 },
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.385, lon: 78.4867 },
  { id: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lon: 72.5714 },
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lon: 75.7873 },
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

function formatMinutesAsTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h24 = Math.floor(normalized / 60);
  const m = normalized % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

/**
 * NOAA solar equation approximation for Sunrise & Sunset in IST (UTC+5:30).
 */
export function calculateSunTimesIST(
  year: number,
  month: number,
  day: number,
  lat: number,
  lon: number
): { sunrise: string; sunset: string; dayLength: string } {
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  const startOfYear = new Date(Date.UTC(year, 0, 0));
  const dayOfYear = Math.floor((utcDate.getTime() - startOfYear.getTime()) / 86_400_000);

  // Fractional year (radians) at solar noon
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1);

  const eqTime =
    229.18 *
    (0.000075 +
      0.001868 * Math.cos(gamma) -
      0.032077 * Math.sin(gamma) -
      0.014615 * Math.cos(2 * gamma) -
      0.040849 * Math.sin(2 * gamma));

  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const latRad = lat * DEG2RAD;
  const zenith = 90.833 * DEG2RAD;
  const cosHa =
    Math.cos(zenith) / (Math.cos(latRad) * Math.cos(decl)) - Math.tan(latRad) * Math.tan(decl);

  const clampedCos = Math.max(-1, Math.min(1, cosHa));
  const haDeg = Math.acos(clampedCos) * RAD2DEG;

  const tzOffsetMinutes = 330; // IST UTC+5:30
  const solarNoonMinutes = 720 - 4 * lon - eqTime + tzOffsetMinutes;
  const sunriseMinutes = solarNoonMinutes - 4 * haDeg;
  const sunsetMinutes = solarNoonMinutes + 4 * haDeg;
  const durationMin = Math.max(0, Math.round(sunsetMinutes - sunriseMinutes));

  return {
    sunrise: formatMinutesAsTime(sunriseMinutes),
    sunset: formatMinutesAsTime(sunsetMinutes),
    dayLength: `${Math.floor(durationMin / 60)}h ${durationMin % 60}m`,
  };
}

const TITHI_NAMES = [
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Purnima',
  'Pratipada',
  'Dwitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dwadashi',
  'Trayodashi',
  'Chaturdashi',
  'Amavasya',
];

const NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
];

export interface PanchangSummary {
  paksha: 'Shukla Paksha' | 'Krishna Paksha';
  tithiIndex: number; // 1..30
  tithiName: string;
  nakshatra: string;
  vikramSamvat: number;
  isPurnima: boolean;
  isAmavasya: boolean;
  isEkadashi: boolean;
}

const SYNODIC_MONTH = 29.530588853;
const SIDEREAL_MONTH = 27.321661547;
// Verified New Moon epoch: 2026-12-08 06:00 IST (approx) -> JD / ms
const REF_NEW_MOON_MS = Date.UTC(2026, 11, 8, 1, 30, 0);
// Reference Ashwini start epoch aligned with sidereal lunar cycle
const REF_ASHWINI_MS = Date.UTC(2026, 11, 18, 12, 0, 0);

/**
 * Astronomical Panchang estimate at sunrise (06:00 IST) for a given calendar date.
 */
export function calculatePanchangEstimate(year: number, month: number, day: number): PanchangSummary {
  // Evaluate at 06:00 IST = 00:30 UTC
  const targetMs = Date.UTC(year, month - 1, day, 0, 30, 0);

  const daysSinceNewMoon = (targetMs - REF_NEW_MOON_MS) / 86_400_000;
  const lunarCyclePos = ((daysSinceNewMoon % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH;
  const tithiNum = Math.min(30, Math.max(1, Math.floor((lunarCyclePos / SYNODIC_MONTH) * 30) + 1));
  const paksha = tithiNum <= 15 ? 'Shukla Paksha' : 'Krishna Paksha';
  const tithiName = `${paksha} ${TITHI_NAMES[tithiNum - 1]}`;

  const daysSinceAshwini = (targetMs - REF_ASHWINI_MS) / 86_400_000;
  const siderealPos = ((daysSinceAshwini % SIDEREAL_MONTH) + SIDEREAL_MONTH) % SIDEREAL_MONTH;
  const nakIdx = Math.floor((siderealPos / SIDEREAL_MONTH) * 27) % 27;

  // Approximate Vikram Samvat (transitions around mid-March / early April Chaitra Shukla Pratipada)
  const isBeforeChaitraApprox = month < 3 || (month === 3 && day < 25);
  const vikramSamvat = year + (isBeforeChaitraApprox ? 56 : 57);

  return {
    paksha,
    tithiIndex: tithiNum,
    tithiName,
    nakshatra: NAKSHATRAS[nakIdx],
    vikramSamvat,
    isPurnima: tithiNum === 15,
    isAmavasya: tithiNum === 30,
    isEkadashi: tithiNum === 11 || tithiNum === 26,
  };
}
