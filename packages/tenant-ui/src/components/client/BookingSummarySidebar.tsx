import type {
  BarberRosterDto,
  CatalogItemDto,
  TenantPublicSummary,
  TimeSlotDto,
} from '@belleza-ya/shared';
import type { ProductBagController } from '../../hooks/useProductBag.js';
import { resolvePublicAssetUrl } from '../../services/asset-url.js';
import { formatCop } from '../../services/format.js';

interface BookingSummarySidebarProps {
  readonly variant: 'barber' | 'estetica';
  readonly tenant: TenantPublicSummary;
  readonly specialist: BarberRosterDto | null;
  readonly service: CatalogItemDto | null;
  readonly dateLabel: string;
  readonly slot: TimeSlotDto | null;
  readonly productsCount: number;
  readonly bagController: ProductBagController;
}

export function BookingSummarySidebar({
  variant,
  tenant,
  specialist,
  service,
  dateLabel,
  slot,
  productsCount,
  bagController,
}: BookingSummarySidebarProps) {
  const { selectedLines, totalCount, totalCents, adjustQty, setDrawerOpen } = bagController;
  const serviceCents = service?.salePriceCents ?? 0;
  const grandTotalCents = serviceCents + totalCents;

  return (
    <aside
      className={`t-side ${variant === 'estetica' ? 'is-estetica' : 'is-barber'}`}
      aria-label="Resumen de tu reserva y productos"
    >
      <div className="t-side-card">
        <div className="t-side-head">
          <span className="t-side-kicker">Resumen en vivo</span>
          <h2 className="t-side-title">{tenant.businessName}</h2>
        </div>

        {specialist && (
          <div className="t-side-person">
            {specialist.avatarUrl ? (
              <img src={resolvePublicAssetUrl(specialist.avatarUrl)} alt={specialist.fullName} className="t-side-avatar" />
            ) : (
              <span className="t-side-avatar t-side-avatar--init" aria-hidden="true">
                {specialist.fullName.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0">
              <span className="t-side-label">Especialista</span>
              <strong className="t-side-val">{specialist.fullName}</strong>
              <span className="t-side-meta">Turno {specialist.shiftStart} – {specialist.shiftEnd}</span>
            </div>
          </div>
        )}

        <dl className="t-side-rows">
          <div>
            <dt>Servicio</dt>
            <dd>
              <strong>{service ? service.name : 'Por elegir'}</strong>
              {service ? <span>{formatCop(service.salePriceCents)}</span> : null}
            </dd>
          </div>
          <div>
            <dt>Horario</dt>
            <dd>
              <strong>{slot ? `${slot.label}` : 'Por elegir'}</strong>
              <span>{dateLabel}</span>
            </dd>
          </div>
        </dl>

        {productsCount > 0 && (
          <div className="t-side-shop">
            <div className="t-side-shop-head">
              <span className="t-side-label">Productos para llevar ({totalCount})</span>
              <button
                type="button"
                className="t-side-open-cat"
                onClick={() => setDrawerOpen(true)}
              >
                {totalCount > 0 ? '+ Añadir más' : '+ Ver catálogo'}
              </button>
            </div>

            {selectedLines.length === 0 ? (
              <p className="t-side-empty">
                ¿Quieres sumar un perfume, gorra, cera o crema? Explora los {productsCount} productos del local sin
                salir de tu cita.
              </p>
            ) : (
              <ul className="t-side-bag-list">
                {selectedLines.map(({ product, qty }) => (
                  <li key={product.id} className="t-side-bag-item">
                    {product.imageUrl ? (
                      <img src={resolvePublicAssetUrl(product.imageUrl)} alt={product.name} className="t-side-thumb" />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="t-side-bag-name">{product.name}</p>
                      <span className="t-side-bag-price">{formatCop(product.salePriceCents * qty)}</span>
                    </div>
                    <div className="t-side-qty">
                      <button type="button" aria-label={`Quitar ${product.name}`} onClick={() => adjustQty(product, -1)}>
                        −
                      </button>
                      <span>{qty}</span>
                      <button
                        type="button"
                        disabled={qty >= product.stockQuantity}
                        aria-label={`Añadir ${product.name}`}
                        onClick={() => adjustQty(product, 1)}
                      >
                        +
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="t-side-total">
          <span>Total estimado</span>
          <strong>{formatCop(grandTotalCents)}</strong>
        </div>
        {totalCount > 0 && (
          <p className="t-side-foot-note">
            Los productos se apartan para entregar y pagar en el local junto a tu cita.
          </p>
        )}
      </div>
    </aside>
  );
}
