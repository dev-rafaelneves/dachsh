import { db } from './database';
import type { DailyLog, WeightLog } from '../types/dachsh';

export async function addDailyLog(
  input: Omit<DailyLog, 'id'>
): Promise<DailyLog> {
  const entry: DailyLog = {
    ...input,
    id: crypto.randomUUID(),
  };
  await db.dailyLogs.add(entry);
  return entry;
}

export async function updateDailyLog(
  id: string,
  patch: Partial<Omit<DailyLog, 'id' | 'petId'>>
): Promise<void> {
  await db.dailyLogs.update(id, patch);
}

export async function deleteDailyLog(id: string): Promise<void> {
  await db.dailyLogs.delete(id);
}

export async function addWeightLog(
  input: Omit<WeightLog, 'id'>
): Promise<WeightLog> {
  const entry: WeightLog = {
    ...input,
    id: crypto.randomUUID(),
  };
  await db.weightLogs.add(entry);
  return entry;
}

export async function updateWeightLog(
  id: string,
  patch: Partial<Omit<WeightLog, 'id' | 'petId'>>
): Promise<void> {
  await db.weightLogs.update(id, patch);
}

export async function deleteWeightLog(id: string): Promise<void> {
  await db.weightLogs.delete(id);
}

export async function updatePetNutritionTargets(
  petId: string,
  targets: {
    idealWeightMinKg: number;
    idealWeightMaxKg: number;
    dailyFoodGoalGrams: number;
  }
): Promise<void> {
  await db.pets.update(petId, {
    idealWeightMinKg: targets.idealWeightMinKg,
    idealWeightMaxKg: targets.idealWeightMaxKg,
    dailyFoodGoalGrams: Math.round(targets.dailyFoodGoalGrams),
  });
}
