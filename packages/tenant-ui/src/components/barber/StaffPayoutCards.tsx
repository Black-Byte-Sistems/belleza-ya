import type { DailyCashSummaryDto } from '@belleza-ya/shared';
import { formatCop } from '../../services/format.js';

interface StaffPayoutCardsProps {
  readonly rows: DailyCashSummaryDto['byBarber'];
}

export function StaffPayoutCards({ rows }: StaffPayoutCardsProps) {
  return (
    <ul className="grid gap-2.5 md:grid-cols-2">
      {rows.map((row) => {
        const lines = [
          { label: 'Servicios', value: formatCop(row.servicesCommissionCents) },
          { label: 'Productos', value: formatCop(row.productsCommissionCents) },
          { label: 'Propinas', value: formatCop(row.tipsCents) },
          ...(row.collectedPersonalNequiCents > 0
            ? [{ label: 'Ya recibió en su Nequi', value: `−${formatCop(row.collectedPersonalNequiCents)}` }]
            : []),
        ];
        return (
          <li key={row.staffId} className="rounded-2xl border border-linea bg-panel p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold break-words text-crema">{row.staffName}</p>
                <p className="text-sm text-suave">
                  {row.completedCount} {row.completedCount === 1 ? 'atendido' : 'atendidos'}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm text-suave">{row.netPayoutCents < 0 ? 'Le debe al negocio' : 'Le toca'}</p>
                <p className="font-display text-2xl leading-none text-acento-texto lining-nums tabular-nums">
                  {formatCop(Math.abs(row.netPayoutCents))}
                </p>
              </div>
            </div>
            <dl className="mt-3 space-y-1 border-t border-linea/70 pt-2.5 text-sm">
              {lines.map((line) => (
                <div key={line.label} className="flex justify-between gap-3">
                  <dt className="text-suave">{line.label}</dt>
                  <dd className="text-crema tabular-nums">{line.value}</dd>
                </div>
              ))}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}
