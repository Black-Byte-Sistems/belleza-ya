import type { BarberRosterDto, TenantPublicSummary, TenantReviewsSummaryDto } from '@belleza-ya/shared';
import { SpecialistNicheStage } from '../components/client/SpecialistNicheStage.js';
import { TenantReviewsBadge } from '../components/shared/TenantReviewsBadge.js';
import { buildWhatsappUrl, resolveMapsLink } from '../services/format.js';
import type { VerticalCopyPreset } from '../types/index.js';

interface EsteticaStepSpecialistProps {
  readonly preset: VerticalCopyPreset;
  readonly tenant: TenantPublicSummary;
  readonly reviewsSummary?: TenantReviewsSummaryDto | null | undefined;
  readonly staff: readonly BarberRosterDto[];
  readonly selectedId: string;
  readonly onSelect: (id: string) => void;
  readonly onContinue: () => void;
}

export function EsteticaStepSpecialist({
  preset,
  tenant,
  reviewsSummary = null,
  staff,
  selectedId,
  onSelect,
  onContinue,
}: EsteticaStepSpecialistProps) {
  const mapsLink = resolveMapsLink(tenant.mapsUrl, tenant.branding.customFields.direccion);
  const selected = staff.find((s) => s.id === selectedId) ?? staff[0] ?? null;
  const whatsappUrl = buildWhatsappUrl(
    tenant.whatsappPhone,
    `Hola ${tenant.businessName}, quiero consultar antes de agendar con ${selected?.fullName ?? preset.specialistSingular}.`,
  );

  if (!selected) {
    return (
      <div className="atelier-card-deco rounded-3xl p-6 text-center">
        <p className="font-display text-2xl font-semibold text-crema">Sin especialistas disponibles</p>
        <p className="mt-2 text-sm text-suave">
          Nadie tiene turno en esta fecha. Escríbenos y te ayudamos a encontrar un espacio.
        </p>
        {whatsappUrl && (
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex min-h-[44px] items-center rounded-full border border-oro-deco px-5 text-xs font-medium text-crema hover:border-acento"
          >
            Consultar por WhatsApp
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <SpecialistNicheStage
        variant="estetica"
        preset={preset}
        tenant={tenant}
        staff={staff}
        onSelectSpecialist={onSelect}
        onContinue={(member) => {
          onSelect(member.id);
          onContinue();
        }}
      />

      <div className="mx-auto max-w-2xl space-y-4">
        <TenantReviewsBadge summary={reviewsSummary} />

        {(mapsLink || whatsappUrl) && (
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
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[40px] items-center hover:text-crema hover:underline"
              >
                ¿Necesitas asesoría? WhatsApp
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
