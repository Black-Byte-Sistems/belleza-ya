import { PANEL_CARD, PANEL_FIELD } from './panel-ui.js';

interface TenantAutomationFieldsProps {
  readonly mapsUrl: string;
  readonly onMapsUrlChange: (value: string) => void;
  readonly depositPercent: number;
  readonly onDepositPercentChange: (value: number) => void;
  readonly reactivationDays: number;
  readonly onReactivationDaysChange: (value: number) => void;
  readonly remindersEnabled: boolean;
  readonly onRemindersChange: (checked: boolean) => void;
  readonly reviewsEnabled: boolean;
  readonly onReviewsChange: (checked: boolean) => void;
}

export function TenantAutomationFields(p: TenantAutomationFieldsProps) {
  return (
    <div className={`${PANEL_CARD} space-y-3.5`}>
      <h3 className="text-lg font-semibold text-crema">Reservas y avisos</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block space-y-1 sm:col-span-2" htmlFor="cfg-maps-url">
          <span className="block text-sm font-medium text-suave">Enlace de Google Maps</span>
          <input id="cfg-maps-url" name="mapsUrl" type="url" value={p.mapsUrl} onChange={(e) => p.onMapsUrlChange(e.target.value)} placeholder="https://www.google.com/maps/..." className={PANEL_FIELD} />
        </label>
        <label className="block space-y-1" htmlFor="cfg-deposit-pct">
          <span className="block text-sm font-medium text-suave">Anticipo al reservar, en %</span>
          <input id="cfg-deposit-pct" name="depositPercent" type="number" min={0} max={100} value={p.depositPercent} onChange={(e) => p.onDepositPercentChange(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} className={PANEL_FIELD} />
        </label>
        <label className="block space-y-1" htmlFor="cfg-reactivation-days">
          <span className="block text-sm font-medium text-suave">Invitar a volver tras (días)</span>
          <input id="cfg-reactivation-days" name="reactivationDays" type="number" min={7} max={180} value={p.reactivationDays} onChange={(e) => p.onReactivationDaysChange(Math.max(7, Math.min(180, Number(e.target.value) || 30)))} className={PANEL_FIELD} />
        </label>
        <div className="flex flex-col justify-center gap-1 text-sm text-crema sm:col-span-2">
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2" htmlFor="cfg-reminders">
            <input id="cfg-reminders" type="checkbox" checked={p.remindersEnabled} onChange={(e) => p.onRemindersChange(e.target.checked)} className="h-5 w-5 accent-acento" />
            <span>Recordar la cita 24 h y 2 h antes</span>
          </label>
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2" htmlFor="cfg-reviews">
            <input id="cfg-reviews" type="checkbox" checked={p.reviewsEnabled} onChange={(e) => p.onReviewsChange(e.target.checked)} className="h-5 w-5 accent-acento" />
            <span>Pedir reseña al cobrar</span>
          </label>
        </div>
      </div>
    </div>
  );
}
