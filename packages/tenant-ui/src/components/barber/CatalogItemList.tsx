import { CatalogItemType, type CatalogItemDto } from '@belleza-ya/shared';
import { resolvePublicAssetUrl } from '../../services/asset-url.js';
import { formatCop } from '../../services/format.js';
import { BTN_QUIET, PANEL_ITEM } from './panel-ui.js';

interface CatalogItemListProps {
  readonly items: readonly CatalogItemDto[];
  readonly onEdit: (item: CatalogItemDto) => void;
}

export function CatalogItemList({ items, onEdit }: CatalogItemListProps) {
  if (items.length === 0) return <p className="text-sm text-suave">Todavía no hay nada aquí.</p>;

  return (
    <ul className="grid gap-2.5 md:grid-cols-2">
      {items.map((item) => (
        <li key={item.id} className={`${PANEL_ITEM} flex items-center gap-3`}>
          {item.itemType === CatalogItemType.PRODUCT && item.imageUrl && (
            <img src={resolvePublicAssetUrl(item.imageUrl)} alt="" className="h-14 w-14 shrink-0 rounded-lg border border-linea object-cover" />
          )}
          <div className="min-w-0 flex-1">
            <p className="leading-snug font-semibold break-words text-crema">{item.name}</p>
            <p className="text-sm text-suave">
              <strong className="text-acento-texto">{formatCop(item.salePriceCents)}</strong>
              {item.itemType === CatalogItemType.SERVICE ? ` · ${item.durationMinutes} min` : ` · quedan ${item.stockQuantity}`}
            </p>
            {item.lowStockAlert && <p className="text-sm font-semibold text-neon-rojo">{item.stockQuantity === 0 ? 'Se acabó' : 'Se está acabando'}</p>}
          </div>
          <button type="button" aria-label={`Editar ${item.name}`} onClick={() => onEdit(item)} className={BTN_QUIET}>Editar</button>
        </li>
      ))}
    </ul>
  );
}
