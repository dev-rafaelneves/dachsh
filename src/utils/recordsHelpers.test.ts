import { describe, expect, it } from 'vitest';
import type { ExpenseRecord, PetProfile } from '../types/dachsh';
import {
  MAX_PDF_BYTES,
  buildVetSummaryPlainText,
  estimateDataUrlBytes,
  filterExpensesByMonth,
  formatBytes,
  parseCurrencyInput,
  shiftMonthKey,
  summarizeExpenses,
  validateDocumentFile,
} from './recordsHelpers';

describe('recordsHelpers', () => {
  it('parses Brazilian and decimal currency strings cleanly', () => {
    expect(parseCurrencyInput('149,90')).toBe(149.9);
    expect(parseCurrencyInput('R$ 1.250,50')).toBe(1250.5);
    expect(parseCurrencyInput('75')).toBe(75);
    expect(parseCurrencyInput('0')).toBeNull();
    expect(parseCurrencyInput('-10')).toBeNull();
    expect(parseCurrencyInput('abc')).toBeNull();
  });

  it('shifts month keys cleanly across year boundaries', () => {
    expect(shiftMonthKey('2026-01', -1)).toBe('2025-12');
    expect(shiftMonthKey('2026-12', 1)).toBe('2027-01');
  });

  it('filters expenses by month and computes category breakdown and percentages', () => {
    const items: ExpenseRecord[] = [
      {
        id: 'e1',
        petId: 'p1',
        category: 'food',
        title: 'Ração 2,5 kg',
        amount: 150,
        date: '2026-12-05',
      },
      {
        id: 'e2',
        petId: 'p1',
        category: 'grooming',
        title: 'Banho',
        amount: 50,
        date: '2026-12-10',
      },
      {
        id: 'e3',
        petId: 'p1',
        category: 'vet',
        title: 'Consulta',
        amount: 200,
        date: '2026-11-20',
      },
    ];

    const dec = filterExpensesByMonth(items, '2026-12');
    expect(dec.map((e) => e.id)).toEqual(['e2', 'e1']);

    const summary = summarizeExpenses(dec);
    expect(summary.total).toBe(200);
    expect(summary.count).toBe(2);
    expect(summary.topCategory?.category).toBe('food');
    expect(summary.breakdown[0]).toMatchObject({
      category: 'food',
      total: 150,
      pct: 75,
    });
    expect(summary.breakdown[1]).toMatchObject({
      category: 'grooming',
      total: 50,
      pct: 25,
    });
  });

  it('validates image and PDF document files and formats sizes', () => {
    expect(
      validateDocumentFile({ type: 'image/jpeg', size: 120_000, name: 'foto.jpg' })
    ).toEqual({ ok: true, kind: 'image' });

    expect(
      validateDocumentFile({
        type: 'application/pdf',
        size: 500_000,
        name: 'exame.pdf',
      })
    ).toEqual({ ok: true, kind: 'pdf' });

    expect(
      validateDocumentFile({
        type: 'application/pdf',
        size: MAX_PDF_BYTES + 1,
        name: 'gigante.pdf',
      }).ok
    ).toBe(false);

    expect(
      validateDocumentFile({
        type: 'application/zip',
        size: 1000,
        name: 'arquivo.zip',
      }).ok
    ).toBe(false);

    const dataUrl = 'data:text/plain;base64,SGVsbG8gd29ybGQh';
    expect(estimateDataUrlBytes(dataUrl)).toBe(12);
    expect(formatBytes(512)).toBe('512 B');
    expect(formatBytes(2048)).toBe('2 KB');
  });

  it('builds a clean plain-text Vet Summary containing pet, weight, health, and spine data', () => {
    const pet: PetProfile = {
      id: 'p1',
      name: 'Bento',
      size: 'miniatura',
      coat: 'pelo-curto',
      birthDate: '2023-08-14',
      idealWeightMinKg: 3.8,
      idealWeightMaxKg: 4.8,
      dailyFoodGoalGrams: 110,
      createdAt: '2026-01-01T10:00:00.000Z',
    };

    const text = buildVetSummaryPlainText({
      pet,
      weightLogs: [
        {
          id: 'w1',
          petId: 'p1',
          weightKg: 4.45,
          recordedAt: '2026-12-14T12:00:00.000Z',
          notes: 'Faixa ideal',
        },
      ],
      healthRecords: [
        {
          id: 'h1',
          petId: 'p1',
          category: 'vaccine',
          title: 'V10',
          date: '2026-01-20',
          nextDueDate: '2027-01-20',
        },
      ],
      spineLogs: [
        {
          id: 's1',
          petId: 'p1',
          status: 'normal',
          symptoms: [],
          recordedAt: '2026-12-14T12:00:00.000Z',
          notes: 'Usou rampa',
        },
      ],
      dailyLogs: [],
      todayKey: '2026-12-15',
    });

    expect(text).toContain('RESUMO VETERINÁRIO — DACHSH');
    expect(text).toContain('Bento');
    expect(text).toContain('4,45 kg');
    expect(text).toContain('V10');
    expect(text).toContain('Usou rampa');
  });
});
