import type {
  DailyLog,
  DocumentCategory,
  ExpenseCategory,
  ExpenseRecord,
  HealthRecord,
  PetProfile,
  SpineLog,
  WeightLog,
} from '../types/dachsh';
import {
  DACHSHUND_COAT_LABELS,
  DACHSHUND_SIZE_PRESETS,
} from '../types/dachsh';
import { formatFullDateBr, toLocalDateKey } from './dateHelpers';
import {
  HEALTH_CATEGORY_META,
  SPINE_STATUS_META,
  sortHealthRecordsForWallet,
} from './healthHelpers';
import { buildLast7DaysNutrition, computeWeightMetrics } from './nutritionHelpers';
import { formatKg, formatPetAge } from './petHelpers';

export const EXPENSE_CATEGORY_META: Record<
  ExpenseCategory,
  {
    label: string;
    color: string;
  }
> = {
  food: { label: 'Ração', color: 'var(--accent-terracotta)' },
  vet: { label: 'Veterinário', color: 'var(--accent-sage)' },
  medication: { label: 'Remédios', color: 'var(--accent-terracotta-strong)' },
  grooming: { label: 'Banho / Tosa', color: 'var(--accent-caramel)' },
  accessories: { label: 'Acessórios / Petiscos', color: '#8F6B54' },
  other: { label: 'Outros', color: 'var(--text-tertiary)' },
};

export const DOCUMENT_CATEGORY_META: Record<
  DocumentCategory,
  {
    label: string;
    singular: string;
    placeholder: string;
  }
> = {
  vaccine_card: {
    label: 'Carteirinha',
    singular: 'Carteirinha de vacinação',
    placeholder: 'Ex.: Carteirinha 2026 (frente e verso)',
  },
  exam: {
    label: 'Exames',
    singular: 'Exame',
    placeholder: 'Ex.: Hemograma completo, Raio-X coluna',
  },
  prescription: {
    label: 'Receitas',
    singular: 'Receita médica',
    placeholder: 'Ex.: Receita Dra. Camila — Condroprotetor',
  },
  evolution: {
    label: 'Evolução',
    singular: 'Foto de evolução',
    placeholder: 'Ex.: Silhueta vista de cima — Dezembro',
  },
  other: {
    label: 'Outros',
    singular: 'Documento',
    placeholder: 'Ex.: Pedigree, comprovante de microchip',
  },
};

export const MAX_PDF_BYTES = 6 * 1024 * 1024; // 6 MB

export function toMonthKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function shiftMonthKey(monthKey: string, deltaMonths: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + deltaMonths, 1);
  return toMonthKey(d);
}

export function formatMonthHeading(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 15);
  const raw = d.toLocaleDateString('pt-BR', {
    month: 'long',
    year: 'numeric',
  });
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function parseCurrencyInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/R\$\s?/i, '').replace(/\s+/g, '');
  if (!cleaned) return null;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    // Brazilian format 1.250,90
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return Math.round(parsed * 100) / 100;
}

