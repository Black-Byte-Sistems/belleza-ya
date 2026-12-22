import { useState } from 'react';
import { usePwaInstall } from '../../hooks/usePwaInstall.js';
import type { VerticalCopyPreset } from '../../types/index.js';
import { BTN_QUIET, BTN_SECONDARY } from './panel-ui.js';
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
        className="flex flex-col gap-3 rounded-2xl border border-linea bg-panel p-4 sm:flex-row sm:p-5 sm:items-center sm:justify-between"
        aria-label="Instalación móvil y escritorio"
      >
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold text-crema">
              {platformLabel}
            </span>
            {isInstalled && (
              <span className="rounded-full bg-acento/15 px-2.5 py-0.5 font-etiqueta text-xs text-acento-texto uppercase">
                Instalada
              </span>
            )}
          </div>
          <p className="text-sm text-suave">
            Abre tu agenda y tu caja con un toque, como cualquier otra aplicación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrimaryAction}
            className={BTN_SECONDARY}
          >
            {primaryLabel}
          </button>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className={BTN_QUIET}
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
