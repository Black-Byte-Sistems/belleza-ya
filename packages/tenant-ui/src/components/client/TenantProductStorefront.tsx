import { useMemo, useState } from 'react';
import type { CatalogItemDto, TenantPublicSummary } from '@belleza-ya/shared';
import type { ProductBagController } from '../../hooks/useProductBag.js';
import { resolvePublicAssetUrl } from '../../services/asset-url.js';
import { formatCop, normalizePhone } from '../../services/format.js';
import { classifyProduct, ProductGlyph } from './ProductCategoryGlyph.js';

interface TenantProductStorefrontProps {
  readonly variant: 'barber' | 'estetica';
  readonly tenant: TenantPublicSummary;
  readonly products: readonly CatalogItemDto[];
  readonly bagController: ProductBagController;
  readonly mode?: 'inline' | 'drawer';
  readonly onDoneInDrawer?: () => void;
}

export function TenantProductStorefront({
  variant,
  tenant,
  products,
  bagController,
  mode = 'inline',
  onDoneInDrawer,
}: TenantProductStorefrontProps) {
  const [activeCategory, setActiveCategory] = useState<string>('Todos');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const categories = useMemo(() => {
    const set = new Set<string>(['Todos']);
    products.forEach((p) => set.add(classifyProduct(p.name).label));
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    if (activeCategory === 'Todos') return products;
    return products.filter((p) => classifyProduct(p.name).label === activeCategory);
  }, [products, activeCategory]);

  if (products.length === 0) return null;

  const { bag, selectedLines, totalCount, totalCents, adjustQty, clearBag } = bagController;

  const buildOrderSummary = (): string => {
    const items = selectedLines
      .map((l) => `• ${l.qty}x ${l.product.name} (${formatCop(l.product.salePriceCents * l.qty)})`)
      .join('\n');
    return `Hola ${tenant.businessName}, quiero apartar estos productos de su tienda:\n${items}\nTotal estimado: ${formatCop(totalCents)}`;
  };

  const whatsappDigits = normalizePhone(tenant.nequiQrPhone ?? '');
  const whatsappUrl =
    whatsappDigits.length >= 10 && totalCount > 0
      ? `https://wa.me/57${whatsappDigits.slice(-10)}?text=${encodeURIComponent(buildOrderSummary())}`
      : null;

  const handleCopyFallback = (): void => {
    if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(buildOrderSummary());
    setCopiedNotice(true);
  };

  return (
    <section
      className={`t-shop ${variant === 'estetica' ? 'is-estetica' : 'is-barber'}${mode === 'drawer' ? ' is-drawer' : ''}`}
      aria-labelledby={mode === 'drawer' ? 't-shop-drawer-heading' : 't-shop-heading'}
    >
      <div className="t-shop-head">
        <div>
          <p className="t-shop-eyebrow">Tienda del local · Stock en vivo</p>
          <h2 id={mode === 'drawer' ? 't-shop-drawer-heading' : 't-shop-heading'} className="t-shop-title">
            {variant === 'estetica' ? 'Boutique del estudio' : 'Tienda & vitrina del local'}
          </h2>
          <p className="t-shop-sub">
            {variant === 'estetica'
              ? 'Suma perfumes, cremas, aceites o kits a tu visita o apártalos para recoger hoy.'
              : 'Suma perfumes, gorras, ceras o cremas a tu cita o apártalos directo en el local.'}
          </p>
        </div>

        <div className="t-shop-filters" role="tablist" aria-label="Filtrar productos por categoría">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={activeCategory === cat}
              className={`t-shop-filter${activeCategory === cat ? ' is-active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div className="t-shop-grid">
        {filteredProducts.map((product) => {
          const qty = bag[product.id] ?? 0;
          const soldOut = product.stockQuantity <= 0;
          const meta = classifyProduct(product.name);
          return (
            <article key={product.id} className={`t-shop-card${qty > 0 ? ' is-selected' : ''}`}>
              <div className="t-shop-media">
                {product.imageUrl ? (
                  <img
                    src={resolvePublicAssetUrl(product.imageUrl)}
                    alt={product.name}
                    loading="lazy"
                    className="t-shop-img"
                  />
                ) : (
                  <div className="t-shop-placeholder" aria-hidden="true">
                    <ProductGlyph kind={meta.icon} />
                    <span>{meta.label}</span>
                  </div>
                )}

                <span className="t-shop-cat-pill">{meta.label}</span>
                <span className={`t-shop-stock-pill${soldOut ? ' is-out' : product.lowStockAlert ? ' is-low' : ''}`}>
                  {soldOut
                    ? 'Agotado'
                    : product.lowStockAlert
                      ? `Últimas ${product.stockQuantity}`
                      : `${product.stockQuantity} disp.`}
                </span>
              </div>

              <div className="t-shop-body">
                <h3 className="t-shop-name">{product.name}</h3>
                <div className="t-shop-foot">
                  <strong className="t-shop-price">{formatCop(product.salePriceCents)}</strong>
                  {qty === 0 ? (
                    <button
                      type="button"
                      disabled={soldOut}
                      className="t-shop-add"
                      onClick={() => {
                        setCopiedNotice(false);
                        adjustQty(product, 1);
                      }}
                    >
                      {soldOut ? 'Sin stock' : '+ Añadir'}
                    </button>
                  ) : (
                    <div className="t-shop-qty" aria-label={`Cantidad de ${product.name}`}>
                      <button type="button" aria-label={`Quitar uno de ${product.name}`} onClick={() => adjustQty(product, -1)}>
                        −
                      </button>
                      <span>{qty}</span>
                      <button
                        type="button"
                        disabled={qty >= product.stockQuantity}
                        aria-label={`Sumar uno de ${product.name}`}
                        onClick={() => adjustQty(product, 1)}
                      >
                        +
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {totalCount > 0 && (
        <div className="t-shop-bag" role="region" aria-live="polite" aria-label="Bolsa de productos">
          <div>
            <span className="t-shop-bag-kicker">
              {totalCount} {totalCount === 1 ? 'producto en tu bolsa' : 'productos en tu bolsa'}
            </span>
            <strong className="t-shop-bag-total">{formatCop(totalCents)}</strong>
          </div>

          <div className="t-shop-bag-actions">
            <button type="button" className="t-shop-clear" onClick={clearBag}>
              Vaciar
            </button>
            {mode === 'drawer' && onDoneInDrawer ? (
              <button type="button" className="t-shop-order" onClick={onDoneInDrawer}>
                Listo · Volver a mi cita ✓
              </button>
            ) : whatsappUrl ? (
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="t-shop-order">
                Apartar por WhatsApp →
              </a>
            ) : (
              <button type="button" className="t-shop-order" onClick={handleCopyFallback}>
                {copiedNotice ? 'Pedido copiado ✓' : 'Copiar pedido →'}
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
