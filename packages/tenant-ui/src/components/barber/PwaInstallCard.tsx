import { useState } from 'react';
import { usePwaInstall } from '../../hooks/usePwaInstall.js';
import type { VerticalCopyPreset } from '../../types/index.js';
import { PlatformInstallModal } from './PlatformInstallModal.js';

interface PwaInstallCardProps {
  readonly preset: VerticalCopyPreset;
}

export function PwaInstallCard({ preset }: PwaInstallCardProps) {
  const { platform, platformLabel, canInstall, isInstalled, targets, promptInstall } = usePwaInstall(preset.vertical);
  const [guideOpen, setGuideOpen] = useState(false);

  const primaryLabel =
    platform === 'android'
      ? targets.playStoreUrl
        ? 'Descargar en Play Store'
        : canInstall
          ? 'Instalar app Android'
          : 'Cómo instalar en Android'
      : platform === 'ios'
        ? 'Instalar en iPhone'
        : canInstall
          ? 'Instalar en este computador'
          : targets.windowsExeUrl
            ? 'Descargar para Windows'
            : 'Instalar en este computador';

  const handlePrimaryAction = (): void => {
    if (platform === 'android' && targets.playStoreUrl) {
      window.open(targets.playStoreUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (canInstall) {
      void promptInstall();
      return;
    }
    if (platform === 'windows' && targets.windowsExeUrl) {
      window.open(targets.windowsExeUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setGuideOpen(true);
  };

  return (
    <>
      <section
        className="flex flex-col gap-3 rounded-2xl border border-linea bg-panel p-4 sm:flex-row sm:items-center sm:justify-between"
        aria-label="Instalación móvil y escritorio"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-etiqueta text-xs tracking-widest text-neon-azul uppercase">
              {platformLabel}
            </span>
            {isInstalled && (
              <span className="rounded-full bg-acento/15 px-2.5 py-0.5 font-etiqueta text-xs text-acento-texto uppercase">
                Instalada
              </span>
            )}
          </div>
          <p className="text-sm text-crema">
            Abre tu agenda y tu caja con un toque, como cualquier otra aplicación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-neon-azul px-4 font-display text-lg sm:text-xl tracking-wide text-neon-azul-tinta uppercase transition-opacity hover:opacity-90"
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-linea-fuerte bg-panel-2 px-3 font-etiqueta text-xs text-crema uppercase hover:border-acento"
          >
            Ver pasos
          </button>
        </div>
      </section>

      <PlatformInstallModal
        open={guideOpen}
        brandTitle={preset.brandTitle}
        platform={platform}
        targets={targets}
        canPromptPwa={canInstall}
        onTriggerPwa={() => void promptInstall()}
        onClose={() => setGuideOpen(false)}
      />
    </>
  );
}
