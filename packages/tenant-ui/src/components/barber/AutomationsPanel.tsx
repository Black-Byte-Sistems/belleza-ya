import { useState } from 'react';
import type { AutomationSummaryDto, TenantPublicSummary, TenantReviewsSummaryDto } from '@belleza-ya/shared';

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
      setFeedback('Cola de recordatorios y reactivación ejecutada correctamente.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'No pudimos ejecutar la cola.');
    } finally {
      setRunning(false);
    }
  };

  return (
    <section className="space-y-5 rounded-2xl border border-linea bg-panel p-4 sm:p-5" aria-label="Reseñas y avisos automáticos">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-linea pb-3">
        <div>
          <span className="font-etiqueta text-xs tracking-widest text-acento-texto uppercase">
            Retención real · Recordatorios 24h / 2h y {tenant.reactivationDays} días
          </span>
          <h2 className="font-display text-2xl text-crema uppercase sm:text-3xl">Reseñas verificadas y retorno</h2>
        </div>
        <button
          type="button"
          disabled={running}
          onClick={() => { void handleDispatch(); }}
          className="min-h-[44px] cursor-pointer rounded-xl bg-acento px-4 font-display text-lg tracking-wide text-tinta uppercase hover:bg-acento-hover disabled:opacity-50"
        >
          {running ? 'Procesando...' : 'Ejecutar envíos pendientes'}
        </button>
      </div>

      {feedback && <p className="font-etiqueta text-xs text-acento-texto" role="status">{feedback}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-linea bg-panel-2 p-3.5">
          <span className="font-etiqueta text-[10px] text-suave uppercase">Recordatorios 24h / 2h</span>
          <p className="mt-1 font-display text-3xl text-crema tabular-nums">
            {automationSummary.reminders24hCount} / {automationSummary.reminders2hCount}
          </p>
        </div>
        <div className="rounded-xl border border-linea bg-panel-2 p-3.5">
          <span className="font-etiqueta text-[10px] text-suave uppercase">Reactivación enviados</span>
          <p className="mt-1 font-display text-3xl text-crema tabular-nums">{automationSummary.reactivationSentCount}</p>
        </div>
        <div className="rounded-xl border border-linea bg-panel-2 p-3.5">
          <span className="font-etiqueta text-[10px] text-suave uppercase">Clientes que volvieron</span>
          <p className="mt-1 font-display text-3xl text-neon-azul tabular-nums">{automationSummary.reactivationReturnedCount}</p>
        </div>
        <div className="rounded-xl border border-acento/45 bg-acento/10 p-3.5">
          <span className="font-etiqueta text-[10px] text-acento-texto uppercase">Calificación real</span>
          <p className="mt-1 font-display text-3xl text-acento-texto tabular-nums">
            {reviewsSummary.totalReviews > 0 ? `★ ${reviewsSummary.averageRating.toFixed(1)} (${reviewsSummary.totalReviews})` : 'Sin reseñas'}
          </p>
        </div>
      </div>

      {reviewsSummary.reviews.length > 0 ? (
        <div className="space-y-2.5">
          <h3 className="font-etiqueta text-xs text-suave uppercase">Últimas reseñas de citas cerradas</h3>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {reviewsSummary.reviews.map((rev) => (
              <article key={rev.id} className="rounded-xl border border-linea bg-panel-2 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <strong className="text-sm text-crema">{rev.customerName}</strong>
                  <span className="font-etiqueta text-xs text-acento-texto">{'★'.repeat(rev.rating)}</span>
                </div>
                <p className="mt-1 text-sm text-suave">{rev.comment}</p>
                <p className="mt-1.5 font-etiqueta text-[10px] text-suave uppercase">
                  Atendido por {rev.staffName} · Visita verificada
                </p>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-linea-fuerte bg-panel-2 p-4 text-sm text-suave">
          Cuando cobres y cierres una cita en la pestaña Agenda, verás el enlace de reseña verificada para enviar al cliente.
        </p>
      )}
    </section>
  );
}
