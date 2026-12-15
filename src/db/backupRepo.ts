import { DEFAULT_APP_SETTINGS, db } from './database';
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
import { toLocalDateKey } from '../utils/dateHelpers';

export const BACKUP_APP_ID = 'dachsh';
export const BACKUP_SCHEMA_VERSION = 1;

export interface DachshBackupData {
  settings: AppSettings;
  pets: PetProfile[];
  weightLogs: WeightLog[];
  dailyLogs: DailyLog[];
  spineLogs: SpineLog[];
  spineChecklist: SpineChecklistDay[];
  healthRecords: HealthRecord[];
  expenses: ExpenseRecord[];
  documents: DocumentRecord[];
}

export interface DachshBackupFile {
  app: typeof BACKUP_APP_ID;
  schemaVersion: typeof BACKUP_SCHEMA_VERSION;
  exportedAt: string;
  data: DachshBackupData;
}

export interface BackupSummary {
  exportedAt: string;
  petNames: string[];
  counts: {
    pets: number;
    weightLogs: number;
    dailyLogs: number;
    spineLogs: number;
    spineChecklist: number;
    healthRecords: number;
    expenses: number;
    documents: number;
  };
  totalRecords: number;
}

export async function exportDachshBackup(): Promise<DachshBackupFile> {
  const [
    settingsRow,
    pets,
    weightLogs,
    dailyLogs,
    spineLogs,
    spineChecklist,
    healthRecords,
    expenses,
    documents,
  ] = await Promise.all([
    db.settings.get('app'),
    db.pets.toArray(),
    db.weightLogs.toArray(),
    db.dailyLogs.toArray(),
    db.spineLogs.toArray(),
    db.spineChecklist.toArray(),
    db.healthRecords.toArray(),
    db.expenses.toArray(),
    db.documents.toArray(),
  ]);

  return {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    data: {
      settings: settingsRow ?? DEFAULT_APP_SETTINGS,
      pets,
      weightLogs,
      dailyLogs,
      spineLogs,
      spineChecklist,
      healthRecords,
      expenses,
      documents,
    },
  };
}

export function summarizeBackup(backup: DachshBackupFile): BackupSummary {
  const d = backup.data;
  const counts = {
    pets: d.pets.length,
    weightLogs: d.weightLogs.length,
    dailyLogs: d.dailyLogs.length,
    spineLogs: d.spineLogs.length,
    spineChecklist: d.spineChecklist.length,
    healthRecords: d.healthRecords.length,
    expenses: d.expenses.length,
    documents: d.documents.length,
  };

  const totalRecords =
    counts.weightLogs +
    counts.dailyLogs +
    counts.spineLogs +
    counts.spineChecklist +
    counts.healthRecords +
    counts.expenses +
    counts.documents;

  return {
    exportedAt: backup.exportedAt,
    petNames: d.pets.map((p) => p.name),
    counts,
    totalRecords,
  };
}

