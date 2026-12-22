import { CatalogItemType, type CatalogItemDto } from '@belleza-ya/shared';
import { resolvePublicAssetUrl } from '../../services/asset-url.js';
import { formatCop } from '../../services/format.js';
import { ConfirmDeleteButton } from './ConfirmDeleteButton.js';

interface CatalogItemListProps {
  readonly title: string;
  readonly items: readonly CatalogItemDto[];
  readonly editingId: string | null;
  readonly onEdit: (item: CatalogItemDto) => void;
  readonly onDelete: (itemId: string) => Promise<void>;
}

export function CatalogItemList({ title, items, editingId, onEdit, onDelete }: CatalogItemListProps) {
  if (items.length === 0) return null;

  return (
    <div className="space-y-2 border-t border-linea/60 pt-3">
      <p className="font-etiqueta text-xs text-suave uppercase">{title}</p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {items.map((item) => {
          const isService = item.itemType === CatalogItemType.SERVICE;
          return (
            <div
              key={item.id}
              className={`flex flex-wrap items-center justify-between gap-2.5 rounded-xl border p-2.5 ${
                editingId === item.id ? 'border-acento bg-acento/10' : 'border-linea bg-panel'
              }`}
            >
              <div className="flex min-w-0 flex-[1_1_9rem] items-center gap-2.5">
                {!isService && item.imageUrl && (
                  <img
                    src={resolvePublicAssetUrl(item.imageUrl)}
                    alt={item.name}
                    className="h-10 w-10 shrink-0 rounded-lg border border-linea object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm leading-snug font-semibold break-words text-crema">{item.name}</p>
                  <p className="font-etiqueta text-xs text-suave">
                    <strong className="text-acento-texto">{formatCop(item.salePriceCents)}</strong>{' '}
                    {isService ? (
                      <span>· {item.durationMinutes} min</span>
                    ) : (
                      <em className={`not-italic ${item.lowStockAlert ? 'text-neon-rojo' : 'text-suave'}`}>
                        · {item.stockQuantity} u.
                      </em>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="min-h-[42px] cursor-pointer rounded-lg border border-linea-fuerte bg-panel-2 px-2.5 font-etiqueta text-xs text-crema uppercase hover:border-acento"
                >
                  Editar
                </button>
                <ConfirmDeleteButton itemLabel={item.name} onConfirm={() => onDelete(item.id)} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
