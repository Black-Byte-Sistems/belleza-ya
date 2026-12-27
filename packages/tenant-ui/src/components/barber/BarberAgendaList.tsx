import { useState, type ReactNode } from 'react';
import {
  AppointmentStatus,
  PaymentMethod,
  canManageShop,
  type AppointmentDto,
  type AuthSessionUser,
  type BarberRosterDto,
  type LoyaltyState,
} from '@belleza-ya/shared';
import { formatSelectedDayHeading } from '../../services/calendar-grid.js';
import { formatCop, getTodayDateKey, toLocalDateKey } from '../../services/format.js';
import type { VerticalCopyPreset } from '../../types/index.js';
import { AgendaWeekStrip } from './AgendaWeekStrip.js';
import { AppointmentCard } from './AppointmentCard.js';
import { choiceClass } from './panel-ui.js';

interface BarberAgendaListProps {
  readonly preset: VerticalCopyPreset;
  readonly user: AuthSessionUser;
  readonly roster: readonly BarberRosterDto[];
  readonly appointments: readonly AppointmentDto[];
  readonly loyaltyByPhone: Readonly<Record<string, LoyaltyState>>;
  /** Shown right after the next client so that client always leads the screen. */
  readonly summary: ReactNode;
  readonly onStartCheckout: (appointment: AppointmentDto) => void;
  readonly onUpdateStatus: (appointmentId: string, status: AppointmentStatus) => Promise<void>;
}

function isOpen(appt: AppointmentDto): boolean {
  return appt.status === AppointmentStatus.PENDING || appt.status === AppointmentStatus.CONFIRMED;
}

export function BarberAgendaList({
  preset,
  user,
  roster,
  appointments,
  loyaltyByPhone,
  summary,
  onStartCheckout,
  onUpdateStatus,
}: BarberAgendaListProps) {
  const seesShop = canManageShop(user.role);
  const todayKey = getTodayDateKey();
  const [staffFilter, setStaffFilter] = useState('all');
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);

  const payLabel: Record<PaymentMethod, string> = {
    [PaymentMethod.CASH]: 'Efectivo',
    [PaymentMethod.NEQUI_BUSINESS]: 'Nequi del negocio',
    [PaymentMethod.NEQUI_STAFF]: `Nequi de ${preset.specialistSingular.toLowerCase()}`,
    [PaymentMethod.WOMPI]: 'Wompi',
  };

  const scoped = appointments.filter((a) =>
    seesShop ? staffFilter === 'all' || a.staffId === staffFilter : a.staffId === user.id,
  );
  const dayAppointments = scoped
    .filter((a) => toLocalDateKey(new Date(a.startIso)) === selectedDateKey)
    .sort((a, b) => new Date(a.startIso).getTime() - new Date(b.startIso).getTime());
  const openOnes = dayAppointments.filter(isOpen);
  const closedOnes = dayAppointments.filter((a) => !isOpen(a));
  const collectedCents = closedOnes
    .filter((a) => a.status === AppointmentStatus.COMPLETED)
    .reduce((sum, a) => sum + a.totalCents, 0);

  const next = selectedDateKey === todayKey ? openOnes[0] : undefined;
  const nextLabel = next && new Date(next.startIso).getTime() <= Date.now() ? 'Ya es su hora' : 'Sigue';
  const activeStaff = roster.filter((b) => b.canAcceptAppointments);

  const renderCard = (appt: AppointmentDto, featuredLabel?: string) => (
    <AppointmentCard
      key={appt.id}
      appointment={appt}
      payLabel={payLabel[appt.paymentMethod]}
      freeReady={loyaltyByPhone[`${appt.tenantId}:${appt.customerPhone}`]?.hasFreeReward ?? false}
      showStaff={seesShop}
      featuredLabel={featuredLabel}
      onStartCheckout={onStartCheckout}
      onUpdateStatus={onUpdateStatus}
    />
  );

  return (
    <section className="space-y-5" aria-label="Citas del día">
      {next && renderCard(next, nextLabel)}
      {summary}
      <AgendaWeekStrip
        appointments={scoped}
        selectedDateKey={selectedDateKey}
        todayKey={todayKey}
        onSelectDate={setSelectedDateKey}
      />

      {seesShop && activeStaff.length > 1 && (
        <div role="group" aria-label="Ver citas de" className="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
          <button type="button" aria-pressed={staffFilter === 'all'} onClick={() => setStaffFilter('all')} className={choiceClass(staffFilter === 'all')}>
            Todos
          </button>
          {activeStaff.map((b) => (
            <button key={b.id} type="button" aria-pressed={staffFilter === b.id} onClick={() => setStaffFilter(b.id)} className={choiceClass(staffFilter === b.id)}>
              {b.fullName.split(' ')[0]}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="text-lg font-semibold text-crema">{formatSelectedDayHeading(selectedDateKey, todayKey)}</h2>
        {selectedDateKey !== todayKey && dayAppointments.length > 0 && (
          <p className="text-sm text-suave">
            {openOnes.length} por atender
            {collectedCents > 0 && !closedOnes.some((a) => a.amountsHidden) ? ` · ${formatCop(collectedCents)} cobrado` : ''}
          </p>
        )}
      </div>

      {dayAppointments.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-linea-fuerte p-6 text-center text-sm text-suave">
          No hay citas este día. Comparte tu enlace para que tus clientes reserven solos.
        </p>
      ) : (
        <>
          {openOnes.length > (next ? 1 : 0) && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-suave">{next ? 'Después' : 'Por atender'}</h3>
              <div className="grid gap-2.5 xl:grid-cols-2">
                {openOnes.filter((a) => a !== next).map((a) => renderCard(a))}
              </div>
            </div>
          )}
          {closedOnes.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-suave">Terminadas</h3>
              <div className="grid gap-2.5 xl:grid-cols-2">{closedOnes.map((a) => renderCard(a))}</div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
