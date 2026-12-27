import { AppointmentStatus, ONLINE_PAYMENT_HOLD_MINUTES, PaymentMethod, type TenantPublicSummary } from '@belleza-ya/shared';
import { ReservedProductsNote } from '../components/client/ReservedProductsNote.js';
import { LoyaltyCard } from '../components/shared/LoyaltyCard.js';
import { NequiQrPreview } from '../components/shared/NequiQrPreview.js';
import { buildWhatsappUrl, formatBookingCode, formatCop, resolveMapsLink } from '../services/format.js';
import type { BookingReceipt, VerticalCopyPreset } from '../types/index.js';
import { BarberTicketPass, formatStreetTime } from './BarberTicketPass.js';

interface BarberConfirmedPassProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly receipt: BookingReceipt;
  readonly onBookAnother: () => void;
}

const DATE_FORMATTER = new Intl.DateTimeFormat('es-CO', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
});

export function BarberConfirmedPass({
  preset,
  tenant,
  receipt,
  onBookAnother,
}: BarberConfirmedPassProps) {
  const { appointment, loyalty, tenantName, nequiQrPhone } = receipt;
  const bookingCode = formatBookingCode(appointment.id);
  const awaitingPayment = appointment.status === AppointmentStatus.PENDING;
  const firstName = appointment.customerName.trim().split(/\s+/)[0] ?? appointment.customerName;
  const address = tenant.branding.customFields.direccion;
  const mapsLink = resolveMapsLink(tenant.mapsUrl, address);
  const dateLabel = DATE_FORMATTER.format(new Date(appointment.startIso)).toUpperCase();
  const timeLabel = formatStreetTime(appointment.startIso);

  const paymentLabels: Record<PaymentMethod, string> = {
    [PaymentMethod.CASH]: 'Efectivo en el local',
    [PaymentMethod.NEQUI_BUSINESS]: 'Nequi del negocio',
    [PaymentMethod.NEQUI_STAFF]: `Nequi ${preset.specialistSingular.toLowerCase()}`,
    [PaymentMethod.WOMPI]: 'Wompi en línea',
  };

  const waUrl = buildWhatsappUrl(
    tenant.whatsappPhone,
    `Hola ${tenantName}, reservé mi turno #${bookingCode}: ${appointment.serviceName} con ${appointment.staffName} el ${dateLabel} a las ${timeLabel} (${formatCop(appointment.totalCents)}). Soy ${appointment.customerName}.`,
  );

  return (
    <section className="space-y-4" role="status" aria-live="polite">
      <header className="space-y-2">
        <span className="inline-flex rounded-full bg-acento px-3 py-1 font-etiqueta text-xs font-bold tracking-wider text-tinta uppercase">
          {awaitingPayment ? 'Falta tu pago' : 'Pase confirmado'} · #{bookingCode}
        </span>
        <h1 className="font-display text-4xl leading-none font-black tracking-wide text-crema uppercase sm:text-5xl">
          ¡Listo, {firstName}!
        </h1>
        <p className="text-sm text-suave">
          Tu silla quedó apartada en <strong className="text-crema">{tenantName}</strong>
          {awaitingPayment ? ` por ${ONLINE_PAYMENT_HOLD_MINUTES} minutos. Se confirma cuando el negocio reciba tu pago.` : '.'}
        </p>
      </header>

      <BarberTicketPass
        headerLabel="Pase de entrada"
        codeLabel={`#${bookingCode}`}
        dateLabel={dateLabel}
        startIso={appointment.startIso}
        barberName={appointment.staffName}
        serviceName={appointment.serviceName}
        priceCents={appointment.servicePriceCents}
        address={address}
        paymentLabel={paymentLabels[appointment.paymentMethod]}
      />

      <ReservedProductsNote appointment={appointment} />

      {appointment.depositCents > 0 && (
        <div className="rounded-xl border border-acento/45 bg-acento/10 p-3 text-xs text-crema tabular-nums">
          <strong>Anticipo para apartar: {formatCop(appointment.depositCents)}</strong> · Saldo al asistir: {formatCop(appointment.balanceDueCents)}.
        </div>
      )}

      {appointment.paymentMethod === PaymentMethod.NEQUI_BUSINESS && (
        <NequiQrPreview phone={nequiQrPhone} businessName={tenantName} specialistLabel={preset.specialistSingular} />
      )}

      <LoyaltyCard loyalty={loyalty} phoneDigits={appointment.customerPhone} unitPlural={preset.loyaltyUnitPlural} />

      <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl bg-acento px-5 font-display text-2xl font-black tracking-wider text-tinta uppercase transition-colors hover:bg-acento-hover"
          >
            Enviar resumen por WhatsApp →
          </a>
        )}
        {mapsLink && (
          <a
            href={mapsLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[48px] items-center justify-center rounded-xl border border-linea-fuerte bg-panel px-4 font-etiqueta text-xs font-bold tracking-wider text-crema uppercase transition-colors hover:border-acento"
          >
            Cómo llegar →
          </a>
        )}
        <button
          type="button"
          onClick={onBookAnother}
          className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center rounded-xl border border-linea-fuerte bg-panel px-5 font-etiqueta text-xs font-bold tracking-wider text-crema uppercase transition-colors hover:border-acento"
        >
          Agendar otro turno
        </button>
      </div>
    </section>
  );
}
