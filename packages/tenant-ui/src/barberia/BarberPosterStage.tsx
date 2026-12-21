import { UserRole, type BarberRosterDto } from '@belleza-ya/shared';
import { resolvePublicAssetUrl } from '../services/asset-url.js';
import { getBusinessMonogram } from '../services/format.js';
import type { VerticalCopyPreset } from '../types/index.js';

interface BarberPosterStageProps {
  readonly preset: VerticalCopyPreset;
  readonly barber: BarberRosterDto;
}

export function BarberPosterStage({ preset, barber }: BarberPosterStageProps) {
  const firstName = barber.fullName.trim().split(/\s+/)[0] ?? barber.fullName;
  const initials = getBusinessMonogram(barber.fullName);
  const roleLabel = barber.role === UserRole.OWNER ? `Master · ${preset.specialistSingular}` : preset.specialistSingular;

  return (
    <div className="rounded-2xl border border-linea bg-panel p-4 sm:p-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-stretch gap-3 sm:gap-5">
        <div className="flex items-center gap-2.5 sm:gap-3.5">
          <span
            aria-hidden="true"
            className="barber-vertical-name max-h-[300px] overflow-hidden text-[clamp(2.85rem,11.5vw,4.5rem)] text-crema sm:max-h-[340px]"
          >
            {firstName}
          </span>
          <span aria-hidden="true" className="h-[88%] w-1 rounded-full bg-acento/85" />
        </div>

        <div className="relative flex min-h-[296px] flex-col justify-between overflow-hidden rounded-xl border border-linea bg-panel-2 sm:min-h-[340px]">
          {barber.avatarUrl ? (
            <>
              <img src={resolvePublicAssetUrl(barber.avatarUrl)} alt={barber.fullName} className="absolute inset-0 h-full w-full object-cover object-top" />
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/30 to-transparent" />
            </>
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 flex items-center justify-center pb-14 bg-[radial-gradient(circle_at_50%_38%,color-mix(in_srgb,var(--color-acento)_18%,transparent),transparent_68%)]"
            >
              <div className="flex flex-col items-center gap-2.5">
                <div className="street-chamfer flex h-24 w-24 items-center justify-center border border-linea-fuerte bg-panel/90 font-display text-5xl font-black tracking-wider text-crema">
                  {initials}
                </div>
                <svg viewBox="0 0 48 16" fill="none" stroke="currentColor" strokeWidth="1.6" className="h-4 w-12 text-acento-texto">
                  <path d="M4 12L28 4l14 2-6 4-16-2" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="8" cy="11" r="2" />
                </svg>
              </div>
            </div>
          )}

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-3">
            <span className="rounded-md border border-linea-fuerte bg-canvas/80 px-2 py-1 font-etiqueta text-[10px] tracking-wider text-suave uppercase backdrop-blur-sm">
              {roleLabel}
            </span>
            <span className="rounded-md border border-linea bg-canvas/80 px-2 py-1 font-etiqueta text-[10px] text-crema tabular-nums backdrop-blur-sm">
              {barber.shiftStart} – {barber.shiftEnd}
            </span>
          </div>

          <div className="relative z-10 mt-auto space-y-1.5 bg-gradient-to-t from-canvas/95 via-canvas/75 to-transparent p-3.5 pt-10">
            <span className="inline-flex rounded-full border border-acento/60 bg-panel/90 px-2.5 py-0.5 font-etiqueta text-[11px] font-semibold tracking-wider text-acento-texto uppercase">
              {barber.specialty || preset.specialistSingular}
            </span>
            <h1 className="font-display text-3xl leading-none tracking-wide text-crema uppercase sm:text-4xl">
              {barber.fullName}
            </h1>
          </div>
        </div>
      </div>
    </div>
  );
}
