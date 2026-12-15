import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  AlertTriangle,
  Bone,
  CalendarClock,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Footprints,
  Pencil,
  Plus,
  Scale,
  Smile,
  Sparkles,
  Trash2,
  Undo2,
  Utensils,
} from 'lucide-react';
import { db } from '../db/database';
import {
  addDailyLog,
  deleteDailyLog,
  updateDailyLog,
} from '../db/routineRepo';
import {
  DACHSHUND_SIZE_PRESETS,
  type DailyLog,
  type DailyLogType,
  type NavTab,
  type PetProfile,
} from '../types/dachsh';
import {
  buildIsoForLocalDate,
  formatDayHeading,
  formatTimeBr,
  getGreetingByHour,
  isSameLocalDate,
  shiftLocalDateKey,
  toLocalDateKey,
} from '../utils/dateHelpers';
import {
  computeWeightMetrics,
  summarizeDayRoutine,
} from '../utils/nutritionHelpers';
import {
  SPINE_STATUS_META,
  getUrgentHealthAlerts,
} from '../utils/healthHelpers';
import { downloadIcsFile } from '../utils/icsHelpers';
import { formatKg, formatPetAge } from '../utils/petHelpers';
import { DachshundMark } from '../components/DachshundIllustrations';
import {
  DAILY_LOG_TYPE_META,
  DailyLogModal,
  MOOD_OPTIONS,
} from '../components/DailyLogModal';

interface TodayPageProps {
  pet: PetProfile;
  onNavigate: (tab: NavTab) => void;
}

type TimelineFilter = 'all' | 'food' | 'walk' | 'hygiene' | 'mood';

const FILTER_LABELS: { id: TimelineFilter; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'food', label: 'Alimentação' },
  { id: 'walk', label: 'Passeios' },
  { id: 'hygiene', label: 'Higiene' },
  { id: 'mood', label: 'Humor' },
];

function getLogVisual(type: DailyLogType) {
  switch (type) {
    case 'meal':
      return {
        icon: Utensils,
        bg: 'var(--accent-terracotta-soft)',
        fg: 'var(--accent-terracotta)',
      };
    case 'walk':
      return {
        icon: Footprints,
        bg: 'var(--accent-sage-soft)',
        fg: 'var(--accent-sage)',
      };
    case 'treat':
      return {
        icon: Bone,
        bg: 'var(--accent-caramel-soft)',
        fg: 'var(--accent-terracotta-strong)',
      };
    case 'water':
      return {
        icon: Droplets,
        bg: 'var(--accent-sage-soft)',
        fg: 'var(--accent-sage)',
      };
    case 'pee':
      return {
        icon: Droplets,
        bg: 'var(--accent-caramel-soft)',
        fg: 'var(--accent-terracotta-strong)',
      };
    case 'poop':
      return {
        icon: Sparkles,
        bg: 'var(--bg-surface-muted)',
        fg: 'var(--text-secondary)',
      };
    case 'mood':
      return {
        icon: Smile,
        bg: 'var(--accent-terracotta-soft)',
        fg: 'var(--accent-terracotta)',
      };
  }
}

