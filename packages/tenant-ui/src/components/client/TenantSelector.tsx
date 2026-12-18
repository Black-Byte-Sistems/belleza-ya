import type { TenantPublicSummary } from '@belleza-ya/shared';
import type { VerticalCopyPreset } from '../../types/index.js';

interface TenantSelectorProps {
  readonly preset: VerticalCopyPreset;
  readonly tenants: readonly TenantPublicSummary[];
  readonly selectedSlug: string;
  readonly onSelectTenant: (slug: string) => void;
}

export function TenantSelector({ preset, tenants, selectedSlug, onSelectTenant }: TenantSelectorProps) {
  return (
    <section
      className="rounded-2xl border border-linea bg-panel p-4 sm:p-5"
      aria-label={`Elegir ${preset.businessSingular}`}
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <span className="font-etiqueta text-xs tracking-widest text-neon-azul uppercase">
          Enlace multi-tenant · {preset.businessSingular}
        </span>
        <span className="font-etiqueta text-xs text-suave">#/b/{selectedSlug}</span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {tenants.map((tenant) => {
          const active = tenant.slug === selectedSlug;
          return (
            <button
              key={tenant.id}
              type="button"
              aria-pressed={active}
              onClick={() => onSelectTenant(tenant.slug)}
              className={`flex min-h-[44px] cursor-pointer flex-col items-start justify-between gap-1.5 rounded-xl border p-3.5 text-left transition-colors ${
                active
                  ? 'border-acento bg-acento/12 text-crema'
                  : 'border-linea bg-panel-2 text-suave hover:border-linea-fuerte hover:text-crema'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <strong className="font-display text-2xl leading-none tracking-wide text-crema uppercase">
                  {tenant.businessName}
                </strong>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 font-etiqueta text-[11px] uppercase ${
                    tenant.acceptsWompi ? 'bg-neon-azul/15 text-neon-azul' : 'bg-panel text-suave'
                  }`}
                >
                  {tenant.acceptsWompi ? 'Efectivo · Nequi · Wompi' : 'Efectivo · Nequi'}
                </span>
              </div>
              {tenant.branding.tagline && (
                <span className="text-xs text-suave">{tenant.branding.tagline}</span>
              )}
              <span className="font-etiqueta text-[11px] text-suave">
                {tenant.openDaysLabel} · {tenant.hoursLabel}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
