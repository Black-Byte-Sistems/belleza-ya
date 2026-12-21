import { useRef, useState, type FormEvent } from 'react';
import {
  ExpenseCategory,
  ExpenseStatus,
  type CreateExpensePayload,
  type TenantExpenseDto,
  type UpdateExpensePayload,
} from '@belleza-ya/shared';
import { formatCop, getTodayDateKey } from '../../services/format.js';
import { ConfirmDeleteButton } from './ConfirmDeleteButton.js';

interface ExpensesSectionProps {
  readonly expenses: readonly TenantExpenseDto[];
  readonly onToggleStatus: (expenseId: string, nextStatus: ExpenseStatus) => Promise<void>;
  readonly onCreateExpense: (payload: CreateExpensePayload) => Promise<void>;
  readonly onUpdateExpense: (expenseId: string, payload: UpdateExpensePayload) => Promise<void>;
  readonly onDeleteExpense: (expenseId: string) => Promise<void>;
}

const CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  [ExpenseCategory.UTILITIES]: 'Agua / Luz',
  [ExpenseCategory.INTERNET]: 'Internet',
  [ExpenseCategory.RENT]: 'Arriendo',
  [ExpenseCategory.MAINTENANCE]: 'Mantenimiento',
  [ExpenseCategory.SUPPLIES]: 'Compra insumos',
  [ExpenseCategory.OTHER]: 'Otro gasto',
};

export function ExpensesSection({
  expenses,
  onToggleStatus,
  onCreateExpense,
  onUpdateExpense,
  onDeleteExpense,
}: ExpensesSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [concept, setConcept] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(ExpenseCategory.UTILITIES);
  const [amountCop, setAmountCop] = useState('120000');
  const [dueDate, setDueDate] = useState(getTodayDateKey());
  const [status, setStatus] = useState<ExpenseStatus>(ExpenseStatus.PENDING);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const resetForm = (): void => {
    setEditingId(null);
    setConcept('');
    setCategory(ExpenseCategory.UTILITIES);
    setAmountCop('120000');
    setDueDate(getTodayDateKey());
    setStatus(ExpenseStatus.PENDING);
    setNotes('');
  };

  const startEdit = (exp: TenantExpenseDto): void => {
    setEditingId(exp.id);
    setConcept(exp.concept);
    setCategory(exp.category);
    setAmountCop(String(Math.round(exp.amountCents / 100)));
    setDueDate(exp.dueDate);
    setStatus(exp.status);
    setNotes(exp.notes ?? '');
    setFeedback(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleToggle = async (expense: TenantExpenseDto): Promise<void> => {
    setBusyId(expense.id);
    try {
      await onToggleStatus(expense.id, expense.status === ExpenseStatus.PAID ? ExpenseStatus.PENDING : ExpenseStatus.PAID);
    } finally { setBusyId(null); }
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setFeedback(null);
    const pesos = Math.max(0, Math.round(Number(amountCop.replace(/\D/g, '') || 0)));
    if (concept.trim().length < 2 || pesos <= 0) {
      setFeedback('Escribe el concepto y un valor mayor a $0.');
      return;
    }
    setSaving(true);
    try {
      const payload = { concept: concept.trim(), category, amountCents: pesos * 100, status, dueDate, notes: notes.trim() || null };
      if (editingId) {
        await onUpdateExpense(editingId, payload);
        setFeedback('Recibo / gasto actualizado.');
      } else {
        await onCreateExpense(payload);
        setFeedback('Recibo / gasto registrado.');
      }
      resetForm();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No pudimos guardar el gasto.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        {expenses.map((exp) => {
          const isPaid = exp.status === ExpenseStatus.PAID;
          return (
            <article
              key={exp.id}
              className={`flex flex-col gap-3 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                editingId === exp.id ? 'border-acento bg-acento/10' : 'border-linea bg-panel-2'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold text-crema">{exp.concept}</strong>
                  <span className="rounded-full border border-linea bg-panel px-2.5 py-0.5 font-etiqueta text-[10px] text-suave uppercase">
                    {CATEGORY_LABEL[exp.category]}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 font-etiqueta text-[10px] uppercase ${isPaid ? 'bg-neon-azul/15 text-neon-azul' : 'bg-neon-rojo/15 text-neon-rojo'}`}>
                    {isPaid ? 'Pagado' : 'Pendiente'}
                  </span>
                </div>
                <p className="font-etiqueta text-xs text-suave">
                  Valor: <strong className="text-crema">{formatCop(exp.amountCents)}</strong> · Vence: {exp.dueDate}
                  {exp.notes ? ` · ${exp.notes}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyId === exp.id}
                  onClick={() => void handleToggle(exp)}
                  className={`min-h-[38px] shrink-0 cursor-pointer rounded-xl border px-3.5 font-etiqueta text-[11px] uppercase transition-colors disabled:opacity-50 ${
                    isPaid ? 'border-linea-fuerte bg-panel text-suave hover:text-crema' : 'border-acento bg-acento font-bold text-tinta hover:bg-acento-hover'
                  }`}
                >
                  {isPaid ? 'Pendiente' : 'Pagado ✓'}
                </button>
                <button type="button" onClick={() => startEdit(exp)} className="min-h-[34px] cursor-pointer rounded-lg border border-linea-fuerte bg-panel px-2.5 font-etiqueta text-[10px] text-crema uppercase hover:border-acento">
                  Editar
                </button>
                <ConfirmDeleteButton
                  itemLabel={exp.concept}
                  onConfirm={async () => {
                    if (editingId === exp.id) resetForm();
                    await onDeleteExpense(exp.id);
                  }}
                />
              </div>
            </article>
          );
        })}
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-xl border border-linea bg-panel-2 p-4 sm:grid-cols-6">
        <div className="flex items-center justify-between gap-2 sm:col-span-6">
          <p className="font-etiqueta text-xs text-acento-texto uppercase">
            {editingId ? 'Editando recibo o gasto' : 'Registrar recibo de servicios o gasto operativo'}
          </p>
          {editingId && (
            <button type="button" onClick={resetForm} className="cursor-pointer font-etiqueta text-[11px] text-suave uppercase hover:text-crema">
              Cancelar edición
            </button>
          )}
        </div>
        <input type="text" aria-label="Concepto del recibo o gasto" placeholder="Ej. Recibo de luz, agua, internet fibra, afilado máquinas" value={concept} onChange={(e) => setConcept(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-3" />
        <select aria-label="Categoría de gasto" value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1">
          {(Object.entries(CATEGORY_LABEL) as [ExpenseCategory, string][]).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
        </select>
        <input type="text" inputMode="numeric" aria-label="Valor en pesos COP" placeholder="Valor COP" value={amountCop} onChange={(e) => setAmountCop(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1" />
        <input type="date" aria-label="Fecha límite" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1" />
        <input type="text" aria-label="Nota opcional" placeholder="Nota opcional (referencia de pago o proveedor)" value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-4" />
        <button type="submit" disabled={saving} className="min-h-[42px] cursor-pointer rounded-xl bg-acento px-4 font-etiqueta text-xs font-bold text-tinta uppercase hover:bg-acento-hover disabled:opacity-50 sm:col-span-2">
          {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : '+ Registrar recibo'}
        </button>
        {feedback && <p className="font-etiqueta text-xs text-acento-texto sm:col-span-6">{feedback}</p>}
      </form>
    </div>
  );
}
