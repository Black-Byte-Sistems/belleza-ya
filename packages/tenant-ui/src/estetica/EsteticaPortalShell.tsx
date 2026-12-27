import type { ReactNode } from 'react';
import type { TenantPublicSummary } from '@belleza-ya/shared';
import type { VerticalAppView } from '../hooks/useVerticalRoute.js';
import { getBusinessMonogram } from '../services/format.js';
import type { VerticalCopyPreset } from '../types/index.js';
import { SkipToContentLink } from '../components/shared/SkipToContentLink.js';
import { AtelierDiamondDivider } from './AtelierOrnament.js';

interface EsteticaPortalShellProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary | null;
  readonly currentView?: VerticalAppView | undefined;
  readonly wide?: boolean | undefined;
  readonly children: ReactNode;
}

export function EsteticaPortalShell({
  preset,
  tenant,
  currentView = 'client',
  wide = false,
  children,
}: EsteticaPortalShellProps) {
  const studioName =
    tenant?.businessName ??
    (currentView === 'panel' ? preset.brandTitle : preset.bookingDefaultTitle);
  const monogram = getBusinessMonogram(studioName);
  const logoUrl = tenant?.branding.logoUrl ?? null;
  const subtitle =
    tenant?.branding.tagline ??
    (currentView === 'panel' ? 'Acceso privado de especialistas' : preset.bookingEyebrow);
  const address = tenant?.branding.customFields['direccion'];

  return (
    <div className={`flex min-h-screen flex-col text-crema ${currentView === 'panel' ? 'panel-surface' : 'atelier-shell-bg'}`}>
      <SkipToContentLink className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-acento focus:px-4 focus:py-2 focus:font-etiqueta focus:text-xs focus:font-bold focus:text-tinta" />

      <header className={`mx-auto w-full px-4 pt-6 sm:px-6 sm:pt-8 ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}>
        <div className="flex items-center gap-4">
          <div
            aria-hidden={logoUrl ? undefined : true}
            className="relative flex h-14 w-11 shrink-0 items-center justify-center rounded-full border border-oro-deco/75 bg-panel shadow-xs"
          >
            <span className="pointer-events-none absolute inset-[3px] rounded-full border border-linea-fuerte/80" />
            {logoUrl ? (
              <img
                src={logoUrl}
                alt={`Emblema de ${studioName}`}
                className="h-full w-full rounded-full object-cover p-[3px]"
              />
            ) : (
              <span className="font-display text-lg font-semibold tracking-tight text-acento-texto">
                {monogram}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            {currentView === 'panel' ? (
              <p className="font-display text-3xl leading-[1.08] font-semibold text-crema sm:text-4xl">
                {studioName}
              </p>
            ) : (
              <h1 className="font-display text-3xl leading-[1.08] font-semibold text-crema sm:text-4xl">
                {studioName}
              </h1>
            )}
            <p className="mt-1 text-xs tracking-[0.14em] text-suave uppercase">
              {subtitle}
            </p>
          </div>
        </div>

        <AtelierDiamondDivider className="mt-5" />
      </header>

      <main
        id="main"
        tabIndex={-1}
        className={`mx-auto w-full flex-1 px-4 py-5 sm:px-6 sm:py-7 ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}
      >
        {children}
      </main>

      <footer className={`mt-auto border-t border-linea bg-panel/60 pt-5 ${currentView === 'panel' ? 'pb-24 lg:pb-5' : 'pb-5'}`}>
        <div className={`mx-auto flex flex-col gap-2 px-4 text-xs text-suave sm:flex-row sm:items-center sm:justify-between sm:px-6 ${wide ? 'max-w-6xl' : 'max-w-4xl'}`}>
          <p>
            {tenant ? `${tenant.openDaysLabel} · ${tenant.hoursLabel}` : preset.footerNote}
            {address ? ` · ${address}` : ''}
          </p>
          <a
            href={currentView === 'panel' ? preset.clientRouteHash : preset.adminRouteHash}
            className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-suave transition-colors hover:text-acento-texto"
          >
            {currentView === 'panel' ? (
              <span>&larr; Volver a reservas</span>
            ) : (
              <>
                <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                  <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" stroke="currentColor" strokeWidth="1.3" />
                  <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                <span>Acceso especialistas &rarr;</span>
              </>
            )}
          </a>
        </div>
      </footer>
    </div>
  );
}
