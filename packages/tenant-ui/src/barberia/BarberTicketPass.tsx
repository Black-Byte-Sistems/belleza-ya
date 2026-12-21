import { resolvePublicAssetUrl } from '../services/asset-url.js';
import { formatCop, formatTimeFromIso, getBusinessMonogram } from '../services/format.js';

interface BarberTicketPassProps {
  readonly headerLabel: string;
  readonly codeLabel?: string | undefined;
  readonly dateLabel: string;
  readonly startIso: string;
  readonly barberName: string;
  readonly barberAvatarUrl?: string | null | undefined;
  readonly serviceName: string;
  readonly priceCents: number;
  readonly address?: string | undefined;
  readonly paymentLabel?: string | undefined;
}

const BARCODE_WIDTHS = [2, 1, 3, 1, 2, 2, 1, 3, 1, 1, 2, 3, 1, 2, 1, 2, 1, 3];

export function formatStreetTime(iso: string): string {
  return formatTimeFromIso(iso).toUpperCase().replace(/\s*AM$/, ' A. M.').replace(/\s*PM$/, ' P. M.');
}

export function BarberTicketPass({
  headerLabel,
  codeLabel,
  dateLabel,
  startIso,
  barberName,
  barberAvatarUrl,
  serviceName,
  priceCents,
  address,
  paymentLabel,
}: BarberTicketPassProps) {
  const initials = getBusinessMonogram(barberName);

  return (
    <div className="street-ticket rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <span className="font-etiqueta text-[11px] font-bold tracking-widest text-ticket-muted uppercase">
          {headerLabel}{codeLabel ? ` · ${codeLabel}` : ''}
        </span>
        <svg viewBox="0 0 68 18" className="h-4 w-16 shrink-0 text-ticket-ink" aria-hidden="true">
          {BARCODE_WIDTHS.reduce<{ x: number; els: { x: number; w: number }[] }>(
            (acc, w) => {
              const els = [...acc.els, { x: acc.x, w }];
              return { x: acc.x + w + 1.8, els };
            },
            { x: 0, els: [] },
          ).els.map((bar, i) => (
            <rect key={i} x={bar.x} y="1" width={bar.w} height="16" fill="currentColor" />
          ))}
        </svg>
      </div>

      <div className="mt-3 space-y-0.5">
        <p className="font-etiqueta text-xs font-semibold tracking-wider text-ticket-muted uppercase">
          {dateLabel}
        </p>
        <p className="font-display text-5xl leading-none font-black tracking-tight text-ticket-ink tabular-nums sm:text-6xl">
          {formatStreetTime(startIso)}
        </p>
      </div>

      <div className="street-ticket-tear -mx-4 my-4 sm:-mx-5" aria-hidden="true" />

      <div className="flex items-center gap-3">
        {barberAvatarUrl ? (
          <img
            src={resolvePublicAssetUrl(barberAvatarUrl)}
            alt={barberName}
            className="h-11 w-11 shrink-0 rounded-full border border-ticket-line object-cover"
          />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ticket-ink font-display text-xl font-black text-ticket-bg"
          >
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-base font-bold text-ticket-ink">{barberName}</p>
          <p className="truncate text-sm text-ticket-muted tabular-nums">
            {serviceName} · {formatCop(priceCents)} COP
          </p>
        </div>
      </div>

      {(address || paymentLabel) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ticket-line pt-3 font-etiqueta text-[11px] text-ticket-muted">
          {address && <span>{address}</span>}
          {paymentLabel && <span className="font-bold text-ticket-ink uppercase">{paymentLabel}</span>}
        </div>
      )}
    </div>
  );
}
