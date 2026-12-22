import { useRef, useState, type FormEvent } from 'react';
import {
  BusinessVertical,
  type CreateSupplyPayload,
  type TenantSupplyDto,
  type UpdateSupplyPayload,
} from '@belleza-ya/shared';
import { ConfirmDeleteButton } from './ConfirmDeleteButton.js';

interface SuppliesSectionProps {
  readonly vertical: BusinessVertical;
  readonly supplies: readonly TenantSupplyDto[];
  readonly onAdjustStock: (supplyId: string, delta: number) => Promise<void>;
  readonly onCreateSupply: (payload: CreateSupplyPayload) => Promise<void>;
  readonly onUpdateSupply: (supplyId: string, payload: UpdateSupplyPayload) => Promise<void>;
  readonly onDeleteSupply: (supplyId: string) => Promise<void>;
}

export function SuppliesSection({
  vertical,
  supplies,
  onAdjustStock,
  onCreateSupply,
  onUpdateSupply,
  onDeleteSupply,
}: SuppliesSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [unit, setUnit] = useState('und');
  const [stockQty, setStockQty] = useState('5');
  const [minThreshold, setMinThreshold] = useState('2');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const placeholder =
    vertical === BusinessVertical.BARBER
      ? 'Ej. Talco, cuchillas, aceite máquinas, cuelleros, ponchos'
      : 'Ej. Acetona, guantes nitrilo, limas, gel base, gasas';

  const resetForm = (): void => {
    setEditingId(null);
    setName('');
    setUnit('und');
    setStockQty('5');
    setMinThreshold('2');
    setNotes('');
  };

  const startEdit = (item: TenantSupplyDto): void => {
    setEditingId(item.id);
    setName(item.name);
    setUnit(item.unit);
    setStockQty(String(item.stockQuantity));
    setMinThreshold(String(item.minStockThreshold));
    setNotes(item.notes ?? '');
    setFeedback(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleAdjust = async (id: string, delta: number): Promise<void> => {
    setBusyId(id);
    try { await onAdjustStock(id, delta); } finally { setBusyId(null); }
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setFeedback(null);
    if (name.trim().length < 2) {
      setFeedback('Escribe el nombre del insumo.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        unit: unit.trim() || 'und',
        stockQuantity: Math.max(0, Number(stockQty || 0)),
        minStockThreshold: Math.max(0, Number(minThreshold || 0)),
        notes: notes.trim() || null,
      };
      if (editingId) {
        await onUpdateSupply(editingId, payload);
        setFeedback('Insumo actualizado correctamente.');
      } else {
        await onCreateSupply(payload);
        setFeedback('Insumo interno agregado al control del local.');
      }
      resetForm();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No pudimos guardar el insumo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {supplies.map((item) => {
          const isOut = item.stockQuantity === 0;
          const badgeClass = isOut
            ? 'border-neon-rojo bg-neon-rojo/20 text-neon-rojo'
            : item.lowStockAlert
              ? 'border-acento/60 bg-acento/15 text-acento-texto'
              : 'border-linea bg-panel text-suave';
          return (
            <article
              key={item.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 ${
                editingId === item.id
                  ? 'border-acento bg-acento/10'
                  : item.lowStockAlert
                    ? 'border-neon-rojo/50 bg-panel-2'
                    : 'border-linea bg-panel-2'
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-sm font-semibold text-crema">{item.name}</strong>
                  <span className={`rounded-full border px-2.5 py-0.5 font-etiqueta text-xs uppercase ${badgeClass}`}>
                    {isOut ? 'Agotado' : item.lowStockAlert ? 'Por acabarse' : 'Ok'}
                  </span>
                </div>
                <p className="font-etiqueta text-xs text-suave">
                  Disponible: <strong className="text-crema tabular-nums">{item.stockQuantity} {item.unit}</strong> · Mínimo: {item.minStockThreshold}
                </p>
                {item.notes && <p className="text-xs text-suave/85">{item.notes}</p>}
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {([-1, 1, 5] as const).map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      disabled={busyId === item.id || (delta < 0 && item.stockQuantity === 0)}
                      onClick={() => void handleAdjust(item.id, delta)}
                      className={`min-h-[42px] flex-1 cursor-pointer rounded-lg border font-etiqueta text-xs uppercase transition-colors disabled:opacity-45 ${
                        delta < 0
                          ? 'border-linea-fuerte bg-panel text-crema hover:border-neon-rojo'
                          : 'border-acento/50 bg-acento/12 font-bold text-acento-texto hover:bg-acento hover:text-tinta'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : '−1 gasté'}
                    </button>
                  ))}
                </div>
                <div className="flex items-center justify-end gap-1.5 border-t border-linea/60 pt-2">
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="min-h-[42px] cursor-pointer rounded-lg border border-linea-fuerte bg-panel px-2.5 font-etiqueta text-xs text-crema uppercase hover:border-acento"
                  >
                    Editar
                  </button>
                  <ConfirmDeleteButton
                    itemLabel={item.name}
                    onConfirm={async () => {
                      if (editingId === item.id) resetForm();
                      await onDeleteSupply(item.id);
                    }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-xl border border-linea bg-panel-2 p-4 sm:grid-cols-6">
        <div className="flex items-center justify-between gap-2 sm:col-span-6">
          <p className="font-etiqueta text-xs text-acento-texto uppercase">
            {editingId ? 'Editando insumo interno' : 'Registrar nuevo insumo de trabajo'}
          </p>
          {editingId && (
            <button type="button" onClick={resetForm} className="min-h-[42px] cursor-pointer font-etiqueta text-xs text-suave uppercase hover:text-crema">
              Cancelar edición
            </button>
          )}
        </div>
        <input type="text" aria-label="Nombre del insumo" placeholder={placeholder} value={name} onChange={(e) => setName(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-3" />
        <input type="text" aria-label="Unidad" placeholder="Unidad" value={unit} onChange={(e) => setUnit(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1" />
        <input type="number" min={0} aria-label="Stock actual" placeholder="Stock" value={stockQty} onChange={(e) => setStockQty(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1" />
        <input type="number" min={0} aria-label="Alerta mínimo" placeholder="Mínimo" value={minThreshold} onChange={(e) => setMinThreshold(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1" />
        <input type="text" aria-label="Nota opcional" placeholder="Nota corta (ej. marca o proveedor)" value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-4" />
        <button type="submit" disabled={saving} className="min-h-[42px] cursor-pointer rounded-xl bg-acento px-4 font-etiqueta text-xs font-bold text-tinta uppercase hover:bg-acento-hover disabled:opacity-50 sm:col-span-2">
          {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : '+ Agregar insumo'}
        </button>
        {feedback && <p className="font-etiqueta text-xs text-acento-texto sm:col-span-6">{feedback}</p>}
      </form>
    </div>
  );
}
