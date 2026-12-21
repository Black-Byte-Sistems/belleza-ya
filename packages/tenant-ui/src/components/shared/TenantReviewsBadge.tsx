import type { TenantReviewsSummaryDto } from '@belleza-ya/shared';

interface TenantReviewsBadgeProps {
  readonly summary: TenantReviewsSummaryDto | null;
  readonly pillClassName?: string | undefined;
}

export function TenantReviewsBadge({ summary, pillClassName }: TenantReviewsBadgeProps) {
  if (!summary || summary.totalReviews === 0) return null;
  const latest = summary.reviews[0];
  return (
    <div className={pillClassName ?? 'rounded-xl border border-linea bg-panel p-3 text-left'}>
      <p className="font-etiqueta text-xs font-semibold text-crema">
        ★ {summary.averageRating.toFixed(1)} · {summary.totalReviews}{' '}
        {summary.totalReviews === 1 ? 'reseña verificada' : 'reseñas verificadas'}
      </p>
      {latest && (
        <p className="mt-1 text-xs text-suave">
          “{latest.comment}” — {latest.customerName.split(' ')[0]}
        </p>
      )}
    </div>
  );
}
