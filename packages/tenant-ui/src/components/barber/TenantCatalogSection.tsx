import { useState } from 'react';
import {
  CatalogItemType,
  type CatalogItemDto,
  type CreateCatalogItemPayload,
  type UpdateCatalogItemPayload,
} from '@belleza-ya/shared';
import { usePanelForm } from '../../hooks/usePanelForm.js';
import { CatalogItemForm } from './CatalogItemForm.js';
import { CatalogItemList } from './CatalogItemList.js';
import { BTN_PRIMARY, choiceClass } from './panel-ui.js';
import { PanelHeading } from './PanelHeading.js';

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
  const form = usePanelForm();
  const [itemType, setItemType] = useState<CatalogItemType>(CatalogItemType.SERVICE);
  const [editing, setEditing] = useState<CatalogItemDto | null>(null);
  const isService = itemType === CatalogItemType.SERVICE;

  const openForm = (item: CatalogItemDto | null): void => {
    setEditing(item);
    form.open(item?.id);
  };

  return (
    <section className="space-y-4" aria-label="Servicios y productos">
      <PanelHeading
        title="Servicios y productos"
        hint="Es lo que ven tus clientes al reservar."
        action={!form.isOpen && (
          <button type="button" onClick={() => openForm(null)} className={BTN_PRIMARY}>
            {isService ? 'Agregar servicio' : 'Agregar producto'}
          </button>
        )}
      />

      <div role="group" aria-label="Qué quieres ver" className="flex gap-2">
        {([
          [CatalogItemType.SERVICE, 'Servicios', services.length],
          [CatalogItemType.PRODUCT, 'Productos', products.length],
        ] as const).map(([type, label, count]) => (
          <button
            key={type}
            type="button"
            aria-pressed={itemType === type}
            onClick={() => {
              setItemType(type);
              form.close();
            }}
            className={`${choiceClass(itemType === type)} flex-1 sm:flex-none`}
          >
            {label} ({count})
          </button>
        ))}
      </div>

      {form.isOpen && (
        <CatalogItemForm
          key={editing?.id ?? 'new'}
          formRef={form.formRef}
          itemType={itemType}
          editing={editing}
          onCreate={onCreateCatalogItem}
          onUpdate={onUpdateCatalogItem}
          onDelete={onDeleteCatalogItem}
          onClose={form.close}
        />
      )}

      <CatalogItemList items={isService ? services : products} onEdit={openForm} />
    </section>
  );
}
