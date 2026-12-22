import type { TimeSlotDto } from '@belleza-ya/shared';
import { isAfternoonIso, type DayOption } from '../services/format.js';

interface EsteticaStepScheduleProps {
  readonly days: readonly DayOption[];
  readonly selectedDate: string;
  readonly onSelectDate: (dateKey: string) => void;
  readonly slots: readonly TimeSlotDto[];
  readonly selectedSlot: TimeSlotDto | null;
  readonly onSelectSlot: (slot: TimeSlotDto) => void;
  readonly loadingSlots: boolean;
  readonly slotsError: string | null;
  readonly specialistName: string;
  readonly onBack: () => void;
  readonly onContinue: () => void;
}

export function EsteticaStepSchedule({
  days,
  selectedDate,
  onSelectDate,
  slots,
  selectedSlot,
  onSelectSlot,
  loadingSlots,
  slotsError,
  specialistName,
  onBack,
  onContinue,
}: EsteticaStepScheduleProps) {
  const freeCount = slots.filter((s) => s.available).length;
  const groups = [
    { key: 'morning', title: 'Mañana', items: slots.filter((s) => !isAfternoonIso(s.startIso)) },
    { key: 'afternoon', title: 'Tarde', items: slots.filter((s) => isAfternoonIso(s.startIso)) },
  ].filter((g) => g.items.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:[scrollbar-width:thin]" role="radiogroup" aria-label="Fecha de la cita">
        {days.map((day) => {
          const active = day.dateKey === selectedDate;
          return (
            <button
              key={day.dateKey}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onSelectDate(day.dateKey)}
              className={`min-h-[54px] min-w-[82px] shrink-0 cursor-pointer rounded-2xl border px-3.5 py-2 text-center transition-colors ${
                active
                  ? 'border-acento bg-acento text-tinta shadow-xs'
                  : 'border-linea bg-panel text-crema hover:border-oro-deco'
              }`}
            >
              <span className="block text-xs font-semibold">{day.shortLabel}</span>
              <span className={`block text-xs ${active ? 'text-tinta/85' : 'text-suave'}`}>
                {day.fullLabel}
              </span>
            </button>
          );
        })}
      </div>

      <div className="space-y-5 rounded-3xl border border-linea bg-panel p-4 shadow-xs sm:p-5">
        {loadingSlots ? (
          <p className="py-6 text-center text-sm text-suave">
            Consultando agenda disponible...
          </p>
        ) : slotsError ? (
          <p role="alert" className="py-6 text-center text-sm text-crema">{slotsError}</p>
        ) : slots.length === 0 || freeCount === 0 ? (
          <p className="py-6 text-center text-sm text-suave">
            No quedan espacios disponibles este día con {specialistName}. Prueba otra fecha arriba.
          </p>
        ) : (
          groups.map((group) => (
            <section key={group.key} className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-suave">
                <h3 className="font-etiqueta tracking-widest uppercase">{group.title}</h3>
                <span className="tabular-nums">
                  {group.items.filter((s) => s.available).length} libres
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {group.items.map((slot) => {
                  const selected = slot.available && selectedSlot?.startIso === slot.startIso;
                  return (
                    <button
                      key={slot.startIso}
                      type="button"
                      disabled={!slot.available}
                      aria-pressed={selected}
                      aria-label={slot.available ? `Elegir ${slot.label}` : `${slot.label} ocupado`}
                      onClick={() => onSelectSlot(slot)}
                      className={`min-h-[44px] rounded-full border px-1.5 text-xs whitespace-nowrap font-medium tabular-nums transition-colors ${
                        !slot.available
                          ? 'cursor-not-allowed border-linea/60 bg-canvas/45 text-suave/50 line-through'
                          : selected
                            ? 'cursor-pointer border-oro-deco bg-panel font-semibold text-acento-texto ring-2 ring-acento shadow-xs'
                            : 'cursor-pointer border-linea bg-canvas/70 text-crema hover:border-oro-deco hover:bg-panel'
                      }`}
                    >
                      {slot.label}
                    </button>
                  );
                })}
              </div>
            </section>
          ))
        )}
      </div>

      <div className="flex items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-linea-fuerte bg-panel px-4 text-xs font-medium text-crema transition-colors hover:border-acento"
        >
          &larr;<span className="sr-only min-[380px]:not-sr-only min-[380px]:ml-1">Tratamiento</span>
        </button>
        <button
          type="button"
          disabled={!selectedSlot}
          onClick={onContinue}
          className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center whitespace-nowrap rounded-full bg-acento px-4 text-[13px] font-semibold text-tinta transition-colors hover:bg-acento-hover disabled:opacity-50 sm:px-5 sm:text-sm"
        >
          {selectedSlot ? `Continuar · ${selectedSlot.label} \u2192` : 'Elige una hora libre'}
        </button>
      </div>
    </div>
  );
}
