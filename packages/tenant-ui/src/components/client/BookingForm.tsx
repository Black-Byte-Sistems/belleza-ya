import { useEffect, useState, type FormEvent } from 'react';
import { PaymentMethod, type LoyaltyState, type TenantPublicSummary, type TimeSlotDto } from '@belleza-ya/shared';
import { apiClient } from '../../services/api-client.js';
import { formatCop, normalizePhone } from '../../services/format.js';
import type { BookingReceipt, VerticalCopyPreset } from '../../types/index.js';
import { LoyaltyCard } from '../shared/LoyaltyCard.js';
import { PaymentMethodPicker } from './PaymentMethodPicker.js';

interface BookingFormProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly serviceId: string;
  readonly serviceName: string;
  readonly servicePriceCents: number;
  readonly staffId: string;
  readonly onSuccess: (receipt: BookingReceipt) => void;
  readonly selectedSlot: TimeSlotDto | null;
}

export function BookingForm({
  preset,
  tenant,
  serviceId,
  serviceName,
  servicePriceCents,
  staffId,
  selectedSlot,
  onSuccess,
}: BookingFormProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(PaymentMethod.CASH);
  const [consent, setConsent] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [loyalty, setLoyalty] = useState<LoyaltyState>({
    stampsCount: 0,
    stampsThreshold: tenant.loyaltyThreshold,
    hasFreeReward: false,
  });

  const phoneDigits = normalizePhone(phone);

  useEffect(() => {
    if (!tenant.acceptsWompi && paymentMethod === PaymentMethod.WOMPI) {
      setPaymentMethod(PaymentMethod.CASH);
    }
  }, [tenant.acceptsWompi, paymentMethod]);

  useEffect(() => {
    let active = true;
    if (phoneDigits.length !== 10) {
      setLoyalty({ stampsCount: 0, stampsThreshold: tenant.loyaltyThreshold, hasFreeReward: false });
      return;
    }
    apiClient.getLoyalty(tenant.id, phoneDigits, tenant.slug).then((res) => {
      if (active) setLoyalty(res);
    }).catch(() => { /* fallback safe */ });
    return () => { active = false; };
  }, [tenant.id, tenant.slug, tenant.loyaltyThreshold, phoneDigits]);

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setError(null);
    if (!selectedSlot || !serviceId || !staffId) {
      return setError(`Elige servicio, ${preset.specialistSingular.toLowerCase()} y una hora libre antes de confirmar.`);
    }
    if (name.trim().length < 2) return setError('Escribe tu nombre para la agenda.');
    if (phoneDigits.length !== 10) return setError('Escribe un celular colombiano de 10 dígitos.');
    if (!consent) return setError('Acepta la autorización de datos personales (Ley 1581 de 2012) para continuar.');

    setSubmitting(true);
    try {
      const receipt = await apiClient.createBooking({
        tenantSlug: tenant.slug,
        serviceId,
        staffId,
        startIso: selectedSlot.startIso,
        endIso: selectedSlot.endIso,
        customerName: name.trim(),
        customerPhone: phoneDigits,
        paymentMethod,
        consentAccepted: consent,
        _hp_website: honeypot,
      });
      onSuccess(receipt);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No pudimos guardar tu cita.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-linea bg-panel p-4 sm:p-6" noValidate>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linea pb-3">
        <div>
          <h2 className="font-etiqueta text-xs tracking-widest text-suave uppercase">5. Tus datos y pago</h2>
          <p className="text-sm text-crema">
            {serviceName || 'Elige servicio'} {selectedSlot ? `· ${selectedSlot.label}` : '· Sin hora elegida'}
          </p>
        </div>
        <span className="font-display text-2xl text-acento-texto">{formatCop(servicePriceCents)}</span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block space-y-1.5" htmlFor="booking-customer-name">
          <span className="font-etiqueta text-xs text-suave uppercase">Tu nombre</span>
          <input
            id="booking-customer-name"
            name="customerName"
            type="text"
            autoComplete="name"
            placeholder="Tu nombre completo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema placeholder:text-suave/60"
          />
        </label>
        <label className="block space-y-1.5" htmlFor="booking-customer-phone">
          <span className="font-etiqueta text-xs text-suave uppercase">Celular (sin crear cuenta)</span>
          <input
            id="booking-customer-phone"
            name="customerPhone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="300 123 4567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema placeholder:text-suave/60"
          />
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs text-suave">
        <span>Prueba tarjetas:</span>
        {preset.clientDemoPhones.map((demo) => (
          <button
            key={demo.phone}
            type="button"
            onClick={() => setPhone(demo.phone)}
            className="min-h-[44px] cursor-pointer rounded-lg border border-linea px-2.5 font-etiqueta text-crema hover:border-acento"
          >
            {demo.label}
          </button>
        ))}
      </div>

      <LoyaltyCard loyalty={loyalty} phoneDigits={phoneDigits} unitPlural={preset.loyaltyUnitPlural} />

      <PaymentMethodPicker
        acceptsWompi={tenant.acceptsWompi}
        nequiQrPhone={tenant.nequiQrPhone}
        businessName={tenant.businessName}
        specialistLabel={preset.specialistSingular}
        value={paymentMethod}
        onChange={setPaymentMethod}
      />

      <div className="sr-only" aria-hidden="true">
        <label htmlFor="booking-hp-website">Sitio web</label>
        <input id="booking-hp-website" type="text" name="_hp_website" tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />
      </div>

      <label htmlFor="booking-consent" className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-linea bg-panel-2 p-3 text-sm text-suave">
        <input id="booking-consent" name="consentAccepted" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-acento" />
        <span>
          Autorizo el tratamiento de mis datos personales para agendar mi cita y gestionar mi tarjeta de fidelidad (Ley 1581 de 2012).
        </span>
      </label>

      {error && (
        <p className="rounded-xl border border-neon-rojo bg-neon-rojo/15 p-3 text-sm text-crema" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento px-6 font-display text-2xl tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover disabled:opacity-60"
      >
        {submitting ? 'Confirmando turno...' : 'Confirmar cita sin crear cuenta'}
      </button>
    </form>
  );
}
