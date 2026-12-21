import { useState } from 'react';
import {
  AppointmentStatus,
  PaymentMethod,
  UserRole,
  type AppointmentDto,
  type AuthSessionUser,
  type BarberRosterDto,
  type LoyaltyState,
} from '@belleza-ya/shared';
import { formatSelectedDayHeading } from '../../services/calendar-grid.js';
import { formatCop, formatPhoneDisplay, formatTimeFromIso, getTodayDateKey, toLocalDateKey } from '../../services/format.js';
import type { VerticalCopyPreset } from '../../types/index.js';
import { AgendaCalendarView } from './AgendaCalendarView.js';

interface BarberAgendaListProps {
  readonly preset: VerticalCopyPreset;
  readonly user: AuthSessionUser;
  readonly roster: readonly BarberRosterDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
  readonly onStartCheckout: (appointment: AppointmentDto) => void;
  readonly onUpdateStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
}

const STATUS_LABEL: Record<AppointmentStatus, string> = {
  [AppointmentStatus.PENDING]: 'Pendiente',
  [AppointmentStatus.CONFIRMED]: 'Confirmada',
  [AppointmentStatus.COMPLETED]: 'Cobrada',
  [AppointmentStatus.CANCELLED]: 'Cancelada',
  [AppointmentStatus.NO_SHOW]: 'No asistió',
};

