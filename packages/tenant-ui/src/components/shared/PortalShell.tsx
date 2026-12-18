import type { ReactNode } from 'react';
import type { VerticalAppView } from '../../hooks/useVerticalRoute.js';
import type { VerticalCopyPreset } from '../../types/index.js';

interface PortalShellProps {
  readonly preset: VerticalCopyPreset;
  readonly currentView: VerticalAppView;
  readonly logoSlot?: ReactNode;
  readonly children: ReactNode;
}

export function PortalShell({ preset, currentView, logoSlot, children }: PortalShellProps) {
  return (
    <div className="flex min-h-screen flex-col bg-canvas text-crema">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-acento focus:px-4 focus:py-2 focus:font-etiqueta focus:text-xs focus:font-bold focus:text-tinta"
      >
        Saltar al contenido
      </a>

      <header className="border-b border-linea bg-canvas/95">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a href={preset.clientRouteHash} className="flex min-h-[44px] items-center gap-2.5">
            {logoSlot ?? (
              <span
                aria-hidden="true"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-acento font-display text-xl font-black text-tinta"
              >
                BY
              </span>
            )}
            <span className="font-display text-2xl leading-none tracking-wide text-crema uppercase">
              {preset.brandTitle}
            </span>
          </a>

          <nav aria-label="Navegación del portal" className="flex items-center gap-2">
            <a
              href={preset.clientRouteHash}
              aria-current={currentView === 'client' ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-xl border px-3.5 font-etiqueta text-xs uppercase transition-colors ${
                currentView === 'client'
                  ? 'border-acento bg-acento font-bold text-tinta'
                  : 'border-linea bg-panel text-crema hover:border-linea-fuerte'
              }`}
            >
              Reservar cita
            </a>
            <a
              href={preset.adminRouteHash}
              aria-current={currentView === 'panel' ? 'page' : undefined}
              className={`inline-flex min-h-[44px] items-center rounded-xl border px-3.5 font-etiqueta text-xs uppercase transition-colors ${
                currentView === 'panel'
                  ? 'border-acento bg-acento font-bold text-tinta'
                  : 'border-linea bg-panel text-crema hover:border-linea-fuerte'
              }`}
            >
              {preset.adminRouteLabel}
            </a>
          </nav>
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-linea bg-panel/60 py-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 text-xs text-suave sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>{preset.footerNote}</p>
          <p className="font-etiqueta">© 2026 Belleza-Ya</p>
        </div>
      </footer>
    </div>
  );
}
