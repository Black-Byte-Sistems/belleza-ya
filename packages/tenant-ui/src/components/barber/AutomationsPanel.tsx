import { useState } from 'react';
import type { AutomationSummaryDto, TenantPublicSummary, TenantReviewsSummaryDto } from '@belleza-ya/shared';
import { BTN_SECONDARY, PANEL_CARD, PANEL_ITEM } from './panel-ui.js';
import { PanelHeading } from './PanelHeading.js';

interface AutomationsPanelProps {
  readonly tenant: TenantPublicSummary;
  readonly reviewsSummary: TenantReviewsSummaryDto;
  readonly automationSummary: AutomationSummaryDto;
  readonly onRunAutomations: () => Promise<void>;
}

export function AutomationsPanel({
  tenant,
  reviewsSummary,
  automationSummary,
  onRunAutomations,
}: AutomationsPanelProps) {
  const [running, setRunning] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleDispatch = async (): Promise<void> => {
    setRunning(true);
    setFeedback(null);
    try {
      await onRunAutomations();
      setFeedback('Listo, los avisos pendientes quedaron preparados.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No pudimos revisar los avisos.');
    } finally {
      setRunning(false);
    }
  };

  const lines = [
    { label: 'Un día antes de la cita', value: automationSummary.reminders24hCount },
    { label: 'Dos horas antes de la cita', value: automationSummary.reminders2hCount },
    { label: `Si no vuelve en ${tenant.reactivationDays} días`, value: automationSummary.reactivationSentCount },
    { label: 'Clientes que volvieron', value: automationSummary.reactivationReturnedCount },
  ];

  return (
    <section className="space-y-5" aria-label="Reseñas y avisos">
      <PanelHeading
        title="Reseñas y avisos"
        hint={reviewsSummary.totalReviews > 0
          ? `★ ${reviewsSummary.averageRating.toFixed(1)} de 5, con ${reviewsSummary.totalReviews} ${reviewsSummary.totalReviews === 1 ? 'reseña' : 'reseñas'}.`
          : 'Todavía no tienes reseñas.'}
      />

      {reviewsSummary.reviews.length > 0 ? (
        <ul className="grid gap-2.5 md:grid-cols-2">
          {reviewsSummary.reviews.map((rev) => (
            <li key={rev.id} className={PANEL_ITEM}>
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-crema">{rev.customerName}</p>
                <p className="text-acento-texto" aria-label={`${rev.rating} de 5 estrellas`}>{'★'.repeat(rev.rating)}</p>
              </div>
              <p className="mt-1 text-sm text-crema">{rev.comment}</p>
              <p className="mt-1 text-sm text-suave">Lo atendió {rev.staffName}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-linea-fuerte p-6 text-center text-sm text-suave">
          Cuando cobres una cita, en Hoy aparecerá el botón Pedir reseña.
        </p>
      )}

      <div className={`${PANEL_CARD} space-y-3`}>
        <div>
          <h3 className="text-lg font-semibold text-crema">Avisos a tus clientes</h3>
          <p className="text-sm text-suave">Por ahora solo se preparan: el envío por correo estará disponible muy pronto.</p>
        </div>
        <dl className="divide-y divide-linea">
          {lines.map((line) => (
            <div key={line.label} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-sm text-suave">{line.label}</dt>
              <dd className="text-lg font-semibold text-crema tabular-nums">{line.value}</dd>
            </div>
          ))}
        </dl>
        <button type="button" disabled={running} onClick={() => void handleDispatch()} className={BTN_SECONDARY}>
          {running ? 'Revisando...' : 'Revisar avisos pendientes'}
        </button>
        {feedback && <p className="text-sm font-semibold text-crema" role="status">{feedback}</p>}
      </div>
    </section>
  );
}
