import { UserRole, type BarberRosterDto } from '@belleza-ya/shared';
import type { VerticalCopyPreset } from '../../types/index.js';

interface SpecialistDetailPanelProps {
  readonly open: boolean;
  readonly specialist: BarberRosterDto | null;
  readonly activeIndex: number;
  readonly total: number;
  readonly preset: VerticalCopyPreset;
  readonly businessName: string;
  readonly onContinue: (specialist: BarberRosterDto) => void;
  readonly onBack: () => void;
  readonly onPrev: () => void;
  readonly onNext: () => void;
}

function splitName(fullName: string): readonly [string, string] {
  const parts = fullName.trim().split(/\s+/);
  const first = parts[0] ?? fullName;
  const rest = parts.slice(1).join(' ');
  return [first, rest];
}

export function SpecialistDetailPanel({
  open,
  specialist,
  activeIndex,
  total,
  preset,
  businessName,
  onContinue,
  onBack,
  onPrev,
  onNext,
}: SpecialistDetailPanelProps) {
  if (!specialist) {
    return <section className="niche-panel" aria-live="polite" aria-hidden="true" />;
  }

  const [firstName, lastName] = splitName(specialist.fullName);
  const num = String(activeIndex + 1).padStart(2, '0');
  const totalStr = String(total).padStart(2, '0');
  const roleLabel =
    specialist.role === UserRole.OWNER
      ? `Dirige el local y también atiende`
      : `${preset.specialistSingular}`;

  return (
    <section
      className={`niche-panel${open ? ' is-open' : ''}`}
      aria-live="polite"
      aria-hidden={!open}
    >
      <div className="niche-g">
        <p className="niche-p-eyebrow">{roleLabel}</p>
      </div>

      <div className="niche-g">
        <h2 className="niche-p-name">
          {firstName} {lastName ? <em>{lastName}</em> : null}
        </h2>
        <p className="niche-p-desc">
          {specialist.specialty ??
            `${preset.specialistSingular} disponible hoy en ${businessName}. Reserva con tu nombre y celular.`}
        </p>
      </div>

      <div className="niche-g niche-p-rows">
        <div className="niche-p-row">
          <span>Turno hoy</span>
          <strong>
            {specialist.shiftStart} – {specialist.shiftEnd}
          </strong>
        </div>
        <div className="niche-p-row">
          <span>Para reservar</span>
          <strong>Solo tu nombre y celular</strong>
        </div>
      </div>

      <div className="niche-g">
        <button
          type="button"
          className="niche-p-cta"
          tabIndex={open ? 0 : -1}
          onClick={() => onContinue(specialist)}
        >
          Elegir servicio con {firstName} →
        </button>

        <div className="niche-p-foot">
          <button
            type="button"
            className="niche-back"
            tabIndex={open ? 0 : -1}
            onClick={onBack}
          >
            ← Volver al equipo
          </button>

          {total > 1 ? (
            <div className="niche-arrows">
              <button
                type="button"
                className="niche-arrow"
                aria-label="Especialista anterior"
                tabIndex={open ? 0 : -1}
                onClick={onPrev}
              >
                ‹
              </button>
              <span className="niche-count">
                {num} / {totalStr}
              </span>
              <button
                type="button"
                className="niche-arrow"
                aria-label="Siguiente especialista"
                tabIndex={open ? 0 : -1}
                onClick={onNext}
              >
                ›
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
