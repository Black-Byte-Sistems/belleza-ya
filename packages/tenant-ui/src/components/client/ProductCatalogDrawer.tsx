import { useEffect } from 'react';
import type { CatalogItemDto, TenantPublicSummary } from '@belleza-ya/shared';
import type { ProductBagController } from '../../hooks/useProductBag.js';
import { TenantProductStorefront } from './TenantProductStorefront.js';

interface ProductCatalogDrawerProps {
  readonly open: boolean;
  readonly variant: 'barber' | 'estetica';
  readonly tenant: TenantPublicSummary;
  readonly products: readonly CatalogItemDto[];
  readonly bagController: ProductBagController;
  readonly onClose: () => void;
}

export function ProductCatalogDrawer({
  open,
  variant,
  tenant,
  products,
  bagController,
  onClose,
}: ProductCatalogDrawerProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (ev: KeyboardEvent): void => {
      if (ev.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`t-drawer-backdrop ${variant === 'estetica' ? 'is-estetica' : 'is-barber'}`}
      role="dialog"
      aria-modal="true"
      aria-label={`Catálogo de productos de ${tenant.businessName}`}
      onClick={(ev) => {
        if (ev.target === ev.currentTarget) onClose();
      }}
    >
      <div className="t-drawer-sheet">
        <div className="t-drawer-bar">
          <div>
            <span className="t-drawer-kicker">{tenant.businessName}</span>
            <p className="t-drawer-note">Añade productos sin perder el avance de tu cita</p>
          </div>
          <button type="button" className="t-drawer-close" onClick={onClose} aria-label="Cerrar catálogo">
            Cerrar ✕
          </button>
        </div>

        <div className="t-drawer-body">
          <TenantProductStorefront
            variant={variant}
            tenant={tenant}
            products={products}
            bagController={bagController}
            mode="drawer"
            onDoneInDrawer={onClose}
          />
        </div>
      </div>
    </div>
  );
}
