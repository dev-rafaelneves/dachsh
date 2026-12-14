import type { DailyLog, PetProfile, WeightLog } from '../types/dachsh';
import { getWeightStatus } from './petHelpers';
import {
  isoToLocalDateKey,
  shiftLocalDateKey,
  toLocalDateKey,
} from './dateHelpers';

export interface DayRoutineSummary {
  mealGrams: number;
  mealCount: number;
  treatGrams: number;
  treatCount: number;
  totalIntakeGrams: number;
  foodProgressPct: number;
  remainingFoodGrams: number;
  overGoalGrams: number;
  walkMinutes: number;
  walkCount: number;
  waterCount: number;
  peeCount: number;
  poopCount: number;
  latestMood?: string;
}

export function summarizeDayRoutine(
  dayLogs: DailyLog[],
  foodGoalGrams: number
): DayRoutineSummary {
  const sortedAsc = [...dayLogs].sort((a, b) =>
    a.recordedAt.localeCompare(b.recordedAt)
  );

  let mealGrams = 0;
  let mealCount = 0;
  let treatGrams = 0;
  let treatCount = 0;
  let walkMinutes = 0;
  let walkCount = 0;
  let waterCount = 0;
  let peeCount = 0;
  let poopCount = 0;
  let latestMood: string | undefined;

  for (const log of sortedAsc) {
    switch (log.type) {
      case 'meal':
        mealCount += 1;
        mealGrams += log.value ?? 0;
        break;
      case 'treat':
        treatCount += 1;
        treatGrams += log.value ?? 0;
        break;
      case 'walk':
        walkCount += 1;
        walkMinutes += log.value ?? 0;
        break;
      case 'water':
        waterCount += 1;
        break;
      case 'pee':
        peeCount += 1;
        break;
      case 'poop':
        poopCount += 1;
        break;
      case 'mood':
        if (log.label) latestMood = log.label;
        break;
    }
  }

  const safeGoal = Math.max(1, foodGoalGrams);
  const totalIntakeGrams = mealGrams + treatGrams;
  const foodProgressPct = Math.round((mealGrams / safeGoal) * 100);
  const remainingFoodGrams = Math.max(0, safeGoal - mealGrams);
  const overGoalGrams = Math.max(0, mealGrams - safeGoal);

  return {
    mealGrams,
    mealCount,
    treatGrams,
    treatCount,
    totalIntakeGrams,
    foodProgressPct,
    remainingFoodGrams,
    overGoalGrams,
    walkMinutes,
    walkCount,
    waterCount,
    peeCount,
    poopCount,
    latestMood,
  };
}

export interface WeightMetrics {
  sortedAsc: WeightLog[];
  sortedDesc: WeightLog[];
  latest?: WeightLog;
  previous?: WeightLog;
  deltaKg?: number;
  status: ReturnType<typeof getWeightStatus>;
}

export function computeWeightMetrics(
  logs: WeightLog[],
  pet: PetProfile
): WeightMetrics {
  const sortedAsc = [...logs].sort((a, b) =>
    a.recordedAt.localeCompare(b.recordedAt)
  );
  const sortedDesc = [...sortedAsc].reverse();
  const latest = sortedDesc[0];
  const previous = sortedDesc[1];
  const deltaKg =
    latest && previous
      ? Math.round((latest.weightKg - previous.weightKg) * 100) / 100
      : undefined;

  return {
    sortedAsc,
    sortedDesc,
    latest,
    previous,
    deltaKg,
    status: getWeightStatus(latest?.weightKg, pet),
  };
}

export interface DailyNutritionBar {
  dateKey: string;
  weekdayShort: string;
  mealGrams: number;
  treatCount: number;
  walkMinutes: number;
  pctOfGoal: number;
  isToday: boolean;
}

export function buildLast7DaysNutrition(
  allLogs: DailyLog[],
  foodGoalGrams: number,
  referenceDate: Date = new Date()
): DailyNutritionBar[] {
  const todayKey = toLocalDateKey(referenceDate);
  const grouped = new Map<string, DailyLog[]>();

  for (const log of allLogs) {
    const key = isoToLocalDateKey(log.recordedAt);
    const list = grouped.get(key) ?? [];
    list.push(log);
    grouped.set(key, list);
  }

  const safeGoal = Math.max(1, foodGoalGrams);
  const bars: DailyNutritionBar[] = [];

  for (let offset = -6; offset <= 0; offset += 1) {
    const dateKey = shiftLocalDateKey(todayKey, offset);
    const d = new Date(`${dateKey}T12:00:00`);
    const weekdayShort = d
      .toLocaleDateString('pt-BR', { weekday: 'short' })
      .replace('.', '')
      .slice(0, 3);
    const dayLogs = grouped.get(dateKey) ?? [];
    const summary = summarizeDayRoutine(dayLogs, safeGoal);

    bars.push({
      dateKey,
      weekdayShort:
        weekdayShort.charAt(0).toUpperCase() + weekdayShort.slice(1),
      mealGrams: summary.mealGrams,
      treatCount: summary.treatCount,
      walkMinutes: summary.walkMinutes,
      pctOfGoal: Math.round((summary.mealGrams / safeGoal) * 100),
      isToday: dateKey === todayKey,
    });
  }

  return bars;
}

export function formatWeightDelta(deltaKg: number | undefined): string | null {
  if (deltaKg === undefined) return null;
  if (Math.abs(deltaKg) < 0.005) return 'Estável (0,00 kg)';
  const sign = deltaKg > 0 ? '+' : '-';
  return `${sign}${Math.abs(deltaKg).toFixed(2).replace('.', ',')} kg`;
}
