import { describe, expect, it } from 'vitest';
import type { HealthRecord } from '../types/dachsh';
import {
  diffCalendarDays,
  getHealthDueStatus,
  getUrgentHealthAlerts,
  sortHealthRecordsForWallet,
} from './healthHelpers';

describe('healthHelpers', () => {
  const today = '2026-12-14';

  it('computes exact calendar day differences', () => {
    expect(diffCalendarDays('2026-12-14', '2026-12-14')).toBe(0);
    expect(diffCalendarDays('2026-12-14', '2026-12-18')).toBe(4);
    expect(diffCalendarDays('2026-12-14', '2026-12-10')).toBe(-4);
  });

  it('classifies overdue, due today, due soon, upcoming, and none', () => {
    expect(getHealthDueStatus('2026-12-11', today)).toMatchObject({
      kind: 'overdue',
      daysUntilDue: -3,
      isUrgent: true,
    });
    expect(getHealthDueStatus('2026-12-14', today)).toMatchObject({
      kind: 'due_today',
      daysUntilDue: 0,
      isUrgent: true,
    });
    expect(getHealthDueStatus('2026-12-19', today)).toMatchObject({
      kind: 'due_soon',
      daysUntilDue: 5,
      isUrgent: true,
    });
    expect(getHealthDueStatus('2027-01-15', today)).toMatchObject({
      kind: 'upcoming',
      isUrgent: false,
    });
    expect(getHealthDueStatus(undefined, today)).toMatchObject({
      kind: 'none',
      daysUntilDue: null,
      isUrgent: false,
    });
  });

  it('filters and prioritizes urgent health alerts and wallet order', () => {
    const records: HealthRecord[] = [
      {
        id: 'upcoming',
        petId: 'p1',
        category: 'vaccine',
        title: 'V10',
        date: '2026-01-20',
        nextDueDate: '2027-01-20',
      },
      {
        id: 'soon',
        petId: 'p1',
        category: 'flea_tick',
        title: 'Simparic',
        date: '2026-11-18',
        nextDueDate: '2026-12-18',
      },
      {
        id: 'overdue',
        petId: 'p1',
        category: 'dewormer',
        title: 'Drontal',
        date: '2026-09-10',
        nextDueDate: '2026-12-10',
      },
      {
        id: 'none',
        petId: 'p1',
        category: 'vet_visit',
        title: 'Consulta rotina',
        date: '2026-12-01',
      },
    ];

    const urgent = getUrgentHealthAlerts(records, today);
    expect(urgent.map((u) => u.record.id)).toEqual(['overdue', 'soon']);

    const sorted = sortHealthRecordsForWallet(records, today);
    expect(sorted.map((s) => s.record.id)).toEqual([
      'overdue',
      'soon',
      'upcoming',
      'none',
    ]);
  });
});
