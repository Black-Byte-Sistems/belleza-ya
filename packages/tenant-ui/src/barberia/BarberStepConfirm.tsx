import type { FormEvent } from 'react';
import type { BarberRosterDto, CatalogItemDto, LoyaltyState, PaymentMethod, TenantPublicSummary, TimeSlotDto } from '@belleza-ya/shared';
import { PaymentMethodPicker } from '../components/client/PaymentMethodPicker.js';
import { LoyaltyCard } from '../components/shared/LoyaltyCard.js';
import type { VerticalCopyPreset } from '../types/index.js';
import { BarberTicketPass } from './BarberTicketPass.js';

interface BarberStepConfirmProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly selectedBarber: BarberRosterDto;
  readonly selectedService: CatalogItemDto;
  readonly selectedDateLabel: string;
  readonly selectedSlot: TimeSlotDto;
  readonly name: string;
  readonly onNameChange: (value: string) => void;
  readonly phone: string;
  readonly onPhoneChange: (value: string) => void;
  readonly email: string;
  readonly onEmailChange: (value: string) => void;
  readonly phoneDigits: string;
  readonly paymentMethod: PaymentMethod;
  readonly onPaymentMethodChange: (method: PaymentMethod) => void;
  readonly consent: boolean;
  readonly onConsentChange: (checked: boolean) => void;
  readonly honeypot: string;
  readonly onHoneypotChange: (value: string) => void;
  readonly loyalty: LoyaltyState;
  readonly formError: string | null;
  readonly submitting: boolean;
  readonly onSubmit: () => Promise<void>;
}

export function BarberStepConfirm({
  preset, tenant, selectedBarber, selectedService, selectedDateLabel, selectedSlot,
  name, onNameChange, phone, onPhoneChange, email, onEmailChange, phoneDigits, paymentMethod, onPaymentMethodChange,
  consent, onConsentChange, honeypot, onHoneypotChange, loyalty, formError, submitting, onSubmit,
}: BarberStepConfirmProps) {
  const handleFormSubmit = (ev: FormEvent<HTMLFormElement>): void => {
    ev.preventDefault();
    void onSubmit();
  };

  return (
    <section className="space-y-4">
      <BarberTicketPass
        headerLabel="Resumen de reserva"
        dateLabel={selectedDateLabel}
        startIso={selectedSlot.startIso}
        barberName={selectedBarber.fullName}
        barberAvatarUrl={selectedBarber.avatarUrl}
        serviceName={selectedService.name}
        priceCents={selectedService.salePriceCents}
      />

      <form onSubmit={handleFormSubmit} className="space-y-4 rounded-2xl border border-linea bg-panel p-4 sm:p-5" noValidate>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5" htmlFor="barber-customer-name">
            <span className="font-etiqueta text-xs text-suave uppercase">Tu nombre</span>
            <input
              id="barber-customer-name" name="customerName" type="text" autoComplete="name"
              placeholder="Tu nombre completo" value={name} onChange={(e) => onNameChange(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema placeholder:text-suave/55"
            />
          </label>
          <label className="block space-y-1.5" htmlFor="barber-customer-phone">
            <span className="font-etiqueta text-xs text-suave uppercase">Celular (10 dígitos)</span>
            <input
              id="barber-customer-phone" name="customerPhone" type="tel" inputMode="numeric" autoComplete="tel-national"
              placeholder="300 123 4567" value={phone} onChange={(e) => onPhoneChange(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema placeholder:text-suave/55"
            />
          </label>
          <label className="block space-y-1.5 sm:col-span-2" htmlFor="barber-customer-email">
            <span className="font-etiqueta text-xs text-suave uppercase">Correo (opcional · recordatorios 24h y 2h)</span>
            <input
              id="barber-customer-email" name="customerEmail" type="email" autoComplete="email"
              placeholder="tu@correo.com" value={email} onChange={(e) => onEmailChange(e.target.value)}
              className="min-h-[48px] w-full rounded-xl border border-linea-fuerte bg-panel-2 px-3.5 text-base text-crema placeholder:text-suave/55"
            />
          </label>
        </div>

        <LoyaltyCard loyalty={loyalty} phoneDigits={phoneDigits} unitPlural={preset.loyaltyUnitPlural} />

        <PaymentMethodPicker
          acceptsWompi={tenant.acceptsWompi} nequiQrPhone={tenant.nequiQrPhone} businessName={tenant.businessName}
          specialistLabel={preset.specialistSingular} depositPercent={tenant.depositPercent}
          priceCents={selectedService.salePriceCents} value={paymentMethod} onChange={onPaymentMethodChange}
        />

        <div className="sr-only" aria-hidden="true">
          <label htmlFor="barber-hp-website">Sitio web</label>
          <input
            id="barber-hp-website" type="text" name="_hp_website" tabIndex={-1} autoComplete="off"
            value={honeypot} onChange={(e) => onHoneypotChange(e.target.value)}
          />
        </div>

        <label htmlFor="barber-consent" className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-xl border border-linea bg-panel-2 p-3 text-sm text-suave">
          <input
            id="barber-consent" name="consentAccepted" type="checkbox" checked={consent}
            onChange={(e) => onConsentChange(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-acento"
          />
          <span>Autorizo el tratamiento de mis datos personales para agendar mi cita y gestionar mis sellos (Ley 1581 de 2012).</span>
        </label>

        {formError && (
          <p className="rounded-xl border border-neon-rojo bg-neon-rojo/15 p-3 text-sm text-crema" role="alert">{formError}</p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-[52px] w-full cursor-pointer items-center justify-center rounded-xl bg-neon-oro px-4 font-display text-xl font-black tracking-wide sm:px-6 sm:text-2xl sm:tracking-wider text-neon-oro-tinta uppercase transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? 'Confirmando turno...' : 'Confirmar cita →'}
        </button>
      </form>
    </section>
  );
}
