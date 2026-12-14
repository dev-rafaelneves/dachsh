import { describe, expect, it } from 'vitest';
import type { DailyLog, PetProfile, WeightLog } from '../types/dachsh';
import {
  buildLast7DaysNutrition,
  computeWeightMetrics,
  formatWeightDelta,
  summarizeDayRoutine,
} from './nutritionHelpers';

const samplePet: PetProfile = {
  id: 'pet-1',
  name: 'Bento',
  size: 'miniatura',
  coat: 'pelo-curto',
  idealWeightMinKg: 3.5,
  idealWeightMaxKg: 5.0,
  dailyFoodGoalGrams: 110,
  createdAt: '2026-01-01T10:00:00.000Z',
};

describe('nutritionHelpers', () => {
  it('summarizes meals, treats, walks, hygiene, mood, and remaining grams', () => {
    const logs: DailyLog[] = [
      {
        id: '1',
        petId: 'pet-1',
        type: 'meal',
        value: 55,
        recordedAt: '2026-12-14T11:00:00.000Z',
      },
      {
        id: '2',
        petId: 'pet-1',
        type: 'meal',
        value: 40,
        recordedAt: '2026-12-14T21:00:00.000Z',
      },
      {
        id: '3',
        petId: 'pet-1',
        type: 'treat',
        value: 10,
        recordedAt: '2026-12-14T15:00:00.000Z',
      },
      {
        id: '4',
        petId: 'pet-1',
        type: 'walk',
        value: 20,
        recordedAt: '2026-12-14T12:00:00.000Z',
      },
      {
        id: '5',
        petId: 'pet-1',
        type: 'walk',
        value: 15,
        recordedAt: '2026-12-14T20:00:00.000Z',
      },
      {
        id: '6',
        petId: 'pet-1',
        type: 'pee',
        recordedAt: '2026-12-14T12:30:00.000Z',
      },
      {
        id: '7',
        petId: 'pet-1',
        type: 'poop',
        recordedAt: '2026-12-14T12:35:00.000Z',
      },
      {
        id: '8',
        petId: 'pet-1',
        type: 'mood',
        label: 'Calmo',
        recordedAt: '2026-12-14T13:00:00.000Z',
      },
      {
        id: '9',
        petId: 'pet-1',
        type: 'mood',
        label: 'Animado',
        recordedAt: '2026-12-14T18:00:00.000Z',
      },
    ];

    const summary = summarizeDayRoutine(logs, 110);
    expect(summary.mealGrams).toBe(95);
    expect(summary.mealCount).toBe(2);
    expect(summary.treatCount).toBe(1);
    expect(summary.treatGrams).toBe(10);
    expect(summary.remainingFoodGrams).toBe(15);
    expect(summary.overGoalGrams).toBe(0);
    expect(summary.foodProgressPct).toBe(86);
    expect(summary.walkMinutes).toBe(35);
    expect(summary.walkCount).toBe(2);
    expect(summary.peeCount).toBe(1);
    expect(summary.poopCount).toBe(1);
    expect(summary.latestMood).toBe('Animado');
  });

  it('tracks over-goal grams when daily food goal is exceeded', () => {
    const logs: DailyLog[] = [
      {
        id: '1',
        petId: 'pet-1',
        type: 'meal',
        value: 130,
        recordedAt: '2026-12-14T12:00:00.000Z',
      },
    ];
    const summary = summarizeDayRoutine(logs, 110);
    expect(summary.overGoalGrams).toBe(20);
    expect(summary.remainingFoodGrams).toBe(0);
    expect(summary.foodProgressPct).toBe(118);
  });

  it('computes weight metrics, delta, and status against ideal range', () => {
    const weights: WeightLog[] = [
      {
        id: 'w1',
        petId: 'pet-1',
        weightKg: 5.2,
        recordedAt: '2026-11-01T12:00:00.000Z',
      },
      {
        id: 'w2',
        petId: 'pet-1',
        weightKg: 4.85,
        recordedAt: '2026-12-14T12:00:00.000Z',
      },
    ];

    const metrics = computeWeightMetrics(weights, samplePet);
    expect(metrics.latest?.weightKg).toBe(4.85);
    expect(metrics.previous?.weightKg).toBe(5.2);
    expect(metrics.deltaKg).toBe(-0.35);
    expect(metrics.status.label).toBe('Peso ideal');
    expect(formatWeightDelta(metrics.deltaKg)).toBe('-0,35 kg');
  });

  it('builds a 7-day nutrition bar window ending on reference date', () => {
    const ref = new Date(2026, 11, 14, 15, 0, 0);
    const logs: DailyLog[] = [
      {
        id: 'a',
        petId: 'pet-1',
        type: 'meal',
        value: 110,
        recordedAt: new Date(2026, 11, 14, 9, 0, 0).toISOString(),
      },
      {
        id: 'b',
        petId: 'pet-1',
        type: 'treat',
        value: 5,
        recordedAt: new Date(2026, 11, 13, 16, 0, 0).toISOString(),
      },
    ];

    const bars = buildLast7DaysNutrition(logs, 110, ref);
    expect(bars).toHaveLength(7);
    expect(bars[6].isToday).toBe(true);
    expect(bars[6].mealGrams).toBe(110);
    expect(bars[6].pctOfGoal).toBe(100);
    expect(bars[5].treatCount).toBe(1);
  });
});
