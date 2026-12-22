import type { CatalogItemDto } from '@belleza-ya/shared';
import { formatCop } from '../services/format.js';

interface EsteticaStepServiceProps {
  readonly services: readonly CatalogItemDto[];
  readonly selectedId: string;
  readonly customFields: Readonly<Record<string, string>>;
  readonly onSelect: (id: string) => void;
  readonly onBack: () => void;
  readonly onContinue: () => void;
}

export function EsteticaStepService({
  services,
  selectedId,
  customFields,
  onSelect,
  onBack,
  onContinue,
}: EsteticaStepServiceProps) {
  const selected = services.find((s) => s.id === selectedId) ?? services[0] ?? null;
  const notes = Object.entries(customFields).filter(([key]) => key !== 'direccion');

  return (
    <div className="space-y-4">
      {notes.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {notes.map(([key, val]) => (
            <span
              key={key}
              className="inline-flex items-center gap-1.5 rounded-full border border-oro-deco/50 bg-panel px-3 py-1 text-xs text-suave"
            >
              <span aria-hidden="true" className="text-xs text-oro-deco">◆</span>
              <span>{val}</span>
            </span>
          ))}
        </div>
      )}

      {services.length === 0 ? (
        <div className="atelier-card-deco rounded-3xl p-6 text-center text-sm text-suave">
          Este estudio aún no tiene tratamientos publicados.
        </div>
      ) : (
        <div className="rounded-3xl border border-linea bg-panel p-2.5 shadow-xs sm:p-3.5" role="radiogroup" aria-label="Tratamientos disponibles">
          {services.map((service) => {
            const active = service.id === selected?.id;
            const duration = service.durationMinutes ?? 45;
            return (
              <button
                key={service.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelect(service.id)}
                className={`flex min-h-[68px] w-full cursor-pointer items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors ${
                  active
                    ? 'my-1 rounded-2xl border border-linea-fuerte bg-panel shadow-xs ring-1 ring-oro-deco/50'
                    : 'border-b border-linea/80 last:border-b-0 hover:bg-panel-2/40'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] leading-snug font-medium text-crema">
                    {service.name}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-suave tabular-nums">
                    <span>{duration} min</span>
                    <span aria-hidden="true" className="text-[9px] text-oro-deco">◆</span>
                    <span className="font-semibold text-crema">{formatCop(service.salePriceCents)}</span>
                  </p>
                </div>

                <span
                  aria-hidden="true"
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    active
                      ? 'border-acento bg-acento text-tinta'
                      : 'border-linea-fuerte/80 bg-transparent text-transparent'
                  }`}
                >
                  <svg viewBox="0 0 16 16" fill="none" className="h-3.5 w-3.5">
                    <path
                      d="M3.5 8.5L6.5 11.5L12.5 4.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2.5 rounded-full border border-linea bg-canvas/95 p-1.5 shadow-sm">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-linea-fuerte bg-panel px-4 text-xs font-medium text-crema transition-colors hover:border-acento"
        >
          &larr;<span className="sr-only min-[380px]:not-sr-only min-[380px]:ml-1">Especialista</span>
        </button>
        <button
          type="button"
          disabled={!selected}
          onClick={onContinue}
          className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-full bg-acento px-4 text-[13px] font-semibold text-tinta tabular-nums transition-colors hover:bg-acento-hover disabled:opacity-50 sm:px-5 sm:text-sm"
        >
          {selected
            ? `Continuar · ${formatCop(selected.salePriceCents)} \u2192`
            : 'Elige un tratamiento'}
        </button>
      </div>
    </div>
  );
}
