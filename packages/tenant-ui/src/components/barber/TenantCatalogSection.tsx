import { useState, type FormEvent } from 'react';
import {
  CatalogItemType,
  type CatalogItemDto,
  type CreateCatalogItemPayload,
} from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';

interface TenantCatalogSectionProps {
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly onCreateCatalogItem: (item: CreateCatalogItemPayload) => Promise<void>;
}

export function TenantCatalogSection({
  services,
  products,
  onCreateCatalogItem,
}: TenantCatalogSectionProps) {
  const [itemType, setItemType] = useState<CatalogItemType>(CatalogItemType.SERVICE);
  const [name, setName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [priceCop, setPriceCop] = useState('45000');
  const [stockQty, setStockQty] = useState('10');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setFeedback(null);
    const cleanPrice = Math.max(0, Math.round(Number(priceCop.replace(/\D/g, '') || 0)));
    if (name.trim().length < 2) {
      setFeedback('Escribe un nombre de al menos 2 caracteres.');
      return;
    }
    setSaving(true);
    try {
      await onCreateCatalogItem({
        itemType,
        name: name.trim(),
        durationMinutes: itemType === CatalogItemType.SERVICE ? durationMinutes : null,
        costPriceCents: 0,
        salePriceCents: cleanPrice * 100,
        stockQuantity: itemType === CatalogItemType.PRODUCT ? Math.max(0, Number(stockQty || 0)) : 0,
      });
      setName('');
      setFeedback('Ítem agregado al catálogo del negocio.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No pudimos guardar el ítem.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4 rounded-xl border border-linea bg-panel-2 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-etiqueta text-xs text-neon-azul uppercase">Servicios y productos del local</p>
          <p className="text-xs text-suave">Agrega nuevos servicios con su duración real o productos para vender en caja.</p>
        </div>
        <span className="font-etiqueta text-xs text-suave">
          {services.length} servicios · {products.length} productos
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex gap-2 sm:col-span-2">
          <button
            type="button"
            aria-pressed={itemType === CatalogItemType.SERVICE}
            onClick={() => setItemType(CatalogItemType.SERVICE)}
            className={`min-h-[44px] flex-1 cursor-pointer rounded-xl border font-etiqueta text-xs uppercase ${
              itemType === CatalogItemType.SERVICE ? 'border-acento bg-acento font-bold text-tinta' : 'border-linea bg-panel text-crema'
            }`}
          >
            Nuevo servicio
          </button>
          <button
            type="button"
            aria-pressed={itemType === CatalogItemType.PRODUCT}
            onClick={() => setItemType(CatalogItemType.PRODUCT)}
            className={`min-h-[44px] flex-1 cursor-pointer rounded-xl border font-etiqueta text-xs uppercase ${
              itemType === CatalogItemType.PRODUCT ? 'border-acento bg-acento font-bold text-tinta' : 'border-linea bg-panel text-crema'
            }`}
          >
            Nuevo producto
          </button>
        </div>

        <label className="block space-y-1" htmlFor="cat-item-name">
          <span className="font-etiqueta text-xs text-suave uppercase">Nombre</span>
          <input
            id="cat-item-name"
            name="catalogItemName"
            type="text"
            placeholder={itemType === CatalogItemType.SERVICE ? 'Ej. Retoque Soft Gel' : 'Ej. Aceite hidratante'}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema"
          />
        </label>

        <label className="block space-y-1" htmlFor="cat-item-price">
          <span className="font-etiqueta text-xs text-suave uppercase">Precio COP</span>
          <input
            id="cat-item-price"
            name="catalogItemPrice"
            type="text"
            inputMode="numeric"
            value={priceCop}
            onChange={(e) => setPriceCop(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema"
          />
        </label>

        {itemType === CatalogItemType.SERVICE ? (
          <label className="block space-y-1" htmlFor="cat-item-duration">
            <span className="font-etiqueta text-xs text-suave uppercase">Duración</span>
            <select
              id="cat-item-duration"
              name="catalogItemDuration"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema"
            >
              <option value={20}>20 min</option>
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
              <option value={60}>60 min</option>
              <option value={75}>75 min</option>
              <option value={90}>90 min</option>
              <option value={120}>120 min</option>
              <option value={150}>150 min</option>
            </select>
          </label>
        ) : (
          <label className="block space-y-1" htmlFor="cat-item-stock">
            <span className="font-etiqueta text-xs text-suave uppercase">Stock inicial</span>
            <input
              id="cat-item-stock"
              name="catalogItemStock"
              type="number"
              min={0}
              value={stockQty}
              onChange={(e) => setStockQty(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema"
            />
          </label>
        )}

        <div className="flex items-end">
          <button
            type="submit"
            disabled={saving}
            className="min-h-[44px] w-full cursor-pointer rounded-xl bg-neon-azul px-4 font-display text-lg tracking-wide text-neon-azul-tinta uppercase hover:opacity-90 disabled:opacity-50"
          >
            {saving ? 'Guardando...' : 'Agregar al catálogo'}
          </button>
        </div>
      </form>

      {feedback && <p className="font-etiqueta text-xs text-acento-texto">{feedback}</p>}

      <div className="flex flex-wrap gap-2 pt-1">
        {services.map((svc) => (
          <span key={svc.id} className="rounded-lg border border-linea bg-panel px-2.5 py-1 text-xs text-crema">
            {svc.name} · <strong className="font-etiqueta text-acento-texto">{formatCop(svc.salePriceCents)}</strong> ({svc.durationMinutes}m)
          </span>
        ))}
      </div>
    </div>
  );
}
