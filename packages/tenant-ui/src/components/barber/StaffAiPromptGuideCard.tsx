import { SELFIE_GUIDE_STEPS, type PromptStyleVariant } from '../../services/staff-ai-prompt.js';

interface StaffAiPromptGuideCardProps {
  readonly styleVariant: PromptStyleVariant;
  readonly variantLabels: readonly [string, string];
  readonly promptText: string;
  readonly copied: boolean;
  readonly onSelectVariant: (variant: PromptStyleVariant) => void;
  readonly onCopyPrompt: () => void;
}

export function StaffAiPromptGuideCard({
  styleVariant,
  variantLabels,
  promptText,
  copied,
  onSelectVariant,
  onCopyPrompt,
}: StaffAiPromptGuideCardProps) {
  return (
    <div className="space-y-4 lg:col-span-7">
      <div className="grid gap-2.5">
        {SELFIE_GUIDE_STEPS.map((item) => (
          <article key={item.step} className="flex items-start gap-3 rounded-2xl border border-linea bg-panel-2 p-3.5">
            <span className="shrink-0 rounded-lg border border-linea-fuerte bg-panel px-2 py-1 font-etiqueta text-[11px] font-bold tracking-wider text-acento-texto uppercase">
              {item.step}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-crema">{item.title}</h3>
              <p className="mt-0.5 text-xs leading-relaxed text-suave">{item.detail}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="space-y-3 rounded-2xl border border-linea bg-panel-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-etiqueta text-xs tracking-wider text-crema uppercase">
            Prompt listo para copiar y pegar
          </p>
          <div className="flex gap-1.5">
            {(['primary', 'editorial'] as const).map((variant, idx) => (
              <button
                key={variant}
                type="button"
                onClick={() => onSelectVariant(variant)}
                className={`min-h-[36px] cursor-pointer rounded-lg border px-2.5 font-etiqueta text-[11px] uppercase transition-colors ${
                  styleVariant === variant
                    ? 'border-acento bg-acento font-bold text-tinta'
                    : 'border-linea bg-panel text-suave hover:text-crema'
                }`}
              >
                {variantLabels[idx]}
              </button>
            ))}
          </div>
        </div>
        <textarea
          readOnly
          aria-label="Prompt de IA para generar retrato profesional"
          rows={5}
          value={promptText}
          className="w-full rounded-xl border border-linea bg-panel p-3 text-xs leading-relaxed text-crema"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-suave">Adjunta tu selfie base en tu IA y pega este texto tal cual.</span>
          <button
            type="button"
            onClick={onCopyPrompt}
            className="min-h-[44px] cursor-pointer rounded-xl bg-acento px-5 font-etiqueta text-xs font-bold text-tinta uppercase transition-colors hover:bg-acento-hover"
          >
            {copied ? '¡Prompt copiado!' : 'Copiar prompt IA'}
          </button>
        </div>
      </div>
    </div>
  );
}
