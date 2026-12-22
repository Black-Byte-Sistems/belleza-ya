import type { ReactNode } from 'react';
import type { AuthSessionUser } from '@belleza-ya/shared';
import type { DataSourceMode } from '../../types/index.js';
import { BTN_SECONDARY } from './panel-ui.js';

interface PanelTopBarProps {
  /** Inner screens drop the greeting on phones to leave room for the content. */
  readonly compact: boolean;
  readonly user: AuthSessionUser;
  readonly businessName: string;
  readonly roleLabel: string;
  readonly mode: DataSourceMode;
  readonly roleSwitch: ReactNode;
  readonly onResetDemo: () => void;
  readonly onLogout: () => void;
}

export function PanelTopBar({ compact, user, businessName, roleLabel, mode, roleSwitch, onResetDemo, onLogout }: PanelTopBarProps) {
  return (
    <header className={`space-y-3 ${compact ? 'hidden lg:block' : ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="panel-title font-display text-[34px] leading-none text-crema sm:text-4xl">
            Hola, {user.fullName.trim().split(/\s+/)[0]}
          </h1>
          <p className="mt-1.5 text-sm text-suave">
            {businessName} · {roleLabel}
          </p>
        </div>
        <button type="button" onClick={onLogout} className={`${BTN_SECONDARY} shrink-0`}>
          Salir
        </button>
      </div>

      {mode === 'preview' && (
        <div className="flex flex-wrap items-center gap-x-3 rounded-xl border border-dashed border-linea-fuerte px-3 text-sm text-suave">
          <span className="py-2">Datos de muestra</span>
          <span className="flex gap-3">
            {roleSwitch}
            <button type="button" onClick={onResetDemo} className="min-h-[44px] cursor-pointer font-semibold text-crema underline underline-offset-4">
              Reiniciar
            </button>
          </span>
        </div>
      )}
    </header>
  );
}
