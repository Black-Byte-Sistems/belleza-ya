import { useState, type FormEvent, type RefObject } from 'react';
import {
  CatalogItemType,
  type CatalogItemDto,
  type CreateCatalogItemPayload,
  type UpdateCatalogItemPayload,
} from '@belleza-ya/shared';
import { parseCopInput } from '../../services/format.js';
import { PANEL_FIELD } from './panel-ui.js';
import { PanelFormShell } from './PanelFormShell.js';
import { PanelFieldLabel } from './PanelHeading.js';

interface CatalogItemFormProps {
  readonly formRef: RefObject<HTMLFormElement | null>;
  readonly itemType: CatalogItemType;
  readonly editing: CatalogItemDto | null;
  readonly onCreate: (item: CreateCatalogItemPayload) => Promise<void>;
  readonly onUpdate: (itemId: string, patch: UpdateCatalogItemPayload) => Promise<void>;
  readonly onDelete: (itemId: string) => Promise<void>;
  readonly onClose: () => void;
}

const DURATIONS = [20, 30, 45, 60, 75, 90, 120, 150];

export function CatalogItemForm({ formRef, itemType, editing, onCreate, onUpdate, onDelete, onClose }: CatalogItemFormProps) {
  const isService = itemType === CatalogItemType.SERVICE;
  const [name, setName] = useState(editing?.name ?? '');
  const [price, setPrice] = useState(editing ? String(Math.round(editing.salePriceCents / 100)) : '');
  const [minutes, setMinutes] = useState(editing?.durationMinutes ?? 30);
  const [stock, setStock] = useState(editing ? String(editing.stockQuantity) : '');
  const [imageUrl, setImageUrl] = useState(editing?.imageUrl ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const kind = isService ? 'servicio' : 'producto';
  const durations = DURATIONS.includes(minutes) ? DURATIONS : [...DURATIONS, minutes].sort((a, b) => a - b);

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    const pesos = parseCopInput(price);
    if (name.trim().length < 2) return setError(`Escribe el nombre del ${kind}.`);
    if (pesos <= 0) return setError('Escribe el precio.');
    setError(null);
    setSaving(true);
    try {
      const fields = {
        name: name.trim(),
        durationMinutes: isService ? minutes : null,
        salePriceCents: pesos * 100,
        stockQuantity: isService ? 0 : Math.max(0, Number(stock || 0)),
        imageUrl: isService ? null : imageUrl.trim() || null,
      };
      if (editing) await onUpdate(editing.id, fields);
      else await onCreate({ itemType, costPriceCents: 0, ...fields });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : `No pudimos guardar el ${kind}.`);
      setSaving(false);
    }
  };

  return (
    <PanelFormShell
      formRef={formRef}
      title={editing ? `Editar ${editing.name}` : `Nuevo ${kind}`}
      saving={saving}
      error={error}
      deletion={editing ? {
        itemLabel: editing.name,
        onConfirm: async () => { await onDelete(editing.id); onClose(); },
      } : undefined}
      onSubmit={handleSubmit}
      onCancel={onClose}
    >
      <PanelFieldLabel label="Nombre" className="sm:col-span-2">
        <input type="text" value={name} onChange={(e) => setName(e.target.value)} className={PANEL_FIELD} />
      </PanelFieldLabel>
      <PanelFieldLabel label="Precio">
        <input type="text" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="Ej. 25000" className={PANEL_FIELD} />
      </PanelFieldLabel>
      {isService ? (
        <PanelFieldLabel label="Cuánto dura">
          <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={PANEL_FIELD}>
            {durations.map((m) => <option key={m} value={m}>{m} minutos</option>)}
          </select>
        </PanelFieldLabel>
      ) : (
        <>
          <PanelFieldLabel label="Cuántos tienes">
            <input type="number" inputMode="numeric" min={0} value={stock} onChange={(e) => setStock(e.target.value)} placeholder="0" className={PANEL_FIELD} />
          </PanelFieldLabel>
          <PanelFieldLabel label="Enlace de la foto (opcional)" className="sm:col-span-2">
            <input type="text" inputMode="url" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://..." className={PANEL_FIELD} />
          </PanelFieldLabel>
        </>
      )}
    </PanelFormShell>
  );
}
