import type {
  HealthCategory,
  HealthRecord,
  SpineStatus,
} from '../types/dachsh';
import { toLocalDateKey } from './dateHelpers';

export const SPINE_STATUS_META: Record<
  SpineStatus,
  {
    label: string;
    shortDesc: string;
    tone: 'sage' | 'caramel' | 'terracotta' | 'alert';
  }
> = {
  normal: {
    label: 'Normal',
    shortDesc: 'Caminhando solto, sem dor ou rigidez',
    tone: 'sage',
  },
  rigido: {
    label: 'Rígido',
    shortDesc: 'Levantando devagar ou passos mais curtos',
    tone: 'caramel',
  },
  desconforto: {
    label: 'Desconforto',
    shortDesc: 'Hesitação, dor leve ou sensibilidade ao toque',
    tone: 'terracotta',
  },
  alerta: {
    label: 'Alerta',
    shortDesc: 'Sinais fortes — repouso imediato e contato com vet',
    tone: 'alert',
  },
};

export const SPINE_SYMPTOM_OPTIONS = [
  'Dor ao pegar no colo',
  'Hesitação em escada/sofá',
  'Tremor ou rigidez',
  'Arqueamento das costas',
  'Arrastar pata / fraqueza',
  'Recusa a andar',
  'Choro ao se movimentar',
  'Apatia / recusa a comer',
] as const;

export const SPINE_EMERGENCY_RED_FLAGS = [
  'Arrastar ou cruzar as patas traseiras ao caminhar',
  'Incapacidade repentina de ficar de pé ou se equilibrar',
  'Dor aguda intensa, gritos ao toque ou abdômen muito tenso',
  'Perda de controle de xixi ou cocô',
] as const;

export interface SpineChecklistItem {
  id: string;
  label: string;
  tip: string;
}

export const SPINE_PREVENTIVE_CHECKLIST: SpineChecklistItem[] = [
  {
    id: 'ramps',
    label: 'Usou rampa para subir e descer de móveis',
    tip: 'Subir/descer sem impacto protege os discos intervertebrais',
  },
  {
    id: 'no_jumps',
    label: 'Evitou pulos do sofá, cama e escadas',
    tip: 'A aterrissagem é o maior gatilho de hérnia em Dachshunds',
  },
  {
    id: 'double_support',
    label: 'Colo sempre com suporte duplo (peito + quadril)',
    tip: 'Nunca erguer apenas pelas patas dianteiras ou barriga',
  },
  {
    id: 'grip_floor',
    label: 'Piso seguro / tapetes para evitar escorregões',
    tip: 'Unhas aparadas também melhoram a tração',
  },
  {
    id: 'harness',
    label: 'Passeio de peitoral (sem puxar coleira no pescoço)',
    tip: 'Reduz pressão cervical durante caminhadas',
  },
  {
    id: 'weight_control',
    label: 'Peso e porção de ração controlados hoje',
    tip: 'Cada 300 g extras aumentam muito a carga na coluna',
  },
];

export const HEALTH_CATEGORY_META: Record<
  HealthCategory,
  {
    label: string;
    singular: string;
    defaultTitlePlaceholder: string;
  }
> = {
  vaccine: {
    label: 'Vacinas',
    singular: 'Vacina',
    defaultTitlePlaceholder: 'Ex.: V10 (Polivalente), Antirrábica, Gripe',
  },
  dewormer: {
    label: 'Vermífugo',
    singular: 'Vermífugo',
    defaultTitlePlaceholder: 'Ex.: Drontal Plus, Endogard',
  },
  flea_tick: {
    label: 'Antipulgas',
    singular: 'Antipulgas / Carrapatos',
    defaultTitlePlaceholder: 'Ex.: Simparic, Bravecto, NexGard',
  },
  medication: {
    label: 'Medicações',
    singular: 'Medicação',
    defaultTitlePlaceholder: 'Ex.: Condroprotetor, Anti-inflamatório',
  },
  vet_visit: {
    label: 'Consultas',
    singular: 'Consulta veterinária',
    defaultTitlePlaceholder: 'Ex.: Check-up anual, Ortopedista / Coluna',
  },
};

export type DueStatusKind =
  | 'overdue'
  | 'due_today'
  | 'due_soon'
  | 'upcoming'
  | 'none';

export interface DueStatusInfo {
  kind: DueStatusKind;
  daysUntilDue: number | null;
  label: string;
  isUrgent: boolean;
}

export function diffCalendarDays(fromDateKey: string, toDateKey: string): number {
  const [fy, fm, fd] = fromDateKey.split('-').map(Number);
  const [ty, tm, td] = toDateKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86_400_000);
}

export function getHealthDueStatus(
  nextDueDate: string | undefined,
  todayKey: string = toLocalDateKey(),
  soonWindowDays = 7
): DueStatusInfo {
  if (!nextDueDate) {
    return {
      kind: 'none',
      daysUntilDue: null,
      label: 'Sem reforço agendado',
      isUrgent: false,
    };
  }

  const days = diffCalendarDays(todayKey, nextDueDate);

  if (days < 0) {
    const abs = Math.abs(days);
    return {
      kind: 'overdue',
      daysUntilDue: days,
      label: `Atrasado há ${abs} ${abs === 1 ? 'dia' : 'dias'}`,
      isUrgent: true,
    };
  }

  if (days === 0) {
    return {
      kind: 'due_today',
      daysUntilDue: 0,
      label: 'Vence hoje',
      isUrgent: true,
    };
  }

  if (days <= soonWindowDays) {
    return {
      kind: 'due_soon',
      daysUntilDue: days,
      label: `Vence em ${days} ${days === 1 ? 'dia' : 'dias'}`,
      isUrgent: true,
    };
  }

  return {
    kind: 'upcoming',
    daysUntilDue: days,
    label: `Em dia · faltam ${days} dias`,
    isUrgent: false,
  };
}

export interface HealthAlertItem {
  record: HealthRecord;
  due: DueStatusInfo;
}

export function getUrgentHealthAlerts(
  records: HealthRecord[],
  todayKey: string = toLocalDateKey(),
  soonWindowDays = 7
): HealthAlertItem[] {
  return records
    .map((record) => ({
      record,
      due: getHealthDueStatus(record.nextDueDate, todayKey, soonWindowDays),
    }))
    .filter((item) => item.due.isUrgent)
    .sort((a, b) => (a.due.daysUntilDue ?? 999) - (b.due.daysUntilDue ?? 999));
}

export function sortHealthRecordsForWallet(
  records: HealthRecord[],
  todayKey: string = toLocalDateKey()
): HealthAlertItem[] {
  const rank: Record<DueStatusKind, number> = {
    overdue: 0,
    due_today: 1,
    due_soon: 2,
    upcoming: 3,
    none: 4,
  };

  return records
    .map((record) => ({
      record,
      due: getHealthDueStatus(record.nextDueDate, todayKey),
    }))
    .sort((a, b) => {
      const rankDiff = rank[a.due.kind] - rank[b.due.kind];
      if (rankDiff !== 0) return rankDiff;
      if (a.due.daysUntilDue !== null && b.due.daysUntilDue !== null) {
        return a.due.daysUntilDue - b.due.daysUntilDue;
      }
      return b.record.date.localeCompare(a.record.date);
    });
}
