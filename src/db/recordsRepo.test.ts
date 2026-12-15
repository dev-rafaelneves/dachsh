import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createPetWithInitialWeight, db } from './database';
import {
  addDocumentRecord,
  addExpenseRecord,
  deleteDocumentRecord,
  deleteExpenseRecord,
  updateDocumentRecord,
  updateExpenseRecord,
} from './recordsRepo';

describe('Dexie expenses & documents persistence', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('persists CRUD operations for pet expenses', async () => {
    const pet = await createPetWithInitialWeight({
      name: 'Bento',
      size: 'miniatura',
      coat: 'pelo-curto',
      idealWeightMinKg: 3.8,
      idealWeightMaxKg: 4.8,
      dailyFoodGoalGrams: 110,
    });

    const exp = await addExpenseRecord({
      petId: pet.id,
      category: 'vet',
      title: 'Consulta ortopedista',
      amount: 280.5,
      date: '2026-12-15',
      notes: 'Avaliação preventiva',
    });

    await updateExpenseRecord(exp.id, { amount: 260 });
    expect((await db.expenses.get(exp.id))?.amount).toBe(260);

    await deleteExpenseRecord(exp.id);
    expect(await db.expenses.get(exp.id)).toBeUndefined();
  });

  it('persists CRUD operations for offline documents and photos', async () => {
    const pet = await createPetWithInitialWeight({
      name: 'Bento',
      size: 'miniatura',
      coat: 'pelo-curto',
      idealWeightMinKg: 3.8,
      idealWeightMaxKg: 4.8,
      dailyFoodGoalGrams: 110,
    });

    const doc = await addDocumentRecord({
      petId: pet.id,
      category: 'vaccine_card',
      title: 'Carteirinha 2026',
      mimeType: 'image/jpeg',
      dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      date: '2026-12-15',
      notes: 'Foto frente',
    });

    await updateDocumentRecord(doc.id, {
      title: 'Carteirinha V10 2026',
      notes: 'Atualizada',
    });
    const updated = await db.documents.get(doc.id);
    expect(updated?.title).toBe('Carteirinha V10 2026');
    expect(updated?.notes).toBe('Atualizada');

    await deleteDocumentRecord(doc.id);
    expect(await db.documents.get(doc.id)).toBeUndefined();
  });
});
