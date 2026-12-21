import { useEffect, useState, type FormEvent } from 'react';
import type { ClientReviewDto, ReviewPromptDetailsDto } from '@belleza-ya/shared';
import { apiClient } from '../services/api-client.js';
import type { VerticalCopyPreset } from '../types/index.js';

interface ClientReviewPageProps {
  readonly preset: VerticalCopyPreset;
  readonly token: string;
  readonly onBackToBooking: (hash: string) => void;
}

export function ClientReviewPage({ preset, token, onBackToBooking }: ClientReviewPageProps) {
  const [prompt, setPrompt] = useState<ReviewPromptDetailsDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<ClientReviewDto | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    apiClient
      .getReviewPrompt(token)
      .then((res) => { if (alive) setPrompt(res); })
      .catch((err) => { if (alive) setLoadError(err instanceof Error ? err.message : 'Enlace inválido.'); });
    return () => { alive = false; };
  }, [token]);

  const handleSubmit = async (ev: FormEvent<HTMLFormElement>): Promise<void> => {
    ev.preventDefault();
    setFormError(null);
    if (comment.trim().length < 3) {
      setFormError('Escribe al menos una frase corta sobre cómo te atendieron.');
      return;
    }
    setSubmitting(true);
    try {
      const saved = await apiClient.submitReview(token, { rating, comment: comment.trim() });
      setSubmitted(saved);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No pudimos guardar tu reseña.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <main id="main" tabIndex={-1} className="mx-auto max-w-lg px-4 py-10">
        <div className="rounded-2xl border border-linea bg-panel p-6 text-center space-y-3">
          <h1 className="font-display text-3xl text-crema uppercase">Enlace no disponible</h1>
          <p className="text-sm text-suave">{loadError}</p>
          <a href={preset.clientRouteHash} onClick={() => onBackToBooking(preset.clientRouteHash)} className="inline-flex min-h-[44px] items-center rounded-xl bg-acento px-5 font-etiqueta text-xs font-bold text-tinta uppercase">
            Volver a reservas
          </a>
        </div>
      </main>
    );
  }

  if (!prompt) {
    return (
      <main id="main" tabIndex={-1} className="mx-auto max-w-lg px-4 py-10">
        <p className="rounded-2xl border border-linea bg-panel p-6 text-center text-sm text-suave">Cargando invitación...</p>
      </main>
    );
  }

  if (submitted || prompt.alreadyReviewed) {
    const targetHash = `#/b/${prompt.tenantSlug}`;
    return (
      <main id="main" tabIndex={-1} className="mx-auto max-w-lg px-4 py-10">
        <section className="space-y-4 rounded-2xl border border-linea bg-panel p-6 text-center">
          <span className="inline-block rounded-full bg-acento/15 px-3 py-1 font-etiqueta text-xs text-acento-texto uppercase">
            Reseña verificada
          </span>
          <h1 className="font-display text-3xl text-crema uppercase">
            ¡Gracias por tu calificación, {prompt.customerFirstName}!
          </h1>
          <p className="text-sm text-suave">
            Tu opinión sobre {prompt.serviceName} con {prompt.staffName} ayuda a quienes reservan en {prompt.businessName}.
          </p>
          <a
            href={targetHash}
            onClick={() => onBackToBooking(targetHash)}
            className="inline-flex min-h-[48px] items-center justify-center rounded-xl bg-acento px-6 font-etiqueta text-xs font-bold text-tinta uppercase hover:bg-acento-hover"
          >
            Reservar próxima cita →
          </a>
        </section>
      </main>
    );
  }

  return (
    <main id="main" tabIndex={-1} className="mx-auto max-w-lg px-4 py-8">
      <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl border border-linea bg-panel p-5 sm:p-6">
        <div className="space-y-1">
          <span className="font-etiqueta text-xs text-acento-texto uppercase">Visita verificada · {prompt.businessName}</span>
          <h1 className="font-display text-3xl text-crema uppercase">
            ¿Cómo te fue, {prompt.customerFirstName}?
          </h1>
          <p className="text-sm text-suave">
            {prompt.serviceName} con {prompt.staffName}.
          </p>
        </div>

        <div className="flex items-center gap-2" role="radiogroup" aria-label="Calificación en estrellas">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={rating === star}
              aria-label={`${star} estrellas`}
              onClick={() => setRating(star)}
              className={`min-h-[44px] flex-1 cursor-pointer rounded-xl border text-lg transition-colors ${
                star <= rating ? 'border-acento bg-acento text-tinta' : 'border-linea bg-panel-2 text-suave'
              }`}
            >
              ★
            </button>
          ))}
        </div>

        <label className="block space-y-1.5" htmlFor="review-comment">
          <span className="font-etiqueta text-xs text-suave uppercase">Tu comentario</span>
          <textarea
            id="review-comment"
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Cuéntanos qué tal estuvo la atención y el resultado..."
            className="w-full rounded-xl border border-linea-fuerte bg-panel-2 p-3 text-sm text-crema placeholder:text-suave/60"
          />
        </label>

        {formError && <p className="text-xs text-neon-rojo" role="alert">{formError}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="flex min-h-[48px] w-full cursor-pointer items-center justify-center rounded-xl bg-acento px-5 font-etiqueta text-xs font-bold text-tinta uppercase hover:bg-acento-hover disabled:opacity-50"
        >
          {submitting ? 'Enviando...' : 'Publicar reseña verificada →'}
        </button>
      </form>
    </main>
  );
}
