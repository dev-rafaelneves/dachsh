import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createPetWithInitialWeight, db } from './database';
import {
  addHealthRecord,
  addSpineLog,
  deleteHealthRecord,
  deleteSpineLog,
  getSpineChecklistId,
  toggleSpineChecklistItem,
  updateHealthRecord,
  updateSpineLog,
} from './healthRepo';

describe('Dexie spine & health wallet persistence', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('persists spine check-ins and toggles daily preventive checklist items', async () => {
    const pet = await createPetWithInitialWeight({
      name: 'Bento',
      size: 'miniatura',
      coat: 'pelo-curto',
      idealWeightMinKg: 3.8,
      idealWeightMaxKg: 4.8,
      dailyFoodGoalGrams: 110,
    });

    const log = await addSpineLog({
      petId: pet.id,
      status: 'desconforto',
      symptoms: ['Hesitação em escada/sofá'],
      recordedAt: new Date().toISOString(),
      notes: 'Monitorar hoje',
    });

    await updateSpineLog(log.id, {
      status: 'normal',
      symptoms: [],
      notes: 'Melhorou após repouso',
    });

    const refreshed = await db.spineLogs.get(log.id);
    expect(refreshed?.status).toBe('normal');
    expect(refreshed?.symptoms).toEqual([]);

    await deleteSpineLog(log.id);
    expect(await db.spineLogs.get(log.id)).toBeUndefined();

    // Checklist toggles on then off
    const day1 = await toggleSpineChecklistItem(pet.id, '2026-12-14', 'ramps');
    expect(day1.completedItems).toEqual(['ramps']);

    const day2 = await toggleSpineChecklistItem(
      pet.id,
      '2026-12-14',
      'no_jumps'
    );
    expect(day2.completedItems).toEqual(['ramps', 'no_jumps']);

    const day3 = await toggleSpineChecklistItem(pet.id, '2026-12-14', 'ramps');
    expect(day3.completedItems).toEqual(['no_jumps']);

    const persistedDay = await db.spineChecklist.get(
      getSpineChecklistId(pet.id, '2026-12-14')
    );
    expect(persistedDay?.completedItems).toEqual(['no_jumps']);
  });

  it('persists CRUD operations for health wallet records', async () => {
    const pet = await createPetWithInitialWeight({
      name: 'Amora',
      size: 'kaninchen',
      coat: 'pelo-longo',
      idealWeightMinKg: 2.5,
      idealWeightMaxKg: 3.5,
      dailyFoodGoalGrams: 75,
    });

    const rec = await addHealthRecord({
      petId: pet.id,
      category: 'vaccine',
      title: 'Vacina V10',
      date: '2026-12-14',
      nextDueDate: '2027-12-14',
      dosageOrBrand: 'Zoetis',
    });

    await updateHealthRecord(rec.id, { notes: 'Sem reação' });
    expect((await db.healthRecords.get(rec.id))?.notes).toBe('Sem reação');

    await deleteHealthRecord(rec.id);
    expect(await db.healthRecords.get(rec.id)).toBeUndefined();
  });
});
