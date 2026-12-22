import { toLocalDateKey } from './format.js';

export interface CalendarDayCell {
  readonly dateKey: string;
  readonly dayNumber: number;
  readonly inCurrentMonth: boolean;
}

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
] as const;

const SHORT_MONTHS = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
] as const;

const FULL_WEEKDAYS = [
  'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado',
] as const;

export const CALENDAR_WEEKDAY_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'] as const;

export function parseDateKeyParts(dateKey: string): { year: number; monthIndex: number; day: number } {
  const [yStr, mStr, dStr] = dateKey.split('-');
  return {
    year: Number(yStr ?? 2026),
    monthIndex: Math.max(0, Number(mStr ?? 1) - 1),
    day: Number(dStr ?? 1),
  };
}

export function shiftDateKey(baseDateKey: string, daysOffset: number): string {
  const { year, monthIndex, day } = parseDateKeyParts(baseDateKey);
  const d = new Date(year, monthIndex, day + daysOffset, 12, 0, 0, 0);
  return toLocalDateKey(d);
}

/** Monday-to-Sunday date keys of the week that contains the given day. */
export function buildWeek(dateKey: string): readonly string[] {
  const { year, monthIndex, day } = parseDateKeyParts(dateKey);
  const mondayOffset = (new Date(year, monthIndex, day, 12).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => shiftDateKey(dateKey, i - mondayOffset));
}

export function buildMonthGrid(year: number, monthIndex: number): readonly CalendarDayCell[] {
  const firstDay = new Date(year, monthIndex, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const totalCells = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;
  const cells: CalendarDayCell[] = [];

  for (let i = 0; i < totalCells; i += 1) {
    const d = new Date(year, monthIndex, 1 - mondayOffset + i, 12, 0, 0, 0);
    cells.push({
      dateKey: toLocalDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: d.getMonth() === monthIndex && d.getFullYear() === year,
    });
  }
  return cells;
}

export function formatMonthTitle(year: number, monthIndex: number): string {
  return `${MONTH_NAMES[monthIndex] ?? 'Mes'} ${year}`;
}

export function formatSelectedDayHeading(dateKey: string, todayKey: string): string {
  const { year, monthIndex, day } = parseDateKeyParts(dateKey);
  const d = new Date(year, monthIndex, day, 12, 0, 0, 0);
  const label = `${FULL_WEEKDAYS[d.getDay()] ?? ''} ${day} ${SHORT_MONTHS[monthIndex] ?? ''}`;
  if (dateKey === todayKey) return `Hoy · ${label}`;
  if (dateKey === shiftDateKey(todayKey, -1)) return `Ayer · ${label}`;
  if (dateKey === shiftDateKey(todayKey, 1)) return `Mañana · ${label}`;
  return label;
}