export function TodayPage({ pet, onNavigate }: TodayPageProps) {
  const todayKey = toLocalDateKey();
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [walkPresetMin, setWalkPresetMin] = useState<number>(20);
  const [filter, setFilter] = useState<TimelineFilter>('all');
  const [modalState, setModalState] = useState<{
    open: boolean;
    initialLog?: DailyLog;
    initialType?: DailyLogType;
  }>({ open: false });
  const [toast, setToast] = useState<{
    log: DailyLog;
    message: string;
  } | null>(null);

  const allDailyLogs = useLiveQuery(
    () => db.dailyLogs.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const weightLogs = useLiveQuery(
    () => db.weightLogs.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const latestSpineLog = useLiveQuery(async () => {
    const logs = await db.spineLogs
      .where('petId')
      .equals(pet.id)
      .sortBy('recordedAt');
    return logs[logs.length - 1];
  }, [pet.id]);

  const healthRecords = useLiveQuery(
    () => db.healthRecords.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const urgentHealthAlerts = useMemo(
    () => getUrgentHealthAlerts(healthRecords ?? [], todayKey, 7),
    [healthRecords, todayKey]
  );

  const upcomingHealth = useMemo(() => {
    return (healthRecords ?? [])
      .filter((r) => Boolean(r.nextDueDate))
      .sort((a, b) => (a.nextDueDate! > b.nextDueDate! ? 1 : -1))[0];
  }, [healthRecords]);

  const dayLogs = useMemo(() => {
    if (!allDailyLogs) return [];
    return allDailyLogs
      .filter((l) => isSameLocalDate(l.recordedAt, selectedDateKey))
      .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
  }, [allDailyLogs, selectedDateKey]);

  const filteredLogs = useMemo(() => {
    return dayLogs.filter((log) => {
      if (filter === 'all') return true;
      if (filter === 'food')
        return log.type === 'meal' || log.type === 'treat' || log.type === 'water';
      if (filter === 'walk') return log.type === 'walk';
      if (filter === 'hygiene') return log.type === 'pee' || log.type === 'poop';
      if (filter === 'mood') return log.type === 'mood';
      return true;
    });
  }, [dayLogs, filter]);

  const summary = useMemo(
    () => summarizeDayRoutine(dayLogs, pet.dailyFoodGoalGrams),
    [dayLogs, pet.dailyFoodGoalGrams]
  );

  const weightMetrics = useMemo(
    () => computeWeightMetrics(weightLogs ?? [], pet),
    [weightLogs, pet]
  );

  const suggestedMealGrams = Math.max(10, Math.round(pet.dailyFoodGoalGrams / 2));
  const sizePreset = DACHSHUND_SIZE_PRESETS[pet.size];
  const isViewingToday = selectedDateKey === todayKey;

  const showQuickToast = (log: DailyLog, message: string) => {
    setToast({ log, message });
  };

  const handleQuickLog = async (
    type: DailyLogType,
    overrides?: { value?: number; label?: string }
  ) => {
    const recordedAt = buildIsoForLocalDate(selectedDateKey);
    const meta = DAILY_LOG_TYPE_META[type];
    const hour = new Date().getHours();
    let label = overrides?.label ?? meta.defaultLabel;
    let value = overrides?.value;

    if (type === 'meal' && !overrides?.label) {
      label = hour < 13 ? 'Café da manhã' : hour < 17 ? 'Almoço' : 'Jantar';
      value = overrides?.value ?? suggestedMealGrams;
    }
    if (type === 'walk' && value === undefined) {
      value = walkPresetMin;
    }

    const created = await addDailyLog({
      petId: pet.id,
      type,
      recordedAt,
      value,
      label,
    });

    const suffix =
      value !== undefined && meta.valueUnit ? ` (${value} ${meta.valueUnit})` : '';
    showQuickToast(created, `${label}${suffix} registrado`);
  };

  const handleUndoToast = async () => {
    if (!toast) return;
    await deleteDailyLog(toast.log.id);
    setToast(null);
  };

  const handleModalSave = async (payload: {
    id?: string;
    type: DailyLogType;
    recordedAt: string;
    value?: number;
    label?: string;
    notes?: string;
  }) => {
    if (payload.id) {
      await updateDailyLog(payload.id, {
        recordedAt: payload.recordedAt,
        value: payload.value,
        label: payload.label,
        notes: payload.notes,
      });
    } else {
      await addDailyLog({
        petId: pet.id,
        type: payload.type,
        recordedAt: payload.recordedAt,
        value: payload.value,
        label: payload.label,
        notes: payload.notes,
      });
    }
    setToast(null);
  };

  const foodBarPercent = Math.min(100, summary.foodProgressPct);
  const foodOverGoal = summary.overGoalGrams > 0;

  return (
    <div className="space-y-6 animate-enter">
      {/* Warm Hero + Date Navigation */}
      <section className="card-dachsh-warm p-5 sm:p-6 relative overflow-hidden">
        <div
          className="hidden sm:block absolute -right-4 -bottom-4 opacity-10 pointer-events-none"
          style={{ color: 'var(--accent-terracotta)' }}
        >
          <DachshundMark className="w-52 h-24" />
        </div>

        <div className="relative flex flex-col gap-4">
          <div className="flex items-center gap-4">
            {pet.photoDataUrl ? (
              <img
                src={pet.photoDataUrl}
                alt={pet.name}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl object-cover border-2 shrink-0"
                style={{ borderColor: 'var(--bg-surface)' }}
              />
            ) : (
              <div
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-3xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-terracotta-soft)',
                  color: 'var(--accent-terracotta)',
                }}
              >
                <DachshundMark className="w-14 h-8" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                <span
                  className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor:
                      weightMetrics.status.tone === 'sage'
                        ? 'var(--accent-sage-soft)'
                        : weightMetrics.status.tone === 'terracotta'
                          ? 'var(--accent-terracotta-soft)'
                          : 'var(--accent-caramel-soft)',
                    color:
                      weightMetrics.status.tone === 'sage'
                        ? 'var(--accent-sage)'
                        : 'var(--accent-terracotta-strong)',
                  }}
                >
                  {weightMetrics.status.label}
                </span>
                <span
                  className="text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {sizePreset.label} · {formatPetAge(pet.birthDate)}
                </span>
              </div>
              <h1 className="font-editorial text-2xl sm:text-3xl font-semibold leading-tight truncate">
                {getGreetingByHour()}, {pet.name}!
              </h1>
            </div>
          </div>

          {/* Date Selector Bar */}
          <div
            className="flex items-center justify-between gap-2 pt-3 border-t"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setSelectedDateKey((prev) => shiftLocalDateKey(prev, -1))
                }
                className="btn-secondary w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                aria-label="Dia anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-sm font-semibold px-2 tabular-nums">
                {formatDayHeading(selectedDateKey, todayKey)}
              </span>
              <button
                type="button"
                onClick={() =>
                  setSelectedDateKey((prev) => shiftLocalDateKey(prev, 1))
                }
                disabled={isViewingToday}
                className="btn-secondary w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-40"
                aria-label="Próximo dia"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {!isViewingToday ? (
              <button
                type="button"
                onClick={() => setSelectedDateKey(todayKey)}
                className="text-xs font-semibold px-3 py-1.5 rounded-xl btn-secondary cursor-pointer"
              >
                Voltar para hoje
              </button>
            ) : (
              upcomingHealth?.nextDueDate && (
                <button
                  type="button"
                  onClick={() => onNavigate('saude')}
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-caramel-soft)',
                    color: 'var(--accent-terracotta-strong)',
                  }}
                >
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[200px]">
                    {upcomingHealth.title}
                  </span>
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Urgent Health & Spine Alert Banners */}
      {(urgentHealthAlerts.length > 0 ||
        latestSpineLog?.status === 'desconforto' ||
        latestSpineLog?.status === 'alerta') && (
        <section className="space-y-2.5">
          {(latestSpineLog?.status === 'desconforto' ||
            latestSpineLog?.status === 'alerta') && (
            <div
              className="card-dachsh p-4 border-l-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                borderLeftColor: 'var(--accent-terracotta-strong)',
                backgroundColor: 'var(--accent-terracotta-soft)',
              }}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--accent-terracotta-strong)' }}
                />
                <div className="text-xs sm:text-sm">
                  <div
                    className="font-semibold"
                    style={{ color: 'var(--accent-terracotta-strong)' }}
                  >
                    Atenção com a coluna ({SPINE_STATUS_META[latestSpineLog.status].label})
                  </div>
                  <div style={{ color: 'var(--text-primary)' }}>
                    {latestSpineLog.symptoms.length > 0
                      ? `Sinais registrados: ${latestSpineLog.symptoms.join(', ')}.`
                      : latestSpineLog.notes || 'Acompanhe a mobilidade e evite pulos/escadas.'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('coluna')}
                className="btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold shrink-0 self-start sm:self-center cursor-pointer"
              >
                Abrir Coluna (IVDD)
              </button>
            </div>
          )}

          {urgentHealthAlerts.length > 0 && (
            <div
              className="card-dachsh p-4 border-l-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{
                borderLeftColor:
                  urgentHealthAlerts[0].due.kind === 'overdue'
                    ? 'var(--accent-terracotta)'
                    : 'var(--accent-caramel)',
                backgroundColor: 'var(--bg-surface-elevated)',
              }}
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <CalendarClock
                  className="w-5 h-5 shrink-0 mt-0.5"
                  style={{ color: 'var(--accent-terracotta)' }}
                />
                <div className="min-w-0 text-xs sm:text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold truncate">
                      {urgentHealthAlerts[0].record.title}
                    </span>
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                      style={{
                        backgroundColor:
                          urgentHealthAlerts[0].due.kind === 'overdue'
                            ? 'var(--accent-terracotta)'
                            : 'var(--accent-caramel-soft)',
                        color:
                          urgentHealthAlerts[0].due.kind === 'overdue'
                            ? '#FAF6F0'
                            : 'var(--accent-terracotta-strong)',
                      }}
                    >
                      {urgentHealthAlerts[0].due.label}
                    </span>
                  </div>
                  {urgentHealthAlerts.length > 1 && (
                    <div
                      className="text-xs mt-0.5"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      + {urgentHealthAlerts.length - 1} outro(s) lembrete(s) próximo(s)
                    </div>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() =>
                    downloadIcsFile([urgentHealthAlerts[0].record], pet)
                  }
                  className="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                  title="Adicionar à agenda (.ics)"
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>.ics</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('saude')}
                  className="btn-primary rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Ver carteira
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Daily Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* Food Progress */}
        <button
          type="button"
          onClick={() => onNavigate('peso')}
          className="card-dachsh p-4 text-left hover:translate-y-[-1px] transition-transform cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Ração no dia
            </span>
            <Utensils
              className="w-4 h-4"
              style={{ color: 'var(--accent-terracotta)' }}
            />
          </div>
          <div className="font-editorial text-xl font-semibold tabular-nums">
            {summary.mealGrams}{' '}
            <span
              className="text-xs font-sans font-medium"
              style={{ color: 'var(--text-secondary)' }}
            >
              / {pet.dailyFoodGoalGrams} g
            </span>
          </div>
          <div
            className="w-full h-2 rounded-full mt-2 overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface-muted)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${foodBarPercent}%`,
                backgroundColor: foodOverGoal
                  ? 'var(--accent-terracotta-strong)'
                  : summary.foodProgressPct >= 90
                    ? 'var(--accent-sage)'
                    : 'var(--accent-terracotta)',
              }}
            />
          </div>
          <div
            className="text-[11px] mt-1.5 tabular-nums"
            style={{
              color: foodOverGoal
                ? 'var(--accent-terracotta-strong)'
                : 'var(--text-secondary)',
            }}
          >
            {foodOverGoal
              ? `+${summary.overGoalGrams} g acima da meta`
              : `Restam ${summary.remainingFoodGrams} g`}
            {summary.treatCount > 0 && ` · ${summary.treatCount} petisco(s)`}
          </div>
        </button>

        {/* Walks */}
        <div className="card-dachsh p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Passeios
            </span>
            <Footprints
              className="w-4 h-4"
              style={{ color: 'var(--accent-sage)' }}
            />
          </div>
          <div className="font-editorial text-xl font-semibold tabular-nums">
            {summary.walkMinutes} min
          </div>
          <div
            className="text-[11px] mt-2"
            style={{ color: 'var(--text-secondary)' }}
          >
            {summary.walkCount === 0
              ? 'Nenhum passeio ainda'
              : `${summary.walkCount} ${summary.walkCount === 1 ? 'passeio' : 'passeios'} registrado(s)`}
          </div>
        </div>

        {/* Current Weight */}
        <button
          type="button"
          onClick={() => onNavigate('peso')}
          className="card-dachsh p-4 text-left hover:translate-y-[-1px] transition-transform cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Peso atual
            </span>
            <Scale
              className="w-4 h-4"
              style={{ color: 'var(--accent-terracotta)' }}
            />
          </div>
          <div className="font-editorial text-xl font-semibold tabular-nums">
            {weightMetrics.latest
              ? formatKg(weightMetrics.latest.weightKg)
              : '—'}
          </div>
          <div
            className="text-[11px] mt-2 truncate"
            style={{ color: 'var(--text-secondary)' }}
          >
            {weightMetrics.status.helper}
          </div>
        </button>

        {/* Hygiene & Spine */}
        <button
          type="button"
          onClick={() => onNavigate('coluna')}
          className="card-dachsh p-4 text-left hover:translate-y-[-1px] transition-transform cursor-pointer"
        >
          <div className="flex items-center justify-between mb-1.5">
            <span
              className="text-[11px] font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Higiene & Coluna
            </span>
            <Activity
              className="w-4 h-4"
              style={{ color: 'var(--accent-sage)' }}
            />
          </div>
          <div className="font-editorial text-lg font-semibold tabular-nums">
            {summary.peeCount} xixi · {summary.poopCount} cocô
          </div>
          <div
            className="text-[11px] mt-2 truncate"
            style={{ color: 'var(--text-secondary)' }}
          >
            Coluna:{' '}
            {latestSpineLog
              ? SPINE_STATUS_META[latestSpineLog.status].label
              : 'sem check-in'}
          </div>
        </button>
      </section>

      {/* 1-Tap Quick Actions Deck */}
      <section className="card-dachsh p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-editorial text-xl font-semibold">
              Registro rápido em 1 toque
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              Toque para registrar na hora — você pode editar detalhes depois.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalState({ open: true, initialType: 'meal' })}
            className="btn-secondary rounded-xl px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Detalhado</span>
          </button>
        </div>

        {/* Walk Duration Quick Selector + 6 Instant Action Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {/* Meal 1-tap */}
          <button
            type="button"
            onClick={() => handleQuickLog('meal')}
            className="p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] cursor-pointer flex items-center gap-3"
            style={{
              backgroundColor: 'var(--accent-terracotta-soft)',
              borderColor:
                'color-mix(in srgb, var(--accent-terracotta) 30%, transparent)',
            }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-terracotta)',
                color: '#FAF6F0',
              }}
            >
              <Utensils className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm">Refeição</div>
              <div
                className="text-xs tabular-nums"
                style={{ color: 'var(--accent-terracotta-strong)' }}
              >
                +{suggestedMealGrams} g
              </div>
            </div>
          </button>

          {/* Walk 1-tap + duration toggle */}
          <div
            className="p-3 rounded-2xl border flex flex-col justify-between gap-2"
            style={{
              backgroundColor: 'var(--accent-sage-soft)',
              borderColor:
                'color-mix(in srgb, var(--accent-sage) 32%, transparent)',
            }}
          >
            <button
              type="button"
              onClick={() => handleQuickLog('walk', { value: walkPresetMin })}
              className="flex items-center gap-2.5 text-left active:scale-[0.98] transition-transform cursor-pointer"
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-sage)',
                  color: '#FAF6F0',
                }}
              >
                <Footprints className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-sm leading-tight">
                  Passeio
                </div>
                <div
                  className="text-xs tabular-nums"
                  style={{ color: 'var(--accent-sage)' }}
                >
                  +{walkPresetMin} min
                </div>
              </div>
            </button>
            <div className="flex gap-1">
              {[10, 20, 30].map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => setWalkPresetMin(min)}
                  className="flex-1 text-[10px] font-bold py-0.5 rounded-md transition-colors cursor-pointer tabular-nums"
                  style={{
                    backgroundColor:
                      walkPresetMin === min
                        ? 'var(--accent-sage)'
                        : 'var(--bg-surface)',
                    color:
                      walkPresetMin === min
                        ? '#FAF6F0'
                        : 'var(--text-secondary)',
                  }}
                >
                  {min}m
                </button>
              ))}
            </div>
          </div>

          {/* Treat 1-tap */}
          <button
            type="button"
            onClick={() => handleQuickLog('treat')}
            className="p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] cursor-pointer flex items-center gap-3"
            style={{
              backgroundColor: 'var(--accent-caramel-soft)',
              borderColor:
                'color-mix(in srgb, var(--accent-caramel) 40%, transparent)',
            }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-caramel)',
                color: '#2B211A',
              }}
            >
              <Bone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm">Petisco</div>
              <div
                className="text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                +1 agrado
              </div>
            </div>
          </button>

          {/* Water 1-tap */}
          <button
            type="button"
            onClick={() => handleQuickLog('water')}
            className="p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] cursor-pointer flex items-center gap-3"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--accent-sage)',
              }}
            >
              <Droplets className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm">Água</div>
              <div
                className="text-xs tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {summary.waterCount}x hoje
              </div>
            </div>
          </button>

          {/* Pee 1-tap */}
          <button
            type="button"
            onClick={() => handleQuickLog('pee')}
            className="p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] cursor-pointer flex items-center gap-3"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--accent-caramel)',
              }}
            >
              <Droplets className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm">Xixi</div>
              <div
                className="text-xs tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {summary.peeCount}x hoje
              </div>
            </div>
          </button>

          {/* Poop 1-tap */}
          <button
            type="button"
            onClick={() => handleQuickLog('poop')}
            className="p-3.5 rounded-2xl border text-left transition-all active:scale-[0.98] cursor-pointer flex items-center gap-3"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--bg-surface)',
                color: 'var(--accent-terracotta)',
              }}
            >
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-sm">Cocô</div>
              <div
                className="text-xs tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {summary.poopCount}x hoje
              </div>
            </div>
          </button>
        </div>

        {/* Mood Selector Row */}
        <div
          className="pt-3 border-t flex flex-wrap items-center gap-2"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <span
            className="text-xs font-semibold mr-1 flex items-center gap-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Smile className="w-3.5 h-3.5" />
            Humor:
          </span>
          {MOOD_OPTIONS.map((mood) => {
            const isCurrent = summary.latestMood === mood;
            return (
              <button
                key={mood}
                type="button"
                onClick={() => handleQuickLog('mood', { label: mood })}
                className="px-3 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer"
                style={{
                  backgroundColor: isCurrent
                    ? 'var(--accent-terracotta)'
                    : 'var(--bg-surface-muted)',
                  borderColor: isCurrent
                    ? 'var(--accent-terracotta)'
                    : 'var(--border-subtle)',
                  color: isCurrent ? '#FAF6F0' : 'var(--text-primary)',
                }}
              >
                {mood}
              </button>
            );
          })}
        </div>
      </section>

      {/* Undo / Edit Floating Feedback Bar */}
      {toast && (
        <div
          className="card-dachsh p-3.5 flex flex-wrap items-center justify-between gap-3 border-l-4 animate-enter"
          style={{
            borderLeftColor: 'var(--accent-sage)',
            backgroundColor: 'var(--bg-surface-elevated)',
          }}
          role="status"
          aria-live="polite"
        >
          <span className="text-sm font-medium">{toast.message}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setModalState({ open: true, initialLog: toast.log })
              }
              className="btn-secondary rounded-lg px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Pencil className="w-3 h-3" />
              Editar
            </button>
            <button
              type="button"
              onClick={handleUndoToast}
              className="btn-secondary rounded-lg px-2.5 py-1 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Undo2 className="w-3 h-3" />
              Desfazer
            </button>
          </div>
        </div>
      )}

      {/* Daily Timeline */}
      <section className="card-dachsh p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-semibold">
              Linha do tempo
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              {dayLogs.length}{' '}
              {dayLogs.length === 1 ? 'registro' : 'registros'} em{' '}
              {formatDayHeading(selectedDateKey, todayKey).toLowerCase()}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTER_LABELS.map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className="px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active
                      ? 'var(--accent-terracotta-soft)'
                      : 'var(--bg-surface-muted)',
                    color: active
                      ? 'var(--accent-terracotta-strong)'
                      : 'var(--text-secondary)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <div
            className="py-10 px-4 text-center rounded-2xl border border-dashed flex flex-col items-center gap-2.5"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <DachshundMark
              className="w-16 h-8 opacity-40"
              style={{ color: 'var(--accent-terracotta)' }}
            />
            <div className="font-editorial text-base font-semibold">
              Nenhum registro por aqui ainda
            </div>
            <p
              className="text-xs max-w-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              Use os botões de 1 toque acima para acompanhar a rotina de{' '}
              {pet.name} neste dia.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {filteredLogs.map((log) => {
              const visual = getLogVisual(log.type);
              const Icon = visual.icon;
              const meta = DAILY_LOG_TYPE_META[log.type];
              return (
                <li
                  key={log.id}
                  className="flex items-start gap-3 p-3.5 rounded-2xl border transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: visual.bg,
                      color: visual.fg,
                    }}
                  >
                    <Icon className="w-4.5 h-4.5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">
                        {log.label || meta.label}
                      </span>
                      {log.value !== undefined && meta.valueUnit && (
                        <span
                          className="text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums"
                          style={{
                            backgroundColor: 'var(--bg-surface)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {log.value} {meta.valueUnit}
                        </span>
                      )}
                      <span
                        className="text-xs tabular-nums"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        {formatTimeBr(log.recordedAt)}
                      </span>
                    </div>
                    {log.notes && (
                      <p
                        className="text-xs mt-1 leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {log.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setModalState({ open: true, initialLog: log })
                      }
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 transition-opacity cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label={`Editar ${log.label || meta.label}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteDailyLog(log.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 transition-opacity cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label={`Excluir ${log.label || meta.label}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {modalState.open && (
        <DailyLogModal
          petId={pet.id}
          dateKey={selectedDateKey}
          defaultMealGrams={suggestedMealGrams}
          initialLog={modalState.initialLog}
          initialType={modalState.initialType}
          onSave={handleModalSave}
          onClose={() => setModalState({ open: false })}
        />
      )}
    </div>
  );
}
