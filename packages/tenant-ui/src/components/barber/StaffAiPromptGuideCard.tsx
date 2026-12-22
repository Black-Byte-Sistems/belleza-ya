import { SELFIE_GUIDE_STEPS, type PromptStyleVariant } from '../../services/staff-ai-prompt.js';

import { BTN_PRIMARY, choiceClass, PANEL_CARD } from './panel-ui.js';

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
    <details className={PANEL_CARD}>
      <summary className="min-h-[44px] cursor-pointer content-center text-base font-semibold text-crema">¿Quieres una foto más profesional?</summary>
      <div className="mt-3 space-y-4">
      <div className="grid gap-2.5">
        {SELFIE_GUIDE_STEPS.map((item) => (
          <article key={item.step} className="flex items-start gap-3 rounded-2xl border border-linea bg-panel-2 p-3.5">
            <span className="shrink-0 rounded-lg border border-linea-fuerte bg-panel px-2 py-1 font-etiqueta text-xs font-bold tracking-wider text-acento-texto uppercase">
              {item.step}
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-crema">{item.title}</h3>
              <p className="mt-0.5 text-sm leading-relaxed text-suave">{item.detail}</p>
            </div>
          </article>
        ))}
      </div>

      <div className="space-y-3 rounded-2xl border border-linea bg-panel-2 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-crema">
            Texto para tu aplicación de IA
          </p>
          <div className="flex flex-wrap gap-2">
            {(['primary', 'editorial'] as const).map((variant, idx) => (
              <button
                key={variant}
                type="button"
                onClick={() => onSelectVariant(variant)}
                className={choiceClass(styleVariant === variant)}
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
          <span className="text-sm text-suave">Sube tu selfie a ChatGPT o Gemini y pega este texto.</span>
          <button
            type="button"
            onClick={onCopyPrompt}
            className={BTN_PRIMARY}
          >
            {copied ? '¡Copiado!' : 'Copiar texto'}
          </button>
        </div>
      </div>
      </div>
    </details>
  );
}
