import { useState } from 'react';
import { AppointmentStatus, type AppointmentDto } from '@belleza-ya/shared';
import {
  buildWeek,
  CALENDAR_WEEKDAY_HEADERS,
  formatMonthTitle,
  parseDateKeyParts,
  shiftDateKey,
} from '../../services/calendar-grid.js';
import { toLocalDateKey } from '../../services/format.js';
import { AgendaCalendarView } from './AgendaCalendarView.js';
import { BTN_SECONDARY } from './panel-ui.js';

interface AgendaWeekStripProps {
  readonly appointments: readonly AppointmentDto[];
  readonly selectedDateKey: string;
  readonly todayKey: string;
  readonly onSelectDate: (dateKey: string) => void;
}

const ARROW_CLASS =
  'flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-linea-fuerte bg-panel text-xl text-crema hover:border-acento';

export function AgendaWeekStrip({ appointments, selectedDateKey, todayKey, onSelectDate }: AgendaWeekStripProps) {
  const [monthOpen, setMonthOpen] = useState(false);
  const { year, monthIndex } = parseDateKeyParts(selectedDateKey);

  const countByDate = new Map<string, number>();
  for (const appt of appointments) {
    if (appt.status === AppointmentStatus.CANCELLED) continue;
    const key = toLocalDateKey(new Date(appt.startIso));
    countByDate.set(key, (countByDate.get(key) ?? 0) + 1);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Semana anterior" onClick={() => onSelectDate(shiftDateKey(selectedDateKey, -7))} className={ARROW_CLASS}>‹</button>
        <button type="button" aria-label="Semana siguiente" onClick={() => onSelectDate(shiftDateKey(selectedDateKey, 7))} className={ARROW_CLASS}>›</button>
        <button
          type="button"
          aria-expanded={monthOpen}
          onClick={() => setMonthOpen(!monthOpen)}
          className="min-h-[44px] min-w-0 flex-1 cursor-pointer px-1 text-left text-sm font-semibold text-crema underline decoration-linea-fuerte underline-offset-4 hover:decoration-acento"
        >
          {monthOpen ? 'Cerrar el mes' : formatMonthTitle(year, monthIndex)}
        </button>
        {selectedDateKey !== todayKey && (
          <button type="button" onClick={() => onSelectDate(todayKey)} className={`${BTN_SECONDARY} shrink-0`}>Hoy</button>
        )}
      </div>

      {monthOpen ? (
        <div className="max-w-md">
          <AgendaCalendarView
            appointments={appointments}
            selectedDateKey={selectedDateKey}
            todayKey={todayKey}
            onSelectDate={(dateKey) => {
              onSelectDate(dateKey);
              setMonthOpen(false);
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {buildWeek(selectedDateKey).map((dateKey, idx) => {
            const selected = dateKey === selectedDateKey;
            const count = countByDate.get(dateKey) ?? 0;
            return (
              <button
                key={dateKey}
                type="button"
                aria-pressed={selected}
                aria-label={`${CALENDAR_WEEKDAY_HEADERS[idx]} ${parseDateKeyParts(dateKey).day}, ${count} ${count === 1 ? 'cita' : 'citas'}`}
                onClick={() => onSelectDate(dateKey)}
                className={`flex min-h-[72px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border transition-colors ${
                  selected
                    ? 'border-acento bg-acento text-tinta'
                    : dateKey === todayKey
                      ? 'border-acento/70 bg-panel text-crema'
                      : 'border-linea bg-panel text-crema hover:border-linea-fuerte'
                }`}
              >
                <span className={`text-xs ${selected ? '' : 'text-suave'}`}>{CALENDAR_WEEKDAY_HEADERS[idx]}</span>
                <span className="text-lg leading-none font-bold tabular-nums">{parseDateKeyParts(dateKey).day}</span>
                <span className={`text-xs leading-tight tabular-nums ${selected ? '' : 'text-suave'}`}>{count > 0 ? count : '–'}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
