import { useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  Bug,
  CalendarPlus,
  CheckCircle2,
  Pencil,
  Pill,
  Plus,
  Printer,
  RefreshCw,
  Shield,
  Stethoscope,
  Syringe,
  Trash2,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  addHealthRecord,
  deleteHealthRecord,
  updateHealthRecord,
} from '../db/healthRepo';
import type {
  HealthCategory,
  HealthRecord,
  PetProfile,
} from '../types/dachsh';
import {
  formatFullDateBr,
  shiftLocalDateKey,
  toLocalDateKey,
} from '../utils/dateHelpers';
import {
  HEALTH_CATEGORY_META,
  getUrgentHealthAlerts,
  sortHealthRecordsForWallet,
  type DueStatusKind,
} from '../utils/healthHelpers';
import { downloadIcsFile } from '../utils/icsHelpers';
import { DachshundMark } from '../components/DachshundIllustrations';

interface HealthWalletPageProps {
  pet: PetProfile;
  onOpenVetSummary?: () => void;
}

type CategoryFilter = 'all' | HealthCategory;

function getCategoryIcon(category: HealthCategory) {
  switch (category) {
    case 'vaccine':
      return Syringe;
    case 'dewormer':
      return Shield;
    case 'flea_tick':
      return Bug;
    case 'medication':
      return Pill;
    case 'vet_visit':
      return Stethoscope;
  }
}

function getDueBadgeStyle(kind: DueStatusKind) {
  switch (kind) {
    case 'overdue':
      return {
        bg: 'var(--accent-terracotta)',
        fg: '#FAF6F0',
      };
    case 'due_today':
      return {
        bg: 'var(--accent-terracotta-soft)',
        fg: 'var(--accent-terracotta-strong)',
      };
    case 'due_soon':
      return {
        bg: 'var(--accent-caramel-soft)',
        fg: 'var(--accent-terracotta-strong)',
      };
    case 'upcoming':
      return {
        bg: 'var(--accent-sage-soft)',
        fg: 'var(--accent-sage)',
      };
    case 'none':
      return {
        bg: 'var(--bg-surface)',
        fg: 'var(--text-secondary)',
      };
  }
}

