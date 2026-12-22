import type { DataSourceMode } from '../../types/index.js';

interface StatusBadgeProps {
  readonly mode: DataSourceMode;
  readonly onResetDemo?: () => void;
}

export function StatusBadge({ mode, onResetDemo }: StatusBadgeProps) {
  if (mode === 'api') return null;
  return (
    <>
      <span className="inline-flex min-h-[44px] shrink-0 items-center gap-2 text-sm font-semibold whitespace-nowrap text-acento-texto">
        <span aria-hidden="true" className="h-2 w-2 rounded-full bg-acento" />
        Datos de muestra
      </span>
      {onResetDemo && (
        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-linea-fuerte bg-panel-2 px-3 font-etiqueta text-xs text-suave uppercase transition-colors hover:border-crema hover:text-crema"
        >
          Reiniciar
        </button>
      )}
    </>
  );
}
