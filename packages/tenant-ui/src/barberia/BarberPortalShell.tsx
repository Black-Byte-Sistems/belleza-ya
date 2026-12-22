import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { VerticalAppView } from '../hooks/useVerticalRoute.js';
import { getBusinessMonogram } from '../services/format.js';
import type { VerticalCopyPreset } from '../types/index.js';
import { SkipToContentLink } from '../components/shared/SkipToContentLink.js';

interface ShellBrandState {
  readonly businessName: string | null;
  readonly logoUrl: string | null;
}

const ShellBrandSetterContext = createContext<((brand: ShellBrandState) => void) | null>(null);

export function useSyncBarberShellBrand(businessName: string | null, logoUrl: string | null): void {
  const setBrand = useContext(ShellBrandSetterContext);
  useEffect(() => {
    if (!setBrand) return;
    setBrand({ businessName, logoUrl });
    return () => setBrand({ businessName: null, logoUrl: null });
  }, [setBrand, businessName, logoUrl]);
}

interface BarberPortalShellProps {
  readonly preset: VerticalCopyPreset;
  readonly currentView: VerticalAppView;
  readonly businessName?: string | null | undefined;
  readonly logoUrl?: string | null | undefined;
  readonly children: ReactNode;
}

export function BarberPortalShell({
  preset,
  currentView,
  businessName,
  logoUrl,
  children,
}: BarberPortalShellProps) {
  const [clientBrand, setClientBrand] = useState<ShellBrandState>({ businessName: null, logoUrl: null });
  const activeName = currentView === 'client' ? (businessName ?? clientBrand.businessName) : businessName;
  const activeLogo = currentView === 'client' ? (logoUrl ?? clientBrand.logoUrl) : logoUrl;
  const displayTitle = activeName?.trim() || preset.brandTitle;
  const monogram = getBusinessMonogram(displayTitle);

  return (
    <ShellBrandSetterContext.Provider value={setClientBrand}>
      <div className={`flex min-h-screen flex-col text-crema ${currentView === 'panel' ? 'panel-surface' : 'street-concrete-bg'}`}>
        <SkipToContentLink className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-acento focus:px-4 focus:py-2 focus:font-etiqueta focus:text-xs focus:font-bold focus:text-tinta" />

        <header className="border-b border-linea bg-canvas/90 backdrop-blur-sm">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <a href={preset.clientRouteHash} className="flex min-h-[44px] min-w-0 items-center gap-2.5">
              {activeLogo ? (
                <img
                  src={activeLogo}
                  alt={`Logo ${displayTitle}`}
                  className="street-chamfer h-9 w-9 shrink-0 border border-linea-fuerte object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="street-chamfer flex h-9 w-9 shrink-0 items-center justify-center bg-acento font-display text-xl font-black tracking-wider text-tinta"
                >
                  {monogram}
                </span>
              )}
              <span className="line-clamp-2 font-display text-[22px] leading-[1.02] tracking-wide text-balance text-crema uppercase sm:text-[26px]">
                {displayTitle}
              </span>
            </a>

            {currentView === 'panel' ? (
              <a
                href={preset.clientRouteHash}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border border-linea-fuerte bg-panel px-3.5 font-etiqueta text-xs text-crema uppercase transition-colors hover:border-acento"
              >
                ← Reservas
              </a>
            ) : (
              <span className="hidden min-h-[44px] shrink-0 items-center gap-2 font-etiqueta text-xs text-suave sm:inline-flex">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-acento" />
                Agenda online
              </span>
            )}
          </div>
        </header>

        <div className="flex-1">{children}</div>

        <footer className={`border-t border-linea bg-panel/60 pt-5 ${currentView === 'panel' ? 'pb-24 lg:pb-5' : 'pb-5'}`}>
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-suave sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>{preset.footerNote}</p>
            {currentView === 'panel' ? (
              <a
                href={preset.clientRouteHash}
                className="inline-flex min-h-[44px] items-center font-etiqueta text-xs text-suave transition-colors hover:text-crema"
              >
                ← Volver a reservas
              </a>
            ) : (
              <a
                href={preset.adminRouteHash}
                className="inline-flex min-h-[44px] items-center gap-1.5 font-etiqueta text-xs text-suave transition-colors hover:text-crema"
              >
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-3.5 w-3.5" aria-hidden="true">
                  <rect x="4" y="9" width="12" height="8" rx="2" />
                  <path d="M7 9V6a3 3 0 0 1 6 0v3" />
                </svg>
                Acceso equipo →
              </a>
            )}
          </div>
        </footer>
      </div>
    </ShellBrandSetterContext.Provider>
  );
}
