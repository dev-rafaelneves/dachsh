import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createPetWithInitialWeight, db } from './database';
import {
  addDailyLog,
  addWeightLog,
  deleteDailyLog,
  deleteWeightLog,
  updateDailyLog,
  updatePetNutritionTargets,
  updateWeightLog,
} from './routineRepo';
import { loadDemoDachshundData } from './seedDemoData';

describe('Dexie routine & weight persistence', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('creates a pet with initial weight and persists CRUD for daily and weight logs', async () => {
    const pet = await createPetWithInitialWeight(
      {
        name: 'Chico',
        size: 'miniatura',
        coat: 'pelo-curto',
        idealWeightMinKg: 3.5,
        idealWeightMaxKg: 5.0,
        dailyFoodGoalGrams: 110,
      },
      4.6
    );

    const initialWeights = await db.weightLogs
      .where('petId')
      .equals(pet.id)
      .toArray();
    expect(initialWeights).toHaveLength(1);
    expect(initialWeights[0].weightKg).toBe(4.6);

    const meal = await addDailyLog({
      petId: pet.id,
      type: 'meal',
      value: 55,
      label: 'Café da manhã',
      recordedAt: new Date().toISOString(),
    });

    await updateDailyLog(meal.id, { value: 60, notes: 'Comeu bem' });
    const updatedMeal = await db.dailyLogs.get(meal.id);
    expect(updatedMeal?.value).toBe(60);
    expect(updatedMeal?.notes).toBe('Comeu bem');

    await deleteDailyLog(meal.id);
    expect(await db.dailyLogs.get(meal.id)).toBeUndefined();

    const w2 = await addWeightLog({
      petId: pet.id,
      weightKg: 4.5,
      recordedAt: new Date().toISOString(),
    });
    await updateWeightLog(w2.id, { weightKg: 4.45 });
    expect((await db.weightLogs.get(w2.id))?.weightKg).toBe(4.45);

    await deleteWeightLog(w2.id);
    expect(await db.weightLogs.get(w2.id)).toBeUndefined();

    await updatePetNutritionTargets(pet.id, {
      idealWeightMinKg: 3.8,
      idealWeightMaxKg: 4.7,
      dailyFoodGoalGrams: 100,
    });
    const refreshedPet = await db.pets.get(pet.id);
    expect(refreshedPet?.dailyFoodGoalGrams).toBe(100);
    expect(refreshedPet?.idealWeightMaxKg).toBe(4.7);
  });

  it('loads rich demo data for Bento cleanly', async () => {
    const bento = await loadDemoDachshundData();
    expect(bento.name).toBe('Bento');
    expect(await db.weightLogs.where('petId').equals(bento.id).count()).toBe(5);
    expect(
      await db.dailyLogs.where('petId').equals(bento.id).count()
    ).toBeGreaterThanOrEqual(10);
  });
});
