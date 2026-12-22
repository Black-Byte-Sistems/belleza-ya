import type { CatalogItemDto } from '@belleza-ya/shared';
import { formatCop } from '../services/format.js';

interface BarberStepServiceProps {
  readonly services: readonly CatalogItemDto[];
  readonly selectedServiceId: string;
  readonly onSelectService: (serviceId: string) => void;
  readonly onContinue: () => void;
}

export function BarberStepService({
  services,
  selectedServiceId,
  onSelectService,
  onContinue,
}: BarberStepServiceProps) {
  const selectedService = services.find((s) => s.id === selectedServiceId) ?? null;

  if (services.length === 0) {
    return (
      <section className="rounded-2xl border border-linea bg-panel p-6 text-center">
        <p className="font-display text-3xl text-crema uppercase">Sin servicios publicados</p>
        <p className="mt-1 text-sm text-suave">Este local aún no ha cargado su menú de cortes.</p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-linea bg-panel">
        <div className="flex items-center justify-between border-b border-linea bg-panel-2 px-4 py-2.5">
          <span className="font-etiqueta text-xs tracking-widest text-suave uppercase">Menú de servicios</span>
          <span className="font-etiqueta text-xs text-suave uppercase">{services.length} opciones</span>
        </div>

        <div role="radiogroup" aria-label="Servicios disponibles">
          {services.map((svc) => {
            const active = svc.id === selectedServiceId;
            return (
              <button
                key={svc.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onSelectService(svc.id)}
                className={`flex min-h-[64px] w-full cursor-pointer items-center justify-between gap-3 border-b border-linea px-4 py-3.5 text-left transition-colors last:border-b-0 ${
                  active ? 'bg-panel-2' : 'bg-panel hover:bg-panel-2/60'
                }`}
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={`h-8 w-1 shrink-0 rounded-full transition-colors ${active ? 'bg-acento' : 'bg-transparent'}`}
                  />
                  <span className="min-w-0">
                    <span className="block font-display text-2xl leading-tight break-words tracking-wide text-crema uppercase">
                      {svc.name}
                    </span>
                    <span className="block font-etiqueta text-xs text-suave">
                      {svc.durationMinutes ?? 30} min
                    </span>
                  </span>
                </span>

                <span
                  className={`shrink-0 font-display text-2xl font-black tabular-nums ${
                    active ? 'text-acento-texto' : 'text-crema'
                  }`}
                >
                  {formatCop(svc.salePriceCents)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="pt-1">
        <button
          type="button"
          disabled={!selectedService}
          onClick={onContinue}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento px-4 font-display text-xl font-black tracking-wide sm:px-6 sm:text-2xl sm:tracking-wider text-tinta uppercase transition-colors hover:bg-acento-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {selectedService ? `Continuar · ${formatCop(selectedService.salePriceCents)} →` : 'Elige un servicio'}
        </button>
      </div>
    </section>
  );
}
