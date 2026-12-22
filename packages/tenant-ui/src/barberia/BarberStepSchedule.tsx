import type { TimeSlotDto } from '@belleza-ya/shared';
import { isAfternoonIso, type DayOption } from '../services/format.js';
import type { VerticalCopyPreset } from '../types/index.js';

interface BarberStepScheduleProps {
  readonly preset: VerticalCopyPreset;
  readonly days: readonly DayOption[];
  readonly selectedDate: string;
  readonly onSelectDate: (dateKey: string) => void;
  readonly slots: readonly TimeSlotDto[];
  readonly selectedSlot: TimeSlotDto | null;
  readonly onSelectSlot: (slot: TimeSlotDto) => void;
  readonly loadingSlots: boolean;
  readonly slotsError: string | null;
  readonly onContinue: () => void;
}

export function BarberStepSchedule({
  preset,
  days,
  selectedDate,
  onSelectDate,
  slots,
  selectedSlot,
  onSelectSlot,
  loadingSlots,
  slotsError,
  onContinue,
}: BarberStepScheduleProps) {
  const freeCount = slots.filter((s) => s.available).length;
  const groups = [
    { id: 'morning', label: 'Mañana', items: slots.filter((s) => !isAfternoonIso(s.startIso)) },
    { id: 'afternoon', label: 'Tarde', items: slots.filter((s) => isAfternoonIso(s.startIso)) },
  ].filter((g) => g.items.length > 0);

  return (
    <section className="space-y-5">
      <div className="space-y-2.5">
        <span className="font-etiqueta text-xs tracking-wider text-suave uppercase">Elige el día</span>
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:[scrollbar-width:thin]">
          {days.map((day) => {
            const active = day.dateKey === selectedDate;
            return (
              <button
                key={day.dateKey}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDate(day.dateKey)}
                className={`flex min-h-[48px] shrink-0 cursor-pointer flex-col items-center justify-center rounded-xl border px-3.5 py-2 text-center transition-colors ${
                  active ? 'border-acento bg-acento text-tinta' : 'border-linea bg-panel text-crema hover:border-linea-fuerte'
                }`}
              >
                <span className="text-sm font-semibold leading-tight">{day.shortLabel}</span>
                <span className={`font-etiqueta text-xs ${active ? 'text-tinta/80' : 'text-suave'}`}>
                  {day.fullLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-linea bg-panel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 border-b border-linea pb-3">
          <span className="font-etiqueta text-xs tracking-wider text-suave uppercase">Horarios disponibles</span>
          <span className="font-etiqueta text-xs text-acento-texto">
            {freeCount} {freeCount === 1 ? 'libre' : 'libres'}
          </span>
        </div>

        {loadingSlots ? (
          <p className="rounded-xl border border-linea bg-panel-2 p-4 text-sm text-suave">
            Buscando horas libres sin cruces...
          </p>
        ) : slotsError ? (
          <p role="alert" className="rounded-xl border border-neon-rojo/50 bg-panel-2 p-4 text-sm text-crema">{slotsError}</p>
        ) : slots.length === 0 ? (
          <p className="rounded-xl border border-dashed border-linea-fuerte bg-panel-2 p-4 text-sm text-suave">
            Este {preset.specialistSingular.toLowerCase()} no tiene turno este día. Prueba otra fecha arriba.
          </p>
        ) : (
          <div className="space-y-4">
            {groups.map((group) => (
              <div key={group.id} className="space-y-2">
                <p className="font-etiqueta text-xs tracking-widest text-suave uppercase">{group.label}</p>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                  {group.items.map((slot) => {
                    const selected = selectedSlot?.startIso === slot.startIso && slot.available;
                    return (
                      <button
                        key={slot.startIso}
                        type="button"
                        disabled={!slot.available}
                        aria-pressed={selected}
                        aria-label={slot.available ? `Reservar a las ${slot.label}` : `${slot.label} ocupado`}
                        onClick={() => onSelectSlot(slot)}
                        className={`min-h-[44px] rounded-xl border px-1 py-2 font-etiqueta text-xs whitespace-nowrap tabular-nums transition-colors ${
                          !slot.available
                            ? 'cursor-not-allowed border-linea/50 bg-canvas/50 text-suave/45 line-through'
                            : selected
                              ? 'cursor-pointer border-acento bg-acento font-bold text-tinta'
                              : 'cursor-pointer border-linea-fuerte bg-panel-2 text-crema hover:border-acento'
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            {freeCount === 0 && (
              <p className="text-xs text-acento-texto">
                Agenda llena para este día. Selecciona otro día en la barra superior.
              </p>
            )}
          </div>
        )}
      </div>

      <div className="pt-1">
        <button
          type="button"
          disabled={!selectedSlot}
          onClick={onContinue}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento px-4 font-display text-xl font-black tracking-wide sm:px-6 sm:text-2xl sm:tracking-wider text-tinta uppercase transition-colors hover:bg-acento-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {selectedSlot ? `Revisar turno · ${selectedSlot.label.toUpperCase()} →` : 'Elige una hora libre'}
        </button>
      </div>
    </section>
  );
}
