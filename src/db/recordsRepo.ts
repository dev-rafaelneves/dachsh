import { db } from './database';
import type { DocumentRecord, ExpenseRecord } from '../types/dachsh';

export async function addExpenseRecord(
  input: Omit<ExpenseRecord, 'id'>
): Promise<ExpenseRecord> {
  const entry: ExpenseRecord = {
    ...input,
    id: crypto.randomUUID(),
  };
  await db.expenses.add(entry);
  return entry;
}

export async function updateExpenseRecord(
  id: string,
  patch: Partial<Omit<ExpenseRecord, 'id' | 'petId'>>
): Promise<void> {
  await db.expenses.update(id, patch);
}

export async function deleteExpenseRecord(id: string): Promise<void> {
  await db.expenses.delete(id);
}

export async function addDocumentRecord(
  input: Omit<DocumentRecord, 'id'>
): Promise<DocumentRecord> {
  const entry: DocumentRecord = {
    ...input,
    id: crypto.randomUUID(),
  };
  await db.documents.add(entry);
  return entry;
}

export async function updateDocumentRecord(
  id: string,
  patch: Partial<Omit<DocumentRecord, 'id' | 'petId' | 'dataUrl' | 'mimeType'>>
): Promise<void> {
  await db.documents.update(id, patch);
}

export async function deleteDocumentRecord(id: string): Promise<void> {
  await db.documents.delete(id);
}
