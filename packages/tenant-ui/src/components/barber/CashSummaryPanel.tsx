import { UserRole, type AuthSessionUser, type DailyCashSummaryDto } from '@belleza-ya/shared';
import { formatSelectedDayHeading } from '../../services/calendar-grid.js';
import { formatCop, getTodayDateKey } from '../../services/format.js';
import type { VerticalCopyPreset } from '../../types/index.js';
import { PANEL_CARD } from './panel-ui.js';
import { PanelHeading } from './PanelHeading.js';
import { StaffPayoutCards } from './StaffPayoutCards.js';

interface CashSummaryPanelProps {
  readonly preset: VerticalCopyPreset;
  readonly user: AuthSessionUser;
  readonly summary: DailyCashSummaryDto;
}

export function CashSummaryPanel({ preset, user, summary }: CashSummaryPanelProps) {
  const isOwner = user.role === UserRole.OWNER;
  const mine = summary.byBarber.find((r) => r.staffId === user.id);
  const specialist = preset.specialistSingular.toLowerCase();

  const total = isOwner ? summary.totalCents : (mine?.netPayoutCents ?? 0);
  const lines = isOwner
    ? [
        { label: 'Efectivo', value: summary.cashCents },
        { label: 'Nequi del negocio', value: summary.nequiBusinessCents },
        { label: `Nequi de cada ${specialist}`, value: summary.nequiStaffCents },
        { label: 'Wompi', value: summary.wompiCents },
      ]
    : [
        { label: 'Por servicios', value: mine?.servicesCommissionCents ?? 0 },
        { label: 'Por productos', value: mine?.productsCommissionCents ?? 0 },
        { label: 'Propinas (son todas tuyas)', value: mine?.tipsCents ?? 0 },
        { label: 'Ya recibiste en tu Nequi', value: 0 - (mine?.collectedPersonalNequiCents ?? 0) },
      ];

  return (
    <section className="space-y-5" aria-label="Caja y comisiones">
      <PanelHeading
        title={isOwner ? 'Caja del día' : 'Mis comisiones'}
        hint={formatSelectedDayHeading(summary.date, getTodayDateKey())}
      />

      <div className={`${PANEL_CARD} md:flex md:items-center md:gap-10`}>
        <div className="md:shrink-0">
          <p className="text-sm font-medium text-suave">{isOwner ? 'Entró en total' : total < 0 ? 'Le debes al negocio' : 'Te queda por recibir'}</p>
          <p className="font-display text-5xl leading-tight font-bold text-acento-texto lining-nums tabular-nums">{formatCop(Math.abs(total))}</p>
          {isOwner && summary.tipsCents > 0 && (
            <p className="text-sm text-suave">Incluye {formatCop(summary.tipsCents)} de propinas</p>
          )}
        </div>
        <dl className="mt-4 flex-1 divide-y divide-linea border-t border-linea md:mt-0 md:border-t-0">
          {lines.map((line) => (
            <div key={line.label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-sm text-suave">{line.label}</dt>
              <dd className="text-lg font-semibold text-crema tabular-nums">{formatCop(line.value)}</dd>
            </div>
          ))}
        </dl>
      </div>

      {isOwner && (
        <div className="space-y-2.5">
          <div>
            <h3 className="text-lg font-semibold text-crema">Cuánto le toca a cada uno</h3>
            <p className="text-sm text-suave">
              Si alguien recibió de más en su propio Nequi, aquí ves cuánto le debe al negocio.
            </p>
          </div>
          <StaffPayoutCards rows={summary.byBarber} />
        </div>
      )}
    </section>
  );
}
