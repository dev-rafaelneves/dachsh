import { describe, expect, it } from 'vitest';
import type { HealthRecord, PetProfile } from '../types/dachsh';
import {
  escapeIcsText,
  generateHealthIcsContent,
  slugifyFilename,
} from './icsHelpers';

const pet: PetProfile = {
  id: 'pet-1',
  name: 'Bento',
  size: 'miniatura',
  coat: 'pelo-curto',
  idealWeightMinKg: 3.8,
  idealWeightMaxKg: 4.8,
  dailyFoodGoalGrams: 110,
  vetName: 'Dra. Camila, Clínica Patas',
  vetPhone: '(11) 98765-4321',
  createdAt: '2026-01-01T10:00:00.000Z',
};

describe('icsHelpers', () => {
  it('escapes RFC 5545 reserved characters cleanly', () => {
    expect(escapeIcsText('Dose; 1,5 ml\\dia\nApós refeição')).toBe(
      'Dose\\; 1\\,5 ml\\\\dia\\nApós refeição'
    );
  });

  it('generates valid CRLF VCALENDAR with VEVENT and VALARM notifications', () => {
    const records: HealthRecord[] = [
      {
        id: 'rec-1',
        petId: 'pet-1',
        category: 'flea_tick',
        title: 'Simparic, 2,6-5 kg',
        date: '2026-11-18',
        nextDueDate: '2026-12-18',
        dosageOrBrand: '1 comprimido',
        notes: 'Dar após comer',
      },
    ];

    const ics = generateHealthIcsContent(
      records,
      pet,
      new Date('2026-12-14T15:00:00.000Z')
    );

    expect(ics).toContain('BEGIN:VCALENDAR\r\n');
    expect(ics).toContain('BEGIN:VEVENT\r\n');
    expect(ics).toContain('UID:dachsh-rec-1@dachsh.local\r\n');
    expect(ics).toContain('DTSTART:20261218T090000\r\n');
    expect(ics).toContain('DTEND:20261218T093000\r\n');
    expect(ics).toContain('SUMMARY:Dachsh · Bento: Simparic\\, 2\\,6-5 kg\r\n');
    expect(ics).toContain('TRIGGER:-P1D\r\n');
    expect(ics).toContain('TRIGGER:PT0M\r\n');
    expect(ics).toContain('END:VCALENDAR\r\n');
  });

  it('slugifies accented Portuguese filenames safely', () => {
    expect(slugifyFilename('Vacina Antirrábica (Reforço)')).toBe(
      'vacina-antirrabica-reforco'
    );
  });

  it('exports multiple scheduled health records in one VCALENDAR and falls back to date when nextDueDate is omitted', () => {
    const records: HealthRecord[] = [
      {
        id: 'r1',
        petId: 'pet-1',
        category: 'medication',
        title: 'Condroprotetor Artro',
        date: '2026-12-14',
        nextDueDate: '2027-01-13',
        dosageOrBrand: '1/2 cp/dia',
      },
      {
        id: 'r2',
        petId: 'pet-1',
        category: 'vet_visit',
        title: 'Retorno ortopedia',
        date: '2026-12-20',
      },
    ];

    const ics = generateHealthIcsContent(
      records,
      pet,
      new Date('2026-12-14T15:00:00.000Z')
    );

    expect(ics.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(ics).toContain('DTSTART:20270113T090000\r\n');
    expect(ics).toContain('DTSTART:20261220T090000\r\n');
    expect(ics).toContain('SUMMARY:Dachsh · Bento: Condroprotetor Artro\r\n');
  });
});
