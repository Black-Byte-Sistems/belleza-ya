import { ONLINE_PAYMENT_HOLD_MINUTES, PaymentMethod } from '@belleza-ya/shared';
import { computeDepositPreview, formatCop } from '../../services/format.js';
import { NequiQrPreview } from '../shared/NequiQrPreview.js';

interface PaymentMethodPickerProps {
  readonly acceptsWompi: boolean;
  readonly nequiQrPhone: string | null;
  readonly businessName: string;
  readonly specialistLabel: string;
  readonly depositPercent?: number | undefined;
  readonly priceCents?: number | undefined;
  readonly value: PaymentMethod;
  readonly onChange: (method: PaymentMethod) => void;
}

export function PaymentMethodPicker({
  acceptsWompi,
  nequiQrPhone,
  businessName,
  specialistLabel,
  depositPercent = 0,
  priceCents = 0,
  value,
  onChange,
}: PaymentMethodPickerProps) {
  const { depositCents, balanceDueCents } = computeDepositPreview(priceCents, depositPercent, value);
  const options: { method: PaymentMethod; title: string; hint: string }[] = [
    { method: PaymentMethod.CASH, title: 'Efectivo en el local', hint: 'Pagas al terminar el servicio.' },
    { method: PaymentMethod.NEQUI_BUSINESS, title: 'Nequi con QR', hint: 'Escanea el Nequi del negocio.' },
    ...(acceptsWompi
      ? [{ method: PaymentMethod.WOMPI, title: 'Wompi', hint: 'Pago en línea directo al comercio.' }]
      : []),
  ];

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <span className="font-etiqueta text-xs text-suave uppercase">Cómo quieres pagar</span>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {options.map((opt) => {
            const active = value === opt.method;
            return (
              <button
                key={opt.method}
                type="button"
                aria-pressed={active}
                onClick={() => onChange(opt.method)}
                className={`min-h-[44px] cursor-pointer rounded-xl border p-3 text-left transition-colors ${
                  active ? 'border-acento bg-acento/12 text-crema' : 'border-linea bg-panel-2 text-suave hover:border-linea-fuerte'
                }`}
              >
                <p className="text-sm font-semibold text-crema">{opt.title}</p>
                <p className="text-xs text-suave">{opt.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      {depositCents > 0 && (
        <div className="rounded-xl border border-acento/45 bg-acento/10 p-3 text-xs text-crema tabular-nums">
          <strong>Anticipo ({depositPercent}%): {formatCop(depositCents)}</strong> · Saldo al asistir: {formatCop(balanceDueCents)}. El abono va directo al comercio y asegura tu hora.
        </div>
      )}

      {value === PaymentMethod.NEQUI_BUSINESS && (
        <NequiQrPreview phone={nequiQrPhone} businessName={businessName} specialistLabel={specialistLabel} />
      )}
      {value === PaymentMethod.WOMPI && (
        <p className="rounded-xl border border-neon-azul/40 bg-neon-azul/10 p-3 text-xs text-crema">
          Separamos tu hora {ONLINE_PAYMENT_HOLD_MINUTES} minutos mientras el negocio confirma tu pago. Si no llega, la hora queda libre.
        </p>
      )}
    </div>
  );
}
