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
    <div className="space-y-3 rounded-xl border border-linea bg-panel-2 p-3.5">
      <p className="font-etiqueta text-xs text-acento-texto uppercase">Anticipo, mapa y seguimiento automático</p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="block space-y-1 sm:col-span-3" htmlFor="cfg-maps-url">
          <span className="font-etiqueta text-xs text-suave uppercase">Link Cómo llegar (Google Maps https://)</span>
          <input id="cfg-maps-url" name="mapsUrl" type="url" value={p.mapsUrl} onChange={(e) => p.onMapsUrlChange(e.target.value)} placeholder="https://www.google.com/maps/..." className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema" />
        </label>
        <label className="block space-y-1" htmlFor="cfg-deposit-pct">
          <span className="font-etiqueta text-xs text-suave uppercase">Anticipo al reservar (%)</span>
          <input id="cfg-deposit-pct" name="depositPercent" type="number" min={0} max={100} value={p.depositPercent} onChange={(e) => p.onDepositPercentChange(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema tabular-nums" />
        </label>
        <label className="block space-y-1" htmlFor="cfg-reactivation-days">
          <span className="font-etiqueta text-xs text-suave uppercase">Aviso si no vuelve (días)</span>
          <input id="cfg-reactivation-days" name="reactivationDays" type="number" min={7} max={180} value={p.reactivationDays} onChange={(e) => p.onReactivationDaysChange(Math.max(7, Math.min(180, Number(e.target.value) || 30)))} className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel px-3 text-sm text-crema tabular-nums" />
        </label>
        <div className="flex flex-col justify-center gap-2 text-xs text-crema">
          <label className="flex min-h-[32px] cursor-pointer items-center gap-2" htmlFor="cfg-reminders">
            <input id="cfg-reminders" type="checkbox" checked={p.remindersEnabled} onChange={(e) => p.onRemindersChange(e.target.checked)} className="h-4 w-4 accent-acento" />
            <span>Recordatorios 24h y 2h</span>
          </label>
          <label className="flex min-h-[32px] cursor-pointer items-center gap-2" htmlFor="cfg-reviews">
            <input id="cfg-reviews" type="checkbox" checked={p.reviewsEnabled} onChange={(e) => p.onReviewsChange(e.target.checked)} className="h-4 w-4 accent-acento" />
            <span>Pedir reseña al cerrar</span>
          </label>
        </div>
      </div>
    </div>
  );
}
