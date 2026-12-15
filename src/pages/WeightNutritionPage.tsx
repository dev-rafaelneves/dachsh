import { useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Bone,
  Check,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
  Utensils,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  addDailyLog,
  addWeightLog,
  deleteWeightLog,
  updatePetNutritionTargets,
  updateWeightLog,
} from '../db/routineRepo';
import {
  DACHSHUND_SIZE_PRESETS,
  type DailyLogType,
  type PetProfile,
  type WeightLog,
} from '../types/dachsh';
import {
  buildIsoForLocalDate,
  formatFullDateBr,
  formatTimeBr,
  isSameLocalDate,
  toLocalDateKey,
  toLocalDatetimeInputValue,
} from '../utils/dateHelpers';
import {
  buildLast7DaysNutrition,
  computeWeightMetrics,
  formatWeightDelta,
  summarizeDayRoutine,
} from '../utils/nutritionHelpers';
import { formatKg } from '../utils/petHelpers';
import { WeightChart } from '../components/WeightChart';
import { DailyLogModal } from '../components/DailyLogModal';

interface WeightNutritionPageProps {
  pet: PetProfile;
}

export function WeightNutritionPage({ pet }: WeightNutritionPageProps) {
  const todayKey = toLocalDateKey();

  const weightLogs = useLiveQuery(
    () => db.weightLogs.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const dailyLogs = useLiveQuery(
    () => db.dailyLogs.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  // Weight modal state
  const [weightModal, setWeightModal] = useState<{
    open: boolean;
    editing?: WeightLog;
  }>({ open: false });
  const [weightValue, setWeightValue] = useState('');
  const [weightDateTime, setWeightDateTime] = useState('');
  const [weightNotes, setWeightNotes] = useState('');
  const [weightError, setWeightError] = useState<string | null>(null);

  // Custom meal/treat modal state
  const [foodModal, setFoodModal] = useState<{
    open: boolean;
    type: DailyLogType;
  }>({ open: false, type: 'meal' });

  // Inline targets editor
  const [editingTargets, setEditingTargets] = useState(false);
  const [targetMin, setTargetMin] = useState(String(pet.idealWeightMinKg));
  const [targetMax, setTargetMax] = useState(String(pet.idealWeightMaxKg));
  const [targetFood, setTargetFood] = useState(String(pet.dailyFoodGoalGrams));
  const [targetsSaved, setTargetsSaved] = useState(false);

  const [quickFeedback, setQuickFeedback] = useState<string | null>(null);

  const metrics = useMemo(
    () => computeWeightMetrics(weightLogs ?? [], pet),
    [weightLogs, pet]
  );

  const todayLogs = useMemo(
    () =>
      (dailyLogs ?? []).filter((l) => isSameLocalDate(l.recordedAt, todayKey)),
    [dailyLogs, todayKey]
  );

  const todaySummary = useMemo(
    () => summarizeDayRoutine(todayLogs, pet.dailyFoodGoalGrams),
    [todayLogs, pet.dailyFoodGoalGrams]
  );

  const last7Days = useMemo(
    () => buildLast7DaysNutrition(dailyLogs ?? [], pet.dailyFoodGoalGrams),
    [dailyLogs, pet.dailyFoodGoalGrams]
  );

  const suggestedHalfMeal = Math.max(10, Math.round(pet.dailyFoodGoalGrams / 2));
  const sizePreset = DACHSHUND_SIZE_PRESETS[pet.size];
  const deltaLabel = formatWeightDelta(metrics.deltaKg);

  const openNewWeightModal = () => {
    setWeightValue(
      metrics.latest ? String(metrics.latest.weightKg).replace('.', ',') : ''
    );
    setWeightDateTime(toLocalDatetimeInputValue(new Date().toISOString()));
    setWeightNotes('');
    setWeightError(null);
    setWeightModal({ open: true });
  };

  const openEditWeightModal = (entry: WeightLog) => {
    setWeightValue(String(entry.weightKg).replace('.', ','));
    setWeightDateTime(toLocalDatetimeInputValue(entry.recordedAt));
    setWeightNotes(entry.notes ?? '');
    setWeightError(null);
    setWeightModal({ open: true, editing: entry });
  };

  const handleSaveWeight = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = Number(weightValue.replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 35) {
      setWeightError('Informe um peso válido em kg (ex.: 4,45).');
      return;
    }

    const d = weightDateTime ? new Date(weightDateTime) : new Date();
    const recordedAt = Number.isNaN(d.getTime())
      ? new Date().toISOString()
      : d.toISOString();

    if (weightModal.editing) {
      await updateWeightLog(weightModal.editing.id, {
        weightKg: Math.round(parsed * 100) / 100,
        recordedAt,
        notes: weightNotes.trim() || undefined,
      });
    } else {
      await addWeightLog({
        petId: pet.id,
        weightKg: Math.round(parsed * 100) / 100,
        recordedAt,
        notes: weightNotes.trim() || undefined,
      });
    }

    setWeightModal({ open: false });
  };

  const handleSaveTargets = async (e: FormEvent) => {
    e.preventDefault();
    const minVal = Number(targetMin.replace(',', '.'));
    const maxVal = Number(targetMax.replace(',', '.'));
    const foodVal = Number(targetFood);

    if (
      !Number.isFinite(minVal) ||
      !Number.isFinite(maxVal) ||
      minVal <= 0 ||
      maxVal <= minVal ||
      !Number.isFinite(foodVal) ||
      foodVal < 15
    ) {
      return;
    }

    await updatePetNutritionTargets(pet.id, {
      idealWeightMinKg: Math.round(minVal * 10) / 10,
      idealWeightMaxKg: Math.round(maxVal * 10) / 10,
      dailyFoodGoalGrams: Math.round(foodVal),
    });

    setTargetsSaved(true);
    setEditingTargets(false);
    setTimeout(() => setTargetsSaved(false), 2400);
  };

  const handleResetTargetsToPreset = () => {
    setTargetMin(String(sizePreset.idealMinKg));
    setTargetMax(String(sizePreset.idealMaxKg));
    setTargetFood(String(sizePreset.defaultFoodGrams));
  };

  const handleQuickFeed = async (
    type: 'meal' | 'treat',
    label: string,
    grams?: number
  ) => {
    await addDailyLog({
      petId: pet.id,
      type,
      label,
      value: grams,
      recordedAt: buildIsoForLocalDate(todayKey),
    });
    setQuickFeedback(
      grams ? `${label} (${grams} g) registrado!` : `${label} registrado!`
    );
    setTimeout(() => setQuickFeedback(null), 2400);
  };

  const foodOverGoal = todaySummary.overGoalGrams > 0;
  const maxBarGrams = Math.max(
    pet.dailyFoodGoalGrams * 1.15,
    ...last7Days.map((b) => b.mealGrams),
    10
  );

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-terracotta)' }}
          >
            Peso & Alimentação · {sizePreset.label}
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
            Controle de peso de {pet.name}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTargetMin(String(pet.idealWeightMinKg));
              setTargetMax(String(pet.idealWeightMaxKg));
              setTargetFood(String(pet.dailyFoodGoalGrams));
              setEditingTargets((v) => !v);
            }}
            className="btn-secondary rounded-xl px-3.5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Metas</span>
          </button>
          <button
            type="button"
            onClick={openNewWeightModal}
            className="btn-primary rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova pesagem</span>
          </button>
        </div>
      </div>

      {/* Inline Editable Vet Targets Panel */}
      {editingTargets && (
        <form
          onSubmit={handleSaveTargets}
          className="card-dachsh p-5 space-y-4 animate-enter"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-semibold">
                Ajustar faixa ideal & meta de ração
              </h2>
              <p
                className="text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                Padrão {sizePreset.label}: {sizePreset.idealMinKg.toFixed(1)}–
                {sizePreset.idealMaxKg.toFixed(1)} kg ·{' '}
                {sizePreset.defaultFoodGrams} g/dia
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetTargetsToPreset}
              className="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              Restaurar porte
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">
                Peso ideal mín. (kg)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={targetMin}
                onChange={(e) => setTargetMin(e.target.value)}
                className="input-dachsh tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Peso ideal máx. (kg)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={targetMax}
                onChange={(e) => setTargetMax(e.target.value)}
                className="input-dachsh tabular-nums"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                Meta de ração (g/dia)
              </label>
              <input
                type="number"
                min={20}
                max={600}
                value={targetFood}
                onChange={(e) => setTargetFood(e.target.value)}
                className="input-dachsh tabular-nums"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingTargets(false)}
              className="btn-secondary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primary rounded-xl px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Salvar metas
            </button>
          </div>
        </form>
      )}

      {targetsSaved && (
        <div
          className="px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          style={{
            backgroundColor: 'var(--accent-sage-soft)',
            color: 'var(--accent-sage)',
          }}
        >
          <Check className="w-3.5 h-3.5" />
          Metas atualizadas com sucesso!
        </div>
      )}

      {/* Weight Status & Evolution Chart */}
      <section className="card-dachsh p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor:
                  metrics.status.tone === 'sage'
                    ? 'var(--accent-sage-soft)'
                    : 'var(--accent-terracotta-soft)',
                color:
                  metrics.status.tone === 'sage'
                    ? 'var(--accent-sage)'
                    : 'var(--accent-terracotta)',
              }}
            >
              <Scale className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-editorial text-3xl font-semibold tabular-nums">
                  {metrics.latest ? formatKg(metrics.latest.weightKg) : '—'}
                </span>
                <span
                  className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor:
                      metrics.status.tone === 'sage'
                        ? 'var(--accent-sage-soft)'
                        : metrics.status.tone === 'terracotta'
                          ? 'var(--accent-terracotta-soft)'
                          : 'var(--accent-caramel-soft)',
                    color:
                      metrics.status.tone === 'sage'
                        ? 'var(--accent-sage)'
                        : 'var(--accent-terracotta-strong)',
                  }}
                >
                  {metrics.status.label}
                </span>
                {deltaLabel && (
                  <span
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg-surface-muted)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    {metrics.deltaKg !== undefined && metrics.deltaKg < 0 ? (
                      <TrendingDown className="w-3.5 h-3.5" />
                    ) : metrics.deltaKg !== undefined && metrics.deltaKg > 0 ? (
                      <TrendingUp className="w-3.5 h-3.5" />
                    ) : null}
                    {deltaLabel}
                  </span>
                )}
              </div>
              <p
                className="text-xs mt-1"
                style={{ color: 'var(--text-secondary)' }}
              >
                {metrics.status.helper}
              </p>
            </div>
          </div>

          <div
            className="text-xs px-3.5 py-2.5 rounded-xl max-w-xs"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              color: 'var(--text-secondary)',
            }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>
              Dica Dachshund:
            </strong>{' '}
            manter o peso na faixa ideal reduz drasticamente a sobrecarga nos
            discos da coluna (IVDD).
          </div>
        </div>

        <WeightChart
          logsAsc={metrics.sortedAsc}
          idealMinKg={pet.idealWeightMinKg}
          idealMaxKg={pet.idealWeightMaxKg}
        />
      </section>

      {/* Daily Feeding Progress + 7-Day Adherence */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Today's Food Goal Card */}
        <div className="lg:col-span-6 card-dachsh p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-xl font-semibold">
                Ração & Petiscos hoje
              </h2>
              <p
                className="text-xs mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Meta diária: {pet.dailyFoodGoalGrams} g
              </p>
            </div>
            <span
              className="text-xs font-bold px-2.5 py-1 rounded-full tabular-nums"
              style={{
                backgroundColor: foodOverGoal
                  ? 'var(--accent-terracotta-soft)'
                  : 'var(--accent-sage-soft)',
                color: foodOverGoal
                  ? 'var(--accent-terracotta-strong)'
                  : 'var(--accent-sage)',
              }}
            >
              {todaySummary.foodProgressPct}%
            </span>
          </div>

          <div>
            <div className="flex items-baseline justify-between mb-1.5">
              <span className="font-editorial text-2xl font-semibold tabular-nums">
                {todaySummary.mealGrams} g
              </span>
              <span
                className="text-xs tabular-nums"
                style={{ color: 'var(--text-secondary)' }}
              >
                {foodOverGoal
                  ? `+${todaySummary.overGoalGrams} g além da meta`
                  : `Faltam ${todaySummary.remainingFoodGrams} g`}
              </span>
            </div>

            <div
              className="w-full h-3 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg-surface-muted)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${Math.min(100, todaySummary.foodProgressPct)}%`,
                  backgroundColor: foodOverGoal
                    ? 'var(--accent-terracotta-strong)'
                    : todaySummary.foodProgressPct >= 90
                      ? 'var(--accent-sage)'
                      : 'var(--accent-terracotta)',
                }}
              />
            </div>

            <div
              className="flex items-center justify-between text-xs mt-2"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>{todaySummary.mealCount} refeição(ões) registrada(s)</span>
              <span>
                {todaySummary.treatCount} petisco(s)
                {todaySummary.treatGrams > 0 &&
                  ` (${todaySummary.treatGrams} g)`}
              </span>
            </div>
          </div>

          {quickFeedback && (
            <div
              className="text-xs font-semibold px-3 py-2 rounded-xl"
              style={{
                backgroundColor: 'var(--accent-sage-soft)',
                color: 'var(--accent-sage)',
              }}
            >
              {quickFeedback}
            </div>
          )}

          {/* Quick Feed Controls */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                handleQuickFeed('meal', 'Café da manhã', suggestedHalfMeal)
              }
              className="btn-secondary rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
            >
              <Utensils
                className="w-3.5 h-3.5"
                style={{ color: 'var(--accent-terracotta)' }}
              />
              <span>Manhã (+{suggestedHalfMeal}g)</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleQuickFeed('meal', 'Jantar', suggestedHalfMeal)
              }
              className="btn-secondary rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
            >
              <Utensils
                className="w-3.5 h-3.5"
                style={{ color: 'var(--accent-terracotta)' }}
              />
              <span>Jantar (+{suggestedHalfMeal}g)</span>
            </button>
            <button
              type="button"
              onClick={() => setFoodModal({ open: true, type: 'meal' })}
              className="btn-secondary rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Porção custom</span>
            </button>
            <button
              type="button"
              onClick={() => setFoodModal({ open: true, type: 'treat' })}
              className="btn-secondary rounded-xl px-3 py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Bone
                className="w-3.5 h-3.5"
                style={{ color: 'var(--accent-caramel)' }}
              />
              <span>+ Petisco</span>
            </button>
          </div>
        </div>

        {/* Last 7 Days Bar Chart */}
        <div className="lg:col-span-6 card-dachsh p-5 flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-xl font-semibold">
                Últimos 7 dias
              </h2>
              <p
                className="text-xs mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Ração diária comparada à meta de {pet.dailyFoodGoalGrams} g
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: 'var(--accent-sage)' }}
                />
                Na meta
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className="w-2.5 h-2.5 rounded-sm inline-block"
                  style={{ backgroundColor: 'var(--accent-terracotta)' }}
                />
                Acima
              </span>
            </div>
          </div>

          <div className="pt-2">
            {/* Top numeric labels row (kept completely above the bar track) */}
            <div className="grid grid-cols-7 gap-2 mb-1.5">
              {last7Days.map((day) => (
                <div
                  key={`${day.dateKey}-val`}
                  className="text-center text-[10px] font-semibold tabular-nums"
                  style={{
                    color:
                      day.mealGrams > pet.dailyFoodGoalGrams
                        ? 'var(--accent-terracotta-strong)'
                        : 'var(--text-tertiary)',
                  }}
                >
                  {day.mealGrams > 0 ? `${day.mealGrams}g` : '—'}
                </div>
              ))}
            </div>

            {/* Dedicated bar plot track with goal reference line */}
            <div className="relative h-[112px]">
              <div
                className="absolute inset-x-0 border-t border-dashed pointer-events-none z-10"
                style={{
                  borderColor: 'var(--accent-sage)',
                  bottom: `${Math.round((pet.dailyFoodGoalGrams / maxBarGrams) * 112)}px`,
                }}
              />

              <div className="grid grid-cols-7 gap-2 items-end h-full">
                {last7Days.map((day) => {
                  const barPx = Math.max(
                    day.mealGrams > 0 ? 8 : 3,
                    Math.round((day.mealGrams / maxBarGrams) * 112)
                  );
                  const isOver = day.mealGrams > pet.dailyFoodGoalGrams;
                  const onTarget =
                    day.mealGrams >= pet.dailyFoodGoalGrams * 0.85 && !isOver;

                  return (
                    <div
                      key={day.dateKey}
                      className="flex items-end justify-center h-full"
                      title={`${day.weekdayShort}: ${day.mealGrams} g · ${day.treatCount} petisco(s)`}
                    >
                      <div
                        className="w-full max-w-[30px] rounded-t-lg transition-all"
                        style={{
                          height: `${barPx}px`,
                          backgroundColor:
                            day.mealGrams === 0
                              ? 'var(--bg-surface-muted)'
                              : isOver
                                ? 'var(--accent-terracotta)'
                                : onTarget
                                  ? 'var(--accent-sage)'
                                  : 'var(--accent-caramel)',
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bottom weekday labels + treat indicator dots */}
            <div className="grid grid-cols-7 gap-2 mt-2">
              {last7Days.map((day) => (
                <div
                  key={`${day.dateKey}-day`}
                  className="flex flex-col items-center"
                >
                  <span
                    className="text-[11px] font-semibold"
                    style={{
                      color: day.isToday
                        ? 'var(--accent-terracotta)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    {day.weekdayShort}
                  </span>
                  {day.treatCount > 0 ? (
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-0.5"
                      style={{ backgroundColor: 'var(--accent-caramel)' }}
                      title={`${day.treatCount} petisco(s)`}
                    />
                  ) : (
                    <span className="w-1.5 h-1.5 mt-0.5" />
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Weigh-In History List */}
      <section className="card-dachsh p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-xl font-semibold">
              Histórico de pesagens
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              {metrics.sortedDesc.length}{' '}
              {metrics.sortedDesc.length === 1
                ? 'registro salvo offline'
                : 'registros salvos offline'}
            </p>
          </div>
        </div>

        {metrics.sortedDesc.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Toque em <strong>Nova pesagem</strong> acima para começar o
            histórico de {pet.name}.
          </p>
        ) : (
          <ul className="space-y-2">
            {metrics.sortedDesc.map((entry, idx) => {
              const prevEntry = metrics.sortedDesc[idx + 1];
              const delta = prevEntry
                ? Math.round((entry.weightKg - prevEntry.weightKg) * 100) / 100
                : undefined;
              const entryDeltaText = formatWeightDelta(delta);
              const inIdeal =
                entry.weightKg >= pet.idealWeightMinKg &&
                entry.weightKg <= pet.idealWeightMaxKg;

              return (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-editorial text-lg font-semibold tabular-nums">
                        {formatKg(entry.weightKg)}
                      </span>
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                        style={{
                          backgroundColor: inIdeal
                            ? 'var(--accent-sage-soft)'
                            : 'var(--accent-terracotta-soft)',
                          color: inIdeal
                            ? 'var(--accent-sage)'
                            : 'var(--accent-terracotta-strong)',
                        }}
                      >
                        {inIdeal ? 'Ideal' : 'Fora da faixa'}
                      </span>
                      {entryDeltaText && (
                        <span
                          className="text-xs tabular-nums"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {entryDeltaText}
                        </span>
                      )}
                    </div>
                    <div
                      className="text-xs mt-0.5 tabular-nums"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      {formatFullDateBr(entry.recordedAt)} às{' '}
                      {formatTimeBr(entry.recordedAt)}
                    </div>
                    {entry.notes && (
                      <p
                        className="text-xs mt-1"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {entry.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditWeightModal(entry)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label="Editar pesagem"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteWeightLog(entry.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label="Excluir pesagem"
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

      {/* Weight Add/Edit Modal */}
      {weightModal.open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={weightModal.editing ? 'Editar pesagem' : 'Nova pesagem'}
          >
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setWeightModal({ open: false })}
            />
            <div
              className="relative w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 sm:p-6 pb-safe border animate-enter max-h-[92dvh] overflow-y-auto"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-editorial text-xl font-semibold">
                  {weightModal.editing ? 'Editar pesagem' : 'Registrar pesagem'}
                </h2>
                <button
                  type="button"
                  onClick={() => setWeightModal({ open: false })}
                  className="w-9 h-9 rounded-full btn-secondary flex items-center justify-center cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveWeight} className="space-y-4">
                <div>
                  <label
                    htmlFor="weight-kg"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Peso (kg) *
                  </label>
                  <input
                    id="weight-kg"
                    type="text"
                    inputMode="decimal"
                    value={weightValue}
                    onChange={(e) => setWeightValue(e.target.value)}
                    placeholder="Ex.: 4,45"
                    className="input-dachsh tabular-nums text-lg font-semibold"
                    autoFocus
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="weight-dt"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Data e hora
                  </label>
                  <input
                    id="weight-dt"
                    type="datetime-local"
                    value={weightDateTime}
                    onChange={(e) => setWeightDateTime(e.target.value)}
                    className="input-dachsh tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="weight-notes"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Observação (opcional)
                  </label>
                  <textarea
                    id="weight-notes"
                    rows={2}
                    value={weightNotes}
                    onChange={(e) => setWeightNotes(e.target.value)}
                    placeholder="Ex.: balança do vet, em jejum, cintura bem definida..."
                    className="input-dachsh resize-none"
                  />
                </div>

                {weightError && (
                  <div
                    className="text-xs font-semibold px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'var(--accent-terracotta-soft)',
                      color: 'var(--accent-terracotta-strong)',
                    }}
                  >
                    {weightError}
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setWeightModal({ open: false })}
                    className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    {weightModal.editing ? 'Salvar alterações' : 'Registrar peso'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Custom Meal / Treat Modal */}
      {foodModal.open && (
        <DailyLogModal
          petId={pet.id}
          dateKey={todayKey}
          defaultMealGrams={suggestedHalfMeal}
          initialType={foodModal.type}
          onSave={async (payload) => {
            await addDailyLog({
              petId: pet.id,
              type: payload.type,
              recordedAt: payload.recordedAt,
              value: payload.value,
              label: payload.label,
              notes: payload.notes,
            });
          }}
          onClose={() => setFoodModal({ open: false, type: 'meal' })}
        />
      )}
    </div>
  );
}
