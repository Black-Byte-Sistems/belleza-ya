import type { PanelView } from '../../services/panel-nav.js';
import { formatCop } from '../../services/format.js';
import type { BarberWorkspaceData, VerticalCopyPreset } from '../../types/index.js';
import { PanelHeading } from './PanelHeading.js';
import { PwaInstallCard } from './PwaInstallCard.js';
import { TenantShareLinkCard } from './TenantShareLinkCard.js';

interface BusinessHubProps {
  readonly preset: VerticalCopyPreset;
  readonly workspace: BarberWorkspaceData;
  readonly onOpen: (view: PanelView) => void;
}

interface HubEntry {
  readonly view: PanelView;
  readonly title: string;
  readonly detail: string;
  readonly alert?: string | undefined;
}

export function BusinessHub({ preset, workspace, onOpen }: BusinessHubProps) {
  const { services, products, reviewsSummary, tenant } = workspace;
  const summary = workspace.internalOps?.summary;
  const lowProducts = products.filter((p) => p.lowStockAlert).length;

  const entries: readonly HubEntry[] = [
    {
      view: 'catalog',
      title: 'Servicios y productos',
      detail: `${services.length} servicios y ${products.length} productos`,
      alert: lowProducts > 0 ? `${lowProducts} por acabarse` : undefined,
    },
    {
      view: 'supplies',
      title: 'Insumos',
      detail: 'Lo que gastan trabajando',
      alert: summary && summary.lowSuppliesCount > 0 ? `${summary.lowSuppliesCount} por acabarse` : undefined,
    },
    {
      view: 'expenses',
      title: 'Gastos y recibos',
      detail: 'Luz, agua, internet, arriendo',
      alert: summary && summary.pendingExpensesCents > 0 ? `${formatCop(summary.pendingExpensesCents)} por pagar` : undefined,
    },
    {
      view: 'assets',
      title: 'Equipos y muebles',
      detail: 'Máquinas, sillas y espejos',
      alert: summary && summary.assetsNeedingAttentionCount > 0 ? `${summary.assetsNeedingAttentionCount} por revisar` : undefined,
    },
    {
      view: 'reviews',
      title: 'Reseñas y avisos',
      detail: reviewsSummary.totalReviews > 0
        ? `★ ${reviewsSummary.averageRating.toFixed(1)} en ${reviewsSummary.totalReviews} reseñas`
        : 'Aún sin reseñas',
    },
    {
      view: 'settings',
      title: 'Datos, horario y colores',
      detail: `${tenant.openDaysLabel}, ${tenant.hoursLabel}`,
    },
  ];

  return (
    <section className="space-y-5" aria-label="Mi negocio">
      <PanelHeading title={`Mi ${preset.businessSingular}`} hint="Toca lo que quieras ver o cambiar." />
      <TenantShareLinkCard tenant={tenant} />

      <ul className="divide-y divide-linea overflow-hidden rounded-2xl border border-linea bg-panel">
        {entries.map((entry) => (
          <li key={entry.view}>
            <button
              type="button"
              onClick={() => onOpen(entry.view)}
              className="flex min-h-[72px] w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-panel-2 sm:px-5"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-base font-semibold text-crema">{entry.title}</span>
                <span className="block text-sm text-suave">{entry.detail}</span>
                {entry.alert && <span className="mt-0.5 block text-sm font-semibold text-acento-texto">{entry.alert}</span>}
              </span>
              <span aria-hidden="true" className="text-2xl leading-none text-suave">›</span>
            </button>
          </li>
        ))}
      </ul>

      <PwaInstallCard preset={preset} />
    </section>
  );
}
