export type DachshundSize = 'kaninchen' | 'miniatura' | 'padrao';
export type DachshundCoat = 'pelo-curto' | 'pelo-longo' | 'pelo-duro';
export type ThemePreference = 'light' | 'dark' | 'system';

export type NavTab =
  | 'hoje'
  | 'peso'
  | 'coluna'
  | 'saude'
  | 'gastos'
  | 'docs'
  | 'config';

export interface PetProfile {
  id: string;
  name: string;
  size: DachshundSize;
  coat: DachshundCoat;
  birthDate?: string; // YYYY-MM-DD
  photoDataUrl?: string;
  idealWeightMinKg: number;
  idealWeightMaxKg: number;
  dailyFoodGoalGrams: number;
  vetName?: string;
  vetPhone?: string;
  emergencyClinic?: string;
  createdAt: string;
}

export interface AppSettings {
  key: 'app';
  activePetId: string | null;
  theme: ThemePreference;
  onboardingCompleted: boolean;
}

export interface WeightLog {
  id: string;
  petId: string;
  weightKg: number;
  recordedAt: string;
  notes?: string;
}

export type DailyLogType =
  | 'walk'
  | 'meal'
  | 'treat'
  | 'water'
  | 'pee'
  | 'poop'
  | 'mood';

export interface DailyLog {
  id: string;
  petId: string;
  type: DailyLogType;
  recordedAt: string;
  value?: number;
  label?: string;
  notes?: string;
}

export type SpineStatus = 'normal' | 'rigido' | 'desconforto' | 'alerta';

export interface SpineLog {
  id: string;
  petId: string;
  status: SpineStatus;
  symptoms: string[];
  recordedAt: string;
  notes?: string;
}

export interface SpineChecklistDay {
  id: string; // `${petId}_${YYYY-MM-DD}`
  petId: string;
  date: string;
  completedItems: string[];
}

export type HealthCategory =
  | 'vaccine'
  | 'dewormer'
  | 'flea_tick'
  | 'medication'
  | 'vet_visit';

export interface HealthRecord {
  id: string;
  petId: string;
  category: HealthCategory;
  title: string;
  date: string; // YYYY-MM-DD
  nextDueDate?: string; // YYYY-MM-DD
  dosageOrBrand?: string;
  notes?: string;
}

export type ExpenseCategory =
  | 'food'
  | 'vet'
  | 'medication'
  | 'grooming'
  | 'accessories'
  | 'other';

export interface ExpenseRecord {
  id: string;
  petId: string;
  category: ExpenseCategory;
  title: string;
  amount: number;
  date: string; // YYYY-MM-DD
  notes?: string;
}

export type DocumentCategory =
  | 'vaccine_card'
  | 'exam'
  | 'prescription'
  | 'evolution'
  | 'other';

export interface DocumentRecord {
  id: string;
  petId: string;
  category: DocumentCategory;
  title: string;
  mimeType: string;
  dataUrl: string;
  date: string; // YYYY-MM-DD
  notes?: string;
}

export interface SizePreset {
  id: DachshundSize;
  label: string;
  subtitle: string;
  idealMinKg: number;
  idealMaxKg: number;
  defaultFoodGrams: number;
}

export const DACHSHUND_SIZE_PRESETS: Record<DachshundSize, SizePreset> = {
  kaninchen: {
    id: 'kaninchen',
    label: 'Kaninchen',
    subtitle: 'Até 3,5 kg · Tórax ≤ 30 cm',
    idealMinKg: 2.5,
    idealMaxKg: 3.5,
    defaultFoodGrams: 75,
  },
  miniatura: {
    id: 'miniatura',
    label: 'Miniatura',
    subtitle: '3,5 kg a 5,0 kg · O mais comum',
    idealMinKg: 3.5,
    idealMaxKg: 5.0,
    defaultFoodGrams: 110,
  },
  padrao: {
    id: 'padrao',
    label: 'Padrão (Standard)',
    subtitle: '7,0 kg a 11,0 kg · Porte tradicional',
    idealMinKg: 7.0,
    idealMaxKg: 11.0,
    defaultFoodGrams: 185,
  },
};

export const DACHSHUND_COAT_LABELS: Record<DachshundCoat, string> = {
  'pelo-curto': 'Pelo curto',
  'pelo-longo': 'Pelo longo',
  'pelo-duro': 'Pelo duro',
};
