import { useState } from 'react';
import type { TenantPublicSummary } from '@belleza-ya/shared';
import { buildTenantBioUrl } from '../../services/tenant-links.js';
import { BTN_PRIMARY, BTN_SECONDARY } from './panel-ui.js';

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
    <div className="flex flex-col gap-3 rounded-2xl border border-linea bg-panel p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-1">
        <h3 className="text-base font-semibold text-crema">Tu enlace para recibir reservas</h3>
        <p className="break-all text-sm text-acento-texto">{bioUrl}</p>
        <p className="text-sm text-suave">Ponlo en tu Instagram y en WhatsApp. Solo muestra tu negocio.</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className={BTN_PRIMARY}
        >
          {copied ? '¡Copiado!' : 'Copiar enlace'}
        </button>
        <a
          href={bioUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={BTN_SECONDARY}
        >
          Abrir
        </a>
      </div>
    </div>
  );
}
