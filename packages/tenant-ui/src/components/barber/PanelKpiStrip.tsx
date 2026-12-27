import { AppointmentStatus, canManageShop, UserRole, type AppointmentDto, type AuthSessionUser, type DailyCashSummaryDto } from '@belleza-ya/shared';
import { formatCop, getTodayDateKey, toLocalDateKey } from '../../services/format.js';

interface PanelKpiStripProps {
  readonly user: AuthSessionUser;
  readonly appointments: readonly AppointmentDto[];
  readonly cashSummary: DailyCashSummaryDto;
  readonly onOpenCash: () => void;
}

export function PanelKpiStrip({ user, appointments, cashSummary, onOpenCash }: PanelKpiStripProps) {
  const isOwner = user.role === UserRole.OWNER;
  const todayKey = getTodayDateKey();
  const openCount = appointments.filter(
    (a) =>
      toLocalDateKey(new Date(a.startIso)) === todayKey &&
      (canManageShop(user.role) || a.staffId === user.id) &&
      (a.status === AppointmentStatus.PENDING || a.status === AppointmentStatus.CONFIRMED),
  ).length;
  const amountCents = isOwner
    ? cashSummary.totalCents
    : (cashSummary.byBarber.find((r) => r.staffId === user.id)?.netPayoutCents ?? 0);

  return (
    <section className="flex items-stretch overflow-hidden rounded-2xl border border-linea bg-panel" aria-label="Resumen de hoy">
      <div className="flex-1 px-4 py-3.5">
        <p className="text-2xl leading-tight font-bold text-crema tabular-nums">{openCount}</p>
        <p className="text-sm text-suave">{openCount === 1 ? 'cita por atender' : 'citas por atender'}</p>
      </div>
      <button type="button" onClick={onOpenCash} className="flex-1 cursor-pointer border-l border-linea px-4 py-3.5 text-left transition-colors hover:bg-panel-2">
        <span className="block text-2xl leading-tight font-bold text-acento-texto tabular-nums">{formatCop(Math.abs(amountCents))}</span>
        <span className="block text-sm text-suave">{isOwner ? 'en caja hoy' : amountCents < 0 ? 'le debes al negocio' : 'te queda por recibir'} ›</span>
      </button>
    </section>
  );
}
