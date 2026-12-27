import { AppointmentStatus, ONLINE_PAYMENT_HOLD_MINUTES, PaymentMethod, type TenantPublicSummary } from '@belleza-ya/shared';
import { ReservedProductsNote } from '../components/client/ReservedProductsNote.js';
import { LoyaltyCard } from '../components/shared/LoyaltyCard.js';
import { NequiQrPreview } from '../components/shared/NequiQrPreview.js';
import { buildWhatsappUrl, formatBookingCode, formatCop, formatPhoneDisplay, resolveMapsLink } from '../services/format.js';
import type { BookingReceipt, VerticalCopyPreset } from '../types/index.js';
import { AtelierCornerSprig, AtelierDiamondDivider } from './AtelierOrnament.js';
import { formatEditorialTime, getFirstName } from './atelierFormat.js';

interface EsteticaConfirmedPassProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly receipt: BookingReceipt;
  readonly onBookAnother: () => void;
}

export function EsteticaConfirmedPass({
  preset,
  tenant,
  receipt,
  onBookAnother,
}: EsteticaConfirmedPassProps) {
  const { appointment, loyalty, tenantName, nequiQrPhone } = receipt;
  const bookingCode = formatBookingCode(appointment.id);
  const awaitingPayment = appointment.status === AppointmentStatus.PENDING;
  const firstName = getFirstName(appointment.customerName);
  const address = tenant.branding.customFields['direccion'];
  const mapsLink = resolveMapsLink(tenant.mapsUrl, address);
  const paymentLabel: Record<PaymentMethod, string> = {
    [PaymentMethod.CASH]: 'Efectivo en el estudio',
    [PaymentMethod.NEQUI_BUSINESS]: 'Nequi del estudio',
    [PaymentMethod.NEQUI_STAFF]: `Nequi ${preset.specialistSingular.toLowerCase()}`,
    [PaymentMethod.WOMPI]: 'Wompi (pago en línea)',
  };
  const whatsappUrl = buildWhatsappUrl(
    tenant.whatsappPhone,
    `Hola ${tenantName}, confirmé mi cita #${bookingCode} para ${appointment.serviceName} a las ${formatEditorialTime(appointment.startIso)}.`,
  );

  return (
    <div className="space-y-5" role="status">
      <div className="atelier-card-deco relative rounded-3xl px-5 py-7 sm:px-7">
        <AtelierCornerSprig corner="top-left" className="absolute top-3 left-3" />
        <AtelierCornerSprig corner="top-right" className="absolute top-3 right-3" />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-acento px-3.5 py-1 font-etiqueta text-xs font-bold text-tinta uppercase">
            {awaitingPayment ? 'Falta tu pago' : 'Cita confirmada'}
          </span>
          <span className="font-etiqueta text-xs text-suave tabular-nums">
            Código #{bookingCode}
          </span>
        </div>

        <h2 className="mt-4 font-display text-3xl leading-tight font-semibold text-crema sm:text-4xl">
          ¡Cita reservada, {firstName}!
        </h2>
        <p className="mt-1 text-sm text-suave">
          {awaitingPayment
            ? `Guardamos tu hora ${ONLINE_PAYMENT_HOLD_MINUTES} minutos. Se confirma cuando ${tenantName} reciba tu pago.`
            : `Te esperamos en ${tenantName}${address ? ` · ${address}` : ''}.`}
        </p>

        <AtelierDiamondDivider className="my-5" />

        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="font-etiqueta text-xs text-suave uppercase">Tratamiento</dt>
            <dd className="font-medium text-crema">{appointment.serviceName}</dd>
          </div>
          <div>
            <dt className="font-etiqueta text-xs text-suave uppercase">{preset.specialistSingular}</dt>
            <dd className="font-medium text-crema">{appointment.staffName}</dd>
          </div>
          <div>
            <dt className="font-etiqueta text-xs text-suave uppercase">Hora reservada</dt>
            <dd className="font-display text-xl font-semibold text-acento-texto tabular-nums">
              {formatEditorialTime(appointment.startIso)}
            </dd>
          </div>
          <div>
            <dt className="font-etiqueta text-xs text-suave uppercase">Valor estimado</dt>
            <dd className="font-semibold text-crema tabular-nums">
              {formatCop(appointment.servicePriceCents)}
              {appointment.depositCents > 0 ? ` (Anticipo ${formatCop(appointment.depositCents)})` : ''}
            </dd>
          </div>
          <div>
            <dt className="font-etiqueta text-xs text-suave uppercase">Pago elegido</dt>
            <dd className="font-medium text-crema">{paymentLabel[appointment.paymentMethod]}</dd>
          </div>
          <div>
            <dt className="font-etiqueta text-xs text-suave uppercase">Celular</dt>
            <dd className="font-medium text-crema tabular-nums">{formatPhoneDisplay(appointment.customerPhone)}</dd>
          </div>
        </dl>
      </div>

      <ReservedProductsNote appointment={appointment} />

      {appointment.paymentMethod === PaymentMethod.NEQUI_BUSINESS && (
        <NequiQrPreview phone={nequiQrPhone} businessName={tenantName} specialistLabel={preset.specialistSingular} />
      )}

      <LoyaltyCard loyalty={loyalty} phoneDigits={appointment.customerPhone} unitPlural={preset.loyaltyUnitPlural} />

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={onBookAnother}
          className="flex min-h-[48px] flex-1 cursor-pointer items-center justify-center rounded-full bg-acento px-6 text-sm font-semibold text-tinta transition-colors hover:bg-acento-hover"
        >
          Reservar otro servicio
        </button>
        {mapsLink && (
          <a
            href={mapsLink}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-oro-deco/70 bg-panel px-5 text-xs font-medium text-crema transition-colors hover:border-acento"
          >
            Cómo llegar
          </a>
        )}
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-oro-deco/70 bg-panel px-5 text-xs font-medium text-crema transition-colors hover:border-acento"
          >
            Enviar por WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
