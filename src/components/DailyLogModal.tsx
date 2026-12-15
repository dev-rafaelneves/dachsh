import { useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { DailyLog, DailyLogType } from '../types/dachsh';
import { useEscapeKey } from '../hooks/useEscapeKey';
import {
  buildIsoForLocalDate,
  toLocalDatetimeInputValue,
} from '../utils/dateHelpers';

export const MOOD_OPTIONS = [
  'Animado',
  'Calmo',
  'Preguiçoso',
  'Agitado',
  'Quieto',
] as const;

export const POOP_QUALITY_OPTIONS = [
  'Normal (firme)',
  'Mais mole',
  'Ressecado',
  'Com muco/alerta',
] as const;

export const DAILY_LOG_TYPE_META: Record<
  DailyLogType,
  {
    label: string;
    valueLabel?: string;
    valueUnit?: string;
    defaultLabel: string;
  }
> = {
  meal: {
    label: 'Refeição',
    valueLabel: 'Quantidade (gramas)',
    valueUnit: 'g',
    defaultLabel: 'Refeição',
  },
  walk: {
    label: 'Passeio',
    valueLabel: 'Duração (minutos)',
    valueUnit: 'min',
    defaultLabel: 'Passeio',
  },
  treat: {
    label: 'Petisco',
    valueLabel: 'Peso aproximado (g, opcional)',
    valueUnit: 'g',
    defaultLabel: 'Petisco',
  },
  water: {
    label: 'Água',
    valueLabel: 'Volume (ml, opcional)',
    valueUnit: 'ml',
    defaultLabel: 'Água fresca',
  },
  pee: {
    label: 'Xixi',
    defaultLabel: 'Xixi',
  },
  poop: {
    label: 'Cocô',
    defaultLabel: 'Normal (firme)',
  },
  mood: {
    label: 'Humor',
    defaultLabel: 'Animado',
  },
};

interface DailyLogModalProps {
  petId: string;
  dateKey: string;
  defaultMealGrams: number;
  initialLog?: DailyLog;
  initialType?: DailyLogType;
  onSave: (payload: {
    id?: string;
    type: DailyLogType;
    recordedAt: string;
    value?: number;
    label?: string;
    notes?: string;
  }) => Promise<void>;
  onClose: () => void;
}

export function DailyLogModal({
  dateKey,
  defaultMealGrams,
  initialLog,
  initialType = 'meal',
  onSave,
  onClose,
}: DailyLogModalProps) {
  const isEditing = Boolean(initialLog);
  const [type, setType] = useState<DailyLogType>(
    initialLog?.type ?? initialType
  );
  const [label, setLabel] = useState(
    initialLog?.label ?? DAILY_LOG_TYPE_META[initialLog?.type ?? initialType].defaultLabel
  );
  const [valueInput, setValueInput] = useState(() => {
    if (initialLog?.value !== undefined) return String(initialLog.value);
    if ((initialLog?.type ?? initialType) === 'meal')
      return String(defaultMealGrams);
    if ((initialLog?.type ?? initialType) === 'walk') return '20';
    return '';
  });
  const [datetime, setDatetime] = useState(() =>
    toLocalDatetimeInputValue(
      initialLog?.recordedAt ?? buildIsoForLocalDate(dateKey)
    )
  );
  const [notes, setNotes] = useState(initialLog?.notes ?? '');
  const [saving, setSaving] = useState(false);

  useEscapeKey(true, onClose);

  const meta = DAILY_LOG_TYPE_META[type];

  const handleTypeChange = (nextType: DailyLogType) => {
    setType(nextType);
    setLabel(DAILY_LOG_TYPE_META[nextType].defaultLabel);
    if (nextType === 'meal') setValueInput(String(defaultMealGrams));
    else if (nextType === 'walk') setValueInput('20');
    else setValueInput('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const parsedValue =
        valueInput.trim() !== '' ? Number(valueInput.replace(',', '.')) : undefined;
      const recordedDate = datetime ? new Date(datetime) : new Date();
      const recordedAt = Number.isNaN(recordedDate.getTime())
        ? new Date().toISOString()
        : recordedDate.toISOString();

      await onSave({
        id: initialLog?.id,
        type,
        recordedAt,
        value:
          parsedValue !== undefined &&
          Number.isFinite(parsedValue) &&
          parsedValue >= 0
            ? Math.round(parsedValue)
            : undefined,
        label: label.trim() || meta.defaultLabel,
        notes: notes.trim() || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? 'Editar registro' : 'Novo registro na rotina'}
    >
      <div
        className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
        onClick={onClose}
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
            {isEditing ? 'Editar registro' : 'Registrar na rotina'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full btn-secondary flex items-center justify-center cursor-pointer"
            aria-label="Fechar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEditing && (
            <div>
              <label className="block text-xs font-semibold mb-1.5">Tipo</label>
              <div className="grid grid-cols-4 gap-1.5">
                {(Object.keys(DAILY_LOG_TYPE_META) as DailyLogType[]).map(
                  (t) => {
                    const selected = t === type;
                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={() => handleTypeChange(t)}
                        className="py-2 px-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer"
                        style={{
                          backgroundColor: selected
                            ? 'var(--accent-terracotta-soft)'
                            : 'var(--bg-surface-muted)',
                          borderColor: selected
                            ? 'var(--accent-terracotta)'
                            : 'var(--border-subtle)',
                          color: selected
                            ? 'var(--accent-terracotta-strong)'
                            : 'var(--text-primary)',
                        }}
                      >
                        {DAILY_LOG_TYPE_META[t].label}
                      </button>
                    );
                  }
                )}
              </div>
            </div>
          )}

          {/* Type-specific quick presets */}
          {type === 'mood' ? (
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Como está o humor?
              </label>
              <div className="flex flex-wrap gap-2">
                {MOOD_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setLabel(m)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{
                      backgroundColor:
                        label === m
                          ? 'var(--accent-sage-soft)'
                          : 'var(--bg-surface-muted)',
                      borderColor:
                        label === m
                          ? 'var(--accent-sage)'
                          : 'var(--border-subtle)',
                      color:
                        label === m
                          ? 'var(--accent-sage)'
                          : 'var(--text-primary)',
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          ) : type === 'poop' ? (
            <div>
              <label className="block text-xs font-semibold mb-1.5">
                Aspecto / consistência
              </label>
              <div className="flex flex-wrap gap-2">
                {POOP_QUALITY_OPTIONS.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setLabel(opt)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
                    style={{
                      backgroundColor:
                        label === opt
                          ? 'var(--accent-caramel-soft)'
                          : 'var(--bg-surface-muted)',
                      borderColor:
                        label === opt
                          ? 'var(--accent-caramel)'
                          : 'var(--border-subtle)',
                    }}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label
                htmlFor="log-label"
                className="block text-xs font-semibold mb-1.5"
              >
                Descrição curta
              </label>
              <input
                id="log-label"
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={meta.defaultLabel}
                className="input-dachsh"
              />
            </div>
          )}

          {meta.valueLabel && (
            <div>
              <label
                htmlFor="log-value"
                className="block text-xs font-semibold mb-1.5"
              >
                {meta.valueLabel}
              </label>
              <input
                id="log-value"
                type="number"
                min={0}
                max={2000}
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                className="input-dachsh tabular-nums"
              />
              {type === 'walk' && (
                <div className="flex gap-1.5 mt-2">
                  {[10, 15, 20, 30, 45].map((min) => (
                    <button
                      key={min}
                      type="button"
                      onClick={() => setValueInput(String(min))}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold btn-secondary cursor-pointer tabular-nums"
                    >
                      {min} min
                    </button>
                  ))}
                </div>
              )}
              {type === 'meal' && (
                <div className="flex gap-1.5 mt-2">
                  {[
                    Math.round(defaultMealGrams * 0.5),
                    defaultMealGrams,
                    Math.round(defaultMealGrams * 1.5),
                  ].map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setValueInput(String(g))}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold btn-secondary cursor-pointer tabular-nums"
                    >
                      {g} g
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="log-datetime"
              className="block text-xs font-semibold mb-1.5"
            >
              Data e horário
            </label>
            <input
              id="log-datetime"
              type="datetime-local"
              value={datetime}
              onChange={(e) => setDatetime(e.target.value)}
              className="input-dachsh tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="log-notes"
              className="block text-xs font-semibold mb-1.5"
            >
              Observações (opcional)
            </label>
            <textarea
              id="log-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: comeu tudo rápido, caminhou no plano, usou rampa..."
              className="input-dachsh resize-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
            >
              {saving ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Registrar'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