export function HealthWalletPage({
  pet,
  onOpenVetSummary,
}: HealthWalletPageProps) {
  const todayKey = toLocalDateKey();
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Add/Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<HealthCategory>('vaccine');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(todayKey);
  const [nextDueDate, setNextDueDate] = useState('');
  const [dosageOrBrand, setDosageOrBrand] = useState('');
  const [notes, setNotes] = useState('');

  const records = useLiveQuery(
    () => db.healthRecords.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const sortedItems = useMemo(
    () => sortHealthRecordsForWallet(records ?? [], todayKey),
    [records, todayKey]
  );

  const urgentAlerts = useMemo(
    () => getUrgentHealthAlerts(records ?? [], todayKey, 7),
    [records, todayKey]
  );

  const filteredItems = useMemo(() => {
    if (filter === 'all') return sortedItems;
    return sortedItems.filter((item) => item.record.category === filter);
  }, [sortedItems, filter]);

  const scheduledRecords = useMemo(
    () => (records ?? []).filter((r) => Boolean(r.nextDueDate)),
    [records]
  );

  const countByCategory = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: records?.length ?? 0,
      vaccine: 0,
      dewormer: 0,
      flea_tick: 0,
      medication: 0,
      vet_visit: 0,
    };
    for (const r of records ?? []) {
      counts[r.category] += 1;
    }
    return counts;
  }, [records]);

  const showNotice = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 2600);
  };

  const openNewModal = (defaultCat?: HealthCategory) => {
    setEditingId(null);
    setCategory(defaultCat ?? (filter === 'all' ? 'vaccine' : filter));
    setTitle('');
    setDate(todayKey);
    setNextDueDate('');
    setDosageOrBrand('');
    setNotes('');
    setModalOpen(true);
  };

  const openEditModal = (record: HealthRecord) => {
    setEditingId(record.id);
    setCategory(record.category);
    setTitle(record.title);
    setDate(record.date);
    setNextDueDate(record.nextDueDate ?? '');
    setDosageOrBrand(record.dosageOrBrand ?? '');
    setNotes(record.notes ?? '');
    setModalOpen(true);
  };

  const openRenewModal = (record: HealthRecord) => {
    setEditingId(null);
    setCategory(record.category);
    setTitle(record.title);
    setDate(todayKey);
    const defaultOffset =
      record.category === 'flea_tick'
        ? 30
        : record.category === 'dewormer'
          ? 90
          : record.category === 'vaccine'
            ? 365
            : 30;
    setNextDueDate(shiftLocalDateKey(todayKey, defaultOffset));
    setDosageOrBrand(record.dosageOrBrand ?? '');
    setNotes(record.notes ?? '');
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) return;

    const payload = {
      category,
      title: trimmed,
      date: date || todayKey,
      nextDueDate: nextDueDate || undefined,
      dosageOrBrand: dosageOrBrand.trim() || undefined,
      notes: notes.trim() || undefined,
    };

    if (editingId) {
      await updateHealthRecord(editingId, payload);
      showNotice('Registro atualizado na carteira!');
    } else {
      await addHealthRecord({
        petId: pet.id,
        ...payload,
      });
      showNotice('Novo registro salvo na carteira!');
    }
    setModalOpen(false);
  };

  const handleExportSingleIcs = (record: HealthRecord) => {
    downloadIcsFile([record], pet);
    showNotice(`Arquivo .ics de "${record.title}" baixado!`);
  };

  const handleExportAllIcs = () => {
    if (scheduledRecords.length === 0) return;
    downloadIcsFile(scheduledRecords, pet);
    showNotice(
      `${scheduledRecords.length} lembrete(s) exportado(s) para sua agenda (.ics)!`
    );
  };

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-terracotta)' }}
          >
            Carteira de Saúde & Lembretes
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
            Carteira de {pet.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenVetSummary && (
            <button
              type="button"
              onClick={onOpenVetSummary}
              className="btn-secondary rounded-xl px-3.5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Resumo pro Vet</span>
            </button>
          )}
          {scheduledRecords.length > 0 && (
            <button
              type="button"
              onClick={handleExportAllIcs}
              className="btn-secondary rounded-xl px-3.5 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              title="Exportar todos os vencimentos futuros para Google ou Apple Agenda"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>Exportar agenda (.ics)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => openNewModal()}
            className="btn-primary rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Novo registro</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className="px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          style={{
            backgroundColor: 'var(--accent-sage-soft)',
            color: 'var(--accent-sage)',
          }}
          role="status"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Urgent Alerts Highlight Banner */}
      {urgentAlerts.length > 0 && (
        <section
          className="card-dachsh p-5 border-l-4 space-y-3"
          style={{
            borderLeftColor: 'var(--accent-terracotta)',
            backgroundColor: 'var(--bg-surface-elevated)',
          }}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle
              className="w-5 h-5 shrink-0"
              style={{ color: 'var(--accent-terracotta)' }}
            />
            <div>
              <h2 className="font-editorial text-lg font-semibold leading-tight">
                {urgentAlerts.length}{' '}
                {urgentAlerts.length === 1
                  ? 'lembrete precisa de atenção'
                  : 'lembretes precisam de atenção'}
              </h2>
              <p
                className="text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                Itens atrasados ou vencendo nos próximos 7 dias
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {urgentAlerts.map(({ record, due }) => {
              const badge = getDueBadgeStyle(due.kind);
              return (
                <div
                  key={record.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm">
                        {record.title}
                      </span>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                        style={{ backgroundColor: badge.bg, color: badge.fg }}
                      >
                        {due.label}
                      </span>
                    </div>
                    {record.nextDueDate && (
                      <div
                        className="text-xs mt-0.5 tabular-nums"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Previsto para {formatFullDateBr(record.nextDueDate)}
                        {record.dosageOrBrand && ` · ${record.dosageOrBrand}`}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleExportSingleIcs(record)}
                      className="btn-secondary rounded-xl px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Agenda</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openRenewModal(record)}
                      className="btn-primary rounded-xl px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Registrar dose</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'all' as CategoryFilter, label: 'Todos' },
            ...(
              Object.keys(HEALTH_CATEGORY_META) as HealthCategory[]
            ).map((key) => ({
              id: key as CategoryFilter,
              label: HEALTH_CATEGORY_META[key].label,
            })),
          ]
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className="px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: active
                  ? 'var(--accent-terracotta)'
                  : 'var(--bg-surface)',
                borderColor: active
                  ? 'var(--accent-terracotta)'
                  : 'var(--border-subtle)',
                color: active ? '#FAF6F0' : 'var(--text-primary)',
              }}
            >
              <span>{tab.label}</span>
              <span
                className="text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums"
                style={{
                  backgroundColor: active
                    ? 'rgba(255,255,255,0.22)'
                    : 'var(--bg-surface-muted)',
                  color: active ? '#FAF6F0' : 'var(--text-secondary)',
                }}
              >
                {countByCategory[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Records List */}
      <section className="space-y-3">
        {filteredItems.length === 0 ? (
          <div
            className="card-dachsh py-10 px-4 text-center flex flex-col items-center gap-2.5"
          >
            <DachshundMark
              className="w-16 h-8 opacity-40"
              style={{ color: 'var(--accent-terracotta)' }}
            />
            <div className="font-editorial text-lg font-semibold">
              Nenhum registro nesta categoria
            </div>
            <p
              className="text-xs max-w-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              Adicione vacinas, antipulgas, vermífugos, medicações ou consultas
              para acompanhar os vencimentos de {pet.name}.
            </p>
            <button
              type="button"
              onClick={() => openNewModal()}
              className="btn-primary rounded-xl px-4 py-2 text-xs font-semibold mt-1 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Adicionar registro</span>
            </button>
          </div>
        ) : (
          filteredItems.map(({ record, due }) => {
            const Icon = getCategoryIcon(record.category);
            const dueStyle = getDueBadgeStyle(due.kind);
            return (
              <article
                key={record.id}
                className="card-dachsh p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--accent-terracotta-soft)',
                      color: 'var(--accent-terracotta)',
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-[11px] font-semibold uppercase tracking-wide"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        {HEALTH_CATEGORY_META[record.category].singular}
                      </span>
                      <span
                        className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: dueStyle.bg,
                          color: dueStyle.fg,
                        }}
                      >
                        {due.label}
                      </span>
                    </div>

                    <h3 className="font-editorial text-lg font-semibold leading-snug">
                      {record.title}
                    </h3>

                    <div
                      className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      <span>Aplicado em: {formatFullDateBr(record.date)}</span>
                      {record.nextDueDate && (
                        <span>
                          Próximo reforço:{' '}
                          <strong style={{ color: 'var(--text-primary)' }}>
                            {formatFullDateBr(record.nextDueDate)}
                          </strong>
                        </span>
                      )}
                      {record.dosageOrBrand && (
                        <span>Marca/dose: {record.dosageOrBrand}</span>
                      )}
                    </div>

                    {record.notes && (
                      <p
                        className="text-xs leading-relaxed pt-0.5"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {record.notes}
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleExportSingleIcs(record)}
                      className="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      title="Baixar lembrete .ics para Google ou Apple Agenda"
                    >
                      <CalendarPlus className="w-3.5 h-3.5" />
                      <span>Agenda (.ics)</span>
                    </button>
                    {record.nextDueDate && (
                      <button
                        type="button"
                        onClick={() => openRenewModal(record)}
                        className="btn-secondary rounded-xl px-2.5 py-1.5 text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                        title="Registrar nova dose / renovação"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Renovar</span>
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(record)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label={`Editar ${record.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteHealthRecord(record.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label={`Excluir ${record.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Add / Edit Health Record Modal (Portal to document.body) */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={
              editingId ? 'Editar registro de saúde' : 'Novo registro de saúde'
            }
          >
            <div
              className="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
              onClick={() => setModalOpen(false)}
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
                  {editingId ? 'Editar registro' : 'Novo registro de saúde'}
                </h2>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 rounded-full btn-secondary flex items-center justify-center cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSave} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Categoria
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      Object.keys(HEALTH_CATEGORY_META) as HealthCategory[]
                    ).map((cat) => {
                      const active = category === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setCategory(cat)}
                          className="py-2 px-2 rounded-xl border text-xs font-semibold cursor-pointer"
                          style={{
                            backgroundColor: active
                              ? 'var(--accent-terracotta-soft)'
                              : 'var(--bg-surface-muted)',
                            borderColor: active
                              ? 'var(--accent-terracotta)'
                              : 'var(--border-subtle)',
                            color: active
                              ? 'var(--accent-terracotta-strong)'
                              : 'var(--text-primary)',
                          }}
                        >
                          {HEALTH_CATEGORY_META[cat].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="health-title"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Nome / descrição *
                  </label>
                  <input
                    id="health-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      HEALTH_CATEGORY_META[category].defaultTitlePlaceholder
                    }
                    className="input-dachsh"
                    autoFocus
                    required
                  />
                </div>

                <div>
                  <label
                    htmlFor="health-brand"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Marca ou dosagem (opcional)
                  </label>
                  <input
                    id="health-brand"
                    type="text"
                    value={dosageOrBrand}
                    onChange={(e) => setDosageOrBrand(e.target.value)}
                    placeholder="Ex.: Simparic 2,6–5 kg · 1 comprimido"
                    className="input-dachsh"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="health-date"
                      className="block text-xs font-semibold mb-1.5"
                    >
                      Data da aplicação *
                    </label>
                    <input
                      id="health-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="input-dachsh tabular-nums"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="health-next-due"
                      className="block text-xs font-semibold mb-1.5"
                    >
                      Próximo reforço
                    </label>
                    <input
                      id="health-next-due"
                      type="date"
                      value={nextDueDate}
                      onChange={(e) => setNextDueDate(e.target.value)}
                      className="input-dachsh tabular-nums"
                    />
                  </div>
                </div>

                {/* Quick next-due helper chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: 'var(--text-tertiary)' }}
                  >
                    Atalho reforço:
                  </span>
                  {[
                    { label: '+30 dias', days: 30 },
                    { label: '+90 dias', days: 90 },
                    { label: '+1 ano', days: 365 },
                  ].map((opt) => (
                    <button
                      key={opt.days}
                      type="button"
                      onClick={() =>
                        setNextDueDate(
                          shiftLocalDateKey(date || todayKey, opt.days)
                        )
                      }
                      className="px-2.5 py-1 rounded-lg text-[11px] font-semibold btn-secondary cursor-pointer"
                    >
                      {opt.label}
                    </button>
                  ))}
                  {nextDueDate && (
                    <button
                      type="button"
                      onClick={() => setNextDueDate('')}
                      className="px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer"
                      style={{ color: 'var(--text-tertiary)' }}
                    >
                      Limpar
                    </button>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="health-notes"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Observações (opcional)
                  </label>
                  <textarea
                    id="health-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex.: dar após a refeição, lote da vacina, reação..."
                    className="input-dachsh resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="btn-secondary rounded-xl px-4 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="btn-primary rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
                  >
                    {editingId ? 'Salvar alterações' : 'Salvar na carteira'}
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
