import { useState, type FormEvent } from 'react';
import {
  AssetCondition,
  BusinessVertical,
  type CreateAssetPayload,
  type TenantAssetDto,
  type UpdateAssetPayload,
} from '@belleza-ya/shared';
import { usePanelForm } from '../../hooks/usePanelForm.js';
import { formatCop, parseCopInput } from '../../services/format.js';
import { BTN_PRIMARY, BTN_QUIET, PANEL_FIELD, PANEL_ITEM } from './panel-ui.js';
import { PanelFormShell } from './PanelFormShell.js';
import { PanelFieldLabel, PanelHeading } from './PanelHeading.js';

interface AssetsSectionProps {
  readonly vertical: BusinessVertical;
  readonly assets: readonly TenantAssetDto[];
  readonly totalValueCents: number;
  readonly onUpdateCondition: (assetId: string, condition: AssetCondition) => Promise<void>;
  readonly onCreateAsset: (payload: CreateAssetPayload) => Promise<void>;
  readonly onUpdateAsset: (assetId: string, payload: UpdateAssetPayload) => Promise<void>;
  readonly onDeleteAsset: (assetId: string) => Promise<void>;
}

const CONDITION_LABEL: Record<AssetCondition, string> = {
  [AssetCondition.OPERATIONAL]: 'Funciona bien',
  [AssetCondition.MAINTENANCE]: 'Necesita arreglo',
  [AssetCondition.REPLACE]: 'Hay que cambiarlo',
};
const CATEGORIES = ['Máquinas', 'Equipos', 'Mobiliario', 'Iluminación', 'Higiene'];
const CONDITIONS = Object.entries(CONDITION_LABEL) as [AssetCondition, string][];

export function AssetsSection({
  vertical,
  assets,
  totalValueCents,
  onUpdateCondition,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAsset,
}: AssetsSectionProps) {
  const empty = {
    name: '',
    category: vertical === BusinessVertical.BARBER ? 'Máquinas' : 'Equipos',
    quantity: '1',
    condition: AssetCondition.OPERATIONAL as AssetCondition,
    station: '',
    value: '',
  };
  const form = usePanelForm();
  const [editing, setEditing] = useState<TenantAssetDto | null>(null);
  const [draft, setDraft] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const patch = (next: Partial<typeof empty>): void => setDraft((d) => ({ ...d, ...next }));

  const openForm = (asset: TenantAssetDto | null): void => {
    setEditing(asset);
    setDraft(asset
      ? {
          name: asset.name,
          category: asset.category,
          quantity: String(asset.quantity),
          condition: asset.condition,
          station: asset.assignedStation ?? '',
          value: String(Math.round(asset.estimatedValueCents / 100)),
        }
      : empty);
    setError(null);
    form.open(asset?.id);
  };

  const handleCondition = async (assetId: string, next: AssetCondition): Promise<void> => {
    setBusyId(assetId);
    try { await onUpdateCondition(assetId, next); } finally { setBusyId(null); }
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    if (draft.name.trim().length < 2) return setError('Escribe el nombre del equipo o mueble.');
    setError(null);
    setSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        category: draft.category,
        quantity: Math.max(1, Number(draft.quantity || 1)),
        condition: draft.condition,
        assignedStation: draft.station.trim() || null,
        estimatedValueCents: parseCopInput(draft.value) * 100,
        notes: editing?.notes ?? null,
      };
      if (editing) await onUpdateAsset(editing.id, payload);
      else await onCreateAsset(payload);
      form.close();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar el equipo.');
    } finally {
      setSaving(false);
    }
  };

  const categories = CATEGORIES.includes(draft.category) ? CATEGORIES : [draft.category, ...CATEGORIES];

  return (
    <section className="space-y-4" aria-label="Equipos y muebles">
      <PanelHeading
        title="Equipos y muebles"
        hint={`Valen cerca de ${formatCop(totalValueCents)} en total.`}
        action={!form.isOpen && <button type="button" onClick={() => openForm(null)} className={BTN_PRIMARY}>Agregar equipo</button>}
      />

      {form.isOpen && (
        <PanelFormShell
          formRef={form.formRef}
          title={editing ? `Editar ${editing.name}` : 'Nuevo equipo o mueble'}
          saving={saving}
          error={error}
          deletion={editing ? {
            itemLabel: editing.name,
            onConfirm: async () => { await onDeleteAsset(editing.id); form.close(); },
          } : undefined}
          onSubmit={handleSubmit}
          onCancel={form.close}
        >
          <PanelFieldLabel label="Nombre" className="sm:col-span-2">
            <input type="text" value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder={vertical === BusinessVertical.BARBER ? 'Ej. Máquina Wahl' : 'Ej. Lámpara UV'} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Tipo">
            <select value={draft.category} onChange={(e) => patch({ category: e.target.value })} className={PANEL_FIELD}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </PanelFieldLabel>
          <PanelFieldLabel label="Cuántos hay">
            <input type="number" inputMode="numeric" min={1} value={draft.quantity} onChange={(e) => patch({ quantity: e.target.value })} className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Precio de cada uno">
            <input type="text" inputMode="numeric" value={draft.value} onChange={(e) => patch({ value: e.target.value })} placeholder="Ej. 350000" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Dónde está (opcional)">
            <input type="text" value={draft.station} onChange={(e) => patch({ station: e.target.value })} placeholder="Ej. Silla 1" className={PANEL_FIELD} />
          </PanelFieldLabel>
        </PanelFormShell>
      )}

      {assets.length === 0 && <p className="text-sm text-suave">Todavía no has agregado equipos.</p>}
      <ul className="grid gap-2.5 md:grid-cols-2">
        {assets.map((asset) => (
          <li key={asset.id} className={`${PANEL_ITEM} space-y-3 ${asset.condition === AssetCondition.OPERATIONAL ? '' : 'border-acento/60'}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold break-words text-crema">{asset.name}</p>
                <p className="text-sm text-suave">
                  {asset.quantity} {asset.quantity === 1 ? 'unidad' : 'unidades'} · {asset.assignedStation ?? 'Salón principal'}
                </p>
                <p className="text-sm text-suave">{formatCop(asset.estimatedValueCents)} c/u</p>
                {asset.notes && <p className="text-sm text-suave">{asset.notes}</p>}
              </div>
              <button type="button" aria-label={`Editar ${asset.name}`} onClick={() => openForm(asset)} className={BTN_QUIET}>Editar</button>
            </div>
            <select
              aria-label={`Estado de ${asset.name}`}
              value={asset.condition}
              disabled={busyId === asset.id}
              onChange={(e) => void handleCondition(asset.id, e.target.value as AssetCondition)}
              className={PANEL_FIELD}
            >
              {CONDITIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </li>
        ))}
      </ul>
    </section>
  );
}
