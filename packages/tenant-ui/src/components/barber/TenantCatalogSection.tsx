import { useRef, useState, type FormEvent } from 'react';
import {
  CatalogItemType,
  type CatalogItemDto,
  type CreateCatalogItemPayload,
  type UpdateCatalogItemPayload,
} from '@belleza-ya/shared';
import { CatalogItemList } from './CatalogItemList.js';

interface TenantCatalogSectionProps {
  readonly services: readonly CatalogItemDto[];
  readonly products: readonly CatalogItemDto[];
  readonly onCreateCatalogItem: (item: CreateCatalogItemPayload) => Promise<void>;
  readonly onUpdateCatalogItem: (itemId: string, patch: UpdateCatalogItemPayload) => Promise<void>;
  readonly onDeleteCatalogItem: (itemId: string) => Promise<void>;
}

export function TenantCatalogSection({
  services,
  products,
  onCreateCatalogItem,
  onUpdateCatalogItem,
  onDeleteCatalogItem,
}: TenantCatalogSectionProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [itemType, setItemType] = useState<CatalogItemType>(CatalogItemType.SERVICE);
  const [name, setName] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [priceCop, setPriceCop] = useState('45000');
  const [stockQty, setStockQty] = useState('10');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);

  const resetForm = (): void => {
    setEditingId(null);
    setName('');
    setPriceCop('45000');
    setStockQty('10');
    setImageUrl('');
  };

  const startEdit = (item: CatalogItemDto): void => {
    setEditingId(item.id);
    setItemType(item.itemType);
    setName(item.name);
    setDurationMinutes(item.durationMinutes ?? 60);
    setPriceCop(String(Math.round(item.salePriceCents / 100)));
    setStockQty(String(item.stockQuantity));
    setImageUrl(item.imageUrl ?? '');
    setFeedback(null);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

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
      const isService = itemType === CatalogItemType.SERVICE;
      if (editingId) {
        await onUpdateCatalogItem(editingId, {
          name: name.trim(),
          durationMinutes: isService ? durationMinutes : null,
          salePriceCents: cleanPrice * 100,
          stockQuantity: isService ? 0 : Math.max(0, Number(stockQty || 0)),
          imageUrl: isService ? null : (imageUrl.trim() || null),
        });
        setFeedback('Ítem actualizado en el catálogo del negocio.');
      } else {
        await onCreateCatalogItem({
          itemType,
          name: name.trim(),
          durationMinutes: isService ? durationMinutes : null,
          costPriceCents: 0,
          salePriceCents: cleanPrice * 100,
          stockQuantity: isService ? 0 : Math.max(0, Number(stockQty || 0)),
          imageUrl: isService ? null : (imageUrl.trim() || null),
        });
        setFeedback('Ítem agregado al catálogo del negocio.');
      }
      resetForm();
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
          <p className="text-xs text-suave">Agrega, edita o quita servicios y productos visibles al cliente.</p>
        </div>
        <span className="font-etiqueta text-xs text-suave">{services.length} servicios · {products.length} productos</span>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {editingId ? (
          <div className="flex items-center justify-between rounded-xl border border-acento/50 bg-acento/10 px-3 py-2 sm:col-span-2">
            <span className="font-etiqueta text-xs text-acento-texto uppercase">
              Editando {itemType === CatalogItemType.SERVICE ? 'servicio' : 'producto'}
            </span>
            <button type="button" onClick={resetForm} className="min-h-[42px] cursor-pointer font-etiqueta text-xs text-suave uppercase hover:text-crema">
              Cancelar
            </button>
          </div>
        ) : (
          <div className="flex gap-2 sm:col-span-2">
            {([
              [CatalogItemType.SERVICE, 'Nuevo servicio'],
              [CatalogItemType.PRODUCT, 'Nuevo producto'],
            ] as const).map(([type, label]) => (
              <button
                key={type}
                type="button"
                aria-pressed={itemType === type}
                onClick={() => setItemType(type)}
                className={`min-h-[44px] flex-1 cursor-pointer rounded-xl border font-etiqueta text-xs uppercase ${
                  itemType === type ? 'border-acento bg-acento font-bold text-tinta' : 'border-linea bg-panel text-crema'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        )}

        <label className="block space-y-1" htmlFor="cat-item-name">
          <span className="font-etiqueta text-xs text-suave uppercase">Nombre</span>
          <input id="cat-item-name" name="catalogItemName" type="text" placeholder={itemType === CatalogItemType.SERVICE ? 'Ej. Retoque Soft Gel' : 'Ej. Perfume Oud 100ml'} value={name} onChange={(e) => setName(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema" />
        </label>

        <label className="block space-y-1" htmlFor="cat-item-price">
          <span className="font-etiqueta text-xs text-suave uppercase">Precio COP</span>
          <input id="cat-item-price" name="catalogItemPrice" type="text" inputMode="numeric" value={priceCop} onChange={(e) => setPriceCop(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema" />
        </label>

        {itemType === CatalogItemType.SERVICE ? (
          <label className="block space-y-1" htmlFor="cat-item-duration">
            <span className="font-etiqueta text-xs text-suave uppercase">Duración</span>
            <select id="cat-item-duration" name="catalogItemDuration" value={durationMinutes} onChange={(e) => setDurationMinutes(Number(e.target.value))} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema">
              {[20, 30, 45, 60, 75, 90, 120, 150].map((m) => <option key={m} value={m}>{m} min</option>)}
            </select>
          </label>
        ) : (
          <>
            <label className="block space-y-1" htmlFor="cat-item-stock">
              <span className="font-etiqueta text-xs text-suave uppercase">Stock</span>
              <input id="cat-item-stock" name="catalogItemStock" type="number" min={0} value={stockQty} onChange={(e) => setStockQty(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema" />
            </label>
            <label className="block space-y-1 sm:col-span-2" htmlFor="cat-item-image">
              <span className="font-etiqueta text-xs text-suave uppercase">Foto del producto (URL opcional)</span>
              <input id="cat-item-image" name="catalogItemImage" type="url" placeholder="https://... o /media/products/mi-producto.jpg" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema" />
            </label>
          </>
        )}

        <div className="flex items-end">
          <button type="submit" disabled={saving} className="min-h-[44px] w-full cursor-pointer rounded-xl bg-neon-azul px-4 font-display text-lg tracking-wide text-neon-azul-tinta uppercase hover:opacity-90 disabled:opacity-50">
            {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Agregar al catálogo'}
          </button>
        </div>
      </form>

      {feedback && <p className="font-etiqueta text-xs text-acento-texto">{feedback}</p>}

      <CatalogItemList
        title="Servicios activos"
        items={services}
        editingId={editingId}
        onEdit={startEdit}
        onDelete={async (id) => {
          if (editingId === id) resetForm();
          await onDeleteCatalogItem(id);
        }}
      />
      <CatalogItemList
        title="Productos en tienda del cliente"
        items={products}
        editingId={editingId}
        onEdit={startEdit}
        onDelete={async (id) => {
          if (editingId === id) resetForm();
          await onDeleteCatalogItem(id);
        }}
      />
    </div>
  );
}
