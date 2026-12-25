import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { FestivalEvent } from '../data/calendarService';
import { downloadBlob } from './format';

function escapeCsvCell(value: string): string {
  const safe = value.replace(/\r?\n/g, ' ').trim();
  if (/[",]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function exportFestivalsToCsv(events: FestivalEvent[], filename: string): void {
  const header = [
    'Date',
    'Day',
    'Festival / Event',
    'Community',
    'Classification',
    'States / Region',
    'Tithi / Reference',
    'Fixed or Variable',
    'Tentative / Moon Sighting',
    'Description',
  ];

  const rows = events.map((ev) => {
    const d = new Date(`${ev.date}T00:00:00`);
    const weekday = d.toLocaleDateString('en-US', { weekday: 'long' });
    return [
      ev.date,
      weekday,
      ev.name,
      ev.community,
      ev.classification,
      ev.states.join('; '),
      ev.tithi || '',
      ev.isFixedDate ? 'Fixed Date' : 'Variable (Lunar/Solar)',
      ev.moonSighting ? 'Tentative (Moon Sighting)' : ev.tentative ? 'Tentative' : 'Confirmed',
      ev.shortDescription,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  const csvContent = [header.map(escapeCsvCell).join(','), ...rows].join('\r\n');
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  downloadBlob(blob, filename);
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function nextIsoDayCompact(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + 1));
  return `${dt.getUTCFullYear()}${String(dt.getUTCMonth() + 1).padStart(2, '0')}${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export function exportFestivalsToIcs(events: FestivalEvent[], filename: string): void {
  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Toolzy//Indian Festival Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  for (const ev of events) {
    const startCompact = ev.date.replace(/-/g, '');
    const endCompact = nextIsoDayCompact(ev.date);
    const notes = [
      ev.shortDescription,
      `Classification: ${ev.classification}`,
      `Community: ${ev.community}`,
      ev.tithi ? `Tithi: ${ev.tithi}` : '',
      ev.moonSighting ? 'Note: Date is tentative and depends on crescent moon sighting.' : '',
    ]
      .filter(Boolean)
      .join(' | ');

    lines.push(
      'BEGIN:VEVENT',
      `UID:${ev.id}@toolzy.local`,
      `DTSTAMP:${nowStamp}`,
      `DTSTART;VALUE=DATE:${startCompact}`,
      `DTEND;VALUE=DATE:${endCompact}`,
      `SUMMARY:${escapeIcsText(ev.name)}`,
      `DESCRIPTION:${escapeIcsText(notes)}`,
      `CATEGORIES:${escapeIcsText(ev.classification)}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  downloadBlob(blob, filename);
}

export function buildGoogleCalendarUrl(ev: FestivalEvent): string {
  const startCompact = ev.date.replace(/-/g, '');
  const endCompact = nextIsoDayCompact(ev.date);
  const details = [
    ev.shortDescription,
    `Category: ${ev.community} · ${ev.classification}`,
    ev.tithi ? `Tithi: ${ev.tithi}` : '',
    ev.moonSighting ? 'Note: Tentative date (depends on moon sighting).' : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: ev.name,
    dates: `${startCompact}/${endCompact}`,
    details,
    location: ev.states.includes('Bihar') ? 'Bihar, India' : 'India',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function sanitizePdfText(text: string): string {
  // Standard Helvetica WinAnsi only supports basic Latin characters reliably
  return text.replace(/[^\x20-\x7E\xA0-\xFF]/g, '-');
}

export async function exportFestivalsToPdf(
  events: FestivalEvent[],
  title: string,
  subtitle: string,
  filename: string
): Promise<number> {
  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  const pageWidth = 595.28; // A4 portrait
  const pageHeight = 841.89;
  const margin = 42;

  let page = pdfDoc.addPage([pageWidth, pageHeight]);
  let y = pageHeight - margin;

  const drawHeader = () => {
    page.drawRectangle({
      x: margin,
      y: y - 48,
      width: pageWidth - margin * 2,
      height: 54,
      color: rgb(0.486, 0.227, 0.929),
    });
    page.drawText(sanitizePdfText(title), {
      x: margin + 14,
      y: y - 22,
      size: 15,
      font: fontBold,
      color: rgb(1, 1, 1),
    });
    page.drawText(sanitizePdfText(subtitle), {
      x: margin + 14,
      y: y - 38,
      size: 9,
      font: fontRegular,
      color: rgb(0.9, 0.92, 1),
    });
    y -= 70;
  };

  drawHeader();

  if (events.length === 0) {
    page.drawText('No festivals matched the active filters.', {
      x: margin,
      y,
      size: 11,
      font: fontRegular,
      color: rgb(0.25, 0.3, 0.4),
    });
  } else {
    for (const ev of events) {
      if (y < margin + 52) {
        page = pdfDoc.addPage([pageWidth, pageHeight]);
        y = pageHeight - margin;
        drawHeader();
      }

      const d = new Date(`${ev.date}T00:00:00`);
      const dayShort = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dateCol = `${ev.date} (${dayShort})`;

      page.drawText(sanitizePdfText(dateCol), {
        x: margin,
        y,
        size: 9.5,
        font: fontBold,
        color: rgb(0.31, 0.27, 0.9),
      });

      const titleLine = `${ev.name}${ev.moonSighting ? ' [Tentative - Moon Sighting]' : ev.tentative ? ' [Tentative]' : ''}`;
      page.drawText(sanitizePdfText(titleLine.slice(0, 68)), {
        x: margin + 115,
        y,
        size: 10,
        font: fontBold,
        color: rgb(0.06, 0.09, 0.16),
      });

      y -= 13;
      const metaLine = `${ev.classification} | ${ev.community} | ${ev.states.slice(0, 3).join(', ')}`;
      page.drawText(sanitizePdfText(metaLine.slice(0, 88)), {
        x: margin + 115,
        y,
        size: 8.5,
        font: fontRegular,
        color: rgb(0.35, 0.4, 0.48),
      });

      y -= 10;
      page.drawLine({
        start: { x: margin, y },
        end: { x: pageWidth - margin, y },
        thickness: 0.5,
        color: rgb(0.88, 0.91, 0.94),
      });
      y -= 15;
    }
  }

  const bytes = await pdfDoc.save();
  const blob = new Blob([bytes.slice()], { type: 'application/pdf' });
  downloadBlob(blob, filename);
  return blob.size;
}
