import { useState, type FormEvent } from 'react';
import {
  ExpenseCategory,
  ExpenseStatus,
  type CreateExpensePayload,
  type TenantExpenseDto,
  type UpdateExpensePayload,
} from '@belleza-ya/shared';
import { usePanelForm } from '../../hooks/usePanelForm.js';
import { formatSelectedDayHeading } from '../../services/calendar-grid.js';
import { formatCop, getTodayDateKey, parseCopInput } from '../../services/format.js';
import { BTN_PRIMARY, BTN_QUIET, BTN_SECONDARY, PANEL_FIELD, PANEL_ITEM } from './panel-ui.js';
import { PanelFormShell } from './PanelFormShell.js';
import { PanelFieldLabel, PanelHeading } from './PanelHeading.js';

interface ExpensesSectionProps {
  readonly expenses: readonly TenantExpenseDto[];
  readonly pendingCents: number;
  readonly onToggleStatus: (expenseId: string, nextStatus: ExpenseStatus) => Promise<void>;
  readonly onCreateExpense: (payload: CreateExpensePayload) => Promise<void>;
  readonly onUpdateExpense: (expenseId: string, payload: UpdateExpensePayload) => Promise<void>;
  readonly onDeleteExpense: (expenseId: string) => Promise<void>;
}

const CATEGORY_LABEL: Record<ExpenseCategory, string> = {
  [ExpenseCategory.UTILITIES]: 'Agua y luz',
  [ExpenseCategory.INTERNET]: 'Internet',
  [ExpenseCategory.RENT]: 'Arriendo',
  [ExpenseCategory.MAINTENANCE]: 'Mantenimiento',
  [ExpenseCategory.SUPPLIES]: 'Compra de insumos',
  [ExpenseCategory.OTHER]: 'Otro gasto',
};

export function ExpensesSection({
  expenses,
  pendingCents,
  onToggleStatus,
  onCreateExpense,
  onUpdateExpense,
  onDeleteExpense,
}: ExpensesSectionProps) {
  const todayKey = getTodayDateKey();
  const empty = {
    concept: '',
    category: ExpenseCategory.UTILITIES as ExpenseCategory,
    amount: '',
    dueDate: todayKey,
    paid: false,
    notes: '',
  };
  const form = usePanelForm();
  const [editing, setEditing] = useState<TenantExpenseDto | null>(null);
  const [draft, setDraft] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const patch = (next: Partial<typeof empty>): void => setDraft((d) => ({ ...d, ...next }));

  const openForm = (exp: TenantExpenseDto | null): void => {
    setEditing(exp);
    setDraft(exp
      ? {
          concept: exp.concept,
          category: exp.category,
          amount: String(Math.round(exp.amountCents / 100)),
          dueDate: exp.dueDate,
          paid: exp.status === ExpenseStatus.PAID,
          notes: exp.notes ?? '',
        }
      : empty);
    setError(null);
    form.open(exp?.id);
  };

  const handlePaid = async (id: string): Promise<void> => {
    setBusyId(id);
    try { await onToggleStatus(id, ExpenseStatus.PAID); } finally { setBusyId(null); }
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    const pesos = parseCopInput(draft.amount);
    if (draft.concept.trim().length < 2) return setError('Escribe de qué es el gasto.');
    if (pesos <= 0) return setError('Escribe cuánto vale.');
    setError(null);
    setSaving(true);
    try {
      const payload = {
        concept: draft.concept.trim(),
        category: draft.category,
        amountCents: pesos * 100,
        status: draft.paid ? ExpenseStatus.PAID : ExpenseStatus.PENDING,
        dueDate: draft.dueDate,
        notes: draft.notes.trim() || null,
      };
      if (editing) await onUpdateExpense(editing.id, payload);
      else await onCreateExpense(payload);
      form.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el gasto.');
    } finally {
      setSaving(false);
    }
  };

  const groups = [
    { title: 'Por pagar', items: expenses.filter((e) => e.status !== ExpenseStatus.PAID) },
    { title: 'Pagados', items: expenses.filter((e) => e.status === ExpenseStatus.PAID) },
  ].filter((g) => g.items.length > 0);

  return (
    <section className="space-y-4" aria-label="Gastos y recibos">
      <PanelHeading
        title="Gastos y recibos"
        hint={pendingCents > 0 ? `Tienes ${formatCop(pendingCents)} por pagar.` : 'No tienes nada por pagar.'}
        action={!form.isOpen && <button type="button" onClick={() => openForm(null)} className={BTN_PRIMARY}>Agregar gasto</button>}
      />

      {form.isOpen && (
        <PanelFormShell
          formRef={form.formRef}
          title={editing ? `Editar ${editing.concept}` : 'Nuevo gasto o recibo'}
          saving={saving}
          error={error}
          deletion={editing ? {
            itemLabel: editing.concept,
            onConfirm: async () => { await onDeleteExpense(editing.id); form.close(); },
          } : undefined}
          onSubmit={handleSubmit}
          onCancel={form.close}
        >
          <PanelFieldLabel label="De qué es">
            <input type="text" value={draft.concept} onChange={(e) => patch({ concept: e.target.value })} placeholder="Ej. Recibo de la luz" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Cuánto vale">
            <input type="text" inputMode="numeric" value={draft.amount} onChange={(e) => patch({ amount: e.target.value })} placeholder="Ej. 120000" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Tipo">
            <select value={draft.category} onChange={(e) => patch({ category: e.target.value as ExpenseCategory })} className={PANEL_FIELD}>
              {(Object.entries(CATEGORY_LABEL) as [ExpenseCategory, string][]).map(([val, label]) => <option key={val} value={val}>{label}</option>)}
            </select>
          </PanelFieldLabel>
          <PanelFieldLabel label="Fecha límite">
            <input type="date" value={draft.dueDate} onChange={(e) => patch({ dueDate: e.target.value })} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Nota (opcional)" className="sm:col-span-2">
            <input type="text" value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} placeholder="Referencia de pago o proveedor" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-3 text-base text-crema sm:col-span-2">
            <input type="checkbox" checked={draft.paid} onChange={(e) => patch({ paid: e.target.checked })} className="h-5 w-5 accent-acento" />
            Ya está pagado
          </label>
        </PanelFormShell>
      )}

      {expenses.length === 0 && <p className="text-sm text-suave">Todavía no has agregado gastos.</p>}
      {groups.map((group) => (
        <div key={group.title} className="space-y-2.5">
          <h3 className="text-sm font-semibold text-suave">{group.title}</h3>
          <ul className="space-y-2.5">
            {group.items.map((exp) => (
              <li key={exp.id} className={`${PANEL_ITEM} flex flex-wrap items-center justify-between gap-3`}>
                <div className="min-w-0 flex-[1_1_12rem]">
                  <p className="font-semibold break-words text-crema">{exp.concept}</p>
                  <p className="text-sm text-suave">
                    {CATEGORY_LABEL[exp.category]} · {formatSelectedDayHeading(exp.dueDate, todayKey)}
                  </p>
                  {exp.notes && <p className="text-sm text-suave">{exp.notes}</p>}
                </div>
                <p className="text-lg font-bold text-crema tabular-nums">{formatCop(exp.amountCents)}</p>
                <div className="flex items-center gap-1">
                  {exp.status !== ExpenseStatus.PAID && (
                    <button type="button" disabled={busyId === exp.id} onClick={() => void handlePaid(exp.id)} className={BTN_SECONDARY}>Ya lo pagué</button>
                  )}
                  <button type="button" aria-label={`Editar ${exp.concept}`} onClick={() => openForm(exp)} className={BTN_QUIET}>Editar</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
