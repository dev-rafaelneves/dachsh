import { db } from './database';
import type {
  HealthRecord,
  SpineChecklistDay,
  SpineLog,
} from '../types/dachsh';

export async function addSpineLog(
  input: Omit<SpineLog, 'id'>
): Promise<SpineLog> {
  const entry: SpineLog = {
    ...input,
    id: crypto.randomUUID(),
  };
  await db.spineLogs.add(entry);
  return entry;
}

export async function updateSpineLog(
  id: string,
  patch: Partial<Omit<SpineLog, 'id' | 'petId'>>
): Promise<void> {
  await db.spineLogs.update(id, patch);
}

export async function deleteSpineLog(id: string): Promise<void> {
  await db.spineLogs.delete(id);
}

export function getSpineChecklistId(petId: string, dateKey: string): string {
  return `${petId}_${dateKey}`;
}

export async function toggleSpineChecklistItem(
  petId: string,
  dateKey: string,
  itemId: string
): Promise<SpineChecklistDay> {
  const id = getSpineChecklistId(petId, dateKey);
  const existing = await db.spineChecklist.get(id);
  const currentItems = existing?.completedItems ?? [];
  const nextItems = currentItems.includes(itemId)
    ? currentItems.filter((item) => item !== itemId)
    : [...currentItems, itemId];

  const updated: SpineChecklistDay = {
    id,
    petId,
    date: dateKey,
    completedItems: nextItems,
  };
  await db.spineChecklist.put(updated);
  return updated;
}

export async function addHealthRecord(
  input: Omit<HealthRecord, 'id'>
): Promise<HealthRecord> {
  const entry: HealthRecord = {
    ...input,
    id: crypto.randomUUID(),
  };
  await db.healthRecords.add(entry);
  return entry;
}

export async function updateHealthRecord(
  id: string,
  patch: Partial<Omit<HealthRecord, 'id' | 'petId'>>
): Promise<void> {
  await db.healthRecords.update(id, patch);
}

export async function deleteHealthRecord(id: string): Promise<void> {
  await db.healthRecords.delete(id);
}
