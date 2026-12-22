import { WEEKDAYS_MONDAY_FIRST } from '@belleza-ya/shared';
import { PANEL_CARD, PANEL_FIELD } from './panel-ui.js';

interface TenantHoursFieldsProps {
  readonly openDays: ReadonlySet<number>;
  readonly onOpenDaysChange: (days: ReadonlySet<number>) => void;
  readonly openTime: string;
  readonly onOpenTimeChange: (value: string) => void;
  readonly closeTime: string;
  readonly onCloseTimeChange: (value: string) => void;
}

const TIME_INPUT_CLASS =
  `${PANEL_FIELD} tabular-nums`;

export function TenantHoursFields(p: TenantHoursFieldsProps) {
  const toggleDay = (day: number): void => {
    const next = new Set(p.openDays);
    if (!next.delete(day)) next.add(day);
    p.onOpenDaysChange(next);
  };

  return (
    <fieldset className={`${PANEL_CARD} space-y-3.5`}>
      <legend className="sr-only">Días y horario de atención</legend>
      <p className="text-lg font-semibold text-crema">Días y horario de atención</p>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
        {WEEKDAYS_MONDAY_FIRST.map(({ day, name }) => {
          const open = p.openDays.has(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={open}
              aria-label={name}
              onClick={() => toggleDay(day)}
              className={`min-h-[44px] cursor-pointer rounded-xl border text-sm font-semibold transition-colors ${
                open ? 'border-acento bg-acento text-tinta' : 'border-linea bg-panel-2 text-suave hover:text-crema'
              }`}
            >
              {name.slice(0, 3)}
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-2">
        <label className="block space-y-1" htmlFor="cfg-open-time">
          <span className="text-sm font-medium text-suave">Abre</span>
          <input id="cfg-open-time" name="defaultOpenTime" type="time" required value={p.openTime} onChange={(e) => p.onOpenTimeChange(e.target.value)} className={TIME_INPUT_CLASS} />
        </label>
        <label className="block space-y-1" htmlFor="cfg-close-time">
          <span className="text-sm font-medium text-suave">Cierra</span>
          <input id="cfg-close-time" name="defaultCloseTime" type="time" required value={p.closeTime} onChange={(e) => p.onCloseTimeChange(e.target.value)} className={TIME_INPUT_CLASS} />
        </label>
      </div>
      <p className="text-sm text-suave">
        Los días apagados no reciben reservas. Para abrir uno por excepción, activa el turno de esa persona ese mismo día.
      </p>
    </fieldset>
  );
}
