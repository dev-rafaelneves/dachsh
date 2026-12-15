import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, Copy, Printer, X } from 'lucide-react';
import { db } from '../db/database';
import { useEscapeKey } from '../hooks/useEscapeKey';
import {
  DACHSHUND_COAT_LABELS,
  DACHSHUND_SIZE_PRESETS,
  type PetProfile,
} from '../types/dachsh';
import {
  formatFullDateBr,
  formatTimeBr,
  toLocalDateKey,
} from '../utils/dateHelpers';
import {
  HEALTH_CATEGORY_META,
  SPINE_STATUS_META,
  sortHealthRecordsForWallet,
} from '../utils/healthHelpers';
import {
  buildLast7DaysNutrition,
  computeWeightMetrics,
} from '../utils/nutritionHelpers';
import { formatKg, formatPetAge } from '../utils/petHelpers';
import { buildVetSummaryPlainText } from '../utils/recordsHelpers';
import { DachshundMark } from './DachshundIllustrations';

interface VetSummaryModalProps {
  pet: PetProfile;
  onClose: () => void;
}

export function VetSummaryModal({ pet, onClose }: VetSummaryModalProps) {
  const todayKey = toLocalDateKey();
  const [copied, setCopied] = useState(false);
  useEscapeKey(true, onClose);

  const weightLogs = useLiveQuery(
    () => db.weightLogs.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );
  const healthRecords = useLiveQuery(
    () => db.healthRecords.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );
  const spineLogs = useLiveQuery(
    () => db.spineLogs.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );
  const dailyLogs = useLiveQuery(
    () => db.dailyLogs.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const weightMetrics = useMemo(
    () => computeWeightMetrics(weightLogs ?? [], pet),
    [weightLogs, pet]
  );

  const sortedHealth = useMemo(
    () => sortHealthRecordsForWallet(healthRecords ?? [], todayKey),
    [healthRecords, todayKey]
  );

  const recentSpine = useMemo(
    () =>
      [...(spineLogs ?? [])]
        .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
        .slice(0, 8),
    [spineLogs]
  );

  const routineStats = useMemo(() => {
    const bars = buildLast7DaysNutrition(
      dailyLogs ?? [],
      pet.dailyFoodGoalGrams
    );
    const daysWithFood = bars.filter((b) => b.mealGrams > 0);
    const avgFood =
      daysWithFood.length > 0
        ? Math.round(
            daysWithFood.reduce((acc, b) => acc + b.mealGrams, 0) /
              daysWithFood.length
          )
        : 0;
    const totalWalkMin = bars.reduce((acc, b) => acc + b.walkMinutes, 0);
    const totalTreats = bars.reduce((acc, b) => acc + b.treatCount, 0);
    return { avgFood, totalWalkMin, totalTreats };
  }, [dailyLogs, pet.dailyFoodGoalGrams]);

  const sizePreset = DACHSHUND_SIZE_PRESETS[pet.size];
  const idealRangeText = `${pet.idealWeightMinKg.toFixed(1).replace('.', ',')}–${pet.idealWeightMaxKg.toFixed(1).replace('.', ',')} kg`;

  const handleCopyText = async () => {
    const text = buildVetSummaryPlainText({
      pet,
      weightLogs: weightLogs ?? [],
      healthRecords: healthRecords ?? [],
      spineLogs: spineLogs ?? [],
      dailyLogs: dailyLogs ?? [],
      todayKey,
    });
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  return createPortal(
    <div
      className="vet-print-root fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Resumo pro Vet — ${pet.name}`}
    >
      <div
        className="no-print fixed inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        className="vet-print-dialog relative w-full max-w-4xl max-h-[94dvh] rounded-3xl border overflow-hidden flex flex-col animate-enter"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
        }}
      >
        {/* Top Action Bar (hidden when printing) */}
        <div
          className="no-print px-5 py-3.5 border-b flex flex-wrap items-center justify-between gap-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 className="font-editorial text-lg font-semibold leading-tight">
              Resumo pro Vet
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Pronto para imprimir, salvar em PDF ou colar no WhatsApp da clínica
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyText}
              className="btn-secondary rounded-xl px-3 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check
                    className="w-3.5 h-3.5"
                    style={{ color: 'var(--accent-sage)' }}
                  />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar texto</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="btn-primary rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full btn-secondary flex items-center justify-center cursor-pointer"
              aria-label="Fechar resumo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet Preview (Always clean high-contrast white paper) */}
        <div
          className="flex-1 overflow-y-auto p-4 sm:p-6"
          style={{ backgroundColor: 'var(--bg-surface-muted)' }}
        >
          <article className="vet-print-sheet bg-white text-[#231B15] rounded-2xl border border-[#E6DACB] p-6 sm:p-8 space-y-6 shadow-sm">
            {/* Sheet Header */}
            <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-[#E6DACB]">
              <div className="flex items-center gap-4">
                {pet.photoDataUrl ? (
                  <img
                    src={pet.photoDataUrl}
                    alt={pet.name}
                    className="w-16 h-16 rounded-2xl object-cover border border-[#E6DACB]"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-[#C46233] text-[#FAF6F0] flex items-center justify-center shrink-0">
                    <DachshundMark className="w-11 h-5" />
                  </div>
                )}
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[#C46233]">
                    Dachsh · Resumo Veterinário
                  </div>
                  <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[#231B15] leading-tight">
                    {pet.name}
                  </h1>
                  <div className="text-xs text-[#6E5C4F] mt-0.5">
                    Dachshund {sizePreset.label} ·{' '}
                    {DACHSHUND_COAT_LABELS[pet.coat]} ·{' '}
                    {formatPetAge(pet.birthDate)}
                    {pet.birthDate && ` (nasc. ${formatFullDateBr(pet.birthDate)})`}
                  </div>
                </div>
              </div>

              <div className="text-xs text-[#6E5C4F] sm:text-right space-y-0.5 tabular-nums">
                <div className="font-semibold text-[#231B15]">
                  Emitido em {formatFullDateBr(todayKey)}
                </div>
                {pet.vetName && <div>Vet: {pet.vetName}</div>}
                {pet.vetPhone && <div>Tel: {pet.vetPhone}</div>}
                {pet.emergencyClinic && (
                  <div>Plantão 24h: {pet.emergencyClinic}</div>
                )}
              </div>
            </header>

            {/* Key Clinical Snapshot */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 print-avoid-break">
              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DACB]">
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#6E5C4F]">
                  Peso atual
                </div>
                <div className="font-editorial text-xl font-semibold text-[#231B15] mt-0.5 tabular-nums">
                  {weightMetrics.latest
                    ? formatKg(weightMetrics.latest.weightKg)
                    : '—'}
                </div>
                <div className="text-[11px] text-[#5D7A64] font-semibold">
                  {weightMetrics.status.label} ({idealRangeText})
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DACB]">
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#6E5C4F]">
                  Alimentação
                </div>
                <div className="font-editorial text-xl font-semibold text-[#231B15] mt-0.5 tabular-nums">
                  {pet.dailyFoodGoalGrams} g/dia
                </div>
                <div className="text-[11px] text-[#6E5C4F] tabular-nums">
                  {routineStats.avgFood > 0
                    ? `Média 7d: ${routineStats.avgFood} g/dia`
                    : 'Sem registros 7d'}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DACB]">
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#6E5C4F]">
                  Rotina (7 dias)
                </div>
                <div className="font-editorial text-xl font-semibold text-[#231B15] mt-0.5 tabular-nums">
                  {routineStats.totalWalkMin} min
                </div>
                <div className="text-[11px] text-[#6E5C4F] tabular-nums">
                  Passeios · {routineStats.totalTreats} petisco(s)
                </div>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF6F0] border border-[#E6DACB]">
                <div className="text-[10px] font-bold uppercase tracking-wide text-[#6E5C4F]">
                  Coluna (IVDD)
                </div>
                <div className="font-editorial text-xl font-semibold text-[#231B15] mt-0.5">
                  {recentSpine[0]
                    ? SPINE_STATUS_META[recentSpine[0].status].label
                    : 'Sem registro'}
                </div>
                <div className="text-[11px] text-[#6E5C4F] tabular-nums">
                  {recentSpine[0]
                    ? formatFullDateBr(recentSpine[0].recordedAt)
                    : '—'}
                </div>
              </div>
            </section>

            {/* Recent Weights Table */}
            <section className="space-y-2.5 print-avoid-break">
              <h2 className="font-editorial text-lg font-semibold text-[#231B15] border-b border-[#E6DACB] pb-1">
                Histórico recente de peso
              </h2>
              {weightMetrics.sortedDesc.length === 0 ? (
                <p className="text-xs text-[#6E5C4F]">
                  Nenhuma pesagem registrada.
                </p>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="text-left text-[#6E5C4F] border-b border-[#E6DACB]">
                      <th className="py-1.5 pr-3 font-semibold">Data</th>
                      <th className="py-1.5 pr-3 font-semibold">Peso</th>
                      <th className="py-1.5 pr-3 font-semibold">Status</th>
                      <th className="py-1.5 font-semibold">Observações</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EAE0]">
                    {weightMetrics.sortedDesc.slice(0, 6).map((w) => {
                      const inIdeal =
                        w.weightKg >= pet.idealWeightMinKg &&
                        w.weightKg <= pet.idealWeightMaxKg;
                      return (
                        <tr key={w.id}>
                          <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
                            {formatFullDateBr(w.recordedAt)}
                          </td>
                          <td className="py-1.5 pr-3 font-semibold tabular-nums whitespace-nowrap">
                            {formatKg(w.weightKg)}
                          </td>
                          <td className="py-1.5 pr-3 whitespace-nowrap">
                            <span
                              className={`font-semibold ${
                                inIdeal ? 'text-[#5D7A64]' : 'text-[#C46233]'
                              }`}
                            >
                              {inIdeal ? 'Faixa ideal' : 'Fora da faixa'}
                            </span>
                          </td>
                          <td className="py-1.5 text-[#6E5C4F]">
                            {w.notes || '—'}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </section>

            {/* Spine IVDD Log */}
            <section className="space-y-2.5 print-avoid-break">
              <h2 className="font-editorial text-lg font-semibold text-[#231B15] border-b border-[#E6DACB] pb-1">
                Histórico da Coluna (IVDD)
              </h2>
              {recentSpine.length === 0 ? (
                <p className="text-xs text-[#6E5C4F]">
                  Nenhum check-in de mobilidade registrado.
                </p>
              ) : (
                <ul className="space-y-2 text-xs">
                  {recentSpine.map((entry) => (
                    <li
                      key={entry.id}
                      className="p-2.5 rounded-xl bg-[#FAF6F0] border border-[#E6DACB]"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-[#231B15]">
                          {SPINE_STATUS_META[entry.status].label}
                        </span>
                        <span className="text-[#6E5C4F] tabular-nums">
                          {formatFullDateBr(entry.recordedAt)} às{' '}
                          {formatTimeBr(entry.recordedAt)}
                        </span>
                      </div>
                      {entry.symptoms.length > 0 && (
                        <div className="text-[#A94F25] font-medium mt-0.5">
                          Sinais: {entry.symptoms.join(', ')}
                        </div>
                      )}
                      {entry.notes && (
                        <div className="text-[#6E5C4F] mt-0.5">
                          {entry.notes}
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Health Wallet Table */}
            <section className="space-y-2.5 print-avoid-break">
              <h2 className="font-editorial text-lg font-semibold text-[#231B15] border-b border-[#E6DACB] pb-1">
                Vacinas, Antipulgas, Vermífugo & Medicações
              </h2>
              {sortedHealth.length === 0 ? (
                <p className="text-xs text-[#6E5C4F]">
                  Nenhum registro na carteira de saúde.
                </p>
              ) : (
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="text-left text-[#6E5C4F] border-b border-[#E6DACB]">
                      <th className="py-1.5 pr-3 font-semibold">Tipo</th>
                      <th className="py-1.5 pr-3 font-semibold">Descrição / Marca</th>
                      <th className="py-1.5 pr-3 font-semibold">Aplicado</th>
                      <th className="py-1.5 pr-3 font-semibold">Reforço</th>
                      <th className="py-1.5 font-semibold">Situação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F2EAE0]">
                    {sortedHealth.map(({ record, due }) => (
                      <tr key={record.id}>
                        <td className="py-1.5 pr-3 whitespace-nowrap text-[#6E5C4F]">
                          {HEALTH_CATEGORY_META[record.category].singular}
                        </td>
                        <td className="py-1.5 pr-3">
                          <div className="font-semibold text-[#231B15]">
                            {record.title}
                          </div>
                          {record.dosageOrBrand && (
                            <div className="text-[11px] text-[#6E5C4F]">
                              {record.dosageOrBrand}
                            </div>
                          )}
                        </td>
                        <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
                          {formatFullDateBr(record.date)}
                        </td>
                        <td className="py-1.5 pr-3 tabular-nums whitespace-nowrap">
                          {record.nextDueDate
                            ? formatFullDateBr(record.nextDueDate)
                            : '—'}
                        </td>
                        <td className="py-1.5 whitespace-nowrap font-semibold">
                          <span
                            className={
                              due.isUrgent
                                ? 'text-[#C46233]'
                                : due.kind === 'upcoming'
                                  ? 'text-[#5D7A64]'
                                  : 'text-[#6E5C4F]'
                            }
                          >
                            {due.label}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </article>
        </div>
      </div>
    </div>,
    document.body
  );
}
