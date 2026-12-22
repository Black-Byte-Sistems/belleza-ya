import { useState, type FormEvent } from 'react';
import {
  BusinessVertical,
  type CreateSupplyPayload,
  type TenantSupplyDto,
  type UpdateSupplyPayload,
} from '@belleza-ya/shared';
import { usePanelForm } from '../../hooks/usePanelForm.js';
import { BTN_PRIMARY, BTN_QUIET, PANEL_FIELD, PANEL_ITEM } from './panel-ui.js';
import { PanelFormShell } from './PanelFormShell.js';
import { PanelFieldLabel, PanelHeading } from './PanelHeading.js';

interface SuppliesSectionProps {
  readonly vertical: BusinessVertical;
  readonly supplies: readonly TenantSupplyDto[];
  readonly onAdjustStock: (supplyId: string, delta: number) => Promise<void>;
  readonly onCreateSupply: (payload: CreateSupplyPayload) => Promise<void>;
  readonly onUpdateSupply: (supplyId: string, payload: UpdateSupplyPayload) => Promise<void>;
  readonly onDeleteSupply: (supplyId: string) => Promise<void>;
}

const EMPTY = { name: '', unit: 'und', stock: '', min: '2', notes: '' };
const STEP_CLASS =
  'h-11 w-11 cursor-pointer rounded-xl border border-linea-fuerte bg-panel text-xl font-bold text-crema hover:border-acento disabled:cursor-not-allowed disabled:opacity-40';

export function SuppliesSection({
  vertical,
  supplies,
  onAdjustStock,
  onCreateSupply,
  onUpdateSupply,
  onDeleteSupply,
}: SuppliesSectionProps) {
  const form = usePanelForm();
  const [editing, setEditing] = useState<TenantSupplyDto | null>(null);
  const [draft, setDraft] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const patch = (next: Partial<typeof EMPTY>): void => setDraft((d) => ({ ...d, ...next }));

  const openForm = (item: TenantSupplyDto | null): void => {
    setEditing(item);
    setDraft(item
      ? { name: item.name, unit: item.unit, stock: String(item.stockQuantity), min: String(item.minStockThreshold), notes: item.notes ?? '' }
      : EMPTY);
    setError(null);
    form.open(item?.id);
  };

  const handleAdjust = async (id: string, delta: number): Promise<void> => {
    setBusyId(id);
    try { await onAdjustStock(id, delta); } finally { setBusyId(null); }
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    if (draft.name.trim().length < 2) return setError('Escribe el nombre del insumo.');
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        unit: draft.unit.trim() || 'und',
        stockQuantity: Math.max(0, Number(draft.stock || 0)),
        minStockThreshold: Math.max(0, Number(draft.min || 0)),
        notes: draft.notes.trim() || null,
      };
      if (editing) await onUpdateSupply(editing.id, payload);
      else await onCreateSupply(payload);
      form.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el insumo.');
    } finally {
      setSaving(false);
    }
  };

  const sorted = [...supplies].sort((a, b) => Number(b.lowStockAlert) - Number(a.lowStockAlert));

  return (
    <section className="space-y-4" aria-label="Insumos">
      <PanelHeading
        title="Insumos"
        hint="Lo que gastan trabajando. Tus clientes no lo ven."
        action={!form.isOpen && <button type="button" onClick={() => openForm(null)} className={BTN_PRIMARY}>Agregar insumo</button>}
      />

      {form.isOpen && (
        <PanelFormShell
          formRef={form.formRef}
          title={editing ? `Editar ${editing.name}` : 'Nuevo insumo'}
          saving={saving}
          error={error}
          deletion={editing ? {
            itemLabel: editing.name,
            onConfirm: async () => { await onDeleteSupply(editing.id); form.close(); },
          } : undefined}
          onSubmit={handleSubmit}
          onCancel={form.close}
        >
          <PanelFieldLabel label="Nombre" className="sm:col-span-2">
            <input type="text" value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder={vertical === BusinessVertical.BARBER ? 'Ej. Cuchillas' : 'Ej. Acetona'} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Cuánto hay">
            <input type="number" inputMode="numeric" min={0} value={draft.stock} onChange={(e) => patch({ stock: e.target.value })} placeholder="0" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Se cuenta en">
            <input type="text" value={draft.unit} onChange={(e) => patch({ unit: e.target.value })} placeholder="und, cajas, ml" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Avísame cuando queden">
            <input type="number" inputMode="numeric" min={0} value={draft.min} onChange={(e) => patch({ min: e.target.value })} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Nota (opcional)">
            <input type="text" value={draft.notes} onChange={(e) => patch({ notes: e.target.value })} placeholder="Marca o proveedor" className={PANEL_FIELD} />
          </PanelFieldLabel>
        </PanelFormShell>
      )}

      {supplies.length === 0 && <p className="text-sm text-suave">Todavía no has agregado insumos.</p>}
      <ul className="grid gap-2.5 md:grid-cols-2">
        {sorted.map((item) => (
          <li key={item.id} className={`${PANEL_ITEM} space-y-3`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold break-words text-crema">{item.name}</p>
                {item.notes && <p className="text-sm text-suave">{item.notes}</p>}
                {item.lowStockAlert && (
                  <p className="text-sm font-semibold text-neon-rojo">{item.stockQuantity === 0 ? 'Se acabó' : 'Se está acabando'}</p>
                )}
              </div>
              <button type="button" aria-label={`Editar ${item.name}`} onClick={() => openForm(item)} className={BTN_QUIET}>Editar</button>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" aria-label={`Gasté uno de ${item.name}`} disabled={busyId === item.id || item.stockQuantity === 0} onClick={() => void handleAdjust(item.id, -1)} className={STEP_CLASS}>−</button>
              <p className="min-w-[5rem] text-center font-semibold text-crema tabular-nums">{item.stockQuantity} {item.unit}</p>
              <button type="button" aria-label={`Sumar uno a ${item.name}`} disabled={busyId === item.id} onClick={() => void handleAdjust(item.id, 1)} className={STEP_CLASS}>+</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