export function BarberAgendaList({
  preset,
  user,
  roster,
  appointments,
  loyaltyByPhone,
  onStartCheckout,
  onUpdateStatus,
}: BarberAgendaListProps) {
  const isOwner = user.role === UserRole.OWNER;
  const todayKey = getTodayDateKey();
  const [staffFilter, setStaffFilter] = useState('all');
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const payLabel: Record<PaymentMethod, string> = {
    [PaymentMethod.CASH]: 'Efectivo',
    [PaymentMethod.NEQUI_BUSINESS]: 'Nequi local',
    [PaymentMethod.NEQUI_STAFF]: `Nequi ${preset.specialistSingular.toLowerCase()}`,
    [PaymentMethod.WOMPI]: 'Wompi',
  };

  const scopedAppointments = appointments.filter((a) =>
    isOwner ? staffFilter === 'all' || a.staffId === staffFilter : a.staffId === user.id,
  );
  const dayAppointments = scopedAppointments
    .filter((a) => toLocalDateKey(new Date(a.startIso)) === selectedDateKey)
    .slice()
    .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());

  const dayRevenueCents = dayAppointments
    .filter((a) => a.status === AppointmentStatus.COMPLETED)
    .reduce((sum, a) => sum + a.totalCents, 0);
  const activeStaff = roster.filter((b) => b.canAcceptAppointments);

  return (
    <section className="space-y-4 rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Agenda y calendario">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-linea pb-3">
        <div>
          <span className="font-etiqueta text-xs tracking-widest text-acento-texto uppercase">
            {isOwner ? 'Calendario completo del local' : `Tu calendario · ${preset.stationLabel}`}
          </span>
          <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">Agenda por días y cobro rápido</h2>
        </div>
        <span className="font-etiqueta text-xs text-suave">
          {scopedAppointments.length} reservas en el mes
        </span>
      </div>

      {isOwner && activeStaff.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] sm:[scrollbar-width:thin]">
          <button
            type="button"
            aria-pressed={staffFilter === 'all'}
            onClick={() => setStaffFilter('all')}
            className={`min-h-[40px] shrink-0 cursor-pointer rounded-xl border px-3.5 font-etiqueta text-xs uppercase ${
              staffFilter === 'all' ? 'border-acento bg-acento font-bold text-tinta' : 'border-linea bg-panel-2 text-suave'
            }`}
          >
            Todos
          </button>
          {activeStaff.map((b) => (
            <button
              key={b.id}
              type="button"
              aria-pressed={staffFilter === b.id}
              onClick={() => setStaffFilter(b.id)}
              className={`min-h-[40px] shrink-0 cursor-pointer rounded-xl border px-3.5 font-etiqueta text-xs uppercase ${
                staffFilter === b.id ? 'border-acento bg-acento font-bold text-tinta' : 'border-linea bg-panel-2 text-suave'
              }`}
            >
              {b.fullName.split(' ')[0]}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[336px_minmax(0,1fr)] lg:items-start">
        <AgendaCalendarView
          appointments={scopedAppointments}
          selectedDateKey={selectedDateKey}
          todayKey={todayKey}
          onSelectDate={setSelectedDateKey}
        />

        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-linea bg-panel-2 px-3.5 py-2.5">
            <strong className="font-etiqueta text-xs tracking-wider text-crema uppercase">
              {formatSelectedDayHeading(selectedDateKey, todayKey)}
            </strong>
            <span className="font-etiqueta text-xs text-suave">
              {dayAppointments.length} {dayAppointments.length === 1 ? 'turno' : 'turnos'}
              {dayRevenueCents > 0 ? ` · ${formatCop(dayRevenueCents)} cobrado` : ''}
            </span>
          </div>

          {dayAppointments.length === 0 ? (
            <p className="rounded-xl border border-dashed border-linea-fuerte bg-panel-2 p-5 text-sm text-suave">
              Sin citas registradas para este día. Toca cualquier fecha marcada en el calendario para ver historial o próximos turnos.
            </p>
          ) : (
            <div className="space-y-3">
              {dayAppointments.map((appt) => {
                const open = appt.status === AppointmentStatus.PENDING || appt.status === AppointmentStatus.CONFIRMED;
                const freeReady = loyaltyByPhone[`${appt.tenantId}:${appt.customerPhone}`]?.hasFreeReward;
                return (
                  <article key={appt.id} className="flex flex-col gap-3 rounded-xl border border-linea bg-panel-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-etiqueta text-sm font-bold text-acento-texto">{formatTimeFromIso(appt.startIso)}</span>
                        <strong className="text-base text-crema">{appt.customerName}</strong>
                        <span className={`rounded-full px-2.5 py-0.5 font-etiqueta text-xs uppercase ${open ? 'bg-neon-azul/15 text-neon-azul' : 'bg-panel text-suave'}`}>
                          {STATUS_LABEL[appt.status]}
                        </span>
                        {open && freeReady && (
                          <span className="rounded-full bg-acento/20 px-2.5 py-0.5 font-etiqueta text-xs text-acento-texto uppercase">
                            6.° gratis listo
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-suave">
                        {appt.serviceName} · {appt.staffName} · {formatPhoneDisplay(appt.customerPhone)}
                      </p>
                      <p className="font-etiqueta text-xs text-suave">
                        {payLabel[appt.paymentMethod]} · <strong className="text-crema">{formatCop(appt.totalCents)}</strong>
                      </p>
                    </div>

                    {open ? (
                      <div className="flex flex-wrap gap-2">
                        {appt.status === AppointmentStatus.PENDING && (
                          <button
                            type="button"
                            onClick={() => void onUpdateStatus(appt.id, AppointmentStatus.CONFIRMED)}
                            className="min-h-[44px] cursor-pointer rounded-xl border border-neon-azul bg-neon-azul/15 px-3 font-etiqueta text-xs text-crema uppercase hover:bg-neon-azul/25"
                          >
                            Ya pagó · Confirmar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onStartCheckout(appt)}
                          className="min-h-[44px] cursor-pointer rounded-xl bg-acento px-4 font-display text-lg tracking-wide text-tinta uppercase transition-colors hover:bg-acento-hover"
                        >
                          Cobrar y cerrar
                        </button>
                        <button
                          type="button"
                          onClick={() => void onUpdateStatus(appt.id, AppointmentStatus.NO_SHOW)}
                          className="min-h-[44px] cursor-pointer rounded-xl border border-linea-fuerte bg-panel px-3 font-etiqueta text-xs text-suave uppercase hover:border-neon-rojo hover:text-crema"
                        >
                          No asistió
                        </button>
                        <button
                          type="button"
                          onClick={() => void onUpdateStatus(appt.id, AppointmentStatus.CANCELLED)}
                          className="min-h-[44px] cursor-pointer rounded-xl border border-linea-fuerte bg-panel px-3 font-etiqueta text-xs text-suave uppercase hover:border-neon-rojo hover:text-crema"
                        >
                          Cancelar
                        </button>
                      </div>
                    ) : appt.status !== AppointmentStatus.COMPLETED ? (
                      <button
                        type="button"
                        onClick={() => void onUpdateStatus(appt.id, AppointmentStatus.CONFIRMED)}
                        className="min-h-[44px] cursor-pointer rounded-xl border border-linea-fuerte bg-panel px-3 font-etiqueta text-xs text-crema uppercase hover:border-acento"
                      >
                        Reactivar
                      </button>
                    ) : (
                      appt.reviewToken && (
                        <a
                          href={`#/resena/${appt.reviewToken}`}
                          className="inline-flex min-h-[44px] items-center rounded-xl border border-linea-fuerte bg-panel px-3 font-etiqueta text-xs text-acento-texto uppercase hover:border-acento"
                        >
                          Pedir reseña →
                        </a>
                      )
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