export function formatCurrencyBrl(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export interface ExpenseCategoryBreakdown {
  category: ExpenseCategory;
  label: string;
  color: string;
  total: number;
  count: number;
  pct: number;
}

export interface ExpensePeriodSummary {
  total: number;
  count: number;
  breakdown: ExpenseCategoryBreakdown[];
  topCategory?: ExpenseCategoryBreakdown;
}

export function summarizeExpenses(
  expenses: ExpenseRecord[]
): ExpensePeriodSummary {
  const totals = new Map<ExpenseCategory, { total: number; count: number }>();
  let grandTotal = 0;

  for (const item of expenses) {
    grandTotal += item.amount;
    const prev = totals.get(item.category) ?? { total: 0, count: 0 };
    totals.set(item.category, {
      total: Math.round((prev.total + item.amount) * 100) / 100,
      count: prev.count + 1,
    });
  }

  grandTotal = Math.round(grandTotal * 100) / 100;

  const breakdown: ExpenseCategoryBreakdown[] = Array.from(totals.entries())
    .map(([category, info]) => ({
      category,
      label: EXPENSE_CATEGORY_META[category].label,
      color: EXPENSE_CATEGORY_META[category].color,
      total: info.total,
      count: info.count,
      pct: grandTotal > 0 ? Math.round((info.total / grandTotal) * 100) : 0,
    }))
    .sort((a, b) => b.total - a.total);

  return {
    total: grandTotal,
    count: expenses.length,
    breakdown,
    topCategory: breakdown[0],
  };
}

export function filterExpensesByMonth(
  expenses: ExpenseRecord[],
  monthKey: string | 'all'
): ExpenseRecord[] {
  const list =
    monthKey === 'all'
      ? [...expenses]
      : expenses.filter((e) => e.date.startsWith(monthKey));
  return list.sort((a, b) => b.date.localeCompare(a.date));
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const commaIdx = dataUrl.indexOf(',');
  if (commaIdx === -1) return dataUrl.length;
  const base64 = dataUrl.slice(commaIdx + 1);
  return Math.floor((base64.length * 3) / 4);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

export function validateDocumentFile(file: {
  type: string;
  size: number;
  name?: string;
}): { ok: true; kind: 'image' | 'pdf' } | { ok: false; error: string } {
  const isImage = file.type.startsWith('image/');
  const isPdf =
    file.type === 'application/pdf' ||
    Boolean(file.name?.toLowerCase().endsWith('.pdf'));

  if (!isImage && !isPdf) {
    return {
      ok: false,
      error: 'Formato não suportado. Envie uma imagem (JPG, PNG, WebP) ou PDF.',
    };
  }

  if (isPdf && file.size > MAX_PDF_BYTES) {
    return {
      ok: false,
      error: 'O PDF excede o limite de 6 MB para armazenamento local offline.',
    };
  }

  return { ok: true, kind: isImage ? 'image' : 'pdf' };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export interface VetSummaryData {
  pet: PetProfile;
  weightLogs: WeightLog[];
  healthRecords: HealthRecord[];
  spineLogs: SpineLog[];
  dailyLogs: DailyLog[];
  todayKey?: string;
}

export function buildVetSummaryPlainText({
  pet,
  weightLogs,
  healthRecords,
  spineLogs,
  dailyLogs,
  todayKey = toLocalDateKey(),
}: VetSummaryData): string {
  const sizePreset = DACHSHUND_SIZE_PRESETS[pet.size];
  const weightMetrics = computeWeightMetrics(weightLogs, pet);
  const sortedHealth = sortHealthRecordsForWallet(healthRecords, todayKey);
  const sortedSpine = [...spineLogs]
    .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
    .slice(0, 6);
  const last7Days = buildLast7DaysNutrition(dailyLogs, pet.dailyFoodGoalGrams);
  const daysWithFood = last7Days.filter((d) => d.mealGrams > 0);
  const avgFood =
    daysWithFood.length > 0
      ? Math.round(
          daysWithFood.reduce((acc, d) => acc + d.mealGrams, 0) /
            daysWithFood.length
        )
      : 0;
  const totalWalk7d = last7Days.reduce((acc, d) => acc + d.walkMinutes, 0);

  const lines: string[] = [
    `RESUMO VETERINÁRIO — DACHSH (${formatFullDateBr(todayKey)})`,
    `==========================================`,
    `Pet: ${pet.name} (Dachshund ${sizePreset.label} · ${DACHSHUND_COAT_LABELS[pet.coat]})`,
    `Idade: ${formatPetAge(pet.birthDate)}${pet.birthDate ? ` (nasc. ${formatFullDateBr(pet.birthDate)})` : ''}`,
    `Peso atual: ${weightMetrics.latest ? formatKg(weightMetrics.latest.weightKg) : 'Não registrado'} — ${weightMetrics.status.label} (faixa ideal: ${pet.idealWeightMinKg.toFixed(1).replace('.', ',')}–${pet.idealWeightMaxKg.toFixed(1).replace('.', ',')} kg)`,
    `Meta de ração: ${pet.dailyFoodGoalGrams} g/dia${avgFood > 0 ? ` · Média 7 dias: ${avgFood} g/dia` : ''} · Passeios 7 dias: ${totalWalk7d} min`,
    '',
    `PESAGENS RECENTES:`,
  ];

  if (weightMetrics.sortedDesc.length === 0) {
    lines.push('- Nenhuma pesagem registrada');
  } else {
    for (const w of weightMetrics.sortedDesc.slice(0, 5)) {
      lines.push(
        `- ${formatFullDateBr(w.recordedAt)}: ${formatKg(w.weightKg)}${w.notes ? ` (${w.notes})` : ''}`
      );
    }
  }

  lines.push('', `CARTEIRA DE SAÚDE (VACINAS / ANTIPULGAS / REMÉDIOS):`);
  if (sortedHealth.length === 0) {
    lines.push('- Nenhum registro na carteira');
  } else {
    for (const { record, due } of sortedHealth) {
      lines.push(
        `- [${HEALTH_CATEGORY_META[record.category].singular}] ${record.title} · Aplicado: ${formatFullDateBr(record.date)}${record.nextDueDate ? ` · Reforço: ${formatFullDateBr(record.nextDueDate)} (${due.label})` : ''}${record.dosageOrBrand ? ` · ${record.dosageOrBrand}` : ''}`
      );
    }
  }

  lines.push('', `HISTÓRICO DA COLUNA (IVDD):`);
  if (sortedSpine.length === 0) {
    lines.push('- Nenhum check-in registrado');
  } else {
    for (const s of sortedSpine) {
      const sym = s.symptoms.length > 0 ? ` | Sinais: ${s.symptoms.join(', ')}` : '';
      lines.push(
        `- ${formatFullDateBr(s.recordedAt)}: ${SPINE_STATUS_META[s.status].label}${sym}${s.notes ? ` — ${s.notes}` : ''}`
      );
    }
  }

  return lines.join('\n');
}