export function parseAndValidateBackupJson(
  rawText: string
):
  | { ok: true; backup: DachshBackupFile; summary: BackupSummary }
  | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'Arquivo JSON inválido ou corrompido.',
    };
  }

  if (!parsed || typeof parsed !== 'object') {
    return {
      ok: false,
      error: 'Estrutura de backup não reconhecida.',
    };
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.app !== BACKUP_APP_ID) {
    return {
      ok: false,
      error: 'Este arquivo não parece ser um backup gerado pelo Dachsh.',
    };
  }

  if (obj.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Versão de backup não suportada (v${String(obj.schemaVersion)}).`,
    };
  }

  const data = obj.data as Record<string, unknown> | undefined;
  if (!data || typeof data !== 'object') {
    return {
      ok: false,
      error: 'O backup está sem o bloco de dados.',
    };
  }

  const requiredArrays: (keyof DachshBackupData)[] = [
    'pets',
    'weightLogs',
    'dailyLogs',
    'spineLogs',
    'spineChecklist',
    'healthRecords',
    'expenses',
    'documents',
  ];

  for (const key of requiredArrays) {
    if (!Array.isArray(data[key])) {
      return {
        ok: false,
        error: `O campo "${key}" está ausente ou inválido no backup.`,
      };
    }
  }

  const pets = data.pets as PetProfile[];
  for (const pet of pets) {
    if (!pet || typeof pet.id !== 'string' || typeof pet.name !== 'string') {
      return {
        ok: false,
        error: 'Registro de pet inválido encontrado no backup.',
      };
    }
  }

  const rawSettings = data.settings as Partial<AppSettings> | undefined;
  const normalizedSettings: AppSettings = {
    key: 'app',
    activePetId:
      rawSettings?.activePetId &&
      pets.some((p) => p.id === rawSettings.activePetId)
        ? rawSettings.activePetId
        : pets[0]?.id ?? null,
    theme:
      rawSettings?.theme === 'light' ||
      rawSettings?.theme === 'dark' ||
      rawSettings?.theme === 'system'
        ? rawSettings.theme
        : 'system',
    onboardingCompleted:
      typeof rawSettings?.onboardingCompleted === 'boolean'
        ? rawSettings.onboardingCompleted
        : pets.length > 0,
  };

  const backup: DachshBackupFile = {
    app: BACKUP_APP_ID,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt:
      typeof obj.exportedAt === 'string'
        ? obj.exportedAt
        : new Date().toISOString(),
    data: {
      settings: normalizedSettings,
      pets,
      weightLogs: data.weightLogs as WeightLog[],
      dailyLogs: data.dailyLogs as DailyLog[],
      spineLogs: data.spineLogs as SpineLog[],
      spineChecklist: data.spineChecklist as SpineChecklistDay[],
      healthRecords: data.healthRecords as HealthRecord[],
      expenses: data.expenses as ExpenseRecord[],
      documents: data.documents as DocumentRecord[],
    },
  };

  return {
    ok: true,
    backup,
    summary: summarizeBackup(backup),
  };
}

export async function restoreDachshBackup(
  backup: DachshBackupFile
): Promise<void> {
  const { data } = backup;
  await db.transaction(
    'rw',
    [
      db.settings,
      db.pets,
      db.weightLogs,
      db.dailyLogs,
      db.spineLogs,
      db.spineChecklist,
      db.healthRecords,
      db.expenses,
      db.documents,
    ],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.pets.clear(),
        db.weightLogs.clear(),
        db.dailyLogs.clear(),
        db.spineLogs.clear(),
        db.spineChecklist.clear(),
        db.healthRecords.clear(),
        db.expenses.clear(),
        db.documents.clear(),
      ]);

      await db.settings.put(data.settings);
      if (data.pets.length > 0) await db.pets.bulkAdd(data.pets);
      if (data.weightLogs.length > 0)
        await db.weightLogs.bulkAdd(data.weightLogs);
      if (data.dailyLogs.length > 0) await db.dailyLogs.bulkAdd(data.dailyLogs);
      if (data.spineLogs.length > 0) await db.spineLogs.bulkAdd(data.spineLogs);
      if (data.spineChecklist.length > 0)
        await db.spineChecklist.bulkAdd(data.spineChecklist);
      if (data.healthRecords.length > 0)
        await db.healthRecords.bulkAdd(data.healthRecords);
      if (data.expenses.length > 0) await db.expenses.bulkAdd(data.expenses);
      if (data.documents.length > 0) await db.documents.bulkAdd(data.documents);
    }
  );
}

export async function resetAllLocalData(): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.settings,
      db.pets,
      db.weightLogs,
      db.dailyLogs,
      db.spineLogs,
      db.spineChecklist,
      db.healthRecords,
      db.expenses,
      db.documents,
    ],
    async () => {
      await Promise.all([
        db.settings.clear(),
        db.pets.clear(),
        db.weightLogs.clear(),
        db.dailyLogs.clear(),
        db.spineLogs.clear(),
        db.spineChecklist.clear(),
        db.healthRecords.clear(),
        db.expenses.clear(),
        db.documents.clear(),
      ]);
      await db.settings.put(DEFAULT_APP_SETTINGS);
    }
  );
}

export function buildBackupFilename(date: Date = new Date()): string {
  return `dachsh-backup-${toLocalDateKey(date)}.json`;
}

export async function downloadDachshBackupJson(): Promise<BackupSummary> {
  const backup = await exportDachshBackup();
  const json = JSON.stringify(backup, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = buildBackupFilename();
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return summarizeBackup(backup);
}
