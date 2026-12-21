import { useState } from 'react';
import type { TenantPublicSummary } from '@belleza-ya/shared';
import { buildTenantBioUrl } from '../../services/tenant-links.js';

interface TenantShareLinkCardProps {
  readonly tenant: TenantPublicSummary;
}

export function TenantShareLinkCard({ tenant }: TenantShareLinkCardProps) {
  const [copied, setCopied] = useState(false);
  const bioUrl = buildTenantBioUrl(tenant.slug, tenant.vertical);

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(bioUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      /* fallback no-op */
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-linea-fuerte bg-panel-2 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <span className="block font-etiqueta text-[11px] tracking-wider text-acento-texto uppercase">
          Tu enlace único para Instagram y WhatsApp
        </span>
        <p className="truncate font-etiqueta text-xs text-crema">{bioUrl}</p>
        <p className="text-xs text-suave">
          Abre solo tu negocio aislado. Nunca muestra competidores ni directorios públicos.
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="min-h-[44px] cursor-pointer rounded-xl bg-acento px-4 font-etiqueta text-xs font-bold text-tinta uppercase transition-colors hover:bg-acento-hover"
        >
          {copied ? '¡Copiado!' : 'Copiar link'}
        </button>
        <a
          href={bioUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center rounded-xl border border-linea-fuerte bg-panel px-3.5 font-etiqueta text-xs text-crema uppercase hover:border-acento"
        >
          Probar →
        </a>
      </div>
    </div>
  );
}
