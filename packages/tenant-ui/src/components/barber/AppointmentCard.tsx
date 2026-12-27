import { useState } from 'react';
import { AppointmentStatus, type AppointmentDto } from '@belleza-ya/shared';
import { describeProducts } from '../../services/checkout-products.js';
import { formatCop, formatPhoneDisplay, formatTimeFromIso } from '../../services/format.js';
import { BTN_DANGER, BTN_PRIMARY, BTN_QUIET, BTN_SECONDARY } from './panel-ui.js';

interface AppointmentCardProps {
  readonly appointment: AppointmentDto;
  readonly payLabel: string;
  readonly freeReady: boolean;
  readonly showStaff: boolean;
  /** Set on the client who goes next: the card grows and leads the screen. */
  readonly featuredLabel?: string | undefined;
  readonly onStartCheckout: (appointment: AppointmentDto) => void;
  readonly onUpdateStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
}

type CardMenu = 'closed' | 'open' | 'no_show' | 'cancel';

const CLOSED_LABEL: Partial<Record<AppointmentStatus, string>> = {
  [AppointmentStatus.COMPLETED]: 'Cobrada',
  [AppointmentStatus.CANCELLED]: 'Cancelada',
  [AppointmentStatus.NO_SHOW]: 'No asistió',
};

export function AppointmentCard({
  appointment: appt,
  payLabel,
  freeReady,
  showStaff,
  featuredLabel,
  onStartCheckout,
  onUpdateStatus,
}: AppointmentCardProps) {
  const [menu, setMenu] = useState<CardMenu>('closed');
  const pending = appt.status === AppointmentStatus.PENDING;
  const open = pending || appt.status === AppointmentStatus.CONFIRMED;
  const reservedProducts = appt.reservedProducts ?? [];
  const firstName = appt.customerName.trim().split(/\s+/)[0];

  return (
    <article className={`rounded-2xl border bg-panel p-4 ${featuredLabel ? 'border-acento sm:p-5' : 'border-linea'}`}>
      {featuredLabel && <p className="mb-2 text-sm font-semibold text-acento-texto">{featuredLabel}</p>}

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={`font-semibold break-words text-crema ${featuredLabel ? 'text-2xl leading-tight' : 'text-lg leading-snug'}`}>
            {appt.customerName}
          </p>
          <p className="mt-0.5 text-sm text-suave">
            {appt.serviceName}
            {showStaff ? ` con ${appt.staffName.split(' ')[0]}` : ''}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className={`font-bold text-crema tabular-nums ${featuredLabel ? 'text-2xl leading-tight' : 'text-lg leading-snug'}`}>
            {formatTimeFromIso(appt.startIso)}
          </p>
          {!open && <p className="mt-0.5 text-sm text-suave">{CLOSED_LABEL[appt.status]}</p>}
        </div>
      </div>

      <p className="mt-2 text-sm text-suave">
        {pending ? `Falta confirmar el pago (${payLabel})` : payLabel}
        {!appt.amountsHidden && <> · <strong className="text-crema">{formatCop(appt.totalCents)}</strong></>}
        {appt.depositApplied && <> (anticipo de {formatCop(appt.depositApplied.cents)} incluido)</>}
        {appt.chargedByName && <> · Cobró {appt.chargedByName.split(' ')[0]}</>}
      </p>
      {open && reservedProducts.length > 0 && (
        <p className="mt-1 text-sm font-semibold text-crema">Lleva apartado: {describeProducts(reservedProducts)}</p>
      )}
      {open && freeReady && (
        <p className="mt-2 text-sm font-semibold text-acento-texto">Ya completó sus 5 visitas: esta puede ser gratis.</p>
      )}

      {open && (menu === 'closed' || menu === 'open') && (
        <div className="mt-3.5 flex flex-wrap gap-2">
          <button type="button" onClick={() => onStartCheckout(appt)} className={`${BTN_PRIMARY} flex-[1_1_9rem] sm:flex-none`}>
            Cobrar
          </button>
          {pending && (
            <button type="button" onClick={() => void onUpdateStatus(appt.id, AppointmentStatus.CONFIRMED)} className={`${BTN_SECONDARY} flex-[1_1_9rem] sm:flex-none`}>
              Ya pagó
            </button>
          )}
          <button type="button" aria-expanded={menu === 'open'} onClick={() => setMenu(menu === 'open' ? 'closed' : 'open')} className={BTN_QUIET}>
            {menu === 'open' ? 'Ocultar' : 'Más opciones'}
          </button>
        </div>
      )}

      {open && menu === 'open' && (
        <div className="mt-2 flex flex-wrap gap-2 border-t border-linea pt-3">
          <a href={`tel:${appt.customerPhone}`} className={BTN_SECONDARY}>
            Llamar al {formatPhoneDisplay(appt.customerPhone)}
          </a>
          <button type="button" onClick={() => setMenu('no_show')} className={BTN_SECONDARY}>No asistió</button>
          <button type="button" onClick={() => setMenu('cancel')} className={BTN_SECONDARY}>Cancelar cita</button>
        </div>
      )}

      {open && (menu === 'cancel' || menu === 'no_show') && (
        <div role="group" aria-label="Confirmar cambio" className="mt-3.5 space-y-2.5 border-t border-linea pt-3">
          <p className="text-sm font-semibold text-crema">
            {menu === 'cancel' ? `¿Cancelar la cita de ${firstName}?` : `¿Marcar que ${firstName} no asistió?`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setMenu('closed');
                void onUpdateStatus(appt.id, menu === 'cancel' ? AppointmentStatus.CANCELLED : AppointmentStatus.NO_SHOW);
              }}
              className={BTN_DANGER}
            >
              {menu === 'cancel' ? 'Sí, cancelar' : 'Sí, no asistió'}
            </button>
            <button type="button" onClick={() => setMenu('closed')} className={BTN_SECONDARY}>Volver</button>
          </div>
        </div>
      )}

      {!open && appt.status !== AppointmentStatus.COMPLETED && (
        <button type="button" onClick={() => void onUpdateStatus(appt.id, AppointmentStatus.CONFIRMED)} className={`${BTN_SECONDARY} mt-3`}>
          Volver a activar
        </button>
      )}
      {appt.status === AppointmentStatus.COMPLETED && appt.reviewToken && (
        <a href={`#/resena/${appt.reviewToken}`} className={`${BTN_SECONDARY} mt-3`}>Pedir reseña</a>
      )}
    </article>
  );
}
