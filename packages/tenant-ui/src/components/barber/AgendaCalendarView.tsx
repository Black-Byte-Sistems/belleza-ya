import { useMemo, useState } from 'react';
import { AppointmentStatus, type AppointmentDto } from '@belleza-ya/shared';
import {
  buildMonthGrid,
  CALENDAR_WEEKDAY_HEADERS,
  formatMonthTitle,
  parseDateKeyParts,
  shiftDateKey,
} from '../../services/calendar-grid.js';
import { toLocalDateKey } from '../../services/format.js';

interface DayActivityCounts {
  readonly open: number;
  readonly completed: number;
  readonly total: number;
}

interface AgendaCalendarViewProps {
  readonly appointments: readonly AppointmentDto[];
  readonly selectedDateKey: string;
  readonly todayKey: string;
  readonly onSelectDate: (dateKey: string) => void;
}

export function AgendaCalendarView({
  appointments,
  selectedDateKey,
  todayKey,
  onSelectDate,
}: AgendaCalendarViewProps) {
  const initial = parseDateKeyParts(selectedDateKey);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.monthIndex);

  const activityByDate = useMemo(() => {
    const map = new Map<string, DayActivityCounts>();
    for (const appt of appointments) {
      if (appt.status === AppointmentStatus.CANCELLED) continue;
      const key = toLocalDateKey(new Date(appt.startIso));
      const prev = map.get(key) ?? { open: 0, completed: 0, total: 0 };
      const isOpen =
        appt.status === AppointmentStatus.PENDING || appt.status === AppointmentStatus.CONFIRMED;
      map.set(key, {
        open: prev.open + (isOpen ? 1 : 0),
        completed: prev.completed + (appt.status === AppointmentStatus.COMPLETED ? 1 : 0),
        total: prev.total + 1,
      });
    }
    return map;
  }, [appointments]);

  const cells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const shiftMonth = (delta: number): void => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpTo = (dateKey: string): void => {
    const parts = parseDateKeyParts(dateKey);
    setViewYear(parts.year);
    setViewMonth(parts.monthIndex);
    onSelectDate(dateKey);
  };

  return (
    <div className="space-y-3 rounded-2xl border border-linea bg-panel-2 p-3.5 sm:p-4">
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Mes anterior"
            onClick={() => shiftMonth(-1)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-linea-fuerte bg-panel text-sm text-crema hover:border-acento"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="Mes siguiente"
            onClick={() => shiftMonth(1)}
            className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-linea-fuerte bg-panel text-sm text-crema hover:border-acento"
          >
            ›
          </button>
        </div>

        <h3 className="min-w-0 text-center font-etiqueta text-[11px] min-[360px]:text-xs font-bold text-crema uppercase sm:tracking-wider">
          {formatMonthTitle(viewYear, viewMonth)}
        </h3>

        <button
          type="button"
          onClick={() => jumpTo(todayKey)}
          className="min-h-[42px] cursor-pointer rounded-lg border border-acento/55 bg-acento/12 px-2.5 font-etiqueta text-xs font-bold text-acento-texto uppercase hover:bg-acento hover:text-tinta"
        >
          Hoy
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {CALENDAR_WEEKDAY_HEADERS.map((wd) => (
          <span key={wd} className="py-1 font-etiqueta text-xs tracking-wider text-suave uppercase">
            {wd}
          </span>
        ))}

        {cells.map((cell) => {
          const stats = activityByDate.get(cell.dateKey);
          const isSelected = cell.dateKey === selectedDateKey;
          const isToday = cell.dateKey === todayKey;
          const isPast = cell.dateKey < todayKey;

          return (
            <button
              key={cell.dateKey}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${cell.dateKey}${stats ? `, ${stats.total} citas` : ''}`}
              onClick={() => jumpTo(cell.dateKey)}
              className={`relative flex min-h-[46px] cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border p-1 transition-colors ${
                isSelected
                  ? 'border-acento bg-acento text-tinta shadow-xs'
                  : isToday
                    ? 'border-acento/70 bg-acento/12 text-crema'
                    : cell.inCurrentMonth
                      ? 'border-linea/60 bg-panel text-crema hover:border-linea-fuerte'
                      : 'border-transparent bg-transparent text-suave/40 hover:border-linea/40'
              } ${isPast && !isSelected && !stats ? 'opacity-65' : ''}`}
            >
              <span className="font-etiqueta text-xs font-semibold tabular-nums">{cell.dayNumber}</span>
              {stats ? (
                <span className="flex items-center gap-0.5">
                  {stats.open > 0 && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-tinta' : 'bg-acento'}`}
                    />
                  )}
                  {stats.completed > 0 && (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${isSelected ? 'bg-tinta/70' : 'bg-neon-azul'}`}
                    />
                  )}
                  <span
                    className={`font-etiqueta text-[11px] leading-none tabular-nums ${
                      isSelected ? 'font-bold text-tinta' : 'text-suave'
                    }`}
                  >
                    {stats.total}
                  </span>
                </span>
              ) : (
                <span className="h-1.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-linea/70 pt-2.5 text-xs text-suave">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-acento" /> Activas
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-neon-azul" /> Historial
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {[
            { label: 'Ayer', key: shiftDateKey(todayKey, -1) },
            { label: 'Mañana', key: shiftDateKey(todayKey, 1) },
          ].map((quick) => (
            <button
              key={quick.label}
              type="button"
              onClick={() => jumpTo(quick.key)}
              className="min-h-[42px] cursor-pointer rounded-lg border border-linea px-3 font-etiqueta text-xs uppercase hover:border-acento hover:text-crema"
            >
              {quick.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
