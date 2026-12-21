import type { FormEvent } from 'react';
import type {
  BarberRosterDto,
  CatalogItemDto,
  LoyaltyState,
  PaymentMethod,
  TenantPublicSummary,
  TimeSlotDto,
} from '@belleza-ya/shared';
import { PaymentMethodPicker } from '../components/client/PaymentMethodPicker.js';
import { LoyaltyCard } from '../components/shared/LoyaltyCard.js';
import { formatCop } from '../services/format.js';
import type { VerticalCopyPreset } from '../types/index.js';
import { AtelierDiamondDivider, AtelierPortraitArch } from './AtelierOrnament.js';
import { formatEditorialTime, getFirstName } from './atelierFormat.js';

interface EsteticaStepConfirmProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly specialist: BarberRosterDto;
  readonly service: CatalogItemDto;
  readonly slot: TimeSlotDto;
  readonly dateLabel: string;
  readonly name: string;
  readonly onNameChange: (val: string) => void;
  readonly phone: string;
  readonly onPhoneChange: (val: string) => void;
  readonly email: string;
  readonly onEmailChange: (val: string) => void;
  readonly phoneDigits: string;
  readonly paymentMethod: PaymentMethod;
  readonly onPaymentChange: (method: PaymentMethod) => void;
  readonly consent: boolean;
  readonly onConsentChange: (val: boolean) => void;
  readonly honeypot: string;
  readonly onHoneypotChange: (val: string) => void;
  readonly loyalty: LoyaltyState;
  readonly formError: string | null;
  readonly submitting: boolean;
  readonly onBack: () => void;
  readonly onSubmit: () => void;
}

export function EsteticaStepConfirm(p: EsteticaStepConfirmProps) {
  const handleForm = (ev: FormEvent<HTMLFormElement>): void => {
    ev.preventDefault();
    p.onSubmit();
  };

  return (
    <form onSubmit={handleForm} className="space-y-5" noValidate>
      <div className="atelier-card-deco rounded-3xl px-5 py-6 text-center">
        <AtelierPortraitArch avatarUrl={p.specialist.avatarUrl} fullName={p.specialist.fullName} compact className="mx-auto h-28 w-24" />
        <p className="mt-3 text-xs tracking-wide text-suave">
          {getFirstName(p.specialist.fullName)} · {p.preset.specialistSingular}
        </p>
        <p className="mt-1 font-display text-4xl leading-none font-semibold tracking-wide text-crema tabular-nums">
          {formatEditorialTime(p.slot.startIso)}
        </p>
        <p className="mt-1 text-xs text-suave capitalize">{p.dateLabel}</p>
        <AtelierDiamondDivider className="my-4" />
        <p className="text-sm font-medium text-crema tabular-nums">
          {p.service.name} · <span className="font-semibold">{formatCop(p.service.salePriceCents)}</span>
        </p>
      </div>

      <div className="space-y-4 rounded-3xl border border-linea bg-panel p-4 shadow-xs sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5" htmlFor="estetica-name">
            <span className="font-etiqueta text-xs text-suave uppercase">Tu nombre</span>
            <input
              id="estetica-name"
              name="customerName"
              type="text"
              autoComplete="name"
              placeholder="Ej. Laura Herrera"
              value={p.name}
              onChange={(e) => p.onNameChange(e.target.value)}
              className="min-h-[48px] w-full rounded-2xl border border-linea-fuerte bg-canvas/55 px-4 text-base text-crema placeholder:text-suave/60"
            />
          </label>
          <label className="block space-y-1.5" htmlFor="estetica-phone">
            <span className="font-etiqueta text-xs text-suave uppercase">Tu celular</span>
            <input
              id="estetica-phone"
              name="customerPhone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel-national"
              placeholder="310 777 8899"
              value={p.phone}
              onChange={(e) => p.onPhoneChange(e.target.value)}
              className="min-h-[48px] w-full rounded-2xl border border-linea-fuerte bg-canvas/55 px-4 text-base text-crema tabular-nums placeholder:text-suave/60"
            />
          </label>
          <label className="block space-y-1.5 sm:col-span-2" htmlFor="estetica-email">
            <span className="font-etiqueta text-xs text-suave uppercase">Tu correo (opcional · recordatorios 24h y 2h)</span>
            <input
              id="estetica-email"
              name="customerEmail"
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={p.email}
              onChange={(e) => p.onEmailChange(e.target.value)}
              className="min-h-[48px] w-full rounded-2xl border border-linea-fuerte bg-canvas/55 px-4 text-base text-crema placeholder:text-suave/60"
            />
          </label>
        </div>

        <LoyaltyCard loyalty={p.loyalty} phoneDigits={p.phoneDigits} unitPlural={p.preset.loyaltyUnitPlural} />

        <PaymentMethodPicker
          acceptsWompi={p.tenant.acceptsWompi}
          nequiQrPhone={p.tenant.nequiQrPhone}
          businessName={p.tenant.businessName}
          specialistLabel={p.preset.specialistSingular}
          depositPercent={p.tenant.depositPercent}
          priceCents={p.service.salePriceCents}
          value={p.paymentMethod}
          onChange={p.onPaymentChange}
        />

        <div className="sr-only" aria-hidden="true">
          <label htmlFor="estetica-hp-website">Sitio web</label>
          <input id="estetica-hp-website" type="text" name="_hp_website" tabIndex={-1} autoComplete="off" value={p.honeypot} onChange={(e) => p.onHoneypotChange(e.target.value)} />
        </div>

        <label htmlFor="estetica-consent" className="flex min-h-[44px] cursor-pointer items-start gap-3 rounded-2xl border border-linea bg-panel-2/60 p-3 text-xs leading-relaxed text-suave">
          <input id="estetica-consent" name="consentAccepted" type="checkbox" checked={p.consent} onChange={(e) => p.onConsentChange(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-acento" />
          <span>Autorizo el tratamiento de mis datos personales para agendar mi cita y gestionar mi tarjeta de fidelidad (Ley 1581 de 2012).</span>
        </label>

        {p.formError && (
          <p className="rounded-2xl border border-neon-rojo bg-neon-rojo/10 p-3 text-sm text-acento-texto" role="alert">
            {p.formError}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        <button type="button" onClick={p.onBack} className="inline-flex min-h-[48px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-linea-fuerte bg-panel px-4 text-xs font-medium text-crema transition-colors hover:border-acento">
          &larr; Horario
        </button>
        <button type="submit" disabled={p.submitting} className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center rounded-full bg-acento px-6 text-sm font-semibold text-tinta transition-colors hover:bg-acento-hover disabled:opacity-60">
          {p.submitting ? 'Reservando tu lugar...' : 'Confirmar mi cita \u2192'}
        </button>
      </div>
    </form>
  );
}
