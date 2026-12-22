import type { BookingStep } from '../types/index.js';

export interface EsteticaStepCrumb {
  readonly step: BookingStep;
  readonly label: string;
  readonly value: string;
}

interface EsteticaStepHeaderProps {
  readonly step: BookingStep;
  readonly title: string;
  readonly subtitle?: string | undefined;
  readonly crumbs: readonly EsteticaStepCrumb[];
  readonly onJumpToStep: (step: BookingStep) => void;
}

export function EsteticaStepHeader({
  step,
  title,
  subtitle,
  crumbs,
  onJumpToStep,
}: EsteticaStepHeaderProps) {
  const stepCode = String(step).padStart(2, '0');
  const progressPct = (step / 4) * 100;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="inline-flex shrink-0 items-center rounded-full border border-oro-deco/60 bg-panel px-3 py-1 font-etiqueta text-xs tracking-[0.18em] text-acento-texto tabular-nums uppercase">
          {stepCode} / 04
        </span>
        <div
          aria-hidden="true"
          className="h-1 flex-1 overflow-hidden rounded-full bg-panel-2"
        >
          <div
            className="h-full rounded-full bg-acento transition-[width] duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div>
        <h2 className="font-display text-2xl leading-tight font-semibold text-crema sm:text-3xl">
          {title}
        </h2>
        {subtitle && <p className="mt-0.5 text-sm text-suave">{subtitle}</p>}
      </div>

      {crumbs.length > 0 && (
        <div className="flex flex-wrap gap-2" aria-label="Selecciones previas">
          {crumbs.map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() => onJumpToStep(item.step)}
              className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[22px] border border-linea bg-panel px-3.5 py-1.5 text-left text-xs text-suave transition-colors hover:border-oro-deco hover:text-crema"
            >
              <span>
                {item.label}: <strong className="font-medium text-crema">{item.value}</strong>
              </span>
              <span className="font-medium text-acento-texto underline underline-offset-2">
                Cambiar
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
