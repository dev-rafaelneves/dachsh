import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from './database';
import {
  buildBackupFilename,
  exportDachshBackup,
  parseAndValidateBackupJson,
  resetAllLocalData,
  restoreDachshBackup,
  summarizeBackup,
} from './backupRepo';
import { loadDemoDachshundData } from './seedDemoData';
import { toggleSpineChecklistItem } from './healthRepo';
import { addDocumentRecord } from './recordsRepo';

describe('JSON Backup export, validation, restore & reset', () => {
  beforeEach(async () => {
    await db.delete();
    await db.open();
  });

  it('exports and restores 100% of data (including checklist and document attachments) without loss', async () => {
    const bento = await loadDemoDachshundData();
    await toggleSpineChecklistItem(bento.id, '2026-12-15', 'ramps');
    await toggleSpineChecklistItem(bento.id, '2026-12-15', 'no_jumps');
    await addDocumentRecord({
      petId: bento.id,
      category: 'vaccine_card',
      title: 'Carteirinha 2026',
      mimeType: 'image/jpeg',
      dataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      date: '2026-12-15',
      notes: 'Backup test',
    });

    const exported = await exportDachshBackup();
    const summaryBefore = summarizeBackup(exported);
    expect(summaryBefore.petNames).toEqual(['Bento']);
    expect(summaryBefore.counts.pets).toBe(1);
    expect(summaryBefore.counts.weightLogs).toBe(5);
    expect(summaryBefore.counts.spineChecklist).toBe(1);
    expect(summaryBefore.counts.documents).toBe(1);

    const serialized = JSON.stringify(exported);

    // Wipe local DB completely
    await resetAllLocalData();
    expect(await db.pets.count()).toBe(0);
    expect(await db.documents.count()).toBe(0);

    // Parse, validate, and restore
    const parsed = parseAndValidateBackupJson(serialized);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    await restoreDachshBackup(parsed.backup);

    const restoredPets = await db.pets.toArray();
    const restoredDocs = await db.documents.toArray();
    const restoredChecklist = await db.spineChecklist.toArray();
    const restoredSettings = await db.settings.get('app');

    expect(restoredPets).toHaveLength(1);
    expect(restoredPets[0].name).toBe('Bento');
    expect(restoredDocs).toHaveLength(1);
    expect(restoredDocs[0].dataUrl).toBe('data:image/jpeg;base64,/9j/4AAQSkZJRg==');
    expect(restoredChecklist[0].completedItems).toEqual(['ramps', 'no_jumps']);
    expect(restoredSettings?.activePetId).toBe(bento.id);
    expect(restoredSettings?.onboardingCompleted).toBe(true);
  });

  it('rejects malformed, foreign, wrong-version, and incomplete JSON backups safely', () => {
    expect(parseAndValidateBackupJson('{not-json').ok).toBe(false);
    expect(parseAndValidateBackupJson(JSON.stringify({ app: 'other' })).ok).toBe(
      false
    );
    expect(
      parseAndValidateBackupJson(
        JSON.stringify({ app: 'dachsh', schemaVersion: 99, data: {} })
      ).ok
    ).toBe(false);
    expect(
      parseAndValidateBackupJson(
        JSON.stringify({
          app: 'dachsh',
          schemaVersion: 1,
          data: { pets: [] },
        })
      ).ok
    ).toBe(false);
  });

  it('formats dated backup filenames cleanly', () => {
    const filename = buildBackupFilename(new Date(2026, 11, 15, 10, 30, 0));
    expect(filename).toBe('dachsh-backup-2026-12-15.json');
  });
});
