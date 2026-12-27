import type { CatalogItemDto } from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';

interface CheckoutExtrasAndTipProps {
  readonly products: readonly CatalogItemDto[];
  /** The client set products aside when booking, so the list opens with them already counted. */
  readonly hasReserved: boolean;
  readonly quantities: Readonly<Record<string, number>>;
  readonly tipCents: number;
  readonly onAdjustQty: (item: CatalogItemDto, delta: number) => void;
  readonly onChangeTip: (tipCents: number) => void;
}

const TIP_PRESETS = [0, 3000_00, 5000_00, 10000_00];

export function CheckoutExtrasAndTip({
  products,
  hasReserved,
  quantities,
  tipCents,
  onAdjustQty,
  onChangeTip,
}: CheckoutExtrasAndTipProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-base font-semibold text-crema">¿Dejó propina?</p>
        <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-4">
          {TIP_PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={tipCents === preset}
              onClick={() => onChangeTip(preset)}
              className={`min-h-[44px] cursor-pointer rounded-xl border text-sm font-semibold ${
                tipCents === preset ? 'border-acento bg-acento text-tinta' : 'border-linea bg-panel-2 text-crema'
              }`}
            >
              {preset === 0 ? 'No' : formatCop(preset)}
            </button>
          ))}
        </div>
      </div>

      {products.length > 0 && (
        <details open={hasReserved} className="rounded-xl border border-linea px-3.5">
          <summary className="min-h-[48px] cursor-pointer content-center text-base font-semibold text-crema">{hasReserved ? 'Productos que se lleva' : '¿Llevó algún producto?'}</summary>
          <div className="space-y-2 pb-3.5">
            {products.map((p) => {
              const qty = quantities[p.id] ?? 0;
              return (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-linea bg-panel-2 px-3 py-2">
                  <div className="min-w-0 flex-[1_1_9rem]">
                    <p className="text-sm leading-snug font-semibold break-words text-crema">{p.name}</p>
                    <p className="text-sm text-suave">
                      {formatCop(p.salePriceCents)} · quedan {p.stockQuantity}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAdjustQty(p, -1)}
                      aria-label={`Quitar ${p.name}`}
                      className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-linea-fuerte bg-panel font-bold text-crema"
                    >
                      −
                    </button>
                    <span className="w-6 text-center font-etiqueta text-sm text-crema">{qty}</span>
                    <button
                      type="button"
                      disabled={qty >= p.stockQuantity}
                      onClick={() => onAdjustQty(p, 1)}
                      aria-label={`Agregar ${p.name}`}
                      className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg border border-linea-fuerte bg-panel font-bold text-crema disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </details>
      )}
    </div>
  );
}
