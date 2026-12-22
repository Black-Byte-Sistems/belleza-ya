import { useRef, useState, type FormEvent } from 'react';
import {
  AssetCondition,
  BusinessVertical,
  type CreateAssetPayload,
  type TenantAssetDto,
  type UpdateAssetPayload,
} from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';
import { ConfirmDeleteButton } from './ConfirmDeleteButton.js';

interface AssetsSectionProps {
  readonly vertical: BusinessVertical;
  readonly assets: readonly TenantAssetDto[];
  readonly onUpdateCondition: (assetId: string, condition: AssetCondition) => Promise<void>;
  readonly onCreateAsset: (payload: CreateAssetPayload) => Promise<void>;
  readonly onUpdateAsset: (assetId: string, payload: UpdateAssetPayload) => Promise<void>;
  readonly onDeleteAsset: (assetId: string) => Promise<void>;
}

const CONDITION_OPTIONS: readonly { value: AssetCondition; label: string }[] = [
  { value: AssetCondition.OPERATIONAL, label: 'Operativo' },
  { value: AssetCondition.MAINTENANCE, label: 'Mantenimiento' },
  { value: AssetCondition.REPLACE, label: 'Reemplazar' },
];

export function AssetsSection({
  vertical,
  assets,
  onUpdateCondition,
  onCreateAsset,
  onUpdateAsset,
  onDeleteAsset,
}: AssetsSectionProps) {
  const defaultCat = vertical === BusinessVertical.BARBER ? 'Máquinas' : 'Equipos';
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [category, setCategory] = useState(defaultCat);
  const [quantity, setQuantity] = useState('1');
  const [condition, setCondition] = useState<AssetCondition>(AssetCondition.OPERATIONAL);
  const [station, setStation] = useState('');
  const [valueCop, setValueCop] = useState('350000');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const resetForm = (): void => {
    setEditingId(null); setName(''); setCategory(defaultCat);
    setQuantity('1'); setCondition(AssetCondition.OPERATIONAL); setStation(''); setValueCop('350000');
  };

  const startEdit = (asset: TenantAssetDto): void => {
    setEditingId(asset.id); setName(asset.name); setCategory(asset.category);
    setQuantity(String(asset.quantity)); setCondition(asset.condition);
    setStation(asset.assignedStation ?? ''); setValueCop(String(Math.round(asset.estimatedValueCents / 100)));
    setFeedback(null); formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleCondition = async (assetId: string, next: AssetCondition): Promise<void> => {
    setBusyId(assetId);
    try { await onUpdateCondition(assetId, next); } finally { setBusyId(null); }
  };

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setFeedback(null);
    if (name.trim().length < 2) {
      setFeedback('Escribe el nombre de la máquina, espejo o mueble.');
      return;
    }
    setSaving(true);
    try {
      const pesos = Math.max(0, Math.round(Number(valueCop.replace(/\D/g, '') || 0)));
      const payload = {
        name: name.trim(),
        category: category.trim() || 'Equipo',
        quantity: Math.max(1, Number(quantity || 1)),
        condition,
        assignedStation: station.trim() || null,
        estimatedValueCents: pesos * 100,
      };
      if (editingId) {
        await onUpdateAsset(editingId, payload);
        setFeedback('Equipo actualizado correctamente.');
      } else {
        await onCreateAsset(payload);
        setFeedback('Equipo registrado en el inventario fijo del negocio.');
      }
      resetForm();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No pudimos guardar el equipo.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
        {assets.map((asset) => (
          <article
            key={asset.id}
            className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 ${
              editingId === asset.id
                ? 'border-acento bg-acento/10'
                : asset.condition === AssetCondition.OPERATIONAL
                  ? 'border-linea bg-panel-2'
                  : 'border-acento/55 bg-panel-2'
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong className="text-sm font-semibold text-crema">
                  {asset.name} <span className="font-etiqueta text-xs text-acento-texto">×{asset.quantity}</span>
                </strong>
                <span className="rounded-full border border-linea bg-panel px-2.5 py-0.5 font-etiqueta text-xs text-suave uppercase">
                  {asset.category}
                </span>
              </div>
              <p className="text-xs text-suave">
                {asset.assignedStation ?? 'Salón principal'} · Valor est.{' '}
                <strong className="font-etiqueta text-crema">{formatCop(asset.estimatedValueCents)}</strong> c/u
              </p>
              {asset.notes && <p className="text-xs text-suave/85">{asset.notes}</p>}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Estado de ${asset.name}`}>
                {CONDITION_OPTIONS.map((opt) => {
                  const active = asset.condition === opt.value;
                  const activeTone =
                    opt.value === AssetCondition.REPLACE
                      ? 'border-neon-rojo bg-neon-rojo text-white font-bold'
                      : opt.value === AssetCondition.MAINTENANCE
                        ? 'border-acento bg-acento text-tinta font-bold'
                        : 'border-neon-azul bg-neon-azul/20 text-neon-azul font-bold';
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      disabled={busyId === asset.id}
                      onClick={() => void handleCondition(asset.id, opt.value)}
                      className={`min-h-[42px] flex-auto cursor-pointer rounded-lg border px-2 font-etiqueta text-xs uppercase transition-colors ${
                        active ? activeTone : 'border-linea bg-panel text-suave hover:text-crema'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-end gap-1.5 border-t border-linea/60 pt-2">
                <button type="button" onClick={() => startEdit(asset)} className="min-h-[42px] cursor-pointer rounded-lg border border-linea-fuerte bg-panel px-2.5 font-etiqueta text-xs text-crema uppercase hover:border-acento">
                  Editar
                </button>
                <ConfirmDeleteButton
                  itemLabel={asset.name}
                  onConfirm={async () => {
                    if (editingId === asset.id) resetForm();
                    await onDeleteAsset(asset.id);
                  }}
                />
              </div>
            </div>
          </article>
        ))}
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-xl border border-linea bg-panel-2 p-4 sm:grid-cols-6">
        <div className="flex items-center justify-between gap-2 sm:col-span-6">
          <p className="font-etiqueta text-xs text-acento-texto uppercase">
            {editingId ? 'Editando equipo o mobiliario' : 'Registrar máquina, espejo o mobiliario'}
          </p>
          {editingId && (
            <button type="button" onClick={resetForm} className="min-h-[42px] cursor-pointer font-etiqueta text-xs text-suave uppercase hover:text-crema">
              Cancelar edición
            </button>
          )}
        </div>
        <input type="text" aria-label="Nombre del equipo" placeholder={vertical === BusinessVertical.BARBER ? 'Ej. Máquina Wahl, espejo LED, silla' : 'Ej. Lámpara UV, torno drill, camilla'} value={name} onChange={(e) => setName(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-3" />
        <select aria-label="Categoría" value={category} onChange={(e) => setCategory(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1">
          {['Máquinas', 'Equipos', 'Mobiliario', 'Iluminación', 'Higiene'].map((cat) => <option key={cat} value={cat}>{cat}</option>)}
        </select>
        <input type="number" min={1} aria-label="Cantidad" value={quantity} onChange={(e) => setQuantity(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1" />
        <input type="text" inputMode="numeric" aria-label="Valor COP unitario" placeholder="Valor COP" value={valueCop} onChange={(e) => setValueCop(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-1" />
        <input type="text" aria-label="Ubicación o silla" placeholder="Ubicación (ej. Silla 1, Pared espejos, Mesa 2)" value={station} onChange={(e) => setStation(e.target.value)} className="min-h-[42px] rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema sm:col-span-4" />
        <button type="submit" disabled={saving} className="min-h-[42px] cursor-pointer rounded-xl bg-acento px-4 font-etiqueta text-xs font-bold text-tinta uppercase hover:bg-acento-hover disabled:opacity-50 sm:col-span-2">
          {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : '+ Registrar equipo'}
        </button>
        {feedback && <p className="font-etiqueta text-xs text-acento-texto sm:col-span-6">{feedback}</p>}
      </form>
    </div>
  );
}
