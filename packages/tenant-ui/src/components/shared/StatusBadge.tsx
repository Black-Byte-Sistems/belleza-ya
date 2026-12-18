import type { DataSourceMode } from '../../types/index.js';

interface StatusBadgeProps {
  readonly mode: DataSourceMode;
  readonly onResetDemo?: () => void;
}

export function StatusBadge({ mode, onResetDemo }: StatusBadgeProps) {
  const isApi = mode === 'api';
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        className={`inline-flex min-h-[44px] shrink-0 whitespace-nowrap items-center gap-2 rounded-full border px-3.5 py-1.5 font-etiqueta text-xs tracking-wider uppercase ${
          isApi
            ? 'border-neon-azul/60 bg-neon-azul/10 text-crema'
            : 'border-acento/50 bg-acento/15 text-acento-texto'
        }`}
      >
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${isApi ? 'bg-neon-azul' : 'bg-acento'}`}
        />
        {isApi ? 'Conectado a API' : 'Modo muestra interactivo'}
      </span>
      {!isApi && onResetDemo && (
        <button
          type="button"
          onClick={onResetDemo}
          className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg border border-linea-fuerte bg-panel-2 px-3 font-etiqueta text-xs tracking-wider text-suave uppercase transition-colors hover:border-crema hover:text-crema"
        >
          Reiniciar muestra
        </button>
      )}
    </div>
  );
}
