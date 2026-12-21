import { AppointmentStatus, BusinessVertical, UserRole, type AppointmentDto, type AuthSessionUser, type DailyCashSummaryDto } from '@belleza-ya/shared';
import { formatCop, getTodayDateKey, toLocalDateKey } from '../../services/format.js';

interface PanelKpiStripProps {
  readonly vertical: BusinessVertical;
  readonly user: AuthSessionUser;
  readonly appointments: readonly AppointmentDto[];
  readonly cashSummary: DailyCashSummaryDto;
}

export function PanelKpiStrip({ vertical, user, appointments, cashSummary }: PanelKpiStripProps) {
  const isOwner = user.role === UserRole.OWNER;
  const isNails = vertical === BusinessVertical.NAILS_BEAUTY;
  const todayKey = getTodayDateKey();
  const mine = appointments.filter(
    (a) => toLocalDateKey(new Date(a.startIso)) === todayKey && (isOwner || a.staffId === user.id),
  );
  const openCount = mine.filter(
    (a) => a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED,
  ).length;
  const round = isNails ? 'rounded-3xl' : 'rounded-xl';

  return (
    <section className="grid grid-cols-3 gap-2.5 sm:gap-3" aria-label="Resumen operativo de hoy">
      <div className={`${round} min-w-0 border border-linea bg-panel p-3 sm:p-4`}>
        <span className="font-etiqueta text-[10px] tracking-wider text-suave uppercase">Turnos hoy</span>
        <p className="mt-1 font-display text-3xl leading-none text-crema tabular-nums">{mine.length}</p>
      </div>
      <div className={`${round} min-w-0 border border-linea bg-panel p-3 sm:p-4`}>
        <span className="font-etiqueta text-[10px] tracking-wider text-suave uppercase">Por atender</span>
        <p className="mt-1 font-display text-3xl leading-none text-neon-azul tabular-nums">{openCount}</p>
      </div>
      <div className={`${round} min-w-0 border border-acento/50 bg-acento/10 p-3 sm:p-4`}>
        <span className="font-etiqueta text-[10px] tracking-wider text-acento-texto uppercase">
          {isOwner ? 'Caja hoy' : 'Tu neto'}
        </span>
        <p className="mt-1 font-display text-[clamp(1.05rem,4.3vw,1.875rem)] leading-tight whitespace-nowrap text-acento-texto tabular-nums">
          {isOwner
            ? formatCop(cashSummary.totalCents)
            : formatCop(cashSummary.byBarber.find((r) => r.staffId === user.id)?.netPayoutCents ?? 0)}
        </p>
      </div>
    </section>
  );
}
