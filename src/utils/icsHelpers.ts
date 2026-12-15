import type { HealthRecord, PetProfile } from '../types/dachsh';
import { HEALTH_CATEGORY_META } from './healthHelpers';

export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r\n|\r|\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatUtcTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}` +
    `${pad(date.getUTCMonth() + 1)}` +
    `${pad(date.getUTCDate())}T` +
    `${pad(date.getUTCHours())}` +
    `${pad(date.getUTCMinutes())}` +
    `${pad(date.getUTCSeconds())}Z`
  );
}

function ymdToIcsDate(ymd: string): string {
  return ymd.replace(/-/g, '');
}

function buildEventBlock(
  record: HealthRecord,
  pet: PetProfile,
  dtStamp: string
): string | null {
  const targetDate = record.nextDueDate || record.date;
  if (!targetDate) return null;

  const categoryLabel = HEALTH_CATEGORY_META[record.category].singular;
  const summary = `Dachsh · ${pet.name}: ${record.title}`;
  const descriptionParts = [
    `Pet: ${pet.name}`,
    `Categoria: ${categoryLabel}`,
    record.dosageOrBrand ? `Marca/Dosagem: ${record.dosageOrBrand}` : null,
    record.notes ? `Observações: ${record.notes}` : null,
    pet.vetName ? `Veterinário: ${pet.vetName}` : null,
    pet.vetPhone ? `Telefone: ${pet.vetPhone}` : null,
  ].filter(Boolean) as string[];

  const dateStr = ymdToIcsDate(targetDate);
  // 09:00 to 09:30 floating local time works reliably in Apple Calendar, Google Calendar, and Outlook
  const dtStart = `${dateStr}T090000`;
  const dtEnd = `${dateStr}T093000`;

  const lines = [
    'BEGIN:VEVENT',
    `UID:dachsh-${record.id}@dachsh.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `DESCRIPTION:${escapeIcsText(descriptionParts.join('\n'))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Amanhã: ${summary}`)}`,
    'TRIGGER:-P1D',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeIcsText(`Hoje: ${summary}`)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
  ];

  return lines.join('\r\n');
}

export function generateHealthIcsContent(
  records: HealthRecord[],
  pet: PetProfile,
  now: Date = new Date()
): string {
  const dtStamp = formatUtcTimestamp(now);
  const events = records
    .map((r) => buildEventBlock(r, pet, dtStamp))
    .filter((block): block is string => Boolean(block));

  const header = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Dachsh//Saude do Salsicha//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`Dachsh · ${pet.name}`)}`,
  ];

  return [...header, ...events, 'END:VCALENDAR', ''].join('\r\n');
}

export function slugifyFilename(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'lembrete';
}

export function downloadIcsFile(
  records: HealthRecord[],
  pet: PetProfile,
  customFilename?: string
): void {
  const content = generateHealthIcsContent(records, pet);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const filename =
    customFilename ??
    (records.length === 1
      ? `dachsh-${slugifyFilename(pet.name)}-${slugifyFilename(records[0].title)}.ics`
      : `dachsh-${slugifyFilename(pet.name)}-lembretes.ics`);

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
