import { useMemo, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Pill,
  Plus,
  Receipt,
  Scissors,
  ShoppingBag,
  Stethoscope,
  Trash2,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { db } from '../db/database';
import {
  addExpenseRecord,
  deleteExpenseRecord,
  updateExpenseRecord,
} from '../db/recordsRepo';
import type {
  ExpenseCategory,
  ExpenseRecord,
  PetProfile,
} from '../types/dachsh';
import { formatFullDateBr, toLocalDateKey } from '../utils/dateHelpers';
import {
  EXPENSE_CATEGORY_META,
  filterExpensesByMonth,
  formatCurrencyBrl,
  formatMonthHeading,
  parseCurrencyInput,
  shiftMonthKey,
  summarizeExpenses,
  toMonthKey,
} from '../utils/recordsHelpers';
import { DachshundMark } from '../components/DachshundIllustrations';

interface ExpensesPageProps {
  pet: PetProfile;
}

type ExpenseFilter = 'all' | ExpenseCategory;

function getExpenseIcon(category: ExpenseCategory) {
  switch (category) {
    case 'food':
      return Utensils;
    case 'vet':
      return Stethoscope;
    case 'medication':
      return Pill;
    case 'grooming':
      return Scissors;
    case 'accessories':
      return ShoppingBag;
    case 'other':
      return Receipt;
  }
}

export function ExpensesPage({ pet }: ExpensesPageProps) {
  const currentMonthKey = toMonthKey();
  const todayKey = toLocalDateKey();

  const [selectedPeriod, setSelectedPeriod] = useState<string | 'all'>(
    currentMonthKey
  );
  const [categoryFilter, setCategoryFilter] = useState<ExpenseFilter>('all');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [category, setCategory] = useState<ExpenseCategory>('food');
  const [title, setTitle] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState(todayKey);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const allExpenses = useLiveQuery(
    () => db.expenses.where('petId').equals(pet.id).toArray(),
    [pet.id]
  );

  const periodExpenses = useMemo(
    () => filterExpensesByMonth(allExpenses ?? [], selectedPeriod),
    [allExpenses, selectedPeriod]
  );

  const summary = useMemo(
    () => summarizeExpenses(periodExpenses),
    [periodExpenses]
  );

  const previousMonthTotal = useMemo(() => {
    if (selectedPeriod === 'all') return null;
    const prevKey = shiftMonthKey(selectedPeriod, -1);
    const prevList = filterExpensesByMonth(allExpenses ?? [], prevKey);
    return summarizeExpenses(prevList).total;
  }, [allExpenses, selectedPeriod]);

  const visibleExpenses = useMemo(() => {
    if (categoryFilter === 'all') return periodExpenses;
    return periodExpenses.filter((e) => e.category === categoryFilter);
  }, [periodExpenses, categoryFilter]);

  const openNewModal = () => {
    setEditingId(null);
    setCategory(categoryFilter === 'all' ? 'food' : categoryFilter);
    setTitle('');
    setAmountInput('');
    setDate(todayKey);
    setNotes('');
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (entry: ExpenseRecord) => {
    setEditingId(entry.id);
    setCategory(entry.category);
    setTitle(entry.title);
    setAmountInput(entry.amount.toFixed(2).replace('.', ','));
    setDate(entry.date);
    setNotes(entry.notes ?? '');
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const amount = parseCurrencyInput(amountInput);

    if (!trimmedTitle) {
      setFormError('Informe uma descrição para o gasto.');
      return;
    }
    if (amount === null) {
      setFormError('Informe um valor válido em reais (ex.: 149,90).');
      return;
    }

    const payload = {
      category,
      title: trimmedTitle,
      amount,
      date: date || todayKey,
      notes: notes.trim() || undefined,
    };

    if (editingId) {
      await updateExpenseRecord(editingId, payload);
    } else {
      await addExpenseRecord({
        petId: pet.id,
        ...payload,
      });
    }

    setModalOpen(false);
  };

  const monthDelta =
    previousMonthTotal !== null && previousMonthTotal > 0
      ? Math.round(
          ((summary.total - previousMonthTotal) / previousMonthTotal) * 100
        )
      : null;

  return (
    <div className="space-y-6 animate-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: 'var(--accent-terracotta)' }}
          >
            Controle Financeiro
          </span>
          <h1 className="font-editorial text-2xl sm:text-3xl font-semibold mt-0.5">
            Gastos de {pet.name}
          </h1>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="btn-primary rounded-xl px-4 py-2.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Novo gasto</span>
        </button>
      </div>

      {/* Period Selector & Totals */}
      <section className="card-dachsh-warm p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {selectedPeriod !== 'all' && (
              <button
                type="button"
                onClick={() =>
                  setSelectedPeriod((prev) =>
                    prev === 'all' ? currentMonthKey : shiftMonthKey(prev, -1)
                  )
                }
                className="btn-secondary w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer"
                aria-label="Mês anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            )}
            <span className="font-semibold text-sm px-2">
              {selectedPeriod === 'all'
                ? 'Todo o histórico'
                : formatMonthHeading(selectedPeriod)}
            </span>
            {selectedPeriod !== 'all' && (
              <button
                type="button"
                onClick={() =>
                  setSelectedPeriod((prev) =>
                    prev === 'all' ? currentMonthKey : shiftMonthKey(prev, 1)
                  )
                }
                disabled={selectedPeriod === currentMonthKey}
                className="btn-secondary w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer disabled:opacity-40"
                aria-label="Próximo mês"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              setSelectedPeriod((prev) =>
                prev === 'all' ? currentMonthKey : 'all'
              )
            }
            className="btn-secondary rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
          >
            {selectedPeriod === 'all' ? 'Ver mês atual' : 'Ver todos os meses'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div
            className="p-4 rounded-2xl border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="text-xs font-semibold uppercase tracking-wide flex items-center justify-between"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>Total no período</span>
              <Wallet
                className="w-4 h-4"
                style={{ color: 'var(--accent-terracotta)' }}
              />
            </div>
            <div className="font-editorial text-2xl sm:text-3xl font-semibold mt-1 tabular-nums">
              {formatCurrencyBrl(summary.total)}
            </div>
            <div
              className="text-xs mt-1"
              style={{ color: 'var(--text-secondary)' }}
            >
              {summary.count}{' '}
              {summary.count === 1 ? 'lançamento' : 'lançamentos'}
            </div>
          </div>

          <div
            className="p-4 rounded-2xl border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Maior categoria
            </div>
            <div className="font-editorial text-xl font-semibold mt-1.5 truncate">
              {summary.topCategory ? summary.topCategory.label : '—'}
            </div>
            <div
              className="text-xs mt-1 tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              {summary.topCategory
                ? `${formatCurrencyBrl(summary.topCategory.total)} (${summary.topCategory.pct}%)`
                : 'Sem gastos no período'}
            </div>
          </div>

          <div
            className="p-4 rounded-2xl border"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div
              className="text-xs font-semibold uppercase tracking-wide"
              style={{ color: 'var(--text-secondary)' }}
            >
              Comparativo mensal
            </div>
            <div className="font-editorial text-xl font-semibold mt-1.5 tabular-nums">
              {selectedPeriod === 'all'
                ? 'Acumulado'
                : monthDelta !== null
                  ? `${monthDelta > 0 ? '+' : ''}${monthDelta}%`
                  : 'Primeiro mês'}
            </div>
            <div
              className="text-xs mt-1 tabular-nums"
              style={{ color: 'var(--text-secondary)' }}
            >
              {selectedPeriod === 'all'
                ? 'Soma de todos os registros'
                : previousMonthTotal && previousMonthTotal > 0
                  ? `Mês anterior: ${formatCurrencyBrl(previousMonthTotal)}`
                  : 'Sem registros no mês anterior'}
            </div>
          </div>
        </div>
      </section>

      {/* Visual Breakdown by Category */}
      {summary.breakdown.length > 0 && (
        <section className="card-dachsh p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-xl font-semibold">
                Distribuição por categoria
              </h2>
              <p
                className="text-xs mt-0.5"
                style={{ color: 'var(--text-secondary)' }}
              >
                Clique em uma categoria para filtrar os lançamentos abaixo
              </p>
            </div>
            {categoryFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setCategoryFilter('all')}
                className="text-xs font-semibold underline cursor-pointer"
                style={{ color: 'var(--accent-terracotta)' }}
              >
                Mostrar todas
              </button>
            )}
          </div>

          <div className="space-y-3">
            {summary.breakdown.map((row) => {
              const selected = categoryFilter === row.category;
              return (
                <button
                  key={row.category}
                  type="button"
                  onClick={() =>
                    setCategoryFilter((prev) =>
                      prev === row.category ? 'all' : row.category
                    )
                  }
                  className="w-full text-left space-y-1.5 p-2.5 rounded-2xl border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: selected
                      ? 'var(--accent-terracotta-soft)'
                      : 'var(--bg-surface-muted)',
                    borderColor: selected
                      ? 'var(--accent-terracotta)'
                      : 'transparent',
                  }}
                >
                  <div className="flex items-center justify-between text-xs sm:text-sm gap-2">
                    <span className="font-semibold flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                        style={{ backgroundColor: row.color }}
                      />
                      <span>{row.label}</span>
                      <span
                        className="text-[11px] font-normal"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        ({row.count})
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatCurrencyBrl(row.total)}{' '}
                      <span
                        className="text-xs font-normal"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        · {row.pct}%
                      </span>
                    </span>
                  </div>
                  <div
                    className="w-full h-2.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-surface)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(4, row.pct)}%`,
                        backgroundColor: row.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Expense List */}
      <section className="card-dachsh p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-editorial text-xl font-semibold">
              Lançamentos
            </h2>
            <p
              className="text-xs mt-0.5"
              style={{ color: 'var(--text-secondary)' }}
            >
              {visibleExpenses.length}{' '}
              {visibleExpenses.length === 1 ? 'registro' : 'registros'} exibido(s)
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all' as ExpenseFilter, label: 'Todos' },
                ...(
                  Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[]
                ).map((k) => ({
                  id: k as ExpenseFilter,
                  label: EXPENSE_CATEGORY_META[k].label,
                })),
              ]
            ).map((chip) => {
              const active = categoryFilter === chip.id;
              return (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => setCategoryFilter(chip.id)}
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
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {visibleExpenses.length === 0 ? (
          <div
            className="py-10 px-4 rounded-2xl border border-dashed text-center flex flex-col items-center gap-2.5"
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
              Nenhum gasto registrado neste filtro
            </div>
            <p
              className="text-xs max-w-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              Registre compras de ração, consultas, banho ou petiscos para
              acompanhar o orçamento mensal de {pet.name}.
            </p>
          </div>
        ) : (
          <ul className="space-y-2.5">
            {visibleExpenses.map((entry) => {
              const Icon = getExpenseIcon(entry.category);
              const meta = EXPENSE_CATEGORY_META[entry.category];
              return (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-3 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--bg-surface-muted)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        color: meta.color,
                      }}
                    >
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-sm leading-snug">
                        {entry.title}
                      </div>
                      <div
                        className="text-xs mt-0.5 tabular-nums"
                        style={{ color: 'var(--text-tertiary)' }}
                      >
                        {meta.label} · {formatFullDateBr(entry.date)}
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
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-editorial text-base sm:text-lg font-semibold tabular-nums">
                      {formatCurrencyBrl(entry.amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openEditModal(entry)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label={`Editar ${entry.title}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteExpenseRecord(entry.id)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:opacity-80 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                      aria-label={`Excluir ${entry.title}`}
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

      {/* Add / Edit Expense Modal (Portal to document.body) */}
      {modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            role="dialog"
            aria-modal="true"
            aria-label={editingId ? 'Editar gasto' : 'Novo gasto'}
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
                  {editingId ? 'Editar gasto' : 'Registrar gasto'}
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
                      Object.keys(EXPENSE_CATEGORY_META) as ExpenseCategory[]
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
                          {EXPENSE_CATEGORY_META[cat].label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="expense-title"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Descrição *
                  </label>
                  <input
                    id="expense-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex.: Ração Dachshund 2,5 kg, Consulta vet..."
                    className="input-dachsh"
                    autoFocus
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="expense-amount"
                      className="block text-xs font-semibold mb-1.5"
                    >
                      Valor (R$) *
                    </label>
                    <input
                      id="expense-amount"
                      type="text"
                      inputMode="decimal"
                      value={amountInput}
                      onChange={(e) => setAmountInput(e.target.value)}
                      placeholder="Ex.: 149,90"
                      className="input-dachsh tabular-nums font-semibold"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="expense-date"
                      className="block text-xs font-semibold mb-1.5"
                    >
                      Data *
                    </label>
                    <input
                      id="expense-date"
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="input-dachsh tabular-nums"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="expense-notes"
                    className="block text-xs font-semibold mb-1.5"
                  >
                    Observação (opcional)
                  </label>
                  <textarea
                    id="expense-notes"
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex.: Petz, parcela única, desconto..."
                    className="input-dachsh resize-none"
                  />
                </div>

                {formError && (
                  <div
                    className="text-xs font-semibold px-3 py-2 rounded-xl"
                    style={{
                      backgroundColor: 'var(--accent-terracotta-soft)',
                      color: 'var(--accent-terracotta-strong)',
                    }}
                  >
                    {formError}
                  </div>
                )}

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
                    {editingId ? 'Salvar alterações' : 'Registrar gasto'}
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
