import { useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Circle,
  Hospital,
  Pencil,
  Phone,
  Printer,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  addSpineLog,
  deleteSpineLog,
  getSpineChecklistId,
  toggleSpineChecklistItem,
  updateSpineLog,
} from '../db/healthRepo';
import type { NavTab, PetProfile, SpineLog, SpineStatus } from '../types/dachsh';
import {
  formatFullDateBr,
  formatTimeBr,
  toLocalDateKey,
  toLocalDatetimeInputValue,
} from '../utils/dateHelpers';
import {
  SPINE_EMERGENCY_RED_FLAGS,
  SPINE_PREVENTIVE_CHECKLIST,
  SPINE_STATUS_META,
  SPINE_SYMPTOM_OPTIONS,
} from '../utils/healthHelpers';
import { DachshundMark } from '../components/DachshundIllustrations';

interface SpineCarePageProps {
  pet: PetProfile;
  onNavigate: (tab: NavTab) => void;
  onOpenVetSummary?: () => void;
}

function getStatusColors(status: SpineStatus) {
  switch (status) {
    case 'normal':
      return {
        bg: 'var(--accent-sage-soft)',
        fg: 'var(--accent-sage)',
        border: 'var(--accent-sage)',
      };
    case 'rigido':
      return {
        bg: 'var(--accent-caramel-soft)',
        fg: 'var(--accent-terracotta-strong)',
        border: 'var(--accent-caramel)',
      };
    case 'desconforto':
      return {
        bg: 'var(--accent-terracotta-soft)',
        fg: 'var(--accent-terracotta-strong)',
        border: 'var(--accent-terracotta)',
      };
    case 'alerta':
      return {
        bg: 'var(--accent-terracotta)',
        fg: '#FAF6F0',
        border: 'var(--accent-terracotta-strong)',
      };
  }
}

