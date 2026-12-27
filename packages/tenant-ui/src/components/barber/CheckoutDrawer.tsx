import { useEffect, useState } from 'react';
import {
  AppointmentStatus,
  PaymentMethod,
  type AppointmentDto,
  type CatalogItemDto,
  type LoyaltyState,
  type TenantPublicSummary,
} from '@belleza-ya/shared';
import { buildCheckoutProducts } from '../../services/checkout-products.js';
import { formatCop } from '../../services/format.js';
import type { CheckoutInput, VerticalCopyPreset } from '../../types/index.js';
import { BTN_PRIMARY, BTN_QUIET } from './panel-ui.js';
import { CheckoutExtrasAndTip } from './CheckoutExtrasAndTip.js';

interface CheckoutDrawerProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly userId: string;
  readonly appointment: AppointmentDto | null;
  readonly products: readonly CatalogItemDto[];
  readonly loyalty: LoyaltyState | null;
  readonly onClose: () => void;
  readonly onConfirm: (input: CheckoutInput) => Promise<void>;
}

export function CheckoutDrawer({
  preset,
  tenant,
  userId,
  appointment,
  products: catalog,
  loyalty,
  onClose,
  onConfirm,
}: CheckoutDrawerProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [tipCents, setTipCents] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [applyFreeReward, setApplyFreeReward] = useState(false);
  const [depositReceived, setDepositReceived] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!appointment) return;
    setQuantities(Object.fromEntries((appointment.reservedProducts ?? []).map((line) => [line.productId, line.quantity])));
    setTipCents(0);
    setError(null);
    setPaymentMethod(appointment.paymentMethod);
    // Wompi bookings are confirmed only after the payment; a Nequi transfer has to be checked by a person.
    setDepositReceived(appointment.paymentMethod === PaymentMethod.WOMPI && appointment.status === AppointmentStatus.CONFIRMED);
    setApplyFreeReward(Boolean(loyalty?.hasFreeReward));
  }, [appointment, loyalty?.hasFreeReward]);

  useEffect(() => {
    if (!appointment) return;
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [appointment, onClose]);

  if (!appointment) return null;

  const products = buildCheckoutProducts(catalog, appointment);
  const extrasCents = products.reduce((sum, p) => sum + (quantities[p.id] ?? 0) * p.salePriceCents, 0);
  const grandTotal = (applyFreeReward ? 0 : appointment.servicePriceCents) + extrasCents + tipCents;

  const paidBefore = depositReceived ? appointment.depositCents : 0;
  const dueCents = grandTotal - paidBefore;

  const payMethods: { id: PaymentMethod; label: string }[] = [
    { id: PaymentMethod.CASH, label: 'Efectivo' },
    { id: PaymentMethod.NEQUI_BUSINESS, label: 'Nequi del negocio' },
    { id: PaymentMethod.NEQUI_STAFF, label: `Nequi personal (${preset.specialistSingular.toLowerCase()})` },
    ...(tenant.acceptsWompi ? [{ id: PaymentMethod.WOMPI, label: 'Wompi' }] : []),
  ];

  const adjustQty = (item: CatalogItemDto, delta: number): void => {
    setQuantities((prev) => ({
      ...prev,
      [item.id]: Math.max(0, Math.min(item.stockQuantity, (prev[item.id] ?? 0) + delta)),
    }));
  };

  const handleConfirm = async (): Promise<void> => {
    setSaving(true);
    setError(null);
    try {
      await onConfirm({
        tenantId: tenant.id,
        appointmentId: appointment.id,
        extraProducts: Object.entries(quantities)
          .filter(([, qty]) => qty > 0)
          .map(([catalogItemId, quantity]) => ({ catalogItemId, quantity })),
        tipCents,
        paymentMethod,
        applyFreeReward,
        depositReceived,
        chargedById: userId,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos registrar el cobro.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-canvas/85 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-2xl border border-linea-fuerte bg-panel p-5 sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-linea pb-3">
          <div>
            <p className="text-sm text-suave">{appointment.serviceName}</p>
            <h3 id="checkout-title" className="panel-title font-display text-3xl leading-tight text-crema">
              Cobrar a {appointment.customerName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className={BTN_QUIET}
          >
            Cerrar
          </button>
        </div>

        {loyalty?.hasFreeReward && (
          <label htmlFor="checkout-redeem-reward" className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-acento bg-acento/15 p-3.5">
            <span className="text-sm font-semibold text-crema">Completó sus 5 visitas: este servicio va gratis</span>
            <input id="checkout-redeem-reward" name="applyFreeReward" type="checkbox" checked={applyFreeReward} onChange={(e) => setApplyFreeReward(e.target.checked)} className="h-5 w-5 accent-acento" />
          </label>
        )}

        {appointment.depositCents > 0 && (
          <label htmlFor="checkout-deposit" className="flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-linea-fuerte bg-panel-2 p-3.5">
            <span className="text-sm text-crema">
              <span className="block font-semibold">Ya pagó el anticipo de {formatCop(appointment.depositCents)}</span>
              <span className="text-suave">Márcalo solo si la plata ya llegó.</span>
            </span>
            <input id="checkout-deposit" name="depositReceived" type="checkbox" checked={depositReceived} onChange={(e) => setDepositReceived(e.target.checked)} className="h-5 w-5 shrink-0 accent-acento" />
          </label>
        )}

        <div className="space-y-2">
          <p className="text-base font-semibold text-crema">{paidBefore > 0 ? '¿Cómo pagó lo que faltaba?' : '¿Cómo pagó?'}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {payMethods.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={paymentMethod === m.id}
                onClick={() => setPaymentMethod(m.id)}
                className={`min-h-[44px] cursor-pointer rounded-xl border px-3 text-left text-sm font-semibold ${
                  paymentMethod === m.id ? 'border-acento bg-acento text-tinta' : 'border-linea bg-panel-2 text-crema'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <CheckoutExtrasAndTip
          products={products}
          hasReserved={(appointment.reservedProducts ?? []).length > 0}
          quantities={quantities}
          tipCents={tipCents}
          onAdjustQty={adjustQty}
          onChangeTip={setTipCents}
        />

        {error && <p role="alert" className="rounded-xl border border-neon-rojo/60 bg-neon-rojo/15 p-3 text-sm text-crema">{error}</p>}

        <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-linea-fuerte bg-panel px-5 py-4">
          <div>
            <p className="text-sm text-suave">{dueCents < 0 ? 'Devuélvele del anticipo' : paidBefore > 0 ? 'Falta por cobrar' : 'Total'}</p>
            <p className="font-display text-3xl text-acento-texto lining-nums">{formatCop(Math.abs(dueCents))}</p>
            {paidBefore > 0 && <p className="text-sm text-suave">Total de la visita: {formatCop(grandTotal)}</p>}
          </div>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleConfirm()}
            className={BTN_PRIMARY}
          >
            {saving ? 'Guardando...' : 'Confirmar cobro'}
          </button>
        </div>
      </div>
    </div>
  );
}
