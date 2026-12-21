import type { BarberRosterDto, TenantPublicSummary, TenantReviewsSummaryDto } from '@belleza-ya/shared';
import { SpecialistNicheStage } from '../components/client/SpecialistNicheStage.js';
import { TenantReviewsBadge } from '../components/shared/TenantReviewsBadge.js';
import { buildWhatsappUrl, resolveMapsLink } from '../services/format.js';
import type { VerticalCopyPreset } from '../types/index.js';

interface BarberStepSpecialistProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly reviewsSummary?: TenantReviewsSummaryDto | null | undefined;
  readonly activeStaff: readonly BarberRosterDto[];
  readonly selectedBarber: BarberRosterDto | null;
  readonly onSelectBarber: (barberId: string) => void;
  readonly onContinue: (barber: BarberRosterDto) => void;
}

export function BarberStepSpecialist({
  preset,
  tenant,
  reviewsSummary = null,
  activeStaff,
  selectedBarber,
  onSelectBarber,
  onContinue,
}: BarberStepSpecialistProps) {
  const mapsLink = resolveMapsLink(tenant.mapsUrl, tenant.branding.customFields.direccion);
  const waUrl = buildWhatsappUrl(
    tenant.nequiQrPhone,
    `Hola ${tenant.businessName}, quiero consultar disponibilidad para un turno.`,
  );

  if (activeStaff.length === 0 || !selectedBarber) {
    return (
      <section className="space-y-4 rounded-2xl border border-linea bg-panel p-6 text-center">
        <p className="font-display text-3xl text-crema uppercase">
          Sin {preset.specialistPlural.toLowerCase()} en turno hoy
        </p>
        <p className="text-sm text-suave">
          Vuelve más tarde o escribe directo a la barbería para confirmar horario.
        </p>
        {waUrl && (
          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-linea-fuerte bg-panel-2 px-4 font-etiqueta text-xs text-crema uppercase transition-colors hover:border-acento"
          >
            Escribir por WhatsApp →
          </a>
        )}
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <SpecialistNicheStage
        variant="barber"
        preset={preset}
        tenant={tenant}
        staff={activeStaff}
        onSelectSpecialist={onSelectBarber}
        onContinue={onContinue}
      />

      <div className="mx-auto max-w-2xl space-y-4">
        <TenantReviewsBadge summary={reviewsSummary} />

        {(mapsLink || waUrl) && (
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-suave">
            {mapsLink && (
              <a
                href={mapsLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center font-medium text-acento-texto hover:underline"
              >
                Cómo llegar →
              </a>
            )}
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center hover:text-crema hover:underline"
              >
                ¿Dudas? Escribe por WhatsApp
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
