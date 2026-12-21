import type { BarberRosterDto, CatalogItemDto, TimeSlotDto } from '@belleza-ya/shared';
import { formatCop } from '../services/format.js';
import type { BookingStep } from '../types/index.js';

interface BarberStepHeaderProps {
  readonly step: BookingStep;
  readonly selectedBarber: BarberRosterDto | null;
  readonly selectedService: CatalogItemDto | null;
  readonly selectedDateLabel: string;
  readonly selectedSlot: TimeSlotDto | null;
  readonly onGoToStep: (step: BookingStep) => void;
}

const STEP_LABELS: Record<BookingStep, string> = {
  1: 'Elige tu barbero',
  2: 'Elige tu servicio',
  3: 'Día y hora',
  4: 'Tu turno',
};

export function BarberStepHeader({
  step,
  selectedBarber,
  selectedService,
  selectedDateLabel,
  selectedSlot,
  onGoToStep,
}: BarberStepHeaderProps) {
  const barberShort = selectedBarber?.fullName.trim().split(/\s+/)[0] ?? '';

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="font-etiqueta text-xs tracking-wider text-suave uppercase">
          Paso <span className="font-bold text-acento-texto">{step}/4</span> · {STEP_LABELS[step]}
        </p>
        {step > 1 && (
          <button
            type="button"
            onClick={() => onGoToStep((step - 1) as BookingStep)}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center rounded-lg border border-linea bg-panel px-3 font-etiqueta text-[11px] text-suave uppercase transition-colors hover:border-linea-fuerte hover:text-crema"
          >
            ← Atrás
          </button>
        )}
      </div>

      <div
        className="h-1 w-full overflow-hidden rounded-full bg-linea"
        role="progressbar"
        aria-label="Progreso de la reserva"
        aria-valuenow={step}
        aria-valuemin={1}
        aria-valuemax={4}
      >
        <div
          className="h-full rounded-full bg-acento transition-[width] duration-300 ease-out"
          style={{ width: `${step * 25}%` }}
        />
      </div>

      {step > 1 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {selectedBarber && (
            <button
              type="button"
              onClick={() => onGoToStep(1)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-linea bg-panel px-3 font-etiqueta text-crema transition-colors hover:border-acento"
            >
              <span>{barberShort}</span>
              <span className="text-acento-texto uppercase">Cambiar</span>
            </button>
          )}

          {step >= 3 && selectedService && (
            <button
              type="button"
              onClick={() => onGoToStep(2)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-linea bg-panel px-3 font-etiqueta text-crema transition-colors hover:border-acento"
            >
              <span className="max-w-[160px] truncate">{selectedService.name}</span>
              <span className="text-suave tabular-nums">{formatCop(selectedService.salePriceCents)}</span>
              <span className="text-acento-texto uppercase">Cambiar</span>
            </button>
          )}

          {step === 4 && selectedSlot && (
            <button
              type="button"
              onClick={() => onGoToStep(3)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-linea bg-panel px-3 font-etiqueta text-crema transition-colors hover:border-acento"
            >
              <span>{selectedDateLabel} · {selectedSlot.label}</span>
              <span className="text-acento-texto uppercase">Cambiar</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
