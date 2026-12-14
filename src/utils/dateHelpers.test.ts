import { describe, expect, it } from 'vitest';
import {
  formatDayHeading,
  getGreetingByHour,
  isSameLocalDate,
  shiftLocalDateKey,
  toLocalDateKey,
} from './dateHelpers';

describe('dateHelpers', () => {
  it('formats local date keys without UTC drift', () => {
    const lateNight = new Date(2026, 11, 14, 23, 45, 0);
    expect(toLocalDateKey(lateNight)).toBe('2026-12-14');
    expect(isSameLocalDate(lateNight.toISOString(), '2026-12-14')).toBe(true);
  });

  it('shifts local date keys cleanly across month boundaries', () => {
    expect(shiftLocalDateKey('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftLocalDateKey('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('formats friendly headings for today and yesterday', () => {
    expect(formatDayHeading('2026-12-14', '2026-12-14')).toContain('Hoje');
    expect(formatDayHeading('2026-12-13', '2026-12-14')).toContain('Ontem');
  });

  it('returns correct Portuguese greetings by hour', () => {
    expect(getGreetingByHour(9)).toBe('Bom dia');
    expect(getGreetingByHour(15)).toBe('Boa tarde');
    expect(getGreetingByHour(20)).toBe('Boa noite');
  });
});
