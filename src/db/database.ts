import Dexie, { type EntityTable } from 'dexie';
import type {
  AppSettings,
  DailyLog,
  DocumentRecord,
  ExpenseRecord,
  HealthRecord,
  PetProfile,
  SpineChecklistDay,
  SpineLog,
  WeightLog,
} from '../types/dachsh';

export class DachshDatabase extends Dexie {
  pets!: EntityTable<PetProfile, 'id'>;
  settings!: EntityTable<AppSettings, 'key'>;
  weightLogs!: EntityTable<WeightLog, 'id'>;
  dailyLogs!: EntityTable<DailyLog, 'id'>;
  spineLogs!: EntityTable<SpineLog, 'id'>;
  spineChecklist!: EntityTable<SpineChecklistDay, 'id'>;
  healthRecords!: EntityTable<HealthRecord, 'id'>;
  expenses!: EntityTable<ExpenseRecord, 'id'>;
  documents!: EntityTable<DocumentRecord, 'id'>;

  constructor() {
    super('DachshDB');
    this.version(1).stores({
      pets: 'id, name, createdAt',
      settings: 'key',
      weightLogs: 'id, petId, recordedAt',
      dailyLogs: 'id, petId, type, recordedAt',
      spineLogs: 'id, petId, status, recordedAt',
      spineChecklist: 'id, petId, date',
      healthRecords: 'id, petId, category, date, nextDueDate',
      expenses: 'id, petId, category, date',
      documents: 'id, petId, category, date',
    });
  }
}

export const db = new DachshDatabase();

export const DEFAULT_APP_SETTINGS: AppSettings = {
  key: 'app',
  activePetId: null,
  theme: 'system',
  onboardingCompleted: false,
};

export async function ensureAppSettings(): Promise<AppSettings> {
  const existing = await db.settings.get('app');
  if (existing) return existing;
  await db.settings.put(DEFAULT_APP_SETTINGS);
  return DEFAULT_APP_SETTINGS;
}

export async function setActivePet(petId: string): Promise<void> {
  const current = await ensureAppSettings();
  await db.settings.put({
    ...current,
    activePetId: petId,
    onboardingCompleted: true,
  });
}

export async function updateThemePreference(
  theme: AppSettings['theme']
): Promise<void> {
  const current = await ensureAppSettings();
  await db.settings.put({ ...current, theme });
}

export async function createPetWithInitialWeight(
  petInput: Omit<PetProfile, 'id' | 'createdAt'>,
  initialWeightKg?: number
): Promise<PetProfile> {
  const now = new Date().toISOString();
  const pet: PetProfile = {
    ...petInput,
    id: crypto.randomUUID(),
    createdAt: now,
  };

  await db.transaction('rw', db.pets, db.weightLogs, db.settings, async () => {
    await db.pets.add(pet);
    if (initialWeightKg && initialWeightKg > 0) {
      await db.weightLogs.add({
        id: crypto.randomUUID(),
        petId: pet.id,
        weightKg: initialWeightKg,
        recordedAt: now,
        notes: 'Peso inicial cadastrado',
      });
    }
    const current = await ensureAppSettings();
    await db.settings.put({
      ...current,
      activePetId: pet.id,
      onboardingCompleted: true,
    });
  });

  return pet;
}

export async function deletePetAndRelatedData(petId: string): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.pets,
      db.weightLogs,
      db.dailyLogs,
      db.spineLogs,
      db.spineChecklist,
      db.healthRecords,
      db.expenses,
      db.documents,
      db.settings,
    ],
    async () => {
      await db.pets.delete(petId);
      await db.weightLogs.where('petId').equals(petId).delete();
      await db.dailyLogs.where('petId').equals(petId).delete();
      await db.spineLogs.where('petId').equals(petId).delete();
      await db.spineChecklist.where('petId').equals(petId).delete();
      await db.healthRecords.where('petId').equals(petId).delete();
      await db.expenses.where('petId').equals(petId).delete();
      await db.documents.where('petId').equals(petId).delete();

      const remaining = await db.pets.toArray();
      const current = await ensureAppSettings();
      await db.settings.put({
        ...current,
        activePetId: remaining[0]?.id ?? null,
        onboardingCompleted: remaining.length > 0,
      });
    }
  );
}