export function SpineCarePage({
  pet,
  onNavigate,
  onOpenVetSummary,
}: SpineCarePageProps) {
  const todayKey = toLocalDateKey();
  const checklistDocId = getSpineChecklistId(pet.id, todayKey);

  const spineLogs = useLiveQuery(
    () => db.spineLogs.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const todayChecklist = useLiveQuery(
    () => db.spineChecklist.get(checklistDocId),
    [checklistDocId]
  );

  // Quick check-in composer state
  const [selectedStatus, setSelectedStatus] = useState<SpineStatus>('normal');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [checkInNotes, setCheckInNotes] = useState('');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  // Edit modal state
  const [editingLog, setEditingLog] = useState<SpineLog | null>(null);
  const [editStatus, setEditStatus] = useState<SpineStatus>('normal');
  const [editSymptoms, setEditSymptoms] = useState<string[]>([]);
  const [editDateTime, setEditDateTime] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const sortedLogsDesc = useMemo(() => {
    if (!spineLogs) return [];
    return [...spineLogs].sort((a, b) =>
      b.recordedAt.localeCompare(a.recordedAt)
    );
  }, [spineLogs]);

  const latestLog = sortedLogsDesc[0];
  const completedChecklist = todayChecklist?.completedItems ?? [];
  const checklistPct = Math.round(
    (completedChecklist.length / SPINE_PREVENTIVE_CHECKLIST.length) * 100
  );

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom)
        ? prev.filter((s) => s !== symptom)
        : [...prev, symptom]
    );
  };

  const toggleEditSymptom = (symptom: string) => {
    setEditSymptoms((prev) =>
      prev.includes(symptom)
        ? prev.filter((s) => s !== symptom)
        : [...prev, symptom]
    );
  };

  const handleSaveCheckIn = async (e: FormEvent) => {
    e.preventDefault();
    await addSpineLog({
      petId: pet.id,
      status: selectedStatus,
      symptoms: selectedStatus === 'normal' ? [] : selectedSymptoms,
      recordedAt: new Date().toISOString(),
      notes: checkInNotes.trim() || undefined,
    });
    setSelectedSymptoms([]);
    setCheckInNotes('');
    setSavedFeedback(
      `Check-in "${SPINE_STATUS_META[selectedStatus].label}" registrado!`
    );
    setTimeout(() => setSavedFeedback(null), 2800);
  };

  const openEditModal = (entry: SpineLog) => {
    setEditingLog(entry);
    setEditStatus(entry.status);
    setEditSymptoms(entry.symptoms);
    setEditDateTime(toLocalDatetimeInputValue(entry.recordedAt));
    setEditNotes(entry.notes ?? '');
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingLog) return;
    const d = editDateTime ? new Date(editDateTime) : new Date();
    const recordedAt = Number.isNaN(d.getTime())
      ? editingLog.recordedAt
      : d.toISOString();

    await updateSpineLog(editingLog.id, {
      status: editStatus,
      symptoms: editStatus === 'normal' ? [] : editSymptoms,
      recordedAt,
      notes: editNotes.trim() || undefined,
    });
    setEditingLog(null);
  };

  const latestColors = latestLog ? getStatusColors(latestLog.status) : null;
  const hasUrgentSelection =
    selectedStatus === 'alerta' ||
    selectedSymptoms.includes('Arrastar pata / fraqueza') ||
    selectedSymptoms.includes('Recusa a andar');

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-terracotta)' }}
          >
            Saúde da Coluna · IVDD
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
            Proteção da coluna de {pet.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {latestLog && latestColors && (
            <div
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-semibold"
              style={{
                backgroundColor: latestColors.bg,
                color: latestColors.fg,
              }}
            >
              <Activity className="w-4 h-4" />
              <span>
                Último status: {SPINE_STATUS_META[latestLog.status].label} ·{' '}
                {formatFullDateBr(latestLog.recordedAt)}
              </span>
            </div>
          )}
          {onOpenVetSummary && (
            <button
              type="button"
              onClick={onOpenVetSummary}
              className="btn-secondary rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Resumo pro Vet</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Mobility Check-in Card */}
      <form
        onSubmit={handleSaveCheckIn}
        className="card-dachsh p-5 sm:p-6 space-y-5"
      >
        <div>
          <h2 className="font-editorial text-xl font-semibold">
            Check-in rápido de mobilidade
          </h2>
          <p
            className="text-xs mt-0.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            Como {pet.name} está se movimentando hoje? Registre sinais cedo para
            agir rápido se precisar.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          {(Object.keys(SPINE_STATUS_META) as SpineStatus[]).map((statusKey) => {
            const meta = SPINE_STATUS_META[statusKey];
            const selected = selectedStatus === statusKey;
            const colors = getStatusColors(statusKey);

            return (
              <button
                key={statusKey}
                type="button"
                onClick={() => {
                  setSelectedStatus(statusKey);
                  if (statusKey === 'normal') setSelectedSymptoms([]);
                }}
                className="text-left p-3.5 rounded-2xl border transition-all cursor-pointer"
                style={{
                  backgroundColor: selected
                    ? colors.bg
                    : 'var(--bg-surface-muted)',
                  borderColor: selected ? colors.border : 'var(--border-subtle)',
                  color: selected ? colors.fg : 'var(--text-primary)',
                }}
              >
                <div className="font-semibold text-sm flex items-center justify-between gap-1">
                  <span>{meta.label}</span>
                  {selected && <Check className="w-4 h-4 shrink-0" />}
                </div>
                <p
                  className="text-[11px] mt-1 leading-snug"
                  style={{
                    color: selected
                      ? statusKey === 'alerta'
                        ? 'rgba(250, 246, 240, 0.9)'
                        : colors.fg
                      : 'var(--text-secondary)',
                  }}
                >
                  {meta.shortDesc}
                </p>
              </button>
            );
          })}
        </div>

        {/* Symptom selector shown when status !== normal */}
        {selectedStatus !== 'normal' && (
          <div className="space-y-2.5 animate-enter">
            <label className="block text-xs font-semibold">
              Sinais observados (selecione os que apareceram)
            </label>
            <div className="flex flex-wrap gap-2">
              {SPINE_SYMPTOM_OPTIONS.map((symptom) => {
                const active = selectedSymptoms.includes(symptom);
                return (
                  <button
                    key={symptom}
                    type="button"
                    onClick={() => toggleSymptom(symptom)}
                    className="px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-terracotta)'
                        : 'var(--bg-surface-muted)',
                      borderColor: active
                        ? 'var(--accent-terracotta)'
                        : 'var(--border-subtle)',
                      color: active ? '#FAF6F0' : 'var(--text-primary)',
                    }}
                  >
                    {symptom}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {hasUrgentSelection && (
          <div
            className="p-4 rounded-2xl border flex items-start gap-3 animate-enter"
            style={{
              backgroundColor: 'var(--accent-terracotta-soft)',
              borderColor: 'var(--accent-terracotta)',
            }}
          >
            <AlertTriangle
              className="w-5 h-5 shrink-0 mt-0.5"
              style={{ color: 'var(--accent-terracotta-strong)' }}
            />
            <div className="text-xs leading-relaxed space-y-1">
              <div
                className="font-bold text-sm"
                style={{ color: 'var(--accent-terracotta-strong)' }}
              >
                Atenção imediata recomendada
              </div>
              <p style={{ color: 'var(--text-primary)' }}>
                Mantenha {pet.name} em <strong>repouso absoluto</strong> (sem
                andar, subir ou pular) e entre em contato com o veterinário o
                quanto antes. Na IVDD, atendimento rápido faz muita diferença.
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
          <div className="flex-1">
            <label
              htmlFor="spine-notes"
              className="block text-xs font-semibold mb-1.5"
            >
              Observação do check-in (opcional)
            </label>
            <input
              id="spine-notes"
              type="text"
              value={checkInNotes}
              onChange={(e) => setCheckInNotes(e.target.value)}
              placeholder="Ex.: usou a rampa sozinho, caminhou solto, hesitou na escada..."
              className="input-dachsh"
            />
          </div>
          <button
            type="submit"
            className="btn-primary rounded-2xl px-5 py-3 text-sm font-semibold cursor-pointer shrink-0"
          >
            Registrar check-in
          </button>
        </div>

        {savedFeedback && (
          <div
            className="text-xs font-semibold px-3.5 py-2.5 rounded-xl inline-flex items-center gap-1.5"
            style={{
              backgroundColor: 'var(--accent-sage-soft)',
              color: 'var(--accent-sage)',
            }}
            role="status"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{savedFeedback}</span>
          </div>
        )}
      </form>

      {/* Two-Column: Daily Preventive Checklist + Emergency Guide & Vet Contacts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Daily Preventive Checklist */}
        <div className="lg:col-span-7 card-dachsh p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-xl font-semibold">
                Checklist preventivo de hoje
              </h2>
              <p
                className="text-xs mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Hábitos diários que protegem a coluna longa do Dachshund
              </p>
            </div>
            <span
              className="text-xs font-bold px-2.5 py-1 rounded-full tabular-nums shrink-0"
              style={{
                backgroundColor:
                  checklistPct === 100
                    ? 'var(--accent-sage-soft)'
                    : 'var(--bg-surface-muted)',
                color:
                  checklistPct === 100
                    ? 'var(--accent-sage)'
                    : 'var(--text-primary)',
              }}
            >
              {completedChecklist.length}/{SPINE_PREVENTIVE_CHECKLIST.length}
            </span>
          </div>

          <div
            className="w-full h-2 rounded-full overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface-muted)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${checklistPct}%`,
                backgroundColor: 'var(--accent-sage)',
              }}
            />
          </div>

          <ul className="space-y-2">
            {SPINE_PREVENTIVE_CHECKLIST.map((item) => {
              const checked = completedChecklist.includes(item.id);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() =>
                      toggleSpineChecklistItem(pet.id, todayKey, item.id)
                    }
                    className="w-full text-left p-3 rounded-2xl border flex items-start gap-3 transition-colors cursor-pointer"
                    style={{
                      backgroundColor: checked
                        ? 'var(--accent-sage-soft)'
                        : 'var(--bg-surface-muted)',
                      borderColor: checked
                        ? 'var(--accent-sage)'
                        : 'var(--border-subtle)',
                    }}
                  >
                    {checked ? (
                      <CheckCircle2
                        className="w-5 h-5 shrink-0 mt-0.5"
                        style={{ color: 'var(--accent-sage)' }}
                      />
                    ) : (
                      <Circle
                        className="w-5 h-5 shrink-0 mt-0.5"
                        style={{ color: 'var(--text-tertiary)' }}
                      />
                    )}
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold leading-snug ${
                          checked ? 'line-through opacity-85' : ''
                        }`}
                      >
                        {item.label}
                      </div>
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {item.tip}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Emergency Guide & Vet Contacts */}
        <div className="lg:col-span-5 space-y-4">
          <div className="card-dachsh p-5 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--accent-terracotta-soft)',
                  color: 'var(--accent-terracotta)',
                }}
              >
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-editorial text-lg font-semibold leading-tight">
                  Sinais de emergência (IVDD)
                </h2>
                <p
                  className="text-[11px]"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Procure o veterinário imediatamente se notar:
                </p>
              </div>
            </div>

            <ul className="space-y-2 text-xs">
              {SPINE_EMERGENCY_RED_FLAGS.map((flag) => (
                <li
                  key={flag}
                  className="flex items-start gap-2 px-3 py-2 rounded-xl"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                  }}
                >
                  <AlertTriangle
                    className="w-3.5 h-3.5 shrink-0 mt-0.5"
                    style={{ color: 'var(--accent-terracotta)' }}
                  />
                  <span>{flag}</span>
                </li>
              ))}
            </ul>

            <div
              className="text-xs p-3 rounded-xl leading-relaxed"
              style={{
                backgroundColor: 'var(--accent-sage-soft)',
                color: 'var(--text-primary)',
              }}
            >
              <strong style={{ color: 'var(--accent-sage)' }}>
                Primeiros cuidados até a clínica:
              </strong>{' '}
              restrinja movimentos em caixa de transporte ou espaço pequeno e
              carregue sempre com a coluna reta (uma mão no peito, outra nos
              quadris).
            </div>
          </div>

          {/* Vet & 24h Clinic Shortcut Card */}
          <div className="card-dachsh p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-editorial text-base font-semibold flex items-center gap-2">
                <Hospital
                  className="w-4 h-4"
                  style={{ color: 'var(--accent-terracotta)' }}
                />
                Contatos de emergência
              </h3>
              <button
                type="button"
                onClick={() => onNavigate('config')}
                className="text-xs font-semibold underline cursor-pointer"
                style={{ color: 'var(--accent-terracotta)' }}
              >
                Editar
              </button>
            </div>

            {pet.vetName || pet.vetPhone || pet.emergencyClinic ? (
              <div className="space-y-2 text-xs">
                {pet.vetName && (
                  <div
                    className="p-3 rounded-xl"
                    style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                  >
                    <div
                      className="text-[11px] font-semibold"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      Veterinário de confiança
                    </div>
                    <div className="font-semibold text-sm mt-0.5">
                      {pet.vetName}
                    </div>
                    {pet.vetPhone && (
                      <a
                        href={`tel:${pet.vetPhone.replace(/[^+\d]/g, '')}`}
                        className="inline-flex items-center gap-1.5 mt-1.5 font-semibold"
                        style={{ color: 'var(--accent-terracotta)' }}
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{pet.vetPhone}</span>
                      </a>
                    )}
                  </div>
                )}

                {pet.emergencyClinic && (
                  <div
                    className="p-3 rounded-xl"
                    style={{ backgroundColor: 'var(--bg-surface-muted)' }}
                  >
                    <div
                      className="text-[11px] font-semibold"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      Plantão 24h de referência
                    </div>
                    <div className="font-semibold text-sm mt-0.5">
                      {pet.emergencyClinic}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div
                className="p-3.5 rounded-xl text-xs space-y-2"
                style={{
                  backgroundColor: 'var(--bg-surface-muted)',
                  color: 'var(--text-secondary)',
                }}
              >
                <p>
                  Salve o telefone do veterinário e do hospital 24h nas
                  configurações para ter acesso em 1 toque.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('config')}
                  className="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
                >
                  Cadastrar contatos
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Spine Check-in History */}
      <section className="card-dachsh p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-editorial text-xl font-semibold">
              Histórico da coluna
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              {sortedLogsDesc.length}{' '}
              {sortedLogsDesc.length === 1 ? 'check-in' : 'check-ins'}{' '}
              registrado(s) — pronto para levar ao veterinário
            </p>
          </div>
          <ShieldCheck
            className="w-5 h-5"
            style={{ color: 'var(--accent-sage)' }}
          />
        </div>

        {sortedLogsDesc.length === 0 ? (
          <div
            className="py-8 px-4 rounded-2xl border border-dashed text-center flex flex-col items-center gap-2"
            style={{
              backgroundColor: 'var(--bg-surface-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <DachshundMark
              className="w-16 h-8 opacity-40"
              style={{ color: 'var(--accent-terracotta)' }}
            />
            <div className="text-sm font-semibold">
              Nenhum check-in registrado ainda
            </div>
            <p
              className="text-xs max-w-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              Faça o primeiro check-in acima para criar o histórico de
              mobilidade de {pet.name}.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {sortedLogsDesc.map((entry) => {
              const colors = getStatusColors(entry.status);
              return (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-xs font-bold px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: colors.bg,
                          color: colors.fg,
                        }}
                      >
                        {SPINE_STATUS_META[entry.status].label}
                      </span>
                      <span
                        className="text-xs tabular-nums"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        {formatFullDateBr(entry.recordedAt)} às{' '}
                        {formatTimeBr(entry.recordedAt)}
                      </span>
                    </div>

                    {entry.symptoms.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {entry.symptoms.map((symptom) => (
                          <span
                            key={symptom}
                            className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                            style={{
                              backgroundColor: 'var(--bg-surface)',
                              color: 'var(--accent-terracotta-strong)',
                              border: '1px solid var(--border-subtle)',
                            }}
                          >
                            {symptom}
                          </span>
                        ))}
                      </div>
                    )}

                    {entry.notes && (
                      <p
                        className="text-xs leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {entry.notes}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditModal(entry)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label="Editar check-in da coluna"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteSpineLog(entry.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label="Excluir check-in da coluna"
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

      {/* Edit Spine Check-in Modal (Portal to document.body) */}
      {editingLog &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Editar check-in da coluna"
          >
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setEditingLog(null)}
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
                  Editar check-in
                </h2>
                <button
                  type="button"
                  onClick={() => setEditingLog(null)}
                  className="w-9 h-9 rounded-full btn-secondary flex items-center justify-center cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEdit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Status de mobilidade
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(Object.keys(SPINE_STATUS_META) as SpineStatus[]).map(
                      (s) => {
                        const colors = getStatusColors(s);
                        const active = editStatus === s;
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => {
                              setEditStatus(s);
                              if (s === 'normal') setEditSymptoms([]);
                            }}
                            className="py-2 px-3 rounded-xl border text-xs font-semibold cursor-pointer"
                            style={{
                              backgroundColor: active
                                ? colors.bg
                                : 'var(--bg-surface-muted)',
                              borderColor: active
                                ? colors.border
                                : 'var(--border-subtle)',
                              color: active ? colors.fg : 'var(--text-primary)',
                            }}
                          >
                            {SPINE_STATUS_META[s].label}
                          </button>
                        );
                      }
                    )}
                  </div>
                </div>

                {editStatus !== 'normal' && (
                  <div>
                    <label className="block text-xs font-semibold mb-1.5">
                      Sinais observados
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SPINE_SYMPTOM_OPTIONS.map((symptom) => {
                        const active = editSymptoms.includes(symptom);
                        return (
                          <button
                            key={symptom}
                            type="button"
                            onClick={() => toggleEditSymptom(symptom)}
                            className="px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer"
                            style={{
                              backgroundColor: active
                                ? 'var(--accent-terracotta)'
                                : 'var(--bg-surface-muted)',
                              borderColor: active
                                ? 'var(--accent-terracotta)'
                                : 'var(--border-subtle)',
                              color: active ? '#FAF6F0' : 'var(--text-primary)',
                            }}
                          >
                            {symptom}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Data e hora
                  </label>
                  <input
                    type="datetime-local"
                    value={editDateTime}
                    onChange={(e) => setEditDateTime(e.target.value)}
                    className="input-dachsh tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Observações
                  </label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="input-dachsh resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setEditingLog(null)}
                    className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    Salvar alterações
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
